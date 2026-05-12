import { dbAdmin } from '@/lib/db'
import { stripe } from '@/lib/stripe'
import { Resend } from 'resend'
import type { AgentLog } from '@/types'

let _resend: Resend | null = null
function getResend() {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY!)
  return _resend
}

const FROM = process.env.RESEND_FROM_EMAIL ?? 'hello@starstruck.gifts'

// ── Logging ──────────────────────────────────────────────────────────────────

export async function log(entry: Omit<AgentLog, 'id' | 'created_at'>) {
  await dbAdmin.from('agent_logs').insert(entry)
}

// ── Products ─────────────────────────────────────────────────────────────────

export async function listProducts() {
  const { data } = await dbAdmin
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
  return data ?? []
}

export async function upsertProduct(product: {
  name: string
  slug: string
  description: string
  price: number
  stock_quantity: number
  images: string[]
  category: string
  is_active: boolean
}) {
  const { data, error } = await dbAdmin
    .from('products')
    .upsert(product, { onConflict: 'slug' })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function updateProductStock(productId: string, delta: number) {
  const { data: product } = await dbAdmin
    .from('products')
    .select('stock_quantity')
    .eq('id', productId)
    .single()
  if (!product) throw new Error(`Product ${productId} not found`)

  const newQty = Math.max(0, product.stock_quantity + delta)
  const { error } = await dbAdmin
    .from('products')
    .update({ stock_quantity: newQty })
    .eq('id', productId)
  if (error) throw new Error(error.message)
  return newQty
}

export async function deactivateProduct(productId: string) {
  const { error } = await dbAdmin
    .from('products')
    .update({ is_active: false })
    .eq('id', productId)
  if (error) throw new Error(error.message)
}

// ── Orders ────────────────────────────────────────────────────────────────────

export async function listOrders(status?: string) {
  let q = dbAdmin.from('orders').select('*').order('created_at', { ascending: false })
  if (status) q = q.eq('status', status)
  const { data } = await q
  return data ?? []
}

export async function updateOrderStatus(orderId: string, status: string) {
  const { error } = await dbAdmin.from('orders').update({ status }).eq('id', orderId)
  if (error) throw new Error(error.message)
}

// ── Contact messages ──────────────────────────────────────────────────────────

export async function listOpenMessages() {
  const { data } = await dbAdmin
    .from('contact_messages')
    .select('*, orders(*)')
    .eq('status', 'open')
    .order('created_at', { ascending: true })
  return data ?? []
}

export async function replyToMessage(messageId: string, replyText: string, customerEmail: string, subject: string) {
  await getResend().emails.send({
    from: FROM,
    to: customerEmail,
    subject: `Re: ${subject}`,
    text: replyText,
  })
  const { error } = await dbAdmin
    .from('contact_messages')
    .update({ status: 'replied', reply: replyText })
    .eq('id', messageId)
  if (error) throw new Error(error.message)
}

// ── Blog ──────────────────────────────────────────────────────────────────────

export async function publishBlogPost(post: { title: string; slug: string; content: string; excerpt: string }) {
  const { data, error } = await dbAdmin
    .from('blog_posts')
    .upsert({ ...post, published: true }, { onConflict: 'slug' })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

// ── Email campaigns ───────────────────────────────────────────────────────────

export async function getCustomerEmails(): Promise<string[]> {
  const { data } = await dbAdmin
    .from('orders')
    .select('customer_email')
    .eq('status', 'paid')
  return [...new Set((data ?? []).map((r) => r.customer_email))]
}

export async function sendCampaignEmail(to: string[], subject: string, html: string) {
  const batches = []
  for (let i = 0; i < to.length; i += 50) {
    batches.push(to.slice(i, i + 50))
  }
  for (const batch of batches) {
    await getResend().emails.send({ from: FROM, to: batch, subject, html })
  }
}

// ── Stripe helpers ────────────────────────────────────────────────────────────

export async function getStripeBalance() {
  return stripe.balance.retrieve()
}

export async function issueRefund(paymentIntentId: string) {
  return stripe.refunds.create({ payment_intent: paymentIntentId })
}
