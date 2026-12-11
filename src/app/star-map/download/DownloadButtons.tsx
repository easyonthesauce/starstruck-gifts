'use client'

import { useState } from 'react'

// 3000 x 4243 px: about 256 dpi at A3 and 360 dpi at A4, and under the canvas size limit on phones.
const PNG_WIDTH = 3000
const PNG_HEIGHT = Math.round((PNG_WIDTH * 420) / 297)

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

export default function DownloadButtons({ svg, fileBase }: { svg: string; fileBase: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function downloadSvg() {
    save(new Blob([svg], { type: 'image/svg+xml' }), `${fileBase}.svg`)
  }

  async function downloadPng() {
    setBusy(true)
    setError('')
    try {
      const sized = svg.replace(/width="297mm" height="420mm"/, `width="${PNG_WIDTH}" height="${PNG_HEIGHT}"`)
      const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml' }))
      const img = new Image()
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('image load failed'))
        img.src = url
      })
      const canvas = document.createElement('canvas')
      canvas.width = PNG_WIDTH
      canvas.height = PNG_HEIGHT
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('no canvas')
      ctx.drawImage(img, 0, 0, PNG_WIDTH, PNG_HEIGHT)
      URL.revokeObjectURL(url)
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/png'))
      if (!blob) throw new Error('no blob')
      save(blob, `${fileBase}.png`)
    } catch {
      setError('The PNG could not be made on this device. The SVG download works everywhere, or try a computer.')
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={downloadPng}
        disabled={busy}
        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-full transition-colors"
      >
        {busy ? 'Preparing…' : 'Download print file (PNG)'}
      </button>
      <button
        type="button"
        onClick={downloadSvg}
        className="w-full border border-white/20 hover:border-white/50 text-white font-semibold px-6 py-3 rounded-full transition-colors"
      >
        Download vector file (SVG)
      </button>
      {error && <p className="text-sm text-amber-400">{error}</p>}
    </div>
  )
}
