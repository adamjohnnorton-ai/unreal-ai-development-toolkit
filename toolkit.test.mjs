import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inspect, handoff } from './toolkit.mjs'

const record = { task: 'Spawn', revision: '123abcd', evidence: 'Spawned in editor', next: 'Test package' }
test('matching checkpoint', () => assert.deepEqual(handoff(record, '123abcd00', false).warnings, []))
test('revision and local changes are independent', () =>
  assert.equal(handoff(record, '234abcd00', true).warnings.length, 2))
test('blank evidence is rejected', () =>
  assert.throws(() => handoff({ ...record, evidence: ' ' }, '123abcd', false), /evidence/))
test('rejects ambiguous short IDs', () =>
  assert.throws(() => handoff({ ...record, revision: '123' }, '123abcd', false), /commit ID/))
test('malformed plugin list', () => assert.throws(() =>
  inspect({ FileVersion: 3, Plugins: {} }, '.'), /array/))
test('Blueprint projects can omit Source', t => {
  const root = mkdtempSync(join(tmpdir(), 'toolkit-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  mkdirSync(join(root, 'Content'))
  mkdirSync(join(root, 'Config'))
  writeFileSync(join(root, 'Config', 'DefaultEngine.ini'), '')
  const project = { FileVersion: 3 }
  assert.deepEqual(inspect(project, root).warnings, [])
  project.Modules = [{ Name: 'Demo' }]
  assert.match(inspect(project, root).warnings[0], /Source/)
  project.Plugins = [{ Name: 'Example', Enabled: true }, { Name: 'example', Enabled: false }]
  assert.match(inspect(project, root).warnings.join(' '), /Repeated/)
})
