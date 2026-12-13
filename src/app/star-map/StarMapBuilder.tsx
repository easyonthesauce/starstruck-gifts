'use client'

import { useMemo, useState } from 'react'
import { renderStarMapSvg, THEMES, type ThemeKey } from '@/lib/starmap/render'

type Place = { label: string; lat: number; lon: number; timeZone: string }
type Format = 'digital' | 'poster' | 'framed'
type Prices = Record<Format, string>

const FORMAT_INFO: Record<Format, { label: string; detail: string; button: string; note: string }> = {
  digital: {
    label: 'Digital download',
    detail: 'Print-ready A3 and A4 files',
    button: 'Buy and download',
    note: 'You\u2019ll get a high-resolution PNG and a vector SVG right after payment. Print at home, at a print shop, or online.',
  },
  poster: {
    label: 'A3 printed poster',
    detail: 'Matte art paper, posted to you',
    button: 'Buy the printed poster',
    note: 'Printed in Australia and posted free, usually within a week. The digital files are included, ready right after payment.',
  },
  framed: {
    label: '30 x 40 cm framed print',
    detail: 'Framed and ready to hang, posted to you',
    button: 'Buy the framed print',
    note: 'Printed and framed in Australia and posted free, usually within a week. The digital files are included, ready right after payment.',
  },
}

const DEFAULT_PLACE: Place = {
  label: 'Melbourne, Victoria, Australia',
  lat: -37.814,
  lon: 144.9633,
  timeZone: 'Australia/Melbourne',
}

const inputClass =
  'w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-white placeholder-white/30 focus:outline-none focus:border-indigo-400'

export default function StarMapBuilder({ prices, printFormats = [] }: { prices: Prices; printFormats?: Format[] }) {
  const [title, setTitle] = useState('The night we met')
  const [subtitle, setSubtitle] = useState('')
  const [date, setDate] = useState('2020-02-14')
  const [time, setTime] = useState('20:00')
  const [place, setPlace] = useState<Place>(DEFAULT_PLACE)
  const [theme, setTheme] = useState<ThemeKey>('midnight')
  const [lines, setLines] = useState(true)
  const formats: Format[] = ['digital', ...printFormats.filter(f => f !== 'digital')]
  const [format, setFormat] = useState<Format>(formats.includes('framed') ? 'framed' : 'digital')
  const info = FORMAT_INFO[format]

  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')

  const [buying, setBuying] = useState(false)
  const [buyError, setBuyError] = useState('')

  const options = { title, subtitle, placeLabel: place.label, lat: place.lat, lon: place.lon, date, time, timeZone: place.timeZone, theme, lines }

  const svg = useMemo(() => {
    try {
      return renderStarMapSvg(options, { preview: true, page: format === 'framed' ? '3x4' : 'a3' })
    } catch {
      return ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, subtitle, place, date, time, theme, lines, format])

  async function searchPlaces(e: React.FormEvent) {
    e.preventDefault()
    if (query.trim().length < 2) return
    setSearching(true)
    setSearchError('')
    try {
      const res = await fetch(`/api/star-map/places?q=${encodeURIComponent(query.trim())}`)
      const data = await res.json()
      setResults(data.places ?? [])
      if (!data.places?.length) setSearchError(data.error ?? 'No places found. Try a nearby town or city.')
    } catch {
      setSearchError('Place search is unavailable right now.')
    } finally {
      setSearching(false)
    }
  }

  async function buy() {
    setBuying(true)
    setBuyError('')
    try {
      const res = await fetch('/api/star-map/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...options, format }),
      })
      const data = await res.json()
      if (data.url) {
        window.location.href = data.url
        return
      }
      setBuyError(data.error ?? 'Something went wrong. Please try again.')
    } catch {
      setBuyError('Something went wrong. Please try again.')
    }
    setBuying(false)
  }

  return (
    <div className="grid lg:grid-cols-[1fr_420px] gap-10 items-start">
      <div className="order-2 lg:order-1 rounded-xl overflow-hidden border border-white/10 bg-white/5 p-4 md:p-8">
        <div
          className={`mx-auto max-w-[520px] shadow-2xl [&>svg]:w-full [&>svg]:h-auto ${
            format === 'framed' ? 'border-[14px] border-neutral-900 ring-1 ring-white/10 p-[18px] bg-white' : ''
          }`}
          aria-label="Star map preview"
          role="img"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>

      <div className="order-1 lg:order-2 space-y-6">
        <section className="space-y-3">
          <h2 className="font-semibold">1. Where</h2>
          <p className="text-sm text-white/60">
            Showing: <span className="text-white">{place.label}</span>
          </p>
          <form onSubmit={searchPlaces} className="flex gap-2">
            <input
              className={inputClass}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search a town or city"
              aria-label="Search a town or city"
            />
            <button
              type="submit"
              disabled={searching}
              className="shrink-0 bg-white/10 hover:bg-white/20 disabled:opacity-50 px-4 rounded-lg text-sm"
            >
              {searching ? 'Searching…' : 'Search'}
            </button>
          </form>
          {searchError && <p className="text-sm text-amber-400">{searchError}</p>}
          {results.length > 0 && (
            <ul className="border border-white/10 rounded-lg divide-y divide-white/10 max-h-56 overflow-auto">
              {results.map(r => (
                <li key={`${r.lat},${r.lon},${r.label}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setPlace(r)
                      setResults([])
                      setQuery('')
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-white/10"
                  >
                    {r.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">2. When</h2>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-white/60 space-y-1">
              <span>Date</span>
              <input type="date" className={inputClass} value={date} min="1900-01-01" max="2100-12-31" onChange={e => e.target.value && setDate(e.target.value)} />
            </label>
            <label className="text-sm text-white/60 space-y-1">
              <span>Local time</span>
              <input type="time" className={inputClass} value={time} onChange={e => e.target.value && setTime(e.target.value.slice(0, 5))} />
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">3. Words</h2>
          <label className="block text-sm text-white/60 space-y-1">
            <span>Title</span>
            <input className={inputClass} value={title} maxLength={48} onChange={e => setTitle(e.target.value)} />
          </label>
          <label className="block text-sm text-white/60 space-y-1">
            <span>Names or a short message (optional)</span>
            <input className={inputClass} value={subtitle} maxLength={80} onChange={e => setSubtitle(e.target.value)} placeholder="Sam & Alex" />
          </label>
        </section>

        <section className="space-y-3">
          <h2 className="font-semibold">4. Style</h2>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(THEMES) as ThemeKey[]).map(k => (
              <button
                key={k}
                type="button"
                onClick={() => setTheme(k)}
                className={`px-3 py-1.5 rounded-full text-sm border ${theme === k ? 'border-indigo-400 bg-indigo-500/20' : 'border-white/15 hover:border-white/40'}`}
              >
                {THEMES[k].label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input type="checkbox" checked={lines} onChange={e => setLines(e.target.checked)} />
            Show constellation lines
          </label>
        </section>

        <div className="border-t border-white/10 pt-6 space-y-3">
          {formats.length > 1 && (
            <fieldset className="space-y-2">
              <legend className="font-semibold mb-2">5. How you want it</legend>
              {formats.map(f => (
                <label
                  key={f}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-pointer ${
                    format === f ? 'border-indigo-400 bg-indigo-500/10' : 'border-white/15 hover:border-white/40'
                  }`}
                >
                  <input type="radio" name="format" value={f} checked={format === f} onChange={() => setFormat(f)} />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{FORMAT_INFO[f].label}</span>
                    <span className="block text-xs text-white/50">{FORMAT_INFO[f].detail}</span>
                  </span>
                  <span className="text-sm font-semibold">A${prices[f]}</span>
                </label>
              ))}
            </fieldset>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-white/60 text-sm">{info.label}{format === 'digital' ? ', print-ready A3 and A4' : ', free postage in Australia'}</span>
            <span className="text-2xl font-bold">A${prices[format]}</span>
          </div>
          <button
            type="button"
            onClick={buy}
            disabled={buying || !svg}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-full transition-colors"
          >
            {buying ? 'Opening checkout…' : info.button}
          </button>
          {buyError && <p className="text-sm text-red-400">{buyError}</p>}
          <p className="text-xs text-white/40">{info.note}</p>
        </div>
      </div>
    </div>
  )
}
