import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Only allow POST requests
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const jwt = authHeader.replace('Bearer ', '')

    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Verify JWT and get user
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired token' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Look up user's plan from profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('plan')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('Profile lookup error:', profileError)
      return new Response(
        JSON.stringify({ error: 'Failed to lookup user plan' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const userPlan = profile?.plan || 'free'

    // Check plan permissions
    if (userPlan === 'free') {
      return new Response(
        JSON.stringify({ 
          error: 'Bulk checking requires a paid plan. Please upgrade to access this feature.',
          plan: userPlan 
        }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Allow bulk and bulk_api plans
    if (!['bulk', 'bulk_api'].includes(userPlan)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid plan for bulk checking',
          plan: userPlan 
        }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body based on content type
    const contentType = req.headers.get('content-type') || ''
    let postcodes: string[] = []
    let rowsProcessed = 0

    if (contentType.includes('application/json')) {
      const body = await req.json()
      postcodes = body.postcodes || []
      rowsProcessed = postcodes.length
    } else if (contentType.includes('text/csv') || contentType.includes('application/csv')) {
      const csvText = await req.text()
      // Simple CSV parsing - count non-empty lines
      const lines = csvText.split('\n').filter(line => line.trim().length > 0)
      rowsProcessed = Math.max(0, lines.length - 1) // Subtract header row
    } else {
      return new Response(
        JSON.stringify({ error: 'Unsupported content type. Use application/json or text/csv' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Stub processing - return success with row count
    return new Response(
      JSON.stringify({ 
        ok: true, 
        rowsProcessed,
        plan: userPlan,
        message: `Successfully processed ${rowsProcessed} rows`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Bulk check error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})