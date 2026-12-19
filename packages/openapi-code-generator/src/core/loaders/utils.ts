import type {IFsAdaptor} from "../file-system/fs-adaptor.ts"

export function isRemote(location: string): boolean {
  return location.startsWith("http://") || location.startsWith("https://")
}

/**
 * Searches `directory` and each of its ancestors (including the root) for
 * `filename`, returning the path of the first match.
 */
export async function findFileUp(
  filename: string,
  directory: string,
  fsAdaptor: IFsAdaptor,
): Promise<string | undefined> {
  const filePath = fsAdaptor.pathJoin(directory, filename)

  // a path that can't be checked (eg: ENOTDIR, EACCES) is treated as not found,
  // so the search continues to the parent directory
  if (await fsAdaptor.exists(filePath).catch(() => false)) {
    return filePath
  }

  const parent = fsAdaptor.dirname(directory)

  return parent === directory
    ? undefined
    : findFileUp(filename, parent, fsAdaptor)
}

export async function loadFileUp(
  filename: string,
  directory: string,
  fsAdaptor: IFsAdaptor,
): Promise<string | undefined> {
  const filePath = await findFileUp(filename, directory, fsAdaptor)
  return filePath ? fsAdaptor.readFile(filePath) : undefined
}
