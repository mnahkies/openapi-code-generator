import type {Encoding} from "./url-search-params.ts"

export type MultipartStyle = "form" | "pipeDelimited" | "spaceDelimited"

export interface MultipartEncoding extends Encoding {
  allowReserved?: boolean
  contentType?: string
  hasRequiredHeaders?: boolean
}

const separators = {
  form: ",",
  pipeDelimited: "|",
  spaceDelimited: " ",
} satisfies Record<MultipartStyle, string>

function scalar(name: string, value: unknown) {
  if (
    typeof value === "string" ||
    typeof value === "boolean" ||
    Number.isFinite(value)
  ) {
    return String(value)
  }
  throw new TypeError(`Use FormData for complex multipart field ${name}`)
}

function appendPart(form: FormData, name: string, value: unknown) {
  form.append(name, value instanceof Blob ? value : scalar(name, value))
}

// Stripe also uses deepObject for arrays and nested objects, whose encoding
// OpenAPI leaves undefined. Match stripe-node's indexed bracket names.
function appendDeepObject(form: FormData, name: string, value: unknown) {
  if (value === undefined) {
    return
  }

  if (value && typeof value === "object" && !(value instanceof Blob)) {
    for (const [key, item] of Object.entries(value)) {
      appendDeepObject(form, `${name}[${key}]`, item)
    }
  } else {
    appendPart(form, name, value)
  }
}

function appendStyled(
  form: FormData,
  name: string,
  value: unknown,
  {style, explode}: Required<Encoding>,
) {
  if (style === "deepObject") {
    appendDeepObject(form, name, value)
  } else if (!value || typeof value !== "object" || value instanceof Blob) {
    appendPart(form, name, value)
  } else if (explode) {
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) {
        appendPart(form, Array.isArray(value) ? name : key, item)
      }
    }
  } else {
    const parts = Array.isArray(value)
      ? value
      : Object.entries(value)
          .filter(([, item]) => item !== undefined)
          .flat()

    form.append(
      name,
      parts.map((item) => scalar(name, item)).join(separators[style]),
    )
  }
}

function mediaType(type: string) {
  return type.split(";", 1)[0]?.trim().toLowerCase() ?? ""
}

function partType(name: string, value: unknown, contentType?: string) {
  const blobType = value instanceof Blob ? value.type : ""
  const defaultType =
    value && typeof value === "object" && !(value instanceof Blob)
      ? "application/json"
      : ""

  // Leave plain fields and binary parts to FormData unless explicitly encoded.
  if (!contentType) {
    return defaultType
  }

  // A single concrete declaration supplies the type for an untyped value.
  if (!blobType && !contentType.includes(",") && !contentType.includes("*")) {
    return contentType.trim()
  }

  const preferred =
    blobType ||
    defaultType ||
    (value instanceof Blob ? "application/octet-stream" : "text/plain")
  const mime = mediaType(preferred)
  const types = contentType.split(",")
  const exact = types.find((type) => mediaType(type) === mime)

  // Keep the part's parameters unless the declaration supplies its own.
  if (mime && exact) {
    return exact.includes(";") ? exact.trim() : preferred
  }

  const wildcard = `${mime.split("/")[0]}/*`
  if (
    mime &&
    types.some((type) => {
      const allowed = mediaType(type)
      return allowed === "*/*" || allowed === wildcard
    })
  ) {
    return preferred
  }
  throw new TypeError(`Expected ${name} to have content type ${contentType}`)
}

function stringifyPart(name: string, value: unknown) {
  return JSON.stringify(value, (_, field) => {
    if (field instanceof Blob) {
      throw new TypeError(
        `Use FormData directly for binary data in JSON field ${name}`,
      )
    }
    return field
  })
}

function appendContent(
  form: FormData,
  name: string,
  value: unknown,
  contentType?: string,
) {
  const type = partType(name, value, contentType)

  if (!type) {
    appendPart(form, name, value)
    return
  }

  if (value instanceof Blob) {
    if (value.type === type) {
      form.append(name, value)
      return
    }

    const blob = value.slice(0, value.size, type)
    if (typeof File !== "undefined" && value instanceof File) {
      form.append(name, blob, value.name)
    } else {
      form.append(name, blob)
    }
    return
  }

  const mime = mediaType(type)
  const text =
    mime === "application/json" || mime.endsWith("+json")
      ? stringifyPart(name, value)
      : scalar(name, value)
  form.append(name, new Blob([text], {type}))
}

/** Serialize multipart fields, preserving any caller-supplied FormData. */
export function requestBodyToFormData(
  body: unknown,
  encodings: Record<string, MultipartEncoding> = {},
): FormData {
  if (body instanceof FormData) {
    return body
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    body instanceof Blob
  ) {
    throw new TypeError("Expected a multipart object or FormData")
  }

  const form = new FormData()

  for (const [name, value] of Object.entries(body)) {
    if (value === undefined) {
      continue
    }

    const {style, explode, allowReserved, contentType, hasRequiredHeaders} =
      encodings[name] ?? {}

    const styled =
      style !== undefined ||
      explode !== undefined ||
      allowReserved !== undefined

    if (hasRequiredHeaders) {
      throw new TypeError(
        `FormData cannot set required part headers for ${name}`,
      )
    }

    if (styled) {
      appendStyled(form, name, value, {
        style: style ?? "form",
        explode: explode ?? (style === undefined || style === "form"),
      })
      continue
    }

    for (const item of Array.isArray(value) ? value : [value]) {
      appendContent(form, name, item, contentType)
    }
  }

  return form
}
