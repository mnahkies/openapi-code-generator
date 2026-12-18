import {posix} from "node:path"
import {configDefaults, defineConfig} from "vitest/config"
import {baseTestConfig} from "../vitest.base.mts"
import tsconfig from "./dist/tsconfig.json" with {type: "json"}

export default defineConfig({
  test: {
    ...baseTestConfig.test,
    name: "e2e",
    exclude: [
      ...configDefaults.exclude,
      ...tsconfig.exclude.map((glob) => posix.join("dist", glob)),
    ],
  },
})
