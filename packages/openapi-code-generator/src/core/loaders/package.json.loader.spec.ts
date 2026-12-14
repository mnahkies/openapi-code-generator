import path from "node:path"
import {describe, expect, it} from "vitest"
import {NodeFsAdaptor} from "../file-system/node-fs-adaptor.ts"
import {testFsAdaptor} from "../file-system/test-fs-adaptor.ts"
import {loadPackageJson} from "./package.json.loader.ts"

describe("core/loaders/package.json.loader", () => {
  describe("with the real filesystem", () => {
    const fsAdaptor = new NodeFsAdaptor()

    it("should load the nearest package.json (cwd)", async () => {
      const actual = await loadPackageJson(__dirname, fsAdaptor)

      expect(actual).toEqual({
        name: "@nahkies/openapi-code-generator",
        type: "module",
      })
    })

    it("should load the nearest package.json (monorepo-root)", async () => {
      const actual = await loadPackageJson(
        path.join(__dirname, "../../../../"),
        fsAdaptor,
      )
      expect(actual).toEqual({
        name: "openapi-code-generator-root",
        type: "commonjs",
      })
    })

    it("should default to commonjs if no package.json is found", async () => {
      const actual = await loadPackageJson("/tmp/foo/bla", fsAdaptor)
      expect(actual).toEqual({
        type: "commonjs",
      })
    })
  })

  it.each([
    ["/workspace/project", "/", "/workspace/package.json"],
    ["C:\\workspace\\project", "\\", "C:\\workspace\\package.json"],
    [
      "\\\\server\\share\\workspace\\project",
      "\\",
      "\\\\server\\share\\workspace\\package.json",
    ],
  ] as const)(
    "finds a parent package and stops when it is absent: %s",
    async (start, sep, file) => {
      const fs = testFsAdaptor({[file]: '{"type":"module"}'}, sep)
      expect((await loadPackageJson(start, fs)).type).toBe("module")
      expect((await loadPackageJson(start, testFsAdaptor({}, sep))).type).toBe(
        "commonjs",
      )
    },
  )
})
