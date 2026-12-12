import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { toProjectRow } from "@/lib/project-store";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { parseProjectInput } from "@/lib/project-validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const supabase = createAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const { id } = await context.params;
  const project = parseProjectInput(body, id);
  if (!project) return NextResponse.json({ error: "Check the project fields and secure (https) links." }, { status: 400 });

  const { data, error } = await supabase
    .from("projects")
    .update(toProjectRow(project))
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not update project." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ data });
}

export async function DELETE(_request: Request, context: RouteContext) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const supabase = createAdminSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Supabase server credentials are not configured." }, { status: 503 });

  const { id } = await context.params;
  const { error, count } = await supabase.from("projects").delete({ count: "exact" }).eq("id", id);
  if (error) return NextResponse.json({ error: "Could not delete project." }, { status: 500 });
  if (!count) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
