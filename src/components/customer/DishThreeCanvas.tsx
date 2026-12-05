"use client";

import { Suspense, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { ThreeErrorBoundary } from "@/components/customer/ThreeErrorBoundary";
import { CustomGlbModel } from "@/components/three/CustomGlbModel";
import { ProceduralCoffee3D } from "@/components/three/ProceduralCoffee3D";
import { ProceduralOtherDish3D } from "@/components/three/ProceduralOtherDish3D";
import { ProceduralPizza3D } from "@/components/three/ProceduralPizza3D";
import type { AddonVisualType, MenuAddon, MenuItem } from "@/types/cafe";

interface DishThreeCanvasProps {
  item: MenuItem;
  selectedAddons: MenuAddon[];
  fallback25D: React.ReactNode;
}

function ProceduralScene({
  item,
  activeAddons,
  reducedMotion,
}: {
  item: MenuItem;
  activeAddons: Set<AddonVisualType>;
  reducedMotion: boolean;
}) {
  if (item.procedural_type === "pizza") {
    return (
      <ProceduralPizza3D
        activeAddons={activeAddons}
        reducedMotion={reducedMotion}
      />
    );
  }
  if (item.procedural_type === "coffee") {
    return (
      <ProceduralCoffee3D
        activeAddons={activeAddons}
        reducedMotion={reducedMotion}
      />
    );
  }
  return (
    <ProceduralOtherDish3D
      type={item.procedural_type}
      reducedMotion={reducedMotion}
    />
  );
}

export default function DishThreeCanvas({
  item,
  selectedAddons,
  fallback25D,
}: DishThreeCanvasProps) {
  const prefersReduced = Boolean(useReducedMotion());

  const activeAddons = useMemo(
    () => new Set<AddonVisualType>(selectedAddons.map((a) => a.visual_type)),
    [selectedAddons]
  );

  const proceduralFallback = (
    <ProceduralScene
      item={item}
      activeAddons={activeAddons}
      reducedMotion={prefersReduced}
    />
  );

  return (
    <ThreeErrorBoundary fallback={fallback25D}>
      <div className="relative h-60 w-full touch-none overflow-hidden rounded-2xl border border-espresso/15 bg-gradient-to-b from-[#EFE6D4] via-[#F6F1E7] to-[#EDE3CE]">
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ position: [0, 2.25, 3.35], fov: 36 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          {/* Warm Boutique Cafe Studio Lighting */}
          <ambientLight intensity={0.85} color="#FFF4DF" />
          <directionalLight
            position={[3.5, 5.2, 3.2]}
            intensity={1.65}
            color="#FFF2DC"
            castShadow
            shadow-mapSize-width={512}
            shadow-mapSize-height={512}
          />
          <directionalLight
            position={[-3.2, 2.5, -2.5]}
            intensity={0.55}
            color="#E8B89A"
          />
          <spotLight
            position={[0, 4.5, -2.2]}
            angle={0.45}
            penumbra={0.8}
            intensity={0.7}
            color="#FFE0B5"
          />

          <Suspense fallback={proceduralFallback}>
            {item.model_url ? (
              <ThreeErrorBoundary fallback={proceduralFallback}>
                <CustomGlbModel
                  url={item.model_url}
                  reducedMotion={prefersReduced}
                />
              </ThreeErrorBoundary>
            ) : (
              proceduralFallback
            )}
          </Suspense>

          <ContactShadows
            position={[0, -0.22, 0]}
            opacity={0.34}
            scale={4.2}
            blur={2.1}
            far={2}
            color="#231914"
          />

          <OrbitControls
            makeDefault
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            minDistance={2.2}
            maxDistance={5.0}
            minPolarAngle={0.35}
            maxPolarAngle={Math.PI / 2.15}
          />
        </Canvas>

        {/* Tactile hint badge */}
        <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-1.5 rounded-full border border-espresso/15 bg-card/85 px-2.5 py-0.5 font-mono text-[10px] text-roast backdrop-blur-xs">
          <span>Drag to spin · Pinch to zoom</span>
        </div>
      </div>
    </ThreeErrorBoundary>
  );
}
