import { runCustomerServiceAgent } from '@/lib/agents/customer-service'
import { isAuthorized } from '@/lib/agents/auth'
import type { NextRequest } from 'next/server'

async function handle(req: NextRequest) {
  if (!isAuthorized(req)) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  const result = await runCustomerServiceAgent()
  return Response.json(result)
}

export { handle as GET, handle as POST }
