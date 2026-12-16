import {afterAll, beforeAll, describe, expect, it} from "vitest"
import {ApiClient as AxiosClient} from "../../generated/client/axios/client.ts"
import {ApiClient as FetchClient} from "../../generated/client/fetch/client.ts"
import {bootstrap as express} from "../../generated/server/express/index.ts"
import {createRouter as expressRouter} from "../../generated/server/express/routes/search.ts"
import {bootstrap as koa} from "../../generated/server/koa/index.ts"
import {createRouter as koaRouter} from "../../generated/server/koa/routes/search.ts"

describe.each([
  {
    name: "koa",
    startServer: () =>
      koa({
        router: koaRouter({
          search: async ({body}, respond, ctx) =>
            respond.with200().body({method: ctx.method, term: body.term}),
        }),
      }),
  },
  {
    name: "express",
    startServer: () =>
      express({
        router: expressRouter({
          search: async ({body}, respond, req) =>
            respond.with200().body({method: req.method, term: body.term}),
        }),
      }),
  },
])("OpenAPI 3.2 QUERY on $name", ({startServer}) => {
  let basePath: string
  let server: Awaited<ReturnType<typeof startServer>>["server"]

  beforeAll(async () => {
    const started = await startServer()
    server = started.server
    basePath = `http://localhost:${started.address.port}`
  })

  afterAll(() => {
    server?.close()
  })

  it("round-trips a JSON body with Fetch", async () => {
    const client = new FetchClient({basePath})
    const res = await client.search({requestBody: {term: "fetch"}})
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({method: "QUERY", term: "fetch"})
  })

  it("round-trips a JSON body with Axios", async () => {
    const client = new AxiosClient({basePath})
    const res = await client.search({requestBody: {term: "axios"}})
    expect(res.status).toBe(200)
    expect(res.data).toEqual({method: "QUERY", term: "axios"})
  })

  it("allows QUERY in a CORS preflight", async () => {
    const res = await fetch(`${basePath}/search`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://example.com",
        "Access-Control-Request-Method": "QUERY",
      },
    })
    expect(res.ok).toBe(true)
    expect(
      res.headers.get("access-control-allow-methods")?.split(","),
    ).toContain("QUERY")
  })
})
