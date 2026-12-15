import {expect, it} from "vitest"
import {createTestInputFromYamlString} from "../test/input.test-utils.ts"

it("rejects additionalOperations instead of silently dropping a method", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.2.0
info: {title: Search, version: "1"}
paths:
  /search:
    query:
      responses:
        "200": {description: Search results}
    additionalOperations:
      PURGE:
        responses:
          "204": {description: Cache cleared}`,
    false,
  )

  expect(() => input.allOperations()).toThrow(
    "additionalOperations are not supported",
  )
})
