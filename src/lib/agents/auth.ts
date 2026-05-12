import type { NextRequest } from 'next/server'

export function isAuthorized(req: NextRequest): boolean {
  // Vercel cron jobs send: Authorization: Bearer <CRON_SECRET>
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const auth = req.headers.get('authorization')
    if (auth === `Bearer ${cronSecret}`) return true
  }
  // Manual invocation via x-agent-secret header
  if (req.headers.get('x-agent-secret') === process.env.AGENT_SECRET) return true
  return false
}
