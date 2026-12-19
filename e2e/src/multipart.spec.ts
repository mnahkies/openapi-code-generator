import {once} from "node:events"
import {readFile} from "node:fs/promises"
import {createServer} from "node:http"
import {blob} from "node:stream/consumers"
import {expect, it} from "vitest"
import {ApiClient as AxiosClient} from "./generated/client/axios/client.ts"
import {ApiClient as FetchClient} from "./generated/client/fetch/client.ts"

const png = await readFile(
  new URL("../../packages/documentation/public/example.png", import.meta.url),
)
const addresses = [{city: "Auckland"}, {city: "Wellington"}]

async function captureRequest(
  Client: typeof AxiosClient | typeof FetchClient,
  send: (client: AxiosClient | FetchClient) => Promise<unknown>,
) {
  // Capture the actual request without relying on generated multipart server support.
  let received: Response | undefined
  const server = createServer(async (request, response) => {
    received = new Response(await blob(request), {
      headers: {"Content-Type": request.headers["content-type"] ?? ""},
    })
    response.writeHead(204).end()
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")

  try {
    const address = server.address()
    if (!address || typeof address === "string") {
      throw new Error("Expected a TCP server")
    }
    const client = new Client({
      basePath: `http://127.0.0.1:${address.port}`,
      defaultHeaders: {"Content-Type": "application/json"},
    })
    await send(client)
    if (!received) {
      throw new Error("No upload received")
    }
    return received
  } finally {
    server.close()
  }
}

async function checkProfile(form: FormData) {
  const image = form.get("profileImage") as File
  expect(image.name).toBe("profile.png")
  expect(image.type).toBe("image/png")
  expect(Buffer.from(await image.arrayBuffer())).toEqual(png)
  const parts = form.getAll("addresses") as File[]
  expect(parts.map((part) => part.type)).toEqual([
    "application/json; charset=utf-8",
    "application/json; charset=utf-8",
  ])
  expect(
    await Promise.all(parts.map(async (part) => JSON.parse(await part.text()))),
  ).toEqual(addresses)
}

for (const [name, Client] of [
  ["Fetch", FetchClient],
  ["Axios", AxiosClient],
] as const) {
  it(`${name} uploads a PNG and repeated JSON address parts`, async () => {
    const request = await captureRequest(Client, (client) =>
      client.uploadProfile({
        requestBody: {
          profileImage: new File([png], "profile.png", {type: "image/png"}),
          addresses,
        },
      }),
    )
    await checkProfile(await request.formData())
  })

  it(`${name} sends no multipart data when the optional body is omitted`, async () => {
    const request = await captureRequest(Client, (client) =>
      client.optionalUpload(),
    )
    expect(request.headers.get("Content-Type")).not.toContain(
      "multipart/form-data",
    )
    expect((await request.arrayBuffer()).byteLength).toBe(0)
  })
}
