-- Simplify sponsor statuses to active/archived. Paused sponsors become archived
-- and can be reactivated from the archive at any time.
UPDATE sponsors SET status = 'archived' WHERE status = 'paused';

CREATE TABLE sponsors_new (
  id                      INTEGER PRIMARY KEY,
  name                    TEXT    NOT NULL,
  tagline                 TEXT,
  link_url                TEXT    NOT NULL,
  logo_media_id           INTEGER NOT NULL REFERENCES media(id),
  logo_has_own_background INTEGER NOT NULL DEFAULT 0,
  card_palette            TEXT    NOT NULL CHECK (card_palette IN ('transparent','purple','warm-neutral','cool-neutral')),
  weight                  INTEGER NOT NULL DEFAULT 1 CHECK (weight >= 1 AND weight <= 100),
  status                  TEXT    NOT NULL CHECK (status IN ('active','archived')),
  active_from             TEXT,
  active_until            TEXT,
  notes                   TEXT,
  display_order           INTEGER NOT NULL,
  created_at              TEXT    NOT NULL,
  updated_at              TEXT    NOT NULL
);

INSERT INTO sponsors_new (
  id, name, tagline, link_url, logo_media_id, logo_has_own_background,
  card_palette, weight, status, active_from, active_until, notes,
  display_order, created_at, updated_at
)
SELECT
  id, name, tagline, link_url, logo_media_id, logo_has_own_background,
  card_palette, weight, status, active_from, active_until, notes,
  display_order, created_at, updated_at
FROM sponsors;

DROP TABLE sponsors;
ALTER TABLE sponsors_new RENAME TO sponsors;
CREATE INDEX sponsors_active_window_idx ON sponsors(status, active_from, active_until);
