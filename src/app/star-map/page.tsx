import type { Metadata } from 'next'
import StarMapBuilder from './StarMapBuilder'
import { starMapPriceCents } from '@/lib/starmap/schema'

export const metadata: Metadata = {
  title: 'Personalised star map',
  description:
    'The night sky exactly as it looked over a place and moment that matters to you. Design it in minutes and download a print-ready file straight away.',
}

export const dynamic = 'force-dynamic'

export default function StarMapPage() {
  const price = (starMapPriceCents() / 100).toFixed(2)
  return (
    <div className="px-6 py-12 max-w-6xl mx-auto">
      <div className="max-w-2xl mb-10">
        <p className="text-indigo-400 text-sm font-medium tracking-widest uppercase mb-3">Personalised star map</p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">The sky on the night that mattered</h1>
        <p className="text-white/60 text-lg">
          Pick a place, a date and a time, and we&apos;ll chart every star that was overhead. Download a print-ready
          file the moment you check out, so it&apos;s ready in time for any gift.
        </p>
      </div>
      <StarMapBuilder price={price} />
    </div>
  )
}
