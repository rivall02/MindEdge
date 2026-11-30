import { type FormEvent, useRef, useState } from 'react'
import { KeyRound, Laptop, Link2, LoaderCircle, ShieldCheck } from 'lucide-react'
import type { AccountSession } from '../data/account-client'
import { PairingClient, PairingClientError, parsePairingPayload, type PairedEndpoint } from '../data/pairing-client'
import { Brand } from './Brand'

interface PairingScreenProps {
  session: AccountSession
  onPaired(endpoint: PairedEndpoint): void
  onSignOut(): void
  onCancel?(): void
}

export function PairingScreen({ session, onPaired, onSignOut, onCancel }: PairingScreenProps) {
  const abortRef = useRef<AbortController | null>(null)
  const [payload, setPayload] = useState('')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setPending(true)
    setMessage(null)
    try {
      onPaired(await new PairingClient(session).pair(parsePairingPayload(payload), controller.signal))
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error instanceof PairingClientError ? error.message : 'Pairing failed unexpectedly. Try again.')
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  const scanImage = async (file: File | undefined) => {
    if (!file) return
    if (!('BarcodeDetector' in window)) {
      setMessage('QR scanning is unavailable in this browser. Paste the pairing code shown below the QR on Windows.')
      return
    }
    try {
      const bitmap = await createImageBitmap(file)
      const codes = await new BarcodeDetector({ formats: ['qr_code'] }).detect(bitmap)
      bitmap.close()
      const value = codes[0]?.rawValue
      if (!value) throw new Error('No QR code found.')
      parsePairingPayload(value)
      setPayload(value)
      setMessage(null)
    } catch {
      setMessage('No valid MindEdge QR code was found in that image. Try again or paste the code manually.')
    }
  }

  return (
    <main className="access-layout pairing-layout">
      <section className="access-context" aria-labelledby="pairing-title">
        <Brand />
        <span className="eyebrow"><ShieldCheck aria-hidden="true" />Verified account</span>
        <h1 id="pairing-title">Connect your first Windows device</h1>
        <p>The code binds this browser and connector with an ephemeral key exchange. MindEdge's relay cannot derive the resulting report key.</p>
        <ol className="pairing-steps">
          <li><span><Laptop aria-hidden="true" /></span><div><strong>Open MindEdge Connector</strong><small>Choose Pair a device on Windows</small></div></li>
          <li><span><KeyRound aria-hidden="true" /></span><div><strong>Copy the one-time code</strong><small>It expires after five minutes</small></div></li>
          <li><span><Link2 aria-hidden="true" /></span><div><strong>Confirm on both screens</strong><small>The connector will show this client identity</small></div></li>
        </ol>
      </section>
      <section className="glass-card access-card pairing-card" aria-labelledby="pairing-form-title">
        <div><h2 id="pairing-form-title">Pair Windows connector</h2><p>Signed in as account {session.accountId.slice(-8)}</p></div>
        <form onSubmit={submit}>
          <label className="scan-qr" htmlFor="pairing-image"><span>Scan QR with camera</span><small>Android, iPhone, or iPad camera image</small></label>
          <input className="sr-only" id="pairing-image" type="file" accept="image/*" capture="environment" onChange={(event) => void scanImage(event.target.files?.[0])} />
          <div className="pairing-divider"><span>or paste code</span></div>
          <label htmlFor="pairing-code">One-time pairing code</label>
          <textarea id="pairing-code" value={payload} onChange={(event) => setPayload(event.target.value)} rows={6} required spellCheck={false} autoCapitalize="none" autoComplete="off" placeholder="Paste the code shown by MindEdge Connector" />
          <small>The code is used once and is never saved in browser storage.</small>
          {pending && <p className="form-message pending" role="status">Waiting for confirmation on Windows. Keep the connector open.</p>}
          {message && <p className="form-message error" role="alert">{message}</p>}
          <button className="primary-button access-submit" type="submit" disabled={pending || !payload.trim()}>
            {pending ? <LoaderCircle className="loading-icon" aria-hidden="true" /> : <Link2 aria-hidden="true" />}
            {pending ? 'Waiting for Windows' : 'Review and pair'}
          </button>
        </form>
        <button className="access-mode" type="button" onClick={() => { abortRef.current?.abort(); onCancel ? onCancel() : onSignOut() }}>{onCancel ? 'Cancel' : 'Sign out'}</button>
      </section>
    </main>
  )
}
