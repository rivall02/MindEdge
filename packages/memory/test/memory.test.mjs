import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addMemory, approveMemory, containsSecret, correctMemory, createVaultKey, deleteMemory, exportMemories,
  openVault, purgeExpired, retrieveMemories, sealVault, setArchived, MemoryError, VaultError,
} from '../dist/index.js'

const own = { type: 'preference', content: 'Run tests before committing.', purpose: 'Working habit', source: { kind: 'user' } }
const observed = {
  type: 'error', content: 'The build failed because a dependency was missing.', purpose: 'Avoid repeating it',
  source: { kind: 'report', reportId: 'report_1', projectId: 'project_a', reportedAt: '2026-12-01T00:00:00Z' },
  scope: { kind: 'project', id: 'project_a' },
}

test('a suggestion from a report is not retrievable until the user approves it', () => {
  const records = addMemory([], observed)
  assert.equal(records[0].status, 'candidate')
  assert.equal(records[0].confidence, 'low')
  assert.deepEqual(retrieveMemories(records, { kind: 'project', id: 'project_a' }), [])
  const approved = approveMemory(records, records[0].id)
  assert.equal(retrieveMemories(approved, { kind: 'project', id: 'project_a' }).length, 1)
  assert.equal(records[0].status, 'candidate', 'input is not mutated')
})

test('project memory does not leak into another scope, user memory applies everywhere', () => {
  let records = addMemory([], observed)
  records = approveMemory(records, records[0].id)
  records = addMemory(records, own)
  assert.deepEqual(retrieveMemories(records, { kind: 'project', id: 'project_b' }).map((item) => item.type), ['preference'])
  assert.deepEqual(retrieveMemories(records, { kind: 'user' }).map((item) => item.type), ['preference'])
})

test('correction keeps provenance and history; archive hides; delete removes everything', () => {
  let records = addMemory([], own)
  const { id } = records[0]
  records = correctMemory(records, id, 'Run tests and the linter before committing.')
  assert.equal(records[0].corrections[0].previousContent, own.content)
  assert.deepEqual(records[0].source, { kind: 'user' })
  assert.deepEqual(retrieveMemories(setArchived(records, id, true), { kind: 'user' }), [])
  assert.deepEqual(deleteMemory(records, id), [])
  assert.throws(() => correctMemory([], id, 'text'), MemoryError)
})

test('obvious credentials are refused in content, purpose, and corrections', () => {
  for (const secret of ['password: hunter2hunter2', 'sk-abcdefghijklmnopqrstuv', 'postgres://user:pass@host/db', '-----BEGIN PRIVATE KEY-----']) {
    assert.equal(containsSecret(secret), true, secret)
    assert.throws(() => addMemory([], { ...own, content: secret }), { code: 'secret' })
    assert.throws(() => addMemory([], { ...own, purpose: secret }), { code: 'secret' })
  }
  const records = addMemory([], own)
  assert.throws(() => correctMemory(records, records[0].id, 'token=abcdef123456'), { code: 'secret' })
  assert.equal(containsSecret('Remember to rotate the token next week.'), false)
})

test('expired memory is purged and export carries provenance', () => {
  const records = addMemory([], { ...observed, expiresAt: '2000-01-01T00:00:00Z' })
  assert.deepEqual(purgeExpired(records), [])
  const exported = JSON.parse(exportMemories(addMemory([], observed)))
  assert.equal(exported.memories[0].source.reportId, 'report_1')
})

test('vault stores no plaintext and rejects wrong passphrase, other account, and tampering', async () => {
  const key = await createVaultKey('correct horse battery', 'account_a')
  const records = addMemory([], own)
  const sealed = await sealVault(key, records, 1)
  assert.equal(JSON.stringify(sealed).includes('committing'), false)
  assert.deepEqual((await openVault('correct horse battery', 'account_a', sealed)).records, records)
  await assert.rejects(() => openVault('wrong horse battery', 'account_a', sealed), VaultError)
  await assert.rejects(() => openVault('correct horse battery', 'account_b', sealed), VaultError)
  await assert.rejects(() => openVault('correct horse battery', 'account_a', { ...sealed, revision: 2 }), VaultError)
  await assert.rejects(() => openVault('correct horse battery', 'account_a', { ...sealed, kdf: { ...sealed.kdf, iterations: 1 } }), { code: 'unsupported' })
  assert.notEqual((await sealVault(key, records, 1)).iv, sealed.iv)
  await assert.rejects(() => createVaultKey('short', 'account_a'), { code: 'weak_passphrase' })
})
