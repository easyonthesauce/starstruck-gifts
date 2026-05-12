import Link from 'next/link'
import { db } from '@/lib/db'
import type { Metadata } from 'next'
import type { Product } from '@/types'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Shop' }

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { category } = await searchParams

  let query = db
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (category) query = query.eq('category', category)

  const { data } = await query
  const products: Product[] = data ?? []

  const { data: cats } = await db
    .from('products')
    .select('category')
    .eq('is_active', true)

  const categories = [...new Set((cats ?? []).map(r => r.category))].sort()

  return (
    <div className="px-6 py-16">
      <h1 className="text-4xl font-bold mb-8">Shop</h1>

      {/* Category filter */}
      <div className="flex gap-2 flex-wrap mb-10">
        <Link
          href="/shop"
          className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${!category ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-white/20 text-white/60 hover:text-white'}`}
        >
          All
        </Link>
        {categories.map(cat => (
          <Link
            key={cat}
            href={`/shop?category=${encodeURIComponent(cat)}`}
            className={`px-4 py-1.5 rounded-full text-sm border transition-colors ${category === cat ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-white/20 text-white/60 hover:text-white'}`}
          >
            {cat}
          </Link>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="text-white/50">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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
                {product.stock_quantity <= 3 && product.stock_quantity > 0 && (
                  <p className="text-amber-400 text-xs mt-1">Only {product.stock_quantity} left</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
