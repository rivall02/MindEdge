-- Explicit per-account consent for generic external notifications. Absence means off.
CREATE TABLE IF NOT EXISTS notification_preferences (
  account_id VARCHAR(64) PRIMARY KEY REFERENCES accounts(account_id) ON DELETE CASCADE,
  channel VARCHAR(16) NOT NULL CHECK (channel IN ('telegram', 'whatsapp')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
