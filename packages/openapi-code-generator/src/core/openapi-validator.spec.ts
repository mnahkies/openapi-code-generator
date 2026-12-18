import {describe, expect, it} from "vitest"
import {OpenapiValidator} from "./openapi-validator.ts"

describe("core/openapi-validator", () => {
  describe("openapi 3.0", () => {
    it("should accept a valid specification", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate(
          "valid-spec.yaml",
          {
            openapi: "3.0.0",
            info: {
              title: "Valid Specification",
              version: "1.0.0",
            },
            paths: {
              "/something": {
                get: {
                  responses: {default: {description: "whatever"}},
                },
              },
            },
          },
          true,
        ),
      ).resolves.toBeUndefined()
    })

    it("should reject an invalid specification", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate(
          "invalid-spec.yaml",
          {
            openapi: "3.0.0",
            info: {
              title: "Invalid Specification",
              version: "1.0.0",
            },
            paths: {
              "/something": {
                get: {
                  responses: {},
                },
              },
            },
          },
          true,
        ),
      ).rejects.toThrow(
        'Validation failed: -> Expected a non-empty object at path \'#/paths/~1something/get/responses\' ({"schemaLocations":["https://spec.openapis.org/oas/3.0/schema/2021-09-28#/definitions/Responses/minProperties"]})',
      )
    })
  })

  describe("openapi 3.2", () => {
    const document = {
      openapi: "3.2.0",
      info: {title: "Search", version: "1"},
      paths: {
        "/search": {
          query: {
            requestBody: {
              content: {"application/json": {schema: {type: "object"}}},
            },
            responses: {"200": {description: "Search results"}},
          },
        },
      },
    }

    it("accepts a QUERY operation with a JSON request body", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate("search.json", document, true),
      ).resolves.toBeUndefined()
    })

    it("rejects an invalid QUERY operation", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate(
          "search.json",
          {
            ...document,
            paths: {"/search": {query: {responses: "invalid"}}},
          },
          true,
        ),
      ).rejects.toThrow("Validation failed")
    })
  })

  describe("openapi 3.1", () => {
    it("should accept a valid specification", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate(
          "valid-spec.yaml",
          {
            openapi: "3.1.0",
            info: {
              title: "Valid Specification",
              version: "1.0.0",
            },
            paths: {
              "/something": {
                get: {
                  responses: {default: {description: "whatever"}},
                },
              },
            },
            components: {
              schemas: {
                Something: {
                  type: ["object", "null"],
                  properties: {
                    name: {type: "string"},
                  },
                },
              },
            },
          },
          true,
        ),
      ).resolves.toBeUndefined()
    })

    it("should reject an invalid specification", async () => {
      const validator = await OpenapiValidator.create()
      await expect(
        validator.validate(
          "invalid-spec.yaml",
          {
            openapi: "3.1.0",
            info: {
              title: "Invalid Specification",
              version: "1.0.0",
            },
            paths: {
              "/something": {
                get: {
                  responses: {},
                },
              },
            },
          },
          true,
        ),
      ).rejects.toThrow(
        'Validation failed: -> Expected a non-empty object at path \'#/paths/~1something/get/responses\' ({"schemaLocations":["https://spec.openapis.org/oas/3.1/schema#/$defs/responses/minProperties"]})\n' +
          '-> Missing required property: default at path \'#/paths/~1something/get/responses\' ({"schemaLocations":["https://spec.openapis.org/oas/3.1/schema#/$defs/responses/then/required"]})',
      )
    })
  })
})
