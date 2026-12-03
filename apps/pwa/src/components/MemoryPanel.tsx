import { useState, type FormEvent } from 'react'
import {
  addMemory, approveMemory, correctMemory, deleteMemory, exportMemories, maximumContentLength,
  memoryTypes, minimumPassphraseLength, setArchived, type MemoryRecord, type MemoryType,
} from '@mindedge/memory'
import type { MemoryVault } from '../data/use-memory-vault'
import { translate, type Language } from '../i18n'

export const memoryTypeLabels: Record<MemoryType, string> = {
  short_term: 'Short-term', long_term: 'Long-term', episodic: 'Episode', semantic: 'Fact',
  procedural: 'Procedure', error: 'Mistake to avoid', device: 'Device', project: 'Project note', preference: 'Preference',
}

export function MemoryPanel({ language, vault }: { language: Language; vault: MemoryVault }) {
  const t = (value: string) => translate(language, value)
  return (
    <section className="glass-card panel memory-panel" aria-labelledby="memory-title">
      <h2 id="memory-title">{t('Memory')}</h2>
      <p>{t('What MindEdge remembers, why, and where it came from. It is encrypted with your passphrase and stays in this browser.')}</p>
      {vault.message && <p className="form-message error" role="alert">{t(vault.message)}</p>}
      {vault.status === 'loading' && <p role="status">{t('Opening memory')}</p>}
      {vault.status === 'unavailable' && <p role="status">{t('This browser cannot store memory.')}</p>}
      {(vault.status === 'new' || vault.status === 'locked') && <PassphraseForm language={language} vault={vault} />}
      {vault.status === 'open' && <OpenMemory language={language} vault={vault} />}
    </section>
  )
}

function PassphraseForm({ language, vault }: { language: Language; vault: MemoryVault }) {
  const t = (value: string) => translate(language, value)
  const creating = vault.status === 'new'
  const [passphrase, setPassphrase] = useState('')
  const [repeat, setRepeat] = useState('')
  const [confirmErase, setConfirmErase] = useState(false)
  const mismatch = creating && repeat !== '' && repeat !== passphrase

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (await (creating ? vault.create(passphrase) : vault.unlock(passphrase))) {
      setPassphrase('')
      setRepeat('')
    }
  }

  return (
    <form className="memory-form" onSubmit={(event) => void submit(event)}>
      <label htmlFor="memory-passphrase">{t(creating ? 'New memory passphrase' : 'Memory passphrase')}</label>
      <input id="memory-passphrase" type="password" value={passphrase} onChange={(event) => setPassphrase(event.target.value)} minLength={minimumPassphraseLength} required autoComplete={creating ? 'new-password' : 'current-password'} aria-describedby="memory-passphrase-help" />
      {creating && <>
        <label htmlFor="memory-passphrase-repeat">{t('Repeat the passphrase')}</label>
        <input id="memory-passphrase-repeat" type="password" value={repeat} onChange={(event) => setRepeat(event.target.value)} required autoComplete="new-password" aria-invalid={mismatch} />
        {mismatch && <p role="status">{t('The two passphrases do not match.')}</p>}
      </>}
      <p id="memory-passphrase-help">{t('At least 12 characters. If you forget it, this memory cannot be recovered.')}</p>
      <button className="primary-button" type="submit" disabled={vault.busy || passphrase.length < minimumPassphraseLength || (creating && repeat !== passphrase)}>{t(creating ? 'Create memory' : 'Unlock memory')}</button>
      {!creating && (confirmErase
        ? <div className="memory-actions"><button type="button" onClick={() => void vault.erase()}>{t('Yes, erase all memory')}</button><button type="button" onClick={() => setConfirmErase(false)}>{t('Keep it')}</button></div>
        : <button className="memory-quiet" type="button" onClick={() => setConfirmErase(true)}>{t('Forgot the passphrase? Erase memory')}</button>)}
    </form>
  )
}

function OpenMemory({ language, vault }: { language: Language; vault: MemoryVault }) {
  const t = (value: string) => translate(language, value)
  const [content, setContent] = useState('')
  const [purpose, setPurpose] = useState('')
  const [type, setType] = useState<MemoryType>('preference')

  const add = async (event: FormEvent) => {
    event.preventDefault()
    if (await vault.change((records) => addMemory(records, { type, content, purpose, source: { kind: 'user' } }))) {
      setContent('')
      setPurpose('')
    }
  }

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportMemories(vault.records)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'mindedge-memory.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const suggestions = vault.records.filter((record) => record.status === 'candidate')
  const stored = vault.records.filter((record) => record.status !== 'candidate')

  return (
    <>
      <form className="memory-form" onSubmit={(event) => void add(event)}>
        <label htmlFor="memory-content">{t('Something to remember')}</label>
        <textarea id="memory-content" value={content} onChange={(event) => setContent(event.target.value)} maxLength={maximumContentLength} required />
        <label htmlFor="memory-purpose">{t('Why keep it')}</label>
        <input id="memory-purpose" value={purpose} onChange={(event) => setPurpose(event.target.value)} maxLength={200} required />
        <label htmlFor="memory-type">{t('Kind')}</label>
        <select id="memory-type" value={type} onChange={(event) => setType(event.target.value as MemoryType)}>{memoryTypes.map((value) => <option key={value} value={value}>{t(memoryTypeLabels[value])}</option>)}</select>
        <button className="primary-button" type="submit" disabled={vault.busy || !content.trim() || !purpose.trim()}>{t('Remember')}</button>
      </form>

      {suggestions.length > 0 && <>
        <h3>{t('Waiting for your approval')}</h3>
        <ul className="memory-list">{suggestions.map((record) => <MemoryItem key={record.id} language={language} vault={vault} record={record} />)}</ul>
      </>}

      <h3>{t('Stored')}</h3>
      {stored.length === 0
        ? <p>{t('Nothing is stored yet.')}</p>
        : <ul className="memory-list">{stored.map((record) => <MemoryItem key={record.id} language={language} vault={vault} record={record} />)}</ul>}

      <div className="memory-actions">
        <button type="button" onClick={download} disabled={vault.records.length === 0}>{t('Export memory')}</button>
        <button type="button" onClick={vault.lock}>{t('Lock memory')}</button>
      </div>
      <p>{t('The exported file is not encrypted.')}</p>
    </>
  )
}

function MemoryItem({ language, vault, record }: { language: Language; vault: MemoryVault; record: MemoryRecord }) {
  const t = (value: string) => translate(language, value)
  const [draft, setDraft] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const created = new Date(record.createdAt).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')
  const source = record.source.kind === 'user' ? t('Written by you') : `${t('From a report of')} ${record.source.projectId}`

  const saveCorrection = async (event: FormEvent) => {
    event.preventDefault()
    if (draft !== null && await vault.change((records) => correctMemory(records, record.id, draft))) setDraft(null)
  }

  return (
    <li>
      {draft === null
        ? <strong>{record.content}</strong>
        : <form className="memory-form" onSubmit={(event) => void saveCorrection(event)}>
            <label className="sr-only" htmlFor={record.id}>{t('Corrected memory')}</label>
            <textarea id={record.id} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={maximumContentLength} required autoFocus />
            <div className="memory-actions"><button type="submit" disabled={vault.busy}>{t('Save correction')}</button><button type="button" onClick={() => setDraft(null)}>{t('Cancel')}</button></div>
          </form>}
      <span>{t(memoryTypeLabels[record.type])}. {record.purpose}</span>
      <span>{source}, {created}. {t('Confidence')}: {t(record.confidence)}{record.corrections.length > 0 ? `. ${t('Corrections')}: ${record.corrections.length}` : ''}{record.status === 'archived' ? `. ${t('Archived, not used')}` : ''}</span>
      {draft === null && <div className="memory-actions">
        {record.status === 'candidate' && <button type="button" disabled={vault.busy} onClick={() => void vault.change((records) => approveMemory(records, record.id))}>{t('Approve')}</button>}
        <button type="button" onClick={() => setDraft(record.content)}>{t('Correct')}</button>
        {record.status !== 'candidate' && <button type="button" disabled={vault.busy} onClick={() => void vault.change((records) => setArchived(records, record.id, record.status !== 'archived'))}>{t(record.status === 'archived' ? 'Restore' : 'Archive')}</button>}
        {confirmDelete
          ? <><button type="button" disabled={vault.busy} onClick={() => void vault.change((records) => deleteMemory(records, record.id))}>{t('Delete permanently')}</button><button type="button" onClick={() => setConfirmDelete(false)}>{t('Keep it')}</button></>
          : <button type="button" onClick={() => setConfirmDelete(true)}>{t('Delete')}</button>}
      </div>}
    </li>
  )
}
