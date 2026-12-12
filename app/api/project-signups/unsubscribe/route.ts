import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let body: { token?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const token = String(body.token || "");
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return NextResponse.json({ error: "This unsubscribe link is invalid." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Unsubscribe is temporarily unavailable." }, { status: 503 });

  const { error, count } = await supabase
    .from("project_signups")
    .update({ unsubscribed_at: new Date().toISOString() }, { count: "exact" })
    .eq("unsubscribe_token", token)
    .is("unsubscribed_at", null);

  if (error) return NextResponse.json({ error: "Could not update your email preferences." }, { status: 500 });
  return NextResponse.json({ message: count ? "You have been unsubscribed." : "This email is already unsubscribed or the link has expired." });
}
