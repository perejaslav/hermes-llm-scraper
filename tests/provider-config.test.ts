import { describe, expect, test } from 'vitest'
import { createProviderConfig } from '../src/provider-config.js'

describe('createProviderConfig', () => {
  test('passes api key override through for openai', () => {
    expect(
      createProviderConfig({
        provider: 'openai',
        model: 'gpt-4o-mini',
        apiKey: 'override-key',
      })
    ).toEqual({
      kind: 'openai',
      model: 'gpt-4o-mini',
      baseURL: undefined,
      apiKey: 'override-key',
    })
  })

  test('passes api key override through for anthropic', () => {
    expect(
      createProviderConfig({
        provider: 'anthropic',
        model: 'claude-3-5-sonnet',
        apiKey: 'anthropic-override',
      })
    ).toEqual({
      kind: 'anthropic',
      model: 'claude-3-5-sonnet',
      baseURL: undefined,
      apiKey: 'anthropic-override',
    })
  })

  test('passes api key override through for google', () => {
    expect(
      createProviderConfig({
        provider: 'google',
        model: 'gemini-2.0-flash',
        apiKey: 'google-override',
      })
    ).toEqual({
      kind: 'google',
      model: 'gemini-2.0-flash',
      apiKey: 'google-override',
    })
  })
})
