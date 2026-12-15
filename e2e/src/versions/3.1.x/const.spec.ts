import {afterAll, beforeAll, describe, expect, it} from "vitest"
import {ApiClient} from "../../generated/client/fetch/client.ts"
import {startServerFunctions} from "../../index.ts"

describe.each(startServerFunctions)(
  "OpenAPI 3.1 const validation on $name",
  ({startServer}) => {
    let client: ApiClient
    let server: Awaited<ReturnType<typeof startServer>>["server"]

    beforeAll(async () => {
      const started = await startServer()
      server = started.server
      client = new ApiClient({
        basePath: `http://localhost:${started.address.port}`,
      })
    })

    afterAll(() => {
      server?.close()
    })

    it("round-trips the declared constant", async () => {
      const res = await client.postValidationEnums({
        requestBody: {colors: "red", starRatings: 2, scale: "stars"},
      })
      expect(res.status).toBe(200)
      expect((await res.json()).scale).toBe("stars")
    })

    it("rejects a different string", async () => {
      const res = await client.postValidationEnums({
        // @ts-expect-error OpenAPI 3.1 restricts scale to the literal "stars"
        requestBody: {colors: "red", starRatings: 2, scale: "points"},
      })
      expect(res.status).toBe(400)
    })
  },
)
