import { dbAdmin } from '@/lib/db'
import { z } from 'zod'
import type { NextRequest } from 'next/server'

const schema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  order_id: z.string().uuid().optional(),
  subject: z.string().min(1).max(200),
  body: z.string().min(10).max(5000),
})

export async function POST(req: NextRequest) {
  const json = await req.json()
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { name, email, order_id, subject, body } = parsed.data
  const { error } = await dbAdmin.from('contact_messages').insert({
    customer_name: name,
    customer_email: email,
    order_id: order_id ?? null,
    subject,
    body,
  })

  if (error) return Response.json({ error: 'Failed to save message' }, { status: 500 })

  return Response.json({ ok: true })
}
