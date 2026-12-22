import type {OpenapiDocument, Schema} from "./openapi-types.ts"

export class VirtualDefinition {
  readonly definition: OpenapiDocument

  constructor(readonly key: string) {
    this.definition = {
      openapi: "3.0.3",
      servers: [],
      info: {
        title: `Code Generation Utilities (${key})`,
        description: "Definitions internal to code generation",
        version: "0.0.1",
        contact: {email: ""},
      },
      tags: [],
      paths: {},
      components: {
        parameters: {},
        schemas: {},
      },
    }
  }

  addSchema(name: string, definition: Schema): void {
    if (this.definition.components?.schemas) {
      this.definition.components.schemas[name] = definition
    }
  }
}
