"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  getCremaTexture,
  getStonewareTexture,
} from "@/components/three/proceduralTextures";
import type { AddonVisualType } from "@/types/cafe";

interface ProceduralCoffee3DProps {
  activeAddons: Set<AddonVisualType>;
  reducedMotion: boolean;
}

const DARK_ROAST_COLOR = new THREE.Color("#4A2614");
const NORMAL_CREMA_COLOR = new THREE.Color("#A86C42");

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

  const cremaTex = useMemo(() => getCremaTexture(), []);
  const stonewareTex = useMemo(() => getStonewareTexture(), []);

  // Artisanal stoneware cup profile (footed base -> curved belly -> flared rim)
  const cupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.02),
      new THREE.Vector2(0.36, 0.02),
      new THREE.Vector2(0.38, 0.06),
      new THREE.Vector2(0.45, 0.22),
      new THREE.Vector2(0.56, 0.48),
      new THREE.Vector2(0.61, 0.66),
      new THREE.Vector2(0.57, 0.68),
      new THREE.Vector2(0.54, 0.62),
      new THREE.Vector2(0.46, 0.36),
      new THREE.Vector2(0.34, 0.1),
      new THREE.Vector2(0.0, 0.1),
    ];
    return new THREE.LatheGeometry(pts, 44);
  }, []);

  // Saucer profile with central cup well
  const saucerGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.56, 0.0),
      new THREE.Vector2(0.86, 0.05),
      new THREE.Vector2(0.95, 0.09),
      new THREE.Vector2(0.92, 0.11),
      new THREE.Vector2(0.54, 0.045),
      new THREE.Vector2(0.44, 0.03),
      new THREE.Vector2(0.0, 0.03),
    ];
    return new THREE.LatheGeometry(pts, 44);
  }, []);

  // Flowing caramel drizzle ribbon tube
  const caramelTubeGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.01, -0.16),
      new THREE.Vector3(-0.12, 0.02, 0.22),
      new THREE.Vector3(0.08, 0.025, -0.2),
      new THREE.Vector3(0.24, 0.02, 0.18),
      new THREE.Vector3(0.34, 0.01, -0.06),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.016, 10, false);
  }, []);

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

    if (cremaMatRef.current) {
      const targetColor = hasExtraShot ? DARK_ROAST_COLOR : NORMAL_CREMA_COLOR;
      if (reducedMotion) {
        cremaMatRef.current.color.copy(targetColor);
      } else {
        cremaMatRef.current.color.lerp(targetColor, 1 - Math.exp(-6 * delta));
      }
    }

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
        const yDrop = (1 - p) * 0.85;
        const wobble =
          p > 0.7 && p < 0.99 && !reducedMotion
            ? Math.sin(((p - 0.7) / 0.29) * Math.PI) * 0.2
            : 0;
        creamGroupRef.current.position.y = 0.61 + yDrop;
        creamGroupRef.current.scale.set(
          p * (1 + wobble),
          p * (1 - wobble * 0.8),
          p * (1 + wobble)
        );
      }
    }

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
          (hasCream ? 0.92 : 0.595) + (1 - p) * 0.5;
        caramelGroupRef.current.scale.setScalar(p);
      }
    }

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
          (hasCream ? 0.94 : 0.605) + (1 - p) * 0.45;
        cinnamonRef.current.scale.setScalar(p);
      }
    }

    if (steamGroupRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      steamGroupRef.current.children.forEach((wisp, idx) => {
        const phase = (t * 0.5 + idx * 0.33) % 1;
        wisp.position.y = 0.82 + phase * 0.72;
        wisp.position.x = Math.sin(t * 1.9 + idx * 2) * 0.08;
        const scaleFade = Math.sin(phase * Math.PI);
        wisp.scale.setScalar(0.55 + scaleFade * 0.65);
      });
    }
  });

  return (
    <group ref={rigRef} position={[0, -0.22, 0]}>
      {/* Handmade Stoneware Saucer */}
      <mesh geometry={saucerGeo} receiveShadow castShadow>
        <meshStandardMaterial
          map={stonewareTex}
          color="#EAE0CD"
          roughness={0.34}
          metalness={0.04}
        />
      </mesh>

      {/* Artisanal Ceramic Cup */}
      <mesh geometry={cupGeo} position={[0, 0.02, 0]} castShadow receiveShadow>
        <meshStandardMaterial
          map={stonewareTex}
          color="#FAF5EA"
          roughness={0.2}
          metalness={0.05}
        />
      </mesh>

      {/* Glazed Ceramic Strap Handle */}
      <mesh position={[0.57, 0.4, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <torusGeometry args={[0.19, 0.044, 14, 28, Math.PI]} />
        <meshStandardMaterial
          map={stonewareTex}
          color="#FAF5EA"
          roughness={0.2}
          metalness={0.05}
        />
      </mesh>

      {/* Rich Espresso Crema Surface */}
      <mesh position={[0, 0.585, 0]} receiveShadow>
        <cylinderGeometry args={[0.54, 0.53, 0.028, 40]} />
        <meshStandardMaterial
          ref={cremaMatRef}
          map={cremaTex}
          color="#A86C42"
          roughness={0.14}
          metalness={0.08}
        />
      </mesh>

      {/* Latte Art Foam Rosetta */}
      <group ref={latteArtRef} position={[0, 0.602, 0]}>
        <mesh position={[-0.085, 0, -0.02]} rotation={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.008, 20]} />
          <meshStandardMaterial color="#FAF2E4" roughness={0.28} />
        </mesh>
        <mesh position={[0.085, 0, -0.02]} rotation={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.16, 0.16, 0.008, 20]} />
          <meshStandardMaterial color="#FAF2E4" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.13]} scale={[0.85, 1, 1.35]}>
          <cylinderGeometry args={[0.13, 0.13, 0.008, 18]} />
          <meshStandardMaterial color="#FAF2E4" roughness={0.28} />
        </mesh>
      </group>

      {/* Whipped Cream Swirl (Soft Piped Rings) */}
      <group ref={creamGroupRef} position={[0, 0.61, 0]}>
        <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.25, 0.095, 16, 32]} />
          <meshStandardMaterial color="#FFFDF7" roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.15, 0.08, 14, 26]} />
          <meshStandardMaterial color="#FAF3E6" roughness={0.32} />
        </mesh>
        <mesh position={[0.01, 0.24, 0]} castShadow>
          <coneGeometry args={[0.11, 0.16, 18]} />
          <meshStandardMaterial color="#FFFDF7" roughness={0.3} />
        </mesh>
      </group>

      {/* Glossy Burnt Caramel Drizzle */}
      <group ref={caramelGroupRef} position={[0, 0.595, 0]}>
        <mesh geometry={caramelTubeGeo} castShadow>
          <meshStandardMaterial
            color="#C87518"
            roughness={0.12}
            metalness={0.14}
          />
        </mesh>
      </group>

      {/* Ceylon Cinnamon Dust */}
      <group ref={cinnamonRef} position={[0, 0.605, 0]}>
        {[
          [-0.14, 0, -0.08],
          [0.12, 0, -0.14],
          [0.05, 0, 0.15],
          [-0.1, 0, 0.12],
          [0.18, 0, 0.04],
          [0, 0, -0.02],
          [-0.04, 0, -0.18],
          [0.14, 0, 0.14],
        ].map(([x, y, z], idx) => (
          <mesh key={`cin-${idx}`} position={[x, y, z]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#8A3B17" roughness={0.85} />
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
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial
                color="#FAF6EE"
                transparent
                opacity={0.22}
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
