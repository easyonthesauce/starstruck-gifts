import { anthropic, MODEL } from '@/lib/anthropic'
import { listOrders, listProducts, updateOrderStatus, updateProductStock, getStripeBalance, issueRefund, log } from './tools'

export async function runOpsAgent() {
  const [orders, products, balance] = await Promise.all([
    listOrders(),
    listProducts(),
    getStripeBalance(),
  ])

  const systemPrompt = `You are the Operations Agent for starstruck.gifts.
You run hourly to keep orders, stock, and fulfilment in order.

Your responsibilities:
- Flag paid orders that have not been fulfilled after 2 days and mark them for attention (update status to 'fulfilled' once confirmed)
- Reduce stock when an order moves to 'paid' (items haven't been deducted yet)
- Flag out-of-stock products (stock <= 0) for deactivation
- Issue refunds for orders that have been cancelled

Always log your reasoning. Call the tools you need to fix problems — don't just report them.`

  const tools: Parameters<typeof anthropic.messages.create>[0]['tools'] = [
    {
      name: 'update_order_status',
      description: 'Update the status of an order.',
      input_schema: {
        type: 'object' as const,
        properties: {
          order_id: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'paid', 'fulfilled', 'refunded', 'cancelled'] },
        },
        required: ['order_id', 'status'],
      },
    },
    {
      name: 'update_product_stock',
      description: 'Add or subtract from a product\'s stock. Use negative delta to reduce stock.',
      input_schema: {
        type: 'object' as const,
        properties: {
          product_id: { type: 'string' },
          delta: { type: 'number' },
        },
        required: ['product_id', 'delta'],
      },
    },
    {
      name: 'issue_refund',
      description: 'Issue a Stripe refund for a payment intent.',
      input_schema: {
        type: 'object' as const,
        properties: { payment_intent_id: { type: 'string' } },
        required: ['payment_intent_id'],
      },
    },
  ]

  const now = new Date()
  const userMessage = `Current time: ${now.toISOString()}

Orders (${orders.length}):
${JSON.stringify(orders.slice(0, 50).map(o => ({ id: o.id, status: o.status, total: o.total, created_at: o.created_at, stripe_session_id: o.stripe_session_id })), null, 2)}

Products low on stock (<=5):
${JSON.stringify(products.filter(p => p.stock_quantity <= 5).map(p => ({ id: p.id, name: p.name, stock: p.stock_quantity, active: p.is_active })), null, 2)}

Stripe balance: ${JSON.stringify(balance.available)}

Review and action any issues.`

  const convo: Parameters<typeof anthropic.messages.create>[0]['messages'] = [
    { role: 'user', content: userMessage },
  ]

  const actions: string[] = []

  while (true) {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2048,
      system: systemPrompt,
      tools,
      messages: convo,
    })

    convo.push({ role: 'assistant', content: response.content })

    if (response.stop_reason === 'end_turn') break

    const toolResults: Parameters<typeof anthropic.messages.create>[0]['messages'][0]['content'] = []

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue
      const input = block.input as Record<string, unknown>
      let result = ''

      if (block.name === 'update_order_status') {
        await updateOrderStatus(input.order_id as string, input.status as string)
        actions.push(`updated order ${input.order_id} to ${input.status}`)
        result = 'updated'
      } else if (block.name === 'update_product_stock') {
        const newQty = await updateProductStock(input.product_id as string, input.delta as number)
        const delta = input.delta as number
        actions.push(`stock for ${input.product_id}: ${delta > 0 ? '+' : ''}${delta} → ${newQty}`)
        result = `new quantity: ${newQty}`
      } else if (block.name === 'issue_refund') {
        const refund = await issueRefund(input.payment_intent_id as string)
        actions.push(`refund issued for ${input.payment_intent_id}: ${refund.id}`)
        result = refund.id
      }

      toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: result })
    }

    convo.push({ role: 'user', content: toolResults })
  }

  await log({ agent: 'ops', action: 'hourly_check', details: { actions } })
  return { actions }
}
