import type { Metadata } from 'next'
import StarMapBuilder from './StarMapBuilder'
import { starMapPriceCents } from '@/lib/starmap/schema'
import { availablePrintFormats } from '@/lib/starmap/print'

export const metadata: Metadata = {
  title: 'Personalised star map',
  description:
    'The night sky exactly as it looked over a place and moment that matters to you. Design it in minutes and download a print-ready file straight away.',
}

export const dynamic = 'force-dynamic'

export default function StarMapPage() {
  const aud = (cents: number) => (cents / 100).toFixed(2)
  const prices = {
    digital: aud(starMapPriceCents('digital')),
    poster: aud(starMapPriceCents('poster')),
    framed: aud(starMapPriceCents('framed')),
  }
  const printFormats = availablePrintFormats()
  return (
    <div className="px-6 py-12 max-w-6xl mx-auto">
      <div className="max-w-2xl mb-10">
        <p className="text-indigo-400 text-sm font-medium tracking-widest uppercase mb-3">Personalised star map</p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">The sky on the night that mattered</h1>
        <p className="text-white/60 text-lg">
          Pick a place, a date and a time, and we&apos;ll chart every star that was overhead.
          {printFormats.length > 0
            ? ' Get it printed or framed and posted anywhere in Australia, or download a print-ready file the moment you check out.'
            : ' Download a print-ready file the moment you check out, so it\u2019s ready in time for any gift.'}
        </p>
      </div>
      <StarMapBuilder prices={prices} printFormats={printFormats} />
    </div>
  )
}
