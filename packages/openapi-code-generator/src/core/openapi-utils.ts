import type {Reference} from "./openapi-types.ts"
import type {IRContentType} from "./openapi-types-normalized.ts"

// Match the type and subtype case-insensitively without changing parameter values (RFC 9110 §8.3.1).
export function normalizeContentType(contentType: string) {
  return contentType.split(/[,;]/, 1)[0]?.trim().toLowerCase() ?? ""
}

export function parseContentType(raw: string): IRContentType {
  const essence = normalizeContentType(raw)
  if (!essence) {
    throw new Error(`unspecified content type '${raw}'`)
  }

  const [type = "", subtype = ""] = essence.split("/", 2)
  return {raw, essence, type, subtype}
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
