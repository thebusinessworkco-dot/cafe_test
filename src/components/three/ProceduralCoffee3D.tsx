"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AddonVisualType } from "@/types/cafe";

interface ProceduralCoffee3DProps {
  activeAddons: Set<AddonVisualType>;
  reducedMotion: boolean;
}

const DARK_ROAST_COLOR = new THREE.Color("#361C10");
const NORMAL_CREMA_COLOR = new THREE.Color("#7B4C2D");

export function ProceduralCoffee3D({
  activeAddons,
  reducedMotion,
}: ProceduralCoffee3DProps) {
  const rigRef = useRef<THREE.Group>(null);
  const cremaMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const creamGroupRef = useRef<THREE.Group>(null);
  const caramelGroupRef = useRef<THREE.Group>(null);
  const latteArtRef = useRef<THREE.Group>(null);
  const cinnamonRef = useRef<THREE.Group>(null);
  const steamGroupRef = useRef<THREE.Group>(null);

  const creamProgress = useRef(activeAddons.has("whipped_cream") ? 1 : 0);
  const caramelProgress = useRef(activeAddons.has("caramel_drizzle") ? 1 : 0);
  const latteProgress = useRef(activeAddons.has("latte_art") ? 1 : 0);
  const cinnamonProgress = useRef(activeAddons.has("cinnamon") ? 1 : 0);
  const introTiltRef = useRef(reducedMotion ? 0 : -0.15);

  const hasExtraShot = activeAddons.has("espresso_shot");
  const hasCream = activeAddons.has("whipped_cream");
  const hasCaramel = activeAddons.has("caramel_drizzle");
  const hasLatteArt = activeAddons.has("latte_art");
  const hasCinnamon = activeAddons.has("cinnamon");

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (rig && !reducedMotion) {
      introTiltRef.current = THREE.MathUtils.lerp(
        introTiltRef.current,
        0,
        1 - Math.exp(-5 * delta)
      );
      rig.rotation.x = introTiltRef.current;
      rig.rotation.y += delta * 0.28;
      rig.position.y = Math.sin(state.clock.elapsedTime * 1.7) * 0.025;
    }

    // Smooth crema richness transition for Extra Espresso Shot
    if (cremaMatRef.current) {
      const targetColor = hasExtraShot ? DARK_ROAST_COLOR : NORMAL_CREMA_COLOR;
      if (reducedMotion) {
        cremaMatRef.current.color.copy(targetColor);
      } else {
        cremaMatRef.current.color.lerp(targetColor, 1 - Math.exp(-6 * delta));
      }
    }

    // Whipped cream drop + squash wobble (Principles 1 & 5)
    if (creamGroupRef.current) {
      const target = hasCream ? 1 : 0;
      creamProgress.current = reducedMotion
        ? target
        : THREE.MathUtils.lerp(
            creamProgress.current,
            target,
            1 - Math.exp(-7 * delta)
          );
      const p = creamProgress.current;
      creamGroupRef.current.visible = p > 0.02;
      if (creamGroupRef.current.visible) {
        const yDrop = (1 - p) * 0.9;
        const wobble =
          p > 0.7 && p < 0.99 && !reducedMotion
            ? Math.sin(((p - 0.7) / 0.29) * Math.PI) * 0.2
            : 0;
        creamGroupRef.current.position.y = 0.64 + yDrop;
        creamGroupRef.current.scale.set(
          p * (1 + wobble),
          p * (1 - wobble * 0.8),
          p * (1 + wobble)
        );
      }
    }

    // Caramel drizzle swirl settle
    if (caramelGroupRef.current) {
      const target = hasCaramel ? 1 : 0;
      caramelProgress.current = reducedMotion
        ? target
        : THREE.MathUtils.lerp(
            caramelProgress.current,
            target,
            1 - Math.exp(-6.5 * delta)
          );
      const p = caramelProgress.current;
      caramelGroupRef.current.visible = p > 0.02;
      if (caramelGroupRef.current.visible) {
        caramelGroupRef.current.position.y =
          (hasCream ? 0.92 : 0.61) + (1 - p) * 0.55;
        caramelGroupRef.current.scale.setScalar(p);
        caramelGroupRef.current.rotation.y = (1 - p) * 1.4;
      }
    }

    // Latte art foam bloom
    if (latteArtRef.current) {
      const target = hasLatteArt && !hasCream ? 1 : 0;
      latteProgress.current = reducedMotion
        ? target
        : THREE.MathUtils.lerp(
            latteProgress.current,
            target,
            1 - Math.exp(-6 * delta)
          );
      const p = latteProgress.current;
      latteArtRef.current.visible = p > 0.02;
      if (latteArtRef.current.visible) {
        latteArtRef.current.scale.set(p, 1, p);
      }
    }

    // Cinnamon dusting
    if (cinnamonRef.current) {
      const target = hasCinnamon ? 1 : 0;
      cinnamonProgress.current = reducedMotion
        ? target
        : THREE.MathUtils.lerp(
            cinnamonProgress.current,
            target,
            1 - Math.exp(-7 * delta)
          );
      const p = cinnamonProgress.current;
      cinnamonRef.current.visible = p > 0.02;
      if (cinnamonRef.current.visible) {
        cinnamonRef.current.position.y =
          (hasCream ? 0.96 : 0.62) + (1 - p) * 0.45;
        cinnamonRef.current.scale.setScalar(p);
      }
    }

    // Rising Steam Wisps (Principle 8: Secondary Action)
    if (steamGroupRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      steamGroupRef.current.children.forEach((wisp, idx) => {
        const phase = (t * 0.55 + idx * 0.33) % 1;
        wisp.position.y = 0.85 + phase * 0.72;
        wisp.position.x = Math.sin(t * 1.8 + idx * 2) * 0.08;
        const scaleFade = Math.sin(phase * Math.PI);
        wisp.scale.setScalar(0.6 + scaleFade * 0.6);
      });
    }
  });

  return (
    <group ref={rigRef} position={[0, -0.2, 0]}>
      {/* Stoneware Saucer */}
      <mesh position={[0, 0.02, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 0.64, 0.09, 36]} />
        <meshStandardMaterial color="#E5D9C3" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.075, 0]} receiveShadow>
        <cylinderGeometry args={[0.5, 0.45, 0.02, 32]} />
        <meshStandardMaterial color="#D6C6AC" roughness={0.5} />
      </mesh>

      {/* Ceramic Cup Body */}
      <mesh position={[0, 0.37, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.62, 0.42, 0.62, 36]} />
        <meshStandardMaterial color="#FAF5EA" roughness={0.28} metalness={0.04} />
      </mesh>

      {/* Cup Inner Rim Lip */}
      <mesh position={[0, 0.67, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.59, 0.035, 14, 36]} />
        <meshStandardMaterial color="#FAF5EA" roughness={0.25} />
      </mesh>

      {/* Ergonomic Ceramic Handle */}
      <mesh position={[0.64, 0.38, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.2, 0.045, 12, 24, Math.PI]} />
        <meshStandardMaterial color="#FAF5EA" roughness={0.28} />
      </mesh>

      {/* Espresso Crema Surface */}
      <mesh position={[0, 0.59, 0]} receiveShadow>
        <cylinderGeometry args={[0.55, 0.54, 0.03, 32]} />
        <meshStandardMaterial
          ref={cremaMatRef}
          color="#7B4C2D"
          roughness={0.18}
          metalness={0.08}
        />
      </mesh>

      {/* Latte Art Rosetta */}
      <group ref={latteArtRef} position={[0, 0.61, 0]}>
        <mesh position={[-0.08, 0, 0]} rotation={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.008, 18]} />
          <meshStandardMaterial color="#F7EFE0" roughness={0.35} />
        </mesh>
        <mesh position={[0.08, 0, 0]} rotation={[0, -0.3, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.008, 18]} />
          <meshStandardMaterial color="#F7EFE0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0.12]} scale={[0.9, 1, 1.3]}>
          <cylinderGeometry args={[0.14, 0.14, 0.008, 16]} />
          <meshStandardMaterial color="#F7EFE0" roughness={0.35} />
        </mesh>
      </group>

      {/* Whipped Cream Swirl */}
      <group ref={creamGroupRef} position={[0, 0.64, 0]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.42, 0.14, 24]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 0.14, 20]} />
          <meshStandardMaterial color="#FAF5E9" roughness={0.4} />
        </mesh>
        <mesh position={[0.02, 0.29, 0]} castShadow>
          <coneGeometry args={[0.12, 0.16, 16]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.38} />
        </mesh>
      </group>

      {/* Caramel Drizzle */}
      <group ref={caramelGroupRef} position={[0, 0.61, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0.2]}>
          <torusGeometry args={[0.26, 0.016, 8, 28]} />
          <meshStandardMaterial color="#CC7F1C" roughness={0.18} metalness={0.1} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 1.1]} position={[0, 0.015, 0]}>
          <torusGeometry args={[0.14, 0.015, 8, 22]} />
          <meshStandardMaterial color="#D68C22" roughness={0.18} metalness={0.1} />
        </mesh>
      </group>

      {/* Ceylon Cinnamon Dust */}
      <group ref={cinnamonRef} position={[0, 0.62, 0]}>
        {[
          [-0.14, 0, -0.08],
          [0.12, 0, -0.14],
          [0.05, 0, 0.15],
          [-0.1, 0, 0.12],
          [0.18, 0, 0.04],
          [0, 0, -0.02],
        ].map(([x, y, z], idx) => (
          <mesh key={`cin-${idx}`} position={[x, y, z]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#8F3F1B" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Rising Steam Wisps */}
      {!reducedMotion && (
        <group ref={steamGroupRef}>
          {[
            [-0.14, 0.9, -0.05],
            [0.1, 1.05, 0.06],
            [0.0, 1.2, -0.08],
          ].map(([x, y, z], idx) => (
            <mesh key={`steam-${idx}`} position={[x, y, z]}>
              <sphereGeometry args={[0.08, 12, 12]} />
              <meshStandardMaterial
                color="#FAF6EE"
                transparent
                opacity={0.28}
                roughness={1}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
