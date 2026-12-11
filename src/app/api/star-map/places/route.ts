import type { NextRequest } from 'next/server'

// Place search for the star map builder, via Open-Meteo's free geocoding API (no key needed).
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80)
  if (q.length < 2) return Response.json({ places: [] })

  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.searchParams.set('name', q)
  url.searchParams.set('count', '8')
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')

  try {
    const res = await fetch(url, { next: { revalidate: 86400 } })
    if (!res.ok) throw new Error(`geocoding ${res.status}`)
    const data = (await res.json()) as {
      results?: Array<{ name: string; latitude: number; longitude: number; timezone?: string; admin1?: string; country?: string }>
    }
    const places = (data.results ?? [])
      .filter(r => r.timezone)
      .map(r => ({
        label: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
        lat: Math.round(r.latitude * 10000) / 10000,
        lon: Math.round(r.longitude * 10000) / 10000,
        timeZone: r.timezone as string,
      }))
    return Response.json({ places })
  } catch (err) {
    console.error('place search failed', err)
    return Response.json({ places: [], error: 'Place search is unavailable right now.' }, { status: 502 })
  }
}
