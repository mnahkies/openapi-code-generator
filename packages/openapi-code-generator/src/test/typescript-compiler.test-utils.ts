import util from "node:util"
import {
  type CompilerOptions,
  formatDiagnosticsWithColorAndContext,
  ModuleKind,
  ScriptTarget,
} from "typescript/sync"
import {
  toCompilerFilePath,
  withVirtualFiles,
} from "./typescript-api.test-utils.ts"

export class TestOutputTypeChecker {
  private readonly options = {
    noEmit: true,
    strict: true,
    target: ScriptTarget.ESNext,
    module: ModuleKind.CommonJS,
    skipLibCheck: true,
    types: [],
  } satisfies CompilerOptions

  typecheck(compilationUnits: {filename: string; content: string}[]) {
    const files = new Map(
      compilationUnits.map((unit) => [
        toCompilerFilePath(unit.filename),
        unit.content,
      ]),
    )

    const formatted = withVirtualFiles(files, (api) => {
      const program = api.createProgram([...files.keys()], this.options)

      try {
        const diagnostics = [
          ...program.getProgramDiagnostics(),
          ...program.getSyntacticDiagnostics(),
          ...program.getGlobalDiagnostics(),
          ...program.getSemanticDiagnostics(),
        ]

        return diagnostics.length > 0
          ? formatDiagnosticsWithColorAndContext(diagnostics, api)
          : undefined
      } finally {
        program.dispose()
      }
    })

    if (formatted) {
      throw new Error(
        `TypeScript compilation failed:\n\n${util.stripVTControlCharacters(formatted)}`,
      )
    }
  }
}
