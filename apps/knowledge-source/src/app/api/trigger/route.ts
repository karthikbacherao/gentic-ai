/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { NextRequest } from 'next/server'
import { createAppRoute } from '@trigger.dev/nextjs'

// Wrap createAppRoute to satisfy Next.js route handler typing
// Use any cast to avoid type signature mismatches across versions
// Runtime will configure via environment
export const POST = (createAppRoute as any)()
