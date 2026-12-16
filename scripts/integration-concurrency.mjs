import {availableParallelism} from "node:os"

export const integrationConcurrency = Math.max(
  1,
  Math.floor(availableParallelism() / 2),
)
