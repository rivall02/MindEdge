export const protocolVersion = '1.0' as const

export type ProtocolVersion = typeof protocolVersion
export type Identifier = string
export type IsoDateTime = string

export interface TargetIdentity {
  account_id: Identifier
  device_id: Identifier
  project_id: Identifier
  agent_id: Identifier
  task_id: Identifier
  adapter_id: Identifier
}

export type CapabilityName =
  | 'observe_status' | 'observe_progress' | 'observe_logs' | 'observe_errors'
  | 'observe_tests' | 'observe_builds' | 'send_instruction' | 'start_task'
  | 'pause_task' | 'resume_task' | 'safe_stop' | 'force_stop_fallback'
  | 'stream_events' | 'read_project_evidence'

export type CapabilityState = 'supported' | 'unsupported' | 'unavailable' | 'denied' | 'degraded'
export type TaskState = 'discovered' | 'ready' | 'starting' | 'running' | 'waiting_for_input' | 'paused' | 'stopping' | 'stopped' | 'completed' | 'failed' | 'interrupted' | 'unknown'
export type VerificationState = 'observed' | 'verified' | 'reported' | 'inferred' | 'conflicting'
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical'

export interface Capability {
  name: CapabilityName
  state: CapabilityState
  reason?: string
}

export interface Evidence {
  contract_kind: 'evidence'
  protocol_version: ProtocolVersion
  evidence_id: Identifier
  kind: 'process' | 'log' | 'command' | 'file_change' | 'git' | 'test' | 'build' | 'network' | 'resource' | 'user_input' | 'agent_report'
  observed_at: IsoDateTime
  source: string
  scope: string
  summary: string
  content_reference?: string
  verification_state: VerificationState
  confidence?: number
  sensitivity: 'public' | 'internal' | 'sensitive' | 'secret'
  integrity_reference?: string
}

export interface EventEnvelope extends TargetIdentity {
  contract_kind: 'event'
  protocol_version: ProtocolVersion
  event_id: Identifier
  event_type: string
  occurred_at: IsoDateTime
  received_at: IsoDateTime
  sequence_or_cursor: string
  severity: 'debug' | 'info' | 'warning' | 'error' | 'critical'
  source: string
  payload: Record<string, unknown>
  evidence_refs: Identifier[]
}

export interface InstructionRequest extends TargetIdentity {
  contract_kind: 'instruction'
  protocol_version: ProtocolVersion
  instruction_id: Identifier
  instruction_text: string
  requested_capabilities: CapabilityName[]
  risk_level: RiskLevel
  idempotency_key: string
  created_at: IsoDateTime
  expires_at: IsoDateTime
}

export interface ApprovalRequest extends TargetIdentity {
  contract_kind: 'approval'
  protocol_version: ProtocolVersion
  approval_id: Identifier
  action: string
  consequence: string
  risk_level: 'high' | 'critical'
  requested_at: IsoDateTime
  expires_at: IsoDateTime
  step_up_method: 'biometric_or_pin'
}

export interface ApprovalDecision extends TargetIdentity {
  contract_kind: 'approval_decision'
  protocol_version: ProtocolVersion
  approval_id: Identifier
  action_id: Identifier
  decision: 'approved' | 'denied'
  step_up_method: 'biometric_or_pin'
  decided_at: IsoDateTime
  expires_at: IsoDateTime
}

export interface ProjectReport extends TargetIdentity {
  contract_kind: 'report'
  protocol_version: ProtocolVersion
  report_id: Identifier
  generated_at: IsoDateTime
  task_state: TaskState
  connection_state: 'online' | 'degraded' | 'reconnecting' | 'sleeping' | 'offline' | 'connector_stopped'
  completed_work: string[]
  current_work: string
  recent_changes: string[]
  verification_results: string[]
  errors: string[]
  warnings: string[]
  required_user_action: string | null
  next_expected_update: IsoDateTime | null
  evidence_refs: Identifier[]
  limitations: string[]
}

export interface EncryptedEnvelope {
  contract_kind: 'encrypted_envelope'
  protocol_version: ProtocolVersion
  message_id: Identifier
  sender_endpoint_id: Identifier
  recipient_endpoint_id: Identifier
  message_type_class: 'event' | 'instruction' | 'approval' | 'report' | 'receipt'
  created_at: IsoDateTime
  expires_at: IsoDateTime
  sequence_or_nonce: string
  ciphertext: string
  authentication_data: string
}

export type MindEdgeContract = Evidence | EventEnvelope | InstructionRequest | ApprovalRequest | ApprovalDecision | ProjectReport | EncryptedEnvelope
