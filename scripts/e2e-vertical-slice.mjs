import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { AccountService, createRelayServer, EndpointAuthenticator, InMemoryRelayStore, PairingService } from '../apps/relay/dist/index.js'
import { decryptEnvelope, derivePairingEnvelopeKey, encryptEnvelope, generatePairingKeyPair } from '../packages/crypto/dist/index.js'

const workspace = resolve(fileURLToPath(new URL('..', import.meta.url)))
const scratchDirectory = join(workspace, '.mindedge')
await mkdir(scratchDirectory, { recursive: true })
const stateDirectory = await mkdtemp(join(scratchDirectory, 'e2e-state-'))
const projectDirectory = await mkdtemp(join(scratchDirectory, 'e2e-project-'))
await setupGitProject(projectDirectory)
const authenticator = new EndpointAuthenticator()
const accounts = new AccountService(undefined, (accountId) => authenticator.revokeAccount(accountId))
const pairing = new PairingService(authenticator)
let verificationToken
const server = createRelayServer({
  store: new InMemoryRelayStore(), authenticator, accounts, pairing,
  tokenDelivery: { sendVerification: (_email, token) => { verificationToken = token }, sendRecovery: () => undefined },
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const baseUrl = `http://127.0.0.1:${server.address().port}`

try {
  console.log('E2E: account')
  await post('/v1/accounts', { email: 'e2e@mindedge.local', password: 'e2e-password-strong-123' }, undefined, 201)
  await post('/v1/accounts/verify', { token: verificationToken }, undefined, 204)
  const login = await post('/v1/sessions', { email: 'e2e@mindedge.local', password: 'e2e-password-strong-123' })

  console.log('E2E: pairing')
  const started = await connector('pair-start', baseUrl)
  const code = new URL(started.pairing_code)
  const pairingId = code.searchParams.get('id')
  const secret = code.searchParams.get('secret')
  const clientKeys = await generatePairingKeyPair()
  const claim = await post('/v1/pairing/claim', {
    pairing_id: pairingId, secret, client_public_key: clientKeys.publicKey,
  }, login.session_token)
  await connector('pair-confirm')
  const completion = await post('/v1/pairing/client-complete', { pairing_id: pairingId }, login.session_token)
  const envelopeKey = await derivePairingEnvelopeKey(clientKeys.privateKey, claim.devicePublicKey, {
    pairingId, deviceEndpointId: claim.deviceEndpointId, clientEndpointId: completion.clientEndpointId,
  })

  console.log('E2E: project and report')
  await connector('register-project', 'mindedge-e2e', projectDirectory)
  const testAgent = join(workspace, 'apps', 'windows-connector', 'tests', 'MindEdge.Connector.TestAgent', 'bin', 'Debug', 'net10.0', 'MindEdge.Connector.TestAgent.exe')
  await connector('configure-adapter', 'mindedge-e2e', 'adapter_e2e_agent', testAgent)
  const reportStartedAt = performance.now()
  await connector('send-report', 'mindedge-e2e')
  let reports = await readReports(completion.clientToken, envelopeKey)
  const localReportLatencyMs = Math.round(performance.now() - reportStartedAt)
  assert.ok(localReportLatencyMs < 30_000, `Local report delivery exceeded 30 seconds: ${localReportLatencyMs} ms`)
  console.log(`E2E: local encrypted report delivery ${localReportLatencyMs} ms`)
  assert.equal(reports.some((report) => report.project_id === 'mindedge-e2e'), true)
  assert.equal(reports.some((report) => report.adapter_id === 'adapter_e2e_agent'), true)

  const taskId = 'task_e2e_process'
  const idempotencyKey = 'idempotency_e2e_000000000001'
  console.log('E2E: agent start approval boundary')
  await sendInstruction({
    instructionId: 'instruction_e2e_unapproved', taskId, capability: 'send_instruction', text: '120',
    risk: 'medium', idempotencyKey: 'idempotency_e2e_unapproved_00001',
  }, completion, claim, login, envelopeKey)
  const unapprovedResult = await connector('poll-once')
  assert.equal(unapprovedResult.some((result) => result.status === 'requires_approval'), true)
  const startInstructionId = 'instruction_e2e_start'
  const startExpiresAt = new Date(Date.now() + 5 * 60_000).toISOString()
  await sendPayload({
    contract_kind: 'approval_decision', protocol_version: '1.0', approval_id: 'approval_e2e_start',
    action_id: startInstructionId, ...targetFields(claim, login, taskId),
    decision: 'approved', step_up_method: 'biometric_or_pin',
    decided_at: new Date().toISOString(), expires_at: startExpiresAt,
  }, 'approval', completion, envelopeKey, startExpiresAt)
  await sendInstruction({
    instructionId: startInstructionId, taskId, capability: 'start_task', text: '120',
    risk: 'high', idempotencyKey, expiresAt: startExpiresAt,
  }, completion, claim, login, envelopeKey)
  const startResult = await connector('poll-once')
  assert.equal(startResult.some((result) => result.status === 'executed' && result.process_id > 0), true)

  console.log('E2E: idempotency')
  await sendInstruction({
    instructionId: 'instruction_e2e_duplicate', taskId, capability: 'start_task', text: '120',
    risk: 'high', idempotencyKey,
  }, completion, claim, login, envelopeKey)
  const duplicateResult = await connector('poll-once')
  assert.equal(duplicateResult.some((result) => result.status === 'duplicate_ignored'), true)

  console.log('E2E: emergency stop')
  const stopInstructionId = 'instruction_e2e_stop'
  const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString()
  const target = targetFields(claim, login, taskId)
  await sendPayload({
    contract_kind: 'approval_decision', protocol_version: '1.0', approval_id: 'approval_e2e_stop',
    action_id: stopInstructionId, ...target, decision: 'approved', step_up_method: 'biometric_or_pin',
    decided_at: new Date().toISOString(), expires_at: expiresAt,
  }, 'approval', completion, envelopeKey, expiresAt)
  await sendInstruction({
    instructionId: stopInstructionId, taskId, capability: 'force_stop_fallback',
    text: 'Emergency stop validation process.', risk: 'high', idempotencyKey: 'idempotency_e2e_stop_000000001', expiresAt,
  }, completion, claim, login, envelopeKey)
  const stopResult = await connector('poll-once')
  assert.equal(stopResult.some((result) => result.status === 'executed' && result.detail.includes('stopped')), true)

  reports = await readReports(completion.clientToken, envelopeKey)
  assert.equal(reports.some((report) => report.completed_work.some((item) => item.includes(stopInstructionId))), true)
  const relayInbox = await getMessages(completion.clientToken)
  assert.equal(JSON.stringify(relayInbox).includes('Emergency stop validation process'), false)
  console.log('PASS: cross-runtime encrypted pairing, report, instruction, idempotency, and emergency stop')
} finally {
  server.close()
  await once(server, 'close')
  await rm(stateDirectory, { recursive: true, force: true })
  await rm(projectDirectory, { recursive: true, force: true })
}

function connector(...args) {
  const dll = join(workspace, 'apps', 'windows-connector', 'src', 'MindEdge.Connector', 'bin', 'Debug', 'net10.0', 'MindEdge.Connector.dll')
  const bundledDotnet = join(workspace, '.dotnet', 'dotnet.exe')
  const dotnet = existsSync(bundledDotnet) ? bundledDotnet : 'dotnet'
  return new Promise((resolveCall, rejectCall) => {
    const child = spawn(dotnet, [dll, ...args], {
      cwd: workspace, env: { ...process.env, MINDEDGE_STATE_DIR: stateDirectory }, windowsHide: true,
    })
    let stdout = ''
    let stderr = ''
    child.stdout.setEncoding('utf8').on('data', (chunk) => { stdout += chunk })
    child.stderr.setEncoding('utf8').on('data', (chunk) => { stderr += chunk })
    const timer = setTimeout(() => child.kill(), 30_000)
    child.on('error', rejectCall)
    child.on('exit', (code) => {
      clearTimeout(timer)
      if (code !== 0) { rejectCall(new Error(`Connector failed (${args[0]}): ${stderr || stdout}`)); return }
      const output = stdout.trim()
      try { resolveCall(output ? JSON.parse(output) : null) }
      catch (error) { rejectCall(new Error(`Connector returned invalid JSON (${args[0]}): ${output}`, { cause: error })) }
    })
  })
}

async function post(path, body, token, expected = 200) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  assert.equal(response.status, expected, `${path}: ${text}`)
  return text ? JSON.parse(text) : null
}

function targetFields(claim, login, taskId) {
  return {
    account_id: login.account_id, device_id: claim.deviceEndpointId, project_id: 'mindedge-e2e',
    agent_id: 'agent_e2e', task_id: taskId, adapter_id: 'adapter_e2e_agent',
  }
}

async function sendInstruction(input, completion, claim, login, key) {
  const createdAt = new Date().toISOString()
  const expiresAt = input.expiresAt ?? new Date(Date.now() + 5 * 60_000).toISOString()
  await sendPayload({
    contract_kind: 'instruction', protocol_version: '1.0', instruction_id: input.instructionId,
    ...targetFields(claim, login, input.taskId), instruction_text: input.text,
    requested_capabilities: [input.capability], risk_level: input.risk, idempotency_key: input.idempotencyKey,
    created_at: createdAt, expires_at: expiresAt,
  }, 'instruction', completion, key, expiresAt)
}

async function sendPayload(payload, type, completion, key, expiresAt) {
  const envelope = await encryptEnvelope(payload, {
    sender_endpoint_id: completion.clientEndpointId, recipient_endpoint_id: completion.deviceEndpointId,
    message_type_class: type, created_at: new Date().toISOString(), expires_at: expiresAt,
  }, key)
  await post('/v1/messages', envelope, completion.clientToken, 202)
}

async function getMessages(token) {
  const response = await fetch(`${baseUrl}/v1/messages`, { headers: { authorization: `Bearer ${token}` } })
  assert.equal(response.status, 200)
  return (await response.json()).messages
}

async function readReports(token, key) {
  const messages = await getMessages(token)
  return Promise.all(messages.filter((message) => message.message_type_class === 'report').map((message) => decryptEnvelope(message, key)))
}

async function setupGitProject(directory) {
  await writeFile(join(directory, 'README.md'), '# MindEdge E2E\n')
  for (const args of [
    ['init'], ['config', 'user.email', 'e2e@mindedge.local'], ['config', 'user.name', 'MindEdge E2E'],
    ['add', 'README.md'], ['commit', '-m', 'E2E baseline'],
  ]) {
    const result = spawnSync('git', args, { cwd: directory, encoding: 'utf8', windowsHide: true })
    if (result.status !== 0) throw new Error(`Git fixture failed: ${result.stderr}`)
  }
}
