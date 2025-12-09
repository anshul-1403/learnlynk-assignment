// backend/edge-functions/create-task/index.ts
// Note: this file runs in Deno (Supabase Edge Functions).
// We declare Deno to quiet the editor/tsserver if you don't have Deno types enabled.
declare const Deno: any;

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const VALID_TYPES = ["call", "email", "review"];

serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const { application_id, task_type, due_at, title } = body as Record<string, any>;

    if (!application_id || !task_type || !due_at) {
      return new Response(JSON.stringify({ error: "application_id, task_type and due_at are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!VALID_TYPES.includes(task_type)) {
      return new Response(JSON.stringify({ error: "Invalid task_type" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const dueDate = new Date(due_at);
    if (Number.isNaN(dueDate.getTime()) || dueDate <= new Date()) {
      return new Response(JSON.stringify({ error: "due_at must be a valid future timestamp" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Create Supabase client with service role (must be provided in env in Supabase UI)
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: "Service env vars not set" }), { status: 500 });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Resolve tenant_id from application (safe server-side)
    const { data: appData, error: appErr } = await supabase
      .from("applications")
      .select("tenant_id")
      .eq("id", application_id)
      .single();

    if (appErr || !appData) {
      return new Response(JSON.stringify({ error: "Invalid application_id" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const insertPayload = {
      application_id,
      tenant_id: appData.tenant_id,
      title: title ?? `${task_type} for ${application_id}`,
      type: task_type,
      due_at: dueDate.toISOString(),
    };

    const { data, error } = await supabase
      .from("tasks")
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error("insert error", error);
      return new Response(JSON.stringify({ error: "Failed to insert task" }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    // If you want to broadcast a realtime event, one option is to insert into an events table
    // or use Supabase Realtime REST if available. Example (simple events table insert):
    // await supabase.from('events').insert({ type: 'task.created', payload: { task_id: data.id } });

    return new Response(JSON.stringify({ success: true, task_id: data.id }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: any) {
    // 'e' typed as any avoids TS unknown error in editors without strict config
    console.error("Unhandled error in create-task:", e);
    return new Response(JSON.stringify({ error: e?.message ?? String(e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
