import { useEffect, useState, type FormEvent } from 'react'
import { AccountClient, AccountClientError, type AccountSession, type NotificationChannel, type NotificationPreference } from '../data/account-client'
import { translate, type Language } from '../i18n'

export function NotificationSettings({ session, language }: { session: AccountSession; language: Language }) {
  const t = (value: string) => translate(language, value)
  const [preference, setPreference] = useState<NotificationPreference | null>(null)
  const [choice, setChoice] = useState<NotificationChannel | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setPreference(null)
    setMessage(null)
    void new AccountClient(session.relayUrl).notificationPreference(session, undefined, controller.signal)
      .then((next) => { setPreference(next); setChoice(next.channel) })
      .catch(() => { if (!controller.signal.aborted) setMessage('Notification settings could not be loaded.') })
    return () => controller.abort()
  }, [session])

  const save = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      const next = await new AccountClient(session.relayUrl).notificationPreference(session, choice)
      setPreference(next)
      setMessage(next.channel ? 'Notification channel enabled.' : 'External notifications disabled.')
    } catch (error) { setMessage(error instanceof AccountClientError ? error.message : 'Notification choice could not be saved. Try again.') }
    finally { setBusy(false) }
  }

  return <section className="glass-card notification-settings reveal" aria-labelledby="notification-settings-title">
    <h2 id="notification-settings-title">{t('External notifications')}</h2>
    <p>{t('Only a generic attention alert is sent. Open MindEdge for project details.')}</p>
    <p>{t('Your messaging provider can see that alert and when it was sent.')}</p>
    {preference ? <form onSubmit={(event) => void save(event)}>
      <label htmlFor="notification-channel">{t('Messaging channel')}</label>
      <select id="notification-channel" value={choice ?? 'off'} onChange={(event) => { setChoice(event.target.value === 'off' ? null : event.target.value as NotificationChannel); setMessage(null) }} disabled={busy}>
        <option value="off">{t('Off')}</option>
        {preference.available_channels.map((channel) => <option key={channel} value={channel}>{channel === 'telegram' ? 'Telegram' : 'WhatsApp'}</option>)}
      </select>
      {preference.available_channels.length === 0 && <p>{t('No messaging channel is configured on this relay.')}</p>}
      <button type="submit" disabled={busy || choice === preference.channel}>{t('Save notification choice')}</button>
    </form> : !message && <p role="status">{t('Loading notification settings')}</p>}
    {message && <p role="status">{t(message)}</p>}
  </section>
}
