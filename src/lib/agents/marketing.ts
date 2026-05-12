import { anthropic, MODEL } from '@/lib/anthropic'
import { listProducts, getCustomerEmails, sendCampaignEmail, publishBlogPost, log } from './tools'

export async function runMarketingAgent() {
  const products = await listProducts()
  const customerCount = (await getCustomerEmails()).length

  const systemPrompt = `You are the Marketing Agent for starstruck.gifts — a space-themed gift shop.
Your job runs once a week to:
1. Write a new SEO-optimised blog post about a space topic relevant to our products
2. Draft and send an email campaign to existing customers

Blog posts should be 400–600 words, include a title, excerpt, and body (markdown).
Email campaigns should be warm, punchy, and include a featured product with a clear CTA.

Call publish_blog_post once, then send_campaign once.`

  const tools: Parameters<typeof anthropic.messages.create>[0]['tools'] = [
    {
      name: 'publish_blog_post',
      description: 'Publish a new blog post to the store.',
      input_schema: {
        type: 'object' as const,
        properties: {
          title: { type: 'string' },
          slug: { type: 'string', description: 'URL-safe slug, e.g. "james-webb-telescope-gifts"' },
          content: { type: 'string', description: 'Full markdown content' },
          excerpt: { type: 'string', description: 'One sentence summary for SEO/previews' },
        },
        required: ['title', 'slug', 'content', 'excerpt'],
      },
    },
    {
      name: 'send_campaign',
      description: 'Send an email campaign to all existing customers.',
      input_schema: {
        type: 'object' as const,
        properties: {
          subject: { type: 'string' },
          html: { type: 'string', description: 'Full HTML email body' },
        },
        required: ['subject', 'html'],
      },
    },
  ]

  const userMessage = `Products available to feature: ${products.filter(p => p.is_active).length} active products.
Sample catalogue: ${JSON.stringify(products.filter(p => p.is_active).slice(0, 5).map(p => ({ name: p.name, price: p.price, category: p.category })))}
Existing customers to email: ${customerCount}

Create this week's blog post and email campaign.`

  const convo: Parameters<typeof anthropic.messages.create>[0]['messages'] = [
    { role: 'user', content: userMessage },
  ]

  const actions: string[] = []

  while (true) {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      tools,
      messages: convo,
    })

    convo.push({ role: 'assistant', content: response.content })

    if (response.stop_reason === 'end_turn') break

    const toolResults: Parameters<typeof anthropic.messages.create>[0]['messages'][0]['content'] = []

    for (const block of response.content) {
      if (block.type !== 'tool_use') continue
      const input = block.input as Record<string, string>

      if (block.name === 'publish_blog_post') {
        const post = await publishBlogPost(input as Parameters<typeof publishBlogPost>[0])
        actions.push(`published blog post "${input.title}"`)
        toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(post) })
      } else if (block.name === 'send_campaign') {
        const emails = await getCustomerEmails()
        if (emails.length > 0) {
          await sendCampaignEmail(emails, input.subject, input.html)
          actions.push(`sent campaign "${input.subject}" to ${emails.length} customers`)
        }
        toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: `sent to ${emails.length}` })
      }
    }

    convo.push({ role: 'user', content: toolResults })
  }

  await log({ agent: 'marketing', action: 'weekly_run', details: { actions } })
  return { actions }
}
