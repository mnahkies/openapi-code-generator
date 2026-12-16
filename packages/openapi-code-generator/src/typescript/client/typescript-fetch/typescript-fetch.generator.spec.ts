import {expect, it} from "vitest"
import {testFsAdaptor} from "../../../core/file-system/test-fs-adaptor.ts"
import {createTestInputFromYamlString} from "../../../test/input.test-utils.ts"
import {TypescriptEmitter} from "../../common/typescript-emitter.ts"
import {generateTypescriptFetch} from "./typescript-fetch.generator.ts"

it("sends the JSON request body with an OpenAPI 3.2 QUERY operation", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.2.0
info: {title: Search, version: "1"}
paths:
  /search:
    query:
      operationId: search
      requestBody:
        required: true
        content:
          application/json:
            schema: {type: object, properties: {term: {type: string}}}
      responses:
        "200": {description: Search results}`,
    false,
  )
  const fs = testFsAdaptor({})
  const emitter = new TypescriptEmitter(
    fs,
    {format: async (_, result) => ({result})},
    {destinationDirectory: "/out", allowUnusedImports: false},
  )

  await generateTypescriptFetch({
    fsAdaptor: fs,
    input,
    emitter,
    schemaBuilder: "zod-v4",
    isEsmProject: false,
    compilerOptions: {},
    allowAny: false,
    serverImplementationMethod: "interface",
    enableRuntimeResponseValidation: false,
    enableTypedBasePaths: false,
    groupingStrategy: "none",
    filenameConvention: "kebab-case",
  })

  const client = await fs.readFile("/out/client.ts")
  expect(client).toMatch(/method:\s*"QUERY",\s*body\b/)
})
