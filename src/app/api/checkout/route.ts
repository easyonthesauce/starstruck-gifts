import { stripe } from '@/lib/stripe'
import { db } from '@/lib/db'
import { z } from 'zod'
import type { NextRequest } from 'next/server'

const schema = z.object({
  items: z.array(z.object({
    product_id: z.string().uuid(),
    quantity: z.number().int().min(1),
  })).min(1),
})

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

export async function POST(req: NextRequest) {
  const json = await req.json()
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 })
  }

  const { items } = parsed.data
  const ids = items.map(i => i.product_id)

  const { data: products, error } = await db
    .from('products')
    .select('id, name, price, stock_quantity, images, is_active')
    .in('id', ids)

  if (error || !products) {
    return Response.json({ error: 'Could not load products' }, { status: 500 })
  }

  const lineItems = items.map(item => {
    const product = products.find(p => p.id === item.product_id)
    if (!product || !product.is_active) {
      throw new Error(`Product ${item.product_id} not available`)
    }
    if (product.stock_quantity < item.quantity) {
      throw new Error(`Insufficient stock for ${product.name}`)
    }
    return {
      price_data: {
        currency: 'gbp',
        unit_amount: product.price,
        product_data: {
          name: product.name,
          images: product.images.slice(0, 1),
          metadata: { product_id: product.id },
        },
      },
      quantity: item.quantity,
    }
  })

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: lineItems,
    shipping_address_collection: { allowed_countries: ['GB', 'US', 'CA', 'AU', 'DE', 'FR'] },
    success_url: `${BASE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${BASE_URL}/cart`,
  })

  return Response.json({ url: session.url })
}
