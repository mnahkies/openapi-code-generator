import type {IRModel} from "./openapi-types-normalized.ts"

export class VirtualDefinition {
  readonly schemas = new Map<string, IRModel>()

  constructor(readonly key: string) {}

  addSchema(name: string, definition: IRModel): string {
    this.schemas.set(name, definition)
    return `${this.key}#/components/schemas/${name}`
  }
}
