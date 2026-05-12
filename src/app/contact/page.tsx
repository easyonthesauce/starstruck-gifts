'use client'

import { useState } from 'react'
import type { Metadata } from 'next'

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', body: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('loading')
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setStatus(res.ok ? 'sent' : 'error')
  }

  if (status === 'sent') {
    return (
      <div className="px-6 py-32 text-center">
        <div className="text-5xl mb-4">✦</div>
        <h1 className="text-3xl font-bold mb-3">Message received</h1>
        <p className="text-white/60">We&apos;ll get back to you as soon as possible.</p>
      </div>
    )
  }

  return (
    <div className="px-6 py-16 max-w-lg mx-auto">
      <h1 className="text-4xl font-bold mb-2">Get in touch</h1>
      <p className="text-white/50 mb-10">Questions, order issues, or just want to talk space? We&apos;re here.</p>

      <form onSubmit={submit} className="space-y-4">
        {[
          { name: 'name', label: 'Name', type: 'text', placeholder: 'Your name' },
          { name: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
          { name: 'subject', label: 'Subject', type: 'text', placeholder: 'What\'s this about?' },
        ].map(field => (
          <div key={field.name}>
            <label className="block text-sm font-medium text-white/70 mb-1">{field.label}</label>
            <input
              type={field.type}
              placeholder={field.placeholder}
              required
              value={form[field.name as keyof typeof form]}
              onChange={e => setForm(f => ({ ...f, [field.name]: e.target.value }))}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        ))}

        <div>
          <label className="block text-sm font-medium text-white/70 mb-1">Message</label>
          <textarea
            required
            rows={5}
            placeholder="Tell us more..."
            value={form.body}
            onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        {status === 'error' && (
          <p className="text-red-400 text-sm">Something went wrong. Please try again.</p>
        )}

        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          {status === 'loading' ? 'Sending...' : 'Send message'}
        </button>
      </form>
    </div>
  )
}
