-- Simplify editorial statuses: Vorstand and Training entries are always active,
-- and News entries are always published. Normalize any legacy non-active rows.
UPDATE vorstand SET status = 'active' WHERE status <> 'active';
UPDATE training_slots SET status = 'active' WHERE status <> 'active';
UPDATE news
   SET status = 'published',
       publish_at = COALESCE(publish_at, created_at)
 WHERE status NOT IN ('published', 'deleted');
DELETE FROM news WHERE status = 'deleted';
