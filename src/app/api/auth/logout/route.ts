import { NextResponse } from "next/server";

import { assertSameOrigin } from "@/lib/security";
import { destroyCurrentSession } from "@/modules/auth/session";

export async function POST(request: Request) {
  try { await assertSameOrigin(); await destroyCurrentSession(); return NextResponse.redirect(new URL("/", request.url), 303); } catch { return NextResponse.json({ error: "Unable to sign out" }, { status: 400 }); }
}
