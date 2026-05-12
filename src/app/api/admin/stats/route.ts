import { dbAdmin } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [logs, orders, products, posts, messages] = await Promise.all([
    dbAdmin.from('agent_logs').select('*').order('created_at', { ascending: false }).limit(60),
    dbAdmin.from('orders').select('status, total'),
    dbAdmin.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    dbAdmin.from('blog_posts').select('id', { count: 'exact', head: true }).eq('published', true),
    dbAdmin.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ])

  const allOrders = orders.data ?? []
  const revenue = allOrders
    .filter(o => ['paid', 'fulfilled'].includes(o.status))
    .reduce((sum, o) => sum + (o.total ?? 0), 0)

  return Response.json({
    logs: logs.data ?? [],
    orders: {
      total: allOrders.length,
      paid: allOrders.filter(o => o.status === 'paid').length,
      fulfilled: allOrders.filter(o => o.status === 'fulfilled').length,
    },
    revenue,
    products: products.count ?? 0,
    blogPosts: posts.count ?? 0,
    openMessages: messages.count ?? 0,
  })
}
