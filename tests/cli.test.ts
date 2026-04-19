import { describe, expect, test, beforeAll } from 'vitest'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const repoRoot = path.resolve(import.meta.dirname, '..')
const cliPath = path.join(repoRoot, 'dist', 'cli.js')

function runCli(args: string[]) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: {
      ...process.env,
    },
  })
}

beforeAll(() => {
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: process.env,
  })

  expect(build.status).toBe(0)
}, 60_000)

describe('cli help and validation', () => {
  test('help exits successfully', () => {
    const result = runCli(['--help'])

    expect(result.status).toBe(0)
    expect(result.stderr).toContain('Usage:')
  })

  test('missing url exits with an error', () => {
    const result = runCli([])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Error: URL is required')
  })

  test('invalid schema exits with an error', () => {
    const result = runCli(['https://example.com', '--schema', '{bad json}'])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Error: Invalid JSON Schema')
  })

  test('invalid format exits with an error before browser work starts', () => {
    const result = runCli([
      'https://example.com',
      '--schema',
      '{"type":"object","properties":{"h1":{"type":"string"}}}',
      '--format',
      'pdf',
    ])

    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('Error: --format must be one of: html, markdown, text, image, raw_html')
  })
})
