import {defineConfig} from "vitest/config"
import {baseTestConfig} from "../vitest.base.mts"

export default defineConfig({
  test: {
    ...baseTestConfig.test,
    name: "e2e",
  },
})
