import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { chromium, type Browser } from 'playwright'
import { preprocess } from '../src/preprocess.js'

let browser: Browser

beforeAll(async () => {
  browser = await chromium.launch({ headless: true })
}, 60_000)

afterAll(async () => {
  await browser.close()
})

describe('preprocess', () => {
  test('html mode removes script tags', async () => {
    const page = await browser.newPage()
    await page.setContent('<html><body><script>window.bad = true</script><main><h1>Hello</h1></main></body></html>')

    const result = await preprocess(page, { format: 'html' })

    expect(result.content).toContain('<h1>Hello</h1>')
    expect(result.content).not.toContain('<script>')

    await page.close()
  })

  test('text mode works without fetching remote readability code', async () => {
    const page = await browser.newPage()
    await page.route('https://cdn.skypack.dev/**', async (route) => {
      await route.abort()
    })
    await page.setContent('<html><body><article><h1>Article title</h1><p>Important body text.</p></article></body></html>')

    const result = await preprocess(page, { format: 'text' })

    expect(result.content).toContain('Article title')
    expect(result.content).toContain('Important body text.')

    await page.close()
  })
})
