import type { Response } from 'express'

export interface ApiEnvelope<T = unknown> {
  success: boolean
  data: T | null
  error: {
    code: string
    message: string
    details?: unknown
  } | null
  meta?: Record<string, unknown>
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: Record<string, unknown>,
): Response {
  const payload: ApiEnvelope<T> = {
    success: true,
    data,
    error: null,
    ...(meta ? { meta } : {}),
  }
  return res.status(statusCode).json(payload)
}

export function sendError(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown,
): Response {
  const payload: ApiEnvelope<null> = {
    success: false,
    data: null,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  }
  return res.status(statusCode).json(payload)
}
