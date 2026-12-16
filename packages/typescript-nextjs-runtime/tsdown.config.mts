import {defineConfig} from "tsdown"
import packageJson from "./package.json" with {type: "json"}

export default defineConfig({
  name: packageJson.name,
  entry: [
    "./src/server.ts",
    "./src/errors.ts",
    "./src/joi.ts",
    "./src/zod-v4.ts",
    "./src/zod-v3.ts",
  ],

  target: "esnext",
  dts: true,
  sourcemap: true,
  failOnWarn: true,
  logLevel: "warn",
  publint: true,
  attw: {profile: "node16"},

  deps: {
    onlyBundle: ["@nahkies/typescript-common-runtime"],
  },

  format: {
    esm: {
      outDir: "./dist/esm",
    },
    cjs: {
      outDir: "./dist/cjs",
    },
  },

  suppressWarnings: ["TypeScript Go is experimental"],
})
