#!/usr/bin/env node

import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { jsonSchema, Output, type LanguageModel } from 'ai'
import LLMScraper from './index.js'
import { createProviderConfig, type Provider } from './provider-config.js'

const VALID_FORMATS = ['html', 'markdown', 'text', 'image', 'raw_html'] as const

const KNOWN_PROVIDERS: Provider[] = [
  'openai',
  'anthropic',
  'google',
  'openrouter',
  'openai-compat',
  'anthropic-compat',
]

function usage(exitCode = 0): never {
  const help = `llm-scraper — Extract structured data from web pages using LLM

Usage:
  llm-scraper <url> [options]

Required:
  <url>                          URL of the page to scrape
  --schema <json>                JSON Schema as inline string
  --schema-file <path>           JSON Schema from a file

Options:
  --format <format>              Content format: html (default), markdown, text, image, raw_html
  --model <provider:model>       LLM provider and model, e.g. openai:gpt-4o-mini
                                 Env: LLM_SCRAPER_MODEL (used when --model is omitted)
  --base-url <url>               Custom API endpoint (for *-compat providers)
                                 Env: LLM_SCRAPER_BASE_URL (used when --base-url is omitted)
  --api-key <key>                API key (overrides env vars)
  --timeout <seconds>            Request timeout in seconds (default: 60)
  --headful                      Show browser window (headful mode)
  --help                         Show this help message

Providers:
  openai           OpenAI (OPENAI_API_KEY, OPENAI_BASE_URL)
  anthropic        Anthropic (ANTHROPIC_API_KEY, ANTHROPIC_BASE_URL)
  google           Google AI (GOOGLE_API_KEY)
  openrouter       OpenRouter (OPENROUTER_API_KEY)
  openai-compat    Any OpenAI-compatible API (--base-url required)
  anthropic-compat Any Anthropic-compatible API (--base-url required)

Examples:
  llm-scraper https://example.com --schema '{"type":"object","properties":{"title":{"type":"string"}},"required":["title"]}'
  llm-scraper https://example.com --schema-file schema.json --model openai:gpt-4o-mini
  llm-scraper https://example.com --schema '{"type":"object","properties":{"h1":{"type":"string"}}}' --model openai-compat:llama3 --base-url http://localhost:11434/v1
  llm-scraper https://example.com --schema '{"type":"object","properties":{"h1":{"type":"string"}}}' --model anthropic-compat:claude-3 --base-url http://localhost:8080 --api-key sk-123

Environment variables:
  LLM_SCRAPER_MODEL              Default provider:model (e.g. openai:gpt-4o-mini)
  LLM_SCRAPER_BASE_URL           Custom endpoint for *-compat providers
  LLM_SCRAPER_API_KEY            API key (overrides provider-specific keys)
  OPENAI_API_KEY / OPENAI_BASE_URL
  ANTHROPIC_API_KEY / ANTHROPIC_BASE_URL
  GOOGLE_API_KEY
  OPENROUTER_API_KEY`

  console.error(help)
  process.exit(exitCode)
}

function parseArgs(argv: string[]): { args: Record<string, string | boolean>; positional: string[] } {
  const args: Record<string, string | boolean> = {}
  const positional: string[] = []

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--help' || arg === '-h') {
      args.help = true
    } else if (arg.startsWith('--no-')) {
      args[arg.slice(5)] = false
    } else if (arg.startsWith('--')) {
      const key = arg.slice(2)
      if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        args[key] = argv[++i]
      } else {
        args[key] = true
      }
    } else {
      positional.push(arg)
    }
  }

  return { args, positional }
}

function resolveModel(): { provider: Provider; model: string } {
  const envModel = process.env.LLM_SCRAPER_MODEL?.trim()
  const rawArgIdx = process.argv.findIndex((a) => a === '--model')
  const raw = rawArgIdx >= 0 && rawArgIdx + 1 < process.argv.length
    ? process.argv[rawArgIdx + 1]
    : envModel

  if (!raw) {
    if (process.env.OPENAI_API_KEY) return { provider: 'openai', model: 'gpt-4o-mini' }
    if (process.env.ANTHROPIC_API_KEY) return { provider: 'anthropic', model: 'claude-3-5-sonnet-20241022' }
    if (process.env.GOOGLE_API_KEY) return { provider: 'google', model: 'gemini-2.0-flash' }
    if (process.env.OPENROUTER_API_KEY) return { provider: 'openrouter', model: 'anthropic/claude-3.5-sonnet' }
    console.error('Error: No LLM provider configured. Set --model or one of: OPENAI_API_KEY, ANTHROPIC_API_KEY, GOOGLE_API_KEY, OPENROUTER_API_KEY')
    process.exit(1)
  }

  const colonIdx = raw.indexOf(':')
  if (colonIdx === -1) {
    console.error(`Error: --model must be in format "provider:model", got "${raw}"`)
    process.exit(1)
  }

  const provider = raw.slice(0, colonIdx) as Provider
  const model = raw.slice(colonIdx + 1)

  if (!KNOWN_PROVIDERS.includes(provider)) {
    console.error(`Error: Unknown provider "${provider}". Supported: ${KNOWN_PROVIDERS.join(', ')}`)
    process.exit(1)
  }

  return { provider, model }
}

function resolveBaseUrl(provider: Provider, args: Record<string, string | boolean>): string | undefined {
  if (typeof args['base-url'] === 'string') return args['base-url']
  if (process.env.LLM_SCRAPER_BASE_URL) return process.env.LLM_SCRAPER_BASE_URL

  switch (provider) {
    case 'openai': return process.env.OPENAI_BASE_URL
    case 'anthropic': return process.env.ANTHROPIC_BASE_URL
    default: return undefined
  }
}

function resolveApiKey(provider: Provider, args: Record<string, string | boolean>): string | undefined {
  if (typeof args['api-key'] === 'string') return args['api-key']
  if (process.env.LLM_SCRAPER_API_KEY) return process.env.LLM_SCRAPER_API_KEY

  switch (provider) {
    case 'openai': return process.env.OPENAI_API_KEY
    case 'anthropic': return process.env.ANTHROPIC_API_KEY
    case 'google': return process.env.GOOGLE_API_KEY
    case 'openrouter': return process.env.OPENROUTER_API_KEY
    default: return process.env.LLM_SCRAPER_API_KEY || process.env.OPENAI_API_KEY
  }
}

async function createLLM(
  provider: Provider,
  model: string,
  baseUrl: string | undefined,
  apiKey: string | undefined,
): Promise<LanguageModel> {
  const providerConfig = createProviderConfig({ provider, model, baseUrl, apiKey })

  switch (provider) {
    case 'openai':
    case 'openrouter':
    case 'openai-compat': {
      const openAIConfig = providerConfig as Extract<typeof providerConfig, { kind: 'openai' }>

      if (provider === 'openrouter' && !openAIConfig.apiKey) {
        console.error('Error: OPENROUTER_API_KEY is required for openrouter provider')
        process.exit(1)
      }

      if (provider === 'openai-compat' && !openAIConfig.baseURL) {
        console.error('Error: --base-url is required for openai-compat provider')
        process.exit(1)
      }

      const { createOpenAI } = await import('@ai-sdk/openai')
      return createOpenAI({
        baseURL: openAIConfig.baseURL,
        apiKey: openAIConfig.apiKey,
      })(openAIConfig.model)
    }
    case 'anthropic':
    case 'anthropic-compat': {
      const anthropicConfig = providerConfig as Extract<typeof providerConfig, { kind: 'anthropic' }>
      // @ts-expect-error optional peer dependency
      const { createAnthropic } = await import('@ai-sdk/anthropic').catch(() => {
        console.error('Error: @ai-sdk/anthropic is not installed. Run: npm install @ai-sdk/anthropic')
        process.exit(1)
      })

      if (provider === 'anthropic-compat' && !anthropicConfig.baseURL) {
        console.error('Error: --base-url is required for anthropic-compat provider')
        process.exit(1)
      }

      return createAnthropic({
        baseURL: anthropicConfig.baseURL,
        apiKey: anthropicConfig.apiKey,
      })(anthropicConfig.model)
    }
    case 'google': {
      // @ts-expect-error optional peer dependency
      const googleModule = await import('@ai-sdk/google').catch(() => {
        console.error('Error: @ai-sdk/google is not installed. Run: npm install @ai-sdk/google')
        process.exit(1)
      })

      const createGoogleGenerativeAI = 'createGoogleGenerativeAI' in googleModule
        ? googleModule.createGoogleGenerativeAI
        : undefined
      const google = 'google' in googleModule ? googleModule.google : undefined

      if (providerConfig.apiKey && createGoogleGenerativeAI) {
        return createGoogleGenerativeAI({ apiKey: providerConfig.apiKey })(providerConfig.model)
      }

      if (!google) {
        console.error('Error: @ai-sdk/google does not expose a usable google provider factory')
        process.exit(1)
      }

      if (providerConfig.apiKey) {
        process.env.GOOGLE_API_KEY = providerConfig.apiKey
      }

      return google(providerConfig.model)
    }
  }
}

function loadSchema(args: Record<string, string | boolean>): Record<string, unknown> {
  let raw: string | undefined

  if (typeof args['schema-file'] === 'string') {
    try {
      raw = readFileSync(args['schema-file'], 'utf-8')
    } catch {
      console.error(`Error: Cannot read schema file "${args['schema-file']}"`)
      process.exit(1)
    }
  } else if (typeof args.schema === 'string') {
    raw = args.schema
  }

  if (!raw) {
    console.error('Error: --schema or --schema-file is required')
    process.exit(1)
  }

  try {
    return JSON.parse(raw)
  } catch {
    console.error('Error: Invalid JSON Schema')
    process.exit(1)
  }
}

function validateFormat(value: string | boolean | undefined): (typeof VALID_FORMATS)[number] {
  if (typeof value !== 'string') return 'html'

  if (!VALID_FORMATS.includes(value as (typeof VALID_FORMATS)[number])) {
    console.error(`Error: --format must be one of: ${VALID_FORMATS.join(', ')}`)
    process.exit(1)
  }

  return value as (typeof VALID_FORMATS)[number]
}

async function main() {
  const { args, positional } = parseArgs(process.argv.slice(2))

  if (args.help) usage(0)

  const url = positional[0]

  if (!url) {
    console.error('Error: URL is required')
    usage(1)
  }

  const schema = loadSchema(args)
  const format = validateFormat(args.format)
  const timeout = typeof args.timeout === 'string' ? parseInt(args.timeout, 10) * 1000 : 60_000
  const headful = args.headful === true

  const { provider, model } = resolveModel()
  const baseUrl = resolveBaseUrl(provider, args)
  const apiKey = resolveApiKey(provider, args)
  const llm = await createLLM(provider, model, baseUrl, apiKey)
  const scraper = new LLMScraper(llm)

  const browser = await chromium.launch({ headless: !headful })
  let page

  try {
    page = await browser.newPage()
    page.setDefaultTimeout(timeout)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout })

    const output = Output.object({ schema: jsonSchema(schema) })
    const { data } = await scraper.run(page, output, { format })

    console.log(JSON.stringify(data, null, 2))
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`Error: ${message}`)
    process.exit(1)
  } finally {
    if (page) await page.close().catch(() => {})
    await browser.close().catch(() => {})
  }
}

main().catch((err) => {
  console.error(`Fatal: ${err instanceof Error ? err.message : String(err)}`)
  process.exit(1)
})
