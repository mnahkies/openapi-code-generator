import {isNonEmptyArray} from "@nahkies/typescript-common-runtime/types"
import type {ISchemaProvider} from "../input.ts"
import type {
  IRContentType,
  IRContentTypeList,
  IREncoding,
  IRModel,
  IRModelBinary,
  MaybeIRModel,
} from "../openapi-types-normalized.ts"
import {isRef} from "../openapi-utils.ts"

export function isBinaryMediaType({type, essence}: IRContentType): boolean {
  return (
    essence === "application/octet-stream" ||
    essence === "application/pdf" ||
    essence === "application/zip" ||
    type === "audio" ||
    type === "video" ||
    (type === "image" && !essence.endsWith("+xml"))
  )
}

// An untyped schema only represents bytes in a binary-capable context.
// Typed strings, including base64 data, retain their wire representation.
function inferBinary(
  model: IRModel,
  contentType?: IRContentTypeList,
): IRModelBinary | undefined {
  if (model.type !== "any" || model.contentEncoding) {
    return undefined
  }
  const binary = contentType
    ? contentType.types.every(isBinaryMediaType)
    : model.contentMediaType && isBinaryMediaType(model.contentMediaType)
  return binary ? {...model, type: "binary"} : undefined
}

export function normalizeMultipart(
  input: ISchemaProvider,
  body: MaybeIRModel,
  encoding: Record<string, IREncoding> | undefined,
) {
  const encodings = new Map(Object.entries(encoding ?? {}))
  const inferred = new Map<string, Map<string, IRContentType>>()

  function part(name: string, schema: MaybeIRModel): MaybeIRModel {
    const model = input.schema(schema)
    const item = model.type === "array" ? input.schema(model.items) : model
    const explicit = encodings.get(name)
    const inferredBinary = inferBinary(item, explicit?.contentType)
    const field = inferredBinary ?? item
    if (!explicit && field.type === "binary" && field.contentMediaType) {
      const types = inferred.get(name) ?? new Map<string, IRContentType>()
      types.set(field.contentMediaType.raw, field.contentMediaType)
      inferred.set(name, types)
    }
    if (!inferredBinary) {
      return schema
    }
    return model.type === "array"
      ? {...model, items: inferredBinary}
      : inferredBinary
  }

  // Follow composition at the form boundary only. Properties of a nested JSON
  // object are not separate parts, even when they carry media annotations.
  function form(schema: MaybeIRModel, parents: Set<string>): MaybeIRModel {
    const model = input.schema(schema)
    if (model.type === "union" || model.type === "intersection") {
      if (isRef(schema) && parents.has(schema.$ref)) {
        return schema
      }
      const next = isRef(schema) ? new Set([...parents, schema.$ref]) : parents
      const schemas = model.schemas.map((branch) => form(branch, next))
      return isNonEmptyArray(schemas) &&
        schemas.some((branch, i) => branch !== model.schemas[i])
        ? {...model, schemas}
        : schema
    }
    if (model.type !== "object") {
      return schema
    }
    const properties = Object.entries(model.properties).map(
      ([name, value]) => [name, part(name, value)] as const,
    )
    return properties.some(([name, value]) => value !== model.properties[name])
      ? {...model, properties: Object.fromEntries(properties)}
      : schema
  }

  const schema = form(body, new Set())
  for (const [name, types] of inferred) {
    encodings.set(name, {
      binaryContentType: {
        raw: [...types.keys()].join(", "),
        types: [...types.values()],
      },
    })
  }
  return {
    schema,
    encoding: encodings.size ? Object.fromEntries(encodings) : undefined,
  }
}
