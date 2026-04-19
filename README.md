# hermes-llm-scraper

Hermes Agent skill: extract structured data from any web page using LLM + Playwright browser.

## What It Does

Opens a URL in a real browser (Playwright/Chromium), extracts page content, sends it to an LLM with a JSON Schema, and returns typed JSON matching the schema. Called from Hermes Agent's `terminal` tool.

## Quick Install

```bash
git clone https://github.com/perejaslav/hermes-llm-scraper.git /tmp/hermes-llm-scraper
```

Then follow `INSTALL.md` step by step (10 steps: copy files, npm install, build, Playwright, symlink, skill, API key, test).

## CLI Usage

```bash
llm-scraper <url> --schema '<json-schema>' [options]
```

| Argument | Required | Description |
|---|---|---|
| `--schema <json>` | Yes* | JSON Schema inline |
| `--schema-file <path>` | Yes* | JSON Schema from file |
| `--format` | No | `html` (default), `markdown`, `text`, `raw_html`, `image` |
| `--model <p:m>` | No | Provider and model, e.g. `openai:gpt-4o-mini` |
| `--base-url <url>` | No | Custom API endpoint |
| `--api-key <key>` | No | API key override |
| `--timeout <sec>` | No | Default 60 |
| `--headful` | No | Show browser window |

*One of `--schema` or `--schema-file` required.

## Providers

| Provider | Env Key | Custom Base URL |
|---|---|---|
| `openai` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| `google` | `GOOGLE_API_KEY` | — |
| `openrouter` | `OPENROUTER_API_KEY` | — |
| `openai-compat` | Any | `--base-url` required |
| `anthropic-compat` | Any | `--base-url` required |

Auto-detects provider from env vars if `--model` not set.

## Examples

```bash
llm-scraper https://example.com --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'

llm-scraper https://news.ycombinator.com --schema-file schema.json --format markdown --model openai:gpt-4o-mini

llm-scraper https://example.com --schema '{"type":"object","properties":{"t":{"type":"string"}}}' \
  --model openai-compat:llama3 --base-url http://localhost:11434/v1
```

## File Structure

```
├── INSTALL.md              # Step-by-step installation guide for agents
├── README.md               # This file
├── package.json            # npm config (ESM, NodeNext)
├── tsconfig.json
├── .prettierrc
├── src/
│   ├── cli.ts              # CLI entrypoint (bin)
│   ├── index.ts            # LLMScraper class
│   ├── models.ts           # AI SDK integration
│   ├── preprocess.ts       # Page content extraction (5 formats)
│   └── cleanup.ts          # DOM cleanup for html format
└── skill/
    └── web-scraping/
        └── SKILL.md        # Hermes skill definition
```

## Build

```bash
npm install
npm run build
npx playwright install chromium
```

## Dependencies

- **Runtime**: `ai` (Vercel AI SDK), `@ai-sdk/openai`, `turndown`, `playwright`
- **Optional**: `@ai-sdk/anthropic`, `@ai-sdk/google` (install separately if needed)
- **Build**: `typescript`
- **Node.js**: 18+
