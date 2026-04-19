export type Provider =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'openrouter'
  | 'openai-compat'
  | 'anthropic-compat'

export type ProviderConfig =
  | { kind: 'openai'; model: string; baseURL?: string; apiKey?: string }
  | { kind: 'anthropic'; model: string; baseURL?: string; apiKey?: string }
  | { kind: 'google'; model: string; apiKey?: string }

export function createProviderConfig(input: {
  provider: Provider
  model: string
  baseUrl?: string
  apiKey?: string
}): ProviderConfig {
  const { provider, model, baseUrl, apiKey } = input

  switch (provider) {
    case 'openai':
      return { kind: 'openai', model, baseURL: baseUrl, apiKey }
    case 'anthropic':
      return { kind: 'anthropic', model, baseURL: baseUrl, apiKey }
    case 'google':
      return { kind: 'google', model, apiKey }
    case 'openrouter':
      return {
        kind: 'openai',
        model,
        baseURL: 'https://openrouter.ai/api/v1',
        apiKey,
      }
    case 'openai-compat':
      return { kind: 'openai', model, baseURL: baseUrl, apiKey }
    case 'anthropic-compat':
      return { kind: 'anthropic', model, baseURL: baseUrl, apiKey }
  }
}
