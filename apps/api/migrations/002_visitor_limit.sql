-- Up Migration

CREATE TABLE visitor_usage (
  day           date NOT NULL,
  -- A keyed hash of the address, never the address itself.
  visitor       text NOT NULL,
  conversations integer NOT NULL,
  PRIMARY KEY (day, visitor)
);

-- Down Migration

DROP TABLE visitor_usage;
