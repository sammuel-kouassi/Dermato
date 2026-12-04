-- Prise de rendez-vous v2 : disponibilités réelles, motif, lien patient, salle d'appel.

-- Horaires hebdomadaires du cabinet (heure locale du cabinet, Africa/Abidjan).
CREATE TABLE IF NOT EXISTS availability_rules (
  id SERIAL PRIMARY KEY,
  weekday SMALLINT NOT NULL CHECK (weekday BETWEEN 0 AND 6), -- 0 = dimanche
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  slot_minutes SMALLINT NOT NULL DEFAULT 30 CHECK (slot_minutes BETWEEN 10 AND 120),
  CHECK (start_time < end_time)
);

-- Fermetures ponctuelles (congés, formation…), dates incluses.
CREATE TABLE IF NOT EXISTS availability_exceptions (
  id SERIAL PRIMARY KEY,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  label VARCHAR(120) NOT NULL DEFAULT '',
  CHECK (ends_on >= starts_on)
);

-- Horaires de départ, modifiables ensuite depuis /admin.
INSERT INTO availability_rules (weekday, start_time, end_time, slot_minutes)
SELECT * FROM (VALUES
  (1, TIME '08:30', TIME '12:30', 30), (1, TIME '14:30', TIME '17:30', 30),
  (2, TIME '08:30', TIME '12:30', 30), (2, TIME '14:30', TIME '17:30', 30),
  (3, TIME '08:30', TIME '12:30', 30), (3, TIME '14:30', TIME '17:30', 30),
  (4, TIME '08:30', TIME '12:30', 30), (4, TIME '14:30', TIME '17:30', 30),
  (5, TIME '08:30', TIME '12:30', 30), (5, TIME '14:30', TIME '17:30', 30),
  (6, TIME '09:00', TIME '12:00', 30)
) AS defaults(weekday, start_time, end_time, slot_minutes)
WHERE NOT EXISTS (SELECT 1 FROM availability_rules);

ALTER TABLE appointments
  ADD COLUMN IF NOT EXISTS reason VARCHAR(40) NOT NULL DEFAULT 'autre',
  ADD COLUMN IF NOT EXISTS manage_token_hash CHAR(64),
  ADD COLUMN IF NOT EXISTS call_room_url VARCHAR(200),
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancelled_by VARCHAR(10) CHECK (cancelled_by IN ('patient', 'cabinet')),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS appointments_manage_token_hash_key ON appointments (manage_token_hash);

-- Un créneau annulé doit pouvoir être repris : l'unicité ne porte que sur les rendez-vous actifs.
ALTER TABLE appointments DROP CONSTRAINT IF EXISTS appointments_scheduled_at_key;
CREATE UNIQUE INDEX IF NOT EXISTS appointments_active_slot_key
  ON appointments (scheduled_at) WHERE status IN ('pending', 'confirmed');

REVOKE ALL ON availability_rules, availability_exceptions FROM PUBLIC;
