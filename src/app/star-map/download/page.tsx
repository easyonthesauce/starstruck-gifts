import type { Metadata } from 'next'
import Link from 'next/link'
import { stripe } from '@/lib/stripe'
import { formatFromMetadata, fromMetadata } from '@/lib/starmap/schema'
import { renderStarMapSvg } from '@/lib/starmap/render'
import DownloadButtons from './DownloadButtons'

export const metadata: Metadata = {
  title: 'Your star map',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ session_id?: string }> }

function Problem({ message }: { message: string }) {
  return (
    <div className="px-6 py-24 max-w-xl mx-auto text-center space-y-4">
      <h1 className="text-3xl font-bold">We couldn&apos;t open this star map</h1>
      <p className="text-white/60">{message}</p>
      <p className="text-white/60">
        If you&apos;ve paid and this keeps happening, <Link href="/contact" className="text-indigo-400 underline">get in touch</Link> and
        we&apos;ll send it to you.
      </p>
    </div>
  )
}

export default async function StarMapDownloadPage({ searchParams }: Props) {
  const { session_id } = await searchParams
  if (!session_id || !/^cs_[A-Za-z0-9_]+$/.test(session_id)) {
    return <Problem message="This download link is incomplete." />
  }

  let session
  try {
    session = await stripe.checkout.sessions.retrieve(session_id)
  } catch {
    return <Problem message="This download link isn't valid." />
  }

  if (session.payment_status !== 'paid') {
    return <Problem message="We haven't received payment for this order yet. If you've just paid, refresh this page in a minute." />
  }

  const options = fromMetadata(session.metadata as Record<string, string> | null)
  if (!options) {
    return <Problem message="This order isn't a star map." />
  }

  const format = formatFromMetadata(session.metadata as Record<string, string> | null)
  const printed = format === 'poster' || format === 'framed'
  const svg = renderStarMapSvg(options)
  const fileBase = `star-map-${options.date}`

  return (
    <div className="px-6 py-12 max-w-5xl mx-auto grid md:grid-cols-[1fr_360px] gap-10 items-start">
      <div className="rounded-xl overflow-hidden border border-white/10 bg-white/5 p-4 md:p-8">
        <div className="mx-auto max-w-[480px] shadow-2xl [&>svg]:w-full [&>svg]:h-auto" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="space-y-5">
        <p className="text-indigo-400 text-sm font-medium tracking-widest uppercase">Thank you</p>
        <h1 className="text-3xl font-bold">{printed ? 'Your star map is on its way' : 'Your star map is ready'}</h1>
        {printed && (
          <p className="text-white/80">
            We&apos;re {format === 'framed' ? 'printing and framing' : 'printing'} it now and will post it to you, usually within a week.
            Here are the digital files in the meantime.
          </p>
        )}
        <p className="text-white/60">
          Save this page or bookmark it, since the link keeps working. Your receipt has gone to{' '}
          {session.customer_details?.email ?? 'your email'}.
        </p>
        <DownloadButtons svg={svg} fileBase={fileBase} />
        <p className="text-xs text-white/40">
          The PNG prints sharply at A3 or A4. The SVG is a vector file that print shops can scale to any size.
        </p>
      </div>
    </div>
  )
}
