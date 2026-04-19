# LLM Scraper — Installation for Hermes Agent

Self-contained installation package. Every file needed is in this directory.

## What This Is

CLI tool that extracts structured data from web pages using LLM + Playwright browser.
Hermes Agent calls it via `terminal` tool, passes JSON Schema, gets typed JSON back.

## Installation Steps

### 1. Check Node.js

```bash
node --version   # must be 18+
```

If missing, install via system package manager or nvm.

### 2. Set Install Directory

```bash
INSTALL_DIR="$HOME/.local/share/llm-scraper"
```

### 3. Copy Files

Copy everything from this directory to the install location:

```bash
cp -r <this-directory>/src "$INSTALL_DIR/src"
cp <this-directory>/package.json "$INSTALL_DIR/package.json"
cp <this-directory>/tsconfig.json "$INSTALL_DIR/tsconfig.json"
```

Replace `<this-directory>` with the actual path to this `hermes-integration` folder.

### 4. Install Dependencies

```bash
cd "$INSTALL_DIR"
npm install
```

Optional providers (install only what you need):
```bash
npm install @ai-sdk/anthropic   # anthropic, anthropic-compat
npm install @ai-sdk/google       # google
```

### 5. Build

```bash
cd "$INSTALL_DIR"
npm run build
```

Verify:
```bash
node "$INSTALL_DIR/dist/cli.js" --help
```

### 6. Install Playwright Browser

```bash
npx playwright install chromium
```

### 7. Add to PATH

```bash
mkdir -p "$HOME/.local/bin"
ln -sf "$INSTALL_DIR/dist/cli.js" "$HOME/.local/bin/llm-scraper"
export PATH="$HOME/.local/bin:$PATH"
```

To persist, add the `export PATH` line to `~/.bashrc` or `~/.zshrc`.

Verify:
```bash
llm-scraper --help
```

### 8. Install Hermes Skill

```bash
mkdir -p "$HOME/.hermes/skills/web-scraping"
cp <this-directory>/skill/web-scraping/SKILL.md "$HOME/.hermes/skills/web-scraping/SKILL.md"
```

### 9. Configure API Keys

Add at least one to `~/.hermes/.env`:

```
OPENAI_API_KEY=sk-...
```

Other options: `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, `OPENROUTER_API_KEY`.

For custom endpoints, also set `OPENAI_BASE_URL` or `LLM_SCRAPER_BASE_URL`.

### 10. Test

```bash
llm-scraper https://example.com \
  --schema '{"type":"object","properties":{"h1":{"type":"string"}},"required":["h1"]}'
```

Expected: `{"h1":"Example Domain"}`

## Troubleshooting

| Problem | Fix |
|---|---|
| `llm-scraper: command not found` | Step 7 — check symlink, check PATH |
| `No LLM provider configured` | Step 9 — set API key |
| `Cannot find module '@ai-sdk/anthropic'` | Step 4 — `npm install @ai-sdk/anthropic` |
| Playwright missing browser | Step 6 — `npx playwright install chromium` |
| Timeout | Add `--timeout 120` |
| Bad LLM output | Simplify schema, add `description` fields, try `--format markdown` |
