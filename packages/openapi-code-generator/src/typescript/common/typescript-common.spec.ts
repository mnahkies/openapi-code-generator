import {describe, expect, it} from "vitest"
import type {
  IRMediaType,
  IROperation,
  IRRequestBody,
} from "../../core/openapi-types-normalized.ts"
import {parseContentType} from "../../core/openapi-utils.ts"
import {irFixture} from "../../test/ir-model.fixtures.test-utils.ts"
import {
  combineParams,
  ifElseIfBuilder,
  requestBodyAsParameter,
  statusStringToType,
  unsupportedRequestBodyComment,
} from "./typescript-common.ts"

describe("requestBodyAsParameter", () => {
  function operation(requestBody?: IRRequestBody): IROperation {
    return {
      operationId: "upload",
      route: "/upload",
      method: "POST",
      parameters: irFixture.operationParameters(),
      tags: [],
      requestBody,
      responses: undefined,
      summary: undefined,
      description: undefined,
      deprecated: false,
      servers: [],
    }
  }

  function body(...content: IRMediaType[]): IRRequestBody {
    return {required: true, description: undefined, content}
  }

  const json = {
    contentType: parseContentType("application/json"),
    schema: irFixture.object(),
  }
  const text = {
    contentType: parseContentType("text/plain"),
    schema: irFixture.string(),
  }

  it("omits the parameter when the operation has no request body", () => {
    expect(
      requestBodyAsParameter(operation(), [json.contentType]),
    ).toBeUndefined()
  })

  it("omits the parameter when no media types remain after normalization", () => {
    expect(
      requestBodyAsParameter(operation(body()), [json.contentType]),
    ).toBeUndefined()
  })

  it.each([
    ["application/json", "JSON.stringify"],
    ["application/scim+json", "JSON.stringify"],
    ["application/merge-patch+json", "JSON.stringify"],
    ["text/json", "JSON.stringify"],
    ["text/plain", "String"],
    ["text/x-markdown", "String"],
    ["application/x-www-form-urlencoded", "URLSearchParams"],
    ["application/octet-stream", "Blob"],
    ["multipart/form-data", "FormData"],
  ])("selects the serializer for %s", (raw, serializer) => {
    const contentType = parseContentType(raw)
    const op = operation(body({contentType, schema: irFixture.any()}))
    expect(requestBodyAsParameter(op, [contentType])).toMatchObject({
      isSupported: true,
      contentType,
      serializer,
    })
  })

  it("uses template preference order even when the document lists text first", () => {
    expect(
      requestBodyAsParameter(operation(body(text, json)), [
        parseContentType("application/octet-stream"),
        json.contentType,
        text.contentType,
      ]),
    ).toMatchObject({
      contentType: json.contentType,
      parameter: {required: true, schema: json.schema},
    })
  })

  it("matches by essence and keeps the last variant's raw value and schema", () => {
    const detail = {
      contentType: parseContentType("Application/JSON; profile=Detail"),
      schema: irFixture.ref("/components/schemas/Detail"),
    }
    expect(
      requestBodyAsParameter(operation(body(json, detail)), [json.contentType]),
    ).toMatchObject({
      contentType: detail.contentType,
      parameter: {schema: detail.schema},
      serializer: "JSON.stringify",
    })
  })

  it("preserves optionality, description and the selected field encodings", () => {
    const contentType = parseContentType("application/x-www-form-urlencoded")
    const encoding = {tags: {explode: false}}
    const op = operation({
      required: false,
      description: "Optional filters",
      content: [json, {contentType, schema: irFixture.object(), encoding}],
    })
    expect(requestBodyAsParameter(op, [contentType])).toMatchObject({
      parameter: {
        name: "requestBody",
        in: "body",
        description: "Optional filters",
        required: false,
      },
      encoding,
    })
  })

  it("retains all declared types for diagnostics and disallows unsupported bodies", () => {
    const result = requestBodyAsParameter(operation(body(text, json)), [
      parseContentType("application/octet-stream"),
    ])
    expect(result).toMatchObject({
      isSupported: false,
      contentTypes: [text.contentType, json.contentType],
      parameter: {required: true, schema: {type: "never"}},
      serializer: undefined,
    })
  })
})

describe("unsupportedRequestBodyComment", () => {
  it("sorts raw values and keeps untrusted line breaks inside the comment", () => {
    const comment = unsupportedRequestBodyComment([
      parseContentType("text/csv; charset=UTF-8"),
      parseContentType("application/xml\r\nnext\u2028line\u2029"),
    ])
    expect(comment).toMatch(
      /^\/\/ .*application\/xml.*text\/csv; charset=UTF-8/,
    )
    expect(comment).not.toMatch(/[\r\n\u2028\u2029]/)
  })
})

describe("statusStringToType", () => {
  it.each([
    ["201", "201"],
    ["2XX", "StatusCode2xx"],
    ["4xx", "StatusCode4xx"],
    ["default", "StatusCode"],
  ])("maps %s to %s", (status, expected) => {
    expect(statusStringToType(status)).toBe(expected)
  })

  it("rejects a partially specified status range", () => {
    expect(() => statusStringToType("20X")).toThrow(
      "unexpected status string '20X'",
    )
  })
})

describe("combineParams", () => {
  const optional = {name: "limit", type: "number", required: false}

  it("omits an empty parameter group", () => {
    expect(combineParams([])).toBeUndefined()
  })

  it("uses an initializer instead of an optional parameter for an all-optional group", () => {
    expect(combineParams([optional])).toMatchObject({
      required: true,
      default: "{}",
    })
  })

  it("does not default the group when any member is required", () => {
    expect(
      combineParams([optional, {name: "id", type: "string", required: true}]),
    ).toMatchObject({
      required: true,
      default: undefined,
    })
  })
})

describe("ifElseIfBuilder", () => {
  it("keeps conditions in order and moves the fallback last", () => {
    expect(
      ifElseIfBuilder([
        {body: "fallback()"},
        {condition: "a", body: "first()"},
        undefined,
        {condition: "b", body: "second()"},
      ]),
    ).toBe("if(a) { first() }\nelse if(b) { second() }\nelse { fallback() }")
  })

  it("emits a lone fallback without an else", () => {
    expect(ifElseIfBuilder([undefined, {body: "fallback()"}])).toBe(
      "fallback()",
    )
  })
})
