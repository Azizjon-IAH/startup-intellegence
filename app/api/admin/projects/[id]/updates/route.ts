import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type RouteContext = { params: Promise<{ id: string }> };
type Recipient = { email: string; unsubscribe_token: string };
const MAX_CAMPAIGN_RECIPIENTS = 100;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] || char);
}

export async function POST(request: Request, context: RouteContext) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const supabase = createAdminSupabaseClient();
  const resendKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!supabase || !resendKey || !from || !siteUrl) {
    return NextResponse.json({ error: "Email sending is not configured on the server." }, { status: 503 });
  }

  let body: { subject?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const subject = String(body.subject || "").trim();
  const message = String(body.message || "").trim();
  if (!subject || subject.length > 120 || !message || message.length > 5000) {
    return NextResponse.json({ error: "Add a subject (up to 120 characters) and message (up to 5,000 characters)." }, { status: 400 });
  }

  const { id } = await context.params;
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();
  if (projectError) return NextResponse.json({ error: "Could not verify this project." }, { status: 500 });
  if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });

  const { data: recipients, error: recipientError } = await supabase
    .from("project_signups")
    .select("email, unsubscribe_token")
    .eq("project_id", id)
    .is("unsubscribed_at", null)
    .not("consented_at", "is", null)
    .limit(MAX_CAMPAIGN_RECIPIENTS + 1);
  if (recipientError) return NextResponse.json({ error: "Could not load opted-in contacts." }, { status: 500 });
  if (!recipients?.length) return NextResponse.json({ error: "This project has no active, opted-in email contacts." }, { status: 409 });
  if (recipients.length > MAX_CAMPAIGN_RECIPIENTS) {
    return NextResponse.json(
      { error: `This update is limited to ${MAX_CAMPAIGN_RECIPIENTS} recipients. Export contacts and split the send.` },
      { status: 413 },
    );
  }

  const { data: campaign, error: campaignError } = await supabase
    .from("email_campaigns")
    .insert({
      project_id: id,
      project_name: project.name,
      subject,
      message,
      status: "sending",
      target_count: recipients.length,
      sent_count: 0,
    })
    .select("id")
    .single();
  if (campaignError) return NextResponse.json({ error: "Could not create the email send record." }, { status: 500 });

  let sentCount = 0;
  const safeProject = escapeHtml(project.name);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");
  const baseUrl = siteUrl.replace(/\/$/, "");
  const recipientList = recipients as Recipient[];
  let sendFailed = false;

  for (let index = 0; index < recipientList.length; index += 5) {
    const batch = recipientList.slice(index, index + 5);
    const results = await Promise.all(batch.map(async (recipient) => {
      try {
        const unsubscribeUrl = `${baseUrl}/unsubscribe?token=${recipient.unsubscribe_token}`;
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [recipient.email],
            subject,
            html: `<p>Update from <strong>${safeProject}</strong></p><p>${safeMessage}</p><p><a href="${unsubscribeUrl}">Unsubscribe from this project's emails</a></p>`,
          }),
        });
        return response.ok;
      } catch {
        return false;
      }
    }));
    sentCount += results.filter(Boolean).length;
    if (results.some((sent) => !sent)) {
      sendFailed = true;
      break;
    }
  }

  const status = sentCount === recipients.length ? "sent" : sentCount > 0 ? "partial" : "failed";
  const { error: updateError } = await supabase
    .from("email_campaigns")
    .update({ status, sent_count: sentCount, sent_at: new Date().toISOString() })
    .eq("id", campaign.id);
  if (updateError) {
    return NextResponse.json(
      { error: `Sent ${sentCount} of ${recipients.length}, but could not save the send status.` },
      { status: 500 },
    );
  }
  if (sendFailed) {
    return NextResponse.json(
      { error: `Sent ${sentCount} of ${recipients.length} emails. Some messages failed; check the send log before retrying.` },
      { status: 502 },
    );
  }
  return NextResponse.json({ message: `Update sent to ${sentCount} opted-in contacts.` });
}

export const maxDuration = 60;
