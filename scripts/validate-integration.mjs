import {spawnSync} from "node:child_process"
import {integrationConcurrency} from "./integration-concurrency.mjs"

// Use the running pnpm executable directly so Windows can bypass the .cmd shim.
const pnpm = process.env.npm_execpath ?? "pnpm"
const isScript = /\.[cm]?js$/i.test(pnpm)

const result = spawnSync(
  isScript ? process.execPath : pnpm,
  [
    ...(isScript ? [pnpm] : []),
    "run",
    "-r",
    "--filter",
    "@integration/*",
    `--workspace-concurrency=${integrationConcurrency}`,
    "validate",
    ...process.argv.slice(2),
  ],
  {stdio: "inherit"},
)

if (result.error) {
  throw result.error
}

process.exitCode = result.status ?? 1
