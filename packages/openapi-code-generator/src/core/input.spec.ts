import {expect, it} from "vitest"
import {createTestInputFromYamlString} from "../test/input.test-utils.ts"

it("rejects additionalOperations instead of silently dropping a method", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.2.0
info: {title: Search, version: "1"}
paths:
  /search:
    query:
      responses:
        "200": {description: Search results}
    additionalOperations:
      PURGE:
        responses:
          "204": {description: Cache cleared}`,
    false,
  )

  expect(() => input.allOperations()).toThrow(
    "additionalOperations are not supported",
  )
})

it("inherits shared constraints without re-entering a variant's own oneOf", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.0.3
info: {title: Keys, version: "1"}
paths: {}
components:
  schemas:
    Base:
      type: object
      properties:
        id: {type: string}
    Key:
      allOf:
        - $ref: '#/components/schemas/Base'
      properties:
        use: {type: string}
      oneOf:
        - $ref: '#/components/schemas/Variant'
        - $ref: '#/components/schemas/Other'
    Variant:
      allOf:
        - $ref: '#/components/schemas/Key'
      properties:
        next: {$ref: '#/components/schemas/Key'}
    Other:
      type: object
    Unrelated:
      allOf:
        - $ref: '#/components/schemas/Key'`,
    false,
  )

  const ref = (name: string) => ({
    $ref: `input.yaml#/components/schemas/${name}`,
  })

  const shared = {
    type: "intersection",
    schemas: [ref("Base"), {properties: {use: {type: "string"}}}],
  }

  const schemas = input.allSchemas()

  expect(schemas.Key).toMatchObject({
    type: "intersection",
    schemas: [shared, {type: "union", schemas: [ref("Variant"), ref("Other")]}],
  })

  expect(schemas.Variant).toMatchObject({
    type: "intersection",
    schemas: [shared, {properties: {next: ref("Key")}}],
  })

  expect(input.schema(ref("Variant"))).toEqual(schemas.Variant)
  expect(schemas.Unrelated).toEqual(ref("Key"))
})
