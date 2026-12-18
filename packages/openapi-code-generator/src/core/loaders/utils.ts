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
  while (true) {
    const filePath = fsAdaptor.pathJoin(directory, filename)

    if (await fsAdaptor.exists(filePath)) {
      return filePath
    }

    const parent = fsAdaptor.dirname(directory)

    if (parent === directory) {
      return undefined
    }

    // biome-ignore lint/style/noParameterAssign: walk
    directory = parent
  }
}

export async function loadFileUp(
  filename: string,
  directory: string,
  fsAdaptor: IFsAdaptor,
): Promise<string | undefined> {
  const filePath = await findFileUp(filename, directory, fsAdaptor)
  return filePath ? fsAdaptor.readFile(filePath) : undefined
}
