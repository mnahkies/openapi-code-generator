import {describe, expect, it} from "vitest"
import {requestBodyToFormData} from "./multipart-form-data-serializer.ts"

describe("typescript-common-runtime/request-bodies/requestBodyToFormData", () => {
  it("passes existing FormData through unchanged even for custom encodings", () => {
    const body = new FormData()
    body.append("tags", "a,b")

    expect(
      requestBodyToFormData(body, {
        tags: {contentType: "image/png, image/jpeg"},
      }),
    ).toBe(body)
  })

  it.each([undefined, null, false, 0, "text", [], new Blob([])])(
    "rejects %p as a multipart body",
    (body) => {
      expect(() => requestBodyToFormData(body)).toThrow(
        new TypeError("Expected a multipart object or FormData"),
      )
    },
  )

  it.each([
    ["", ""],
    [false, "false"],
    [true, "true"],
    [0, "0"],
    [-1.5, "-1.5"],
  ])("encodes %p as a string", (value, expected) => {
    expect(requestBodyToFormData({value}).get("value")).toBe(expected)
  })

  it("skips undefined fields before checking custom encodings", () => {
    const form = requestBodyToFormData(
      {tags: undefined, title: "hello"},
      {tags: {contentType: "image/png, image/jpeg"}},
    )

    expect([...form.entries()]).toEqual([["title", "hello"]])
  })

  it("omits empty arrays", () => {
    expect(requestBodyToFormData({tags: []}).has("tags")).toBe(false)
  })

  it("preserves array order and duplicates as repeated fields", () => {
    const form = requestBodyToFormData({tags: ["a", "b", "a"]})

    expect(form.getAll("tags")).toEqual(["a", "b", "a"])
  })

  it("preserves file names and bytes through multipart serialization", async () => {
    const files = [
      new File(["abc"], "first.txt"),
      new File(["xyz"], "second.txt"),
    ]
    const body = requestBodyToFormData({files})
    const request = new Request("http://localhost", {method: "POST", body})
    const parsed = await request.formData()

    const uploads = parsed.getAll("files") as File[]
    expect(
      await Promise.all(
        uploads.map(async (file) => [file.name, await file.text()]),
      ),
    ).toEqual([
      ["first.txt", "abc"],
      ["second.txt", "xyz"],
    ])
  })

  it("preserves binary Blob contents and media type", async () => {
    const bytes = new Uint8Array([0, 255, 128])
    const data = new Blob([bytes], {type: "application/octet-stream"})
    const upload = requestBodyToFormData({data}).get("data") as File

    expect(upload.type).toBe(data.type)
    expect(new Uint8Array(await upload.arrayBuffer())).toEqual(bytes)
  })

  it("indexes Stripe expansion fields without percent encoding", () => {
    const form = requestBodyToFormData(
      {expand: ["a+b", "c"]},
      {expand: {style: "deepObject", explode: true}},
    )
    expect([...form.entries()]).toEqual([
      ["expand[0]", "a+b"],
      ["expand[1]", "c"],
    ])
  })

  it("encodes nested Stripe file link metadata with bracket names", () => {
    const form = requestBodyToFormData(
      {
        file_link_data: {
          create: false,
          metadata: {order: "123"},
          expires_at: undefined,
        },
      },
      {file_link_data: {style: "deepObject", explode: true}},
    )
    expect([...form.entries()]).toEqual([
      ["file_link_data[create]", "false"],
      ["file_link_data[metadata][order]", "123"],
    ])
  })

  it.each([
    ["form", false, "a,b"],
    ["pipeDelimited", false, "a|b"],
    ["spaceDelimited", false, "a b"],
  ] as const)(
    "joins %s arrays when explode is false",
    (style, explode, expected) => {
      const form = requestBodyToFormData(
        {tags: ["a", "b"]},
        {tags: {style, explode}},
      )
      expect(form.getAll("tags")).toEqual([expected])
    },
  )

  it.each([
    ["form", ","],
    ["pipeDelimited", "|"],
    ["spaceDelimited", " "],
  ] as const)(
    "rejects ambiguous %s values only when joined",
    (style, separator) => {
      const tags = [`one${separator}two`, "three"]
      expect(() =>
        requestBodyToFormData({tags}, {tags: {style, explode: false}}),
      ).toThrow("Ambiguous delimiter in multipart field tags")
      expect(
        requestBodyToFormData({tags}, {tags: {style, explode: true}}).getAll(
          "tags",
        ),
      ).toEqual(tags)
    },
  )

  it("omits empty delimited arrays and objects", () => {
    const form = requestBodyToFormData(
      {tags: [], data: {}},
      {
        tags: {style: "pipeDelimited"},
        data: {explode: false},
      },
    )
    expect([...form.entries()]).toEqual([])
  })

  it("rejects delimiters in joined object keys", () => {
    expect(() =>
      requestBodyToFormData({data: {"a,b": 1}}, {data: {explode: false}}),
    ).toThrow("Ambiguous delimiter in multipart field data")
  })

  it("expands explicit form objects into separate parts", () => {
    const form = requestBodyToFormData(
      {data: {a: 1, b: true}},
      {data: {style: "form"}},
    )
    expect([...form.entries()]).toEqual([
      ["a", "1"],
      ["b", "true"],
    ])
  })

  it("uses JSON parts for objects without explicit style", async () => {
    const form = requestBodyToFormData({data: {a: 1}})
    const part = form.get("data") as Blob
    expect(part.type).toBe("application/json")
    expect(await part.text()).toBe('{"a":1}')
  })

  it("rejects nested files that JSON would silently discard", () => {
    expect(() => requestBodyToFormData({data: {file: new Blob([])}})).toThrow(
      "binary data in JSON field data",
    )
  })

  it("joins alternating keys and values for non-exploded form objects", () => {
    const form = requestBodyToFormData(
      {data: {a: 1, b: false}},
      {data: {explode: false}},
    )
    expect(form.get("data")).toBe("a,1,b,false")
  })

  it("defaults pipeDelimited to a single part", () => {
    const form = requestBodyToFormData(
      {tags: ["a", "b"]},
      {tags: {style: "pipeDelimited"}},
    )
    expect(form.getAll("tags")).toEqual(["a|b"])
  })

  it("selects an allowed media type for each file in a multipart array", async () => {
    // OpenAPI 3.0.4 §4.7.15.3.2, with multiple profile images.
    const profileImage = [
      new File(["png"], "a.png", {type: "image/png"}),
      new File(["jpeg"], "b.jpg", {type: "image/jpeg"}),
    ]
    const body = requestBodyToFormData(
      {profileImage},
      {
        profileImage: {
          contentType: "image/png, image/jpeg",
        },
      },
    )
    const parsed = await new Request("http://localhost", {
      method: "POST",
      body,
    }).formData()
    const files = parsed.getAll("profileImage") as File[]
    expect(
      await Promise.all(
        files.map(async (file) => [file.name, file.type, await file.text()]),
      ),
    ).toEqual([
      ["a.png", "image/png", "png"],
      ["b.jpg", "image/jpeg", "jpeg"],
    ])
  })

  it("matches inferred media types against alternatives and wildcards", async () => {
    const form = requestBodyToFormData(
      {title: "hello", data: [{id: 1}], file: new Blob(["bytes"])},
      {
        title: {contentType: "text/*"},
        data: {contentType: "application/xml, application/json; charset=utf-8"},
        file: {contentType: "*/*"},
      },
    )
    const parts = [...form.values()] as Blob[]
    expect(
      await Promise.all(
        parts.map(async (part) => [part.type, await part.text()]),
      ),
    ).toEqual([
      ["text/plain", "hello"],
      ["application/json; charset=utf-8", '{"id":1}'],
      ["application/octet-stream", "bytes"],
    ])
  })

  it.each([
    ["text/plain", "text/plain; charset=utf-8"],
    ["text/*, text/plain; charset=ascii", "text/plain; charset=ascii"],
  ])("resolves file parameters for %s", (contentType, expected) => {
    const file = new File(["abc"], "a.txt", {type: "text/plain; charset=utf-8"})
    const form = requestBodyToFormData({file}, {file: {contentType}})
    expect((form.get("file") as File).type).toBe(expected)
  })

  it("rejects a typed file that conflicts with a single declared type", () => {
    const image = new Blob([], {type: "image/jpeg"})
    expect(() =>
      requestBodyToFormData({image}, {image: {contentType: "image/png"}}),
    ).toThrow("Expected image to have content type image/png")
  })

  it("keeps a matching file type for wildcard encodings", () => {
    const image = new Blob(["abc"], {type: "image/png"})
    const form = requestBodyToFormData(
      {image},
      {image: {contentType: "image/*"}},
    )
    expect((form.get("image") as Blob).type).toBe("image/png")
  })

  it("applies a single declared type to untyped files without losing their names", async () => {
    const image = new File(["bytes"], "a.png")
    const form = requestBodyToFormData(
      {image},
      {image: {contentType: "image/png"}},
    )
    const part = form.get("image") as File
    expect([part.name, part.type, await part.text()]).toEqual([
      "a.png",
      "image/png",
      "bytes",
    ])
  })

  it.each(["image/gif", ""])(
    "rejects a file of type %p when no allowed type matches",
    (type) => {
      const image = new Blob([], {type})
      expect(() =>
        requestBodyToFormData(
          {image},
          {image: {contentType: "image/png, image/jpeg"}},
        ),
      ).toThrow("Expected image to have content type")
    },
  )

  it("preserves the declared charset on each textual part", async () => {
    const form = requestBodyToFormData(
      {rows: ["a,b", "c,d"]},
      {rows: {contentType: "text/csv; charset=utf-8"}},
    )
    const rows = form.getAll("rows") as Blob[]
    expect(
      await Promise.all(rows.map(async (row) => [row.type, await row.text()])),
    ).toEqual([
      ["text/csv; charset=utf-8", "a,b"],
      ["text/csv; charset=utf-8", "c,d"],
    ])
  })

  it("serializes each object with the specified JSON media type", async () => {
    const form = requestBodyToFormData(
      {data: [{id: 1}, {id: 2}]},
      {data: {contentType: "application/vnd.example+json"}},
    )
    const parts = form.getAll("data") as Blob[]
    expect(
      await Promise.all(
        parts.map(async (part) => [part.type, await part.text()]),
      ),
    ).toEqual([
      ["application/vnd.example+json", '{"id":1}'],
      ["application/vnd.example+json", '{"id":2}'],
    ])
  })

  it.each([NaN, Infinity, -Infinity, ["valid", Infinity]])(
    "rejects unsupported field value %p",
    (value) => {
      expect(() => requestBodyToFormData({value})).toThrow(
        new TypeError("Use FormData for complex multipart field value"),
      )
    },
  )

  it("applies an inferred media type only to binary parts", async () => {
    const form = requestBodyToFormData(
      {data: [new Blob(["image"]), {name: "example"}, "text", null]},
      {data: {binaryContentType: "image/png"}},
    )
    const [image, json, text, empty] = form.getAll("data")
    expect(image).toMatchObject({type: "image/png"})
    expect(json).toMatchObject({type: "application/json"})
    expect(await (json as Blob).text()).toBe('{"name":"example"}')
    expect(text).toBe("text")
    expect(empty).toMatchObject({type: "application/json"})
  })

  it("distinguishes JSON null, the string null and omitted fields", async () => {
    const form = requestBodyToFormData({
      values: [null, "null"],
      omitted: undefined,
    })
    const [json, text] = form.getAll("values")

    expect(json).toBeInstanceOf(Blob)
    expect((json as Blob).type).toBe("application/json")
    expect(await (json as Blob).text()).toBe("null")

    expect(text).toBe("null")

    expect(form.has("omitted")).toBe(false)
  })

  it("does not silently turn null into text when JSON is forbidden", () => {
    expect(() =>
      requestBodyToFormData(
        {field: null},
        {field: {contentType: "text/plain"}},
      ),
    ).toThrow(TypeError)
  })
})
