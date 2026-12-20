import {
  isJson,
  type MultipartField,
  matchPartType,
  multipartStyle,
  separators,
} from "./multipart-encoding.ts"

export class MultipartError extends Error {
  constructor(
    public readonly status: 400 | 413 | 415,
    message: string,
    cause?: unknown,
  ) {
    super(message, {cause})
  }
}

export type Fields = Record<string, MultipartField>
export interface Part {
  name: string
  path: string[]
  type: string
  filename: string | null
  binary: boolean
  chunks: Uint8Array<ArrayBuffer>[]
}

function invalid(name: string): never {
  throw new MultipartError(400, `Invalid multipart field ${name}`)
}

function lookup(fields: Fields | undefined, name: string) {
  return fields && Object.hasOwn(fields, name) ? fields[name] : undefined
}

// Resolve names before buffering so typed metadata and nested files use the
// same limits as their top-level equivalents. Reject ambiguous wire names.
export function resolvePart(fields: Fields, wireName: string) {
  let name = wireName
  let field = lookup(fields, name)
  let path: string[] = []
  for (const [root, parent] of Object.entries(fields)) {
    if (!parent.encoding) {
      continue
    }
    const style = multipartStyle(parent.encoding)
    if (!style) {
      continue
    }
    if (style.style === "deepObject" && wireName.startsWith(`${root}[`)) {
      const suffix = wireName.slice(root.length)
      if (field || path.length || !/^(?:\[[^[\]]+\]){1,16}$/.test(suffix)) {
        invalid(wireName)
      }
      name = root
      path = suffix.slice(1, -1).split("][")
      field = parent
      for (const key of path) {
        field = field?.array
          ? {...field, array: false}
          : lookup(field?.properties, key)
      }
    } else if (style.style !== "deepObject" && style.explode && !parent.array) {
      const property = lookup(parent.properties, wireName)
      if (property) {
        if (field || path.length) {
          invalid(wireName)
        }
        name = root
        path = [wireName]
        field = property
      }
    }
  }
  return {name, path, field}
}

function scalar(value: string, field?: MultipartField) {
  if (field?.kind === "boolean" && (value === "true" || value === "false")) {
    return value === "true"
  }
  if (
    field?.kind === "number" &&
    /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[Ee][+-]?\d+)?$/.test(value) &&
    Number.isFinite(Number(value))
  ) {
    return Number(value)
  }
  return value
}

function decodePart(part: Part, field?: MultipartField): unknown {
  const {name, type, chunks, filename, binary} = part
  const declared = field?.encoding?.contentType
  if (declared && !matchPartType(declared, type)) {
    throw new MultipartError(
      415,
      `Unexpected content type for multipart field ${name}`,
    )
  }
  if (binary) {
    return new File(chunks, filename ?? "blob", {type})
  }
  const value = Buffer.concat(chunks).toString("utf8")
  if (isJson(type)) {
    try {
      return JSON.parse(value)
    } catch (error) {
      throw new MultipartError(
        400,
        `Invalid JSON in multipart field ${name}`,
        error,
      )
    }
  }
  if (
    field?.kind === "object" ||
    (field && !declared && !type.toLowerCase().startsWith("text/"))
  ) {
    throw new MultipartError(
      415,
      `Unexpected content type for multipart field ${name}`,
    )
  }
  return scalar(value, field)
}

function decodeDelimited(part: Part, field: MultipartField, separator: string) {
  const values = Buffer.concat(part.chunks).toString("utf8").split(separator)
  if (field.array) {
    return values.map((value) => scalar(value, field))
  }
  const object: Record<string, unknown> = Object.create(null)
  for (let i = 0; i < values.length; i += 2) {
    const key = values[i]
    const value = values[i + 1]
    if (!key || value === undefined || Object.hasOwn(object, key)) {
      invalid(part.name)
    }
    object[key] = scalar(value, lookup(field.properties, key))
  }
  return object
}

// Only interpret brackets for explicitly declared deepObject fields. Group
// indices before allocating an array so a sparse index cannot dictate its size.
function decodeDeep(
  name: string,
  entries: {path: string[]; part: Part}[],
  field?: MultipartField,
): unknown {
  const first = entries[0]
  if (first && !first.path.length) {
    if (entries.length !== 1 || field?.array || field?.kind === "object") {
      invalid(name)
    }
    return decodePart(first.part, field)
  }
  if (
    field &&
    !field.array &&
    field.kind !== "object" &&
    field.kind !== "unknown"
  ) {
    invalid(name)
  }
  const groups = new Map<string, typeof entries>()
  for (const {
    path: [key, ...path],
    part,
  } of entries) {
    if (
      !key ||
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype"
    ) {
      invalid(name)
    }
    const group = groups.get(key) ?? []
    group.push({path, part})
    groups.set(key, group)
  }
  if (field?.array) {
    return Array.from({length: groups.size}, (_, i) => {
      const group = groups.get(String(i))
      if (!group) {
        invalid(name)
      }
      return decodeDeep(name, group, {...field, array: false})
    })
  }
  const result: Record<string, unknown> = Object.create(null)
  for (const [key, group] of groups) {
    result[key] = decodeDeep(name, group, lookup(field?.properties, key))
  }
  return result
}

export function decodeMultipartFields(parts: Part[], fields: Fields) {
  const result: Record<string, unknown> = Object.create(null)
  const grouped = new Map<string, Part[]>()
  for (const part of parts) {
    const group = grouped.get(part.name) ?? []
    group.push(part)
    grouped.set(part.name, group)
  }

  for (const [name, group] of grouped) {
    const field = lookup(fields, name)
    const style = field?.encoding && multipartStyle(field.encoding)
    if (field && style && (field.array || field.kind === "object")) {
      if (style.style === "deepObject" || (style.explode && !field.array)) {
        result[name] = decodeDeep(
          name,
          group.map((part) => ({path: part.path, part})),
          field,
        )
        continue
      }
      if (!style.explode) {
        const part = group[0]
        if (!part || group.length !== 1 || part.binary) {
          invalid(name)
        }
        result[name] = decodeDelimited(part, field, separators[style.style])
        continue
      }
    }
    if (!field?.array && group.length !== 1) {
      throw new MultipartError(400, `Repeated multipart field ${name}`)
    }
    const values = group.map((part) => decodePart(part, field))
    // A single JSON null represents the container when the array itself
    // is nullable. Otherwise preserve null as an array element.
    if (field?.nullableArray && values.length === 1 && values[0] === null) {
      result[name] = null
    } else {
      result[name] = field?.array ? values : values[0]
    }
  }
  return result
}
