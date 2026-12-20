import jwt, { type SignOptions } from 'jsonwebtoken'
import type { Response } from 'express'
import { env } from '../config/env.js'
import type { AuthTokenPayload } from '../models/types.js'

export function signSessionToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, env.jwtSecret, options)
}

export function verifySessionToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, env.jwtSecret) as unknown as AuthTokenPayload
  if (!decoded || typeof decoded.sub !== 'number') {
    throw new Error('Invalid token payload.')
  }
  return decoded
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  })
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(env.cookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
  })
}
