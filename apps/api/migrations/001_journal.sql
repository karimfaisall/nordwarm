-- Up Migration

CREATE TABLE conversations (
  id               uuid PRIMARY KEY,
  language         text NOT NULL,
  device_id        text NOT NULL,
  -- The worker currently running a step. A leftover owner with an expired lease
  -- means that worker died.
  lease_owner      text,
  lease_expires_at timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- Append only. The primary key doubles as the optimistic lock: two writers that
-- started from the same state compete for the same seq, and one of them loses.
CREATE TABLE journal (
  conversation_id uuid NOT NULL REFERENCES conversations (id) ON DELETE CASCADE,
  seq             integer NOT NULL,
  event           jsonb NOT NULL,
  recorded_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, seq)
);

-- The database itself refuses a second booking, whatever the application does.
CREATE UNIQUE INDEX one_booking_per_conversation
  ON journal (conversation_id)
  WHERE event ->> 'type' = 'visit_booked';

CREATE INDEX conversations_created_at ON conversations (created_at);

CREATE TABLE model_usage (
  day   date PRIMARY KEY,
  units numeric NOT NULL
);

-- Down Migration

DROP TABLE model_usage;
DROP TABLE journal;
DROP TABLE conversations;
