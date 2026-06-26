/**
 * withDbRetry — wraps a Prisma operation with automatic retry on Neon wake-up errors.
 *
 * Neon serverless Postgres auto-suspends idle computes and kills all active connections
 * (SQLSTATE 57P01 / "terminating connection due to administrator command"). When the
 * compute wakes up it takes ~2–5 s, during which queries fail with a connection error.
 *
 * This helper retries up to `maxAttempts` times with exponential back-off whenever
 * the error looks like a transient Neon shutdown/restart.
 */

const RETRYABLE_CODES = new Set([
  '57P01', // admin_shutdown  — Neon suspend/resume
  '08006', // connection_failure
  '08001', // unable_to_connect
  '08004', // rejected_connection
])

function isRetryable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as Record<string, unknown>

  // Prisma wraps the PG error; check common paths
  const code: unknown =
    e['code'] ??
    (e['cause'] as Record<string, unknown> | undefined)?.['code']

  if (typeof code === 'string' && RETRYABLE_CODES.has(code)) return true

  // Fall back to message heuristic
  const msg = String(e['message'] ?? '')
  return (
    msg.includes('terminating connection due to administrator command') ||
    msg.includes('Connection refused') ||
    msg.includes('Can\'t reach database server') ||
    msg.includes('connection pool timed out')
  )
}

export async function withDbRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 4,
  baseDelayMs = 1000,
): Promise<T> {
  let lastErr: unknown
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      if (!isRetryable(err) || attempt === maxAttempts) throw err
      const delay = baseDelayMs * 2 ** (attempt - 1) // 1s, 2s, 4s
      console.warn(
        `[db] Transient connection error (attempt ${attempt}/${maxAttempts}), retrying in ${delay}ms…`,
      )
      await new Promise(r => setTimeout(r, delay))
    }
  }
  throw lastErr
}
