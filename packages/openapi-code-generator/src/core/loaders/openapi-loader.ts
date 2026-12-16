import path from "node:path"
import util from "node:util"
import {generationLib, VirtualDefinition} from "../generation-lib.ts"
import type {
  OpenapiDocument,
  Operation,
  Parameter,
  Path,
  Reference,
  RequestBody,
  Response,
  Schema,
  xInternalPreproccess,
} from "../openapi-types.ts"
import {isRef} from "../openapi-utils.ts"
import type {IOpenapiValidator} from "../openapi-validator.ts"
import type {GenericLoader} from "./generic.loader.ts"
import type {TypespecLoader} from "./typespec.loader.ts"
import {isRemote} from "./utils.ts"

export class OpenapiLoader {
  private readonly virtualLibrary = new Map<string, VirtualDefinition>()
  private readonly library = new Map<string, OpenapiDocument>()
  private readonly jsonSchemas = new Map<string, Schema>()

  private constructor(
    private readonly entryPointKey: string,
    private readonly config: {titleOverride: string | undefined},
    private readonly validator: IOpenapiValidator,
    private readonly genericLoader: GenericLoader,
  ) {
    this.virtualLibrary.set(generationLib.key, generationLib)
    this.library.set(generationLib.key, generationLib.definition)
  }

  addVirtualType(context: string, name: string, schema: Schema): Reference {
    const def =
      this.virtualLibrary.get(context) ?? new VirtualDefinition(context)
    this.virtualLibrary.set(context, def)
    this.library.set(context, def.definition)
    def.addSchema(name, schema)

    return {$ref: `${context}#/components/schemas/${name}`}
  }

  get entryPoint(): OpenapiDocument {
    const result = this.library.get(this.entryPointKey)

    if (!result) {
      throw new Error(`missing entryPoint for key '${this.entryPointKey}'`)
    }

    return result
  }

  allDocuments(): OpenapiDocument[] {
    return Array.from(this.library.values())
  }

  private readonly jsonSchemaRefs = new Set<string>()

  plainSchemaRefs(): string[] {
    if (this.jsonSchemas.size) {
      return [...this.jsonSchemaRefs]
    }
    return Object.keys(this.entryPoint.components?.schemas ?? {}).map(
      (name) => `${this.entryPointKey}#/components/schemas/${name}`,
    )
  }

  get isJsonSchema() {
    return this.jsonSchemas.size > 0
  }

  paths(maybeRef: Reference | Path): Path {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  operation(maybeRef: Reference | Operation): Operation {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  requestBody(maybeRef: Reference | RequestBody): RequestBody {
    return isRef(maybeRef) ? this.$ref<RequestBody>(maybeRef) : maybeRef
  }

  response(maybeRef: Reference | Response): Response {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  parameter(maybeRef: Reference | Parameter): Parameter {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  schema(maybeRef: Reference | Schema): Schema {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  preprocess(maybeRef: Reference | xInternalPreproccess): xInternalPreproccess {
    return isRef(maybeRef) ? this.$ref(maybeRef) : maybeRef
  }

  private $ref<T>({$ref}: Reference, visited = new Set<string>()): T {
    if (visited.has($ref)) {
      throw new Error(`Circular $ref alias: '${$ref}'`)
    }
    visited.add($ref)
    const [key, objPath] = $ref.split("#")

    // biome-ignore lint/suspicious/noExplicitAny: dynamic
    const obj: any = key && (this.library.get(key) ?? this.jsonSchemas.get(key))

    if (!key || !obj) {
      throw new Error(`could not load $ref, key not loaded. $ref: '${$ref}'`)
    }

    if (!objPath) {
      return this.jsonSchemas.has(key) && isRef(obj)
        ? this.$ref(obj, visited)
        : obj
    }

    const segments = objPath
      .split("/")
      .map(decodeSegment)
      .filter((it) => !!it)

    let result = obj

    for (const segment of segments) {
      if (!Object.hasOwn(result, segment) || !result[segment]) {
        throw new Error(`could not load $ref, path not found. $ref: '${$ref}'`)
      }
      result = result[segment]
    }

    if (isRef(result)) {
      return this.$ref(result, visited)
    }

    return result

    function decodeSegment(segment: string) {
      return segment
        .replace(/~1/g, "/")
        .replace(/~0/g, "~")
        .replace(/%7B/g, "{")
        .replace(/%7D/g, "}")
    }
  }

  private async loadFile(file: string) {
    if (this.library.has(file)) {
      return
    }

    const [loadedFrom, definition] = await this.genericLoader.loadFile(file)
    await this.loadFileContent(loadedFrom, definition)
  }

  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  private async loadFileContent(loadedFrom: string, definition: any) {
    await this.validator.validate(loadedFrom, definition)

    this.library.set(loadedFrom, definition)
    await this.normalizeRefs(loadedFrom, definition)

    if (this.config.titleOverride) {
      this.entryPoint.info.title = this.config.titleOverride
    }
  }

  private async loadJsonSchema(file: string) {
    if (this.jsonSchemas.has(file)) {
      return
    }
    const [loadedFrom, definition] = await this.genericLoader.loadFile(file)
    await this.validator.validate(
      loadedFrom,
      definition,
      undefined,
      "json-schema",
    )

    if (
      !definition ||
      typeof definition !== "object" ||
      Array.isArray(definition)
    ) {
      throw new Error(`Expected a JSON Schema object in '${loadedFrom}'`)
    }
    this.jsonSchemas.set(loadedFrom, definition as Schema)
    this.jsonSchemaRefs.add(loadedFrom)
    await this.normalizeRefs(loadedFrom, definition)
  }

  // biome-ignore lint/suspicious/noExplicitAny: dynamic
  private async normalizeRefs(loadedFrom: string, obj: any) {
    for (const key in obj) {
      if (!Object.hasOwn(obj, key)) {
        continue
      }

      // TODO: allowing $ref to be used anywhere, makes it tricky
      //       for things like an object property named '$ref', such
      //       as on the SCIM v2 Group member schema. Hack around by
      //       sniffing if it looks like an actual $ref or not.
      if (
        key === "$ref" &&
        typeof obj[key] === "string" &&
        (this.isJsonSchema || obj[key].includes("#"))
      ) {
        const raw = obj[key]
        const normalized = normalizeRef(
          raw.includes("#") ? raw : `${raw}#`,
          loadedFrom,
        )
        const $ref = this.isJsonSchema
          ? normalized.replace(/#$/, "")
          : normalized
        obj[key] = $ref

        if (this.isJsonSchema) {
          this.jsonSchemaRefs.add($ref)
          await this.loadJsonSchema(pathFromRef($ref))
        } else {
          await this.loadFile(pathFromRef($ref))
        }
      } else if (typeof obj[key] === "object" && obj[key]) {
        await this.normalizeRefs(loadedFrom, obj[key])
      }
    }
  }

  static async createFromLiteral(
    value: object,
    validator: IOpenapiValidator,
    genericLoader: GenericLoader,
  ): Promise<OpenapiLoader> {
    const loader = new OpenapiLoader(
      "input.yaml",
      {titleOverride: undefined},
      validator,
      genericLoader,
    )

    await loader.loadFileContent("input.yaml", value)

    return loader
  }

  static async create(
    config: {
      entryPoint: string
      fileType: "openapi3" | "typespec" | "json-schema"
      titleOverride: string | undefined
    },
    validator: IOpenapiValidator,
    genericLoader: GenericLoader,
    typespecLoader: TypespecLoader,
  ): Promise<OpenapiLoader> {
    const entryPoint = isRemote(config.entryPoint)
      ? config.entryPoint
      : path.resolve(config.entryPoint)

    const loader = new OpenapiLoader(
      entryPoint,
      {titleOverride: config.titleOverride},
      validator,
      genericLoader,
    )

    switch (config.fileType) {
      case "openapi3": {
        await loader.loadFile(entryPoint)
        break
      }

      case "typespec": {
        const openapi =
          await typespecLoader.compileTypeSpecToOpenAPI3(entryPoint)
        await loader.loadFileContent(entryPoint, openapi)
        break
      }
      case "json-schema": {
        const isDir =
          !isRemote(entryPoint) &&
          (await genericLoader.fsAdaptor.isDir(entryPoint))

        const files = isDir
          ? (await genericLoader.fsAdaptor.readDir(entryPoint)).filter(
              (it) =>
                it.endsWith(".json") ||
                it.endsWith(".yaml") ||
                it.endsWith(".yml"),
            )
          : [entryPoint]

        if (!files.length) {
          throw new Error(`No JSON Schema files found in '${entryPoint}'`)
        }
        for (const file of files.sort()) {
          await loader.loadJsonSchema(file)
        }
        break
      }
      default: {
        throw new Error(`unsupported file type '${config.fileType}'`)
      }
    }

    return loader
  }

  toJSON(): Record<string, unknown> {
    return Array.from(this.library.keys()).reduce(
      (acc, key) => {
        const {title, version} = this.library.get(key)?.info ?? {}
        acc[prettyKey(key)] = {title, version}
        return acc
      },
      {} as Record<string, unknown>,
    )
  }

  toString(): string {
    return `loaded ${this.library.size} files: ${Array.from(this.library.keys())
      .map(prettyKey)
      .join(", ")}`
  }

  [util.inspect.custom](): Record<string, unknown> {
    return this.toJSON()
  }
}

export function normalizeRef($ref: string, loadedFrom: string) {
  let [file, objPath] = $ref.split("#")

  if (file === undefined || objPath === undefined) {
    throw new Error(`invalid $ref '${$ref}'`)
  }

  if (file === "") {
    return objPath ? `${loadedFrom}#${objPath}` : `${loadedFrom}`
  }

  if (isRemote(file)) {
    return $ref
  }

  if (path.isAbsolute(file)) {
    return $ref
  }

  if (isRemote(loadedFrom)) {
    file = new URL(file, loadedFrom).toString()
  } else {
    file = path.resolve(path.dirname(loadedFrom), file)
  }

  return objPath ? `${file}#${objPath}` : file
}

export function pathFromRef($ref: string) {
  const path = $ref.split("#")[0]

  if (!path) {
    throw new Error(`invalid $ref '${$ref}'`)
  }

  return path
}

function prettyKey(key: string) {
  return key.replace(process.cwd(), "")
}
