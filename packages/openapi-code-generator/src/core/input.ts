import type {OpenapiLoader} from "./loaders/openapi-loader.ts"
import {logger} from "./logger.ts"
import {
  isBinaryMediaType,
  normalizeMultipart,
} from "./normalization/media-type.ts"
import {ParameterNormalizer} from "./normalization/parameter-normalizer.ts"
import {SchemaNormalizer} from "./normalization/schema-normalizer.ts"
import type {
  MediaType,
  Operation,
  Reference,
  RequestBody,
  Responses,
  Schema,
  Server,
  xInternalPreproccess,
} from "./openapi-types.ts"
import type {
  IRContentType,
  IREncoding,
  IRMediaType,
  IRModel,
  IROperation,
  IRPreprocess,
  IRRequestBody,
  IRResponse,
  IRServer,
  IRServerVariable,
  MaybeIRModel,
} from "./openapi-types-normalized.ts"
import {
  extractPlaceholders,
  isRef,
  parseContentType,
  parseContentTypeList,
} from "./openapi-utils.ts"
import {
  defaultSyntheticNameGenerator,
  type SyntheticNameGenerator,
} from "./synthetic-name-generator.ts"
import {camelCase, coalesce, isDefined, isHttpMethod} from "./utils.ts"

export type OperationGroup = {name: string; operations: IROperation[]}
export type OperationGroupStrategy = "none" | "first-tag" | "first-slug"

export type InputConfig = {
  extractInlineSchemas: boolean
  enumExtensibility: "open" | "closed"
}

export interface ISchemaProvider {
  schema(maybeRef: MaybeIRModel | Reference): IRModel
  allSchemas(): Record<string, MaybeIRModel>
  preprocess(maybePreprocess: Reference | xInternalPreproccess): IRPreprocess
}

export class Input implements ISchemaProvider {
  constructor(
    private loader: OpenapiLoader,
    readonly config: InputConfig,
    private readonly syntheticNameGenerator: SyntheticNameGenerator = defaultSyntheticNameGenerator,
    private readonly schemaNormalizer = new SchemaNormalizer(
      config,
      this,
      loader,
    ),
    private readonly parameterNormalizer = new ParameterNormalizer(
      loader,
      schemaNormalizer,
      syntheticNameGenerator,
    ),
  ) {}

  name(): string {
    return this.loader.entryPoint.info.title
  }

  servers(): IRServer[] {
    // todo: default of `{url: "/"}` where `/` is resolved relative to base path when generating from http specification
    return this.normalizeServers(coalesce(this.loader.entryPoint.servers, []))
  }

  allSchemas(): Record<string, IRModel> {
    const allDocuments = this.loader.allDocuments()

    const schemas = allDocuments.reduce(
      (acc, it) => {
        return Object.assign(acc, it.components?.schemas ?? {})
      },
      {} as {
        [schemaName: string]: Schema | Reference
      },
    )

    const normalized = Object.entries(schemas).map(
      ([name, schema]) =>
        [
          name,
          this.schemaNormalizer.normalize(this.loader.schema(schema)),
        ] as const,
    )

    return Object.fromEntries([...normalized, ...this.loader.virtualSchemas()])
  }

  groupedOperations(
    strategy: OperationGroupStrategy = "none",
  ): OperationGroup[] {
    switch (strategy) {
      case "none": {
        return [{name: "", operations: this.allOperations()}]
      }
      case "first-tag":
        return this.operationsByFirstTag()
      case "first-slug":
        return this.operationsByFirstSlug()
      default:
        throw new Error(`unsupported grouping strategy '${strategy}'`)
    }
  }

  allOperations(): IROperation[] {
    const result: IROperation[] = []

    for (let [route, paths] of Object.entries(
      this.loader.entryPoint.paths ?? [],
    )) {
      paths = this.loader.paths(paths)

      if (paths.additionalOperations) {
        throw new Error("additionalOperations are not supported")
      }

      const additionalAttributes = Object.fromEntries(
        Object.entries(paths).filter(
          ([key]) => key !== "parameters" && !isHttpMethod(key),
        ),
      )

      const methods = Object.fromEntries(
        Object.entries(paths).filter(([key]) => isHttpMethod(key)),
      ) as Record<string, Operation | Reference>

      for (let [method, definition] of Object.entries(methods)) {
        if (!definition) {
          continue
        }

        method = method.toUpperCase()

        if (!isHttpMethod(method)) {
          throw new Error(`unsupported method '${method}'`)
        }

        definition = this.loader.operation(definition)

        const operationId = this.normalizeOperationId(
          definition.operationId,
          method,
          route,
        )

        const parameters = (paths.parameters ?? []).concat(
          definition.parameters ?? [],
        )

        if (definition.callbacks) {
          throw new Error("callbacks are not supported")
        }

        result.push({
          ...additionalAttributes,
          route,
          method,
          servers: this.normalizeServers(
            coalesce(definition.servers, paths.servers, []),
          ),
          parameters: this.parameterNormalizer.normalizeParameters(
            operationId,
            parameters,
          ),
          operationId,
          tags: definition.tags ?? [],
          requestBody: this.normalizeRequestBodyObject(
            operationId,
            definition.requestBody,
          ),
          responses: this.normalizeResponsesObject(
            operationId,
            definition.responses,
          ),
          summary: definition.summary,
          description: definition.description,
          deprecated: definition.deprecated ?? false,
        })
      }
    }

    return result
  }

  private operationsByFirstTag(): OperationGroup[] {
    return this.groupOperations((operation) => {
      const tag = operation.tags[0]

      if (!tag) {
        return "generated"
      }

      return tag.toLowerCase()
    })
  }

  private operationsByFirstSlug(): OperationGroup[] {
    return this.groupOperations((operation) => {
      const slug = (
        operation.route.split("/").find((it) => !!it) ?? ""
      ).replace(/[{}]*/g, "")

      if (!slug) {
        return "generated"
      }

      return slug.toLowerCase()
    })
  }

  private groupOperations(
    groupBy: (operation: IROperation) => string | undefined,
  ): OperationGroup[] {
    return Object.entries(
      this.allOperations().reduce(
        (result, operation) => {
          const key = groupBy(operation)
          if (key) {
            const group = result[key] ?? []
            group.push(operation)

            result[key] = group
          } else {
            logger.warn("no group criteria for operation, skipping", {
              operation,
            })
          }

          return result
        },
        {} as Record<string, IROperation[]>,
      ),
    ).map(([name, operations]) => ({name, operations}))
  }

  schema(maybeRef: MaybeIRModel): IRModel {
    if (!isRef(maybeRef)) {
      return maybeRef
    }
    return (
      this.loader.virtualSchema(maybeRef) ??
      this.schemaNormalizer.normalize(this.loader.schema(maybeRef))
    )
  }

  isRecordNever(schemaObject: MaybeIRModel): boolean {
    const dereferenced = this.schema(schemaObject)

    return (
      dereferenced.type === "record" &&
      !isRef(dereferenced.value) &&
      dereferenced.value.type === "never"
    )
  }

  private isPrimitiveOrRef(schemaObject: MaybeIRModel): boolean {
    return (
      isRef(schemaObject) ||
      [
        "string",
        "binary",
        "number",
        "boolean",
        "null",
        "any",
        "never",
      ].includes(schemaObject.type) ||
      (schemaObject.type === "record" &&
        this.isPrimitiveOrRef(schemaObject.value)) ||
      (schemaObject.type === "array" &&
        this.isPrimitiveOrRef(schemaObject.items)) ||
      ((schemaObject.type === "union" ||
        schemaObject.type === "intersection") &&
        schemaObject.schemas.every((it) => this.isPrimitiveOrRef(it)))
    )
  }

  preprocess(maybePreprocess: Reference | xInternalPreproccess): IRPreprocess {
    return this.loader.preprocess(maybePreprocess)
  }

  private normalizeServers(servers: Server[]): IRServer[] {
    return servers
      .filter((it) => it.url)
      .map((it) => {
        const variables = Object.entries(it.variables ?? {}).map(
          ([key, value]): IRServerVariable => ({
            name: key,
            enum: value.enum ?? [],
            default: value.default,
            description: value.description,
          }),
        )

        const placeholders = extractPlaceholders(it.url)
          .map((it) => it.placeholder)
          .filter(isDefined)

        for (const placeholder of placeholders) {
          const variable = variables.find((it) => it.name === placeholder)

          if (!variable) {
            logger.warn(
              `missing placeholder variable for server url '${it.url}' - inserting variable of type string with no default`,
            )
            variables.push({
              name: placeholder,
              default: undefined,
              enum: [],
              description: undefined,
            })
          }
        }

        return {
          url: it.url,
          description: it.description,
          variables,
        }
      })
  }

  private normalizeRequestBodyObject(
    operationId: string,
    requestBody?: RequestBody | Reference,
  ): IRRequestBody | undefined {
    if (!requestBody) {
      return undefined
    }

    // biome-ignore lint/style/noParameterAssign: resolve $ref
    requestBody = this.loader.requestBody(requestBody)

    return {
      description: requestBody.description,
      // todo: this goes against the spec - future breaking change to flip to default of false.
      required: requestBody.required ?? true,
      content: this.normalizeMediaTypes(
        requestBody.content ?? {},
        operationId,
        "RequestBody",
        undefined,
      ),
    }
  }

  private normalizeResponsesObject(
    operationId: string,
    responses?: Responses,
  ):
    | {
        [statusCode: string]: IRResponse
      }
    | undefined {
    if (!responses) {
      return undefined
    }

    return Object.fromEntries(
      Object.entries(responses).map(([statusCode, response]) => {
        response = response ? this.loader.response(response) : {}

        return [
          statusCode,
          {
            headers: {},
            description: response.description,
            content: this.normalizeMediaTypes(
              response.content ?? {},
              operationId,
              "ResponseBody",
              statusCode,
            ),
          },
        ]
      }),
    )
  }

  private normalizeOperationId(
    operationId: string | undefined,
    method: string,
    route: string,
  ) {
    if (operationId) {
      return camelCase(operationId)
    }

    return camelCase([method, ...route.split("/")].join("-"))
  }

  private normalizeMediaTypes(
    mediaTypes: {
      [mediaType: string]: MediaType
    },
    operationId: string,
    context: "RequestBody" | "ResponseBody",
    statusCode: number | string | undefined,
  ) {
    const filtered = Object.entries(mediaTypes).flatMap(([raw, mediaType]) => {
      // todo: this should parseContentTypeList - media ranges are valid here
      const contentType = parseContentType(raw)

      if (!mediaType.schema) {
        // Sometimes people pass `{}` as the mediaType for eg: 204 responses, filter these out
        // unless it's a binary contentType, which OAS 3.1+ permits to be omitted entirely in this case.
        if (!isBinaryMediaType(contentType)) {
          return []
        }
      }

      return [{contentType, mediaType}]
    })

    const generatedNames = new Map<string, IRContentType>()
    const hasMultipleMediaTypes = filtered.length > 1

    return filtered.map(({contentType, mediaType}): IRMediaType => {
      const encoding = this.normalizeEncoding(
        contentType,
        mediaType.encoding,
        operationId,
      )
      const schema = this.schemaNormalizer.normalize(mediaType.schema ?? {})
      const body =
        context === "RequestBody" &&
        contentType.essence === "multipart/form-data"
          ? normalizeMultipart(this, schema, encoding)
          : {schema, encoding}

      return {
        contentType,
        schema: this.normalizeMediaTypeSchema(
          operationId,
          contentType,
          body.schema,
          context,
          statusCode,
          hasMultipleMediaTypes,
          generatedNames,
        ),
        encoding: body.encoding,
      }
    })
  }

  private normalizeEncoding(
    contentType: IRContentType,
    encoding: MediaType["encoding"],
    operationId: string,
  ) {
    if (!encoding) {
      return undefined
    }

    const multipart = contentType.essence === "multipart/form-data"

    const result: Record<string, IREncoding> = {}

    for (const [name, field] of Object.entries(encoding)) {
      /**
       * Note: we intentionally avoid assigning concrete default values to this object,
       *       preferring to leave them undefined. This is because it winds up in the
       *       generated code, and its preferable to keep it as compact as possible.
       */
      const part: IREncoding = {}

      if (field.explode !== undefined) {
        part.explode = field.explode
      }

      if (field.style !== undefined) {
        switch (field.style) {
          case "form":
          case "deepObject":
          case "spaceDelimited":
          case "pipeDelimited":
            part.style = field.style
            break
          default:
            throw new Error(
              `[${operationId}] Unsupported encoding style '${field.style}' for field '${name}'`,
            )
        }
      }

      if (multipart) {
        if (field.allowReserved !== undefined) {
          part.allowReserved = field.allowReserved
        }

        if (
          field.contentType &&
          !field.style &&
          field.explode === undefined &&
          field.allowReserved === undefined
        ) {
          part.contentType = parseContentTypeList(field.contentType)
        }

        const unsupportedHeaders = Object.entries(field.headers ?? {})
          .filter(([key, header]) => {
            const lower = key.toLowerCase()
            return (
              lower !== "content-type" &&
              lower !== "content-disposition" &&
              this.loader.header(header).required
            )
          })
          .map(([key]) => key)

        if (unsupportedHeaders.length) {
          logger.warn(
            `[${operationId}] Ignoring unsupported required multipart headers for field '${name}': ${unsupportedHeaders.join(", ")}. See RFC 7578 §4.8.`,
          )
        }
      }

      if (Object.keys(part).length) {
        result[name] = part
      }
    }

    return Object.keys(result).length ? result : undefined
  }

  private normalizeMediaTypeSchema(
    operationId: string,
    contentType: IRContentType,
    schema: MaybeIRModel,
    context: "RequestBody" | "ResponseBody",
    statusCode: number | string | undefined,
    hasMultipleMediaTypes: boolean,
    generatedNames: Map<string, IRContentType>,
  ): MaybeIRModel {
    if (isBinaryMediaType(contentType)) {
      // Specialize the body only. A shared component may also occur in JSON.
      const model = this.schema(schema)
      if (model.type === "any") {
        return {...model, type: "binary"}
      }
    }
    if (
      (context === "ResponseBody" && !this.config.extractInlineSchemas) ||
      isRef(schema) ||
      this.isPrimitiveOrRef(schema)
    ) {
      return schema
    }

    const syntheticName =
      context === "RequestBody"
        ? this.syntheticNameGenerator.forRequestBody({
            operationId,
            contentType,
            hasMultipleMediaTypes,
            config: this.config,
          })
        : this.syntheticNameGenerator.forResponseBody({
            operationId,
            contentType,
            statusCode,
            hasMultipleMediaTypes,
            config: this.config,
          })

    const previous = generatedNames.get(syntheticName)
    if (previous) {
      throw new Error(
        `Operation '${operationId}' generates the same model '${syntheticName}' for '${previous.raw}' and '${contentType.raw}'. Move the inline schemas to components.schemas and use $ref to give them distinct names.`,
      )
    }
    generatedNames.set(syntheticName, contentType)
    return this.loader.addVirtualType(operationId, syntheticName, schema)
  }
}
