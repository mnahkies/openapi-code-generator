import type {MultipartRuntimeEncoding} from "@nahkies/typescript-common-runtime/request-bodies/multipart-form-data-serializer"
import {logger} from "../../core/logger.ts"
import type {
  IRContentType,
  IREncoding,
  IROperation,
  IRParameterRequestBody,
} from "../../core/openapi-types-normalized.ts"
import {isDefined} from "../../core/utils.ts"

export type MethodParameterDefinition = {
  name: string
  type: string
  required?: boolean
  default?: string | undefined
}

export type MethodDefinition = {
  name: string
  parameters: (MethodParameterDefinition | undefined)[]
  returnType: string
  overloads?: {
    parameters: (MethodParameterDefinition | undefined)[]
    returnType: string
  }[]
  body: string
}

export function combineParams(
  parameters: MethodParameterDefinition[],
  name = "p",
): MethodParameterDefinition | undefined {
  if (!parameters.length) {
    return undefined
  }

  const required = parameters.some((it) => it.required)

  return {
    name,
    type: `{
    ${params(parameters)}
    }`,
    required: true, // avoid "TS1015: Parameter cannot have question mark and initializer."
    default: !required ? "{}" : undefined,
  }
}

export function combineAndDestructureParams(
  parameters: MethodParameterDefinition[],
): MethodParameterDefinition | undefined {
  if (!parameters.length) {
    return undefined
  }

  return {
    name: `{
    ${parameters.map((it) => it.name).join(",\n")}
    }`,
    type: `{
    ${params(parameters)}
    }`,
  }
}

export function buildMethod({
  name,
  parameters,
  returnType,
  overloads = [],
  body,
}: MethodDefinition): string {
  return `
  ${overloads
    .map((it) => `${name}(${params(it.parameters)}): ${it.returnType};`)
    .join("\n")}
  ${name}(${params(parameters)}): ${returnType}
  {
    ${body}
  }`
}

export function asyncMethod({
  name,
  parameters,
  returnType,
  overloads = [],
  body,
}: MethodDefinition): string {
  return `
  ${overloads
    .map(
      (it) =>
        `async ${name}(${params(it.parameters)}): Promise<${it.returnType}>;`,
    )
    .join("\n")}
  async ${name}(${params(parameters)}): Promise<${returnType}>
  {
    ${body}
  }`
}

export type ExportDefinition =
  | {
      kind: "const"
      name: string
      type?: string
      value: string
    }
  | {
      kind: "type"
      name: string
      value: string
    }
  | {
      kind: "interface"
      name: string
      value: string
    }
  | {
      kind: "abstract-class"
      name: string
      value: string
    }

export function buildExport(args: ExportDefinition) {
  if (!args.value) {
    return ""
  }

  switch (args.kind) {
    case "const":
      return `export const ${args.name}${args.type ? `: ${args.type}` : ""} = ${
        args.value
      }`
    case "type":
      return `export type ${args.name} = ${args.value}`
    case "interface":
      return `export interface ${args.name} ${args.value}`
    case "abstract-class":
      return `export abstract class ${args.name} ${args.value}`
  }
}

export type Serializer =
  | "JSON.stringify"
  | "String"
  | "URLSearchParams"
  | "Blob"
  | "FormData"

function runtimeEncoding(
  encoding: Record<string, IREncoding>,
): Record<string, MultipartRuntimeEncoding> {
  return Object.fromEntries(
    Object.entries(encoding).map(
      ([name, {contentType, binaryContentType, ...options}]) => [
        name,
        {
          ...options,
          ...(contentType && {contentType: contentType.raw}),
          ...(binaryContentType && {binaryContentType: binaryContentType.raw}),
        },
      ],
    ),
  )
}

export type SupportedRequestBody = {
  isSupported: true
  parameter: IRParameterRequestBody
  contentType: IRContentType
  serializer: Serializer
  encoding?: Record<string, MultipartRuntimeEncoding> | undefined
}

export type RequestBodyAsParameter =
  | SupportedRequestBody
  | {
      isSupported: false
      parameter: IRParameterRequestBody
      contentTypes: IRContentType[]
      serializer: undefined
    }

export function unsupportedRequestBodyComment(
  contentTypes: readonly IRContentType[],
) {
  const names = contentTypes
    .map((it) => it.raw)
    .sort()
    .join(", ")
    .replaceAll(/[\r\n\u2028\u2029]/g, " ")
  return `// todo: request bodies with content-type '${names}' not yet supported`
}

function serializerForContentType(contentType: IRContentType): Serializer {
  switch (contentType.essence) {
    case "application/json":
    case "text/json":
    case "application/scim+json":
    case "application/merge-patch+json":
      return "JSON.stringify"

    case "text/plain":
    case "text/x-markdown":
      return "String"

    case "application/x-www-form-urlencoded":
      return "URLSearchParams"

    case "application/octet-stream":
      return "Blob"

    case "multipart/form-data":
      return "FormData"

    default: {
      throw new Error(`unsupported requestBody type '${contentType.raw}'`)
    }
  }
}

export function requestBodyAsParameter(
  operation: IROperation,
  supportedContentTypes: readonly IRContentType[],
): RequestBodyAsParameter | undefined {
  const {requestBody} = operation

  if (!requestBody) {
    return undefined
  }

  // todo: support multiple media types properly. https://github.com/mnahkies/openapi-code-generator/issues/42
  //       currently the first supported one is selected.
  const byEssence = new Map(
    requestBody.content.map((mediaType) => [
      mediaType.contentType.essence,
      mediaType,
    ]),
  )
  const mediaType = supportedContentTypes
    .map((supported) => byEssence.get(supported.essence))
    .find(isDefined)

  if (mediaType) {
    return {
      isSupported: true,
      contentType: mediaType.contentType,
      parameter: {
        name: "requestBody",
        description: requestBody.description,
        in: "body",
        required: requestBody.required,
        explode: undefined,
        schema: mediaType.schema,
        deprecated: false,
      },
      serializer: serializerForContentType(mediaType.contentType),
      encoding: mediaType.encoding && runtimeEncoding(mediaType.encoding),
    }
  }

  logger.warn("no supported content-type on defined request body ", {
    requestBody,
  })

  if (!requestBody.content.length) {
    return undefined
  }

  return {
    isSupported: false,
    contentTypes: requestBody.content.map((it) => it.contentType),
    parameter: {
      name: "requestBody",
      description: requestBody.description,
      in: "body",
      required: requestBody.required,
      explode: undefined,
      schema: {
        isIRModel: true,
        type: "never",
        nullable: false,
      },
      deprecated: false,
    },
    serializer: undefined,
  }
}

export function statusStringToType(status: string): string {
  if (/^\d+$/.test(status)) {
    return status
  }
  if (/^\d[xX]{2}$/.test(status)) {
    return `StatusCode${status[0]}xx`
  }
  if (status === "default") {
    return "StatusCode"
  }

  throw new Error(`unexpected status string '${status}'`)
}

export function ifElseIfBuilder(
  parts: ({condition?: string; body: string} | undefined)[],
) {
  const result = []

  const definedParts = parts
    .filter(isDefined)
    .sort((a, b) => (a.condition && !b.condition ? -1 : 1))

  for (const {condition, body} of definedParts) {
    if (result.length === 0 && condition) {
      result.push(`if(${condition}) { ${body} }`)
    } else if (condition) {
      result.push(`else if(${condition}) { ${body} }`)
    } else if (result.length > 0) {
      result.push(`else { ${body} }`)
    } else {
      result.push(body)
    }
  }

  return result.join("\n")
}

// todo: do we need to quote names sometimes here?
function params(
  parameters: (MethodParameterDefinition | undefined)[],
  quoteNames = false,
): string {
  return parameters
    .filter(isDefined)
    .map((param) => {
      const name = quoteNames ? `"${param.name}"` : param.name
      return `${name}${param.required === false ? "?" : ""}: ${param.type} ${
        param.default ? `= ${param.default}` : ""
      }`
    })
    .join(",")
}
