import type {IFsAdaptor} from "../file-system/fs-adaptor.ts"

export function isRemote(location: string): boolean {
  return location.startsWith("http://") || location.startsWith("https://")
}

export async function loadFileUp(
  filename: string,
  directory: string,
  fsAdaptor: IFsAdaptor,
): Promise<string | undefined> {
  while (directory !== fsAdaptor.dirname(directory)) {
    const filePath = fsAdaptor.pathJoin(directory, filename)

    if (await fsAdaptor.exists(filePath)) {
      return fsAdaptor.readFile(filePath)
    }

    // biome-ignore lint/style/noParameterAssign: walk
    directory = fsAdaptor.dirname(directory)
  }

  return undefined
}
