import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { getCafeName, getCafeSlug } from "@/lib/env";

export default function NotFound() {
  const cafeName = getCafeName();
  const cafeSlug = getCafeSlug();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <div className="card-paper relative w-full rounded-[24px_20px_26px_19px] p-8">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-terracotta">
          Floor Plan · 404
        </span>

        {/* Hand-drawn ceramic cup line illustration */}
        <div className="my-6 flex justify-center">
          <svg
            width="88"
            height="72"
            viewBox="0 0 88 72"
            fill="none"
            aria-hidden="true"
            className="text-espresso"
          >
            <path
              d="M20 26 C20 24 60 24 60 26 L56 54 C55 60 25 60 24 54 Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M60 31 C70 30 72 45 58 47"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M14 61 C26 65 54 65 66 61"
              stroke="#C4532E"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M32 18 C30 13 35 10 33 5"
              stroke="#8A7666"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <path
              d="M44 17 C42 12 47 9 45 4"
              stroke="#8A7666"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="font-display text-3xl font-semibold tracking-tight text-espresso">
          We checked behind the espresso bar.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-roast">
          That table isn&apos;t on {cafeName}&apos;s floor plan. We only have
          tables{" "}
          <span className="font-mono text-xs font-semibold text-espresso">
            T1
          </span>{" "}
          through{" "}
          <span className="font-mono text-xs font-semibold text-espresso">
            T8
          </span>
          —scan the brass stand on your table or head back to the entrance.
        </p>

        <div className="receipt-divider my-6" />

        <div className="flex flex-col gap-3">
          <Link
            href={`/${cafeSlug}/T1`}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-terracotta px-5 text-sm font-semibold text-card transition-transform active:scale-95"
          >
            <Compass className="h-4 w-4" strokeWidth={1.75} />
            Try Table T1
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-espresso/20 px-5 text-sm font-medium text-espresso transition-colors hover:bg-paper-deep"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back to {cafeName}
          </Link>
        </div>
      </div>
    </main>
  );
}
