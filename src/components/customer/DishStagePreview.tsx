"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, UtensilsCrossed } from "lucide-react";
import { getDishGalleryImages } from "@/lib/dish-gallery";
import type { MenuAddon, MenuItem } from "@/types/cafe";

interface DishStagePreviewProps {
  item: MenuItem;
  selectedAddons?: MenuAddon[];
  size?: "card" | "hero";
}

export function DishStagePreview({
  item,
  size = "card",
}: DishStagePreviewProps) {
  const isHero = size === "hero";
  const gallery = useMemo(() => getDishGalleryImages(item), [item]);
  const [activeIdx, setActiveIdx] = useState(0);

  if (!isHero) {
    const coverSrc = item.image_url || gallery[0];
    return (
      <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-espresso/12 bg-paper-deep">
        {coverSrc ? (
          <Image
            src={coverSrc}
            alt={item.name}
            fill
            loading="lazy"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 90vw, 280px"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-crumb">
            <UtensilsCrossed className="h-7 w-7" strokeWidth={1.6} />
          </div>
        )}
      </div>
    );
  }

  const safeIdx = activeIdx < gallery.length ? activeIdx : 0;
  const activeSrc = gallery[safeIdx] ?? gallery[0];

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % gallery.length);
  };

  return (
    <div className="space-y-2.5">
      <div className="relative h-52 w-full overflow-hidden rounded-2xl border border-espresso/15 bg-paper-deep sm:h-60">
        {activeSrc && (
          <Image
            key={activeSrc}
            src={activeSrc}
            alt={`${item.name} photo ${safeIdx + 1}`}
            fill
            priority
            className="object-cover"
            sizes="(max-width: 640px) 92vw, 420px"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-espresso/45 to-transparent"
        />

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous dish photo"
              className="absolute top-1/2 left-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-card/30 bg-espresso/70 text-card transition-colors hover:bg-espresso"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next dish photo"
              className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-card/30 bg-espresso/70 text-card transition-colors hover:bg-espresso"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>

            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-espresso/80 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-card">
              {safeIdx + 1} / {gallery.length}
            </span>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {gallery.map((src, idx) => {
            const selected = idx === safeIdx;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View photo ${idx + 1} of ${item.name}`}
                className={`relative h-12 w-16 overflow-hidden rounded-xl border transition-all ${
                  selected
                    ? "border-terracotta ring-2 ring-terracotta/30"
                    : "border-espresso/15 opacity-75 hover:opacity-100"
                }`}
              >
                <Image
                  src={src}
                  alt={`${item.name} thumbnail ${idx + 1}`}
                  fill
                  className="object-cover"
                  sizes="84px"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
