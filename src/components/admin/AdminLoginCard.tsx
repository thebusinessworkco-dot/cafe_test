"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { SPRING_BOUNCY, SPRING_SNAPPY } from "@/lib/motion";

interface AdminLoginCardProps {
  cafeName: string;
  authMode: "supabase" | "dev";
}

export function AdminLoginCard({ cafeName, authMode }: AdminLoginCardProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authMode === "supabase" ? email.trim() : undefined,
          password,
        }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setSubmitting(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-roast hover:text-espresso"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
        Back to {cafeName}
      </Link>

      <motion.section
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_BOUNCY}
        className="card-paper rounded-[24px_20px_26px_19px] p-7"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-espresso/15 bg-paper-deep px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-espresso">
          <ShieldCheck className="h-3.5 w-3.5 text-terracotta" strokeWidth={1.75} />
          Counter &amp; Kitchen Desk
        </div>

        <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-espresso">
          {cafeName} Counter Sign-In
        </h1>
        <p className="mt-1 text-sm text-roast">
          One combined workspace for staff, manager, and kitchen operations.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {authMode === "supabase" ? (
            <div>
              <label
                htmlFor="admin-email"
                className="block font-mono text-[11px] uppercase tracking-wider text-roast"
              >
                Staff Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@hearthandpour.in"
                className="mt-1.5 min-h-12 w-full rounded-xl border border-espresso/20 bg-paper px-3.5 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-espresso/20 bg-paper-deep/60 p-3.5 text-xs text-roast">
              Local preview mode (Supabase Auth not configured yet). Default
              counter passcode is{" "}
              <code className="rounded bg-card px-1.5 py-0.5 font-mono font-semibold text-espresso">
                counter123
              </code>
              .
            </div>
          )}

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-[11px] uppercase tracking-wider text-roast"
            >
              {authMode === "supabase" ? "Password" : "Counter Passcode"}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 min-h-12 w-full rounded-xl border border-espresso/20 bg-paper px-3.5 text-sm text-espresso placeholder:text-crumb focus:border-terracotta focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-bordeaux/10 px-3 py-2 text-xs font-medium text-bordeaux">
              {error}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            transition={SPRING_SNAPPY}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-espresso px-5 text-sm font-semibold text-card hover:bg-terracotta disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" strokeWidth={1.75} />
            {submitting ? "Opening counter..." : "Open Counter Panel"}
          </motion.button>
        </form>
      </motion.section>
    </main>
  );
}
