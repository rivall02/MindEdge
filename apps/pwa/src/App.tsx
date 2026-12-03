import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import {
  Activity,
  CircleStop,
  Pause,
  ShieldCheck,
  Send,
  Plus,
  LogOut,
  ShieldAlert,
} from 'lucide-react'
import { AccessScreen } from './components/AccessScreen'
import { Brand } from './components/Brand'
import { PairingScreen } from './components/PairingScreen'
import { LanguageSwitch } from './components/LanguageSwitch'
import { RecoveryKeyPanel } from './components/RecoveryKeyPanel'
import { NotificationSettings } from './components/NotificationSettings'
import { InstallApp } from './components/InstallApp'
import { CmmcNav, viewFromHash, type View } from './components/CmmcNav'
import { MemoryPanel } from './components/MemoryPanel'
import { useMemoryVault } from './data/use-memory-vault'
import { addMemory } from '@mindedge/memory'
import type { AccountSession } from './data/account-client'
import type { PairedEndpoint } from './data/pairing-client'
import { RelayClient, RelayClientError } from './data/relay-client'
import { ReportCache } from './data/report-cache'
import type { CapabilityName, ProjectReport } from '@mindedge/contracts'
import { performStepUp, StepUpError } from './data/step-up'
import { initialLanguage, translate, translateReportText, type Language } from './i18n'

gsap.registerPlugin(useGSAP)

function GlassReflection() {
  return <span className="glass-reflection" aria-hidden="true" />
}

function SignalField() {
  return (
    <div className="signal-field" aria-hidden="true">
      <div className="signal-blob blob-a" />
      <div className="signal-blob blob-b" />
      <div className="signal-blob blob-c" />
      <div className="signal-blob blob-d" />
      <div className="liquid-ribbon ribbon-a" />
      <div className="liquid-ribbon ribbon-b" />
      <div className="signal-vignette" />
    </div>
  )
}

type ApprovalHistoryEntry = {
  id: string
  capability: CapabilityName
  projectId: string
  decidedAt: string
  outcome: 'delivered' | 'denied' | 'failed'
}

export default function App() {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const t = (value: string) => translate(language, value)
  const root = useRef<HTMLDivElement>(null)
  const ambient = useRef<gsap.core.Timeline | null>(null)
  const motionPausedRef = useRef(false)
  const [motionPaused, setMotionPaused] = useState(false)
  const [session, setSession] = useState<AccountSession | 'preview' | null>(null)
  const [pairedEndpoints, setPairedEndpoints] = useState<PairedEndpoint[]>([])
  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [pairingMode, setPairingMode] = useState(false)
  const [view, setView] = useState<View>(() => viewFromHash(location.hash) ?? 'manage')
  const [reports, setReports] = useState<ProjectReport[]>([])
  const [relayState, setRelayState] = useState<'loading' | 'live' | 'cached' | 'error'>('loading')
  const [instructionText, setInstructionText] = useState('')
  const [instructionState, setInstructionState] = useState<string | null>(null)
  const [wakeState, setWakeState] = useState<string | null>(null)
  const [approvalHistory, setApprovalHistory] = useState<ApprovalHistoryEntry[]>([])

  const memory = useMemoryVault(session === 'preview' ? 'preview' : session?.accountId ?? null)

  const pairedEndpoint = pairedEndpoints.find((item) => item.clientEndpointId === selectedEndpointId) ?? pairedEndpoints[0] ?? null

  useEffect(() => {
    document.documentElement.lang = language
    try { localStorage.setItem('mindedge-language', language) } catch { /* Language still works for this tab. */ }
  }, [language])

  useEffect(() => {
    const onHashChange = () => {
      const next = viewFromHash(location.hash)
      if (!next && location.hash) return
      setView(next ?? 'manage')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (!pairedEndpoint) return
    setReports([])
    setSelectedProjectId(null)
    setRelayState('loading')
    const controller = new AbortController()
    const client = new RelayClient({
      baseUrl: pairedEndpoint.relayUrl,
      endpointToken: pairedEndpoint.clientToken,
      endpointId: pairedEndpoint.clientEndpointId,
      deviceEndpointId: pairedEndpoint.deviceEndpointId,
      envelopeKey: pairedEndpoint.envelopeKey,
    })
    const refresh = async () => {
      try {
        const nextReports = await client.loadReports(controller.signal)
        if (nextReports.length > 0) setReports(nextReports)
        setRelayState('live')
      } catch (error) {
        if (error instanceof RelayClientError && error.code === 'unauthorized') {
          setPairedEndpoints((current) => current.filter((item) => item.clientEndpointId !== pairedEndpoint.clientEndpointId))
          setSelectedEndpointId(null)
          setReports([])
          setRelayState('error')
          return
        }
        const cached = await client.loadLatestCachedReport()
        if (cached) { setReports([cached]); setRelayState('cached') }
        else setRelayState('error')
      }
    }
    let timer = 0
    let unsubscribe: (() => void) | undefined
    const startPollingFallback = () => { window.clearInterval(timer); timer = window.setInterval(refresh, 30_000) }
    void refresh().then(startPollingFallback)
    void client.subscribeRealtime((notification) => {
      if (notification.type === 'envelope_available' || notification.reconcile_required) void refresh()
    }, controller.signal).then((stop) => { unsubscribe = stop }, startPollingFallback)
    return () => { controller.abort(); unsubscribe?.(); window.clearInterval(timer) }
  }, [pairedEndpoint])

  useEffect(() => {
    motionPausedRef.current = motionPaused
    if (!ambient.current) return
    motionPaused ? ambient.current.pause() : ambient.current.resume()
  }, [motionPaused])

  useGSAP(() => {
    const mm = gsap.matchMedia()

    mm.add(
      {
        motion: '(prefers-reduced-motion: no-preference)',
        reduced: '(prefers-reduced-motion: reduce)',
        desktop: '(min-width: 900px)',
      },
      (context) => {
        const { motion, desktop } = context.conditions as { motion: boolean; desktop: boolean }

        if (!motion) {
          gsap.set('.reveal', { autoAlpha: 1, y: 0 })
          return
        }

        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
        intro
          .from('.sidebar-shell', { x: -28, autoAlpha: 0, duration: 0.7 }, 0)
          .from('.topbar', { y: -18, autoAlpha: 0, duration: 0.6 }, 0.08)
          .from('.page-heading > *', { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, 0.16)
          .from('.glass-card', {
            y: 20,
            autoAlpha: 0,
            scale: 0.985,
            duration: 0.72,
            stagger: { each: 0.055, from: 'start' },
          }, 0.26)
          .from('.edge-node', { scale: 0, transformOrigin: 'center', duration: 0.35, stagger: 0.1 }, 0.62)

        const ambientTimeline = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } })
        ambientTimeline
          .to('.blob-a', { x: -180, y: 130, rotation: 32, scale: 1.18, duration: 10 }, 0)
          .to('.blob-b', { x: 220, y: -150, rotation: -38, scale: 1.26, duration: 13 }, 0)
          .to('.blob-c', { x: -170, y: -120, rotation: 36, scale: 0.86, duration: 12 }, 0)
          .to('.blob-d', { x: 150, y: 170, rotation: -28, scale: 1.22, duration: 14 }, 0)
          .to('.ribbon-a', { x: 180, y: 90, rotation: 22, scaleX: 1.18, duration: 11 }, 0)
          .to('.ribbon-b', { x: -160, y: -110, rotation: -26, scaleY: 1.2, duration: 15 }, 0)
        ambient.current = ambientTimeline

        const cards = gsap.utils.toArray<HTMLElement>('.glass-card')
        const cleanups: Array<() => void> = []

        if (desktop) {
          cards.forEach((card) => {
            const reflection = card.querySelector<HTMLElement>('.glass-reflection')
            if (!reflection) return

            gsap.set(card, { transformPerspective: 900, transformOrigin: 'center' })
            const rotateX = gsap.quickTo(card, 'rotationX', { duration: 0.42, ease: 'power3.out' })
            const rotateY = gsap.quickTo(card, 'rotationY', { duration: 0.42, ease: 'power3.out' })
            const shineX = gsap.quickTo(reflection, 'xPercent', { duration: 0.55, ease: 'power3.out' })
            const shineY = gsap.quickTo(reflection, 'yPercent', { duration: 0.55, ease: 'power3.out' })

            const onMove = (event: PointerEvent) => {
              const bounds = card.getBoundingClientRect()
              const nx = (event.clientX - bounds.left) / bounds.width - 0.5
              const ny = (event.clientY - bounds.top) / bounds.height - 0.5
              rotateY(nx * 5)
              rotateX(ny * -5)
              shineX(nx * 24)
              shineY(ny * 24)
            }
            const onEnter = () => gsap.to(card, { scale: 1.006, duration: 0.28, ease: 'power2.out', overwrite: 'auto' })
            const onLeave = () => {
              rotateX(0)
              rotateY(0)
              shineX(0)
              shineY(0)
              gsap.to(card, { scale: 1, duration: 0.35, ease: 'power3.out', overwrite: 'auto' })
            }

            card.addEventListener('pointermove', onMove)
            card.addEventListener('pointerenter', onEnter)
            card.addEventListener('pointerleave', onLeave)
            cleanups.push(() => {
              card.removeEventListener('pointermove', onMove)
              card.removeEventListener('pointerenter', onEnter)
              card.removeEventListener('pointerleave', onLeave)
              gsap.killTweensOf([card, reflection])
            })
          })
        }

        const onVisibility = () => {
          if (!ambient.current) return
          if (document.hidden || motionPausedRef.current) ambient.current.pause()
          else ambient.current.resume()
        }
        document.addEventListener('visibilitychange', onVisibility)

        return () => {
          document.removeEventListener('visibilitychange', onVisibility)
          cleanups.forEach((cleanup) => cleanup())
          ambient.current = null
        }
      },
    )

    return () => mm.revert()
  }, { scope: root })

  const toggleMotion = () => {
    setMotionPaused((paused) => !paused)
  }

  const projectIds = [...new Set(reports.map((item) => item.project_id))]
  const projectReports = selectedProjectId ? reports.filter((item) => item.project_id === selectedProjectId) : reports.filter((item) => item.project_id === projectIds[0])
  const report = projectReports[0]
  const testAdapterReady = !!report && report.adapter_id !== 'adapter_local_readonly'
  const attentionCount = report ? report.errors.length + (report.required_user_action ? 1 : 0) : 0
  const timeline = [...reports].sort((a, b) => b.generated_at.localeCompare(a.generated_at))
  const latestByProject = projectIds.map((id) => timeline.find((item) => item.project_id === id)!)
  const formatTime = (value: string) => new Date(value).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')
  const openProject = (projectId: string) => { setSelectedProjectId(projectId); location.hash = 'manage' }
  const isSuggested = (reportId: string) => memory.records.some((record) => record.source.kind === 'report' && record.source.reportId === reportId)
  const suggestMemory = (item: ProjectReport) => void memory.change((records) => addMemory(records, {
    type: 'episodic',
    content: translateReportText(language, item.current_work).slice(0, 2000),
    purpose: t('Kept from a project report'),
    source: { kind: 'report', reportId: item.report_id, projectId: item.project_id, reportedAt: item.generated_at },
    scope: { kind: 'project', id: item.project_id },
  }))
  const startWithInstruction = async (event: FormEvent) => {
    event.preventDefault()
    if (!pairedEndpoint || !report || !instructionText.trim()) return
    await sendSensitiveAction('start_task', instructionText.trim())
  }

  const sendSensitiveAction = async (capability: CapabilityName, actionText: string) => {
    if (!pairedEndpoint || !report) return
    const instructionId = `instruction_${crypto.randomUUID().replaceAll('-', '')}`
    const now = new Date()
    const approvalHistoryId = crypto.randomUUID()
    const expiresAt = new Date(now.getTime() + 5 * 60_000).toISOString()
    setInstructionState('Waiting for biometric or device PIN approval…')
    try {
      await performStepUp(report.account_id)
      const client = new RelayClient({
        baseUrl: pairedEndpoint.relayUrl, endpointToken: pairedEndpoint.clientToken,
        endpointId: pairedEndpoint.clientEndpointId, deviceEndpointId: pairedEndpoint.deviceEndpointId,
        envelopeKey: pairedEndpoint.envelopeKey,
      })
      const targetTaskId = capability === 'start_task' ? `task_${crypto.randomUUID().replaceAll('-', '')}` : report.task_id
      await client.sendApproval({
        contract_kind: 'approval_decision', protocol_version: '1.0',
        approval_id: `approval_${crypto.randomUUID().replaceAll('-', '')}`, action_id: instructionId,
        account_id: report.account_id, device_id: report.device_id, project_id: report.project_id,
        agent_id: report.agent_id, task_id: targetTaskId, adapter_id: report.adapter_id,
        decision: 'approved', step_up_method: 'biometric_or_pin', decided_at: now.toISOString(), expires_at: expiresAt,
      })
      await client.sendInstruction({
        contract_kind: 'instruction', protocol_version: '1.0', instruction_id: instructionId,
        account_id: report.account_id, device_id: report.device_id, project_id: report.project_id,
        agent_id: report.agent_id, task_id: targetTaskId, adapter_id: report.adapter_id,
        instruction_text: actionText, requested_capabilities: [capability], risk_level: 'high',
        idempotency_key: crypto.randomUUID().replaceAll('-', ''), created_at: now.toISOString(), expires_at: expiresAt,
      })
      const historyEntry: ApprovalHistoryEntry = { id: approvalHistoryId, capability, projectId: report.project_id, decidedAt: now.toISOString(), outcome: 'delivered' }
      setApprovalHistory((current) => [historyEntry, ...current].slice(0, 20))
      setInstructionState('Approved and delivered. Waiting for observed Windows state…')
    } catch (error) {
      const historyEntry: ApprovalHistoryEntry = { id: approvalHistoryId, capability, projectId: report.project_id, decidedAt: new Date().toISOString(), outcome: error instanceof StepUpError ? 'denied' : 'failed' }
      setApprovalHistory((current) => [historyEntry, ...current].slice(0, 20))
      setInstructionState(error instanceof StepUpError || error instanceof RelayClientError ? error.message : 'The action could not be approved.')
    }
  }

  const requestWake = async () => {
    if (!pairedEndpoint) return
    setWakeState('Requesting best-effort wake signal…')
    try {
      const outcome = await new RelayClient({
        baseUrl: pairedEndpoint.relayUrl, endpointToken: pairedEndpoint.clientToken,
        endpointId: pairedEndpoint.clientEndpointId, deviceEndpointId: pairedEndpoint.deviceEndpointId,
        envelopeKey: pairedEndpoint.envelopeKey,
      }).requestWake()
      setWakeState(outcome === 'wake_signal_sent_unconfirmed' ? 'Wake signal sent; device state is not yet confirmed.' : outcome === 'wake_unsupported' ? 'No Wake-on-LAN gateway is configured.' : 'Wake attempt failed.')
    } catch (error) { setWakeState(error instanceof RelayClientError ? error.message : 'Wake attempt failed.') }
  }

  const signOut = () => {
    setSession(null)
    setPairedEndpoints([])
    setSelectedEndpointId(null)
    setSelectedProjectId(null)
    setReports([])
    setApprovalHistory([])
    void new ReportCache().clear().catch(() => { /* Local cache deletion is best-effort. */ })
  }

  if (!session) {
    return (
      <div className="app-shell access-shell" ref={root}>
        <SignalField />
        <div className="access-language"><InstallApp language={language} /><LanguageSwitch language={language} onChange={setLanguage} /></div>
        <AccessScreen language={language} onSignedIn={setSession} onPreview={import.meta.env.DEV ? () => setSession('preview') : undefined} />
      </div>
    )
  }

  if (session !== 'preview' && ((!pairedEndpoint && reports.length === 0) || pairingMode)) {
    return (
      <div className="app-shell access-shell" ref={root}>
        <SignalField />
        <div className="access-language"><InstallApp language={language} /><LanguageSwitch language={language} onChange={setLanguage} /></div>
        <PairingScreen
          language={language}
          session={session}
          onPaired={(endpoint) => {
            setPairedEndpoints((current) => [...current.filter((item) => item.deviceEndpointId !== endpoint.deviceEndpointId), endpoint])
            setSelectedEndpointId(endpoint.clientEndpointId)
            setPairingMode(false)
          }}
          onSignOut={signOut}
          onCancel={pairedEndpoint ? () => setPairingMode(false) : undefined}
          onRecovered={(recovered) => { setReports(recovered); setRelayState('cached'); setPairingMode(false) }}
        />
      </div>
    )
  }

  return (
    <div className="app-shell" ref={root}>
      <SignalField />

      <aside className="sidebar-shell glass-surface">
        <Brand />
        <CmmcNav className="side-nav" language={language} current={view} attention={attentionCount} />
        <div className="device-card glass-card">
          <GlassReflection />
          <div className="status-row"><span className="status-dot" />{pairedEndpoint?.deviceName ?? t('No state yet')}</div>
          <p>Windows · {t('Device connection unverified')}</p>
          <div className="device-rule" />
          <span className="device-meta"><ShieldCheck aria-hidden="true" />{t('End-to-end encrypted reports')}</span>
          {pairedEndpoints.length > 1 && <select className="device-select" aria-label={t('Select paired device')} value={pairedEndpoint?.clientEndpointId} onChange={(event) => setSelectedEndpointId(event.target.value)}>{pairedEndpoints.map((endpoint) => <option value={endpoint.clientEndpointId} key={endpoint.clientEndpointId}>{endpoint.deviceName}</option>)}</select>}
          {session !== 'preview' && <button className="add-device" type="button" onClick={() => setPairingMode(true)}><Plus aria-hidden="true" />{t('Add device')}</button>}
        </div>
      </aside>

      <header className="topbar glass-surface">
        <Brand />
        <strong>MindEdge</strong>
        <div className="topbar-actions">
          <span className="updated">{report ? `${t('Updated')} ${new Date(report.generated_at).toLocaleTimeString(language === 'id' ? 'id-ID' : 'en-US')}` : t('Waiting for first report')}</span>
          <LanguageSwitch language={language} onChange={setLanguage} />
          {session !== 'preview' && <button className="sign-out-button" type="button" onClick={signOut} aria-label={t('Sign out')}><LogOut aria-hidden="true" /><span>{t('Sign out')}</span></button>}
          <button className="icon-button" type="button" onClick={toggleMotion} aria-pressed={motionPaused} aria-label={t(motionPaused ? 'Resume ambient motion' : 'Pause ambient motion')}>
            {motionPaused ? <Activity aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        </div>
      </header>

      <main>
        <a className="sr-only skip-link" href="#project-status" onClick={(event) => { event.preventDefault(); location.hash = 'manage'; requestAnimationFrame(() => document.getElementById('project-status')?.scrollIntoView()) }}>{t('Skip to project status')}</a>

        {/* Views stay mounted so in-progress recovery and notification forms survive navigation. */}
        <div className="view" hidden={view !== 'manage'}>
          <section className="page-heading reveal">
            <h1>{t('Your project at a glance')}</h1>
            <p>{t('Reports come from your Windows connector. This local preview does not monitor Codex automatically.')}</p>
          </section>

        {projectIds.length > 1 && <div className="project-picker"><label htmlFor="project-select">{t('Select project')}</label><select id="project-select" value={selectedProjectId ?? projectIds[0]} onChange={(event) => setSelectedProjectId(event.target.value)}>{projectIds.map((id) => <option value={id} key={id}>{id}</option>)}</select></div>}

          <div className="view-split">
            <div className="primary-column">
            <section className="glass-card project-card reveal" id="project-status">
              <GlassReflection />
              <div className="card-heading">
                <div><span className="meta-label">{t('Active project')}</span><h2>{report?.project_id ?? t('Waiting for report')}</h2></div>
                <span className="running"><span className={`status-dot ${report?.task_state === 'running' ? 'active' : ''}`} />{t(report?.task_state ?? 'No state yet')}</span>
              </div>
              <div className="task-block">
                <span className="meta-label">{t('Current task')}</span>
                <h3>{report ? translateReportText(language, report.current_work) : t('Send a report from the Windows connector to begin')}</h3>
                <p>{report?.required_user_action ? translateReportText(language, report.required_user_action) : report?.limitations[0] ? translateReportText(language, report.limitations[0]) : t('No verified evidence is available yet')}</p>
              </div>
              {report && <p className="report-timestamp">{t('Report generated')}: {new Date(report.generated_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}. {t('Current device status is not verified by this report.')}</p>}
            </section>

            {report && (report.errors.length > 0 || report.required_user_action) && <section className="glass-card alert-inbox reveal" aria-labelledby="alert-inbox-title">
              <div className="section-heading"><h2 id="alert-inbox-title"><ShieldAlert aria-hidden="true" />{t('Attention inbox')}</h2><span>{new Date(report.generated_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}</span></div>
              <ul>{report.required_user_action && <li>{translateReportText(language, report.required_user_action)}</li>}{report.errors.map((error, index) => <li key={`${report.report_id}-error-${index}`}>{translateReportText(language, error)}</li>)}</ul>
            </section>}

            <section className="glass-card evidence-card reveal" aria-label={t('Project evidence')}>
              <GlassReflection />
              <div><strong>{report ? report.recent_changes.length : '—'}</strong><span>{t('recent changes')}</span></div>
              <div><strong>{report ? report.verification_results.length : '—'}</strong><span>{t('verification results')}</span></div>
              <div><strong className={report && !report.errors.length ? 'success-text' : ''}>{report ? report.errors.length ? t('Attention') : t('Clear') : t('No data')}</strong><span>{report ? report.errors.length : '—'} {t('errors')}</span></div>
            </section>

            <section className="glass-card instruction-card reveal">
              <GlassReflection />
              <div className="section-heading"><h2>{t('Start a test agent')}</h2><span>{t('Local PIN or biometric check')}</span></div>
              {!testAdapterReady && <p className="setup-hint">{t('To try this, configure the test adapter on Windows and send a new report first.')}</p>}
              <form onSubmit={startWithInstruction}>
                <label className="sr-only" htmlFor="instruction">{t('Task for the test agent')}</label>
                <textarea id="instruction" value={instructionText} onChange={(event) => setInstructionText(event.target.value)} placeholder={t('Describe one bounded test task')} disabled={!testAdapterReady || relayState !== 'live'} />
                <button className="primary-button" type="submit" disabled={!instructionText.trim() || !testAdapterReady || relayState !== 'live'}><Send aria-hidden="true" />{t('Approve and start')}</button>
              </form>
            </section>
            </div>
            <div className="control-column">
            <section className="glass-card controls-card reveal">
              <GlassReflection />
              <h2>{t('Quick controls')}</h2>
              <button className="control-button" type="button" disabled={!testAdapterReady || relayState !== 'live'} onClick={() => void sendSensitiveAction(report?.task_state === 'running' ? 'pause_task' : 'start_task', report?.task_state === 'running' ? 'Pause the active agent at the operating-system boundary.' : instructionText.trim() || 'Continue the approved project task.')}><Pause aria-hidden="true" />{t(report?.task_state === 'running' ? 'Pause agent' : 'Start approved agent')}</button>
              <p>{t('Emergency stop requires PIN or biometrics')}</p>
            </section>

            {projectReports.length > 0 && <section className="glass-card history-card reveal" aria-labelledby="history-title"><h2 id="history-title">{t('Report history')}</h2><ol className="report-history">{projectReports.slice(0, 20).map((item) => <li key={item.report_id}><time dateTime={item.generated_at}>{new Date(item.generated_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}</time><span>{t(item.task_state)}</span><span>{translateReportText(language, item.current_work)}</span></li>)}</ol></section>}
            </div>
          </div>
        </div>

        <div className="view" hidden={view !== 'merge'}>
          <section className="page-heading">
            <h1>{t('Everything reported, in one place')}</h1>
            <p>{t('Reports from every project on the selected device, merged by time. Each entry keeps its source.')}</p>
          </section>

          {timeline.length === 0
            ? <section className="glass-card panel"><h2>{t('Nothing to merge yet')}</h2><p>{t('Send a report from the Windows connector. Projects and activity will appear here.')}</p><a className="text-link" href="#connect">{t('Check your connection')}</a></section>
            : <div className="view-split">
                <section className="glass-card panel" aria-labelledby="timeline-title">
                  <h2 id="timeline-title">{t('Activity across projects')}</h2>
                  <ol className="merged-timeline">{timeline.slice(0, 50).map((item) => <li key={item.report_id}>
                    <time dateTime={item.generated_at}>{formatTime(item.generated_at)}</time>
                    <strong>{translateReportText(language, item.current_work)}</strong>
                    <span>{item.project_id}, {t(item.task_state)}</span>
                    {item.completed_work.length > 0 && <ul>{item.completed_work.slice(0, 3).map((work, index) => <li key={`${index}-${work}`}>{translateReportText(language, work)}</li>)}</ul>}
                    {memory.status === 'open' && <button className="suggest-memory" type="button" disabled={memory.busy || isSuggested(item.report_id)} onClick={() => suggestMemory(item)}>{t(isSuggested(item.report_id) ? 'Already in memory' : 'Suggest as memory')}</button>}
                  </li>)}</ol>
                </section>
                <section className="glass-card panel" aria-labelledby="projects-title">
                  <h2 id="projects-title">{t('Projects')}</h2>
                  <ul className="project-list">{latestByProject.map((item) => <li key={item.project_id}>
                    <button type="button" onClick={() => openProject(item.project_id)}><strong>{item.project_id}</strong><span>{t(item.task_state)}, {formatTime(item.generated_at)}</span></button>
                  </li>)}</ul>
                </section>
              </div>}

          <MemoryPanel language={language} vault={memory} />

          <p className="scope-note">{t('Knowledge, productivity, personal, and finance areas are not built yet.')}</p>
        </div>

        <div className="view" hidden={view !== 'connect'}>
          <section className="page-heading">
            <h1>{t('Your connections')}</h1>
            <p>{t('Devices and the relay that links them to this page.')}</p>
          </section>

        {session !== 'preview' && <div className="device-picker-mobile">
          <div>
            <label htmlFor="mobile-device-select">{t('Select paired device')}</label>
            {pairedEndpoints.length > 1 ? <select id="mobile-device-select" value={pairedEndpoint?.clientEndpointId ?? ''} onChange={(event) => setSelectedEndpointId(event.target.value)}>{pairedEndpoints.map((endpoint) => <option value={endpoint.clientEndpointId} key={endpoint.clientEndpointId}>{endpoint.deviceName}</option>)}</select> : <span>{pairedEndpoint?.deviceName ?? t('No state yet')}</span>}
          </div>
          <button type="button" onClick={() => setPairingMode(true)}><Plus aria-hidden="true" />{t('Add device')}</button>
        </div>}

          <div className="view-split">
            <div className="primary-column">
        <section className="glass-card onboarding-card reveal" aria-labelledby="how-it-works">
          <GlassReflection />
          <h2 id="how-it-works">{t('How MindEdge works today')}</h2>
          <ol>
            <li>{t('1. Pair your Windows connector.')}</li>
            <li>{t('2. Register a project and send a report from Windows.')}</li>
            <li>{t('3. Review the report here. Test-agent controls are optional.')}</li>
          </ol>
          <p>{t('The connector sends reports manually in this build. Real coding-agent integration and remote phone access are not available yet.')}</p>
          <InstallApp language={language} />
        </section>
            </div>
            <div className="control-column">
            <section className="glass-card health-card reveal">
              <GlassReflection />
              <h2>{t('Connection')}</h2>
              <div className="status-row"><span className="status-dot" />{t(relayState === 'live' ? 'Relay reachable; device unverified' : relayState === 'cached' ? 'Showing saved report; relay unavailable' : relayState === 'loading' ? 'Checking relay' : 'Relay unavailable')}</div>
              <p>{report ? `${t('Report time')}: ${new Date(report.generated_at).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}` : t('No report received yet')}</p>
              <div className="divider" />
              {relayState !== 'live' && <button className="wake-button" type="button" onClick={() => void requestWake()}>{t('Attempt wake')}</button>}
              {wakeState && <small className="wake-state" role="status">{t(wakeState)}</small>}
            </section>
            </div>
          </div>
        </div>

        <div className="view" hidden={view !== 'control'}>
          <section className="page-heading">
            <h1>{t('You stay in control')}</h1>
            <p>{t('Approvals, alerts, and recovery for this account.')}</p>
          </section>

          <div className="view-split">
            <div className="primary-column">
            <section className="glass-card approval-card reveal">
              <GlassReflection />
              <h2>{t('Approval boundary')}</h2>
              <p>{t('PIN or biometric checking is local and experimental. The relay and connector do not yet verify cryptographic approval proof.')}</p>
              <span className="risk-label">{t('Experimental remote control')}</span>
              <h3>{t('Approval history')}</h3>
              {approvalHistory.length ? <ol className="approval-history">{approvalHistory.map((entry) => <li key={entry.id}>
                <span>{t(entry.capability)}</span>
                <strong>{t(entry.outcome)}</strong>
                <time dateTime={entry.decidedAt}>{new Date(entry.decidedAt).toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}</time>
              </li>)}</ol> : <p>{t('No approval attempts in this session.')}</p>}
              <small>{t('This session-only history is cleared when you sign out or reload.')}</small>
            </section>

            {session !== 'preview' && pairedEndpoint && (
              <RecoveryKeyPanel
                language={language}
                session={session}
                endpoint={pairedEndpoint}
                onRecovered={(recovered) => { setReports(recovered); setRelayState('cached') }}
              />
            )}
            </div>
            <div className="control-column">
            {session !== 'preview' && <NotificationSettings session={session} language={language} />}
              {session === 'preview' && <section className="glass-card panel"><h2>{t('Alerts and recovery')}</h2><p>{t('Sign in to a relay account to manage alerts and your recovery key.')}</p></section>}
            </div>
          </div>
        </div>
      </main>

      <div className="stop-dock">
        {instructionState && <p className="delivery-state" role="status">{t(instructionState)}</p>}
            <button className="emergency-button" type="button" disabled={!report || report.task_state !== 'running' || relayState !== 'live'} onClick={() => void sendSensitiveAction('force_stop_fallback', 'Emergency stop the active agent process and its child processes.')}>
              <CircleStop aria-hidden="true" />
              <span><strong>{t('Emergency stop')}</strong><small>{t('Ends the active agent process')}</small></span>
            </button>
      </div>

      <CmmcNav className="bottom-nav" language={language} current={view} attention={attentionCount} />

      <span className="sr-only" aria-live="polite">{t(motionPaused ? 'Ambient motion paused' : 'Ambient motion running')}</span>
    </div>
  )
}
