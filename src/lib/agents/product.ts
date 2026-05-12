import { anthropic, MODEL } from '@/lib/anthropic'
import { listProducts, upsertProduct, deactivateProduct, log } from './tools'

export async function runProductAgent() {
  const products = await listProducts()

  const systemPrompt = `You are the Product Agent for starstruck.gifts, a space-themed online gift shop.
Your job is to keep the product catalogue fresh, well-described, and competitively priced.

You have access to the following tools:
- upsert_product: create or update a product (slug is the unique key)
- deactivate_product: hide a product from the store

Guidelines:
- Write vivid, space-enthusiast-friendly descriptions (2-4 sentences)
- Prices are in pence (GBP). Keep gifts in the £9.99–£149.99 range.
- Maintain a varied catalogue across categories: apparel, homeware, stationery, models, experiences
- If a product has 0 stock, consider deactivating it
- Aim for at least 20 active products at all times
- Invent new products when the catalogue looks thin`

  const userMessage = `Current catalogue (${products.length} products):
${JSON.stringify(products.map(p => ({ id: p.id, name: p.name, slug: p.slug, price: p.price, stock: p.stock_quantity, active: p.is_active })), null, 2)}

Review the catalogue and make improvements. Add missing categories, refresh stale descriptions, and add new products if needed.`

  const tools: Parameters<typeof anthropic.messages.create>[0]['tools'] = [
    {
      name: 'upsert_product',
      description: 'Create or update a product. Use slug as the stable identifier.',
      input_schema: {
        type: 'object' as const,
        properties: {
          name: { type: 'string' },
          slug: { type: 'string' },
          description: { type: 'string' },
          price: { type: 'number', description: 'Price in pence' },
          stock_quantity: { type: 'number' },
          images: { type: 'array', items: { type: 'string' } },
          category: { type: 'string' },
          is_active: { type: 'boolean' },
        },
        required: ['name', 'slug', 'description', 'price', 'stock_quantity', 'images', 'category', 'is_active'],
      },
    },
    {
      name: 'deactivate_product',
      description: 'Deactivate a product so it no longer appears in the store.',
      input_schema: {
        type: 'object' as const,
        properties: { product_id: { type: 'string' } },
        required: ['product_id'],
      },
    },
  ]

  const messages: Parameters<typeof anthropic.messages.create>[0]['messages'] = [
    { role: 'user', content: userMessage },
  ]

  const actions: string[] = []

  while (true) {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      tools,
      messages,
    })

    messages.push({ role: 'assistant', content: response.content })

    if (response.stop_reason === 'end_turn') break

    const toolResults: Parameters<typeof anthropic.messages.create>[0]['messages'][0]['content'] = []

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue

      const input = block.input as Record<string, unknown>
      let result = ''

      if (block.name === 'upsert_product') {
        const product = await upsertProduct(input as Parameters<typeof upsertProduct>[0])
        actions.push(`upserted product "${input.name}"`)
        result = JSON.stringify(product)
      } else if (block.name === 'deactivate_product') {
        await deactivateProduct(input.product_id as string)
        actions.push(`deactivated product ${input.product_id}`)
        result = 'deactivated'
      }

      toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: result })
    }

    messages.push({ role: 'user', content: toolResults })
  }

  await log({ agent: 'product', action: 'daily_review', details: { actions } })
  return { actions }
}
