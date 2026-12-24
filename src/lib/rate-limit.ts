// shortcut: in-memory per-instance limiter, upgrade to Upstash Redis or Vercel Firewall when scaling across serverless instances
type RateLimitEntry = {
  count: number
  resetAt: number
}

export type RateLimitResult = {
  allowed: boolean
  retryAfterSeconds: number
}

const DEFAULT_MAX_ENTRIES = 1000

export function createRateLimiter(options: {
  limit: number
  windowMs: number
  maxEntries?: number
}) {
  const store = new Map<string, RateLimitEntry>()
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES

  function cleanup(now: number) {
    for (const [key, entry] of store) {
      if (entry.resetAt <= now) {
        store.delete(key)
      }
    }
  }

  return function check(key: string, now = Date.now()): RateLimitResult {
    if (store.size >= maxEntries) {
      cleanup(now)
    }

    const existing = store.get(key)
    if (!existing || existing.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + options.windowMs })
      return { allowed: true, retryAfterSeconds: 0 }
    }

    if (existing.count >= options.limit) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      )
      return { allowed: false, retryAfterSeconds }
    }

    existing.count += 1
    return { allowed: true, retryAfterSeconds: 0 }
  }
}
