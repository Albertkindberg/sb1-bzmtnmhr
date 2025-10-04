/*
  # Automatic User Provisioning on Signup
  
  This migration creates a database trigger that automatically provisions all required
  records when a new user signs up through Supabase Auth.
  
  ## What Gets Created
  
  When a new user is created in auth.users, the following records are automatically created:
  
  1. **Profile Record** (`profiles` table)
     - Creates a profile with plan='free' by default
     - Links to the auth user via ID
     - Stores user email for easy access
  
  2. **Organization Record** (`organizations` table)
     - Creates a default organization for the user
     - Organization name defaults to "{email}'s Organization"
     - User becomes the owner of this organization
  
  3. **Organization Membership** (`organization_members` table)
     - Adds user as 'admin' member of their organization
     - Sets accepted_at to now() (auto-accepted for owner)
  
  4. **Usage Tracking Records**
     - `org_usage_counters`: Initializes org-level usage counters
     - `user_usage_counters`: Initializes user-level usage counters
     - Both start at 0 for api_calls_used and postcodes_used
  
  5. **Usage Settings** (`org_usage_settings`)
     - Sets default limits (10000 API calls, 20000 postcodes)
     - Sets warn threshold at 80%
     - Sets cycle anchor to day 1 of month
     - Sets enforcement mode to 'none'
  
  ## Security
  
  - Function runs with SECURITY DEFINER to allow insertion into all tables
  - Trigger only fires on INSERT to auth.users
  - Uses transactions implicitly (all or nothing)
  
  ## Notes
  
  - This replaces any manual user provisioning process
  - Ensures data consistency across all related tables
  - Prevents the issue where users have incomplete records
*/

-- Create the automatic user provisioning function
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
  
  -- 4. Create organization usage counters
  INSERT INTO public.org_usage_counters (org_id, api_calls_used, postcodes_used, last_updated, cycle_started_at)
  VALUES (
    v_org_id,
    0,
    0,
    NOW(),
    NOW()
  );
  
  -- 5. Create user usage counters
  INSERT INTO public.user_usage_counters (org_id, user_id, api_calls_used, postcodes_used, last_updated)
  VALUES (
    v_org_id,
    NEW.id,
    0,
    0,
    NOW()
  );
  
  -- 6. Create organization usage settings (default limits)
  INSERT INTO public.org_usage_settings (
    org_id,
    api_call_limit,
    postcode_limit,
    warn_threshold,
    cycle_anchor_day,
    enforcement_mode,
    updated_at
  )
  VALUES (
    v_org_id,
    10000,
    20000,
    0.80,
    1,
    'none',
    NOW()
  );
  
  RETURN NEW;
END;
$$;

-- Drop the trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Add helpful comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically provisions all required records when a new user signs up';
