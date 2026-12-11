import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })

export const metadata: Metadata = {
  title: { default: 'Starstruck Gifts', template: '%s | Starstruck Gifts' },
  description: 'Space-themed gifts for the astronomer, stargazer, and cosmic dreamer in your life.',
  openGraph: {
    siteName: 'Starstruck Gifts',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-black text-white font-sans antialiased">
        <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
          <a href="/" className="text-xl font-bold tracking-tight">
            ✦ Starstruck<span className="text-indigo-400">.gifts</span>
          </a>
          <nav className="flex gap-6 text-sm text-white/70">
            <a href="/star-map" className="hover:text-white transition-colors">Star maps</a>
            <a href="/shop" className="hover:text-white transition-colors">Shop</a>
            <a href="/blog" className="hover:text-white transition-colors">Blog</a>
            <a href="/contact" className="hover:text-white transition-colors">Contact</a>
            <a href="/cart" className="hover:text-white transition-colors">Cart</a>
          </nav>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-white/10 px-6 py-8 text-center text-sm text-white/40">
          &copy; {new Date().getFullYear()} Starstruck.gifts — Gifts from this world, inspired by others.
        </footer>
      </body>
    </html>
  )
}
