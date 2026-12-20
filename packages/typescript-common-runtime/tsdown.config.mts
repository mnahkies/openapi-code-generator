import {defineConfig} from "tsdown"
import packageJson from "./package.json" with {type: "json"}

export default defineConfig({
  name: packageJson.name,
  entry: [
    "./src/errors.ts",
    "./src/validation.ts",
    "./src/types.ts",
    "./src/query-parser.ts",
    "./src/request-bodies/multipart-form-data-serializer.ts",
    "./src/request-bodies/octet-stream.ts",
    "./src/request-bodies/multipart-form-data-deserializer.ts",
    "./src/request-bodies/url-search-params.ts",
  ],

  target: "esnext",
  dts: true,
  sourcemap: true,
  failOnWarn: true,
  logLevel: "warn",
  publint: true,
  attw: {profile: "node16"},

  deps: {onlyBundle: []},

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
