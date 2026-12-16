import {existsSync} from "node:fs"
import fs from "node:fs/promises"
import {createRequire} from "node:module"
import pathModule from "node:path"
import type {IFsAdaptor} from "./fs-adaptor.ts"

export class NodeFsAdaptor implements IFsAdaptor {
  async readFile(path: string) {
    return await fs.readFile(path, "utf-8")
  }

  async writeFile(path: string, content: string) {
    await fs.writeFile(path, content, "utf-8")
  }

  async exists(path: string) {
    try {
      await fs.stat(path)
      return true
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        Reflect.get(err, "code") === "ENOENT"
      ) {
        return false
      }
      throw err
    }
  }

  existsSync(path: string) {
    return existsSync(path)
  }

  async isDir(path: string) {
    try {
      const stat = await fs.stat(path)
      return stat.isDirectory()
    } catch (err) {
      if (
        typeof err === "object" &&
        err !== null &&
        Reflect.get(err, "code") === "ENOENT"
      ) {
        return false
      }
      throw err
    }
  }

  async readDir(path: string) {
    const files = await fs.readdir(path, {recursive: true, withFileTypes: true})
    return files
      .filter((file) => file.isFile())
      .map((file) => pathModule.join(file.parentPath, file.name))
  }

  async mkDir(path: string, recursive = true) {
    await fs.mkdir(path, {recursive})
  }

  resolve(request: string, fromDir: string): string {
    const require = createRequire(import.meta.url)
    return require.resolve(request, {paths: [fromDir]})
  }

  pathJoin(...paths: string[]): string {
    return pathModule.join(...paths)
  }

  dirname(path: string): string {
    return pathModule.dirname(path)
  }
}
