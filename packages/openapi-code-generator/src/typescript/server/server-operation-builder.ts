import type {
  QueryParameter,
  SchemaStructure,
} from "@nahkies/typescript-common-runtime/query-parser"
import type {SizeLimit} from "@nahkies/typescript-common-runtime/request-bodies/octet-stream"
import type {Input} from "../../core/input.ts"
import {logger} from "../../core/logger.ts"
import type {
  IRContentType,
  IRModel,
  IROperation,
} from "../../core/openapi-types-normalized.ts"
import {extractPlaceholders} from "../../core/openapi-utils.ts"
import {convertBytesToHuman} from "../../core/utils.ts"
import type {SchemaBuilder} from "../common/schema-builders/schema-builder.ts"
import type {TypeBuilder} from "../common/type-builder/type-builder.ts"
import {intersect, object} from "../common/type-utils.ts"
import {
  requestBodyAsParameter,
  statusStringToType,
} from "../common/typescript-common.ts"

export type ServerSymbols = {
  implPropName: string
  implTypeName: string
  responderName: string
  responseBodyValidator: string
}

export type ServerOperationResponseSchemas = {
  specific: {
    statusString: string
    statusType: string
    schema: string
    type: string
    isWildCard: boolean
  }[]
  defaultResponse?:
    | {
        type: string
        schema: string
      }
    | undefined
}

export type Parameters = {
  type: string
  path: {
    name: string
    schema: string | undefined
    type: string
  }
  query: {
    name: string
    schema: string | undefined
    type: string
    parameters: QueryParameter[]
    isSimpleQuery: boolean
  }
  header: {
    name: string
    schema: string | undefined
    type: string
  }
  body: {
    unsupportedContentTypes: IRContentType[]
    isBinary: boolean
    schema: string | undefined
    type: string
    isRequired: boolean
    maxSize: SizeLimit
  }
}

export class ServerOperationBuilder {
  constructor(
    private readonly operation: IROperation,
    private readonly input: Input,
    private readonly types: TypeBuilder,
    private readonly schemaBuilder: SchemaBuilder,
    private readonly config: {
      requestBody: {
        supportedContentTypes: readonly IRContentType[]
        defaultMaxSize: SizeLimit
      }
    },
  ) {}

  get operationId(): string {
    return this.operation.operationId
  }

  get route(): string {
    const {route, parameters} = this.operation

    const placeholders = extractPlaceholders(route)

    return placeholders.reduce((result, {placeholder, wholeString}) => {
      if (!placeholder) {
        throw new Error(
          `invalid route parameter placeholder in route '${route}'`,
        )
      }

      const parameter = parameters.path.list.find(
        (it) => it.name === placeholder,
      )

      if (!parameter) {
        throw new Error(
          `invalid route ${route}. missing path parameter for '${placeholder}'`,
        )
      }

      return result.replace(wholeString, `:${placeholder}`)
    }, route)
  }

  get method(): string {
    return this.operation.method
  }

  parameters(): Parameters {
    const path = this.pathParameters()
    const query = this.queryParameters()
    const header = this.headerParameters()
    const body = this.requestBodyParameter()

    const type = `Params<
      ${path.type},
      ${query.type},
      ${body.type + (body.type === "void" || body.isRequired ? "" : " | undefined")},
      ${header.type}
    >`

    return {type, path, query, header, body}
  }

  responseValidator(): string {
    const {specific, defaultResponse} = this.responseSchemas()

    const pairs = specific.map((it) => `["${it.statusString}", ${it.schema}]`)

    return `responseValidationFactory([${pairs}], ${defaultResponse?.schema})`
  }

  responder(
    responderType: string,
    runtimeResponseType: string,
  ): {
    implementation: string
    type: string
  } {
    const {specific, defaultResponse} = this.responseSchemas()

    const type = intersect(
      object([
        ...specific.map((it) =>
          it.isWildCard
            ? `with${it.statusType}(status: ${it.statusType}): ${runtimeResponseType}<${it.type}>`
            : `with${it.statusType}(): ${runtimeResponseType}<${it.type}>`,
        ),
        defaultResponse &&
          `withDefault(status: StatusCode): ${runtimeResponseType}<${defaultResponse.type}>`,
      ]),
      responderType,
    )

    const implementation = object([
      ...specific.map((it) =>
        it.isWildCard
          ? `with${it.statusType}(status: ${it.statusType}) {return new ${runtimeResponseType}<${it.type}>(status) }`
          : `with${it.statusType}() {return new ${runtimeResponseType}<${it.type}>(${it.statusType}) }`,
      ),
      defaultResponse &&
        `withDefault(status: StatusCode) { return new ${runtimeResponseType}<${defaultResponse.type}>(status) }`,
      `withStatus(status: StatusCode) { return new ${runtimeResponseType}(status)}`,
    ])

    return {implementation, type}
  }

  private pathParameters(): Parameters["path"] {
    const $ref = this.operation.parameters.path.$ref

    const schema = $ref
      ? this.schemaBuilder.fromModel(this.input.schema($ref), true, true)
      : undefined

    let type = "void"

    if ($ref && schema) {
      type = this.types.schemaObjectToType($ref)
    }

    return {name: this.operation.parameters.path.name, schema: schema, type}
  }

  private queryParameters(): Parameters["query"] {
    const $ref = this.operation.parameters.query.$ref
    const parameters = this.operation.parameters.query.list

    const schema = $ref
      ? this.schemaBuilder.fromModel(this.input.schema($ref), true, true)
      : undefined

    let type = "void"

    if ($ref && schema) {
      type = this.types.schemaObjectToType($ref)
    }

    const reflectionParameters = parameters.map((it) => ({
      name: it.name,
      explode: it.explode,
      style: it.style,
      schema: this.queryParameterRuntimeSchema(this.input.schema(it.schema)),
    }))

    // When all the query parameters are primitives, we don't need to do custom parsing, as server frameworks
    // will already parse them naively.
    const isSimpleQuery = reflectionParameters.every(
      (it) =>
        it.schema.type !== "object" &&
        (it.schema.type !== "array" ||
          (it.schema.items.type !== "object" &&
            it.schema.items.type !== "array" &&
            it.style === "form" &&
            it.explode)),
    )

    return {
      name: this.operation.parameters.query.name,
      schema: schema,
      type,
      parameters: reflectionParameters,
      isSimpleQuery,
    }
  }

  private queryParameterRuntimeSchema(schema: IRModel): SchemaStructure {
    const type = schema.type

    switch (type) {
      case "string":
      case "number":
      case "boolean":
      case "null": {
        return {type}
      }
      case "array": {
        return {
          type: "array",
          items: this.queryParameterRuntimeSchema(
            this.input.schema(schema.items),
          ),
        }
      }

      case "const": {
        const type =
          typeof schema.value === "number"
            ? "number"
            : typeof schema.value === "boolean"
              ? "boolean"
              : "string"
        return {type}
      }

      case "intersection": {
        // todo: figure out if this can be done better
        logger.error(
          `server templates don't fully support intersection-typed query parameters`,
        )
        return this.queryParameterRuntimeSchema(
          this.input.schema(schema.schemas[0]),
        )
      }

      case "union": {
        // todo: figure out if this can be done better
        logger.error(
          `server templates don't fully support union-typed query parameters`,
        )
        return this.queryParameterRuntimeSchema(
          this.input.schema(schema.schemas[0]),
        )
      }

      case "object": {
        const properties: Record<string, SchemaStructure> = {}

        for (const key in schema.properties) {
          properties[key] = this.queryParameterRuntimeSchema(
            this.input.schema(
              schema.properties[key] ?? {
                isIRModel: true,
                nullable: false,
                type: "any",
              },
            ),
          )
        }

        return {
          type: "object",
          properties,
        }
      }

      case "record": {
        logger.error(
          "additionalProperties/record style objects not supported in query parameters.",
        )
        return {
          type: "object",
          properties: {},
        }
      }

      case "binary": {
        return {type: "string"}
      }

      default: {
        throw new Error(
          `unsupported query parameter schema type '${type satisfies "any" | "never" | "record"}'`,
        )
      }
    }
  }

  private headerParameters(): Parameters["header"] {
    const $ref = this.operation.parameters.header.$ref

    const schema = $ref
      ? this.schemaBuilder.fromModel(this.input.schema($ref), true, true)
      : undefined

    let type = "void"

    if ($ref && schema) {
      type = this.types.schemaObjectToType($ref)
    }

    return {name: this.operation.parameters.header.name, schema: schema, type}
  }

  private requestBodyParameter(): Parameters["body"] {
    const requestBody = requestBodyAsParameter(
      this.operation,
      this.config.requestBody.supportedContentTypes,
    )

    const isRequired = Boolean(requestBody?.parameter?.required)

    const deferenced = requestBody?.parameter
      ? this.input.schema(requestBody?.parameter.schema)
      : undefined

    const schema = requestBody?.parameter
      ? this.schemaBuilder.fromModel(
          requestBody.parameter.schema,
          requestBody.parameter.required,
          true,
        )
      : undefined

    if (
      requestBody?.parameter &&
      !requestBody?.parameter.required &&
      this.input.isRecordNever(requestBody.parameter.schema)
    ) {
      logger.warn(
        `[${this.route}]: skipping optional requestBody parameter that resolves to Record<string, never>`,
      )
      return {
        type: "void",
        unsupportedContentTypes: [],
        isBinary: false,
        schema: undefined,
        isRequired: false,
        maxSize: this.config.requestBody.defaultMaxSize,
      }
    }

    let type = "void"

    if (schema && requestBody?.parameter) {
      type = this.types.schemaObjectToType(requestBody.parameter.schema)
    }

    return {
      unsupportedContentTypes:
        requestBody && !requestBody.isSupported ? requestBody.contentTypes : [],
      isBinary: requestBody?.serializer === "Blob",
      schema,
      type,
      isRequired,
      maxSize:
        (deferenced?.type === "binary" || deferenced?.type === "string") &&
        typeof deferenced.maxLength === "number"
          ? convertBytesToHuman(deferenced.maxLength)
          : this.config.requestBody.defaultMaxSize,
    }
  }

  responseSchemas(): ServerOperationResponseSchemas {
    const schemaBuilder = this.schemaBuilder
    const types = this.types

    return Object.entries(this.operation.responses ?? {}).reduce(
      (acc, [status, response]) => {
        const content = response.content?.at(-1)

        if (status === "default") {
          acc.defaultResponse = {
            schema: content
              ? schemaBuilder.fromModel(content.schema, true, true)
              : schemaBuilder.void(),
            type: content ? types.schemaObjectToType(content.schema) : "void",
          }
        } else {
          acc.specific.push({
            statusString: status,
            statusType: statusStringToType(status),
            type: content ? types.schemaObjectToType(content.schema) : "void",
            schema: content
              ? schemaBuilder.fromModel(content.schema, true, true)
              : schemaBuilder.void(),
            isWildCard: /^\d[xX]{2}$/.test(status),
          })
        }

        return acc
      },
      {
        specific: [],
        defaultResponse: undefined,
      } as ServerOperationResponseSchemas,
    )
  }
}
