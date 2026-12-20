import {
  mediaType,
  splitContentTypes,
} from "@nahkies/typescript-common-runtime/request-bodies/multipart-form-data-serializer"
import type {Reference} from "./openapi-types.ts"
import type {
  IRContentType,
  IRContentTypeList,
} from "./openapi-types-normalized.ts"

export function parseContentType(raw: string): IRContentType {
  const essence = mediaType(raw)

  if (!essence) {
    throw new Error(`unspecified content type '${raw}'`)
  }

  const [type = "", subtype = ""] = essence.split("/", 2)

  return {raw, essence, type, subtype}
}

export function parseContentTypeList(raw: string): IRContentTypeList {
  return {raw, types: splitContentTypes(raw).map(parseContentType)}
}

export function isRef(it: unknown | Reference): it is Reference {
  if (!it || typeof it !== "object") {
    return false
  }
  return Reflect.has(it, "$ref")
}

export function getRawNameFromRef({$ref}: Reference): string {
  const name = $ref.split("/").pop()

  if (!name) {
    throw new Error(`no name found in $ref: '${$ref}'`)
  }

  return name
}

export function getNameFromRef({$ref}: Reference, prefix: string): string {
  const name = getRawNameFromRef({$ref})
  // todo: this is a hack to workaround reserved words being used as names
  //       can likely improve to selectively apply when a reserved word is used.
  return prefix + name.replace(/[-.]+/g, "_")
}

/**
 * Given an openapi path template, extract the variable placeholders
 * ref: {@link https://spec.openapis.org/oas/v3.2.0.html#path-templating path-templating}
 */
export function extractPlaceholders(
  it: string,
): {wholeString: string; placeholder: string | undefined}[] {
  const regex = /{([^{}]+)}/g

  return Array.from(it.matchAll(regex)).map((match) => ({
    // includes the surrounding {}
    wholeString: match[0],
    // just the placeholder name
    placeholder: match[1],
  }))
}
