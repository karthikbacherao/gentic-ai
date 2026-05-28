/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/ingestion/robots-policy
 *
 * Minimal robots.txt allow check for Phase 1 public crawl (I3).
 */

const DEFAULT_USER_AGENTS = [`GenticBot`, `*`]

/**
 * Returns true when the URL path is allowed by robots.txt (best-effort).
 */
export async function isUrlAllowedByRobots(pageUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(pageUrl)
    const robotsUrl = `${parsed.protocol}//${parsed.host}/robots.txt`
    const res = await fetch(robotsUrl, {
      headers: { 'User-Agent': `GenticBot/1.0` },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      return true
    }
    const text = await res.text()
    return parseRobotsAllow(text, parsed.pathname)
  } catch {
    return true
  }
}

function parseRobotsAllow(robotsTxt: string, pathname: string): boolean {
  const blocks: Array<{ agents: string[]; disallow: string[] }> = []
  let current: { agents: string[]; disallow: string[] } | null = null

  for (const line of robotsTxt.split(/\r?\n/)) {
    const trimmed = line.split(`#`)[0]?.trim() ?? ``
    if (!trimmed) {
      continue
    }
    const [key, ...rest] = trimmed.split(`:`)
    const value = rest.join(`:`).trim()
    const lower = key?.toLowerCase()

    if (lower === `user-agent`) {
      if (!current) {
        current = { agents: [], disallow: [] }
        blocks.push(current)
      }
      current.agents.push(value.toLowerCase())
      continue
    }

    if (lower === `disallow` && current) {
      current.disallow.push(value)
    }
  }

  const relevant = blocks.filter((b) =>
    b.agents.some((a) => DEFAULT_USER_AGENTS.includes(a) || a === `genticbot`),
  )
  if (relevant.length === 0) {
    return true
  }

  for (const block of relevant) {
    for (const rule of block.disallow) {
      if (!rule) {
        continue
      }
      if (pathname.startsWith(rule)) {
        return false
      }
    }
  }
  return true
}
