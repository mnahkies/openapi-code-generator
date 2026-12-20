import {expect, it, vi} from "vitest"
import {createTestInputFromYamlString} from "../test/input.test-utils.ts"
import {logger} from "./logger.ts"
import {
  getRawNameFromRef,
  isRef,
  parseContentType,
  parseContentTypeList,
} from "./openapi-utils.ts"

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

it("inherits shared constraints without re-entering a variant's own oneOf", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.0.3
info: {title: Keys, version: "1"}
paths: {}
components:
  schemas:
    Base:
      type: object
      properties:
        id: {type: string}
    Key:
      allOf:
        - $ref: '#/components/schemas/Base'
      properties:
        use: {type: string}
      oneOf:
        - $ref: '#/components/schemas/Variant'
        - $ref: '#/components/schemas/Other'
    Variant:
      allOf:
        - $ref: '#/components/schemas/Key'
      properties:
        next: {$ref: '#/components/schemas/Key'}
    Other:
      type: object
    Unrelated:
      allOf:
        - $ref: '#/components/schemas/Key'`,
    false,
  )

  const ref = (name: string) => ({
    $ref: `input.yaml#/components/schemas/${name}`,
  })

  const shared = {
    type: "intersection",
    schemas: [ref("Base"), {properties: {use: {type: "string"}}}],
  }

  const schemas = input.allSchemas()

  expect(schemas.Key).toMatchObject({
    type: "intersection",
    schemas: [shared, {type: "union", schemas: [ref("Variant"), ref("Other")]}],
  })

  expect(schemas.Variant).toMatchObject({
    type: "intersection",
    schemas: [shared, {properties: {next: ref("Key")}}],
  })

  expect(input.schema(ref("Variant"))).toEqual(schemas.Variant)
  expect(schemas.Unrelated).toEqual(ref("Key"))
})

it("warns only for unsupported required multipart headers and omits headers from the encoding", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Upload, version: "1"}
components:
  headers:
    Checksum: {required: true, schema: {type: string}}
paths:
  /upload:
    post:
      operationId: uploadFile
      requestBody:
        content:
          Multipart/Form-Data; boundary=AbCd:
            schema: {type: object}
            encoding:
              file:
                contentType: image/*
                x-extra: unused
                headers:
                  X-Required: {required: true, schema: {type: string}}
                  X-Checksum: {$ref: "#/components/headers/Checksum"}
              title:
                headers:
                  Content-DISPOSITION: {required: true, schema: {type: string}}
                  content-TYPE: {required: true, schema: {type: string}}
                  X-Optional: {schema: {type: string}}
          application/x-www-form-urlencoded:
            schema: {type: object}
            encoding:
              tags: {explode: false, x-extra: unused}
      responses:
        "204": {description: Uploaded}`,
    false,
  )
  const warn = vi.spyOn(logger, "warn").mockImplementation(() => {})
  try {
    const content = input.allOperations()[0]?.requestBody?.content
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      "[uploadFile] Ignoring unsupported required multipart headers for field 'file': X-Required, X-Checksum. See RFC 7578 §4.8.",
    )
    expect(content?.[0]?.encoding).toEqual({
      file: {contentType: parseContentTypeList("image/*")},
    })
    expect(content?.[1]?.encoding).toEqual({
      tags: {explode: false},
    })
  } finally {
    warn.mockRestore()
  }
})

it("retains parameterized response variants with the same MIME type essence", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Variants, version: "1"}
paths:
  /variants:
    get:
      responses:
        "200":
          description: Variants
          content:
            Application/JSON; profile=Summary:
              schema: {$ref: "#/components/schemas/Summary"}
            application/json; profile=Detail:
              schema: {$ref: "#/components/schemas/Detail"}
components:
  schemas:
    Summary: {type: object}
    Detail: {type: object}`,
    false,
  )
  const content = input.allOperations()[0]?.responses?.["200"]?.content
  expect(content?.map(({contentType}) => contentType)).toMatchObject([
    {raw: "Application/JSON; profile=Summary", essence: "application/json"},
    {raw: "application/json; profile=Detail", essence: "application/json"},
  ])
})

it("rejects colliding synthetic names for inline media type variants", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Variants, version: "1"}
paths:
  /variants:
    post:
      operationId: createVariant
      requestBody:
        content:
          application/json; profile=Summary:
            schema: {type: object, properties: {title: {type: string}}}
          application/json; profile=Detail:
            schema: {type: object, properties: {details: {type: string}}}
      responses:
        "204": {description: Created}`,
    false,
  )
  expect(() => input.allOperations()).toThrow(
    /createVariant.*profile=Summary.*profile=Detail.*\$ref/,
  )
})

it("identifies the operation and field for unsupported multipart encoding styles", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Upload, version: "1"}
paths:
  /upload:
    post:
      operationId: uploadFiles
      requestBody:
        content:
          multipart/form-data:
            schema: {type: object}
            encoding:
              tags: {style: matrix}
      responses:
        "204": {description: Uploaded}`,
    true,
  )
  expect(() => input.allOperations()).toThrow(
    "[uploadFiles] Unsupported encoding style 'matrix' for field 'tags'",
  )
})

it.each([
  [
    "3.0.4",
    "application/octet-stream",
    "{schema: {type: string, format: binary}}",
  ],
  ["3.1.2", "application/octet-stream", "{schema: {}}"],
  ["3.1.2", "image/png", "{schema: {contentMediaType: image/png}}"],
  ["3.2.0", "application/octet-stream; version=1", "{}"],
  ["3.2.0", "application/pdf", "{}"],
])("recognizes raw %s bodies for %s with %s", async (version, media, body) => {
  const input = await createTestInputFromYamlString(
    `openapi: ${version}
info: {title: Files, version: "1"}
paths:
  /file:
    post:
      requestBody:
        content:
          ${media}: ${body}
      responses:
        "200":
          description: Download
          content:
            ${media}: ${body}`,
    false,
  )
  const operation = input.allOperations()[0]
  expect(operation?.requestBody?.content[0]?.schema).toMatchObject({
    type: "binary",
  })
  expect(operation?.responses?.[200]?.content?.[0]?.schema).toMatchObject({
    type: "binary",
  })
})

it("infers bytes only at the binary use of a shared schema", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Files, version: "1"}
components:
  schemas:
    Data: {}
paths:
  /file:
    get:
      responses:
        "200":
          description: Download
          content:
            application/octet-stream:
              schema: {$ref: "#/components/schemas/Data"}
            application/json:
              schema: {$ref: "#/components/schemas/Data"}
            image/png:
              schema: {type: string, contentEncoding: base64}
            image/svg+xml:
              schema: {}`,
    false,
  )
  const responses = input.allOperations()[0]?.responses
  expect(
    responses?.[200]?.content?.map(({schema}) => input.schema(schema).type),
  ).toEqual(["binary", "any", "string", "any"])
})

it("specializes raw multipart parts without changing shared or encoded schemas", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Upload, version: "1"}
components:
  schemas:
    Image: {contentMediaType: image/png}
    Upload:
      type: object
      properties:
        preview: {$ref: "#/components/schemas/Image"}
        photos: {type: array, items: {$ref: "#/components/schemas/Image"}}
        document: {}
        metadata: {}
        note: {}
        mixed: {}
        images: {}
        encoded: {type: string, contentMediaType: image/png, contentEncoding: base64}
        unconstrained: {}
paths:
  /upload:
    post:
      operationId: uploadFile
      requestBody:
        content:
          multipart/form-data:
            schema: {$ref: "#/components/schemas/Upload"}
            encoding:
              preview: {contentType: image/jpeg}
              document: {contentType: application/octet-stream}
              metadata: {contentType: application/json}
              note: {contentType: text/plain}
              mixed: {contentType: "image/png, application/json"}
              images: {contentType: "image/png, image/jpeg"}
          application/json:
            schema: {$ref: "#/components/schemas/Upload"}
      responses:
        "204": {description: Uploaded}`,
    false,
  )
  const [multipart, json] = input.allOperations()[0]?.requestBody?.content ?? []
  if (!multipart || !json) {
    throw new Error("Expected both request formats")
  }
  expect(multipart.encoding).toEqual({
    preview: {contentType: parseContentTypeList("image/jpeg")},
    photos: {binaryContentType: parseContentTypeList("image/png")},
    document: {contentType: parseContentTypeList("application/octet-stream")},
    metadata: {contentType: parseContentTypeList("application/json")},
    note: {contentType: parseContentTypeList("text/plain")},
    mixed: {contentType: parseContentTypeList("image/png, application/json")},
    images: {contentType: parseContentTypeList("image/png, image/jpeg")},
  })
  if (!isRef(multipart.schema)) {
    throw new Error("Expected an extracted multipart body")
  }
  const binary = {type: "binary"}
  const extracted = input.schema(multipart.schema)
  expect(input.allSchemas()[getRawNameFromRef(multipart.schema)]).toBe(
    extracted,
  )
  expect(extracted).toMatchObject({
    properties: {
      preview: {...binary, contentMediaType: parseContentType("image/png")},
      photos: {
        type: "array",
        items: {...binary, contentMediaType: parseContentType("image/png")},
      },
      document: binary,
      metadata: {type: "any"},
      note: {type: "any"},
      mixed: {type: "any"},
      images: binary,
      encoded: {type: "string", format: undefined},
      unconstrained: {type: "any"},
    },
  })
  expect(input.schema(json.schema)).toMatchObject({
    properties: {
      preview: {$ref: expect.stringContaining("/schemas/Image")},
      document: {type: "any"},
    },
  })
})

it("specializes composed multipart fields without rewriting nested JSON or shared models", async () => {
  const input = await createTestInputFromYamlString(
    `openapi: 3.1.0
info: {title: Files, version: "1"}
components:
  schemas:
    Image: {contentMediaType: image/png}
    Fields:
      type: object
      properties:
        photo: {$ref: "#/components/schemas/Image"}
        metadata:
          type: object
          properties:
            logo: {$ref: "#/components/schemas/Image"}
paths:
  /upload:
    post:
      operationId: upload
      requestBody:
        content:
          multipart/form-data:
            schema:
              oneOf:
                - {$ref: "#/components/schemas/Fields"}
                - type: object
                  properties:
                    photo: {contentMediaType: image/jpeg}
      responses:
        "204": {description: Done}`,
    false,
  )
  const body = input.allOperations()[0]?.requestBody?.content[0]
  if (!body) {
    throw new Error("Expected a request body")
  }
  const image = {$ref: expect.stringContaining("/schemas/Image")}
  expect(body.encoding).toEqual({
    photo: {binaryContentType: parseContentTypeList("image/png, image/jpeg")},
  })
  expect(input.schema(body.schema)).toMatchObject({
    type: "union",
    schemas: [
      {
        properties: {
          photo: {type: "binary"},
          metadata: {properties: {logo: image}},
        },
      },
      {properties: {photo: {type: "binary"}}},
    ],
  })
  expect(input.allSchemas().Fields).toMatchObject({properties: {photo: image}})
  expect(input.allSchemas().Image).toMatchObject({type: "any"})
})
