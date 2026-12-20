import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { verifySessionToken } from '../utils/jwt.js'

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[env.cookieName]
  if (!token || typeof token !== 'string') {
    next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'))
    return
  }

  try {
    req.user = verifySessionToken(token)
    next()
  } catch {
    next(new AppError(401, 'Session token is invalid or expired.', 'INVALID_SESSION'))
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.[env.cookieName]
  if (token && typeof token === 'string') {
    try {
      req.user = verifySessionToken(token)
    } catch {
      req.user = undefined
    }
  }
  next()
}

export function requireRole(role: 'student' | 'admin') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Authentication required.', 'UNAUTHORIZED'))
      return
    }
    if (req.user.role !== role) {
      next(new AppError(403, 'Insufficient permissions.', 'FORBIDDEN'))
      return
    }
    next()
  }
}
