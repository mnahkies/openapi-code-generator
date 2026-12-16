import path from "node:path"
import {buildDependencyGraph} from "../../../core/dependency-graph.ts"
import {pathFromRef} from "../../../core/loaders/openapi-loader.ts"
import {getNameFromRef} from "../../../core/openapi-utils.ts"
import type {OpenapiTypescriptGeneratorConfig} from "../../../templates.types.ts"
import {CompilationUnit} from "../../common/compilation-units.ts"
import {ImportBuilder} from "../../common/import-builder.ts"
import {schemaBuilderFactory} from "../../common/schema-builders/schema-builder.ts"
import {TypeBuilder} from "../../common/type-builder/type-builder.ts"

export async function generateTypescriptPlainSchema(
  config: OpenapiTypescriptGeneratorConfig,
): Promise<void> {
  const {input, emitter, allowAny} = config
  const importBuilderConfig = {includeFileExtensions: config.isEsmProject}

  const units: CompilationUnit[] = []
  const {refs, isJsonSchema} = input.plainSchemaRefs()
  const outputFilename = (ref: string) =>
    isJsonSchema ? `./${path.parse(pathFromRef(ref)).name}.ts` : "./schemas.ts"

  const groups = Map.groupBy(refs, outputFilename)
  const emittedRefs = new Set(refs)
  const names = new Map<string, string>()
  for (const $ref of refs) {
    const name = getNameFromRef({$ref}, "")
    if (names.has(name)) {
      throw new Error(
        `Conflicting schema name '${name}' in '${names.get(name)}' and '${$ref}'`,
      )
    }
    names.set(name, $ref)
  }

  const graph = buildDependencyGraph(input, (ref) => getNameFromRef(ref, "s_"))
  for (const [filename, references] of groups) {
    // Synthetic references supplied by the normalizer belong in the current module.
    const refToFilename = (ref: string) =>
      emittedRefs.has(ref) ? outputFilename(ref) : filename
    const imports = new ImportBuilder({
      ...importBuilderConfig,
      unit: {filename},
    })

    const typeBuilder = (
      await TypeBuilder.fromSchemaProvider(
        filename,
        input,
        config.compilerOptions,
        {allowAny, refToFilename},
      )
    ).withImports(imports)

    const schemaBuilder = (
      await schemaBuilderFactory(
        filename,
        input,
        config.schemaBuilder,
        {allowAny, refToFilename, graph},
        imports,
        typeBuilder,
      )
    ).withImports(imports)

    for (const $ref of references) {
      typeBuilder.schemaObjectToType({$ref})
      schemaBuilder.fromModel({$ref}, true)
    }

    const unit = CompilationUnit.merge(
      filename,
      typeBuilder.toCompilationUnit(),
      schemaBuilder.toCompilationUnit(),
    )

    units.push(unit)
  }

  await emitter.emitGenerationResult(units)
}
