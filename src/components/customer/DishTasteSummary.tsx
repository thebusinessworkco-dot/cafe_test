"use client";

import { Flame, Snowflake } from "lucide-react";
import { CUSTOMER_UI_COPY, type CafeLanguage } from "@/lib/i18n";
import { TASTING_TAG_HI } from "@/lib/menu-i18n-hi";

interface DishTasteSummaryProps {
  description: string;
  tastingNote?: string;
  compact?: boolean;
  language?: CafeLanguage;
}

function getTagClass(tag: string): {
  classes: string;
  temp: "hot" | "cold" | null;
} {
  const lower = tag.toLowerCase();
  if (lower === "hot" || lower === "warm") {
    return {
      classes: "border-terracotta/25 bg-terracotta/10 text-espresso",
      temp: "hot",
    };
  }
  if (lower === "cold" || lower === "chilled") {
    return {
      classes: "border-sky-600/25 bg-sky-500/10 text-sky-900",
      temp: "cold",
    };
  }
  if (lower.includes("spicy")) {
    return {
      classes: "border-terracotta/25 bg-terracotta/10 text-terracotta",
      temp: null,
    };
  }
  if (lower.includes("sweet")) {
    return {
      classes: "border-saffron/35 bg-saffron/20 text-espresso",
      temp: null,
    };
  }
  return {
    classes: "border-espresso/12 bg-paper-deep/80 text-roast",
    temp: null,
  };
}

/**
 * Displays serving temperature, simple taste tags, and plain ingredients.
 */
export function DishTasteSummary({
  description,
  tastingNote,
  compact = false,
  language = "en",
}: DishTasteSummaryProps) {
  const ui = CUSTOMER_UI_COPY[language];
  const tags = (tastingNote ?? "")
    .split("·")
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <div className={compact ? "mt-1.5 space-y-1.5" : "mt-3 space-y-2.5"}>
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => {
            const { classes, temp } = getTagClass(tag);
            const displayTag =
              language === "hi"
                ? (TASTING_TAG_HI[tag.toLowerCase()] ?? tag)
                : tag;
            return (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-tight ${classes}`}
              >
                {temp === "hot" && (
                  <Flame className="h-2.5 w-2.5 text-terracotta" strokeWidth={2.2} />
                )}
                {temp === "cold" && (
                  <Snowflake className="h-2.5 w-2.5 text-sky-700" strokeWidth={2.2} />
                )}
                {displayTag}
              </span>
            );
          })}
        </div>
      )}

      {description && (
        <p
          className={`text-xs leading-relaxed text-roast ${
            compact ? "line-clamp-2" : "rounded-xl bg-paper-deep/55 px-3 py-2"
          }`}
        >
          <span className="font-semibold text-espresso/85">{ui.inThisDish}</span>
          {description}
        </p>
      )}
    </div>
  );
}
