import {expect, it} from "vitest"
import {createTestInputFromYamlString} from "../../../test/input.test-utils.ts"
import {ImportBuilder} from "../../common/import-builder.ts"
import {schemaBuilderFactory} from "../../common/schema-builders/schema-builder.ts"
import {TypeBuilder} from "../../common/type-builder/type-builder.ts"
import {TypescriptFetchClientBuilder} from "./typescript-fetch-client-builder.ts"

async function generateClient(spec: string) {
  const input = await createTestInputFromYamlString(spec, false)
  const imports = new ImportBuilder({includeFileExtensions: false})
  const types = await TypeBuilder.fromSchemaProvider(
    "./models.ts",
    input,
    {},
    {allowAny: false},
  )
  const schemas = await schemaBuilderFactory(
    "./schemas.ts",
    input,
    "zod-v4",
    {allowAny: false},
    imports,
    types,
  )
  const client = new TypescriptFetchClientBuilder(
    "client.ts",
    "Upload",
    input,
    imports,
    types.withImports(imports),
    schemas.withImports(imports),
  )
  for (const operation of input.allOperations()) {
    client.add(operation)
  }
  return client.toString()
}

it.each([true, false])(
  "quotes parameterized Content-Type headers (required=%s)",
  async (required) => {
    const contentType = `Application/JSON; profile="https://example.org/O'Brien"`
    const client = await generateClient(`openapi: 3.0.3
info: {title: Upload, version: "1"}
paths:
  /files:
    post:
      operationId: upload
      requestBody:
        required: ${required}
        content:
          ${JSON.stringify(contentType)}:
            schema: {type: string}
      responses:
        "200": {description: Uploaded}`)
    expect(client).toContain(JSON.stringify(contentType))
  },
)
