"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Box, Flame, Image as ImageIcon } from "lucide-react";
import { SPRING_BOUNCY } from "@/lib/motion";
import {
  detect3DCapability,
  type Device3DCapability,
} from "@/lib/webgl-capability";
import type { AddonVisualType, MenuAddon, MenuItem } from "@/types/cafe";

const DishThreeCanvas = dynamic(
  () => import("@/components/customer/DishThreeCanvas"),
  {
    ssr: false,
    loading: () => <Charming3DLoader />,
  }
);

const SERVER_CAPABILITY: Device3DCapability = {
  supported: false,
  lowPower: true,
  reason: "ssr",
};

let cachedClientCapability: Device3DCapability | null = null;

function subscribeNoop() {
  return () => {};
}

function getClientCapability(): Device3DCapability {
  if (!cachedClientCapability) {
    cachedClientCapability = detect3DCapability();
  }
  return cachedClientCapability;
}

function getServerCapability(): Device3DCapability {
  return SERVER_CAPABILITY;
}

function Charming3DLoader() {
  return (
    <div className="flex h-60 w-full flex-col items-center justify-center rounded-2xl border border-espresso/15 bg-gradient-to-b from-paper-deep/80 to-paper text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-espresso/20 bg-card shadow-xs">
        <Flame className="h-5 w-5 animate-pulse text-terracotta" strokeWidth={1.75} />
      </div>
      <p className="font-display text-base font-semibold text-espresso">
        Warming up the 3D table...
      </p>
      <p className="mt-0.5 font-mono text-[11px] text-crumb">
        Preparing interactive dish stage
      </p>
    </div>
  );
}

interface DishStagePreviewProps {
  item: MenuItem;
  selectedAddons?: MenuAddon[];
  size?: "card" | "hero";
}

function renderToppingDots(visualTypes: Set<AddonVisualType>) {
  const elements: React.ReactNode[] = [];

  if (visualTypes.has("cheese")) {
    elements.push(
      <g key="cheese" opacity="0.92">
        <circle cx="52" cy="46" r="6" fill="#FFF4D2" />
        <circle cx="72" cy="54" r="5" fill="#FFF4D2" />
        <circle cx="58" cy="68" r="6.5" fill="#FFF4D2" />
        <circle cx="44" cy="60" r="4.5" fill="#FFF4D2" />
      </g>
    );
  }
  if (visualTypes.has("capsicum")) {
    elements.push(
      <g
        key="capsicum"
        stroke="#4E6B53"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M45 48 C49 44, 54 46, 55 51" />
        <path d="M68 47 C73 49, 74 55, 70 59" />
        <path d="M48 68 C52 72, 58 70, 59 65" />
      </g>
    );
  }
  if (visualTypes.has("olives")) {
    elements.push(
      <g key="olives" stroke="#2B211D" strokeWidth="2.6" fill="none">
        <circle cx="62" cy="45" r="3" />
        <circle cx="48" cy="57" r="3" />
        <circle cx="69" cy="64" r="3" />
      </g>
    );
  }
  if (visualTypes.has("jalapeno")) {
    elements.push(
      <g key="jalapeno" stroke="#6B8E23" strokeWidth="2.5" fill="#A4C639">
        <circle cx="57" cy="56" r="2.8" />
        <circle cx="67" cy="52" r="2.6" />
        <circle cx="52" cy="66" r="2.5" />
      </g>
    );
  }
  if (visualTypes.has("mushroom")) {
    elements.push(
      <g key="mushroom" fill="#7B5E4B">
        <ellipse cx="47" cy="50" rx="4" ry="2.6" />
        <ellipse cx="64" cy="60" rx="4.2" ry="2.8" />
      </g>
    );
  }
  return elements;
}

function Dish25DFallback({
  item,
  selectedAddons,
  isHero,
  prefersReduced,
}: {
  item: MenuItem;
  selectedAddons: MenuAddon[];
  isHero: boolean;
  prefersReduced: boolean;
}) {
  const activeVisuals = new Set<AddonVisualType>(
    selectedAddons.map((a) => a.visual_type)
  );

  if (item.image_url) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-espresso/15 bg-paper-deep ${
          isHero ? "h-60 w-full" : "h-32 w-full"
        }`}
      >
        <Image
          src={item.image_url}
          alt={item.name}
          fill
          className="object-cover"
          sizes={isHero ? "420px" : "220px"}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-2xl border border-espresso/12 bg-gradient-to-b from-paper-deep/65 to-paper ${
        isHero ? "h-60 w-full" : "h-32 w-full"
      }`}
    >
      <div
        className={`pointer-events-none absolute rounded-full border border-dashed border-espresso/15 ${
          isHero ? "h-44 w-44" : "h-24 w-24"
        }`}
      />

      <motion.div
        animate={prefersReduced || !isHero ? undefined : { y: [0, -3, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
        className="relative flex items-center justify-center"
      >
        {item.procedural_type === "pizza" && (
          <svg
            viewBox="0 0 120 120"
            className={isHero ? "h-44 w-44" : "h-24 w-24"}
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="46" fill="#C99B68" stroke="#8F6239" strokeWidth="2" />
            <rect x="55" y="102" width="10" height="14" rx="4" fill="#B58452" />
            <circle cx="60" cy="60" r="39" fill="#E3B375" stroke="#B67A40" strokeWidth="3" />
            <circle cx="60" cy="60" r="31" fill="#C4532E" />
            <circle cx="51" cy="52" r="5" fill="#FBF5E6" />
            <circle cx="69" cy="58" r="5.5" fill="#FBF5E6" />
            <circle cx="56" cy="69" r="5" fill="#FBF5E6" />
            <circle cx="65" cy="46" r="4.5" fill="#FBF5E6" />
            <ellipse cx="60" cy="58" rx="4" ry="2.2" transform="rotate(-25 60 58)" fill="#4E6B53" />
            <ellipse cx="48" cy="63" rx="3.8" ry="2" transform="rotate(30 48 63)" fill="#4E6B53" />
            {renderToppingDots(activeVisuals)}
          </svg>
        )}

        {item.procedural_type === "coffee" && (
          <svg
            viewBox="0 0 120 120"
            className={isHero ? "h-44 w-44" : "h-24 w-24"}
            aria-hidden="true"
          >
            {!prefersReduced && (
              <motion.g
                animate={{ y: [0, -5, 0], opacity: [0.35, 0.75, 0.35] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              >
                <path d="M48 24 C44 17, 52 13, 49 6" stroke="#8A7666" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M64 22 C60 15, 68 11, 65 4" stroke="#8A7666" strokeWidth="2" fill="none" strokeLinecap="round" />
              </motion.g>
            )}
            <ellipse cx="60" cy="78" rx="40" ry="18" fill="#E8DEC9" stroke="#231914" strokeWidth="1.8" />
            <ellipse cx="60" cy="58" rx="28" ry="22" fill="#FAF6EE" stroke="#231914" strokeWidth="2" />
            <path d="M87 52 C98 51, 100 66, 86 68" fill="none" stroke="#231914" strokeWidth="3.2" strokeLinecap="round" />
            <ellipse cx="60" cy="56" rx="22" ry="16" fill={activeVisuals.has("espresso_shot") ? "#3E2417" : "#6F452D"} />
            {activeVisuals.has("whipped_cream") && (
              <motion.g
                initial={prefersReduced ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING_BOUNCY}
              >
                <ellipse cx="60" cy="54" rx="14" ry="10" fill="#FFFDF8" />
                <ellipse cx="60" cy="50" rx="8" ry="6" fill="#FAF3E5" />
              </motion.g>
            )}
            {activeVisuals.has("latte_art") && !activeVisuals.has("whipped_cream") && (
              <path d="M60 46 C53 46, 51 54, 60 63 C69 54, 67 46, 60 46 Z" fill="#F7EFE0" opacity="0.92" />
            )}
            {activeVisuals.has("caramel_drizzle") && (
              <path d="M46 53 Q54 47 60 54 T74 53 M48 60 Q58 55 71 60" stroke="#D19428" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            )}
            {activeVisuals.has("cinnamon") && (
              <g fill="#9E3E1F" opacity="0.75">
                <circle cx="53" cy="51" r="1.1" />
                <circle cx="63" cy="53" r="1.2" />
                <circle cx="58" cy="59" r="1" />
                <circle cx="67" cy="57" r="1.1" />
              </g>
            )}
          </svg>
        )}

        {(item.procedural_type === "burger" ||
          item.procedural_type === "pastry" ||
          item.procedural_type === "beverage" ||
          item.procedural_type === "none") && (
          <svg
            viewBox="0 0 120 120"
            className={isHero ? "h-44 w-44" : "h-24 w-24"}
            aria-hidden="true"
          >
            <circle cx="60" cy="62" r="42" fill="#EDE4D3" stroke="#231914" strokeWidth="1.8" />
            <circle cx="60" cy="62" r="32" fill="#FAF6EE" stroke="#8A7666" strokeWidth="1" strokeDasharray="3 3" />
            {item.procedural_type === "burger" ? (
              <g>
                <rect x="34" y="66" width="52" height="12" rx="6" fill="#D59A5A" stroke="#231914" strokeWidth="1.5" />
                <rect x="32" y="57" width="56" height="9" rx="4" fill="#623C28" />
                <path d="M33 56 Q46 51 60 56 T87 56" stroke="#4E6B53" strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M34 52 C34 36, 86 36, 86 52 Z" fill="#DDA15E" stroke="#231914" strokeWidth="1.5" />
              </g>
            ) : (
              <g>
                <path d="M38 72 L82 72 L76 44 L44 44 Z" fill="#DFAB6B" stroke="#231914" strokeWidth="1.6" />
                <ellipse cx="60" cy="44" rx="16" ry="5" fill="#7D4325" />
                <circle cx="60" cy="40" r="3.5" fill="#C4532E" />
              </g>
            )}
          </svg>
        )}
      </motion.div>
    </div>
  );
}

export function DishStagePreview({
  item,
  selectedAddons = [],
  size = "card",
}: DishStagePreviewProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const isHero = size === "hero";
  const capability = useSyncExternalStore(
    subscribeNoop,
    getClientCapability,
    getServerCapability
  );
  const [userMode, setUserMode] = useState<"auto" | "3d" | "25d">("auto");

  const fallback25D = (
    <Dish25DFallback
      item={item}
      selectedAddons={selectedAddons}
      isHero={isHero}
      prefersReduced={prefersReduced}
    />
  );

  // Cards stay fast 2.5D/photo so the menu list paints immediately and never exhausts mobile WebGL contexts
  if (!isHero) {
    return fallback25D;
  }

  const shouldRender3D =
    userMode === "3d"
      ? capability.supported
      : userMode === "25d"
        ? false
        : capability.supported && !capability.lowPower;

  return (
    <div className="relative">
      {shouldRender3D ? (
        <DishThreeCanvas
          item={item}
          selectedAddons={selectedAddons}
          fallback25D={fallback25D}
        />
      ) : (
        fallback25D
      )}

      {/* Power-mode switcher pill */}
      {capability.supported && (
        <button
          type="button"
          onClick={() => setUserMode(shouldRender3D ? "25d" : "3d")}
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-card/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-espresso shadow-xs backdrop-blur-xs hover:bg-paper-deep"
        >
          {shouldRender3D ? (
            <>
              <ImageIcon className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
              2.5D Lite
            </>
          ) : (
            <>
              <Box className="h-3 w-3 text-terracotta" strokeWidth={1.75} />
              3D View
            </>
          )}
        </button>
      )}
    </div>
  );
}
