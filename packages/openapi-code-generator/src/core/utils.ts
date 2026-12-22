import path from "node:path"
import _ from "lodash"
import type {IRContentType} from "./openapi-types-normalized.ts"

export function isDefined<T>(it: T | undefined): it is T {
  return it !== undefined
}

export function hasSingleElement<T>(it: T[]): it is [T] {
  return it.length === 1
}

export function coalesce<T>(...args: (T | undefined | null)[]): T {
  const result = args.find((it) => it !== undefined && it !== null)

  if (result === undefined) {
    throw new Error("all arguments are null or undefined")
  }

  return result
}

/**
 * note: builtin Map.getOrInsertComputed not available until NodeJS v26
 */
export function getOrInsertComputed<M extends Map<string, V>, V>(
  map: M,
  key: string,
  fn: (key: string) => V,
): V {
  // biome-ignore lint/style/noNonNullAssertion: checked by has
  const result = map.has(key) ? map.get(key)! : fn(key)

  if (!map.has(key)) {
    map.set(key, result)
  }

  return result
}

export type HttpMethod =
  | "QUERY"
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "OPTIONS"
  | "HEAD"
// | "TRACE"

export const httpMethods = new Set<HttpMethod>([
  "QUERY",
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "HEAD",
  // note: trace doesn't seem to be supported by koa router
  // "TRACE",
])

export function isHttpMethod(method: string): method is HttpMethod {
  return httpMethods.has(method.toUpperCase() as HttpMethod)
}

export function deepEqual(x: unknown, y: unknown): boolean {
  return _.isEqual(x, y)
}

export function titleCase(str: string): string {
  return identifier(str, "title-case")
}

export function camelCase(str: string): string {
  return identifier(str, "camel-case")
}

export function snakeCase(str: string): string {
  return identifier(str, "snake-case")
}

export function kebabCase(str: string): string {
  return identifier(str, "kebab-case")
}

export function upperFirst(str: string): string {
  return _.upperFirst(str)
}

export function lowerFirst(str: string): string {
  return _.lowerFirst(str)
}

// TODO: typescript/javascript reserved words probably don't belong in core
const reservedWords: Set<string> = new Set([
  // JavaScript keywords
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "debugger",
  "default",
  "delete",
  "do",
  "else",
  "export",
  "extends",
  "finally",
  "for",
  "function",
  "if",
  "import",
  "in",
  "instanceof",
  "new",
  "return",
  "super",
  "switch",
  "this",
  "throw",
  "try",
  "typeof",
  "var",
  "void",
  "while",
  "with",
  "yield",

  /*
  // TODO: identifiers like `package` currently get emitted in integration tests
  // Future reserved words
  "enum",
  "implements",
  "interface",
  "package",
  "private",
  "protected",
  "public",
*/

  // Additional reserved words in strict mode
  "let",
  "static",

  // Global objects
  "Infinity",
  "NaN",
  "undefined",
  "null",
  "true",
  "false",

  // Reserved literals
  "await",
  "async",
])

export type IdentifierConvention =
  | "camel-case"
  | "title-case"
  | "kebab-case"
  | "snake-case"

export function identifier(str: string, convention: IdentifierConvention) {
  const withoutLeadingDigits = str.replace(/^[0-9]+/g, "")
  const withoutSpecial = withoutLeadingDigits.replace(/[^a-zA-Z0-9_$]/g, " ")

  const transformed = (() => {
    switch (convention) {
      case "camel-case":
        return _.camelCase(withoutSpecial)
      case "title-case": {
        const camel = _.camelCase(withoutSpecial)
        return _.upperFirst(camel)
      }
      case "kebab-case":
        return _.kebabCase(withoutSpecial)
      case "snake-case":
        return _.snakeCase(withoutSpecial)
    }
  })()

  if (reservedWords.has(transformed)) {
    throw new TypeError(
      `'${str}' transforms to identifier '${transformed}' in ${convention}, which is a reserved word`,
    )
  }

  return transformed
}

export function normalizeFilename(
  str: string,
  convention: IdentifierConvention,
) {
  const modulePath = str.replaceAll("\\", "/")
  const directory = path.posix.dirname(modulePath)
  const ext = path.posix.extname(modulePath)
  const filename = path.posix.basename(modulePath, ext)

  const result = path.posix.join(
    directory,
    `${identifier(filename, convention)}${ext}`,
  )
  return modulePath.startsWith("./") ? `./${result}` : result
}

export function mediaTypeToIdentifier({type, subtype}: IRContentType): string {
  if (subtype === "json") {
    return "Json"
  }

  if (subtype === "xml") {
    return "Xml"
  }

  if (type === "text" && subtype === "plain") {
    return "Text"
  }

  return titleCase(`${type} ${subtype}`.replaceAll(/[-.+]/g, " "))
}

export function convertBytesToHuman(
  bytes: number,
): number | `${number}${"mb" | "kb" | "b"}` {
  const units = ["mb" as const, "kb" as const, "b" as const]

  let adjusted = bytes
  while (units.length > 1 && adjusted % 1024 === 0) {
    adjusted /= 1024
    units.pop()
  }

  const unit = units.pop()

  if (!unit) {
    return bytes
  }

  return `${adjusted}${unit}` as const
}
