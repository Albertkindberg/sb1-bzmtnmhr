/*
  # Convert to Credits-Based Usage System (with view updates)

  This migration consolidates separate postcodes_used and api_calls_used tracking
  into a unified credits system where:
  - 1 postcode check = 1 credit
  - 1 API call = 1 credit

  ## Changes

  1. **Data Migration**
     - Combine existing postcodes_used + api_calls_used into credits_used
     - Combine existing limits into unified credit_limit
     - Preserve all existing usage data

  2. **Schema Changes**
     - Add credits_used columns to tables
     - Drop and recreate views with new column names
     - Drop old columns
     - Update functions

  3. **Security**
     - Maintains all existing RLS policies
*/

-- Step 1: Add new credits_used column to org_usage_counters and migrate data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE org_usage_counters ADD COLUMN credits_used bigint DEFAULT 0;
    UPDATE org_usage_counters
    SET credits_used = COALESCE(postcodes_used, 0) + COALESCE(api_calls_used, 0);
  END IF;
END $$;

-- Step 2: Add new credits_used column to user_usage_counters and migrate data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE user_usage_counters ADD COLUMN credits_used bigint DEFAULT 0;
    UPDATE user_usage_counters
    SET credits_used = COALESCE(postcodes_used, 0) + COALESCE(api_calls_used, 0);
  END IF;
END $$;

-- Step 3: Add new credits_used column to api_key_usage_counters and migrate data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'api_key_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE api_key_usage_counters ADD COLUMN credits_used bigint DEFAULT 0;
    UPDATE api_key_usage_counters
    SET credits_used = COALESCE(postcodes_used, 0) + COALESCE(api_calls_used, 0);
  END IF;
END $$;

-- Step 4: Add new credit_limit column to org_usage_settings and migrate data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_settings' AND column_name = 'credit_limit'
  ) THEN
    ALTER TABLE org_usage_settings ADD COLUMN credit_limit bigint DEFAULT 20000;
    UPDATE org_usage_settings
    SET credit_limit = GREATEST(COALESCE(postcode_limit, 20000), COALESCE(api_call_limit, 10000));
  END IF;
END $$;

-- Step 5: Drop views that depend on old columns
DROP VIEW IF EXISTS v_org_usage CASCADE;
DROP VIEW IF EXISTS v_org_usage_with_limits CASCADE;
DROP VIEW IF EXISTS v_user_usage CASCADE;
DROP VIEW IF EXISTS v_api_key_usage CASCADE;
DROP VIEW IF EXISTS my_org_overview CASCADE;

-- Step 6: Drop old columns
ALTER TABLE org_usage_counters DROP COLUMN IF EXISTS postcodes_used;
ALTER TABLE org_usage_counters DROP COLUMN IF EXISTS api_calls_used;
ALTER TABLE user_usage_counters DROP COLUMN IF EXISTS postcodes_used;
ALTER TABLE user_usage_counters DROP COLUMN IF EXISTS api_calls_used;
ALTER TABLE api_key_usage_counters DROP COLUMN IF EXISTS postcodes_used;
ALTER TABLE api_key_usage_counters DROP COLUMN IF EXISTS api_calls_used;
ALTER TABLE org_usage_settings DROP COLUMN IF EXISTS postcode_limit;
ALTER TABLE org_usage_settings DROP COLUMN IF EXISTS api_call_limit;

-- Step 7: Recreate views with credits columns
CREATE OR REPLACE VIEW v_org_usage AS
SELECT 
  o.id AS org_id,
  o.name AS org_name,
  c.credits_used,
  c.last_updated
FROM organizations o
LEFT JOIN org_usage_counters c ON c.org_id = o.id;

CREATE OR REPLACE VIEW v_org_usage_with_limits AS
SELECT 
  o.id AS org_id,
  o.name AS org_name,
  c.credits_used,
  c.last_updated,
  c.cycle_started_at,
  s.credit_limit,
  s.warn_threshold,
  s.enforcement_mode,
  GREATEST(s.credit_limit - c.credits_used, 0) AS credits_remaining,
  CASE
    WHEN c.credits_used >= s.credit_limit THEN 'over'
    WHEN (c.credits_used::numeric / NULLIF(s.credit_limit, 0)::numeric) >= s.warn_threshold THEN 'near'
    ELSE 'ok'
  END AS status
FROM organizations o
JOIN org_usage_counters c ON c.org_id = o.id
JOIN org_usage_settings s ON s.org_id = o.id;

CREATE OR REPLACE VIEW v_user_usage AS
SELECT 
  u.org_id,
  p.id AS user_id,
  COALESCE(p.email, p.id::text) AS user_label,
  u.credits_used,
  u.last_updated
FROM user_usage_counters u
LEFT JOIN profiles p ON p.id = u.user_id;

CREATE OR REPLACE VIEW v_api_key_usage AS
SELECT 
  a.org_id,
  a.api_key_id,
  COALESCE(k.label, a.api_key_id::text) AS api_key_label,
  a.credits_used,
  a.last_updated
FROM api_key_usage_counters a
LEFT JOIN api_keys k ON k.id = a.api_key_id;

CREATE OR REPLACE VIEW my_org_overview AS
SELECT 
  o.id AS org_id,
  o.name AS org_name,
  k.id AS api_key_id,
  k.label AS api_key_label,
  k.api_key,
  k.revoked_at,
  c.credits_used,
  c.last_updated
FROM organizations o
JOIN organization_members m ON m.org_id = o.id
JOIN api_keys k ON k.org_id = o.id
LEFT JOIN api_key_usage_counters c ON c.api_key_id = k.id
WHERE m.user_id = auth.uid();

-- Step 8: Update increment_usage function to use credits
DROP FUNCTION IF EXISTS increment_usage(uuid, integer, integer);

CREATE OR REPLACE FUNCTION increment_usage(
  p_user_id uuid,
  p_credits integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE usage_tracking
  SET credits_used = COALESCE(usage_tracking.credits_used, 0) + p_credits
  WHERE user_id = p_user_id;
END;
$$;

-- Step 9: Update handle_new_user function to initialize with credits
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  v_org_id uuid;
  v_org_name text;
BEGIN
  v_org_name := COALESCE(NEW.email, 'User') || '''s Organization';

  INSERT INTO public.profiles (id, plan, email, created_at, updated_at)
  VALUES (NEW.id, 'free', NEW.email, NOW(), NOW())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.organizations (id, name, owner_user, created_at, metadata)
  VALUES (gen_random_uuid(), v_org_name, NEW.id, NOW(), '{}'::jsonb)
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_members (org_id, user_id, role, invited_at, accepted_at)
  VALUES (v_org_id, NEW.id, 'admin', NOW(), NOW());

  INSERT INTO public.org_usage_counters (org_id, credits_used, last_updated, cycle_started_at)
  VALUES (v_org_id, 0, NOW(), NOW());

  INSERT INTO public.user_usage_counters (org_id, user_id, credits_used, last_updated)
  VALUES (v_org_id, NEW.id, 0, NOW());

  INSERT INTO public.org_usage_settings (
    org_id, credit_limit, warn_threshold, cycle_anchor_day, enforcement_mode, updated_at
  )
  VALUES (v_org_id, 20000, 0.80, 1, 'none', NOW());

  RETURN NEW;
END;
$$;

-- Add helpful comments
COMMENT ON COLUMN org_usage_counters.credits_used IS 'Total credits used (1 credit = 1 postcode check or 1 API call)';
COMMENT ON COLUMN user_usage_counters.credits_used IS 'Total credits used by this user';
COMMENT ON COLUMN api_key_usage_counters.credits_used IS 'Total credits used by this API key';
COMMENT ON COLUMN org_usage_settings.credit_limit IS 'Maximum credits allowed per billing cycle';
COMMENT ON FUNCTION increment_usage(uuid, integer) IS 'Increments credit usage for a user';
