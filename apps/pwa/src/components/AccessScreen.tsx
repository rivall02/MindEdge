import { type FormEvent, useRef, useState } from 'react'
import { Eye, EyeOff, LoaderCircle, LogIn } from 'lucide-react'
import { AccountClient, AccountClientError, type AccountSession } from '../data/account-client'
import { Brand } from './Brand'
import { type Language, translate } from '../i18n'

interface AccessScreenProps {
  language: Language
  onSignedIn(session: AccountSession): void
  onPreview?(): void
}

export function AccessScreen({ language, onSignedIn, onPreview }: AccessScreenProps) {
  const t = (value: string) => translate(language, value)
  const abortRef = useRef<AbortController | null>(null)
  const query = new URLSearchParams(location.search)
  const recoveryToken = query.get('recovery')
  const verificationToken = query.get('verify')
  const [mode, setMode] = useState<'login' | 'register' | 'recover' | 'complete'>(recoveryToken ? 'complete' : 'login')
  const [relayUrl, setRelayUrl] = useState('http://127.0.0.1:8787')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setPending(true)
    setMessage(null)
    try {
      const client = new AccountClient(relayUrl)
      if (verificationToken && mode === 'login') {
        await client.verifyEmail(verificationToken, controller.signal)
        history.replaceState(null, '', location.pathname)
        setMessage({ kind: 'success', text: 'Email verified. You can sign in now.' })
      } else if (mode === 'register') {
        await client.register(email, password, controller.signal)
        setMessage({ kind: 'success', text: 'Account created. For this local trial, get the verification token from the relay outbox before signing in.' })
        setMode('login')
      } else if (mode === 'recover') {
        await client.requestRecovery(email, controller.signal)
        setMessage({ kind: 'success', text: 'If this account exists, a time-limited recovery email has been sent.' })
      } else if (mode === 'complete' && recoveryToken) {
        await client.completeRecovery(recoveryToken, password, controller.signal)
        history.replaceState(null, '', location.pathname)
        setMode('login')
        setMessage({ kind: 'success', text: 'Password changed. All prior sessions and paired endpoints were revoked.' })
      } else {
        onSignedIn(await client.login(email, password, controller.signal))
      }
    } catch (error) {
      if (controller.signal.aborted) return
      setMessage({
        kind: 'error',
        text: error instanceof AccountClientError ? error.message : 'The relay could not be reached. Check the address and browser origin.',
      })
    } finally {
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <main className="access-layout">
      <section className="access-context" aria-labelledby="access-title">
        <Brand />
        <h1 id="access-title">{t('Stay connected to work running on your Windows devices')}</h1>
        <p>{t('The Windows connector sends encrypted project reports to this page through a relay. This local preview does not connect to Codex automatically.')}</p>
        <div className="access-assurance"><span className="status-dot safe" />{t('End-to-end encrypted report channel')}</div>
      </section>

      <section className="glass-card access-card" aria-labelledby="form-title">
        <div>
          <h2 id="form-title">{t(mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create your account' : mode === 'recover' ? 'Recover account' : 'Choose a new password')}</h2>
          <p>{t(mode === 'login' ? 'Use your verified MindEdge account' : mode === 'register' ? 'Email verification is required before pairing' : mode === 'recover' ? 'For this local trial, the recovery token is written to the relay outbox' : 'Recovery revokes every session and paired device')}</p>
        </div>
        <form onSubmit={submit} noValidate>
          <label htmlFor="relay-url">{t('Relay address')}</label>
          <input id="relay-url" type="url" value={relayUrl} onChange={(event) => setRelayUrl(event.target.value)} required autoComplete="url" />
          {mode !== 'complete' && <><label htmlFor="email">{t('Email')}</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" /></>}
          {mode !== 'recover' && <><label htmlFor="password">{t(mode === 'complete' ? 'New password' : 'Password')}</label>
          <div className="password-field">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={12}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              aria-describedby="password-help"
            />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={t(showPassword ? 'Hide password' : 'Show password')}>
              {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          </div>
          <small id="password-help">{t('At least 12 characters. Password managers and paste are supported.')}</small></>}
          {message && <p className={`form-message ${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>{t(message.text)}</p>}
          <button className="primary-button access-submit" type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="loading-icon" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
            {t(pending ? 'Connecting' : mode === 'login' ? (verificationToken ? 'Verify email' : 'Sign in securely') : mode === 'register' ? 'Create account' : mode === 'recover' ? 'Send recovery email' : 'Reset password')}
          </button>
        </form>
        <button className="access-mode" type="button" onClick={() => { setMode((value) => value === 'login' ? 'register' : 'login'); setMessage(null) }}>
          {t(mode === 'login' ? 'Create an account' : 'Return to sign in')}
        </button>
        {mode === 'login' && <button className="access-preview" type="button" onClick={() => { setMode('recover'); setMessage(null) }}>{t('Forgot password?')}</button>}
        {onPreview && <button className="access-preview" type="button" onClick={onPreview}>{t('Open development preview')}</button>}
      </section>
    </main>
  )
}
