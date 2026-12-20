import type {IncomingMessage} from "node:http"
import {finished} from "node:stream/promises"
import {type Part as FormidablePart, formidable, multipart} from "formidable"
import {
  decodeMultipartFields,
  type Fields,
  MultipartError,
  type Part,
  resolvePart,
} from "./multipart-fields.ts"

export type {MultipartField} from "./multipart-encoding.ts"
export {MultipartError}

const defaults = {
  maxRequestBytes: 10 * 1024 ** 2,
  maxFileBytes: 8 * 1024 ** 2,
  maxTotalFieldBytes: 256 * 1024,
  maxFiles: 4,
  maxFields: 32,
}
type Limits = typeof defaults
export type MultipartOptions<Operation extends string> = {
  defaults?: Partial<Limits>
  operations?: Partial<Record<Operation, Partial<Limits>>>
}

export function multipartLimits<Operation extends string>(
  options: MultipartOptions<Operation> | undefined,
  operation: Operation,
): Limits {
  const limits = {
    ...defaults,
    ...options?.defaults,
    ...options?.operations?.[operation],
  }
  for (const [key, value] of Object.entries(limits)) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`Invalid multipart limit ${key}`)
    }
  }
  return limits
}

export async function parseMultipart(
  req: IncomingMessage,
  limits: Limits,
  fields: Fields,
  required: boolean,
) {
  const length = Number(req.headers["content-length"] ?? 0)
  if (!length && !req.headers["transfer-encoding"]) {
    if (!required) {
      return undefined
    }
    throw new MultipartError(400, "Missing multipart body")
  }
  const type = req.headers["content-type"]?.split(";")[0]?.trim().toLowerCase()
  const encoding = req.headers["content-encoding"]
  if (type !== "multipart/form-data" || (encoding && encoding !== "identity")) {
    throw new MultipartError(415, "Expected uncompressed multipart/form-data")
  }
  if (length > limits.maxRequestBytes) {
    throw new MultipartError(413, "Multipart request too large")
  }
  if (req.readableEnded) {
    throw new MultipartError(400, "Multipart stream already consumed")
  }

  try {
    const parts = await readParts(req, limits, fields)
    return decodeMultipartFields(parts, fields)
  } catch (error) {
    req.resume()
    if (error instanceof MultipartError) {
      throw error
    }
    throw new MultipartError(400, "Invalid multipart body", error)
  }
}

async function readParts(req: IncomingMessage, limits: Limits, fields: Fields) {
  const form = formidable({enabledPlugins: [multipart]})
  const parts: Part[] = []
  let files = 0
  let metadata = 0
  let fieldBytes = 0
  let failure: MultipartError | undefined
  function fail(error: MultipartError) {
    if (!failure) {
      failure = error
      form.emit("error", error)
    }
  }

  // Formidable normally treats any Content-Type as a file. Take ownership of
  // every part, including its limits, before that classification or disk I/O.
  function receive(part: FormidablePart) {
    if (failure) {
      return
    }
    const {name: wireName, originalFilename: filename, mimetype} = part
    if (wireName === null) {
      return fail(new MultipartError(400, "Missing multipart field name"))
    }
    const {name, path, field} = resolvePart(fields, wireName)
    const fileLike = filename !== null || !!mimetype
    const binary =
      field?.kind === "binary" ||
      ((!field || field.kind === "unknown") && fileLike)
    if (binary && !fileLike) {
      return fail(
        new MultipartError(400, `Expected file for multipart field ${name}`),
      )
    }
    if (binary) {
      files++
    } else {
      metadata++
    }
    if (files > limits.maxFiles || metadata > limits.maxFields) {
      return fail(new MultipartError(413, "Too many multipart parts"))
    }
    const chunks: Part["chunks"] = []
    const type =
      mimetype || (binary ? "application/octet-stream" : "text/plain")
    parts.push({name, path, type, filename, binary, chunks})
    let size = 0
    part.on("data", (chunk: Buffer) => {
      if (failure) {
        return
      }
      if (binary) {
        size += chunk.length
        if (size > limits.maxFileBytes) {
          return fail(new MultipartError(413, "Multipart file too large"))
        }
      } else {
        fieldBytes += chunk.length
        if (fieldBytes > limits.maxTotalFieldBytes) {
          return fail(new MultipartError(413, "Multipart fields too large"))
        }
      }
      chunks.push(new Uint8Array(chunk))
    })
  }
  // Formidable awaits onPart inside an async event listener. Report errors
  // through the form so they reject parse() instead of escaping that listener.
  form.onPart = (part) => {
    try {
      receive(part)
    } catch (error) {
      fail(
        error instanceof MultipartError
          ? error
          : new MultipartError(400, "Invalid multipart part", error),
      )
    }
  }
  // Formidable can finish at the closing boundary before the request ends.
  // Count trailing bytes too and wait for both before invoking the handler.
  form.on("progress", (bytes) => {
    if (bytes > limits.maxRequestBytes) {
      fail(new MultipartError(413, "Multipart request too large"))
    }
    if (failure) {
      throw failure
    }
  })
  await Promise.all([form.parse(req), finished(req, {cleanup: true})])
  if (failure) {
    throw failure
  }
  return parts
}
