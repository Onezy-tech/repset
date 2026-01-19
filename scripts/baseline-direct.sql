-- Direct SQL to baseline your production database
-- Run this in your Neon database console or via psql

-- Create the _prisma_migrations table if it doesn't exist
CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" VARCHAR(36) PRIMARY KEY,
    "checksum" VARCHAR(64) NOT NULL,
    "finished_at" TIMESTAMPTZ,
    "migration_name" VARCHAR(255) NOT NULL,
    "logs" TEXT,
    "rolled_back_at" TIMESTAMPTZ,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "applied_steps_count" INTEGER NOT NULL DEFAULT 0
);

-- Insert all migrations as already applied
INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "rolled_back_at", "started_at", "applied_steps_count")
VALUES 
    (gen_random_uuid()::text, '', NOW(), '0_init', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20241225_remove_redundant_clerkid_index', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20251221115008_base', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20251226221415_add_comprehensive_notification_system', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20260104003353_change_biometric_id_to_string', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20260106230725_remove_calculated_financial_fields', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20260114_add_pause_membership_feature', NULL, NULL, NOW(), 1),
    (gen_random_uuid()::text, '', NOW(), '20260116173223_add_biometric_id_to_staff_profile', NULL, NULL, NOW(), 1)
ON CONFLICT (migration_name) DO NOTHING;

-- Verify the migrations were inserted
SELECT migration_name, finished_at FROM "_prisma_migrations" ORDER BY started_at;
