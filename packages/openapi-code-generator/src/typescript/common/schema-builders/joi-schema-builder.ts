import type {ISchemaProvider} from "../../../core/input.ts"
import type {Reference} from "../../../core/openapi-types.ts"
import type {
  IRModel,
  IRModelArray,
  IRModelBoolean,
  IRModelIntersection,
  IRModelNumeric,
  IRModelRecord,
  IRModelString,
  MaybeIRModel,
} from "../../../core/openapi-types-normalized.ts"
import {isRef} from "../../../core/openapi-utils.ts"
import {hasSingleElement, isDefined} from "../../../core/utils.ts"
import type {ImportBuilder} from "../import-builder.ts"
import type {TypeBuilder} from "../type-builder/type-builder.ts"
import {quotedStringLiteral} from "../type-utils.ts"
import type {ExportDefinition} from "../typescript-common.ts"
import {
  AbstractSchemaBuilder,
  type SchemaBuilderConfig,
} from "./abstract-schema-builder.ts"
import {joiIntersectRawSrc} from "./joi-runtime-snippets/joi-intersect-source.ts"

const joi = "joi"

const staticSchemas = {}
type StaticSchemas = typeof staticSchemas

export class JoiBuilder extends AbstractSchemaBuilder<
  JoiBuilder,
  StaticSchemas
> {
  readonly type = "joi"

  private includeIntersectHelper = false

  static async fromSchemaProvider(
    filename: string,
    schemaProvider: ISchemaProvider,
    schemaBuilderConfig: SchemaBuilderConfig,
    schemaBuilderImports: ImportBuilder,
    typeBuilder: TypeBuilder,
  ): Promise<JoiBuilder> {
    return new JoiBuilder(
      filename,
      schemaProvider,
      schemaBuilderConfig,
      schemaBuilderImports,
      typeBuilder,
      staticSchemas,
    )
  }

  override withImports(imports: ImportBuilder): JoiBuilder {
    return new JoiBuilder(
      this.filename,
      this.schemaProvider,
      this.config,
      this.schemaBuilderImports,
      this.typeBuilder,
      staticSchemas,
      {},
      new Set(),
      imports,
      this,
    )
  }

  protected importHelpers(imports: ImportBuilder) {
    imports.addModule(joi, "joi")
  }

  public override preamble(): string {
    const snippets: string[] = []
    if (this.includeIntersectHelper) {
      snippets.push(joiIntersectRawSrc)
    }

    return snippets.length ? snippets.join("\n") : ""
  }

  public parse(schema: string, value: string): string {
    return `await ${schema}.validateAsync(${value})`
  }

  public schemaTypeForType(type: string): string {
    return type ? `${joi}.Schema<${type}>` : ""
  }

  protected schemaFromRef(reference: Reference): ExportDefinition {
    const name = this.getSchemaNameFromRef(reference)
    const schemaObject = this.schemaProvider.schema(reference)

    const value = this.fromModel(schemaObject, true)

    return {
      name,
      type: "",
      value: `${value}.id("${name}")`,
      kind: "const",
    }
  }

  protected reference(
    schema: string,
    required: boolean,
    lazy: boolean,
  ): string {
    // Named schemas are required by default. Set presence at the use site,
    // keeping any modifiers outside the link's schema ID.
    const value = lazy ? `${joi}.link('#${schema}')` : schema
    return required ? this.required(value, false) : `${value}.optional()`
  }

  protected intersection(model: IRModelIntersection): string {
    const schemas = model.schemas.map((it) => this.fromModel(it, true))

    const isMergable = model.schemas
      .map((it) => this.schemaProvider.schema(it))
      .every((it) => it.type === "object" && !it.additionalProperties)

    return isMergable ? this.merge(schemas) : this.intersect(schemas)
  }

  protected merge(schemas: string[]): string {
    const definedSchemas = schemas.filter(isDefined)

    if (hasSingleElement(definedSchemas)) {
      return definedSchemas[0]
    }

    return definedSchemas.reduce((acc, it) => {
      return `${acc}\n.concat(${it})`
    })
  }

  protected intersect(schemas: string[]): string {
    const definedSchemas = schemas.filter(isDefined)

    if (hasSingleElement(definedSchemas)) {
      return definedSchemas[0]
    }

    this.includeIntersectHelper = true

    return definedSchemas.reduce((acc, it) => {
      return `joiIntersect(${acc}, ${it})`
    })
  }

  protected union(schemas: string[]): string {
    const definedSchemas = schemas.filter(isDefined)

    if (hasSingleElement(definedSchemas)) {
      return definedSchemas[0]
    }

    return [
      joi,
      `alternatives().try(${definedSchemas.map((it) => it).join(",")})`,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected discriminatedUnion(
    _propertyName: string,
    mapping: Record<string, string>,
  ): string {
    return this.union(Object.values(mapping))
  }

  protected preprocess(
    schema: string,
    transformation: string | ((it: unknown) => unknown),
  ) {
    // TODO: yep this is horrid, but trying to create an extension like:
    //       joi.extend({type: 'maybeArray', prepare: (it) => ({value: Array.isArray(it) || it === undefined ? it : [it]})})
    //       doesn't appear to be chainable, so not sure where else to go, eg:
    //       > custom.maybeArray().validate([1,2])
    //       { value: [ 1, 2 ] }
    //       > custom.maybeArray().validate(1)
    //       { value: [ 1 ] }
    //       > custom.maybeArray().array().items(custom.string()).validate([1,2])
    //       Uncaught TypeError: custom.maybeArray(...).array is not a function
    return [
      joi,
      "any()",
      `custom((it, helpers) => {
      const transformation = ${transformation.toString()}
      const result = ${schema}.validate(transformation(it))
      return result.error ? helpers.error("any.invalid", {message: result.error.message}) : result.value
    })`,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected null(): string {
    return [joi, "valid(null)"].join(".")
  }

  protected nullable(schema: string): string {
    return [schema, "allow(null)"].join(".")
  }

  protected optional(schema: string): string {
    return schema
  }

  protected required(schema: string, hasDefaultValue: boolean): string {
    // HACK: joi.number().required().default(42).validate(undefined) always
    //       throws `Error [ValidationError]: "value" is required` so never
    //       mark values with defaults as required.
    if (hasDefaultValue) {
      return schema
    }

    // HACK: avoid `joi.string().allow(null).required().required()`
    if (schema.split(".").pop() === "required()") {
      return schema
    }

    return [schema, "required()"].join(".")
  }

  protected object(keys: Record<string, string>): string {
    const entries = Object.entries(keys)

    return [
      joi,
      "object()",
      `keys({${entries
        .map(([key, value]) => `"${key}": ${value}`)
        .join(",")} })`,
      "options({ stripUnknown: true })",
    ]
      .filter(isDefined)
      .join(".")
  }

  protected record(model: IRModelRecord): string {
    if (!isRef(model.value) && model.value.type === "never") {
      return this.object({})
    }

    const required = isRef(model.value) || model.value.type !== "any"

    const value = this.fromModel(model.value, required)

    return [joi, "object()", `pattern(${this.any()}, ${value})`]
      .filter(isDefined)
      .join(".")
  }

  protected array(model: IRModelArray, items: string[]): string {
    return [
      joi,
      "array()",
      `items(${items.join(",")})`,
      model.uniqueItems ? "unique()" : undefined,
      Number.isFinite(model.minItems) &&
      model.minItems !== undefined &&
      model.minItems >= 0
        ? `min(${model.minItems})`
        : undefined,
      Number.isFinite(model.maxItems) &&
      model.maxItems !== undefined &&
      model.maxItems >= 0
        ? `max(${model.maxItems})`
        : undefined,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected arrayItems(model: MaybeIRModel): string {
    return this.fromModel(model, false)
  }

  protected literal(value: string | number | boolean): string {
    return [
      joi,
      "any()",
      `valid(${typeof value === "string" ? quotedStringLiteral(value) : value})`,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected numberLiteral(value: number): string {
    return [joi, "number()", `valid(${value})`].filter(isDefined).join(".")
  }

  protected booleanLiteral(value: boolean): string {
    const truthy = 'truthy(1, "1")'
    const falsy = 'falsy(0, "0")'

    return [joi, "boolean()", value ? truthy : falsy, `valid(${value})`]
      .filter(isDefined)
      .join(".")
  }

  protected number(model: IRModelNumeric) {
    const result = [joi, "number()"].filter(isDefined).join(".")

    if (model.enum) {
      if (
        hasSingleElement(model.enum) &&
        model["x-enum-extensibility"] !== "open"
      ) {
        return this.numberLiteral(model.enum[0])
      }

      if (model["x-enum-extensibility"] === "open") {
        return result
      }

      if (model["x-enum-extensibility"] === "closed") {
        return [result, `valid(${model.enum.join(", ")})`]
          .filter(isDefined)
          .join(".")
      }
    }

    return [
      result,
      Number.isFinite(model.multipleOf)
        ? `multiple(${model.multipleOf})`
        : undefined,
      Number.isFinite(model.exclusiveMinimum)
        ? `greater(${model.exclusiveMinimum})`
        : Number.isFinite(model.inclusiveMinimum)
          ? `min(${model.inclusiveMinimum})`
          : undefined,
      Number.isFinite(model.exclusiveMaximum)
        ? `less(${model.exclusiveMaximum})`
        : Number.isFinite(model.inclusiveMaximum)
          ? `max(${model.inclusiveMaximum})`
          : undefined,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected string(model: IRModelString) {
    const result = [joi, "string()"].filter(isDefined).join(".")

    if (model.enum) {
      if (
        hasSingleElement(model.enum) &&
        model["x-enum-extensibility"] !== "open"
      ) {
        return this.literal(model.enum[0])
      }

      if (model["x-enum-extensibility"] === "open") {
        return result
      }

      if (model["x-enum-extensibility"] === "closed") {
        return [
          result,
          `valid(${model.enum.map(quotedStringLiteral).join(", ")})`,
        ]
          .filter(isDefined)
          .join(".")
      }
    }

    return [
      result,
      Number.isFinite(model.minLength) ? `min(${model.minLength})` : undefined,
      Number.isFinite(model.maxLength) ? `max(${model.maxLength})` : undefined,
      model.pattern
        ? `pattern(new RegExp("${model.pattern
            .replaceAll("\\", "\\\\")
            .replaceAll('"', '\\"')}"))`
        : undefined,
      model.format === "date-time" ? "isoDate()" : undefined,
      model.format === "email" ? "email()" : undefined,
    ]
      .filter(isDefined)
      .join(".")
  }

  protected boolean(model: IRModelBoolean) {
    const truthy = 'truthy(1, "1")'
    const falsy = 'falsy(0, "0")'

    if (model.enum) {
      return [
        joi,
        "boolean()",
        model.enum.includes("true") ? truthy : undefined,
        model.enum.includes("false") ? falsy : undefined,
        `valid(${model.enum.join(", ")})`,
      ]
        .filter(isDefined)
        .join(".")
    }

    return [joi, "boolean()", truthy, falsy].filter(isDefined).join(".")
  }

  protected override binary(): string {
    return "joi.object().instance(Blob)"
  }

  public any(): string {
    return [joi, "any()"].filter(isDefined).join(".")
  }

  public never(): string {
    // todo: not sure if there's a better option here.
    return this.any()
  }

  protected override unknown(): string {
    return this.any()
  }

  protected override default(schema: string, model: IRModel): string {
    // It's easy to accidentally use a boolean or number instead of a string
    // for stuff like this, eg: https://github.com/github/rest-api-description/issues/3878
    // lets coerce defaults to be strings when the model type is expecting that.
    const needsWrapping =
      model.type === "string" &&
      typeof model.default !== "string" &&
      !(model.nullable && model.default === null)

    const defaultValue = JSON.stringify(model.default)

    return [
      schema,
      `default(${needsWrapping ? `"${defaultValue}"` : defaultValue})`,
    ]
      .filter(isDefined)
      .join(".")
  }

  public void(): string {
    return [joi, "any()", "forbidden()"].filter(isDefined).join(".")
  }
}
