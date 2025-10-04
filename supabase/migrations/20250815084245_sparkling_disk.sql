/*
  # Fix increment_usage function with proper parameter naming

  1. Database Function Updates
    - Drop and recreate increment_usage function with prefixed parameter names
    - Use p_postcodes_used and p_api_calls_used to avoid column name conflicts
    - Properly reference table columns vs parameters

  2. Security
    - Maintains SECURITY DEFINER for proper permissions
    - Continues to work with authenticated users
*/

-- Drop the existing function
DROP FUNCTION IF EXISTS increment_usage(uuid, integer, integer);

-- Create the function with properly prefixed parameters
CREATE OR REPLACE FUNCTION increment_usage(
  p_user_id uuid,
  p_postcodes_used integer,
  p_api_calls_used integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE usage_tracking 
  SET 
    postcodes_used = COALESCE(usage_tracking.postcodes_used, 0) + p_postcodes_used,
    api_calls_used = COALESCE(usage_tracking.api_calls_used, 0) + p_api_calls_used
  WHERE user_id = p_user_id;
END;
$$;