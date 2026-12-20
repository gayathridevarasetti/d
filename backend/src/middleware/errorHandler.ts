import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/appError.js'
import { sendError } from '../utils/apiResponse.js'
import { env } from '../config/env.js'

export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`)
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.code, err.message, err.details)
    return
  }

  if (err instanceof ZodError) {
    sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Invalid request payload.',
      err.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    )
    return
  }

  const mysqlErr = err as { code?: string; message?: string }
  if (mysqlErr?.code === 'ER_DUP_ENTRY') {
    sendError(res, 409, 'DUPLICATE_ENTRY', 'A record with this unique key already exists.')
    return
  }

  if (mysqlErr?.code === 'ECONNREFUSED' || mysqlErr?.code === 'ER_ACCESS_DENIED_ERROR') {
    sendError(
      res,
      503,
      'DATABASE_UNAVAILABLE',
      'Database connection is not configured or unavailable. Verify DB_* values in backend/.env.',
    )
    return
  }

  console.error('[st.QUEST Backend Error]', err)
  sendError(
    res,
    500,
    'INTERNAL_SERVER_ERROR',
    env.isProduction ? 'Unexpected server error.' : (err instanceof Error ? err.message : 'Unexpected server error.'),
  )
}
