import type {Encoding} from "./url-search-params.ts"

export interface MultipartRuntimeEncoding extends Encoding {
  allowReserved?: boolean
  contentType?: string
  /** Inferred from file schemas. Other alternatives can share the same field name. */
  binaryContentType?: string
}

export const separators = {
  form: ",",
  pipeDelimited: "|",
  spaceDelimited: " ",
}

export function multipartStyle(
  encoding: MultipartRuntimeEncoding,
): Required<Encoding> | undefined {
  const {style, explode, allowReserved} = encoding
  if (
    style === undefined &&
    explode === undefined &&
    allowReserved === undefined
  ) {
    return undefined
  }
  return {
    style: style ?? "form",
    explode: explode ?? (style === undefined || style === "form"),
  }
}

export function mediaType(type: string): string {
  return type.split(";", 1)[0]?.trim().toLowerCase() ?? ""
}

export function isJson(type: string): boolean {
  const mime = mediaType(type)
  return mime === "application/json" || mime.endsWith("+json")
}

export function splitContentTypes(raw: string): string[] {
  const types: string[] = []
  let start = 0
  let quoted = false
  for (let i = 0; i < raw.length; i++) {
    if (quoted && raw[i] === "\\") {
      i++
    } else if (raw[i] === '"') {
      quoted = !quoted
    } else if (!quoted && raw[i] === ",") {
      types.push(raw.slice(start, i).trim())
      start = i + 1
    }
  }
  types.push(raw.slice(start).trim())
  return types
}

export function matchPartType(
  contentType: string,
  preferred: string,
): string | undefined {
  const mime = mediaType(preferred)
  const types = splitContentTypes(contentType)

  // Prefer an exact match so a declaration can supply media type parameters.
  const exact = types.find((type) => mediaType(type) === mime)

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

  return undefined
}
