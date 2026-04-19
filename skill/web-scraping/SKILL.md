---
name: web-scraping
description: Extract structured data from a web page with the llm-scraper CLI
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

# Web scraping with `llm-scraper`

Use `llm-scraper` when you need **structured JSON from one page** and plain `web_extract` is not enough.

## Use this when

- the page needs a real browser
- you want JSON shaped by a schema
- the page content is complex enough that LLM interpretation helps

## Do NOT use this when

- you only need plain text or markdown → use `web_extract`
- you need clicks, logins, scrolling, or form workflows → use Hermes browser tools
- you need multi-page crawling or orchestration → write a script instead
- the target data comes from an API → call the API directly

## Command shape

```bash
llm-scraper <url> --schema '<json-schema>' [--format html] [--model openai:gpt-4o-mini] [--timeout 60]
```

Arguments:
- `--schema <json>` — inline JSON Schema
- `--schema-file <path>` — schema from file
- `--format html|markdown|text|raw_html|image` — content format, default `html`
- `--model <provider:model>` — explicit provider/model
- `--base-url <url>` — custom endpoint for compat providers
- `--api-key <key>` — API key override
- `--timeout <sec>` — request timeout, default `60`

## Providers

| Provider | Env Key | Custom Endpoint |
|---|---|---|
| `openai` | `OPENAI_API_KEY` | `OPENAI_BASE_URL` |
| `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` |
| `google` | `GOOGLE_API_KEY` | — |
| `openrouter` | `OPENROUTER_API_KEY` | — |
| `openai-compat` | Any | `--base-url` required |
| `anthropic-compat` | Any | `--base-url` required |

## Minimal example

```bash
llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'
```

## Schema-file example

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

## Self-hosted model example

```bash
llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"title":{"type":"string"}}}' \
  --model openai-compat:llama3 \
  --base-url http://localhost:11434/v1
```

## Format guide

| Format | Best for |
|---|---|
| `html` | default extraction from noisy pages |
| `markdown` | articles, docs, blog posts |
| `text` | readability-style text extraction |
| `raw_html` | full DOM without cleanup |
| `image` | screenshot-based multimodal extraction |

## Practical advice

- Add `description` fields in your schema when the fields are ambiguous.
- Use `additionalProperties: false` to reduce hallucinated keys.
- Use `maxItems` for arrays.
- Start with `html` or `markdown`; switch to `raw_html` only when needed.

## Pitfalls

- **Hallucination:** validate output before trusting it.
- **Timeouts:** large pages may need `--timeout 120`.
- **Image mode:** requires a multimodal model.
- **This is not a crawler:** it handles one page at a time.
