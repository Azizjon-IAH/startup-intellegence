import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { demoProjects } from "@/lib/projects";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] || char);
}

export async function POST(request: Request) {
  let body: { email?: string; projectId?: string; consent?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = String(body.email || "").trim().toLowerCase();
  const projectId = String(body.projectId || "").trim();
  if (!emailPattern.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (body.consent !== true) {
    return NextResponse.json({ error: "Please confirm that you want to receive project updates." }, { status: 400 });
  }

  const supabase = createAdminSupabaseClient();
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!supabase || !resendKey || !from || !siteUrl) {
    return NextResponse.json(
      { error: "Email sign-up is not configured yet. Please try again later." },
      { status: 503 },
    );
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", projectId)
    .eq("published", true)
    .maybeSingle();
  if (projectError) return NextResponse.json({ error: "Could not verify this project." }, { status: 500 });
  const matchingDemo = demoProjects.find((item) => item.id === projectId && item.published);
  const projectName = project?.name || matchingDemo?.name;
  if (!projectName) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const unsubscribeToken = randomBytes(32).toString("hex");
  const { error: saveError } = await supabase.from("project_signups").upsert(
    {
      project_id: projectId,
      project_name: projectName,
      email,
      consented_at: new Date().toISOString(),
      consent_source: "project-interest-form",
      unsubscribe_token: unsubscribeToken,
      unsubscribed_at: null,
    },
    { onConflict: "project_id,email" },
  );
  if (saveError) return NextResponse.json({ error: "Could not save your request. Please try again." }, { status: 500 });

  const safeProjectName = escapeHtml(projectName);
  const unsubscribeUrl = `${siteUrl.replace(/\/$/, "")}/unsubscribe?token=${unsubscribeToken}`;
  const emailResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resendKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Thanks for your interest in ${projectName}`,
      html: `<p>Thanks for your interest in <strong>${safeProjectName}</strong>.</p><p>We’ll email you when there are meaningful project updates.</p><p><a href="${unsubscribeUrl}">Unsubscribe from this project's emails</a></p>`,
    }),
  });

  if (!emailResponse.ok) {
    return NextResponse.json(
      { error: "Your interest was saved, but the confirmation email could not be sent. Please contact us if you need help." },
      { status: 502 },
    );
  }

  return NextResponse.json({ message: "Thanks — check your inbox for a confirmation email." }, { status: 201 });
}
