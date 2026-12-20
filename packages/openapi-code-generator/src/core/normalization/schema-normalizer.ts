import {isNonEmptyArray} from "@nahkies/typescript-common-runtime/types"
import type {InputConfig, ISchemaProvider} from "../input.ts"
import {logger} from "../logger.ts"
import type {
  Discriminator,
  Reference,
  Schema,
  SchemaNumber,
  SchemaObject,
  SchemaString,
  SchemaType,
} from "../openapi-types.ts"
import type {
  IRModel,
  IRModelAny,
  IRModelArray,
  IRModelBase,
  IRModelBoolean,
  IRModelConst,
  IRModelIntersection,
  IRModelNumeric,
  IRModelObject,
  IRModelRecord,
  IRModelString,
  IRModelUnion,
  IRRef,
  MaybeIRModel,
} from "../openapi-types-normalized.ts"
import {getRawNameFromRef, isRef, parseContentType} from "../openapi-utils.ts"

export class SchemaNormalizer {
  private readonly warnedRecursiveUnions = new WeakSet<Schema>()
  private readonly warnedIncompleteUnions = new WeakSet<Schema>()

  constructor(
    private readonly config: InputConfig,
    private readonly schemaProvider: ISchemaProvider,
    private readonly loader: {schema(ref: Reference): Schema},
  ) {}

  // TODO: HACK: Some specs (e.g. Okta `JsonSigningWebKey`) use `allOf` to inherit from a `oneOf` that
  //             includes itself. Ignore the `oneOf` branch on the parent in this case.
  private fixRecursiveUnions(schema: Schema): Schema {
    if (!("allOf" in schema && schema.allOf?.length)) {
      return schema
    }
    const branches = schema.allOf
    const allOf = branches.map((item) => {
      if (!isRef(item)) {
        return item
      }

      const parent = this.loader.schema(item)

      if (
        parent.oneOf?.some(
          (branch) => isRef(branch) && this.loader.schema(branch) === schema,
        )
      ) {
        if (!this.warnedRecursiveUnions.has(parent)) {
          this.warnedRecursiveUnions.add(parent)
          logger.warn(
            "Ignoring recursive oneOf when inheriting shared constraints via allOf",
            {parent: item.$ref},
          )
        }
        return {...parent, oneOf: undefined, discriminator: undefined}
      }
      return item
    })

    return allOf.some((item, index) => item !== branches[index])
      ? {...schema, allOf}
      : schema
  }

  // TODO: HACK: GitHub emits type: null beside allOf for nullable objects.
  //             https://github.com/github/rest-api-description/issues/2534
  private fixNullableAllOf(schema: Schema): Schema {
    if (schema.type === "null" && schema.allOf?.length) {
      return {...schema, type: "object", nullable: true}
    }
    return schema
  }

  private getEnumExtensibility(
    schemaObject: {"x-enum-extensibility"?: "open" | "closed" | undefined},
    enumValues: unknown[],
  ) {
    return (
      schemaObject["x-enum-extensibility"] ??
      (enumValues.length === 1 ? "closed" : this.config.enumExtensibility)
    )
  }

  /**
   * Determines whether a schema should be normalized to an {@link IRModelConst}.
   *
   * An explicit `const` always results in a constant (a constant is by definition
   * not extensible). An enum with a single possible value also becomes a constant
   * unless the user explicitly opts in to open extensibility.
   */
  private getConstValue(
    schemaObject: {
      enum?: (string | number | boolean | null)[] | undefined
      const?: string | number | boolean | null | undefined
      "x-enum-extensibility"?: "open" | "closed" | undefined
    },
    isScalar: (it: unknown) => it is string | number | boolean,
    coerce: (it: string | number | boolean) => string | number | boolean,
  ): string | number | boolean | undefined {
    if (schemaObject.const !== undefined && isScalar(schemaObject.const)) {
      return coerce(schemaObject.const)
    }

    if (
      schemaObject.enum?.length === 1 &&
      isScalar(schemaObject.enum[0]) &&
      schemaObject["x-enum-extensibility"] !== "open"
    ) {
      return coerce(schemaObject.enum[0])
    }

    return undefined
  }

  private hasPropertiesOrComposition(schema: SchemaObject): boolean {
    return Boolean(
      schema.allOf?.length ||
        schema.oneOf?.length ||
        schema.anyOf?.length ||
        Object.keys(schema.properties ?? {}).length > 0,
    )
  }

  // TODO: HACK: Some 3.1 descriptions list alternatives (especially null) only
  //             in the sibling type array. Keep the more specific union branches intact.
  //             https://github.com/github/rest-api-description/issues/7670
  private includeMissingUnionTypes(
    schema: Schema,
    types: SchemaType[],
  ): SchemaObject {
    const represented = new Set<SchemaType>()
    const seen = new Set<string>()

    const visit = (branch: Schema | Reference): void => {
      if (isRef(branch)) {
        if (seen.has(branch.$ref)) {
          return
        }

        seen.add(branch.$ref)
        visit(this.loader.schema(branch))
        return
      }

      if (branch.nullable) {
        represented.add("null")
      }

      if (Array.isArray(branch.type)) {
        for (const type of branch.type) {
          represented.add(type)
        }
      } else if (branch.type) {
        represented.add(branch.type)
      } else if (branch.oneOf || branch.anyOf) {
        branch.oneOf?.forEach(visit)
        branch.anyOf?.forEach(visit)
      } else {
        const value = branch.const ?? branch.enum?.[0]
        const kind = typeof value

        represented.add(
          kind === "string" || kind === "number" || kind === "boolean"
            ? kind
            : "object",
        )
      }
    }

    schema.anyOf?.forEach(visit)
    schema.oneOf?.forEach(visit)

    const missing = [...new Set(types)].filter(
      (type) => type && !represented.has(type),
    )

    const key = schema.anyOf?.length ? "anyOf" : "oneOf"

    if (missing.length && !this.warnedIncompleteUnions.has(schema)) {
      this.warnedIncompleteUnions.add(schema)
      logger.warn(`Adding missing types to ${key}: ${missing.join(", ")}`, {
        schema,
      })
    }

    return {
      ...schema,
      type: "object",
      [key]: [...(schema[key] ?? []), ...missing.map((type) => ({type}))],
    }
  }

  public normalize(schemaObject: Schema): IRModel
  public normalize(schemaObject: Reference): IRRef
  public normalize(schemaObject: Schema | Reference): IRModel | IRRef
  public normalize(input: Schema | Reference): IRModel | IRRef {
    const self = this

    if (isRef(input)) {
      return input satisfies IRRef
    }

    // Check before copying the schema: recursive references rely on object identity.
    const schema = this.fixRecursiveUnions(input)
    const schemaObject = this.fixNullableAllOf(schema)

    // Route unions through the composition logic before expanding type arrays.
    if (schemaObject.oneOf?.length || schemaObject.anyOf?.length) {
      if (Array.isArray(schemaObject.type)) {
        return self.normalize(
          this.includeMissingUnionTypes(schemaObject, schemaObject.type),
        )
      }
      if (schemaObject.type !== "object") {
        return self.normalize({...schemaObject, type: "object"})
      }
    }

    // TODO: HACK: translates a type array into a a anyOf - unsure if this makes sense,
    //             or is the cleanest way to do it. I'm fairly sure this will work fine
    //             for most things though.
    if (Array.isArray(schemaObject.type)) {
      if (schemaObject.type.length === 1 && schemaObject.type[0] === "null") {
        return self.normalize({...schemaObject, type: "null"})
      }

      const nullable = Boolean(schemaObject.type.find((it) => it === "null"))

      return self.normalize({
        type: "object",
        anyOf: schemaObject.type
          .filter((it) => it !== "null")
          .map((it) => ({
            ...schemaObject,
            type: it,
            nullable,
          })),
      })
    }

    const base: IRModelBase = {
      isIRModel: true,
      nullable: schemaObject.nullable || false,
      default: schemaObject.default,
      "x-internal-preprocess": schemaObject["x-internal-preprocess"],
    }

    switch (schemaObject.type) {
      case undefined: {
        // hack: detect missing `type` but `const`/`enum` provided, implying a `type`
        if (typeof schemaObject.const === "string") {
          return self.normalize({...schemaObject, type: "string"})
        } else if (typeof schemaObject.const === "number") {
          return self.normalize({...schemaObject, type: "number"})
        } else if (typeof schemaObject.const === "boolean") {
          return self.normalize({...schemaObject, type: "boolean"})
        }

        if (schemaObject.enum?.length) {
          if (schemaObject.enum?.every((it) => typeof it === "number")) {
            return self.normalize({...schemaObject, type: "number"})
          }
          if (schemaObject.enum?.every((it) => typeof it === "boolean")) {
            return self.normalize({...schemaObject, type: "boolean"})
          }
          return self.normalize({...schemaObject, type: "string"})
        }

        // `{}` or `{description: "something"}` should translate to `any`
        if (
          !this.hasPropertiesOrComposition(schemaObject) &&
          schemaObject.additionalProperties === undefined
        ) {
          // ...unless it's raw binary, or binary encoded as a string
          if (
            schemaObject.format === "binary" ||
            schemaObject.format === "byte" ||
            schemaObject.contentEncoding
          ) {
            return self.normalize({...schemaObject, type: "string"})
          }
          return self.normalize({...schemaObject, type: "any"})
        }

        return self.normalize({...schemaObject, type: "object"})
      }
      case "null": {
        return {...base, type: "null"}
      }
      case "object": {
        if (!this.hasPropertiesOrComposition(schemaObject)) {
          if (
            schemaObject.additionalProperties === undefined ||
            schemaObject.additionalProperties === true
          ) {
            return this.record(base, {type: "string"}, {type: "any"})
          } else if (schemaObject.additionalProperties === false) {
            return this.record(base, {type: "string"}, {type: "never"})
          } else {
            return this.record(
              base,
              {type: "string"},
              schemaObject.additionalProperties,
            )
          }
        }

        const properties = normalizeProperties(schemaObject.properties)

        const hasNull =
          hasATypeNull(schemaObject.allOf) ||
          hasATypeNull(schemaObject.oneOf) ||
          hasATypeNull(schemaObject.anyOf)

        const nullable = base.nullable || hasNull

        const required = (schemaObject.required ?? []).filter((it) => {
          const include = Reflect.has(properties, it)

          if (!include) {
            logger.warn(
              `skipping required property '${it}' not present on object`,
            )
          }

          return include
        })

        const additionalProperties = self.normalizeAdditionalProperties(
          {...base, nullable},
          schemaObject,
        )

        const result = {
          ...base,
          nullable,
          type: "object",
          required,
          properties,
          additionalProperties,
        } satisfies IRModelObject

        const allOf = this.normalizeComposition(
          schemaObject.allOf,
          schemaObject,
        )
        const oneOf = this.normalizeComposition(
          schemaObject.oneOf,
          schemaObject,
        )
        const anyOf = this.normalizeComposition(
          schemaObject.anyOf,
          schemaObject,
        )

        const isPartOfComposition = Boolean(
          allOf.length || oneOf.length || anyOf.length,
        )

        if (!isPartOfComposition) {
          if (
            hasNull &&
            !Object.keys(properties).length &&
            !additionalProperties
          ) {
            return {...base, type: "null"}
          }
          return result
        }

        const hasOwnProperties = Boolean(
          additionalProperties || Object.keys(properties).length > 0,
        )

        const maybeIntersection = this.intersection(
          {...base, nullable},
          hasOwnProperties ? [...allOf, result] : allOf,
        )
        const maybeUnion = this.union(
          {...base, nullable},
          [...oneOf, ...anyOf],
          schemaObject.discriminator,
        )

        if (maybeIntersection && maybeUnion) {
          return this.intersection({...base, nullable}, [
            maybeIntersection,
            maybeUnion,
          ])
        }

        if (maybeIntersection && !maybeUnion) {
          return maybeIntersection
        }

        if (maybeUnion && !maybeIntersection) {
          return maybeUnion
        }

        throw new Error(
          `unreachable: every composite object must be composed either/both an intersection/union`,
        )
      }
      case "array": {
        let items = schemaObject.items

        if (!items) {
          logger.warn("array object missing items property", {schemaObject})
          items = {type: "any"} // output unknown/any
        }

        return {
          ...base,
          type: schemaObject.type,
          items: self.normalize(items),
          uniqueItems: schemaObject.uniqueItems || false,
          minItems: schemaObject.minItems,
          maxItems: schemaObject.maxItems,
        } satisfies IRModelArray
      }
      case "number":
      case "integer": {
        const schemaObjectEnum = (schemaObject.enum ?? []) as unknown[]
        const nullable = schemaObjectEnum.includes(null)
        const enumValues = schemaObjectEnum.filter((it): it is number =>
          Number.isFinite(it),
        )

        const constValue = this.getConstValue(
          schemaObject,
          (it): it is number => typeof it === "number",
          (it) => it,
        )

        if (constValue !== undefined) {
          return {
            ...base,
            nullable: nullable || base.nullable,
            type: "const",
            value: constValue,
          } satisfies IRModelConst
        }

        const calcMaximums = () => {
          // draft-wright-json-schema-validation-01 changed "exclusiveMaximum"/"exclusiveMinimum" from boolean modifiers
          // of "maximum"/"minimum" to independent numeric fields.
          // we need to support both.
          if (typeof schemaObject.exclusiveMaximum === "boolean") {
            if (schemaObject.exclusiveMaximum) {
              return {
                exclusiveMaximum: schemaObject.maximum,
                inclusiveMaximum: undefined,
              }
            } else {
              return {
                exclusiveMaximum: undefined,
                inclusiveMaximum: schemaObject.maximum,
              }
            }
          }

          return {exclusiveMaximum: schemaObject.exclusiveMaximum}
        }

        const calcMinimums = () => {
          // draft-wright-json-schema-validation-01 changed "exclusiveMaximum"/"exclusiveMinimum" from boolean modifiers
          // of "maximum"/"minimum" to independent numeric fields.
          // we need to support both.
          if (typeof schemaObject.exclusiveMinimum === "boolean") {
            if (schemaObject.exclusiveMinimum) {
              return {
                exclusiveMinimum: schemaObject.minimum,
                inclusiveMinimum: undefined,
              }
            } else {
              return {
                exclusiveMinimum: undefined,
                inclusiveMinimum: schemaObject.minimum,
              }
            }
          }

          return {exclusiveMinimum: schemaObject.exclusiveMinimum}
        }

        return {
          ...base,
          nullable: nullable || base.nullable,
          type: "number",
          // todo: https://github.com/mnahkies/openapi-code-generator/issues/51
          format: schemaObject.format,
          enum: enumValues.length ? enumValues : undefined,
          inclusiveMaximum: schemaObject.maximum,
          inclusiveMinimum: schemaObject.minimum,
          multipleOf: schemaObject.multipleOf,
          ...calcMaximums(),
          ...calcMinimums(),
          "x-enum-extensibility": enumValues.length
            ? this.getEnumExtensibility(schemaObject, enumValues)
            : undefined,
        } satisfies IRModelNumeric
      }
      case "string": {
        const schemaObjectEnum = (schemaObject.enum ?? []) as unknown[]
        const nullable = schemaObjectEnum.includes(null)
        const enumValues = schemaObjectEnum
          .filter((it) => it !== undefined && it !== null)
          .map((it) => String(it))

        const constValue = this.getConstValue(
          schemaObject,
          (it): it is string => typeof it === "string",
          (it) => it,
        )

        if (constValue !== undefined) {
          return {
            ...base,
            nullable: nullable || base.nullable,
            type: "const",
            value: constValue,
          } satisfies IRModelConst
        }

        if (schemaObject.format === "binary" && !schemaObject.contentEncoding) {
          return {
            ...base,
            nullable: nullable || base.nullable,
            type: "binary",
            contentMediaType: schemaObject.contentMediaType
              ? parseContentType(schemaObject.contentMediaType)
              : undefined,
            minLength: schemaObject.minLength,
            maxLength: schemaObject.maxLength,
          }
        }

        return {
          ...base,
          nullable: nullable || base.nullable,
          type: schemaObject.type,
          format: schemaObject.format,
          enum: enumValues.length ? enumValues : undefined,
          maxLength: schemaObject.maxLength,
          minLength: schemaObject.minLength,
          pattern: schemaObject.pattern,

          "x-enum-extensibility": enumValues.length
            ? this.getEnumExtensibility(schemaObject, enumValues)
            : undefined,
        } satisfies IRModelString
      }
      case "boolean": {
        const schemaObjectEnum = (schemaObject.enum ?? []) as unknown[]
        const nullable = schemaObjectEnum.includes(null)
        const enumValues = schemaObjectEnum
          .filter((it) => it !== undefined && it !== null)
          .map((it) => String(it).toLowerCase())

        const constValue = this.getConstValue(
          schemaObject,
          (it): it is boolean | string =>
            typeof it === "boolean" ||
            (typeof it === "string" &&
              (it.toLowerCase() === "true" || it.toLowerCase() === "false")),
          (it) => String(it).toLowerCase() === "true",
        )

        if (constValue !== undefined) {
          return {
            ...base,
            nullable: nullable || base.nullable,
            type: "const",
            value: constValue,
          } satisfies IRModelConst
        }

        return {
          ...base,
          enum: enumValues.length ? enumValues : undefined,
          nullable: nullable || base.nullable,
          type: schemaObject.type,
        } satisfies IRModelBoolean
      }
      // custom extension types used internally
      case "any": {
        return {
          ...base,
          type: "any",
          ...(schemaObject.contentMediaType && {
            contentMediaType: parseContentType(schemaObject.contentMediaType),
          }),
          ...(schemaObject.contentEncoding && {
            contentEncoding: schemaObject.contentEncoding,
          }),
        }
      }
      case "never": {
        return {
          ...base,
          type: "never",
        }
      }
      default: {
        throw new Error(
          `unsupported type '${schemaObject.type satisfies never}'`,
        )
      }
    }

    function normalizeProperties(
      properties: SchemaObject["properties"] = {},
    ): Record<string, MaybeIRModel> {
      return Object.entries(properties ?? {}).reduce(
        (result, [name, schemaObject]) => {
          result[name] = self.normalize(schemaObject)
          return result
        },
        {} as Record<string, MaybeIRModel>,
      )
    }

    function hasATypeNull(arr?: (Schema | Reference)[]) {
      return Boolean(
        arr?.find((it) => {
          return !isRef(it) && it.type === "null"
        }),
      )
    }
  }

  private normalizeDiscriminator(
    discriminator: Discriminator | undefined,
    schemas: MaybeIRModel[],
  ): IRModelUnion["discriminator"] | undefined {
    if (!discriminator) {
      return undefined
    }

    const referencedSchemas = schemas.filter((it) => isRef(it))

    const includesInlineSchemas = referencedSchemas.length !== schemas.length

    if (includesInlineSchemas) {
      logger.info(
        `ignoring 'discriminator' over propertyName '${discriminator.propertyName}' as the union includes inline schemas`,
      )
      return undefined
    }

    // todo: infinite loop possibility? might make more sense to go to the loader.
    const everyAlternativeIsObject = referencedSchemas.every(
      (it) => this.schemaProvider.schema(it).type === "object",
    )

    if (!everyAlternativeIsObject) {
      logger.info(
        `ignoring 'discriminator' over propertyName '${discriminator.propertyName}' as the union references non-object schemas`,
      )
      return undefined
    }

    // todo: validate that the discriminated property is actually an enum? otherwise it can't be used.
    // todo: also validate that the discriminated property is required? (avoid 'Duplicate discriminator value "undefined"')

    for (const ref of referencedSchemas) {
      const referencedSchema = this.schemaProvider.schema(ref) as SchemaObject
      const property = referencedSchema.properties?.[discriminator.propertyName]

      if (!property) {
        logger.warn(
          `ignoring 'discriminator' over propertyName '${discriminator.propertyName}' as it's missing from one or more schemas`,
        )
        return undefined
      }

      const normalizedProperty = isRef(property)
        ? this.schemaProvider.schema(property)
        : property

      const isConstOrEnum = Boolean(
        normalizedProperty &&
          (Reflect.get(normalizedProperty, "enum") ||
            Reflect.get(normalizedProperty, "const") !== undefined ||
            Reflect.get(normalizedProperty, "type") === "const"),
      )

      if (!normalizedProperty || !isConstOrEnum) {
        logger.warn(
          `ignoring 'discriminator' over propertyName '${discriminator.propertyName}' as it's not an enum or const in one or more schemas`,
        )
        return undefined
      }

      const isRequired = referencedSchema.required?.includes(
        discriminator.propertyName,
      )

      if (!isRequired) {
        // todo: when defaultMapping support is added, an undefined discriminator property value will map to the defaultMapping
        logger.warn(
          `ignoring 'discriminator' over propertyName '${discriminator.propertyName}' as it's not required in one or more schemas`,
        )
        return undefined
      }
    }

    // note: mapping is optional, where the default is ${NAME} -> '#/components/schemas/${NAME}'
    const mapping = discriminator.mapping
      ? Object.fromEntries(
          Object.entries(discriminator.mapping).map(([key, $ref]) => {
            // schema-loader doesn't normalize these $ref, as they don't look like normal $ref propreties.
            const normalized$ref = referencedSchemas.find((it) =>
              it.$ref.endsWith($ref),
            )

            if (!normalized$ref) {
              throw new Error(
                `discriminator mapping over propertyName '${discriminator.propertyName}' includes a reference that isn't part of the union.`,
              )
            }

            return [key, normalized$ref]
          }),
        )
      : Object.fromEntries(
          referencedSchemas.map((it) => [getRawNameFromRef(it), it]),
        )

    return {
      propertyName: discriminator.propertyName,
      mapping,
    }
  }

  private normalizeComposition(
    items: (Schema | Reference)[] = [],
    parent: SchemaObject,
  ): MaybeIRModel[] {
    return items
      .map((it) => {
        if (isRef(it) || (it.type !== undefined && it.type !== "object")) {
          return it
        }

        if (it.required?.length) {
          /**
           * TODO: HACK: A pattern observed in the wild is using oneOf to alter the required status of a property:
           *
           * type: object
           * properties:
           *   foo:
           *     type: string
           *   bar:
           *     type: string
           * oneOf:
           *   - required: ["foo"]
           *   - required: ["bar"]
           *
           * Eg: to indicate mutual exclusivity.
           *
           * This aims to support that approach, but doing a "look up" of the parents property definition, and
           * copying it to the oneOf's definitions if it's missing.
           *
           * TODO:
           * - doesn't follow allOf / $ref / recurse
           */
          const properties = it.required.reduce(
            (acc, name) => {
              const fromParent = parent.properties?.[name]

              if (!acc[name] && fromParent) {
                acc[name] = fromParent
              }

              return acc
            },
            {...it.properties},
          )

          if (Object.keys(properties).length) {
            return {
              type: "object",
              ...it,
              properties,
            } as SchemaObject
          }
        }

        return it
      })
      .filter((it) => isRef(it) || it.type !== "null")
      .map((it) => this.normalize(it))
  }

  private normalizeAdditionalProperties(
    base: IRModelBase,
    schema: SchemaObject,
  ): IRModelRecord | undefined {
    const additionalProperties = schema.additionalProperties

    if (additionalProperties === undefined) {
      return undefined
    }

    if (additionalProperties === false) {
      if (this.hasPropertiesOrComposition(schema)) {
        return undefined
      }

      return this.record(base, {type: "string"}, {type: "never"})
    }

    if (additionalProperties === true) {
      return this.record(base, {type: "string"}, {type: "any"})
    }

    return this.record(base, {type: "string"}, additionalProperties)
  }

  private record(
    base: IRModelBase,
    key: SchemaString | SchemaNumber,
    value: Schema | Reference,
  ): IRModelRecord {
    return {
      ...base,
      type: "record",
      key: this.normalize(key) as IRModelString,
      value: this.normalize(value) as IRModelAny,
    }
  }

  private intersection(base: IRModelBase, schemas: []): undefined
  private intersection(
    base: IRModelBase,
    schemas: [MaybeIRModel],
  ): MaybeIRModel | IRModelIntersection
  private intersection(
    base: IRModelBase,
    schemas: [MaybeIRModel, ...MaybeIRModel[]],
  ): IRModelIntersection
  private intersection(
    base: IRModelBase,
    schemas: [] | MaybeIRModel[] | [MaybeIRModel, ...MaybeIRModel[]],
  ): undefined | MaybeIRModel | IRModelIntersection
  private intersection(
    base: IRModelBase,
    schemas: [] | MaybeIRModel[] | [MaybeIRModel, ...MaybeIRModel[]],
  ): undefined | MaybeIRModel | IRModelIntersection {
    if (isNonEmptyArray(schemas)) {
      const merged: MaybeIRModel[] = []

      let previous = schemas[0]

      for (const current of schemas.slice(1)) {
        if (!isRef(previous) && !isRef(current)) {
          if (previous.type === "object" && current.type === "object") {
            previous = {
              ...previous,
              ...current,
              required: [
                ...new Set([
                  ...(previous.required ?? []),
                  ...(current.required ?? []),
                ]),
              ],
              properties: {...previous.properties, ...current.properties},
              additionalProperties:
                current.additionalProperties ?? previous.additionalProperties,
            }
            continue
          }
        }

        merged.push(previous)
        previous = current
      }

      merged.push(previous)

      if (isNonEmptyArray(merged)) {
        if (merged.length === 1) {
          if (base.nullable) {
            return {...base, type: "intersection", schemas: merged}
          }
          return merged[0]
        }

        return {
          ...base,
          type: "intersection",
          schemas: merged,
        }
      }
    }

    return undefined
  }

  private union(
    base: IRModelBase,
    schemas: MaybeIRModel[],
    discriminator: Discriminator | undefined,
  ): MaybeIRModel | IRModelUnion | undefined {
    // (A|B)|(C|D) is the same as (A|B|C|D)
    // todo: merge repeated in-line schemas
    // biome-ignore lint/style/noParameterAssign: ignore
    schemas = schemas.flatMap((it) =>
      !isRef(it) && it.type === "union" ? it.schemas : [it],
    )

    if (isNonEmptyArray(schemas)) {
      if (schemas.length === 1) {
        if (base.nullable) {
          return {...base, type: "union", schemas}
        }
        return schemas[0]
      }

      return {
        ...base,
        type: "union",
        discriminator: this.normalizeDiscriminator(discriminator, schemas),
        schemas,
      }
    }

    return undefined
  }
}
