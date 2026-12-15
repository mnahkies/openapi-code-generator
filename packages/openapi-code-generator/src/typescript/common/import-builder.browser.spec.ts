import {describe, expect, it, vi} from "vitest"
import {ImportBuilder} from "./import-builder.ts"

vi.mock("node:path", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:path")>()
  return {
    ...original,
    default: {...original.posix, win32: null},
  }
})

describe("typescript/common/import-builder - browser compatibility", () => {
  it("renders imports when the browser path polyfill has no win32 support", () => {
    const builder = new ImportBuilder({includeFileExtensions: false})
    builder.from("./models.ts").add("Cat")
    builder.from("zod").add("z")

    expect(builder.toString()).toBe(
      "import {z} from 'zod'\nimport {Cat} from './models'",
    )
  })
})
