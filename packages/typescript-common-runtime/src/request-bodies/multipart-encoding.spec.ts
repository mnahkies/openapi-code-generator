import {describe, expect, it} from "vitest"
import {
  isJson,
  matchPartType,
  mediaType,
  multipartStyle,
  splitContentTypes,
} from "./multipart-encoding.ts"

describe("multipartStyle", () => {
  it("leaves content-based serialization active without style settings", () => {
    expect(multipartStyle({})).toBeUndefined()
    expect(multipartStyle({contentType: "application/json"})).toBeUndefined()
  })

  it.each([
    ["form", true],
    ["pipeDelimited", false],
    ["spaceDelimited", false],
    ["deepObject", false],
  ] as const)("defaults explode for %s to %s", (style, explode) => {
    expect(multipartStyle({style})).toEqual({style, explode})
  })

  it("uses form when only explode is specified", () => {
    expect(multipartStyle({explode: false})).toEqual({
      style: "form",
      explode: false,
    })
  })

  it("honors explicit explode over the style default", () => {
    expect(multipartStyle({style: "pipeDelimited", explode: true})).toEqual({
      style: "pipeDelimited",
      explode: true,
    })
  })

  it.each([true, false])(
    "selects form even when allowReserved is %s",
    (allowReserved) => {
      expect(
        multipartStyle({contentType: "application/json", allowReserved}),
      ).toEqual({
        style: "form",
        explode: true,
      })
    },
  )
})

describe("mediaType", () => {
  it.each([
    ["image/png", "image/png"],
    ["  Text/Plain  ; charset=UTF-8; format=flowed", "text/plain"],
    ["  ; charset=UTF-8", ""],
    ["", ""],
  ])("extracts the normalized media type from %j", (input, expected) => {
    expect(mediaType(input)).toBe(expected)
  })
})

describe("isJson", () => {
  it.each([
    "application/json",
    "Application/JSON; charset=UTF-8",
    "application/problem+json",
    "application/vnd.api+json",
  ])("recognizes %s", (type) => {
    expect(isJson(type)).toBe(true)
  })

  it.each([
    "",
    "text/json",
    "application/json-seq",
    "text/plain; profile=application/json",
  ])("excludes %j", (type) => {
    expect(isJson(type)).toBe(false)
  })
})

describe("splitContentTypes", () => {
  it.each([
    ["  Image/PNG  ", ["Image/PNG"]],
    [
      "text/*, application/json; charset=UTF-8, */*",
      ["text/*", "application/json; charset=UTF-8", "*/*"],
    ],
    [
      'text/plain; profile="a,b", image/png',
      ['text/plain; profile="a,b"', "image/png"],
    ],
    [
      String.raw`text/plain; profile="a\",b", image/png`,
      [String.raw`text/plain; profile="a\",b"`, "image/png"],
    ],
    [
      String.raw`text/plain; profile="a\\", image/png`,
      [String.raw`text/plain; profile="a\\"`, "image/png"],
    ],
    ["image/png, ,", ["image/png", "", ""]],
    ["", [""]],
  ] as const)("splits %j only at unquoted commas", (raw, expected) => {
    expect(splitContentTypes(raw)).toEqual(expected)
  })
})

describe("matchPartType", () => {
  it("matches any declared alternative case-insensitively and preserves the preferred parameters", () => {
    expect(
      matchPartType("application/xml, TEXT/PLAIN", "text/plain; charset=utf-8"),
    ).toBe("text/plain; charset=utf-8")
  })

  it("uses the entire exact declaration when it supplies parameters", () => {
    expect(
      matchPartType(
        "text/plain; charset=ascii",
        "text/plain; charset=utf-8; format=flowed",
      ),
    ).toBe("text/plain; charset=ascii")
  })

  it("prefers an exact declaration over earlier wildcards", () => {
    expect(
      matchPartType(
        "*/*, text/*, text/plain; charset=ascii ",
        "text/plain; charset=utf-8",
      ),
    ).toBe("text/plain; charset=ascii")
  })

  it("uses the first exact match when alternatives differ only by parameters", () => {
    expect(
      matchPartType(
        "text/plain; charset=utf-8, text/plain; charset=ascii",
        "text/plain",
      ),
    ).toBe("text/plain; charset=utf-8")
  })

  it.each(["text/*", "*/*", "image/png, TEXT/*"])(
    "preserves the preferred type and parameters for %s",
    (declared) => {
      const preferred = "text/plain; charset=utf-8"
      expect(matchPartType(declared, preferred)).toBe(preferred)
    },
  )

  it.each([
    ["image/png", "image/jpeg"],
    ["text/*, image/png", "application/json"],
    ["application/*+json", "application/problem+json"],
    ["", "image/png"],
    ["*/*", ""],
  ])("returns undefined when %j does not match %j", (declared, preferred) => {
    expect(matchPartType(declared, preferred)).toBeUndefined()
  })
})
