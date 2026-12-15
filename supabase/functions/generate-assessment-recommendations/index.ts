/**
 * generate-assessment-recommendations
 *
 * Bounded connectivity-verification build. Returns a fixed, non-sensitive
 * mock response. Does NOT call OpenAI. Future iterations will add real
 * prompt construction, cost accounting against assessment_ai_usage, and
 * spending-limit enforcement — all server-side.
 *
 * The OPENAI_API_KEY secret is available to this function via Deno.env.
 * This build only verifies the secret EXISTS (non-empty); its value is
 * never read into a response or logged.
 */
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function getSupabase(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) {
    throw new Error('Server database connection is not configured')
  }
  return createClient(url, key)
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    // Server-side secret check: existence only, never the value.
    const apiKey = Deno.env.get('OPENAI_API_KEY') || ''
    const secretConfigured = apiKey.trim().length > 0

    // Server-side database connectivity check against the config table.
    const supabase = getSupabase()
    const { data: config, error } = await supabase
      .from('assessment_ai_config')
      .select('ai_enabled, model, daily_spending_limit_usd, monthly_spending_limit_usd, max_output_tokens')
      .eq('id', 1)
      .maybeSingle()

    if (error || !config) {
      return json({ error: 'Database connectivity check failed' }, 500)
    }

    return json({
      status: 'ok',
      mode: 'mock',
      openai_secret_configured: secretConfigured,
      database_connected: true,
      ai_enabled: config.ai_enabled,
      model: config.model,
      daily_spending_limit_usd: Number(config.daily_spending_limit_usd),
      monthly_spending_limit_usd: Number(config.monthly_spending_limit_usd),
      max_output_tokens: config.max_output_tokens,
      recommendations: [
        {
          id: 'mock-rec-1',
          title: 'Sample recommendation (connectivity test)',
          detail: 'This is fixed mock data returned for connectivity verification only. No AI call was made.',
        },
      ],
    })
  } catch {
    return json({ error: 'Unexpected server error' }, 500)
  }
})
