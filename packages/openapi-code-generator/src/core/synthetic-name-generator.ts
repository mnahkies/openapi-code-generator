import type {InputConfig} from "./input.ts"
import type {IRContentType} from "./openapi-types-normalized.ts"
import {mediaTypeToIdentifier, upperFirst} from "./utils.ts"

/**
 * During code generation, we occasionally need to generate names for entities
 * (varies depending on how the input specification is written)
 *
 * This interface allows each individual template to customize the name generation,
 * and in future will be exposed to the user to provide their own implementation and
 * further customize the output to their tastes.
 */
export interface SyntheticNameGenerator {
  forPathParameters(ctx: {operationId: string}): string

  forQueryParameters(ctx: {operationId: string}): string

  forRequestHeaders(ctx: {operationId: string}): string

  forRequestBody(ctx: {
    operationId: string
    contentType: IRContentType
    hasMultipleMediaTypes: boolean
    config: InputConfig
  }): string

  forResponseBody(ctx: {
    operationId: string
    statusCode: number | string | undefined
    contentType: IRContentType
    hasMultipleMediaTypes: boolean
    config: InputConfig
  }): string
}

export const defaultSyntheticNameGenerator = {
  forPathParameters(ctx) {
    return upperFirst(`${ctx.operationId}ParamSchema`)
  },

  forQueryParameters(ctx) {
    return upperFirst(`${ctx.operationId}QuerySchema`)
  },

  forRequestHeaders(ctx) {
    return upperFirst(`${ctx.operationId}RequestHeaderSchema`)
  },
  forRequestBody(ctx) {
    return `${upperFirst(ctx.operationId)}${ctx.hasMultipleMediaTypes ? mediaTypeToIdentifier(ctx.contentType) : ""}RequestBody`
  },
  forResponseBody(ctx) {
    return `${upperFirst(ctx.operationId)}${ctx.hasMultipleMediaTypes ? mediaTypeToIdentifier(ctx.contentType) : ""}${ctx.statusCode ?? ""}Response`
  },
} satisfies SyntheticNameGenerator
