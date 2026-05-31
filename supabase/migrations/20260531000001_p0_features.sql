-- p0_features
-- Target: Supabase (PostgreSQL)
-- P0: package_plan, suggested_channel_ids, client_attachments

ALTER TABLE IF EXISTS tenants
  ADD COLUMN IF NOT EXISTS package_plan text;

ALTER TABLE IF EXISTS contents
  ADD COLUMN IF NOT EXISTS suggested_channel_ids text;

CREATE TABLE IF NOT EXISTS client_attachments (
  id text PRIMARY KEY NOT NULL,
  tenant_id text NOT NULL,
  client_id text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size integer NOT NULL,
  storage_path text NOT NULL,
  uploaded_by text,
  created_at text NOT NULL
);
