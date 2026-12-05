import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env";
import { DEV_ADMIN_COOKIE, requireAdminSession } from "@/lib/request-auth";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().email().optional(),
  password: z.string().min(1),
});

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({
      authenticated: false,
      mode: isSupabaseConfigured() ? "supabase" : "dev",
    });
  }
  return NextResponse.json({
    authenticated: true,
    email: auth.adminEmail,
    mode: isSupabaseConfigured() ? "supabase" : "dev",
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter valid credentials." },
      { status: 400 }
    );
  }

  if (isSupabaseConfigured()) {
    if (!parsed.data.email) {
      return NextResponse.json(
        { error: "Counter email is required." },
        { status: 400 }
      );
    }
    const supabase = await getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase auth client unavailable." },
        { status: 500 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid counter login." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      email: data.user.email ?? data.user.id,
    });
  }

  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Supabase Auth must be configured in production." },
      { status: 503 }
    );
  }

  const expectedDevPasscode =
    process.env.DEV_ADMIN_PASSCODE || "counter123";
  if (parsed.data.password !== expectedDevPasscode) {
    return NextResponse.json(
      { error: "Wrong counter passcode." },
      { status: 401 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    email: "counter@hearthandpour.local",
  });
  response.cookies.set(DEV_ADMIN_COOKIE, "authenticated", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 24 * 60 * 60,
  });
  return response;
}

export async function DELETE() {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(DEV_ADMIN_COOKIE);
  return response;
}
