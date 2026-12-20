import type {Encoding} from "./url-search-params.ts"

export interface MultipartEncoding extends Encoding {
  allowReserved?: boolean
  contentType?: string
}

export interface MultipartField {
  array: boolean
  nullableArray?: boolean
  kind: "binary" | "string" | "number" | "boolean" | "object" | "unknown"
  encoding?: MultipartEncoding
  properties?: Record<string, MultipartField>
}

export const separators = {
  form: ",",
  pipeDelimited: "|",
  spaceDelimited: " ",
}

export function multipartStyle(
  encoding: MultipartEncoding,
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

// Prefer an exact match so a declaration can supply media type parameters.
export function matchPartType(
  contentType: string,
  preferred: string,
): string | undefined {
  const mime = mediaType(preferred)
  const types = contentType.split(",")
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
