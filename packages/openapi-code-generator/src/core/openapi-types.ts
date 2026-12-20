export interface OpenapiDocument {
  openapi: `3.${0 | 1 | 2}.${number}`
  info: Info
  servers?: Server[]
  externalDocs?: ExternalDocumentation
  security?: SecurityRequirement[]
  tags?: Tag[]
  paths?: Paths
  components?: Components
}

export interface Info {
  title: string
  version: string
  description?: string
  termsOfService?: string
  contact?: Contact
  license?: License
}

export interface Contact {
  name?: string
  url?: string
  email?: string
}

export interface License {
  name: string
  url?: string
}

export interface ExternalDocumentation {
  description?: string
  url: string
}

export interface Server {
  url: string
  description?: string
  variables?: {
    [k: string]: ServerVariable
  }
}

export interface ServerVariable {
  enum?: string[]
  default: string
  description?: string
}

export interface SecurityRequirement {
  // where string is a keyof OpenapiDefinition["components"]["securitySchemes"]
  [k: string]: string[]
}

export interface Tag {
  name: string
  description?: string
  externalDocs?: ExternalDocumentation
}

export interface Paths {
  [route: string]: PathItem | Reference
}

export interface PathItem {
  summary?: string
  description?: string
  servers?: Server[]
  parameters?: (Parameter | Reference)[]
  additionalOperations?: Record<string, Operation>
  query?: Operation
  get?: Operation
  put?: Operation
  post?: Operation
  delete?: Operation
  options?: Operation
  head?: Operation
  patch?: Operation
  trace?: Operation
}

export interface Operation {
  tags?: string[]
  summary?: string
  description?: string
  externalDocs?: ExternalDocumentation
  operationId?: string
  parameters?: (Parameter | Reference)[]
  requestBody?: RequestBody | Reference
  responses?: Responses
  callbacks?: {
    [key: string]: Callback | Reference
  }
  deprecated?: boolean
  security?: SecurityRequirement[]
  servers?: Server[]
}

export interface RequestBody {
  description?: string
  content: {
    [contentType: string]: MediaType
  }
  required?: boolean
}

export interface Responses {
  [statusCode: string]: Response | Reference | undefined

  default?: Response | Reference
}

export interface Response {
  summary?: string
  description?: string
  // todo: https://github.com/mnahkies/openapi-code-generator/issues/45
  headers?: {
    [headerName: string]: Header | Reference
  }
  content?: {
    [contentType: string]: MediaType
  }
  links?: {
    [linkName: string]: Link | Reference
  }
}

export interface Link {
  operationId?: string
  operationRef?: string
  parameters?: {
    [k: string]: unknown
  }
  requestBody?: unknown
  description?: string
  server?: Server
}

export interface Callback {
  [k: string]: PathItem
}

export interface MediaType {
  schema?: Schema | Reference
  // todo: support sequential media types
  // itemSchema?: Schema | Reference
  // example?: unknown
  // examples?: Record<string, Example>
  // todo: https://github.com/mnahkies/openapi-code-generator/issues/53
  encoding: Record<string, Encoding>
  // todo: support positional encoding
  // prefixEncoding?: Encoding[]
  // itemEncoding?: Encoding
}

export type Style =
  | "deepObject"
  | "form"
  | "label"
  | "matrix"
  | "pipeDelimited"
  | "simple"
  | "spaceDelimited"
  | "cookie"

export interface Encoding {
  contentType?: string
  headers?: Record<string, Header | Reference>

  // todo: support nested encoding
  // encoding?: Record<string, Encoding>
  // prefixEncoding?: Encoding[]
  // itemEncoding?: Encoding[]

  // for RFC6570-style serialization
  allowReserved?: boolean
  explode?: boolean
  style?: Style
}

export interface Components {
  schemas?: {
    [schemaName: string]: Schema | Reference
  }
  responses?: {
    [responseName: string]: Reference | Response
  }
  parameters?: {
    [parameterName: string]: Parameter | Reference
  }
  examples?: {
    [exampleName: string]: Example | Reference
  }
  requestBodies?: {
    [requestBodyName: string]: RequestBody | Reference
  }
  headers?: {
    [headerName: string]: Header | Reference
  }
  securitySchemes?: {
    [securitySchemaName: string]: SecurityScheme | Reference
  }
  links?: {
    [linkName: string]: Link | Reference
  }
  callbacks?: {
    [callbackName: string]: Callback | Reference
  }
  pathItems?: {
    [pathItemName: string]: PathItem | Reference
  }
  mediaTypes?: {
    [mediaTypeName: string]: MediaType | Reference
  }
}

export interface Header {
  description?: string
  required?: boolean
  deprecated?: boolean
  example?: unknown
  examples?: Record<string, Example | Reference>

  schema: Schema | Reference
  // todo: support content on headers (mutually exclusive with schema)
  //       must be map of exactly one key. unclear if media ranges allowed.
  // content?: {[mediaType: string]: MediaType|Reference}
}

export interface Parameter {
  name: string
  in: "path" | "query" | "header" | "cookie"
  // todo: openapi v3.2.0 - support querystring
  // | "querystring"
  schema: Schema | Reference
  // todo: support content on parameters (mutually exclusive with schema)
  //       must be map of exactly one key. unclear if media ranges allowed.
  // content?: {
  //   [contentType: string]: MediaType
  // }
  style?: Style
  explode?: boolean
  description?: string
  required?: boolean
  deprecated?: boolean
  allowEmptyValue?: boolean
}

export type SchemaType =
  | "integer"
  | "number"
  | "string"
  | "boolean"
  | "object"
  | "array"
  | "null" // only valid in OA 3.1
  // internal extension schema types
  | "any"
  | "never"
  | undefined

export interface SchemaBase {
  /**
   * JSON schema metadata properties
   * ref: {@link https://www.ietf.org/archive/id/draft-bhutton-json-schema-validation-01.html#name-a-vocabulary-for-basic-meta}
   */
  title?: string | undefined
  description?: string | undefined
  deprecated?: boolean | undefined
  readOnly?: boolean | undefined
  writeOnly?: boolean | undefined
  example?: unknown | undefined
  examples?: unknown[] | undefined
  default?: unknown | undefined

  type?: SchemaType | SchemaType[]
  oneOf?: (Schema | Reference)[] | undefined
  anyOf?: (Schema | Reference)[] | undefined
  enum?: (string | number | boolean | null)[] | undefined

  /**
   * JSON Schema `const` (OpenAPI 3.1). Functionally equivalent to an enum with
   * a single value; always normalized to {@link IRModelConst}.
   */
  const?: string | number | boolean | null | undefined

  /**
   * JSON schema string encoding properties
   * ref: {@link https://json-schema.org/understanding-json-schema/reference/non_json_data#example-1}
   */
  contentMediaType?: string | undefined
  contentEncoding?: "base64" | "base64url" | string | undefined
  // todo: support `contentSchema`

  /**
   * OpenAPI specific keywords
   */
  nullable?: boolean | undefined
  externalDocs?: ExternalDocumentation | undefined
  format?:
    | "int32"
    | "int64"
    | "float"
    | "double"
    | "byte"
    | "binary"
    | "date"
    | "date-time"
    | "password"
    | "email"
    | string
    | undefined

  /**
   * Custom extensions
   */
  "x-internal-preprocess"?: xInternalPreproccess | Reference | undefined
  "x-enum-extensibility"?: "open" | "closed" | undefined
}

export interface SchemaNumber extends SchemaBase {
  type: "number" | "integer"

  multipleOf?: number | undefined
  maximum?: number | undefined
  exclusiveMaximum?: boolean | number | undefined
  minimum?: number | undefined
  exclusiveMinimum?: boolean | number | undefined
}

export interface SchemaString extends SchemaBase {
  type: "string"

  maxLength?: number | undefined
  minLength?: number | undefined
  pattern?: string | undefined
}

export interface SchemaBoolean extends SchemaBase {
  type: "boolean"
}

export interface SchemaArray extends SchemaBase {
  type: "array"

  items?: Schema | Reference | undefined

  maxItems?: number | undefined
  minItems?: number | undefined
  uniqueItems?: boolean | undefined

  // maxContains
  // minContains
}

export interface SchemaObject extends SchemaBase {
  type?: "object" | undefined | "null" | SchemaType[]

  maxProperties?: number | undefined
  minProperties?: number | undefined
  required?: string[] /* [] */ | undefined
  not?: Schema | Reference | undefined
  allOf?: (Schema | Reference)[] | undefined

  properties?: {[propertyName: string]: Schema | Reference} | undefined
  additionalProperties?: boolean | Schema | Reference | undefined

  discriminator?: Discriminator | undefined
}

export interface SchemaAny extends SchemaBase {
  type: "any"
}

export interface SchemaNever extends SchemaBase {
  type: "never"
}

export type Schema =
  | SchemaNumber
  | SchemaString
  | SchemaBoolean
  | SchemaAny
  | SchemaNever
  | SchemaArray
  | SchemaObject

export interface xInternalPreproccess {
  serialize?: {
    fn: string
    type?: string
  }
  deserialize?: {
    fn: string
    type?: string
  }
}

export interface Discriminator {
  propertyName: string
  mapping?: {
    [propertyValue: string]: string
  }
  defaultMapping?: string
}

export interface Example {
  summary?: string
  description?: string
  dataValue?: unknown
  serializedValue?: string
  externalValue?: string
  value?: unknown
}

export interface Reference {
  "x-internal-preprocess"?: xInternalPreproccess | Reference | undefined
  $ref: string
}

export interface SecurityScheme {
  type: "apiKey" | "http" | "oauth2" | "openIdConnect"
  description?: string
  name: string
  in: "query" | "header" | "cookie"
  scheme?: string
  bearerFormat?: string
  flows?: unknown
  openIdConnectUrl?: string
}
