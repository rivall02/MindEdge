import { useState } from 'react'
import { Download, KeyRound, ShieldCheck } from 'lucide-react'
import type { ProjectReport } from '@mindedge/contracts'
import {
  decryptEnvelope,
  exportRecoveryKeyMaterial,
  generateRecoveryKey,
  parseRecoveryKey,
  RecoveryKeyError,
} from '@mindedge/crypto'
import { AccountClient, AccountClientError, type AccountSession } from '../data/account-client'
import type { PairedEndpoint } from '../data/pairing-client'
import { isProjectReport, RelayClient, RelayClientError } from '../data/relay-client'
import { translate, type Language } from '../i18n'

interface RecoveryKeyPanelProps {
  language: Language
  session: AccountSession
  endpoint?: PairedEndpoint
  onRecovered(reports: ProjectReport[]): void
}

export function RecoveryKeyPanel({ language, session, endpoint, onRecovered }: RecoveryKeyPanelProps) {
  const t = (value: string) => translate(language, value)
  const [code, setCode] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [importedCode, setImportedCode] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const createKey = async () => {
    const generated = await generateRecoveryKey()
    setCode(generated.recoveryCode)
    setConfirmation('')
    setStatus(null)
  }

  const downloadKey = () => {
    if (!code) return
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([`${code}\n`], { type: 'text/plain' }))
    link.download = `mindedge-recovery-key-${session.accountId}.txt`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const activateKey = async () => {
    if (!endpoint) return
    if (confirmation.trim() !== code) {
      setStatus('The confirmation does not match the recovery key.')
      return
    }
    setBusy(true)
    try {
      const rawKey = await parseRecoveryKey(code)
      const client = new RelayClient({
        baseUrl: endpoint.relayUrl,
        endpointToken: endpoint.clientToken,
        endpointId: endpoint.clientEndpointId,
        deviceEndpointId: endpoint.deviceEndpointId,
        envelopeKey: endpoint.envelopeKey,
      })
      await client.enrollRecoveryKey(session.accountId, exportRecoveryKeyMaterial(rawKey))
      rawKey.fill(0)
      setStatus('Recovery key sent securely. Run the connector once to activate protected report copies.')
    } catch (error) {
      setStatus(error instanceof RecoveryKeyError || error instanceof RelayClientError ? error.message : 'Recovery key setup failed.')
    } finally { setBusy(false) }
  }

  const recoverHistory = async () => {
    setBusy(true)
    try {
      const rawKey = await parseRecoveryKey(importedCode)
      const envelopes = await new AccountClient(session.relayUrl).loadRecoveryHistory(session)
      const recovered: ProjectReport[] = []
      for (const envelope of envelopes) {
        try {
          const report = await decryptEnvelope<unknown>(envelope, rawKey)
          if (isProjectReport(report) && report.account_id === session.accountId) recovered.push(report)
        } catch { /* A wrong or older key cannot reveal this ciphertext. */ }
      }
      rawKey.fill(0)
      recovered.sort((left, right) => right.generated_at.localeCompare(left.generated_at))
      if (!recovered.length) throw new RecoveryKeyError('No report could be opened. Check the key or send a new protected report first.')
      onRecovered(recovered)
      setStatus(`Recovered ${recovered.length} encrypted report(s).`)
    } catch (error) {
      setStatus(error instanceof RecoveryKeyError || error instanceof AccountClientError ? error.message : 'Encrypted history recovery failed.')
    } finally { setBusy(false) }
  }

  return (
    <section className="glass-card recovery-card reveal" aria-labelledby="recovery-heading">
      <span className="glass-reflection" aria-hidden="true" />
      <div className="section-heading">
        <h2 id="recovery-heading">{t(endpoint ? 'Protect report history' : 'Recover report history')}</h2>
        <span><ShieldCheck aria-hidden="true" />{t('Only you keep the key')}</span>
      </div>
      <p>{t(endpoint ? 'Create one recovery key, save it outside MindEdge, then verify it. Email recovery alone cannot open old encrypted reports.' : 'Enter the recovery key you saved earlier. MindEdge will decrypt matching reports on this device only.')}</p>

      {endpoint && (!code ? (
        <button className="secondary-button recovery-action" type="button" onClick={() => void createKey()} disabled={busy}>
          <KeyRound aria-hidden="true" />{t('Create recovery key')}
        </button>
      ) : (
        <div className="recovery-flow">
          <label htmlFor="recovery-code">{t('Your recovery key')}</label>
          <textarea id="recovery-code" className="recovery-code" value={code} readOnly rows={3} />
          <button className="secondary-button recovery-action" type="button" onClick={downloadKey}>
            <Download aria-hidden="true" />{t('Download key file')}
          </button>
          <label htmlFor="recovery-confirm">{t('Paste the saved key to verify it')}</label>
          <textarea id="recovery-confirm" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} rows={3} />
          <button className="primary-button" type="button" disabled={busy || !confirmation.trim()} onClick={() => void activateKey()}>
            {busy ? t('Verifying key') : t('Verify and activate')}
          </button>
        </div>
      ))}

      <details className="recovery-import">
        <summary>{t('Open history with an existing key')}</summary>
        <p>{t('Use this after account recovery or when signing in on a replacement device.')}</p>
        <label htmlFor="recovery-import-key">{t('Recovery key')}</label>
        <textarea id="recovery-import-key" value={importedCode} onChange={(event) => setImportedCode(event.target.value)} rows={3} />
        <button className="secondary-button recovery-action" type="button" disabled={busy || !importedCode.trim()} onClick={() => void recoverHistory()}>
          {t('Recover encrypted reports')}
        </button>
      </details>
      <p className="recovery-warning">{t('If every trusted device and this key are lost, old encrypted reports cannot be recovered.')}</p>
      {status && <p className="delivery-state" role="status">{t(status)}</p>}
    </section>
  )
}
