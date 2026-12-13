import sky from './sky-data.json'
import { altAz, localSiderealTime, project, zonedTimeToUtc } from './astro'

export const THEMES = {
  midnight: { label: 'Midnight blue', page: '#0b1026', disc: '#0e1636', ring: '#c9b27c', star: '#ffffff', line: 'rgba(201,178,124,0.55)', text: '#f3ede0', muted: 'rgba(243,237,224,0.7)' },
  black: { label: 'Black and gold', page: '#050505', disc: '#0a0a0a', ring: '#d4b46a', star: '#fbf6ea', line: 'rgba(212,180,106,0.5)', text: '#e8d7a8', muted: 'rgba(232,215,168,0.7)' },
  ivory: { label: 'Ivory', page: '#f3eee3', disc: '#121a33', ring: '#121a33', star: '#ffffff', line: 'rgba(255,255,255,0.4)', text: '#121a33', muted: 'rgba(18,26,51,0.7)' },
} as const

export type ThemeKey = keyof typeof THEMES

export type StarMapOptions = {
  title: string
  subtitle?: string
  placeLabel: string
  lat: number
  lon: number
  date: string // YYYY-MM-DD, local to the place
  time: string // HH:MM, local to the place
  timeZone: string
  theme: ThemeKey
  lines: boolean
}

/**
 * preview: adds a watermark.
 * page: 'a3' (297 x 420, the default) or '3x4' (a 3:4 sheet for 30 x 40 cm frames,
 * made by widening the page so the layout stays the same).
 */
export type RenderExtras = { preview?: boolean; page?: 'a3' | '3x4' }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function formatDateLabel(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const h12 = hh % 12 === 0 ? 12 : hh % 12
  const ampm = hh < 12 ? 'AM' : 'PM'
  return `${d} ${MONTHS[m - 1]} ${y} · ${h12}:${String(mm).padStart(2, '0')} ${ampm}`
}

export function formatCoords(lat: number, lon: number): string {
  const ns = lat < 0 ? 'S' : 'N'
  const ew = lon < 0 ? 'W' : 'E'
  return `${Math.abs(lat).toFixed(4)}° ${ns}  ${Math.abs(lon).toFixed(4)}° ${ew}`
}

/** Renders the poster as an SVG string (viewBox in millimetres), A3 by default. */
export function renderStarMapSvg(o: StarMapOptions, extras: RenderExtras = {}): string {
  const t = THEMES[o.theme] ?? THEMES.midnight
  const W = 297
  const H = 420
  const cx = W / 2
  const cy = 158
  const R = 116

  const utc = zonedTimeToUtc(o.date, o.time, o.timeZone)
  const lst = localSiderealTime(utc, o.lon)

  const toXY = (ra: number, dec: number) => {
    const { alt, az } = altAz(ra, dec, o.lat, lst)
    const p = project(alt, az)
    return { alt, x: cx + p.x * R, y: cy + p.y * R }
  }

  const parts: string[] = []

  if (o.lines) {
    const segs: string[] = []
    for (const line of sky.lines as number[][][]) {
      const pts = line.map(([ra, dec]) => toXY(ra, dec))
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1]
        const b = pts[i]
        if (a.alt < -10 || b.alt < -10) continue
        segs.push(`M${a.x.toFixed(2)} ${a.y.toFixed(2)}L${b.x.toFixed(2)} ${b.y.toFixed(2)}`)
      }
    }
    parts.push(`<path d="${segs.join('')}" stroke="${t.line}" stroke-width="0.35" fill="none" stroke-linecap="round"/>`)
  }

  const dots: string[] = []
  for (const [ra, dec, mag] of sky.stars as number[][]) {
    const p = toXY(ra, dec)
    if (p.alt < 0) continue
    const r = Math.min(2.2, 0.16 + (5.6 - mag) * 0.25)
    dots.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${r.toFixed(2)}"/>`)
  }
  parts.push(`<g fill="${t.star}">${dots.join('')}</g>`)

  const labelR = R + 7
  const cardinals = [
    { l: 'N', x: cx, y: cy - labelR + 1.5 },
    { l: 'S', x: cx, y: cy + labelR + 1.5 },
    { l: 'E', x: cx - labelR, y: cy + 1.5 },
    { l: 'W', x: cx + labelR, y: cy + 1.5 },
  ]
    .map(c => `<text x="${c.x}" y="${c.y}" font-size="4.2" text-anchor="middle" fill="${t.muted}">${c.l}</text>`)
    .join('')

  // Libre Baskerville is bundled for server-side print files; browsers fall back to Georgia.
  const font = `'Libre Baskerville', Georgia, 'Times New Roman', serif`
  const title = esc(o.title.trim() || 'Under these stars')
  const subtitle = o.subtitle?.trim() ? esc(o.subtitle.trim()) : ''
  const place = esc(o.placeLabel.toUpperCase())
  const when = esc(formatDateLabel(o.date, o.time).toUpperCase())
  const coords = esc(formatCoords(o.lat, o.lon))

  const watermark = extras.preview
    ? `<g fill="${t.text}" fill-opacity="0.16" font-size="11" letter-spacing="3" font-family="Arial, sans-serif" text-anchor="middle">${[60, 150, 240, 330]
        .map(y => `<text x="${cx}" y="${y}" transform="rotate(-30 ${cx} ${y})">PREVIEW · STARSTRUCK.GIFTS</text>`)
        .join('')}</g>`
    : ''

  // A wider page keeps every element where it is and adds equal margins left and right.
  const pageW = extras.page === '3x4' ? (H * 3) / 4 : W
  const padX = (pageW - W) / 2

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-padX} 0 ${pageW} ${H}" width="${pageW}mm" height="${H}mm" font-family="${font}">
<defs><clipPath id="sky"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
<rect x="${-padX}" width="${pageW}" height="${H}" fill="${t.page}"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="${t.disc}"/>
<g clip-path="url(#sky)">${parts.join('')}</g>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${t.ring}" stroke-width="0.8"/>
<circle cx="${cx}" cy="${cy}" r="${R + 2.2}" fill="none" stroke="${t.ring}" stroke-width="0.25"/>
${cardinals}
<text x="${cx}" y="318" font-size="15" text-anchor="middle" fill="${t.text}" letter-spacing="0.6">${title}</text>
${subtitle ? `<text x="${cx}" y="331" font-size="6.2" text-anchor="middle" fill="${t.muted}" font-style="italic">${subtitle}</text>` : ''}
<line x1="${cx - 22}" y1="342" x2="${cx + 22}" y2="342" stroke="${t.ring}" stroke-width="0.3"/>
<text x="${cx}" y="355" font-size="4.6" text-anchor="middle" fill="${t.text}" letter-spacing="1.4">${place}</text>
<text x="${cx}" y="363" font-size="4.6" text-anchor="middle" fill="${t.text}" letter-spacing="1.4">${when}</text>
<text x="${cx}" y="371" font-size="3.8" text-anchor="middle" fill="${t.muted}" letter-spacing="1">${coords}</text>
${watermark}
</svg>`
}
