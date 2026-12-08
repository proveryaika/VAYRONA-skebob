import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });

  try {
    const { username, password } = await req.json();
    if (typeof username !== "string" || !/^[A-Za-z0-9_]{3,24}$/.test(username)) {
      return Response.json({ error: "Username must be 3-24 letters, numbers or underscores." }, { status: 400, headers: corsHeaders });
    }
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return Response.json({ error: "Password must be 8-128 characters." }, { status: 400, headers: corsHeaders });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("Server auth configuration is missing.");

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const normalized = username.toLowerCase();
    const email = normalized + "@login.vayrona.invalid";

    const { data: existing } = await admin.from("user_profiles").select("id").eq("username_normalized", normalized).maybeSingle();
    if (existing) return Response.json({ error: "Username is already taken." }, { status: 409, headers: corsHeaders });

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (createError || !created.user) {
      return Response.json({ error: createError?.message ?? "Could not create account." }, { status: 400, headers: corsHeaders });
    }

    const { error: profileError } = await admin.from("user_profiles").insert({ id: created.user.id, username });
    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return Response.json({ error: profileError.code === "23505" ? "Username is already taken." : "Could not save profile." }, { status: 409, headers: corsHeaders });
    }

    return Response.json({ success: true }, { status: 201, headers: corsHeaders });
  } catch (_error) {
    return Response.json({ error: "Registration failed. Please try again." }, { status: 500, headers: corsHeaders });
  }
});
