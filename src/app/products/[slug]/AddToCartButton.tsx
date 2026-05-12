'use client'

import { useState } from 'react'
import type { Product } from '@/types'

export default function AddToCartButton({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  function addToCart() {
    const cart: Array<{ product_id: string; quantity: number }> =
      JSON.parse(localStorage.getItem('cart') ?? '[]')

    const existing = cart.find(i => i.product_id === product.id)
    if (existing) {
      existing.quantity += qty
    } else {
      cart.push({ product_id: product.id, quantity: qty })
    }

    localStorage.setItem('cart', JSON.stringify(cart))
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center border border-white/20 rounded-lg overflow-hidden">
        <button
          onClick={() => setQty(q => Math.max(1, q - 1))}
          className="px-3 py-2 text-white/60 hover:text-white transition-colors"
        >
          −
        </button>
        <span className="px-4 py-2 text-white font-medium">{qty}</span>
        <button
          onClick={() => setQty(q => Math.min(product.stock_quantity, q + 1))}
          className="px-3 py-2 text-white/60 hover:text-white transition-colors"
        >
          +
        </button>
      </div>
      <button
        onClick={addToCart}
        className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-2 rounded-lg transition-colors"
      >
        {added ? 'Added!' : 'Add to cart'}
      </button>
    </div>
  )
}
