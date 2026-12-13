import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { checkoutSchema, starMapPriceCents, toMetadata } from '@/lib/starmap/schema'
import { availablePrintFormats, isPrintFormat } from '@/lib/starmap/print'
import type { NextRequest } from 'next/server'

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

const PRODUCT_NAMES = {
  digital: 'Personalised star map (digital download)',
  poster: 'Personalised star map, A3 printed poster (includes digital download)',
  framed: 'Personalised star map, 30x40cm framed print (includes digital download)',
} as const

export async function POST(req: NextRequest) {
  let json: unknown
  try {
    json = await req.json()
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 })
  }

  const parsed = checkoutSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: 'Please check the details and try again.' }, { status: 400 })
  }

  const { format, ...options } = parsed.data
  if (isPrintFormat(format) && !availablePrintFormats().includes(format)) {
    return Response.json({ error: 'Printed star maps aren’t available right now. The digital download is.' }, { status: 400 })
  }

  const metadata = toMetadata(options, format)
  const shipping: Partial<Stripe.Checkout.SessionCreateParams> = isPrintFormat(format)
    ? {
        shipping_address_collection: { allowed_countries: ['AU'] },
        phone_number_collection: { enabled: true },
      }
    : {}

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'aud',
            unit_amount: starMapPriceCents(format),
            product_data: {
              name: PRODUCT_NAMES[format],
              description: `${options.placeLabel}, ${options.date} ${options.time}`.slice(0, 250),
              metadata: { product: 'star_map', format },
            },
          },
          quantity: 1,
        },
      ],
      allow_promotion_codes: true,
      ...shipping,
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
