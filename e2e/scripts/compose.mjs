import {mkdir, readFile, writeFile} from "node:fs/promises"
import {dump, load} from "js-yaml"
import {z} from "zod"

const versions = z.enum(["3.0.x", "3.1.x", "3.2.x"])
const version = versions.parse(process.env.OPENAPI_VERSION)

const base = load(await readFile("./openapi.base.yaml", "utf8"))
const overlay = load(await readFile(`./openapi.${version}.yaml`, "utf8"))

// Merge mappings recursively, replacing arrays and scalar values in full.
function merge(base, overlay) {
  if (!isRecord(base) || !isRecord(overlay)) {
    return overlay
  }

  const result = {...base}

  for (const [key, value] of Object.entries(overlay)) {
    result[key] = merge(base[key], value)
  }

  return result
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

console.log(`Generating E2E tests for OpenAPI ${overlay.openapi}`)

await mkdir("./dist", {recursive: true})
const spec = merge(base, overlay)
await writeFile("./dist/openapi.yaml", dump(spec))
const client = load(await readFile("./openapi.client.yaml", "utf8"))
await writeFile("./dist/openapi.client.yaml", dump(merge(spec, client)))

// Keep type checking and test discovery aligned with the generated clients.
const exclude = versions.options
  .filter((other) => other !== version)
  .map((other) => `../src/versions/${other}/**/*`)

await writeFile(
  "./dist/tsconfig.json",
  `${JSON.stringify({extends: "../tsconfig.json", exclude}, null, 2)}\n`,
)
