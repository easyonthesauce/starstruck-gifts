import { db } from '@/lib/db'
import { notFound } from 'next/navigation'
import AddToCartButton from './AddToCartButton'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const { data } = await db.from('products').select('name, description').eq('slug', slug).single()
  if (!data) return {}
  return { title: data.name, description: data.description.slice(0, 160) }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const { data: product } = await db
    .from('products')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!product) notFound()

  return (
    <div className="px-6 py-16 max-w-5xl mx-auto">
      <div className="grid md:grid-cols-2 gap-12">
        {/* Images */}
        <div className="space-y-3">
          {product.images.length > 0 ? (
            <>
              <div className="aspect-square rounded-xl overflow-hidden bg-white/5">
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              {product.images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {product.images.slice(1).map((img: string, i: number) => (
                    <div key={i} className="aspect-square rounded-lg overflow-hidden bg-white/5">
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="aspect-square rounded-xl bg-white/5 flex items-center justify-center text-white/20 text-6xl">
              ✦
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="text-xs text-indigo-400 uppercase tracking-widest mb-3">{product.category}</p>
          <h1 className="text-3xl font-bold mb-4">{product.name}</h1>
          <p className="text-3xl font-bold mb-6">£{(product.price / 100).toFixed(2)}</p>
          <p className="text-white/70 leading-relaxed mb-8">{product.description}</p>

          {product.stock_quantity === 0 ? (
            <p className="text-red-400 font-medium">Out of stock</p>
          ) : (
            <AddToCartButton product={product} />
          )}

          {product.stock_quantity > 0 && product.stock_quantity <= 5 && (
            <p className="text-amber-400 text-sm mt-3">Only {product.stock_quantity} left in stock</p>
          )}
        </div>
      </div>
    </div>
  )
}
