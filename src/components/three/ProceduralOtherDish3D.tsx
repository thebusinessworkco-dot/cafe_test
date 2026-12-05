"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProceduralDishType } from "@/types/cafe";

export function ProceduralOtherDish3D({
  type,
  reducedMotion,
}: {
  type: ProceduralDishType;
  reducedMotion: boolean;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const introTiltRef = useRef(reducedMotion ? 0 : -0.14);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig || reducedMotion) return;

    introTiltRef.current = THREE.MathUtils.lerp(
      introTiltRef.current,
      0,
      1 - Math.exp(-5 * delta)
    );
    rig.rotation.x = introTiltRef.current;
    rig.rotation.y += delta * 0.25;
    rig.position.y = Math.sin(state.clock.elapsedTime * 1.5) * 0.025;
  });

  return (
    <group ref={rigRef} position={[0, -0.15, 0]}>
      {/* Stoneware Plate */}
      <mesh position={[0, 0, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.08, 0.88, 0.08, 36]} />
        <meshStandardMaterial color="#EDE4D3" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[0.88, 0.88, 0.015, 32]} />
        <meshStandardMaterial color="#FAF6EE" roughness={0.45} />
      </mesh>

      {type === "burger" ? (
        <group position={[0, 0.06, 0]}>
          {/* Bottom Brioche Bun */}
          <mesh position={[0, 0.1, 0]} castShadow>
            <cylinderGeometry args={[0.56, 0.52, 0.16, 28]} />
            <meshStandardMaterial color="#D89A56" roughness={0.65} />
          </mesh>
          {/* Seared Patty */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.58, 0.58, 0.14, 28]} />
            <meshStandardMaterial color="#5A3320" roughness={0.78} />
          </mesh>
          {/* Melted Cheddar Square */}
          <mesh position={[0, 0.32, 0]} rotation={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.88, 0.04, 0.88]} />
            <meshStandardMaterial color="#E4A72E" roughness={0.35} />
          </mesh>
          {/* Crisp Arugula / Greens */}
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.6, 0.56, 0.06, 16]} />
            <meshStandardMaterial color="#4E6B53" roughness={0.55} />
          </mesh>
          {/* Glazed Brioche Dome */}
          <mesh position={[0, 0.43, 0]} scale={[1, 0.65, 1]} castShadow>
            <sphereGeometry args={[0.57, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#D9984E" roughness={0.45} />
          </mesh>
        </group>
      ) : (
        <group position={[0, 0.06, 0]}>
          {/* Basque Cheesecake / Focaccia Wedge */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.62, 0.66, 0.44, 28]} />
            <meshStandardMaterial color="#F2DFBA" roughness={0.52} />
          </mesh>
          {/* Caramelized Top */}
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.61, 0.62, 0.04, 28]} />
            <meshStandardMaterial color="#6B371B" roughness={0.4} />
          </mesh>
          {/* Berry / Herb Garnish */}
          <mesh position={[0.12, 0.53, 0.08]} castShadow>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial color="#9E2F3B" roughness={0.3} />
          </mesh>
        </group>
      )}
    </group>
  );
}
