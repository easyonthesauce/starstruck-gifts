import { db } from '@/lib/db'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const ids = req.nextUrl.searchParams.get('ids')?.split(',').filter(Boolean) ?? []
  if (ids.length === 0) return Response.json([])

  const { data } = await db
    .from('products')
    .select('*')
    .in('id', ids)
    .eq('is_active', true)

  return Response.json(data ?? [])
}
