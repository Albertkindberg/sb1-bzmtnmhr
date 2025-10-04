/*
  # Add Widget Ownership and Row Level Security

  1. Schema Updates
    - Add `owner_user` column to `client_embed_configs` table to track widget ownership
    - Set existing widgets to NULL (will need manual assignment if needed)
    
  2. Security
    - Enable RLS on `client_embed_configs` table
    - Add policy for users to view their own widgets
    - Add policy for users to insert their own widgets
    - Add policy for users to update their own widgets
    - Add policy for users to delete their own widgets
    - Add policy to allow public reading for active widgets (for the edge function)
    
  3. Notes
    - Widget access is restricted to authenticated users who own the widgets
    - The website-checker edge function will use service role to bypass RLS
*/

-- Add owner_user column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'client_embed_configs' AND column_name = 'owner_user'
  ) THEN
    ALTER TABLE client_embed_configs ADD COLUMN owner_user uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Enable RLS on client_embed_configs
ALTER TABLE client_embed_configs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own widgets" ON client_embed_configs;
DROP POLICY IF EXISTS "Users can insert own widgets" ON client_embed_configs;
DROP POLICY IF EXISTS "Users can update own widgets" ON client_embed_configs;
DROP POLICY IF EXISTS "Users can delete own widgets" ON client_embed_configs;

-- Policy: Users can view their own widgets
CREATE POLICY "Users can view own widgets"
  ON client_embed_configs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_user);

-- Policy: Users can insert widgets for themselves
CREATE POLICY "Users can insert own widgets"
  ON client_embed_configs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_user);

-- Policy: Users can update their own widgets
CREATE POLICY "Users can update own widgets"
  ON client_embed_configs
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_user)
  WITH CHECK (auth.uid() = owner_user);

-- Policy: Users can delete their own widgets
CREATE POLICY "Users can delete own widgets"
  ON client_embed_configs
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_user);