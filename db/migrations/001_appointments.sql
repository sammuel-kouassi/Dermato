CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  kind VARCHAR(16) NOT NULL CHECK (kind IN ('in_person', 'video', 'audio')),
  scheduled_at TIMESTAMPTZ NOT NULL UNIQUE,
  time_zone VARCHAR(80) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
  consent_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointment_rate_limits (
  email_hash CHAR(64) NOT NULL,
  bucket_start TIMESTAMPTZ NOT NULL,
  attempts SMALLINT NOT NULL CHECK (attempts BETWEEN 1 AND 3),
  PRIMARY KEY (email_hash, bucket_start)
);

REVOKE ALL ON appointments, appointment_rate_limits FROM PUBLIC;