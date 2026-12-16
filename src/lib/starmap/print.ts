import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import type Stripe from 'stripe'
import { renderStarMapSvg, type StarMapOptions } from './render'
import type { StarMapFormat } from './schema'

// Printed and framed star maps are made and posted by Prodigi (https://www.prodigi.com),
// using its print API (v4.0, supported through at least mid 2027).
//
// Settings (all server-side):
//   PRODIGI_API_KEY        API key from the Prodigi dashboard. Without it, only the digital download is offered.
//   PRODIGI_API_URL        Defaults to https://api.prodigi.com/v4.0.
//                          Use https://api.sandbox.prodigi.com/v4.0 with a sandbox key to test without printing.
//   PRODIGI_POSTER_SKU     Prodigi SKU for the unframed A3 poster.
//   PRODIGI_FRAMED_SKU     Prodigi SKU for the 30 x 40 cm (12 x 16 in) framed print.
//   PRODIGI_FRAME_COLOR    Frame colour attribute for the framed SKU (default "black").
//   PRODIGI_SHIPPING       Prodigi shipping method: Budget, Standard, Express or Overnight (default "Standard").

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000'

export type PrintFormat = Exclude<StarMapFormat, 'digital'>

type PrintProduct = { sku: string; page: 'a3' | '3x4'; attributes?: Record<string, string> }

function product(format: PrintFormat): PrintProduct | null {
  if (format === 'poster') {
    const sku = process.env.PRODIGI_POSTER_SKU?.trim()
    return sku ? { sku, page: 'a3' } : null
  }
  const sku = process.env.PRODIGI_FRAMED_SKU?.trim()
  return sku ? { sku, page: '3x4', attributes: { color: process.env.PRODIGI_FRAME_COLOR?.trim() || 'black' } } : null
}

/** Which print formats can be sold right now, based on the settings above. */
export function availablePrintFormats(): PrintFormat[] {
  if (!process.env.PRODIGI_API_KEY) return []
  return (['poster', 'framed'] as const).filter(f => product(f) !== null)
}

export function isPrintFormat(f: StarMapFormat): f is PrintFormat {
  return f === 'poster' || f === 'framed'
}

/** The page shape the print file is made at for each format. */
export function printPage(format: PrintFormat): 'a3' | '3x4' {
  return format === 'framed' ? '3x4' : 'a3'
}

const FONT_DIR = path.join(process.cwd(), 'src/lib/starmap/fonts')

/** Renders the print file as a PNG about 300 dpi across the sheet's width. */
export function renderPrintPng(o: StarMapOptions, format: PrintFormat): Buffer {
  const page = printPage(format)
  const svg = renderStarMapSvg(o, { page })
  // A3 is 297 mm wide (3508 px at 300 dpi); the 3:4 sheet is 315 mm (3720 px).
  const widthPx = page === '3x4' ? 3720 : 3508
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: widthPx },
    font: {
      fontFiles: [path.join(FONT_DIR, 'LibreBaskerville.ttf'), path.join(FONT_DIR, 'LibreBaskerville-Italic.ttf')],
      loadSystemFonts: false,
      defaultFontFamily: 'Libre Baskerville',
      serifFamily: 'Libre Baskerville',
    },
  })
  return resvg.render().asPng()
}

type ShippingAddress = {
  name?: string | null
  address?: Stripe.Address | null
}

/** Stripe moved shipping details in newer API versions, so read both places. */
function shippingFrom(session: Stripe.Checkout.Session): ShippingAddress | null {
  const s = session as unknown as {
    collected_information?: { shipping_details?: ShippingAddress | null } | null
    shipping_details?: ShippingAddress | null
  }
  return s.collected_information?.shipping_details ?? s.shipping_details ?? null
}

export class PrintOrderError extends Error {}

/**
 * Sends a paid printed or framed order to Prodigi. Safe to call again for the same
 * session: the Stripe session id is the idempotency key, so retries don't print twice.
 * Returns Prodigi's order id.
 */
export async function createPrintOrder(session: Stripe.Checkout.Session, format: PrintFormat): Promise<string> {
  const apiKey = process.env.PRODIGI_API_KEY
  const item = product(format)
  if (!apiKey || !item) throw new PrintOrderError(`Prodigi is not set up for ${format} orders`)

  const ship = shippingFrom(session)
  const a = ship?.address
  if (!a?.line1 || !a.city || !a.postal_code || !a.country) {
    throw new PrintOrderError(`Session ${session.id} has no complete shipping address`)
  }

  const fileUrl = `${BASE_URL}/api/star-map/print-file?session_id=${encodeURIComponent(session.id)}`
  const body = {
    merchantReference: session.id,
    idempotencyKey: session.id,
    shippingMethod: process.env.PRODIGI_SHIPPING?.trim() || 'Standard',
    recipient: {
      name: ship?.name || session.customer_details?.name || 'Customer',
      email: session.customer_details?.email ?? undefined,
      phoneNumber: session.customer_details?.phone ?? undefined,
      address: {
        line1: a.line1,
        line2: a.line2 ?? undefined,
        postalOrZipCode: a.postal_code,
        countryCode: a.country,
        townOrCity: a.city,
        stateOrCounty: a.state ?? undefined,
      },
    },
    items: [
      {
        merchantReference: `${session.id}-1`,
        sku: item.sku,
        copies: 1,
        sizing: 'fillPrintArea',
        ...(item.attributes ? { attributes: item.attributes } : {}),
        assets: [{ printArea: 'default', url: fileUrl }],
      },
    ],
    metadata: { stripeSessionId: session.id, format },
  }

  const apiUrl = (process.env.PRODIGI_API_URL?.trim() || 'https://api.prodigi.com/v4.0').replace(/\/+$/, '')
  const res = await fetch(`${apiUrl}/Orders`, {
    method: 'POST',
    headers: { 'X-API-Key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let data: { outcome?: string; order?: { id?: string } } = {}
  try {
    data = JSON.parse(text)
  } catch {
    // fall through with the raw text in the error below
  }
  if (!res.ok || !data.order?.id) {
    throw new PrintOrderError(`Prodigi order failed (${res.status} ${data.outcome ?? ''}): ${text.slice(0, 500)}`)
  }
  return data.order.id
}
