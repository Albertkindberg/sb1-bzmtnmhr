/*
  # Create increment_usage function

  1. New Functions
    - `increment_usage` - Updates postcodes_used and api_calls_used for a user
  
  2. Security
    - Function uses SECURITY DEFINER to allow updates
    - Only increments existing user records
*/

CREATE OR REPLACE FUNCTION increment_usage(
  user_id uuid,
  postcodes_used integer,
  api_calls_used integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE usage_tracking 
  SET 
    postcodes_used = COALESCE(usage_tracking.postcodes_used, 0) + postcodes_used,
    api_calls_used = COALESCE(usage_tracking.api_calls_used, 0) + api_calls_used
  WHERE usage_tracking.user_id = increment_usage.user_id;
  
  -- If no row was updated, the user doesn't exist in usage_tracking
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found in usage_tracking table';
  END IF;
END;
$$;