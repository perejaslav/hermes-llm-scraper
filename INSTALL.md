# LLM Scraper — installation for Hermes Agent

This repo provides a small CLI plus a Hermes skill wrapper. The supported installation path is:

1. clone or copy the repo
2. `npm install`
3. `npm run build`
4. install Playwright Chromium
5. expose `dist/cli.js` on your `PATH`
6. copy the Hermes skill if you want the reusable skill entry

## 1. Prerequisites

```bash
node --version   # must be 18+
npm --version
```

If Node is missing, install it with your package manager or `nvm`.

## 2. Clone the repo

```bash
git clone https://github.com/perejaslav/hermes-llm-scraper.git
cd hermes-llm-scraper
```

If you already have a local copy, `cd` into that directory instead.

## 3. Install dependencies

```bash
npm install
```

Optional providers:

```bash
npm install @ai-sdk/anthropic   # for anthropic / anthropic-compat
npm install @ai-sdk/google      # for google
```

## 4. Build the CLI

```bash
npm run build
```

Verify the built entrypoint:

```bash
node dist/cli.js --help
./dist/cli.js --help
```

Both commands should print help and exit successfully.

## 5. Install Playwright browser

```bash
npx playwright install chromium
```

If Chromium install fails on a minimal Linux machine, try:

```bash
npx playwright install --with-deps chromium
```

## 6. Add the CLI to PATH

```bash
mkdir -p "$HOME/.local/bin"
ln -sf "$PWD/dist/cli.js" "$HOME/.local/bin/llm-scraper"
export PATH="$HOME/.local/bin:$PATH"
```

Persist the PATH update by adding the `export PATH=...` line to `~/.bashrc`, `~/.zshrc`, or your shell profile.

Verify:

```bash
llm-scraper --help
```

## 7. Install the Hermes skill (optional)

```bash
mkdir -p "$HOME/.hermes/skills/web-scraping"
cp skill/web-scraping/SKILL.md "$HOME/.hermes/skills/web-scraping/SKILL.md"
```

## 8. Configure API keys

Add at least one provider key to `~/.hermes/.env` or your shell environment:

```dotenv
OPENAI_API_KEY=***
```

Other supported keys:
- `ANTHROPIC_API_KEY`
- `GOOGLE_API_KEY`
- `OPENROUTER_API_KEY`

Optional base URLs:
- `OPENAI_BASE_URL`
- `ANTHROPIC_BASE_URL`
- `LLM_SCRAPER_BASE_URL`

## 9. Smoke test

```bash
llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'
```

Expected output shape:

```json
{
  "h1": "Example Domain"
}
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `llm-scraper: command not found` | Check the symlink and your `PATH` |
| `Permission denied` | Re-run `npm run build`, then verify `dist/cli.js` is executable |
| `No LLM provider configured` | Set `--model` explicitly or add a provider API key |
| `Cannot find module '@ai-sdk/anthropic'` | `npm install @ai-sdk/anthropic` |
| `Cannot find module '@ai-sdk/google'` | `npm install @ai-sdk/google` |
| Playwright browser missing | `npx playwright install chromium` |
| Chromium system deps missing | `npx playwright install --with-deps chromium` |
| Timeout on large pages | Add `--timeout 120` or higher |
| Output shape is bad | Simplify the schema, add `description` fields, or try `--format markdown` |

## Notes

- This is a **single-page structured extractor**, not a crawler.
- For simple text/markdown extraction, Hermes `web_extract` is usually cheaper and faster.
- For multi-step site interaction, use Hermes browser tools instead of this CLI.
