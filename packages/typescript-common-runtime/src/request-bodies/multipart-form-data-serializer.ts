import {
  isJson,
  type MultipartRuntimeEncoding,
  matchPartType,
  multipartStyle,
  separators,
  splitContentTypes,
} from "./multipart-encoding.ts"
import type {Encoding} from "./url-search-params.ts"

export {
  type MultipartRuntimeEncoding,
  mediaType,
  splitContentTypes,
} from "./multipart-encoding.ts"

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

    if (!parts.length) {
      return
    }

    const separator = separators[style]
    const values = parts.map((item) => scalar(name, item))
    if (values.some((item) => item.includes(separator))) {
      throw new TypeError(`Ambiguous delimiter in multipart field ${name}`)
    }

    form.append(name, values.join(separator))
  }
}

function partType(name: string, value: unknown, contentType?: string) {
  const blobType = value instanceof Blob ? value.type : ""

  // We encode `null` as `application/json` to distinguish from the string "null"
  const defaultType =
    typeof value === "object" && !(value instanceof Blob)
      ? "application/json"
      : ""

  // Leave plain fields and binary parts to FormData unless explicitly encoded.
  if (!contentType) {
    return defaultType
  }

  // Use the only concrete/exact type from the encoding if there is only one.
  if (
    !blobType &&
    splitContentTypes(contentType).length === 1 &&
    !contentType.includes("*")
  ) {
    return contentType.trim()
  }

  const preferred =
    blobType ||
    defaultType ||
    (value instanceof Blob ? "application/octet-stream" : "text/plain")

  const match = matchPartType(contentType, preferred)

  if (match) {
    return match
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

/**
 * Adds a part to the FormData instance
 * @param form - FormData instance being populated
 * @param name - name of the part
 * @param value - value of the part
 * @param contentType - as provided by runtime encoding metadata, where available
 */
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

  const text = isJson(type) ? stringifyPart(name, value) : scalar(name, value)
  form.append(name, new Blob([text], {type}))
}

function isSerializableObject(value: unknown): value is object {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    !(value instanceof Blob)
  )
}

/** Serialize multipart fields, preserving any caller-supplied FormData. */
export function requestBodyToFormData(
  body: unknown | FormData,
  encodings: Record<string, MultipartRuntimeEncoding> = {},
): FormData {
  if (body instanceof FormData) {
    return body
  }

  if (!isSerializableObject(body)) {
    throw new TypeError("Expected a multipart object or FormData")
  }

  const form = new FormData()

  for (const [name, value] of Object.entries(body)) {
    if (value === undefined) {
      continue
    }

    const encoding = encodings[name] ?? {}
    const styled = multipartStyle(encoding)

    if (styled) {
      appendStyled(form, name, value, styled)
      continue
    }

    for (const item of Array.isArray(value) ? value : [value]) {
      const contentType =
        encoding.contentType ??
        (item instanceof Blob ? encoding.binaryContentType : undefined)

      appendContent(form, name, item, contentType)
    }
  }

  return form
}
