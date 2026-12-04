CREATE TABLE IF NOT EXISTS admin_login_rate_limits (
  address_hash CHAR(64) PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL,
  attempts SMALLINT NOT NULL CHECK (attempts BETWEEN 1 AND 5)
);

REVOKE ALL ON admin_login_rate_limits FROM PUBLIC;