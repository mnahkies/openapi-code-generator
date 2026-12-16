import path from "node:path"
import {expect, it} from "vitest"
import {testFsAdaptor} from "../../../core/file-system/test-fs-adaptor.ts"
import {createTestInputFromYamlString} from "../../../test/input.test-utils.ts"
import {TypescriptEmitter} from "../../common/typescript-emitter.ts"
import {generateTypescriptNextJS} from "./typescript-nextjs.generator.ts"

it("keeps QUERY client-only and imports the validator for a standalone empty response", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.2.0
info: {title: Search, version: "1"}
paths:
  /health:
    get:
      operationId: health
      responses:
        "204": {description: Healthy}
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
  const fs = testFsAdaptor({}, path.sep)
  const output = (filename: string) => fs.pathJoin("/out", filename)
  const emitter = new TypescriptEmitter(
    fs,
    {format: async (_, result) => ({result})},
    {destinationDirectory: "/out", allowUnusedImports: false},
  )

  await generateTypescriptNextJS({
    input,
    fsAdaptor: fs,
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

  expect(await fs.exists(output("app/search/route.ts"))).toBe(false)
  expect(await fs.exists(output("generated/search/route.ts"))).toBe(false)
  expect(await fs.exists(output("app/health/route.ts"))).toBe(true)
  const route = await fs.readFile(output("generated/health/route.ts"))
  expect(route).toContain("z.undefined()")
  expect(route).toMatch(/import.*from ["']zod\/v4["']/)
  const client = await fs.readFile(output("generated/client.ts"))
  expect(client).toMatch(/method:\s*"QUERY",\s*body\b/)
})
