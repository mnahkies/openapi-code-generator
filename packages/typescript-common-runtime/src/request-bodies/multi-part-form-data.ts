import type {Encoding} from "./url-search-params.ts"

export interface MultipartEncoding extends Encoding {
  allowReserved?: boolean
  contentType?: string
  hasRequiredHeaders?: boolean
}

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
    const separators = {form: ",", pipeDelimited: "|", spaceDelimited: " "}
    form.append(
      name,
      parts.map((item) => scalar(name, item)).join(separators[style]),
    )
  }
}

function mediaType(type: string) {
  return type.split(";", 1)[0]?.trim().toLowerCase() ?? ""
}

function partType(name: string, value: unknown, contentType: string) {
  const types = contentType.split(",").map((type) => type.trim())
  const blobType = value instanceof Blob ? value.type : ""
  if (!blobType && types.length === 1 && !contentType.includes("*")) {
    return contentType.trim()
  }
  const inferred =
    value instanceof Blob
      ? "application/octet-stream"
      : value && typeof value === "object"
        ? "application/json"
        : "text/plain"
  const preferred = blobType || inferred
  const actual = mediaType(preferred)
  if (actual) {
    const match = types.find((type) => mediaType(type) === actual)
    if (match) {
      return match.includes(";") ? match : preferred
    }
    const wildcard = `${actual.split("/")[0]}/*`
    if (
      types.some(
        (type) => mediaType(type) === "*/*" || mediaType(type) === wildcard,
      )
    ) {
      return preferred
    }
  }
  throw new TypeError(`Expected ${name} to have content type ${contentType}`)
}

function appendContent(
  form: FormData,
  name: string,
  value: unknown,
  contentType?: string,
) {
  const type = contentType ? partType(name, value, contentType) : undefined
  if (value instanceof Blob) {
    if (!type || value.type === type) {
      form.append(name, value)
    } else {
      const blob = value.slice(0, value.size, type)
      if (typeof File !== "undefined" && value instanceof File) {
        form.append(name, blob, value.name)
      } else {
        form.append(name, blob)
      }
    }
    return
  }

  const mime = type && mediaType(type)
  if (
    mime === "application/json" ||
    mime?.endsWith("+json") ||
    (!type && value && typeof value === "object")
  ) {
    const json = JSON.stringify(value, (_, field) => {
      if (field instanceof Blob) {
        throw new TypeError(
          `Use FormData for binary data in JSON field ${name}`,
        )
      }
      return field
    })
    form.append(name, new Blob([json], {type: type ?? "application/json"}))
  } else {
    const text = scalar(name, value)
    form.append(name, type ? new Blob([text], {type}) : text)
  }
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
