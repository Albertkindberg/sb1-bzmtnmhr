/*
  # Convert to Credits-Based Usage System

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
     - Rename columns in org_usage_counters table
     - Rename columns in user_usage_counters table
     - Rename columns in org_usage_settings table
     - Update increment_usage function to use single credits parameter
     - Update handle_new_user trigger function

  3. **Security**
     - Maintains all existing RLS policies
     - No changes to security model
*/

-- Step 1: Add new credits_used column to org_usage_counters and migrate data
DO $$
BEGIN
  -- Add credits_used column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE org_usage_counters ADD COLUMN credits_used bigint DEFAULT 0;

    -- Migrate existing data: combine postcodes_used + api_calls_used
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

    -- Migrate existing data
    UPDATE user_usage_counters
    SET credits_used = COALESCE(postcodes_used, 0) + COALESCE(api_calls_used, 0);
  END IF;
END $$;

-- Step 3: Add new credit_limit column to org_usage_settings and migrate data
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_settings' AND column_name = 'credit_limit'
  ) THEN
    ALTER TABLE org_usage_settings ADD COLUMN credit_limit bigint DEFAULT 20000;

    -- Migrate existing data: use the higher of the two limits
    UPDATE org_usage_settings
    SET credit_limit = GREATEST(COALESCE(postcode_limit, 0), COALESCE(api_call_limit, 0));
  END IF;
END $$;

-- Step 4: Drop old columns (only if new columns exist and data is migrated)
DO $$
BEGIN
  -- Drop from org_usage_counters
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE org_usage_counters DROP COLUMN IF EXISTS postcodes_used;
    ALTER TABLE org_usage_counters DROP COLUMN IF EXISTS api_calls_used;
  END IF;

  -- Drop from user_usage_counters
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_usage_counters' AND column_name = 'credits_used'
  ) THEN
    ALTER TABLE user_usage_counters DROP COLUMN IF EXISTS postcodes_used;
    ALTER TABLE user_usage_counters DROP COLUMN IF EXISTS api_calls_used;
  END IF;

  -- Drop from org_usage_settings
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'org_usage_settings' AND column_name = 'credit_limit'
  ) THEN
    ALTER TABLE org_usage_settings DROP COLUMN IF EXISTS postcode_limit;
    ALTER TABLE org_usage_settings DROP COLUMN IF EXISTS api_call_limit;
  END IF;
END $$;

-- Step 5: Update increment_usage function to use credits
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

-- Step 6: Update handle_new_user function to initialize with credits
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  v_org_id uuid;
  v_org_name text;
BEGIN
  -- Generate organization name from email
  v_org_name := COALESCE(NEW.email, 'User') || '''s Organization';

  -- 1. Create profile record
  INSERT INTO public.profiles (id, plan, email, created_at, updated_at)
  VALUES (
    NEW.id,
    'free',
    NEW.email,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;

  -- 2. Create organization
  INSERT INTO public.organizations (id, name, owner_user, created_at, metadata)
  VALUES (
    gen_random_uuid(),
    v_org_name,
    NEW.id,
    NOW(),
    '{}'::jsonb
  )
  RETURNING id INTO v_org_id;

  -- 3. Create organization membership (auto-accepted for owner)
  INSERT INTO public.organization_members (org_id, user_id, role, invited_at, accepted_at)
  VALUES (
    v_org_id,
    NEW.id,
    'admin',
    NOW(),
    NOW()
  );

  -- 4. Create organization usage counters with credits
  INSERT INTO public.org_usage_counters (org_id, credits_used, last_updated, cycle_started_at)
  VALUES (
    v_org_id,
    0,
    NOW(),
    NOW()
  );

  -- 5. Create user usage counters with credits
  INSERT INTO public.user_usage_counters (org_id, user_id, credits_used, last_updated)
  VALUES (
    v_org_id,
    NEW.id,
    0,
    NOW()
  );

  -- 6. Create organization usage settings with unified credit limit
  INSERT INTO public.org_usage_settings (
    org_id,
    credit_limit,
    warn_threshold,
    cycle_anchor_day,
    enforcement_mode,
    updated_at
  )
  VALUES (
    v_org_id,
    20000,
    0.80,
    1,
    'none',
    NOW()
  );

  RETURN NEW;
END;
$$;

-- Add helpful comments
COMMENT ON COLUMN org_usage_counters.credits_used IS 'Total credits used (1 credit = 1 postcode check or 1 API call)';
COMMENT ON COLUMN user_usage_counters.credits_used IS 'Total credits used by this user (1 credit = 1 postcode check or 1 API call)';
COMMENT ON COLUMN org_usage_settings.credit_limit IS 'Maximum credits allowed per billing cycle';
COMMENT ON FUNCTION increment_usage(uuid, integer) IS 'Increments credit usage for a user';
