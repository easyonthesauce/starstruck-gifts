import Anthropic from '@anthropic-ai/sdk'

let _client: Anthropic | null = null

function getClient() {
  if (!_client) _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  return _client
}

export const anthropic = new Proxy({} as Anthropic, { get: (_, prop) => getClient()[prop as keyof Anthropic] })

export const MODEL = 'claude-sonnet-4-6'
