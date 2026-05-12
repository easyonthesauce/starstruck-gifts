'use client'

import { useState, useEffect } from 'react'
import type { Product } from '@/types'

type CartItem = { product_id: string; quantity: number }

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([])
  const [products, setProducts] = useState<Record<string, Product>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const cart: CartItem[] = JSON.parse(localStorage.getItem('cart') ?? '[]')
    setItems(cart)
    if (cart.length === 0) return

    const ids = cart.map(i => i.product_id)
    fetch(`/api/products?ids=${ids.join(',')}`)
      .then(r => r.json())
      .then((data: Product[]) => {
        const map: Record<string, Product> = {}
        data.forEach(p => { map[p.id] = p })
        setProducts(map)
      })
  }, [])

  function updateQty(productId: string, qty: number) {
    const next = items
      .map(i => i.product_id === productId ? { ...i, quantity: qty } : i)
      .filter(i => i.quantity > 0)
    setItems(next)
    localStorage.setItem('cart', JSON.stringify(next))
  }

  async function checkout() {
    setLoading(true)
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    })
    const { url, error } = await res.json()
    if (error) { alert(error); setLoading(false); return }
    window.location.href = url
  }

  const total = items.reduce((sum, item) => {
    const p = products[item.product_id]
    return sum + (p ? p.price * item.quantity : 0)
  }, 0)

  if (items.length === 0) {
    return (
      <div className="px-6 py-32 text-center">
        <p className="text-white/50 text-xl mb-6">Your cart is empty.</p>
        <a href="/shop" className="text-indigo-400 hover:underline">Browse the store</a>
      </div>
    )
  }

  return (
    <div className="px-6 py-16 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Your cart</h1>

      <div className="space-y-4 mb-8">
        {items.map(item => {
          const product = products[item.product_id]
          return (
            <div key={item.product_id} className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-white/5">
              {product?.images[0] && (
                <img src={product.images[0]} alt={product?.name} className="w-16 h-16 rounded-lg object-cover" />
              )}
              <div className="flex-1">
                <p className="font-semibold">{product?.name ?? 'Loading...'}</p>
                {product && <p className="text-white/60 text-sm">£{(product.price / 100).toFixed(2)} each</p>}
              </div>
              <div className="flex items-center border border-white/20 rounded-lg overflow-hidden">
                <button onClick={() => updateQty(item.product_id, item.quantity - 1)} className="px-3 py-1 text-white/60 hover:text-white">−</button>
                <span className="px-3 py-1">{item.quantity}</span>
                <button onClick={() => updateQty(item.product_id, item.quantity + 1)} className="px-3 py-1 text-white/60 hover:text-white">+</button>
              </div>
              {product && <p className="font-bold w-20 text-right">£{((product.price * item.quantity) / 100).toFixed(2)}</p>}
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between text-xl font-bold mb-6">
        <span>Total</span>
        <span>£{(total / 100).toFixed(2)}</span>
      </div>

      <button
        onClick={checkout}
        disabled={loading || Object.keys(products).length === 0}
        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
      >
        {loading ? 'Redirecting...' : 'Checkout with Stripe'}
      </button>
    </div>
  )
}
