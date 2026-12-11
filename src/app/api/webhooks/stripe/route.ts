import { stripe } from '@/lib/stripe'
import { dbAdmin } from '@/lib/db'
import type { NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { Resend } from 'resend'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

// Emails the buyer a link back to their star map download, when email is set up.
async function sendStarMapEmail(session: Stripe.Checkout.Session) {
  const key = process.env.RESEND_API_KEY
  const from = process.env.STAR_MAP_FROM_EMAIL
  const to = session.customer_details?.email
  if (!key || !from || !to) return
  const link = `${BASE_URL}/star-map/download?session_id=${session.id}`
  try {
    await new Resend(key).emails.send({
      from,
      to,
      subject: 'Your star map is ready',
      text: `Thanks for your order. Your star map is ready to download here:\n\n${link}\n\nThis link keeps working, so you can come back to it any time.\n\nStarstruck Gifts`,
    })
  } catch (err) {
    console.error('star map email failed', err)
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return new Response('Webhook signature invalid', { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session

    if (session.metadata?.product === 'star_map' && session.payment_status === 'paid') {
      await sendStarMapEmail(session)
    }

    const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 })
    const items = lineItems.data.map(item => ({
      product_id: item.price?.product as string,
      product_name: item.description ?? '',
      quantity: item.quantity ?? 1,
      price_at_time: item.price?.unit_amount ?? 0,
    }))

    await dbAdmin.from('orders').upsert({
      stripe_session_id: session.id,
      customer_email: session.customer_details?.email ?? '',
      customer_name: session.customer_details?.name ?? '',
      status: 'paid',
      items,
      total: session.amount_total ?? 0,
      shipping_address: (session as unknown as { shipping_details?: { address?: unknown } }).shipping_details?.address ?? null,
    }, { onConflict: 'stripe_session_id' })
  }

  return new Response('ok')
}
