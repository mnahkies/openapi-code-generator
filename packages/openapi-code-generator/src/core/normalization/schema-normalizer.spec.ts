import {beforeEach, describe, expect, it, vi} from "vitest"
import {FakeSchemaProvider} from "../../test/fake-schema-provider.ts"
import {irFixture as ir} from "../../test/ir-model.fixtures.test-utils.ts"
import {generationLib} from "../generation-lib.ts"
import {logger} from "../logger.ts"
import type {Schema} from "../openapi-types.ts"
import {SchemaNormalizer} from "./schema-normalizer.ts"

describe("core/input - SchemaNormalizer", () => {
  let schemaProvider: FakeSchemaProvider
  let schemaNormalizer: SchemaNormalizer

  beforeEach(() => {
    schemaProvider = new FakeSchemaProvider()
    schemaNormalizer = new SchemaNormalizer(
      {
        extractInlineSchemas: true,
        enumExtensibility: "open",
      },
      schemaProvider,
      {schema: () => ({type: "object"})},
    )
  })

  it("passes through $ref untouched", () => {
    const ref = {$ref: "#/components/schemas/Thing"}
    const actual = schemaNormalizer.normalize(ref)
    expect(actual).toBe(ref)
  })

  it("throws on unknown types", () => {
    expect(() => {
      // @ts-expect-error testing bad input
      schemaNormalizer.normalize({type: "not a type"})
    }).toThrow("unsupported type 'not a type'")
  })

  describe("primitives", () => {
    describe("strings", () => {
      it("handles a basic string", () => {
        const actual = schemaNormalizer.normalize({type: "string"})
        expect(actual).toStrictEqual(ir.string())
      })

      it("handles a enum string", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          enum: ["a", "b"],
        })
        expect(actual).toStrictEqual(
          ir.string({
            enum: ["a", "b"],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("handles a nullable enum string", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          enum: ["a", null, "b"],
        })
        expect(actual).toStrictEqual(
          ir.string({
            nullable: true,
            enum: ["a", "b"],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("coerces invalid enum members to strings", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          enum: ["a", 1, "b", false],
        })
        expect(actual).toStrictEqual(
          ir.string({
            enum: ["a", "1", "b", "false"],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("ignores empty enum arrays", () => {
        const actual = schemaNormalizer.normalize({type: "string", enum: []})
        expect(actual).toStrictEqual(ir.string())
      })

      it("normalizes single element enums to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          enum: ["a"],
        })
        expect(actual).toStrictEqual(ir.const({value: "a"}))
      })

      it("respects explicit open extensibility for single element enums", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          enum: ["a"],
          "x-enum-extensibility": "open",
        })
        expect(actual).toStrictEqual(
          ir.string({
            enum: ["a"],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("normalizes a const string to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          const: "task",
        })
        expect(actual).toStrictEqual(ir.const({value: "task"}))
      })

      it("normalizes a nullable const string to a nullable const", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          nullable: true,
          const: "task",
        })
        expect(actual).toStrictEqual(ir.const({value: "task", nullable: true}))
      })

      it("keeps a const closed even with explicit open extensibility", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          const: "task",
          "x-enum-extensibility": "open",
        })
        expect(actual).toStrictEqual(ir.const({value: "task"}))
      })

      it("passes through string specific modifiers", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          pattern: "^foo$",
          minLength: 1,
          maxLength: 10,
          format: "uri",
        })

        expect(actual).toStrictEqual(
          ir.string({
            format: "uri",
            pattern: "^foo$",
            minLength: 1,
            maxLength: 10,
          }),
        )
      })

      it("keeps encoded bytes as strings", () => {
        expect(
          schemaNormalizer.normalize({type: "string", format: "byte"}),
        ).toEqual(ir.string({format: "byte"}))
      })
    })

    describe("numbers", () => {
      it("handles a basic number", () => {
        const actual = schemaNormalizer.normalize({type: "number"})
        expect(actual).toStrictEqual(ir.number())
      })

      it("maps integer to number", () => {
        const actual = schemaNormalizer.normalize({type: "integer"})
        expect(actual).toStrictEqual(ir.number())
      })

      it("handles an enum number", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          enum: [1, 2],
        })
        expect(actual).toStrictEqual(
          ir.number({
            enum: [1, 2],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("normalizes a single element number enum to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          enum: [5],
        })
        expect(actual).toStrictEqual(ir.const({value: 5}))
      })

      it("normalizes a const number to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          const: 5,
        })
        expect(actual).toStrictEqual(ir.const({value: 5}))
      })

      it("handles an nullable enum number", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          enum: [1, 2, null],
        })
        expect(actual).toStrictEqual(
          ir.number({
            nullable: true,
            enum: [1, 2],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("filters invalid enum members", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          enum: [1, "foo", true, 2],
        })
        expect(actual).toStrictEqual(
          ir.number({
            enum: [1, 2],
            "x-enum-extensibility": "open",
          }),
        )
      })

      it("ignores empty enum arrays", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          enum: ["foo"],
        })
        expect(actual).toStrictEqual(ir.number())
      })

      it("passes through number specific modifiers", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          format: "int64",
          multipleOf: 2,
          maximum: 4,
          minimum: -2,
          exclusiveMaximum: 5,
          exclusiveMinimum: -3,
        })
        expect(actual).toStrictEqual(
          ir.number({
            format: "int64",
            multipleOf: 2,
            inclusiveMaximum: 4,
            inclusiveMinimum: -2,
            exclusiveMaximum: 5,
            exclusiveMinimum: -3,
          }),
        )
      })

      it("handles openapi 3.0 boolean exclusiveMaximum / exclusiveMinimum modifiers (true)", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          format: "int64",
          multipleOf: 2,
          maximum: 4,
          minimum: -2,
          exclusiveMaximum: true,
          exclusiveMinimum: true,
        })

        expect(actual).toStrictEqual(
          ir.number({
            format: "int64",
            multipleOf: 2,
            exclusiveMaximum: 4,
            exclusiveMinimum: -2,
          }),
        )
      })

      it("handles openapi 3.0 boolean exclusiveMaximum / exclusiveMinimum modifiers (false)", () => {
        const actual = schemaNormalizer.normalize({
          type: "number",
          format: "int64",
          multipleOf: 2,
          maximum: 4,
          minimum: -2,
          exclusiveMaximum: false,
          exclusiveMinimum: false,
        })

        expect(actual).toStrictEqual(
          ir.number({
            format: "int64",
            multipleOf: 2,
            inclusiveMaximum: 4,
            inclusiveMinimum: -2,
          }),
        )
      })
    })

    describe("booleans", () => {
      it("handles a basic boolean", () => {
        const actual = schemaNormalizer.normalize({type: "boolean"})
        expect(actual).toStrictEqual(ir.boolean())
      })

      it("normalizes boolean enum values to lowercase strings and respects nullable", () => {
        const actual = schemaNormalizer.normalize({
          type: "boolean",
          enum: ["TRUE", "False", null],
        })
        expect(actual).toStrictEqual(
          ir.boolean({
            enum: ["true", "false"],
            nullable: true,
          }),
        )
      })

      it("ignores empty enum arrays", () => {
        const actual = schemaNormalizer.normalize({type: "boolean", enum: []})
        expect(actual).toStrictEqual(ir.boolean())
      })

      it("normalizes a const boolean to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "boolean",
          const: true,
        })
        expect(actual).toStrictEqual(ir.const({value: true}))
      })

      it("normalizes a single element boolean enum to a const", () => {
        const actual = schemaNormalizer.normalize({
          type: "boolean",
          enum: [false],
        })
        expect(actual).toStrictEqual(ir.const({value: false}))
      })
    })

    describe("null", () => {
      it("handles a null schema", () => {
        expect(schemaNormalizer.normalize({type: "null"})).toEqual(ir.null())
        expect(schemaNormalizer.normalize({type: ["null"]})).toEqual(ir.null())
      })
    })
  })

  describe("const", () => {
    it("normalizes a const with a string value", () => {
      const actual = schemaNormalizer.normalize({
        const: "foo",
      })
      expect(actual).toStrictEqual(ir.const({value: "foo"}))
    })

    it("normalizes a const with a number value", () => {
      const actual = schemaNormalizer.normalize({
        const: 123,
      })
      expect(actual).toStrictEqual(ir.const({value: 123}))
    })

    it("normalizes a const with a boolean value", () => {
      const actual = schemaNormalizer.normalize({
        const: true,
      })
      expect(actual).toStrictEqual(ir.const({value: true}))
    })
  })

  describe("binaries", () => {
    it("accepts format: binary without an explicit string type", () => {
      expect(schemaNormalizer.normalize({format: "binary"})).toEqual(
        ir.binary(),
      )
    })

    it.each(["base64", "base64url"])(
      "keeps %s content encoded as a string",
      (contentEncoding) => {
        expect(
          schemaNormalizer.normalize({
            type: "string",
            contentMediaType: "image/png",
            contentEncoding,
          }),
        ).toEqual(ir.string())
      },
    )

    describe("type: string, format: binary", () => {
      it("preserves byte limits and nullability on raw binary schemas", () => {
        const actual = schemaNormalizer.normalize({
          type: "string",
          format: "binary",
          minLength: 1,
          maxLength: 42,
          nullable: true,
        })
        expect(actual).toEqual(
          ir.binary({minLength: 1, maxLength: 42, nullable: true}),
        )
      })
    })
  })

  describe("custom types", () => {
    it("handles type: any", () => {
      const actual = schemaNormalizer.normalize({type: "any"})
      expect(actual).toStrictEqual(ir.any())
    })

    it("handles type: never", () => {
      const actual = schemaNormalizer.normalize({type: "never"})
      expect(actual).toStrictEqual(ir.never())
    })
  })

  describe("arrays", () => {
    it("handles a primitive array", () => {
      const actual = schemaNormalizer.normalize({
        type: "array",
        items: {type: "string"},
      })

      expect(actual).toStrictEqual(
        ir.array({
          items: ir.string(),
        }),
      )
    })

    it("replaces missing items with UnknownObject$Ref", () => {
      const actual = schemaNormalizer.normalize({
        type: "array",
      })

      expect(actual).toStrictEqual(
        ir.array({
          items: {$ref: generationLib.UnknownObject$Ref},
        }),
      )
    })
  })

  describe("objects", () => {
    it("filters required fields not present in properties", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {a: {type: "string"}},
        required: ["a", "missing"],
      })
      expect(actual).toStrictEqual(
        ir.object({
          type: "object",
          properties: {
            a: ir.string(),
          },
          required: ["a"],
        }),
      )
    })

    it("normalizes allOf entries and infers nullable when a null branch is present", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        allOf: [
          {type: "string"},
          {type: "null"},
          {$ref: "#/components/schemas/Thing"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          nullable: true,
          schemas: [ir.string(), {$ref: "#/components/schemas/Thing"}],
        }),
      )
    })

    it("squashes anonymous allOf entries", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        allOf: [
          {type: "object", properties: {foo: {type: "string"}}},
          {type: "object", properties: {bar: {type: "string"}}},
          {
            type: "object",
            properties: {baz: {type: "string"}},
            required: ["foo"],
          },
        ],
      })

      expect(actual).toStrictEqual(
        ir.object({
          properties: {
            foo: ir.string(),
            bar: ir.string(),
            baz: ir.string(),
          },
          // todo: gets skipped because not declared - we're filtering it too early.
          // required: ["foo"],
        }),
      )
    })

    it("squashes anonymous allOf entries when a named entry is present", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        allOf: [
          {$ref: "#/components/schemas/Thing"},
          {type: "object", properties: {bar: {type: "string"}}},
          {type: "object", properties: {baz: {type: "string"}}},
        ],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          schemas: [
            {$ref: "#/components/schemas/Thing"},
            ir.object({
              properties: {
                bar: ir.string(),
                baz: ir.string(),
              },
            }),
          ],
        }),
      )
    })

    it("doesn't squash anonymous allOf entries when it could change the result", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        allOf: [
          {type: "object", properties: {foo: {type: "string"}}},
          {type: "object", properties: {bar: {type: "string"}}},
          {$ref: "#/components/schemas/Thing"},
          {type: "object", properties: {foobar: {type: "string"}}},
          {type: "object", properties: {baz: {type: "string"}}},
        ],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          schemas: [
            ir.object({
              properties: {
                foo: ir.string(),
                bar: ir.string(),
              },
            }),
            {$ref: "#/components/schemas/Thing"},
            ir.object({
              properties: {
                foobar: ir.string(),
                baz: ir.string(),
              },
            }),
          ],
        }),
      )
    })

    it("normalizes oneOf entries and infers nullable when a null branch is present", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        oneOf: [
          {type: "number"},
          {type: "null"},
          {$ref: "#/components/schemas/RefModel"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          nullable: true,
          schemas: [ir.number(), {$ref: "#/components/schemas/RefModel"}],
        }),
      )
    })

    it("normalizes anyOf entries and infers nullable when a null branch is present", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        anyOf: [
          {type: "number"},
          {type: "null"},
          {$ref: "#/components/schemas/Another"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          nullable: true,
          schemas: [ir.number(), {$ref: "#/components/schemas/Another"}],
        }),
      )
    })

    it("squashes an object with allOf", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {
          name: {type: "string"},
        },
        allOf: [
          {
            type: "object",
            properties: {
              id: {type: "string"},
            },
          },
        ],
      })

      expect(actual).toStrictEqual(
        ir.object({properties: {id: ir.string(), name: ir.string()}}),
      )
    })

    it("handles property overwriting", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        allOf: [
          {type: "object", properties: {a: {type: "string"}}},
          {type: "object", properties: {a: {type: "number"}}},
        ],
      })

      expect(actual).toMatchObject({
        properties: {
          a: ir.number(),
        },
      })
    })

    it("lifts the raw schema properties into an allOf when combined with oneOf", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {
          name: {type: "string"},
        },
        allOf: [
          {
            type: "object",
            properties: {
              id: {type: "string"},
            },
          },
        ],
        oneOf: [
          {type: "object", properties: {type: {enum: ["foo"]}}},
          {type: "object", properties: {type: {enum: ["bar"]}}},
        ],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          schemas: [
            ir.object({properties: {id: ir.string(), name: ir.string()}}),
            ir.union({
              schemas: [
                ir.object({
                  properties: {
                    type: ir.const({value: "foo"}),
                  },
                }),
                ir.object({
                  properties: {
                    type: ir.const({value: "bar"}),
                  },
                }),
              ],
            }),
          ],
        }),
      )
    })

    it("handles concurrent use of allOf and oneOf", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {
          name: {type: "string"},
        },
        oneOf: [
          {type: "object", properties: {type: {enum: ["foo"]}}},
          {type: "object", properties: {type: {enum: ["bar"]}}},
        ],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          schemas: [
            ir.object({properties: {name: ir.string()}}),
            ir.union({
              schemas: [
                ir.object({
                  properties: {
                    type: ir.const({value: "foo"}),
                  },
                }),
                ir.object({
                  properties: {
                    type: ir.const({value: "bar"}),
                  },
                }),
              ],
            }),
          ],
        }),
      )
    })

    it("can pull a base property definition into oneOf modifiers", () => {
      // as seen in github api definitions
      const actual = schemaNormalizer.normalize({
        type: "object",
        required: ["name"],
        properties: {
          name: {type: "string"},
          foo: {type: "string"},
          bar: {type: "string"},
        },
        oneOf: [{required: ["foo"]}, {required: ["bar"]}],
      })

      expect(actual).toStrictEqual(
        ir.intersection({
          schemas: [
            ir.object({
              properties: {
                name: ir.string(),
                // note: these don't *actually* need to be defined in the base object
                // given they are repeated in the intersected union, but it simplifies the initial implementation
                foo: ir.string(),
                bar: ir.string(),
              },
              required: ["name"],
            }),
            ir.union({
              schemas: [
                ir.object({properties: {foo: ir.string()}, required: ["foo"]}),
                ir.object({properties: {bar: ir.string()}, required: ["bar"]}),
              ],
            }),
          ],
        }),
      )
    })
  })

  describe("discriminator", () => {
    describe("all alternatives are $ref of type: object", () => {
      it("supports mapping", () => {
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Foo"),
          ir.object({
            properties: {type: ir.string({enum: ["foo"]})},
            required: ["type"],
          }),
        )
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Bar"),
          ir.object({
            properties: {type: ir.string({enum: ["bar"]})},
            required: ["type"],
          }),
        )

        const actual = schemaNormalizer.normalize({
          type: "object",
          discriminator: {
            propertyName: "type",
            mapping: {
              foo: "#/components/schemas/Foo",
              bar: "#/components/schemas/Bar",
            },
          },
          oneOf: [
            {$ref: "#/components/schemas/Foo"},
            {$ref: "#/components/schemas/Bar"},
          ],
        })

        expect(actual).toStrictEqual(
          ir.union({
            discriminator: {
              propertyName: "type",
              mapping: {
                foo: ir.ref("/components/schemas/Foo"),
                bar: ir.ref("/components/schemas/Bar"),
              },
            },
            schemas: [
              ir.ref("/components/schemas/Foo"),
              ir.ref("/components/schemas/Bar"),
            ],
          }),
        )
      })

      it("supports a defined path mapping", () => {
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
          ir.object({
            properties: {type: ir.string({enum: ["foo"]})},
            required: ["type"],
          }),
        )
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
          ir.object({
            properties: {type: ir.string({enum: ["bar"]})},
            required: ["type"],
          }),
        )

        const actual = schemaNormalizer.normalize({
          type: "object",
          discriminator: {
            propertyName: "type",
            mapping: {
              foo: "#/components/schemas/Foo",
              bar: "#/components/schemas/Bar",
            },
          },
          oneOf: [
            {$ref: "/absolute/path.yaml#/components/schemas/Foo"},
            {$ref: "/absolute/path.yaml#/components/schemas/Bar"},
          ],
        })

        expect(actual).toStrictEqual(
          ir.union({
            discriminator: {
              propertyName: "type",
              mapping: {
                foo: ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
                bar: ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
              },
            },
            schemas: [
              ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
              ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
            ],
          }),
        )
      })

      // todo: normalize relative paths / uris properly here.
      it.skip("supports a cross-file defined path mapping", () => {
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
          ir.object({properties: {type: ir.string()}}),
        )
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
          ir.object({properties: {type: ir.string()}}),
        )

        const actual = schemaNormalizer.normalize({
          type: "object",
          discriminator: {
            propertyName: "type",
            mapping: {
              foo: "./path.yaml#/components/schemas/Foo",
              bar: "./path.yaml#/components/schemas/Bar",
            },
          },
          oneOf: [
            {$ref: "/absolute/path.yaml#/components/schemas/Foo"},
            {$ref: "/absolute/path.yaml#/components/schemas/Bar"},
          ],
        })

        expect(actual).toStrictEqual(
          ir.union({
            discriminator: {
              propertyName: "type",
              mapping: {
                foo: ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
                bar: ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
              },
            },
            schemas: [
              ir.ref("/components/schemas/Foo", "/absolute/path.yaml"),
              ir.ref("/components/schemas/Bar", "/absolute/path.yaml"),
            ],
          }),
        )
      })

      it("infers a mapping when none provided", () => {
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Foo"),
          ir.object({
            properties: {type: ir.string({enum: ["foo"]})},
            required: ["type"],
          }),
        )
        schemaProvider.registerTestRef(
          ir.ref("/components/schemas/Bar"),
          ir.object({
            properties: {type: ir.string({enum: ["bar"]})},
            required: ["type"],
          }),
        )

        const actual = schemaNormalizer.normalize({
          type: "object",
          discriminator: {
            propertyName: "type",
          },
          oneOf: [
            {$ref: "#/components/schemas/Foo"},
            {$ref: "#/components/schemas/Bar"},
          ],
        })

        expect(actual).toStrictEqual(
          ir.union({
            discriminator: {
              propertyName: "type",
              mapping: {
                Foo: ir.ref("/components/schemas/Foo"),
                Bar: ir.ref("/components/schemas/Bar"),
              },
            },
            schemas: [
              ir.ref("/components/schemas/Foo"),
              ir.ref("/components/schemas/Bar"),
            ],
          }),
        )
      })
    })

    it("ignores the discriminator property where some alternatives are not type: object", () => {})

    it("ignores the discriminator property where no composition is defined", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {
          name: {type: "string"},
          type: {type: "string"},
        },
        discriminator: {
          propertyName: "type",
          mapping: {
            foo: "#/components/schemas/Foo",
            bar: "#/components/schemas/Bar",
          },
        },
      })

      expect(actual).toStrictEqual(
        ir.object({properties: {name: ir.string(), type: ir.string()}}),
      )
    })

    // todo: figure this out
    it.skip("handles a discriminator altering the base object with in-line schemas", () => {
      // example derived from POST /repos/{owner}/{repo}/check-runs
      const actual = schemaNormalizer.normalize({
        type: "object",
        properties: {
          status: {type: "string", enum: ["success", "fail", "in-progress"]},
          completed_at: {type: "string", format: "date-time"},
        },
        oneOf: [
          {
            type: "object",
            properties: {status: {type: "string", enum: ["success", "fail"]}},
            required: ["completed_at"],
          },
          {
            type: "object",
            properties: {status: {type: "string", enum: ["in-progress"]}},
          },
        ],
        discriminator: {
          propertyName: "status",
        },
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [
            ir.object({
              properties: {
                status: ir.string({enum: ["success", "fail"]}),
                completed_at: ir.string({format: "date-time"}),
              },
              required: ["completed_at"],
            }),
            ir.object({
              properties: {
                status: ir.string({enum: ["in-progress"]}),
                completed_at: ir.string({format: "date-time"}),
              },
            }),
          ],
          discriminator: {
            propertyName: "status",
            mapping: {
              success: ir.object({
                properties: {
                  status: ir.string({enum: ["success", "fail"]}),
                  completed_at: ir.string({format: "date-time"}),
                },
                required: ["completed_at"],
              }),
              fail: ir.object({
                properties: {
                  status: ir.string({enum: ["success", "fail"]}),
                  completed_at: ir.string({format: "date-time"}),
                },
                required: ["completed_at"],
              }),
              "in-progress": ir.object({
                properties: {
                  status: ir.string({enum: ["in-progress"]}),
                  completed_at: ir.string({format: "date-time"}),
                },
              }),
            },
          },
        }),
      )
    })

    it("ignores the discriminator property where some alternatives are inline schemas", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        discriminator: {
          propertyName: "type",
        },
        oneOf: [
          {type: "object", properties: {type: {type: "string"}}},
          {$ref: "#/components/schemas/Bar"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [
            ir.object({properties: {type: ir.string()}}),
            ir.ref("/components/schemas/Bar"),
          ],
        }),
      )
    })

    it("ignores the discriminator property when the discriminator property is missing in one or more alternatives", () => {
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Foo"),
        ir.object({
          properties: {type: ir.string({enum: ["foo"]})},
          required: ["type"],
        }),
      )
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Bar"),
        ir.object({
          properties: {other: ir.string({enum: ["bar"]})},
          required: ["other"],
        }),
      )

      const actual = schemaNormalizer.normalize({
        type: "object",
        discriminator: {
          propertyName: "type",
        },
        oneOf: [
          {$ref: "#/components/schemas/Foo"},
          {$ref: "#/components/schemas/Bar"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [
            ir.ref("/components/schemas/Foo"),
            ir.ref("/components/schemas/Bar"),
          ],
        }),
      )
    })

    it("ignores the discriminator property when the discriminator property is not an enum in all alternatives", () => {
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Foo"),
        ir.object({properties: {type: ir.string()}}),
      )
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Bar"),
        ir.object({properties: {type: ir.string()}}),
      )

      const actual = schemaNormalizer.normalize({
        type: "object",
        discriminator: {
          propertyName: "type",
        },
        oneOf: [
          {$ref: "#/components/schemas/Foo"},
          {$ref: "#/components/schemas/Bar"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [
            ir.ref("/components/schemas/Foo"),
            ir.ref("/components/schemas/Bar"),
          ],
        }),
      )
    })

    it("supports a const discriminator property", () => {
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Foo"),
        ir.object({
          required: ["type"],
          properties: {type: ir.const({value: "foo"})},
        }),
      )
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Bar"),
        ir.object({
          required: ["type"],
          properties: {type: ir.const({value: "bar"})},
        }),
      )

      const actual = schemaNormalizer.normalize({
        type: "object",
        discriminator: {
          propertyName: "type",
        },
        oneOf: [
          {$ref: "#/components/schemas/Foo"},
          {$ref: "#/components/schemas/Bar"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          discriminator: {
            propertyName: "type",
            mapping: {
              Foo: ir.ref("/components/schemas/Foo"),
              Bar: ir.ref("/components/schemas/Bar"),
            },
          },
          schemas: [
            ir.ref("/components/schemas/Foo"),
            ir.ref("/components/schemas/Bar"),
          ],
        }),
      )
    })

    it("ignores the discriminator property when the discriminator property is not required in all alternatives", () => {
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Foo"),
        ir.object({properties: {type: ir.string({enum: ["foo"]})}}),
      )
      schemaProvider.registerTestRef(
        ir.ref("/components/schemas/Bar"),
        ir.object({properties: {type: ir.string({enum: ["bar"]})}}),
      )

      const actual = schemaNormalizer.normalize({
        type: "object",
        discriminator: {
          propertyName: "type",
        },
        oneOf: [
          {$ref: "#/components/schemas/Foo"},
          {$ref: "#/components/schemas/Bar"},
        ],
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [
            ir.ref("/components/schemas/Foo"),
            ir.ref("/components/schemas/Bar"),
          ],
        }),
      )
    })
  })

  describe("empty schemas / additionalProperties", () => {
    it("translates '{}' to an any", () => {
      const actual = schemaNormalizer.normalize({})
      expect(actual).toStrictEqual(ir.any())
    })

    it("translates '{description: foo}' to an any", () => {
      const actual = schemaNormalizer.normalize({description: "foo"})
      expect(actual).toStrictEqual(ir.any())
    })

    it("translates 'type: object' to Record<string, any>", () => {
      const actual = schemaNormalizer.normalize({type: "object"})
      expect(actual).toStrictEqual(ir.record())
    })

    it("translates 'type: object' with a description to Record<string, any>", () => {
      const actual = schemaNormalizer.normalize({
        type: "object",
        description: "something",
      })
      expect(actual).toStrictEqual(ir.record())
    })

    it("translates '{additionalProperties: true}' to an Record<string, any>", () => {
      const actual = schemaNormalizer.normalize({
        additionalProperties: true,
      })

      expect(actual).toStrictEqual(ir.record())
    })

    it("translates '{additionalProperties: number}' to an Record<string, number>", () => {
      const actual = schemaNormalizer.normalize({
        additionalProperties: {type: "number"},
      })

      expect(actual).toStrictEqual(
        ir.record({
          key: ir.string(),
          value: ir.number(),
        }),
      )
    })

    it("translates '{additionalProperties: $ref}' to an Record<string, SomeClass>", () => {
      const actual = schemaNormalizer.normalize({
        additionalProperties: {$ref: "#/components/schemas/SomeClass"},
      })

      expect(actual).toStrictEqual(
        ir.record({
          key: ir.string(),
          value: {$ref: "#/components/schemas/SomeClass"},
        }),
      )
    })

    it("translates '{additionalProperties: false}' to an Record<string, never>", () => {
      const actual = schemaNormalizer.normalize({
        additionalProperties: false,
      })

      expect(actual).toStrictEqual(
        ir.record({
          key: ir.string(),
          value: ir.never(),
        }),
      )
    })

    it("translates an object with properties + additionalProperties", () => {
      const actual = schemaNormalizer.normalize({
        properties: {name: {type: "string"}},
        additionalProperties: true,
      })

      expect(actual).toStrictEqual(
        ir.object({
          properties: {name: ir.string()},
          additionalProperties: ir.record(),
        }),
      )
    })
  })

  describe("type: undefined", () => {
    it("detects a numeric enum", () => {
      const actual = schemaNormalizer.normalize({
        type: undefined,
        enum: [1, 2, 3],
      })

      expect(actual).toStrictEqual(
        ir.number({
          "x-enum-extensibility": "open",
          enum: [1, 2, 3],
        }),
      )
    })

    it("detects a boolean const", () => {
      const actual = schemaNormalizer.normalize({
        type: undefined,
        enum: [true],
      })

      expect(actual).toStrictEqual(
        ir.const({
          value: true,
        }),
      )
    })

    it("detects a string enum", () => {
      const actual = schemaNormalizer.normalize({
        type: undefined,
        enum: ["foo", "bar"],
      })

      expect(actual).toStrictEqual(
        ir.string({
          "x-enum-extensibility": "open",
          enum: ["foo", "bar"],
        }),
      )
    })

    it("will fallback to assuming its an any, when nothing is present", () => {
      const actual = schemaNormalizer.normalize({})
      expect(actual).toStrictEqual(ir.any())
    })

    it("will fallback to assuming its an object, when properties are present", () => {
      const actual = schemaNormalizer.normalize({
        properties: {name: {type: "string"}},
      })
      expect(actual).toStrictEqual(
        ir.object({
          properties: {name: ir.string()},
        }),
      )
    })
  })

  describe.each(["oneOf", "anyOf"] as const)(
    "%s with a sibling type",
    (key) => {
      it("preserves alternatives even with a scalar type", () => {
        expect(
          schemaNormalizer.normalize({
            type: "string",
            [key]: [
              {type: "string", const: "a"},
              {type: "string", const: "b"},
            ],
          }),
        ).toStrictEqual(
          ir.union({schemas: [ir.const({value: "a"}), ir.const({value: "b"})]}),
        )
      })

      it("preserves array items and recognizes a nullable type array", () => {
        const warn = vi.spyOn(logger, "warn")
        try {
          expect(
            schemaNormalizer.normalize({
              type: ["null", "array", "string"],
              [key]: [
                {type: ["string", "null"]},
                {type: "array", items: {type: "string"}},
              ],
            }),
          ).toStrictEqual(
            ir.union({
              schemas: [
                ir.string({nullable: true}),
                ir.array({items: ir.string()}),
              ],
            }),
          )
          expect(warn).not.toHaveBeenCalled()
        } finally {
          warn.mockRestore()
        }
      })

      it("adds missing alternatives and warns once without mutating the input", () => {
        const warn = vi.spyOn(logger, "warn").mockImplementation(() => {})
        try {
          const schema: Schema = {
            type: ["object", "null", "number"],
            [key]: [{$ref: "#/components/schemas/User"}],
          }
          const expected = ir.union({
            nullable: true,
            schemas: [{$ref: "#/components/schemas/User"}, ir.number()],
          })
          expect(schemaNormalizer.normalize(schema)).toStrictEqual(expected)
          expect(schemaNormalizer.normalize(schema)).toStrictEqual(expected)
          expect(schema[key]).toHaveLength(1)
          expect(warn).toHaveBeenCalledExactlyOnceWith(
            `Adding missing types to ${key}: null, number`,
            {schema},
          )
        } finally {
          warn.mockRestore()
        }
      })
    },
  )

  it("preserves a referenced string constraint without adding an unrestricted string", () => {
    const ref = {$ref: "#/components/schemas/Name"}
    const normalizer = new SchemaNormalizer(
      {extractInlineSchemas: true, enumExtensibility: "open"},
      schemaProvider,
      {schema: () => ({type: "string", minLength: 1})},
    )
    expect(
      normalizer.normalize({
        type: ["string", "number"],
        oneOf: [ref, {type: "number"}],
      }),
    ).toStrictEqual(ir.union({schemas: [ref, ir.number()]}))
  })

  it("preserves a union containing only null", () => {
    expect(
      schemaNormalizer.normalize({type: ["null"], oneOf: [{type: "null"}]}),
    ).toStrictEqual(schemaNormalizer.normalize({type: "null"}))
  })

  describe("HACK: fixNullableAllOf", () => {
    it("treats allOf beside a null type as a nullable object", () => {
      const ref = {$ref: "#/components/schemas/User"}
      for (const type of ["null" as const, ["null" as const]]) {
        expect(schemaNormalizer.normalize({type, allOf: [ref]})).toStrictEqual(
          ir.intersection({nullable: true, schemas: [ref]}),
        )
      }
    })

    it("applies a sibling null type to the entire allOf intersection", () => {
      const user = {$ref: "#/components/schemas/User"}
      const privateUser = {$ref: "#/components/schemas/PrivateUser"}

      for (const type of ["null" as const, ["null" as const]]) {
        expect(
          schemaNormalizer.normalize({type, allOf: [user, privateUser]}),
        ).toStrictEqual(
          ir.intersection({nullable: true, schemas: [user, privateUser]}),
        )
      }
    })
  })

  describe("openapi 3.2", () => {
    it("translates a type array to oneOf and preserves nullable", () => {
      const actual = schemaNormalizer.normalize({
        type: ["string", "number", "null"],
      })

      expect(actual).toStrictEqual(
        ir.union({
          schemas: [ir.string({nullable: true}), ir.number({nullable: true})],
        }),
      )
    })
  })
})
