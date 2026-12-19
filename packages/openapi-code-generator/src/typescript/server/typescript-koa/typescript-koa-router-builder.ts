import type {Input} from "../../../core/input.ts"
import {isDefined, titleCase} from "../../../core/utils.ts"
import type {ServerImplementationMethod} from "../../../templates.types.ts"
import type {ImportBuilder} from "../../common/import-builder.ts"
import type {SchemaBuilder} from "../../common/schema-builders/schema-builder.ts"
import type {TypeBuilder} from "../../common/type-builder/type-builder.ts"
import {
  constStatement,
  object,
  quotedStringLiteral,
} from "../../common/type-utils.ts"
import {
  buildExport,
  unsupportedRequestBodyComment,
} from "../../common/typescript-common.ts"
import {AbstractRouterBuilder} from "../abstract-router-builder.ts"
import type {
  ServerOperationBuilder,
  ServerSymbols,
} from "../server-operation-builder.ts"

export class KoaRouterBuilder extends AbstractRouterBuilder {
  private readonly operationTypes: {
    operationId: string
    statements: string[]
  }[] = []

  constructor(
    filename: string,
    name: string,
    input: Input,
    imports: ImportBuilder,
    types: TypeBuilder,
    schemaBuilder: SchemaBuilder,
    private readonly implementationMethod: ServerImplementationMethod,
  ) {
    super(filename, name, input, imports, types, schemaBuilder)
  }

  protected buildImports(): void {
    this.imports
      .from("@nahkies/typescript-koa-runtime/server")
      .add(
        "KoaRuntimeResponse",
        "startServer",
        "parseQueryParameters",
        "parseOctetStream",
        "handleResponse",
        "handleImplementationError",
      )
      .addType(
        "KoaRuntimeResponder",
        "Res",
        "Params",
        "StatusCode",
        "StatusCode2xx",
        "StatusCode3xx",
        "StatusCode4xx",
        "StatusCode5xx",
        "SkipResponse",
      )

    this.imports
      .from("@nahkies/typescript-koa-runtime/errors")
      .add("KoaRuntimeError", "RequestInputType")

    this.imports
      .from("@koa/router")
      .addType("RouterContext", "RouterMiddleware")
      .all("KoaRouter")

    const schemaBuilderType = this.schemaBuilder.type

    switch (schemaBuilderType) {
      case "joi": {
        this.imports
          .from("@nahkies/typescript-koa-runtime/joi")
          .add("parseRequestInput", "responseValidationFactory")
        break
      }
      case "zod-v3": {
        this.imports
          .from("@nahkies/typescript-koa-runtime/zod-v3")
          .add("parseRequestInput", "responseValidationFactory")
        break
      }
      case "zod-v4": {
        this.imports
          .from("@nahkies/typescript-koa-runtime/zod-v4")
          .add("parseRequestInput", "responseValidationFactory")
        break
      }
      default: {
        throw new Error(
          `unsupported schema builder type '${schemaBuilderType satisfies never}'`,
        )
      }
    }
  }

  protected buildOperation(builder: ServerOperationBuilder): string {
    const statements: string[] = []

    const symbols = this.operationSymbols(builder.operationId)
    const params = builder.parameters()

    if (params.path.schema) {
      statements.push(constStatement(params.path.name, params.path.schema))
    }

    if (params.query.schema) {
      statements.push(constStatement(params.query.name, params.query.schema))
    }

    if (params.header.schema) {
      statements.push(constStatement(params.header.name, params.header.schema))
    }

    const responseSchemas = builder.responseSchemas()
    const responder = builder.responder(
      "KoaRuntimeResponder",
      "KoaRuntimeResponse",
    )

    this.operationTypes.push({
      operationId: builder.operationId,
      statements: [
        buildExport({
          name: symbols.responderName,
          value: responder.type,
          kind: "type",
        }),
        buildExport({
          name: symbols.implTypeName,
          value: `(
                    params: ${params.type},
                    respond: ${symbols.responderName},
                    ctx: RouterContext,
                  ) => Promise<KoaRuntimeResponse<unknown> | ${[
                    ...responseSchemas.specific.map(
                      (it) => `Res<${it.statusType}, ${it.type}>`,
                    ),
                    responseSchemas.defaultResponse &&
                      `Res<StatusCode, ${responseSchemas.defaultResponse.type}>`,
                    "typeof SkipResponse",
                  ]
                    .filter(isDefined)
                    .join(" | ")}>`,
          kind: "type",
        }),
      ],
    })

    const inputObject = object([
      this.parseRequestInput("params", {
        name: params.path.name,
        schema: params.path.schema,
        source: "ctx.params",
        type: "RequestInputType.RouteParam",
      }),
      this.parseRequestInput("query", {
        name: params.query.name,
        schema: params.query.schema,
        source: params.query.isSimpleQuery
          ? `ctx.query`
          : `parseQueryParameters(ctx.querystring, ${JSON.stringify(params.query.parameters)})`,
        type: "RequestInputType.QueryString",
      }),
      this.parseRequestInput("body", {
        name: params.body.schema,
        schema: params.body.schema,
        source: params.body.isBinary
          ? `await parseOctetStream(ctx, ${typeof params.body.maxSize === "string" ? quotedStringLiteral(params.body.maxSize) : params.body.maxSize})`
          : `Reflect.get(ctx.request, "body")`,
        type: `RequestInputType.RequestBody`,
        comment:
          params.body.schema && params.body.unsupportedContentTypes.length > 0
            ? unsupportedRequestBodyComment(params.body.unsupportedContentTypes)
            : "",
      }) +
        (params.body.schema && params.body.unsupportedContentTypes.length > 0
          ? " as never"
          : ""),
      this.parseRequestInput("headers", {
        name: params.header.name,
        schema: params.header.schema,
        source: 'Reflect.get(ctx.request, "headers")',
        type: "RequestInputType.RequestHeader",
      }),
    ])

    statements.push(`
const ${symbols.responseBodyValidator} = ${builder.responseValidator()}

router.${builder.method.toLowerCase()}('${symbols.implPropName}','${builder.route}', async (ctx) => {
   const input = ${inputObject}

   const responder = ${responder.implementation}

   await implementation.${symbols.implPropName}(input, responder, ctx)
    .catch(handleImplementationError)
    .then(handleResponse(ctx, ${symbols.responseBodyValidator}))
})`)

    return statements.join("\n\n")
  }

  protected operationSymbols(operationId: string): ServerSymbols {
    return {
      implPropName: operationId,
      implTypeName: titleCase(operationId),
      responderName: `${titleCase(operationId)}Responder`,
      responseBodyValidator: `${operationId}ResponseValidator`,
    }
  }

  implementationExport(name: string): string {
    switch (this.implementationMethod) {
      case "type":
      case "interface": {
        return buildExport({
          name,
          value: object(
            this.operationTypes
              .map((it) => this.operationSymbols(it.operationId))
              .map((it) => `${it.implPropName}: ${it.implTypeName}`)
              .join(","),
          ),
          kind: this.implementationMethod,
        })
      }

      case "abstract-class": {
        return buildExport({
          name,
          value: object(
            this.operationTypes
              .map((it) => this.operationSymbols(it.operationId))
              .map((it) => `abstract ${it.implPropName}: ${it.implTypeName}`)
              .join("\n"),
          ),
          kind: "abstract-class",
        })
      }

      default: {
        throw new Error(
          `server implementation method '${this.implementationMethod}' is not supported`,
        )
      }
    }
  }

  protected buildRouter(
    routerName: string,
    routerStatements: string[],
  ): string {
    const moduleName = titleCase(routerName)
    const implementationExportName = `${moduleName}Implementation`
    const createRouterExportName = `create${moduleName}Router`

    return `
${this.operationTypes.flatMap((it) => it.statements).join("\n\n")}

${this.implementationExport(implementationExportName)}

export function ${createRouterExportName}(implementation: ${implementationExportName}, options: {middleware?: RouterMiddleware[]} = {}): KoaRouter {
  const router = new KoaRouter(${this.routerUsesQueryOperation ? '{methods: ["HEAD", "OPTIONS", "GET", "PUT", "PATCH", "POST", "DELETE", "QUERY"] as const}' : ""})

  if(options.middleware?.length) {
    router.use(...options.middleware)
  }

  ${routerStatements.join("\n\n")}

  return router
}

${
  moduleName &&
  `
export {${createRouterExportName} as createRouter}
export ${this.implementationMethod === "type" || this.implementationMethod === "interface" ? "type" : ""} {${implementationExportName} as Implementation}
`
}
`
  }
}
