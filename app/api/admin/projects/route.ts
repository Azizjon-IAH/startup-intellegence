import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { toProjectRow, listAllProjects } from "@/lib/project-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { parseProjectInput } from "@/lib/project-validation";

export async function GET() {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    return NextResponse.json({ data: await listAllProjects() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load projects.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const supabase = createAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const project = parseProjectInput(body);
  if (!project) return NextResponse.json({ error: "Check the project fields and secure (https) links." }, { status: 400 });

  const { data, error } = await supabase.from("projects").insert(toProjectRow(project)).select("*").single();
  if (error) {
    const status = error.code === "23505" ? 409 : 500;
    return NextResponse.json({ error: status === 409 ? "A project with this name already exists." : "Could not save project." }, { status });
  }
  return NextResponse.json({ data }, { status: 201 });
}
