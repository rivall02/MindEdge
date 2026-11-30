import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import {
  Activity,
  Bell,
  Bot,
  Check,
  ChevronRight,
  CircleStop,
  FileText,
  FolderKanban,
  Gauge,
  Laptop,
  Pause,
  ShieldCheck,
  SlidersHorizontal,
  Wifi,
  Send,
  Plus,
} from 'lucide-react'
import { AccessScreen } from './components/AccessScreen'
import { Brand } from './components/Brand'
import { PairingScreen } from './components/PairingScreen'
import type { AccountSession } from './data/account-client'
import type { PairedEndpoint } from './data/pairing-client'
import { RelayClient, RelayClientError } from './data/relay-client'
import type { CapabilityName, ProjectReport } from '@mindedge/contracts'
import { performStepUp, StepUpError } from './data/step-up'

gsap.registerPlugin(useGSAP)

const navItems = [
  { label: 'Overview', icon: Gauge },
  { label: 'Devices', icon: Laptop },
  { label: 'Projects', icon: FolderKanban },
  { label: 'Agents', icon: Bot },
  { label: 'Reports', icon: FileText },
  { label: 'Security', icon: ShieldCheck },
]

const events = [
  { time: 'Now', title: 'Running connector tests', detail: '18 of 18 checks passed', active: true },
  { time: '2 min', title: 'Relay schema updated', detail: 'No breaking changes detected' },
  { time: '7 min', title: 'Approval completed', detail: 'Dependency lockfile update' },
]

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

export default function App() {
  const root = useRef<HTMLDivElement>(null)
  const ambient = useRef<gsap.core.Timeline | null>(null)
  const motionPausedRef = useRef(false)
  const [motionPaused, setMotionPaused] = useState(false)
  const [session, setSession] = useState<AccountSession | 'preview' | null>(null)
  const [pairedEndpoints, setPairedEndpoints] = useState<PairedEndpoint[]>([])
  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(null)
  const [pairingMode, setPairingMode] = useState(false)
  const [reports, setReports] = useState<ProjectReport[]>([])
  const [relayState, setRelayState] = useState<'loading' | 'live' | 'cached' | 'error'>('loading')
  const [instructionText, setInstructionText] = useState('')
  const [instructionState, setInstructionState] = useState<string | null>(null)
  const [wakeState, setWakeState] = useState<string | null>(null)

  const pairedEndpoint = pairedEndpoints.find((item) => item.clientEndpointId === selectedEndpointId) ?? pairedEndpoints[0] ?? null

  useEffect(() => {
    if (!pairedEndpoint) return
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
      } catch {
        const cached = await client.loadLatestCachedReport()
        if (cached) { setReports([cached]); setRelayState('cached') }
        else setRelayState('error')
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 15_000)
    return () => { controller.abort(); window.clearInterval(timer) }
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

  const report = reports[0]
  const sendInstruction = async (event: FormEvent) => {
    event.preventDefault()
    if (!pairedEndpoint || !report || !instructionText.trim()) return
    setInstructionState('Sending encrypted instruction…')
    const client = new RelayClient({
      baseUrl: pairedEndpoint.relayUrl,
      endpointToken: pairedEndpoint.clientToken,
      endpointId: pairedEndpoint.clientEndpointId,
      deviceEndpointId: pairedEndpoint.deviceEndpointId,
      envelopeKey: pairedEndpoint.envelopeKey,
    })
    const now = new Date()
    try {
      await client.sendInstruction({
        contract_kind: 'instruction', protocol_version: '1.0',
        instruction_id: `instruction_${crypto.randomUUID().replaceAll('-', '')}`,
        account_id: report.account_id, device_id: report.device_id, project_id: report.project_id,
        agent_id: report.agent_id, task_id: report.task_id, adapter_id: report.adapter_id,
        instruction_text: instructionText.trim(), requested_capabilities: ['send_instruction'], risk_level: 'medium',
        idempotency_key: crypto.randomUUID().replaceAll('-', ''), created_at: now.toISOString(),
        expires_at: new Date(now.getTime() + 5 * 60_000).toISOString(),
      })
      setInstructionText('')
      setInstructionState('Delivered to the encrypted device inbox')
    } catch (error) {
      setInstructionState(error instanceof RelayClientError ? error.message : 'Instruction delivery failed')
    }
  }

  const sendSensitiveAction = async (capability: CapabilityName, actionText: string) => {
    if (!pairedEndpoint || !report) return
    const instructionId = `instruction_${crypto.randomUUID().replaceAll('-', '')}`
    const now = new Date()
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
      setInstructionState('Approved and delivered. Waiting for observed Windows state…')
    } catch (error) {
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

  if (!session) {
    return (
      <div className="app-shell access-shell" ref={root}>
        <SignalField />
        <AccessScreen onSignedIn={setSession} onPreview={import.meta.env.DEV ? () => setSession('preview') : undefined} />
      </div>
    )
  }

  if (session !== 'preview' && (!pairedEndpoint || pairingMode)) {
    return (
      <div className="app-shell access-shell" ref={root}>
        <SignalField />
        <PairingScreen
          session={session}
          onPaired={(endpoint) => {
            setPairedEndpoints((current) => [...current.filter((item) => item.deviceEndpointId !== endpoint.deviceEndpointId), endpoint])
            setSelectedEndpointId(endpoint.clientEndpointId)
            setPairingMode(false)
          }}
          onSignOut={() => { setSession(null); setPairedEndpoints([]); setSelectedEndpointId(null) }}
          onCancel={pairedEndpoint ? () => setPairingMode(false) : undefined}
        />
      </div>
    )
  }

  return (
    <div className="app-shell" ref={root}>
      <SignalField />

      <aside className="sidebar-shell glass-surface">
        <Brand />
        <p className="section-label">Workspace</p>
        <nav aria-label="Primary navigation">
          {navItems.map(({ label, icon: Icon }, index) => (
            <button className={`nav-item ${index === 0 ? 'is-active' : ''}`} key={label} type="button">
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="device-card glass-card">
          <GlassReflection />
          <div className="status-row"><span className={`status-dot ${relayState === 'live' ? 'safe' : ''}`} />{pairedEndpoint?.deviceName ?? 'Rhys-Laptop'}</div>
          <p>Windows · {relayState === 'live' ? 'connected' : relayState}</p>
          <div className="device-rule" />
          <span className="device-meta"><ShieldCheck aria-hidden="true" />Encrypted relay active</span>
          {pairedEndpoints.length > 1 && <select className="device-select" aria-label="Select paired device" value={pairedEndpoint?.clientEndpointId} onChange={(event) => setSelectedEndpointId(event.target.value)}>{pairedEndpoints.map((endpoint) => <option value={endpoint.clientEndpointId} key={endpoint.clientEndpointId}>{endpoint.deviceName}</option>)}</select>}
          {session !== 'preview' && <button className="add-device" type="button" onClick={() => setPairingMode(true)}><Plus aria-hidden="true" />Add device</button>}
        </div>
      </aside>

      <header className="topbar glass-surface">
        <Brand />
        <strong>Project operations</strong>
        <div className="topbar-actions">
          <span className="updated">{report ? `Updated ${new Date(report.generated_at).toLocaleTimeString()}` : 'Waiting for first report'}</span>
          <button className="icon-button" type="button" onClick={toggleMotion} aria-pressed={motionPaused} aria-label={motionPaused ? 'Resume ambient motion' : 'Pause ambient motion'}>
            {motionPaused ? <Activity aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
          <button className="icon-button notification-button" type="button" aria-label="Notifications">
            <Bell aria-hidden="true" /><span />
          </button>
          <span className="avatar" aria-label="Account Rhys">RH</span>
        </div>
      </header>

      <main>
        <section className="page-heading reveal">
          <p className="mobile-context">Project operations</p>
          <h1>Your work is still moving</h1>
          <p>Monitor progress, review evidence, and approve high-risk actions from anywhere</p>
        </section>

        <div className="dashboard-grid">
          <div className="primary-column">
            <section className="glass-card project-card reveal">
              <GlassReflection />
              <div className="card-heading">
                <div><span className="meta-label">Active project</span><h2>{report?.project_id ?? 'Waiting for report'}</h2></div>
                <span className="running"><span className={`status-dot ${report?.task_state === 'running' ? 'active' : ''}`} />{report?.task_state ?? 'No state yet'}</span>
              </div>
              <div className="task-block">
                <span className="meta-label">Current task</span>
                <h3>{report?.current_work ?? 'Send a report from the Windows connector to begin'}</h3>
                <p>{report?.required_user_action ?? report?.limitations[0] ?? 'No verified evidence is available yet'}</p>
              </div>
              <div className="progress" aria-label="Task progress, step 7 of 10"><span /></div>
              <div className="progress-meta"><span>Step 7 of 10</span><span>Estimated 6 min</span></div>
            </section>

            <section className="glass-card evidence-card reveal" aria-label="Project evidence">
              <GlassReflection />
              <div><strong>{report?.recent_changes.length ?? 0}</strong><span>recent changes</span></div>
              <div><strong>{report?.verification_results.length ?? 0}</strong><span>verification results</span></div>
              <div><strong className={report?.errors.length ? '' : 'success-text'}>{report?.errors.length ? 'Attention' : 'Clear'}</strong><span>{report?.errors.length ?? 0} errors</span></div>
            </section>

            <section className="glass-card instruction-card reveal">
              <GlassReflection />
              <div className="section-heading"><h2>Send instruction</h2><span>Encrypted · expires in 5 minutes</span></div>
              <form onSubmit={sendInstruction}>
                <label className="sr-only" htmlFor="instruction">Instruction for the selected agent</label>
                <textarea id="instruction" value={instructionText} onChange={(event) => setInstructionText(event.target.value)} placeholder="Describe the next bounded task" disabled={!report || relayState !== 'live'} />
                <button className="primary-button" type="submit" disabled={!instructionText.trim() || !report || relayState !== 'live'}><Send aria-hidden="true" />Send</button>
              </form>
              {instructionState && <p className="delivery-state" role="status">{instructionState}</p>}
            </section>

            <section className="glass-card activity-card reveal">
              <GlassReflection />
              <div className="section-heading"><h2>Live activity</h2><span>Meaningful updates only</span></div>
              <div className="timeline">
                {events.map((event) => (
                  <div className="event" key={event.time}>
                    <span className={`edge-node ${event.active ? 'is-active' : ''}`} />
                    <time>{event.time}</time>
                    <div><strong>{event.title}</strong><span>{event.detail}</span></div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="control-column" aria-label="Project controls">
            <section className="glass-card health-card reveal">
              <GlassReflection />
              <h2>Connection health</h2>
              <div className="status-row"><span className="status-dot safe" />Stable · encrypted</div>
              <p>Latency 84 ms · last heartbeat 4 sec</p>
              <div className="divider" />
              <span className="inline-meta"><Wifi aria-hidden="true" />Auto-reconnect enabled</span>
              {relayState !== 'live' && <button className="wake-button" type="button" onClick={() => void requestWake()}>Attempt wake</button>}
              {wakeState && <small className="wake-state" role="status">{wakeState}</small>}
            </section>

            <section className="glass-card approval-card reveal">
              <GlassReflection />
              <h2>Approval boundary</h2>
              <p>Start, pause, resume, and force stop require your device biometric or PIN.</p>
              <span className="risk-label">No pending request</span>
              <div className="button-row"><button className="secondary-button approval-info" type="button" disabled>Protected <ShieldCheck aria-hidden="true" /></button></div>
            </section>

            <section className="glass-card controls-card reveal">
              <GlassReflection />
              <h2>Quick controls</h2>
              <button className="control-button" type="button" disabled={!report || relayState !== 'live'} onClick={() => void sendSensitiveAction(report?.task_state === 'running' ? 'pause_task' : 'start_task', report?.task_state === 'running' ? 'Pause the active agent at the operating-system boundary.' : instructionText.trim() || 'Continue the approved project task.')}><Pause aria-hidden="true" />{report?.task_state === 'running' ? 'Pause agent' : 'Start approved agent'}</button>
              <p>Emergency stop requires PIN or biometrics</p>
            </section>

            <button className="glass-card emergency-button reveal" type="button" disabled={!report || report.task_state !== 'running' || relayState !== 'live'} onClick={() => void sendSensitiveAction('force_stop_fallback', 'Emergency stop the active agent process and its child processes.')}>
              <GlassReflection />
              <CircleStop aria-hidden="true" />
              <span><strong>Emergency stop</strong><small>Ends the active agent process</small></span>
            </button>
          </aside>
        </div>
      </main>

      <nav className="mobile-nav glass-surface" aria-label="Mobile navigation">
        {[
          ['Status', Activity],
          ['Devices', Laptop],
          ['Projects', FolderKanban],
          ['More', SlidersHorizontal],
        ].map(([label, Icon], index) => {
          const NavIcon = Icon as typeof Activity
          return <button className={index === 0 ? 'is-active' : ''} type="button" key={label as string}><NavIcon aria-hidden="true" /><span>{label as string}</span></button>
        })}
      </nav>
      <span className="sr-only" aria-live="polite">{motionPaused ? 'Ambient motion paused' : 'Ambient motion running'}</span>
    </div>
  )
}
