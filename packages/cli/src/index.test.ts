import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createTestWorkspace } from '@provena/core/test-utils/createTestWorkspace.js'
import { YamlWorkspaceLoader } from '@provena/yaml'

const execFileAsync = promisify(execFile)
const CLI_ENTRY = join(dirname(fileURLToPath(import.meta.url)), 'index.ts')

test('CLI workspace loader loads synthetic test workspace', async () => {
  const ws = await createTestWorkspace({ personName: 'Test CLI Person', title: 'CLI Engineer' })
  try {
    const { profile } = await new YamlWorkspaceLoader().load(ws.rootDir)
    assert.equal(profile.identity.person.name, 'Test CLI Person')
    assert.equal(profile.identity.person.title, 'CLI Engineer')
  } finally {
    ws.cleanup()
  }
})

test('provena validate --json returns structured JSON for valid and invalid workspaces', async () => {
  const ws = await createTestWorkspace({ personName: 'Agent User', title: 'Staff Engineer' })
  try {
    const { stdout } = await execFileAsync(process.execPath, ['--import', 'tsx', CLI_ENTRY, 'validate', ws.rootDir, '--json'])
    const parsed = JSON.parse(stdout)
    assert.equal(parsed.valid, true)
    assert.equal(parsed.workspace, ws.rootDir)
    assert.deepEqual(parsed.errors, [])
  } finally {
    ws.cleanup()
  }

  await assert.rejects(
    async () => {
      await execFileAsync(process.execPath, ['--import', 'tsx', CLI_ENTRY, 'validate', '/tmp/provena-does-not-exist-xyz', '--json'])
    },
    (err: any) => {
      const parsed = JSON.parse(err.stdout)
      assert.equal(parsed.valid, false)
      assert.ok(Array.isArray(parsed.errors) && parsed.errors.length > 0)
      return true
    },
  )
})

test('provena evaluate --jd --json runs deterministic Protocol v1 evaluation', async () => {
  const ws = await createTestWorkspace({ personName: 'Agent User', title: 'Staff Engineer' })
  try {
    const { stdout } = await execFileAsync(process.execPath, [
      '--import',
      'tsx',
      CLI_ENTRY,
      'evaluate',
      ws.rootDir,
      '--jd',
      'Looking for a Staff Engineer experienced in TypeScript, Node.js, and distributed systems architecture.',
      '--json',
    ])
    const parsed = JSON.parse(stdout)
    assert.equal(parsed.workspace, ws.rootDir)
    assert.equal(parsed.source.type, 'text')
    assert.equal(typeof parsed.verdict, 'string')
    assert.ok(parsed.assessment)
    assert.ok(parsed.professionalFit)
    assert.ok(parsed.personalFit)
    assert.ok(parsed.recognitionCoverage)
    assert.ok(parsed.knowledgeVersion)
  } finally {
    ws.cleanup()
  }
})
