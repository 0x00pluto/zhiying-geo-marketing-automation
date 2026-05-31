-- p0_features
-- Target: SQLite (local dev)
-- 配对文件: supabase/migrations/20260531000001_p0_features.sql (PostgreSQL)

ALTER TABLE `tenants` ADD COLUMN `package_plan` text;--> statement-breakpoint
ALTER TABLE `contents` ADD COLUMN `suggested_channel_ids` text;--> statement-breakpoint
CREATE TABLE `client_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`tenant_id` text NOT NULL,
	`client_id` text NOT NULL,
	`file_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`size` integer NOT NULL,
	`storage_path` text NOT NULL,
	`uploaded_by` text,
	`created_at` text NOT NULL
);
