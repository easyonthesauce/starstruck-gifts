import { runOpsAgent } from '@/lib/agents/ops'
import { isAuthorized } from '@/lib/agents/auth'
import type { NextRequest } from 'next/server'

async function handle(req: NextRequest) {
  if (!isAuthorized(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const result = await runOpsAgent()
  return Response.json(result)
}

export { handle as GET, handle as POST }
