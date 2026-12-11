import { stripe } from '@/lib/stripe'
import { starMapPriceCents, starMapSchema, toMetadata } from '@/lib/starmap/schema'
import type { NextRequest } from 'next/server'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

export async function POST(req: NextRequest) {
  let json: unknown
  try {
    json = await req.json()
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = starMapSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: 'Please check the details and try again.' }, { status: 400 })
  }

  const options = parsed.data
  const metadata = toMetadata(options)

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'aud',
            unit_amount: starMapPriceCents(),
            product_data: {
              name: 'Personalised star map (digital download)',
              description: `${options.placeLabel}, ${options.date} ${options.time}`.slice(0, 250),
              metadata: { product: 'star_map' },
            },
          },
          quantity: 1,
        },
      ],
      allow_promotion_codes: true,
      metadata,
      payment_intent_data: { metadata },
      success_url: `${BASE_URL}/star-map/download?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${BASE_URL}/star-map`,
    })
    return Response.json({ url: session.url })
  } catch (err) {
    console.error('star map checkout failed', err)
    return Response.json({ error: 'Checkout is unavailable right now. Please try again shortly.' }, { status: 502 })
  }
}
