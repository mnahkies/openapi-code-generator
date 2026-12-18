import {describe, expect, it} from "vitest"
import {ZodError, z} from "zod/v4"
import {ExpressRuntimeError, RequestInputType} from "./errors.ts"
import {parseRequestInput, responseValidationFactory} from "./zod-v4.ts"

const schema = z.object({name: z.string(), tags: z.array(z.number())})

function catchError(fn: () => unknown): unknown {
  try {
    fn()
  } catch (err) {
    return err
  }
  throw new Error("expected function to throw")
}

describe("zod-v4", () => {
  describe("parseRequestInput", () => {
    it("returns the parsed input when valid", () => {
      expect(
        parseRequestInput(
          schema,
          {name: "foo", tags: [1]},
          RequestInputType.RequestBody,
        ),
      ).toEqual({name: "foo", tags: [1]})
    })

    it("includes the validation issues in the error message", () => {
      const err = catchError(() =>
        parseRequestInput(
          schema,
          {name: 1, tags: ["x"]},
          RequestInputType.RequestBody,
        ),
      )

      expect(err).toBeInstanceOf(ExpressRuntimeError)
      expect(err).toMatchObject({
        phase: "request_validation",
        message: [
          "Request validation failed parsing request body",
          "✖ Invalid input: expected string, received number",
          "  → at name",
          "✖ Invalid input: expected number, received string",
          "  → at tags[0]",
        ].join("\n"),
      })
    })

    it("keeps the ZodError as the cause", () => {
      const err = catchError(() =>
        parseRequestInput(schema, {}, RequestInputType.QueryString),
      )

      expect((err as Error).cause).toBeInstanceOf(ZodError)
      expect(((err as Error).cause as ZodError).issues).toHaveLength(2)
    })

    it("doesn't add details for errors that aren't a ZodError", () => {
      const throwing = z.string().transform(() => {
        throw new Error("boom")
      })

      const err = catchError(() =>
        parseRequestInput(throwing, "foo", RequestInputType.RouteParam),
      )

      expect(err).toMatchObject({
        message: "Request validation failed parsing route params",
        cause: new Error("boom"),
      })
    })
  })

  describe("responseValidationFactory", () => {
    const validate = responseValidationFactory([["200", schema]])

    it("returns the parsed response when valid", () => {
      expect(validate(200, {name: "foo", tags: []})).toEqual({
        name: "foo",
        tags: [],
      })
    })

    it("includes the validation issues in the error message", () => {
      const err = catchError(() => validate(200, {name: "foo"}))

      expect(err).toBeInstanceOf(ExpressRuntimeError)
      expect(err).toMatchObject({
        phase: "response_validation",
        message: [
          "Response body failed validation",
          "✖ Invalid input: expected array, received undefined",
          "  → at tags",
        ].join("\n"),
      })
      expect((err as Error).cause).toBeInstanceOf(ZodError)
    })
  })
})
