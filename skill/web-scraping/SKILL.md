---
name: web-scraping
description: Extract structured data from any web page using LLM-powered browser scraping
metadata:
  hermes:
    tags: [web, scraping, data-extraction, research]
    category: research
required_environment_variables:
  - name: OPENAI_API_KEY
    prompt: OpenAI API key
    help: Get a key from https://platform.openai.com/api-keys
    required_for: default OpenAI provider
---

# Web Scraping with LLM

Extract structured data from web pages using Playwright browser + LLM. Call `llm-scraper` via `terminal`.

## When to Use

- Need structured data from a web page (tables, lists, products, articles)
- Page content requires LLM understanding (JS-rendered, complex layouts)
- `web_extract` is not enough — you need the LLM to interpret and structure the content

Do NOT use for simple text extraction (`web_extract` is faster) or API calls (`execute_code` with httpx).

## Quick Reference

```bash
llm-scraper <url> --schema '<json-schema>' [--format html] [--model openai:gpt-4o-mini] [--timeout 60]
```

Arguments:
- `--schema <json>` — JSON Schema inline (required)
- `--schema-file <path>` — JSON Schema from file (alternative to --schema)
- `--format html|markdown|text|raw_html|image` — content format (default: html)
- `--model <provider:model>` — LLM provider (default: auto-detect from env)
- `--base-url <url>` — custom API endpoint (for self-hosted / proxy)
- `--api-key <key>` — API key override
- `--timeout <sec>` — timeout (default: 60)

## Providers

| Provider | Env Key | Custom Endpoint |
|---|---|---|
| `openai` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| `google` | `GOOGLE_API_KEY` | — |
| `openrouter` | `OPENROUTER_API_KEY` | — |
| `openai-compat` | Any | `--base-url` required |
| `anthropic-compat` | Any | `--base-url` required |

## Examples

Minimal:
```bash
llm-scraper https://example.com --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'
```

Complex schema from file:
```bash
cat > /tmp/schema.json << 'EOF'
{
  "type": "object",
  "properties": {
    "articles": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "title": { "type": "string" },
          "author": { "type": "string" },
          "date": { "type": "string" }
        },
        "required": ["title"]
      },
      "maxItems": 10
    }
  },
  "required": ["articles"],
  "additionalProperties": false
}
EOF
llm-scraper https://news.ycombinator.com --schema-file /tmp/schema.json
```

Self-hosted model (Ollama, vLLM, etc.):
```bash
llm-scraper https://example.com --schema '{"type":"object","properties":{"h1":{"type":"string"}}}' \
  --model openai-compat:llama3 --base-url http://localhost:11434/v1
```

## Format Guide

| Format | Best For |
|---|---|
| `html` | Most pages (default). Strips scripts, styles, nav, footers |
| `markdown` | Articles, docs, blog posts |
| `text` | Long-form reading (Readability.js) |
| `raw_html` | Full DOM, no cleanup |
| `image` | Screenshots (requires multimodal model) |

## Schema Tips

- Add `description` fields to guide extraction
- Use `additionalProperties: false` to prevent hallucinated fields
- Use `maxItems` on arrays to cap output size
- Use `enum` for known value sets

## Pitfalls

- **Timeout**: large pages may need `--timeout 120`
- **Hallucination**: validate output, use `additionalProperties: false`
- **Image format**: requires multimodal model (`gpt-4o`, `claude-3-5-sonnet`)
- **Rate limiting**: add delays between multi-page scraping
