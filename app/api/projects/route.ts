import { NextResponse } from "next/server";
import { listPublicProjects } from "@/lib/project-store";

export async function GET() {
  try {
    return NextResponse.json({ data: await listPublicProjects() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load projects.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
