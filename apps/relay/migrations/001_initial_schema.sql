-- MindEdge Relay Schema Migration 001: Initial Schema
-- Enforces end-to-end encrypted storage: NO plaintext payloads or decrypted content are ever stored.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Accounts
CREATE TABLE IF NOT EXISTS accounts (
  account_id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_salt VARCHAR(64) NOT NULL,
  password_hash VARCHAR(128) NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  security_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Active user sessions (revoked upon security_version bump)
CREATE TABLE IF NOT EXISTS account_sessions (
  session_token VARCHAR(128) PRIMARY KEY,
  account_id VARCHAR(64) NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
  security_version INT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_account_id ON account_sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON account_sessions(expires_at);

-- Single-use tokens (email verification & account recovery)
CREATE TABLE IF NOT EXISTS account_tokens (
  token VARCHAR(128) PRIMARY KEY,
  token_type VARCHAR(32) NOT NULL, -- 'verification' | 'recovery'
  account_id VARCHAR(64) NOT NULL REFERENCES accounts(account_id) ON DELETE CASCADE,
  security_version INT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tokens_account_type ON account_tokens(account_id, token_type);

-- Hashed endpoint authentication credentials
CREATE TABLE IF NOT EXISTS endpoint_credentials (
  endpoint_id VARCHAR(64) PRIMARY KEY,
  token_hash VARCHAR(128) NOT NULL,
  account_id VARCHAR(64) REFERENCES accounts(account_id) ON DELETE CASCADE,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_endpoint_account ON endpoint_credentials(account_id);

-- Ephemeral pairing challenges
CREATE TABLE IF NOT EXISTS pairing_challenges (
  challenge VARCHAR(128) PRIMARY KEY,
  pairing_key VARCHAR(128),
  device_endpoint_id VARCHAR(64),
  device_public_key VARCHAR(128),
  claimed_by_account_id VARCHAR(64) REFERENCES accounts(account_id) ON DELETE SET NULL,
  pwa_endpoint_id VARCHAR(64),
  pwa_public_key VARCHAR(128),
  status VARCHAR(32) NOT NULL DEFAULT 'issued', -- 'issued' | 'claimed' | 'confirmed' | 'rejected'
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_pairing_expires ON pairing_challenges(expires_at);

-- Opaque ciphertext envelopes (Strictly ciphertext, sequence/nonce, auth data - NO PLAINTEXT!)
CREATE TABLE IF NOT EXISTS ciphertext_envelopes (
  message_id VARCHAR(64) PRIMARY KEY,
  contract_kind VARCHAR(32) NOT NULL DEFAULT 'encrypted_envelope',
  protocol_version VARCHAR(16) NOT NULL DEFAULT '1.0',
  sender_endpoint_id VARCHAR(64) NOT NULL,
  recipient_endpoint_id VARCHAR(64) NOT NULL,
  message_type_class VARCHAR(32) NOT NULL, -- 'report' | 'instruction' | 'approval' | 'receipt' | 'event'
  created_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  sequence_or_nonce VARCHAR(128) NOT NULL,
  ciphertext TEXT NOT NULL,
  authentication_data TEXT NOT NULL,
  deleted_by_recipient BOOLEAN NOT NULL DEFAULT FALSE,
  stored_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_envelopes_recipient ON ciphertext_envelopes(recipient_endpoint_id, deleted_by_recipient, created_at);
CREATE INDEX IF NOT EXISTS idx_envelopes_expires_at ON ciphertext_envelopes(expires_at);

-- Security audit events (No sensitive content/tokens)
CREATE TABLE IF NOT EXISTS security_audit_events (
  event_id BIGSERIAL PRIMARY KEY,
  event_type VARCHAR(64) NOT NULL,
  actor_type VARCHAR(32) NOT NULL, -- 'account' | 'endpoint' | 'system' | 'anonymous'
  actor_id VARCHAR(64),
  client_ip VARCHAR(64),
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON security_audit_events(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_event_type ON security_audit_events(event_type);
