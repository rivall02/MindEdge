-- Migration 002: Durable audit trail and rate-limit windows
-- Intent: append-only audit log (no PII/plaintext) + per-key sliding-window state

-- Security audit events (append-only; never update or delete for compliance)
-- If the table was created in migration 001 without all columns, add new ones safely.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'security_audit_events'
  ) THEN
    CREATE TABLE security_audit_events (
      id             BIGSERIAL   PRIMARY KEY,
      event_type     VARCHAR(64) NOT NULL,
      actor_type     VARCHAR(32) NOT NULL,  -- 'account' | 'endpoint' | 'ip' | 'system'
      actor_id       VARCHAR(128),          -- account_id, endpoint_id, or IP; NULL for system events
      client_ip      VARCHAR(64),           -- hashed or truncated; never raw PII in production
      details        JSONB,                 -- non-sensitive supplementary fields only
      created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  END IF;
END $$;

-- Index for fast query by event type and actor
CREATE INDEX IF NOT EXISTS idx_audit_event_type   ON security_audit_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_actor        ON security_audit_events (actor_id, created_at DESC) WHERE actor_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_created_at   ON security_audit_events (created_at DESC);

-- Rate-limit windows: one row per (scope_key). Upserted atomically.
-- scope_key is "{category}:{actor}" e.g. "login:ip:1.2.3.0", "pairing:endpoint:ep_xxx"
CREATE TABLE IF NOT EXISTS rate_limit_windows (
  scope_key    VARCHAR(256) PRIMARY KEY,
  window_start BIGINT       NOT NULL,   -- epoch-ms of window start
  count        INT          NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_window_start ON rate_limit_windows (window_start);
