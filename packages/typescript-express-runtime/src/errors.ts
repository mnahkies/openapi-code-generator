import {
  AbstractRuntimeError,
  RequestInputType,
} from "@nahkies/typescript-common-runtime/errors"

export {RequestInputType}

export class ExpressRuntimeError extends AbstractRuntimeError {
  private constructor(
    message: string,
    cause: unknown,
    phase: "request_validation" | "request_handler" | "response_validation",
  ) {
    super(message, cause, phase)
  }

  /**
   * @param details a readable description of the validation failure, appended
   *                to the message
   */
  static RequestError(
    cause: unknown,
    inputType: RequestInputType,
    details?: string,
  ): ExpressRuntimeError {
    return new ExpressRuntimeError(
      withDetails(`Request validation failed parsing ${inputType}`, details),
      cause,
      "request_validation",
    )
  }

  static HandlerError(cause: unknown) {
    return new ExpressRuntimeError(
      "Request handler threw unhandled exception",
      cause,
      "request_handler",
    )
  }

  /**
   * @param details a readable description of the validation failure, appended
   *                to the message
   */
  static ResponseError(cause: unknown, details?: string) {
    return new ExpressRuntimeError(
      withDetails("Response body failed validation", details),
      cause,
      "response_validation",
    )
  }

  static isExpressError(err: unknown): err is ExpressRuntimeError {
    return err instanceof ExpressRuntimeError
  }
}

function withDetails(message: string, details: string | undefined): string {
  return details ? `${message}\n${details}` : message
}
