# hermes-llm-scraper

Structured web extraction for Hermes Agent: open a page in Playwright, preprocess it, send it to an LLM with a JSON Schema, and return typed JSON.

**Current version:** `2.1.0`

## What's new in 2.1.0

- fixed the CLI install path so `llm-scraper` works from `PATH`
- `--help` now exits successfully
- replaced remote Readability loading with local `@mozilla/readability` + `jsdom`
- fixed runtime dependency classification for packaging
- added smoke tests for CLI, preprocessing, and provider config
- aligned README, INSTALL, and Hermes skill docs with actual behavior

## What this is good at

Use it when you already know the target URL and want **schema-shaped output** from a page that may need a real browser.

Good fit:
- JS-rendered pages
- one-shot extraction into JSON
- quick article/product/list parsing
- provider-flexible local CLI usage from Hermes `terminal`

Bad fit:
- crawling many pages
- login/form workflows
- pagination/orchestration
- anti-bot/session-heavy scraping
- cases where `web_extract` or normal browser automation is enough

## How it works

1. Open the URL in Playwright Chromium
2. Convert the page to one of: `html`, `markdown`, `text`, `raw_html`, `image`
3. Pass the content plus your JSON Schema to an LLM
4. Print structured JSON to stdout

## Quick start

```bash
git clone https://github.com/perejaslav/hermes-llm-scraper.git
cd hermes-llm-scraper
npm install
npm run build
npx playwright install chromium

mkdir -p "$HOME/.local/bin"
ln -sf "$PWD/dist/cli.js" "$HOME/.local/bin/llm-scraper"
export PATH="$HOME/.local/bin:$PATH"

llm-scraper --help
```

On minimal Linux systems, if Playwright browser install fails, try:

```bash
npx playwright install --with-deps chromium
```

For a fuller walkthrough, see [INSTALL.md](./INSTALL.md).

## CLI usage

```bash
llm-scraper <url> --schema '<json-schema>' [options]
```

| Argument | Required | Description |
|---|---|---|
| `--schema <json>` | Yes* | JSON Schema inline |
| `--schema-file <path>` | Yes* | JSON Schema from file |
| `--format` | No | `html` (default), `markdown`, `text`, `raw_html`, `image` |
| `--model <provider:model>` | No | Provider and model, e.g. `openai:gpt-4o-mini` |
| `--base-url <url>` | No | Custom API endpoint |
| `--api-key <key>` | No | API key override |
| `--timeout <sec>` | No | Default 60 |
| `--headful` | No | Show browser window |

*One of `--schema` or `--schema-file` is required.

## Providers

| Provider | Env Key | Custom Base URL |
|---|---|---|
| `openai` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| `google` | `GOOGLE_API_KEY` | — |
| `openrouter` | `OPENROUTER_API_KEY` | — |
| `openai-compat` | Any | `--base-url` required |
| `anthropic-compat` | Any | `--base-url` required |

If `--model` is omitted, the CLI auto-detects a provider from available env vars.

## Examples

```bash
llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'

llm-scraper https://news.ycombinator.com \
  --schema-file schema.json \
  --format markdown \
  --model openai:gpt-4o-mini

llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"title":{"type":"string"}}}' \
  --model openai-compat:llama3 \
  --base-url http://localhost:11434/v1
```

## Format guide

| Format | Best for | Notes |
|---|---|---|
| `html` | Default structured extraction | Removes obvious noise such as scripts/styles and some layout chrome |
| `markdown` | Articles/docs/blog posts | HTML body converted with Turndown |
| `text` | Readability-style text extraction | Uses local `@mozilla/readability`, no CDN fetch |
| `raw_html` | Full DOM access | No cleanup |
| `image` | Visual extraction | Requires a multimodal model |

## Build and test

```bash
npm install
npm run build
npm test
```

## Project layout

```text
├── INSTALL.md
├── README.md
├── LICENSE
├── package.json
├── tsconfig.json
├── src/
│   ├── cli.ts
│   ├── index.ts
│   ├── models.ts
│   ├── preprocess.ts
│   └── cleanup.ts
├── tests/
│   ├── cli.test.ts
│   └── preprocess.test.ts
└── skill/
    └── web-scraping/
        └── SKILL.md
```

## Notes and tradeoffs

- This tool is LLM-based, so output still needs validation.
- `additionalProperties: false` and `description` fields in your schema help a lot.
- `image` mode is slower and needs a multimodal model.
- `html` cleanup is intentionally biased toward content extraction, not faithful DOM preservation.

## Runtime dependencies

- `ai`
- `@ai-sdk/openai`
- `playwright`
- `turndown`
- `@mozilla/readability`
- `jsdom`

Optional providers:
- `@ai-sdk/anthropic`
- `@ai-sdk/google`

Node.js: 18+
