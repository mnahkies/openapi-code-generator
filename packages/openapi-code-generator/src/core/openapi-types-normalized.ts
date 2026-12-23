import type {NonEmptyArray} from "@nahkies/typescript-common-runtime/types"
import type {Reference} from "./openapi-types.ts"
import type {HttpMethod} from "./utils.ts"

export interface IRRef {
  "x-internal-preprocess"?: MaybeIRPreprocess | undefined
  $ref: string
}

export interface IRModelBase {
  isIRModel: true
  // Note: meaningless for top level objects, maybe we can exclude these somehow in that case
  nullable: boolean /* false */
  // todo: bring back but support properly
  // readOnly: boolean /* false */
  default?: unknown | undefined
  "x-internal-preprocess"?: MaybeIRPreprocess | undefined
}

export type MaybeIRPreprocess = IRPreprocess | IRRef

export type IRPreprocess = {
  serialize?: {
    fn: string
    type?: string
  }
  deserialize?: {
    fn: string
    type?: string
  }
}

export type IRModelNumericFormat = "int32" | "int64" | "float" | "double"

export interface IRModelNumeric extends IRModelBase {
  type: "number"
  format?: IRModelNumericFormat | string | undefined
  enum?: number[] | undefined
  exclusiveMaximum?: number | undefined
  exclusiveMinimum?: number | undefined
  inclusiveMaximum?: number | undefined
  inclusiveMinimum?: number | undefined
  multipleOf?: number | undefined

  "x-enum-extensibility"?: "open" | "closed" | undefined
}

export type IRModelStringFormat =
  | "byte"
  | "date"
  | "date-time"
  | "password"
  | "email"

export interface IRModelString extends IRModelBase {
  type: "string"
  format?: IRModelStringFormat | string | undefined
  enum?: string[] | undefined
  maxLength?: number | undefined
  minLength?: number | undefined
  pattern?: string | undefined

  "x-enum-extensibility"?: "open" | "closed" | undefined
}

export interface IRModelBoolean extends IRModelBase {
  type: "boolean"
  enum?: string[] | undefined
}

/**
 * A literal constant value. Produced from the `const` keyword (OpenAPI 3.1) and
 * from enums with a single possible value. A constant is by definition not
 * extensible, so `x-enum-extensibility` never applies.
 */
export interface IRModelConst extends IRModelBase {
  type: "const"
  value: string | number | boolean
}

export interface IRModelIntersection extends IRModelBase {
  type: "intersection"
  schemas: NonEmptyArray<MaybeIRModel>
}

export interface IRModelUnion extends IRModelBase {
  // todo: distinguish between anyOf and oneOf union (exclusive union) to allow runtime validation
  //       of this.
  type: "union"
  schemas: NonEmptyArray<MaybeIRModel>

  discriminator?:
    | {
        propertyName: string
        mapping: {
          // todo: whilst the downstream schema generation supports IRModelObject, the normalizer ignores them and falls back to a union
          [propertyValue: string]: IRRef | IRModelObject
        }
        //todo: support defaultMapping
      }
    | undefined
}

export interface IRModelObject extends IRModelBase {
  type: "object"
  required: string[]
  properties: {[propertyName: string]: MaybeIRModel}
  additionalProperties: IRModelRecord | undefined
}

export interface IRModelAny extends IRModelBase {
  contentMediaType?: IRContentType | undefined
  contentEncoding?: string | undefined
  type: "any"
}

export interface IRModelRecord extends IRModelBase {
  type: "record"
  key: IRModelString | IRModelNumeric
  value: MaybeIRModel
}

export interface IRModelNever extends IRModelBase {
  type: "never"
}

export interface IRModelArray extends IRModelBase {
  type: "array"
  items: MaybeIRModel
  maxItems?: number | undefined
  minItems?: number | undefined
  uniqueItems: boolean
  // TODO: contains / maxContains / minContains
}

export interface IRModelNull extends IRModelBase {
  type: "null"
}

export interface IRModelBinary extends IRModelBase {
  contentMediaType?: IRContentType | undefined
  type: "binary"
  minLength?: number | undefined
  maxLength?: number | undefined
}

export type IRModel =
  | IRModelNumeric
  | IRModelString
  | IRModelBoolean
  | IRModelConst
  | IRModelBinary
  | IRModelObject
  | IRModelArray
  | IRModelAny
  | IRModelNull
  | IRModelRecord
  | IRModelNever
  | IRModelIntersection
  | IRModelUnion

export type MaybeIRModel = IRModel | IRRef

export interface IRServer {
  url: string
  description: string | undefined
  variables: IRServerVariable[]
}

export interface IRServerVariable {
  name: string
  enum: string[]
  default: string | undefined
  description: string | undefined
}

export interface IRParameterBase {
  name: string
  description: string | undefined
  required: boolean
  deprecated: boolean
  schema: MaybeIRModel
  explode: boolean | undefined
}

export interface IRParameterPath extends IRParameterBase {
  in: "path"
  // todo: matrix/label not supported
  style: "matrix" | "label" | "simple"
}

export interface IRParameterQuery extends IRParameterBase {
  in: "query"
  style: "form" | "spaceDelimited" | "pipeDelimited" | "deepObject" // default: form
  explode: boolean // default: true for form/cookie, false for other styles
  allowEmptyValue: boolean //default: false
}

export interface IRParameterHeader extends IRParameterBase {
  in: "header"
  style: "simple"
}

export interface IRParameterCookie extends IRParameterBase {
  in: "cookie"
  style: "form"
  // todo: openapi v3.2.0 - support style: "cookie"
  // | "cookie"
}

// note: not part of spec, but used internally
export interface IRParameterRequestBody extends IRParameterBase {
  in: "body"
}

export type IRParameter =
  | IRParameterPath
  | IRParameterQuery
  | IRParameterHeader
  | IRParameterRequestBody
  | IRParameterCookie

/**
 * name - variable name for generated code
 * $ref - location of the schema encapsulating params into an object
 * list - list of the parameters
 */
export interface IROperationParameters {
  all: IRParameter[]
  path: {name: string; list: IRParameterPath[]; $ref: Reference | undefined}
  query: {name: string; list: IRParameterQuery[]; $ref: Reference | undefined}
  header: {name: string; list: IRParameterHeader[]; $ref: Reference | undefined}
}

export interface IROperation {
  operationId: string

  route: string
  method: HttpMethod

  parameters: IROperationParameters

  tags: string[]
  requestBody: IRRequestBody | undefined
  responses:
    | {
        [statusCode: number]: IRResponse
        default?: IRResponse
      }
    | undefined
  summary: string | undefined
  description: string | undefined
  deprecated: boolean
  servers: IRServer[]
}

export interface IRRequestBody {
  description: string | undefined
  required: boolean
  content: IRMediaType[]
}

export interface IRResponse {
  // todo: https://github.com/mnahkies/openapi-code-generator/issues/45
  headers: unknown
  description: string | undefined
  content?: IRMediaType[]
}

export interface IRContentType {
  /**
   * Raw content-type from the input document. Prefer reading parsed fields.
   */
  readonly raw: string
  /**
   * The lowercase type/subtype without parameters, as defined by the WHATWG MIME Sniffing Standard.
   * eg: `application/json`, `multipart/form-data`
   * https://mimesniff.spec.whatwg.org/#mime-type-essence
   */
  readonly essence: string
  /**
   * The type, eg: `text`, `application`
   */
  readonly type: string
  /**
   * The subtype, eg: `plain`, `xml`, `json`
   */
  readonly subtype: string
}

export interface IRContentTypeList {
  readonly raw: string
  readonly types: readonly IRContentType[]
}

export interface IRMediaType {
  contentType: IRContentType
  schema: MaybeIRModel
  encoding?: Record<string, IREncoding> | undefined
}

export interface IREncoding {
  style?: "form" | "deepObject" | "spaceDelimited" | "pipeDelimited"
  explode?: boolean
  allowReserved?: boolean
  contentType?: IRContentTypeList
  /** Schema-derived alternatives for binary parts only. */
  binaryContentType?: IRContentTypeList
}
