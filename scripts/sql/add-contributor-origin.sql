BEGIN;

ALTER TABLE contributor_payments
  ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'site';

ALTER TABLE contributor_payments
  ADD CONSTRAINT contributor_payments_origin_check CHECK (origin IN ('site', 'app'));

COMMIT;
