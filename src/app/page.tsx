import Link from 'next/link'
import { db } from '@/lib/db'
import type { Product } from '@/types'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { data: featured } = await db
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(8)

  const products: Product[] = featured ?? []

  return (
    <>
      {/* Hero */}
      <section className="relative px-6 py-32 text-center overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.2)_0%,transparent_70%)]" />
        <p className="relative text-indigo-400 text-sm font-medium tracking-widest uppercase mb-4">
          Gifts from this world, inspired by others
        </p>
        <h1 className="relative text-5xl md:text-7xl font-bold tracking-tight mb-6">
          Space gifts for<br />every explorer
        </h1>
        <p className="relative text-white/60 text-lg max-w-md mx-auto mb-8">
          Astronomer-approved presents, constellation jewellery, mission patches, scale models and more.
        </p>
        <div className="relative flex flex-wrap gap-3 justify-center">
          <Link
            href="/star-map"
            className="inline-block bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-8 py-3 rounded-full transition-colors"
          >
            Make a personalised star map
          </Link>
          <Link
            href="/shop"
            className="inline-block border border-white/20 hover:border-white/50 text-white font-semibold px-8 py-3 rounded-full transition-colors"
          >
            Explore the store
          </Link>
        </div>
      </section>

      {/* Featured products */}
      {products.length > 0 && (
        <section className="px-6 pb-24">
          <h2 className="text-2xl font-bold mb-8">Featured gifts</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {products.map(product => (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group block rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition-colors overflow-hidden"
              >
                {product.images[0] && (
                  <div className="aspect-square bg-white/5 overflow-hidden">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <div className="p-4">
                  <p className="text-xs text-indigo-400 uppercase tracking-wide mb-1">{product.category}</p>
                  <h3 className="font-semibold text-sm leading-tight mb-2">{product.name}</h3>
                  <p className="text-white font-bold">£{(product.price / 100).toFixed(2)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  )
}
