import path from "node:path"
import {WebFsAdaptor} from "./web-fs-adaptor.ts"

export function testFsAdaptor(
  files: Record<string, string>,
  sep: typeof path.sep = "/",
) {
  const paths = sep === "/" ? path.posix : path.win32
  return new WebFsAdaptor(
    new Map(Object.entries(files)),
    paths.join,
    paths.dirname,
    paths.resolve,
  )
}
