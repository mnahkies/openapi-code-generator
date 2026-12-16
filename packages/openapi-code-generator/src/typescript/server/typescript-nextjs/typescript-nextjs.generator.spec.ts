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

it("reuses existing aliased route imports when regenerating on Windows", async () => {
  const input = await createTestInputFromYamlString(`openapi: 3.2.0
info: {title: Tasks, version: "1"}
paths:
  /tasks:
    get:
      operationId: listTasks
      responses:
        "200":
          description: Tasks
          content:
            application/json:
              schema: {$ref: "#/components/schemas/Task"}
components:
  schemas:
    Task: {type: object, properties: {name: {type: string}}}`)
  const destinationDirectory = String.raw`C:\project\src`
  const handler = path.win32.join(destinationDirectory, "app/tasks/route.ts")
  const fs = testFsAdaptor(
    {
      [handler]: `import {_GET} from "@/generated/tasks/route"
export const GET = _GET(async (respond) => respond.with200().body({name: "preserved"}))`,
    },
    path.win32.sep,
  )
  const emitter = new TypescriptEmitter(
    fs,
    {format: async (_, result) => ({result})},
    {destinationDirectory, allowUnusedImports: false},
  )

  await generateTypescriptNextJS({
    input,
    fsAdaptor: fs,
    emitter,
    schemaBuilder: "zod-v4",
    isEsmProject: false,
    compilerOptions: {paths: {"@/*": ["./src/*"]}},
    allowAny: false,
    serverImplementationMethod: "interface",
    enableRuntimeResponseValidation: false,
    enableTypedBasePaths: false,
    groupingStrategy: "none",
    filenameConvention: "kebab-case",
  })

  const app = await fs.readFile(handler)
  expect(app).toContain("preserved")
  expect(app.match(/import\b/g)).toHaveLength(1)
  expect(app).toContain("@/generated/tasks/route")
  const route = await fs.readFile(
    fs.pathJoin(destinationDirectory, "generated/tasks/route.ts"),
  )
  expect(route).toContain("@/generated/models")
  expect(route).toContain("@/generated/schemas")
})
