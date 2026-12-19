import {assert, expect, it} from "vitest"
import {parseContentType} from "../../core/openapi-utils.ts"
import {createTestInputFromYamlString} from "../../test/input.test-utils.ts"
import {requestBodyAsParameter} from "./typescript-common.ts"

it("selects the first supported essence and preserves the last matching declaration", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Upload, version: "1"}
paths:
  /upload:
    post:
      requestBody:
        content:
          text/plain:
            schema: {type: string}
          application/json; profile=Summary:
            schema: {type: object}
          Application/JSON; profile=Detail:
            schema: {type: object}
      responses:
        "204": {description: Uploaded}`,
    false,
  )
  const [operation] = input.allOperations()
  assert.isDefined(operation)
  expect(
    requestBodyAsParameter(operation, [
      parseContentType("APPLICATION/JSON"),
      parseContentType("text/plain"),
    ]),
  ).toMatchObject({
    contentType: parseContentType("Application/JSON; profile=Detail"),
    serializer: "JSON.stringify",
  })
})
