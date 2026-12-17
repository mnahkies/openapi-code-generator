import type {
  HeaderParams,
  QueryParams,
  Server,
  StatusCode,
  StatusCode1xx,
  StatusCode2xx,
  StatusCode3xx,
  StatusCode4xx,
  StatusCode5xx,
} from "@nahkies/typescript-common-runtime/types"

export type {
  HeaderParams,
  QueryParams,
  Server,
  StatusCode,
  StatusCode1xx,
  StatusCode2xx,
  StatusCode3xx,
  StatusCode4xx,
  StatusCode5xx,
}

export interface Res<Status extends StatusCode, JsonBody> extends Response {
  status: Status
  json: () => Promise<JsonBody>
}

export interface BlobRes<Status extends StatusCode> extends Response {
  readonly status: Status
  json: never
  text: never
  formData: never
  clone(): BlobRes<Status>
}

export interface AbstractFetchClientConfig {
  basePath: string
  defaultHeaders?: Record<string, string>
  defaultTimeout?: number
}

// fetch HeadersInit type
export type HeaderValue = string | readonly string[] | undefined

export type HeadersInit =
  | string[][]
  | readonly (readonly [string, string])[]
  | Iterable<readonly [string, string]>
  | Record<string, HeaderValue>
  | Headers
