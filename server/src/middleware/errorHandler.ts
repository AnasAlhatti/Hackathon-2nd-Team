import type { ApiError, ErrorCode } from '@volunteer-hours/shared'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'

// Throw this from routes and services; the error codes are listed in docs/api.md.
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message)
  }
}

function body(code: ErrorCode, message: string, details?: unknown): ApiError {
  return { error: { code, message, details } }
}

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json(body('NOT_FOUND', 'Route not found'))
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error)
    return
  }
  if (error instanceof HttpError) {
    res.status(error.status).json(body(error.code, error.message, error.details))
    return
  }
  if (error instanceof ZodError) {
    res
      .status(400)
      .json(body('VALIDATION_ERROR', 'Invalid input', error.issues))
    return
  }
  // express.json() sets a 4xx status on malformed request bodies.
  const status: number = error.status ?? 500
  if (status >= 500) {
    console.error(error)
    res.status(500).json(body('INTERNAL_ERROR', 'Internal server error'))
    return
  }
  res.status(status).json(body('BAD_REQUEST', 'Bad request'))
}
