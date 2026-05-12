'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function CheckoutSuccessPage() {
  useEffect(() => {
    localStorage.removeItem('cart')
  }, [])

  return (
    <div className="px-6 py-32 text-center">
      <div className="text-6xl mb-6">✦</div>
      <h1 className="text-4xl font-bold mb-4">Order confirmed!</h1>
      <p className="text-white/60 text-lg mb-8 max-w-md mx-auto">
        Thank you for your order. You&apos;ll receive a confirmation email shortly.
        We hope your gift travels well — across this world and beyond.
      </p>
      <Link href="/shop" className="text-indigo-400 hover:underline font-medium">
        Continue shopping
      </Link>
    </div>
  )
}
