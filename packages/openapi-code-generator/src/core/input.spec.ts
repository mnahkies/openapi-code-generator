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

it("retains parameterized response variants with the same MIME type essence", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Variants, version: "1"}
paths:
  /variants:
    get:
      responses:
        "200":
          description: Variants
          content:
            Application/JSON; profile=Summary:
              schema: {$ref: "#/components/schemas/Summary"}
            application/json; profile=Detail:
              schema: {$ref: "#/components/schemas/Detail"}
components:
  schemas:
    Summary: {type: object}
    Detail: {type: object}`,
    false,
  )
  const content = input.allOperations()[0]?.responses?.["200"]?.content
  expect(content?.map(({contentType}) => contentType)).toMatchObject([
    {raw: "Application/JSON; profile=Summary", essence: "application/json"},
    {raw: "application/json; profile=Detail", essence: "application/json"},
  ])
})

it("rejects colliding synthetic names for inline media type variants", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Variants, version: "1"}
paths:
  /variants:
    post:
      operationId: createVariant
      requestBody:
        content:
          application/json; profile=Summary:
            schema: {type: object, properties: {title: {type: string}}}
          application/json; profile=Detail:
            schema: {type: object, properties: {details: {type: string}}}
      responses:
        "204": {description: Created}`,
    false,
  )
  expect(() => input.allOperations()).toThrow(
    /createVariant.*profile=Summary.*profile=Detail.*\$ref/,
  )
})
