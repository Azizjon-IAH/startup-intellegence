import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const supabase = createAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });

  const { data, error } = await supabase
    .from("project_signups")
    .select("email, project_id, project_name, consented_at, unsubscribed_at")
    .order("consented_at", { ascending: false })
    .limit(1000);
  if (error) return NextResponse.json({ error: "Could not load email sign-ups." }, { status: 500 });
  return NextResponse.json({ data });
}
