import {spawnSync} from "node:child_process"
import {integrationConcurrency} from "./integration-concurrency.mjs"

const result = spawnSync(
  "pnpm",
  [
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

if (result.error) throw result.error
process.exitCode = result.status ?? 1
