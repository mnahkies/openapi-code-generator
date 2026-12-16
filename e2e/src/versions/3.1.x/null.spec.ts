import {
  afterAll,
  beforeAll,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest"
import {ApiClient} from "../../generated/client/fetch/client.ts"
import type {
  t_NullValue,
  t_OkResult,
} from "../../generated/client/fetch/models.ts"
import {bootstrap as express} from "../../generated/server/express/index.ts"
import {createRouter as expressRouter} from "../../generated/server/express/routes/jobs.ts"
import {bootstrap as koa} from "../../generated/server/koa/index.ts"
import {createRouter as koaRouter} from "../../generated/server/koa/routes/jobs.ts"

describe.each([
  {
    name: "koa",
    startServer: (onJob: (job: unknown) => void) =>
      koa({
        router: koaRouter({
          reportJob: async ({body}, respond) => {
            onJob(body)
            return respond.with200().body("job-id")
          },
        }),
      }),
  },
  {
    name: "express",
    startServer: (onJob: (job: unknown) => void) =>
      express({
        router: expressRouter({
          reportJob: async ({body}, respond) => {
            onJob(body)
            return respond.with200().body("job-id")
          },
        }),
      }),
  },
])("OpenAPI 3.1 null validation on $name", ({startServer}) => {
  const onJob = vi.fn()
  let client: ApiClient
  let server: Awaited<ReturnType<typeof startServer>>["server"]

  beforeAll(async () => {
    const started = await startServer(onJob)
    server = started.server
    client = new ApiClient({
      basePath: `http://localhost:${started.address.port}`,
    })
  })

  afterAll(() => {
    server?.close()
  })

  it("accepts a null error", async () => {
    const res = await client.reportJob({
      requestBody: {status: "ok", error: null},
    })
    expect(res.status).toBe(200)
    expect(onJob).toHaveBeenLastCalledWith({status: "ok", error: null})
  })

  it("preserves the error message when the null branch comes first", async () => {
    const res = await client.reportJob({
      requestBody: {status: "failed", error: {message: "boom"}},
    })
    expect(res.status).toBe(200)
    expect(onJob).toHaveBeenLastCalledWith({
      status: "failed",
      error: {message: "boom"},
    })
  })
})

it("accepts null and rejects objects for a referenced null response branch", async () => {
  expectTypeOf<t_NullValue>().toEqualTypeOf<null>()
  expectTypeOf<t_OkResult["error"]>().toEqualTypeOf<null>()

  const client = new ApiClient({basePath: "http://localhost"})
  const requestBody = {status: "ok", error: null}
  const mock = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(Response.json(null))
    .mockResolvedValueOnce(Response.json({foo: 1}))
  try {
    const valid = await client.reportJob({requestBody})
    await expect(valid.json()).resolves.toBeNull()
    const invalid = await client.reportJob({requestBody})
    await expect(invalid.json()).rejects.toThrow()
  } finally {
    mock.mockRestore()
  }
})
