CREATE TABLE pageviews (
  day    TEXT    NOT NULL,
  bucket TEXT    NOT NULL,
  count  INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bucket)
);
