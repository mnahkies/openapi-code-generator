import type {
  Output,
  OutputFormat,
  ValidationOptions,
} from "@hyperjump/json-schema"
import {validate as validateJsonSchema202012} from "@hyperjump/json-schema/draft-2020-12"
import {validate as validate3_0} from "@hyperjump/json-schema/openapi-3-0"
import {validate as validate3_1} from "@hyperjump/json-schema/openapi-3-1"
import {validate as validate3_2} from "@hyperjump/json-schema/openapi-3-2"
import {jsonSchemaErrors} from "@hyperjump/json-schema-errors"
import {logger} from "./logger.ts"
import type {ValidateFunction} from "./schemas/IValidateFunction.ts"

export interface IOpenapiValidator {
  validate(
    filename: string,
    schema: unknown,
    strict?: boolean,
    type?: "openapi" | "json-schema",
  ): Promise<void>
}

export class OpenapiValidator implements IOpenapiValidator {
  private constructor(
    private readonly validate3_2: ValidateFunction,
    private readonly validate3_1: ValidateFunction,
    private readonly validate3_0: ValidateFunction,
    private readonly validateJsonSchema: ValidateFunction,
    private readonly onValidationFailed: (filename: string) => Promise<void>,
  ) {}

  private validationFunction(version: string): ValidateFunction {
    if (version === "json-schema") {
      logger.info("Validating against JSON Schema")
      return this.validateJsonSchema
    }
    if (version.startsWith("3.0")) {
      logger.info("Validating against 3.0")
      return this.validate3_0
    }
    if (version.startsWith("3.1")) {
      logger.info("Validating against 3.1")
      return this.validate3_1
    }

    if (version.startsWith("3.2.")) {
      logger.info("Validating against 3.2")
      return this.validate3_2
    }

    throw new Error(`unsupported openapi version '${version}'`)
  }

  async validate(
    filename: string,
    schema: unknown,
    strict = false,
    type: "openapi" | "json-schema" = "openapi",
  ): Promise<void> {
    const version =
      type === "openapi"
        ? schema && typeof schema === "object" && Reflect.get(schema, "openapi")
        : type === "json-schema"
          ? "json-schema"
          : "unknown"
    const validate = this.validationFunction(version)

    const {isValid, errors} = await validate(schema)

    if (!isValid) {
      logger.warn(`Found errors validating '${filename}'.`)
      logger.warn(
        "Note errors may cascade, and should be investigated top to bottom. Errors:\n",
      )

      const messages =
        errors.map((err) => {
          return [
            `-> ${err.message} at path '${err.instanceLocation}'`.replace(
              /[\u202A-\u202E\u2066-\u2069]/g,
              "'",
            ),
            {
              schemaLocations: err.schemaLocations,
              alternatives: err.alternatives,
            },
          ] as const
        }) ?? []

      if (strict) {
        throw new Error(
          `Validation failed: ${messages
            .map((it) => `${it[0]} (${JSON.stringify(it[1])})`)
            .join("\n")}`,
        )
      }
      for (const [message, metadata] of messages) {
        logger.warn(message, metadata)
      }

      logger.warn("")
      await this.onValidationFailed(filename)
    }
  }

  static async create(
    onValidationFailed: (filename: string) => Promise<void> = async () => {},
  ): Promise<OpenapiValidator> {
    return new OpenapiValidator(
      wrapHyperjump(validate3_2, "https://spec.openapis.org/oas/3.2/schema"),
      wrapHyperjump(validate3_1, "https://spec.openapis.org/oas/3.1/schema"),
      wrapHyperjump(validate3_0, "https://spec.openapis.org/oas/3.0/schema"),
      wrapHyperjump(
        validateJsonSchema202012,
        "https://json-schema.org/draft/2020-12/schema",
      ),
      onValidationFailed,
    )
  }
}

function wrapHyperjump(
  validate: (
    url: string,
    // biome-ignore lint/suspicious/noExplicitAny: unknown input
    value: any,
    options?: OutputFormat | ValidationOptions,
  ) => Promise<Output>,
  uri: string,
): ValidateFunction {
  // biome-ignore lint/suspicious/noExplicitAny: unknown input
  return async (it: any) => {
    try {
      const res = await validate(uri, it, "BASIC")

      if (res.valid) {
        return {isValid: true, errors: []}
      }

      const errors = await jsonSchemaErrors(res, uri, it)
      return {isValid: false, errors}
    } catch (err: unknown) {
      return {
        isValid: false,
        errors: [
          {
            message: err instanceof Error ? err.message : String(err),
            alternatives: [],
            schemaLocations: [],
            instanceLocation: "",
          },
        ],
      }
    }
  }
}
