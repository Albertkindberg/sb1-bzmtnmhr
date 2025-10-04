import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface CheckRequest {
  clientId: string;
  postcode: string;
}

interface WidgetConfig {
  id: string;
  client_id: string;
  allowed_area_slugs: string[];
  title: string;
  primary_color: string;
  success_text: string;
  failure_text: string;
  is_active: boolean;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ ok: false, error: "Method not allowed" }),
        {
          status: 405,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const body: CheckRequest = await req.json();
    const { clientId, postcode } = body;

    if (!clientId || !postcode) {
      return new Response(
        JSON.stringify({ ok: false, error: "Missing clientId or postcode" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: config, error: configError } = await supabase
      .from("client_embed_configs")
      .select("*")
      .eq("client_id", clientId)
      .eq("is_active", true)
      .maybeSingle();

    if (configError || !config) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid or inactive client ID" }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const normalizedPostcode = postcode.trim().toUpperCase().replace(/\s+/g, "");

    const { data: fundingData, error: fundingError } = await supabase
      .from("funding_areas")
      .select("area")
      .eq("postcode", normalizedPostcode)
      .maybeSingle();

    if (fundingError) {
      console.error("Funding lookup error:", fundingError);
      return new Response(
        JSON.stringify({ ok: false, error: "Database error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!fundingData) {
      return new Response(
        JSON.stringify({
          ok: true,
          eligible: false,
          matchedAreas: [],
          ui: {
            title: config.title,
            primaryColor: config.primary_color,
            successText: config.success_text,
            failureText: config.failure_text,
          },
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const postcodeArea = fundingData.area;
    const allowedAreas = config.allowed_area_slugs || [];

    const normalizedAllowedAreas = allowedAreas.map((a: string) => a.toLowerCase());
    const isEligible = normalizedAllowedAreas.includes(postcodeArea.toLowerCase());

    return new Response(
      JSON.stringify({
        ok: true,
        eligible: isEligible,
        matchedAreas: isEligible ? [postcodeArea] : [],
        ui: {
          title: config.title,
          primaryColor: config.primary_color,
          successText: config.success_text,
          failureText: config.failure_text,
        },
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Website checker error:", error);
    return new Response(
      JSON.stringify({ ok: false, error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
