import { readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

// A checkpoint records evidence for one revision. Keep evidence and next steps separate.
export function handoff(record, head, dirty) {
  for (const key of ['task', 'revision', 'evidence', 'next']) {
    if (typeof record?.[key] !== 'string' || !record[key].trim())
      throw new Error('Missing or blank field: ' + key)
  }
  if (!/^[a-f0-9]{7,40}$/i.test(record.revision))
    throw new Error('Use a Git commit ID of 7 to 40 hex digits')
  const warnings = []
  if (!head.startsWith(record.revision.toLowerCase())) warnings.push('HEAD differs from checkpoint')
  if (dirty) warnings.push('Working tree has changes')
  return { ...record, head, warnings }
}

// Inspect project declarations without launching Unreal or loading plugins.
export function inspect(project, root) {
  if (!Number.isInteger(project?.FileVersion) || project.FileVersion < 1)
    throw new Error('Expected a positive integer FileVersion')
  const warnings = []
  const lists = {}
  for (const field of ['Modules', 'Plugins']) {
    const entries = project[field] === undefined ? [] : project[field]
    if (!Array.isArray(entries)) throw new Error(field + ' must be an array')
    const seen = new Set()
    lists[field] = entries.map(entry => {
      if (typeof entry?.Name !== 'string' || !entry.Name.trim())
        throw new Error('Missing Name in ' + field)
      const key = entry.Name.toLowerCase()
      if (seen.has(key)) warnings.push('Repeated name in ' + field + ': ' + entry.Name)
      seen.add(key)
      if (field === 'Plugins' && typeof entry.Enabled !== 'boolean')
        warnings.push('Check Enabled flag for ' + entry.Name)
      return field === 'Plugins' ? { name: entry.Name, enabled: entry.Enabled } : entry.Name
    })
  }
  for (const path of ['Content', 'Config/DefaultEngine.ini', ...(lists.Modules.length ? ['Source'] : [])])
    if (!existsSync(resolve(root, path))) warnings.push('Missing conventional path: ' + path)
  return { engine: project.EngineAssociation || 'unspecified', ...lists, warnings }
}

function run(command, file) {
  if (!file || !['resume', 'inspect'].includes(command))
    throw new Error('Usage: node toolkit.mjs resume checkpoint.json | inspect Game.uproject')
  const root = dirname(resolve(file))
  const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  if (command === 'inspect') return inspect(data, root)
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  return handoff(data, git('rev-parse', 'HEAD'), Boolean(git('status', '--porcelain')))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const report = run(...process.argv.slice(2))
    console.log(JSON.stringify(report, null, 2))
    if (report.warnings.length) process.exitCode = 1
  } catch (error) {
    console.error(error.message)
    process.exitCode = 2
  }
}
