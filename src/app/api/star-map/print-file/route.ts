import { stripe } from '@/lib/stripe'
import { formatFromMetadata, fromMetadata } from '@/lib/starmap/schema'
import { isPrintFormat, renderPrintPng } from '@/lib/starmap/print'
import type { NextRequest } from 'next/server'

// The print-ready PNG that Prodigi downloads for a paid printed or framed order.
// Only paid print orders get a file, and only at the size that order needs.

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id') ?? ''
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return new Response('Not found', { status: 404 })
  }

  let session
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId)
  } catch {
    return new Response('Not found', { status: 404 })
  }

  const metadata = session.metadata as Record<string, string> | null
  const format = formatFromMetadata(metadata)
  const options = fromMetadata(metadata)
  if (session.payment_status !== 'paid' || !options || !isPrintFormat(format)) {
    return new Response('Not found', { status: 404 })
  }

  const png = renderPrintPng(options, format)
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(png.length),
      'Cache-Control': 'private, max-age=86400',
      'X-Robots-Tag': 'noindex',
    },
  })
}
