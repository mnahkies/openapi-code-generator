import type {IncomingMessage} from "node:http"
import {Readable} from "node:stream"
import {expect, it} from "vitest"
import type {MultipartField} from "./multipart-encoding.ts"
import {
  multipartLimits,
  parseMultipart,
} from "./multipart-form-data-deserializer.ts"
import {requestBodyToFormData} from "./multipart-form-data-serializer.ts"

async function request(body: FormData, chunked = false) {
  const req = new Request("http://localhost", {method: "POST", body})
  const bytes = Buffer.from(await req.arrayBuffer())
  const stream = Readable.from(
    chunked ? [bytes.subarray(0, 12), bytes.subarray(12)] : [bytes],
  )
  return Object.assign(stream, {
    headers: {
      "content-type": req.headers.get("content-type"),
      ...(chunked
        ? {"transfer-encoding": "chunked"}
        : {"content-length": String(bytes.length)}),
    },
  }) as unknown as IncomingMessage
}

const limits = multipartLimits(
  {defaults: {maxFileBytes: 10}, operations: {upload: {maxFileBytes: 3}}},
  "upload",
)
const fields = {
  files: {array: true, kind: "binary"},
  flag: {array: false, kind: "boolean"},
  count: {array: false, kind: "number"},
} as const

it("keeps repeated files, empty files and scalar types", async () => {
  const body = new FormData()
  body.append("files", new File(["abc"], "a.txt"))
  body.append("files", new File([], "b.txt"))
  body.append("flag", "false")
  body.append("count", "0")
  const result = await parseMultipart(
    await request(body, true),
    limits,
    fields,
    true,
  )
  expect(result).toMatchObject({flag: false, count: 0})
  const files = result?.files as File[]
  expect(files.map((file) => file.name)).toEqual(["a.txt", "b.txt"])
  expect(await files[0]?.text()).toBe("abc")
  expect(files[1]?.size).toBe(0)
})

it.each([
  {maxFileBytes: 2},
  {maxFiles: 0},
  {maxFields: 0},
  {maxTotalFieldBytes: 1},
  {maxRequestBytes: 40},
])("rejects chunked uploads exceeding %o", async (override) => {
  const body = new FormData()
  body.append("files", new File(["abc"], "a.txt"))
  body.append("field", "abc")
  await expect(
    parseMultipart(
      await request(body, true),
      {...limits, ...override},
      fields,
      true,
    ),
  ).rejects.toMatchObject({status: 413})
})

it("rejects duplicate scalars and malformed or unsupported content types", async () => {
  const body = new FormData()
  body.append("flag", "true")
  body.append("flag", "false")
  await expect(
    parseMultipart(await request(body), limits, fields, true),
  ).rejects.toMatchObject({status: 400})
  const req = await request(body)
  req.headers["content-type"] = "application/json"
  await expect(parseMultipart(req, limits, fields, true)).rejects.toMatchObject(
    {status: 415},
  )
  req.headers["content-type"] = "multipart/form-data"
  await expect(parseMultipart(req, limits, fields, true)).rejects.toMatchObject(
    {status: 400},
  )
})

it("applies operation overrides independently and rejects invalid limits", () => {
  const options = {defaults: {maxFiles: 2}, operations: {avatar: {maxFiles: 1}}}
  expect(multipartLimits(options, "avatar").maxFiles).toBe(1)
  expect(
    multipartLimits<"avatar" | "documents">(options, "documents").maxFiles,
  ).toBe(2)
  expect(() => multipartLimits({defaults: {maxFiles: -1}}, "upload")).toThrow(
    RangeError,
  )
})

it("rejects a request already consumed by body middleware", async () => {
  const body = new FormData()
  body.append("flag", "true")
  const req = await request(body)
  await req.toArray()

  await expect(parseMultipart(req, limits, fields, true)).rejects.toMatchObject(
    {
      status: 400,
      message: "Multipart stream already consumed",
    },
  )
})

async function roundTrip(value: unknown, field: MultipartField) {
  const form = requestBodyToFormData(
    {data: value},
    field.encoding ? {data: field.encoding} : {},
  )
  const result = await parseMultipart(
    await request(form, true),
    limits,
    {data: field},
    true,
  )
  return result?.data
}

it.each([
  ["string", "text/plain; charset=utf-8", "Auckland"],
  ["boolean", "application/json", false],
  ["number", "application/problem+json", 42],
  ["string", "application/json", "quoted"],
] as const)("decodes %s metadata with %s", async (kind, contentType, value) => {
  expect(
    await roundTrip(value, {kind, array: false, encoding: {contentType}}),
  ).toEqual(value)
})

it.each([
  {style: "pipeDelimited"},
  {style: "spaceDelimited"},
  {style: "form", explode: false},
  {style: "form", explode: true},
  {style: "deepObject", explode: true},
] as const)("round trips numeric arrays with %o", async (encoding) => {
  const value = [1, 0, 1, -1, 0.125]
  expect(
    await roundTrip(value, {kind: "number", array: true, encoding}),
  ).toEqual(value)
})

it.each([true, false])(
  "decodes form objects with explode=%s",
  async (explode) => {
    const value = {count: 1, flag: false}
    expect(
      await roundTrip(value, {
        kind: "object",
        array: false,
        properties: fields,
        encoding: {style: "form", explode},
      }),
    ).toEqual(value)
  },
)

it("reassembles nested bracket fields using declared scalar types", async () => {
  const value = {
    enabled: true,
    tags: ["one", "two"],
    metadata: {city: "Auckland"},
  }
  expect(
    await roundTrip(value, {
      kind: "object",
      array: false,
      encoding: {style: "deepObject"},
      properties: {
        enabled: fields.flag,
        tags: {kind: "string", array: true},
        metadata: {kind: "object", array: false},
      },
    }),
  ).toEqual(value)
})

it("fails explicitly if a delimited value cannot round trip", () => {
  expect(() =>
    requestBodyToFormData(
      {tags: ["one|two"]},
      {tags: {style: "pipeDelimited"}},
    ),
  ).toThrow("Ambiguous delimiter")
})

it.each(["data[3]", "data[0][x]", "data[]", "data[0]suffix"])(
  "rejects malformed or sparse bracket input %s",
  async (name) => {
    const form = new FormData()
    form.append(name, "x")
    await expect(
      parseMultipart(
        await request(form),
        limits,
        {data: {kind: "string", array: true, encoding: {style: "deepObject"}}},
        true,
      ),
    ).rejects.toMatchObject({status: 400})
  },
)

it("counts JSON against metadata budgets independently of files", async () => {
  const rows = Array.from({length: 5}, (_, i) => ({i}))
  const body = requestBodyToFormData({rows})
  const schema = {rows: {kind: "object", array: true}} as const
  const exact = {...limits, maxFiles: 0, maxFields: 5, maxTotalFieldBytes: 35}
  expect(
    await parseMultipart(await request(body), exact, schema, true),
  ).toEqual({rows})
  for (const override of [{maxTotalFieldBytes: 34}, {maxFields: 4}]) {
    await expect(
      parseMultipart(
        await request(body),
        {...exact, ...override},
        schema,
        true,
      ),
    ).rejects.toMatchObject({status: 413})
  }
})

it("enforces declared part media types independently of client checks", async () => {
  const form = new FormData()
  form.append("files", new File(["abc"], "x", {type: "image/png"}))
  const image = {
    ...fields.files,
    encoding: {contentType: "application/pdf, image/*"},
  }
  expect(
    await parseMultipart(await request(form), limits, {files: image}, true),
  ).toMatchObject({files: [{type: "image/png"}]})
  await expect(
    parseMultipart(
      await request(form),
      limits,
      {files: {...image, encoding: {contentType: "image/jpeg"}}},
      true,
    ),
  ).rejects.toMatchObject({status: 415})
})

function rawRequest(chunks: AsyncIterable<Buffer> | Buffer[]) {
  return Object.assign(Readable.from(chunks), {
    headers: {
      "content-type": "multipart/form-data; boundary=example",
      "transfer-encoding": "chunked",
    },
  }) as unknown as IncomingMessage
}

const prefix = Buffer.from(
  '--example\r\nContent-Disposition: form-data; name="files"; filename="test.txt"\r\n\r\nabc',
)
const closing = Buffer.from("\r\n--example--\r\n")

it("accepts files without an explicit MIME type and counts trailing bytes", async () => {
  const exact = {...limits, maxRequestBytes: prefix.length + closing.length}
  const result = await parseMultipart(
    rawRequest([prefix, closing]),
    exact,
    fields,
    true,
  )
  expect(result?.files).toMatchObject([
    {name: "test.txt", size: 3, type: "application/octet-stream"},
  ])
  await expect(
    parseMultipart(
      rawRequest([prefix, closing, Buffer.from("x")]),
      exact,
      fields,
      true,
    ),
  ).rejects.toMatchObject({status: 413})
})

it("rejects a truncated form", async () => {
  await expect(
    parseMultipart(rawRequest([prefix]), limits, fields, true),
  ).rejects.toMatchObject({status: 400})
})

it("rejects a disconnected upload without affecting concurrent requests", async () => {
  async function* disconnected() {
    yield prefix
    throw new Error("Connection closed")
  }
  await Promise.all([
    expect(
      parseMultipart(rawRequest(disconnected()), limits, fields, true),
    ).rejects.toMatchObject({status: 400}),
    expect(
      parseMultipart(rawRequest([prefix, closing]), limits, fields, true),
    ).resolves.toMatchObject({files: [{size: 3}]}),
  ])
})

it("rejects conflicting exploded property names", async () => {
  const object = {
    kind: "object",
    array: false,
    encoding: {style: "form"},
    properties: {flag: fields.flag},
  } as const
  const body = new FormData()
  body.append("flag", "true")
  await expect(
    parseMultipart(
      await request(body),
      limits,
      {first: object, second: object},
      true,
    ),
  ).rejects.toMatchObject({status: 400})
})

it("applies file limits to nested file parts", async () => {
  const schema = {
    kind: "object",
    array: false,
    encoding: {style: "deepObject"},
    properties: {files: fields.files},
  } as const
  const file = new File(["abc"], "nested.txt")
  expect(await roundTrip({files: [file]}, schema)).toMatchObject({
    files: [{name: "nested.txt", size: 3}],
  })
  await expect(
    roundTrip({files: [new Blob(["abcd"])]}, schema),
  ).rejects.toMatchObject({status: 413})
})

it("accepts typed metadata without a filename from an independent sender", async () => {
  const bytes = Buffer.from(
    [
      "--example",
      'Content-Disposition: form-data; name="flag"',
      "Content-Type: application/json",
      "",
      "false",
      "--example",
      'Content-Disposition: form-data; name="title"',
      "Content-Type: text/plain; charset=utf-8",
      "",
      "crème",
      "--example--",
      "",
    ].join("\r\n"),
  )
  const chunks = Array.from(bytes, (byte) => Buffer.from([byte]))
  const result = await parseMultipart(
    rawRequest(chunks),
    {...limits, maxFiles: 0},
    {
      flag: fields.flag,
      title: {kind: "string", array: false},
    },
    true,
  )
  expect(result).toEqual({flag: false, title: "crème"})
})

it("rejects malformed JSON before handing it to schema validation", async () => {
  const form = new FormData()
  form.append("data", new Blob(["{"], {type: "application/json"}))
  await expect(
    parseMultipart(
      await request(form),
      limits,
      {data: {kind: "object", array: false}},
      true,
    ),
  ).rejects.toMatchObject({status: 400})
})

const jsonNull = new Blob(["null"], {type: "application/json"})

it("distinguishes explicit JSON null from literal text, including repeated parts", async () => {
  const field = {kind: "string", array: false} as const
  expect(await roundTrip(jsonNull, field)).toBeNull()
  expect(await roundTrip("null", field)).toBe("null")
  expect(await roundTrip([jsonNull, "null"], {...field, array: true})).toEqual([
    null,
    "null",
  ])
  expect(await roundTrip(jsonNull, {kind: "object", array: false})).toBeNull()
})

it("distinguishes nullable arrays from arrays with nullable elements", async () => {
  const field = {kind: "boolean", array: true} as const
  expect(await roundTrip(jsonNull, {...field, nullableArray: true})).toBeNull()
  expect(await roundTrip([jsonNull], field)).toEqual([null])
  expect(await roundTrip([false], {...field, nullableArray: true})).toEqual([
    false,
  ])
})
