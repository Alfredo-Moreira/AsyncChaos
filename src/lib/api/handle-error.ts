import { NextResponse } from 'next/server'
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from '@/lib/errors'
import { ZodError } from 'zod'

export function handleError(error: unknown): NextResponse {
  if (error instanceof Response)
    return new NextResponse(error.body, { status: error.status })

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.flatten() },
      { status: 400 },
    )
  }

  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: 403 })
  }

  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  console.error('Unhandled API error:', error)
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
}
