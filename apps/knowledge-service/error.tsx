'use client'
import React from 'react'

export const dynamic = 'force-dynamic'

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  return <div style={{ padding: 24 }}>An error occurred: {error.message}</div>
}

