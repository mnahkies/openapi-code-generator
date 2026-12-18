import path from "node:path"
import {serverFS} from "typescript/fs"
import {API} from "typescript/sync"

/**
 * In-memory files that take precedence over the real filesystem, keyed by
 * absolute, forward-slash path. Anything else (lib files, node_modules, etc.)
 * is read from disk by the compiler.
 */
let virtualFiles: ReadonlyMap<string, string> = new Map()

let api: API | undefined

/**
 * TypeScript 7 exposes its compiler through a native process, so a single
 * instance is shared per test worker, and closed when the worker exits.
 */
export function getTypescriptApi(): API {
  if (!api) {
    const instance = new API({
      cwd: process.cwd(),
      fs: {
        readFile: (fileName) => virtualFiles.get(fileName) ?? serverFS.useOS,
        fileExists: (fileName) => virtualFiles.has(fileName) || serverFS.useOS,
        directoryExists: serverFS.useOS,
        getAccessibleEntries: serverFS.useOS,
        realpath: serverFS.useOS,
        stat: serverFS.useOS,
        writeFile: serverFS.noop,
        removeFile: serverFS.noop,
      },
    })

    process.once("exit", () => instance.close())

    api = instance
  }

  return api
}

/**
 * Resolves a filename to the absolute, forward-slash path the compiler uses
 * on every OS.
 */
export function toCompilerFilePath(fileName: string): string {
  return path.posix.normalize(path.resolve(fileName).replaceAll("\\", "/"))
}

/**
 * Runs `fn` with `files` visible to the compiler. The API is synchronous, so
 * the files can't leak into another caller.
 */
export function withVirtualFiles<T>(
  files: ReadonlyMap<string, string>,
  fn: (api: API) => T,
): T {
  const instance = getTypescriptApi()

  virtualFiles = files
  instance.clearSourceFileCache()

  try {
    return fn(instance)
  } finally {
    virtualFiles = new Map()
  }
}
