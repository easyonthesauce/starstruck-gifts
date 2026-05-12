import { anthropic, MODEL } from '@/lib/anthropic'
import { listOpenMessages, replyToMessage, log } from './tools'

export async function runCustomerServiceAgent() {
  const messages = await listOpenMessages()
  if (messages.length === 0) return { replies: 0 }

  const systemPrompt = `You are the Customer Service Agent for starstruck.gifts — a friendly, enthusiastic space-themed gift shop.
Your tone is warm, helpful, and space-enthusiast-friendly (think NASA intern, not corporate drone).

For each message you will:
1. Read the customer's message and any associated order details
2. Draft a clear, helpful reply
3. Call reply_to_message to send it

Rules:
- Always address the customer by name
- For order issues: empathise first, solve second
- For refund requests: approve any request under £50 automatically; for larger amounts note that you're escalating (but still send a warm reply)
- Sign off as "The Starstruck.gifts Team 🚀"`

  for (const msg of messages) {
    const userContent = `Customer message to handle:
${JSON.stringify({
  id: msg.id,
  from: msg.customer_name,
  email: msg.customer_email,
  subject: msg.subject,
  body: msg.body,
  order: msg.orders ?? null,
}, null, 2)}`

    const tools: Parameters<typeof anthropic.messages.create>[0]['tools'] = [
      {
        name: 'reply_to_message',
        description: 'Send a reply email and mark the message as replied.',
        input_schema: {
          type: 'object' as const,
          properties: {
            message_id: { type: 'string' },
            reply_text: { type: 'string' },
          },
          required: ['message_id', 'reply_text'],
        },
      },
    ]

    const convo: Parameters<typeof anthropic.messages.create>[0]['messages'] = [
      { role: 'user', content: userContent },
    ]

    while (true) {
      const response = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 1024,
        system: systemPrompt,
        tools,
        messages: convo,
      })

      convo.push({ role: 'assistant', content: response.content })

      if (response.stop_reason === 'end_turn') break

      const toolResults: Parameters<typeof anthropic.messages.create>[0]['messages'][0]['content'] = []

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue
        const input = block.input as { message_id: string; reply_text: string }

        if (block.name === 'reply_to_message') {
          await replyToMessage(input.message_id, input.reply_text, msg.customer_email, msg.subject)
          await log({
            agent: 'customer_service',
            action: 'replied',
            details: { message_id: input.message_id, subject: msg.subject },
          })
          toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: 'sent' })
        }
      }

      convo.push({ role: 'user', content: toolResults })
    }
  }

  return { replies: messages.length }
}
