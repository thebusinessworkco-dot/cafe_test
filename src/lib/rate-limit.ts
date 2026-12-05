export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  count: number;
  windowStartMs: number;
  blockedUntilMs: number | null;
}

const memoryBuckets = new Map<string, MemoryBucket>();

/**
 * Fixed-window rate limiter with temporary cooldown block.
 * Used as fast in-memory protection (paired with DB rate limits in Supabase mode).
 */
export function checkMemoryRateLimit(
  key: string,
  options: {
    maxRequests: number;
    windowMs: number;
    blockDurationMs: number;
    nowMs?: number;
  }
): RateLimitDecision {
  const now = options.nowMs ?? Date.now();
  const existing = memoryBuckets.get(key);

  if (existing?.blockedUntilMs && existing.blockedUntilMs > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((existing.blockedUntilMs - now) / 1000),
    };
  }

  if (!existing || now - existing.windowStartMs >= options.windowMs) {
    memoryBuckets.set(key, {
      count: 1,
      windowStartMs: now,
      blockedUntilMs: null,
    });
    return {
      allowed: true,
      remaining: Math.max(0, options.maxRequests - 1),
      retryAfterSeconds: 0,
    };
  }

  existing.count += 1;
  if (existing.count > options.maxRequests) {
    existing.blockedUntilMs = now + options.blockDurationMs;
    memoryBuckets.set(key, existing);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(options.blockDurationMs / 1000),
    };
  }

  memoryBuckets.set(key, existing);
  return {
    allowed: true,
    remaining: Math.max(0, options.maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

export function resetMemoryRateLimits(): void {
  memoryBuckets.clear();
}
