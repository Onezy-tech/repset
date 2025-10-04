-- Migration script to remove old pair code system and use new PairCode table
-- Run this script on your database after deploying the new code

-- 1. Create the pair_codes table if it doesn't exist
CREATE TABLE IF NOT EXISTS pair_codes (
  id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) UNIQUE NOT NULL,
  gym_id VARCHAR(36) NOT NULL,
  created_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  used_at TIMESTAMP NULL,
  device_id VARCHAR(100) NULL
);

-- 2. Create indexes for the pair_codes table
CREATE INDEX IF NOT EXISTS pair_codes_code_idx ON pair_codes(code);
CREATE INDEX IF NOT EXISTS pair_codes_gym_id_idx ON pair_codes(gym_id);
CREATE INDEX IF NOT EXISTS pair_codes_used_idx ON pair_codes(used);
CREATE INDEX IF NOT EXISTS pair_codes_expires_at_idx ON pair_codes(expires_at);
CREATE INDEX IF NOT EXISTS pair_codes_gym_id_used_idx ON pair_codes(gym_id, used);

-- 3. Add foreign key constraint
ALTER TABLE pair_codes ADD CONSTRAINT pair_codes_gym_id_fkey 
  FOREIGN KEY (gym_id) REFERENCES "Gym"(id) ON DELETE CASCADE;

-- 4. Migrate existing pair codes from Gym table to PairCode table
-- (Only migrate non-null pair codes that are still valid)
INSERT INTO pair_codes (code, gym_id, expires_at, created_at)
SELECT 
  "pairCode" as code,
  id as gym_id,
  NOW() + INTERVAL '30 minutes' as expires_at,
  NOW() as created_at
FROM "Gym" 
WHERE "pairCode" IS NOT NULL 
  AND "deletedAt" IS NULL
ON CONFLICT (code) DO NOTHING;

-- 5. Remove the pairCode column from Gym table
ALTER TABLE "Gym" DROP COLUMN IF EXISTS "pairCode";

-- 6. Remove the pairCode column from bridge_deployments table
ALTER TABLE bridge_deployments DROP COLUMN IF EXISTS pair_code;

-- 7. Update any remaining references in installation_commands table if needed
-- (This table might still reference pair codes, but they should now come from the pair_codes table)

-- Migration complete!
-- The new system now uses the pair_codes table for secure pair code management.