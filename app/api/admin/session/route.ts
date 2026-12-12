import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE, adminSessionMaxAge, createAdminToken, verifyAdminToken } from "@/lib/admin-auth";

export async function GET(request: Request) {
  const cookie = request.headers.get("cookie") || "";
  const token = cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${ADMIN_COOKIE}=`))
    ?.slice(ADMIN_COOKIE.length + 1);
  return NextResponse.json({ authenticated: verifyAdminToken(token) });
}

export async function POST(request: Request) {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: "Admin sign-in is not configured on the server." }, { status: 503 });
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const password = String(body.password || "");
  const provided = Buffer.from(password);
  const expected = Buffer.from(configuredPassword);
  const matches = provided.length === expected.length && timingSafeEqual(provided, expected);
  if (!matches) return NextResponse.json({ error: "Incorrect password." }, { status: 401 });

  let token: string;
  try {
    token = createAdminToken();
  } catch {
    return NextResponse.json({ error: "Admin sign-in is not configured on the server." }, { status: 503 });
  }

  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: adminSessionMaxAge,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0 });
  return response;
}
