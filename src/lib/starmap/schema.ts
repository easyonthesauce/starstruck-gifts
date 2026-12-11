import { z } from 'zod'
import { isValidTimeZone } from './astro'
import type { StarMapOptions } from './render'

export const starMapSchema = z.object({
  title: z.string().trim().max(48),
  subtitle: z.string().trim().max(80).optional().default(''),
  placeLabel: z.string().trim().min(1).max(80),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  timeZone: z.string().max(64).refine(isValidTimeZone, 'Unknown time zone'),
  theme: z.enum(['midnight', 'black', 'ivory']),
  lines: z.boolean(),
})

/** Flattens options into Stripe metadata (string values, each well under 500 characters). */
export function toMetadata(o: StarMapOptions): Record<string, string> {
  return {
    product: 'star_map',
    title: o.title,
    subtitle: o.subtitle ?? '',
    placeLabel: o.placeLabel,
    lat: String(o.lat),
    lon: String(o.lon),
    date: o.date,
    time: o.time,
    timeZone: o.timeZone,
    theme: o.theme,
    lines: o.lines ? '1' : '0',
  }
}

export function fromMetadata(m: Record<string, string> | null | undefined): StarMapOptions | null {
  if (!m || m.product !== 'star_map') return null
  const parsed = starMapSchema.safeParse({
    title: m.title ?? '',
    subtitle: m.subtitle ?? '',
    placeLabel: m.placeLabel ?? '',
    lat: Number(m.lat),
    lon: Number(m.lon),
    date: m.date,
    time: m.time,
    timeZone: m.timeZone,
    theme: m.theme,
    lines: m.lines === '1',
  })
  return parsed.success ? parsed.data : null
}

/** Price in cents (AUD). Set STAR_MAP_PRICE_CENTS to change it. */
export function starMapPriceCents(): number {
  const n = Number(process.env.STAR_MAP_PRICE_CENTS)
  return Number.isInteger(n) && n >= 100 ? n : 1900
}
