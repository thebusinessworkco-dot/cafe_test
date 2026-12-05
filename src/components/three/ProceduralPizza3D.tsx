"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { AddonVisualType } from "@/types/cafe";

interface ProceduralPizza3DProps {
  activeAddons: Set<AddonVisualType>;
  reducedMotion: boolean;
}

interface ToppingPlacement {
  pos: [number, number, number];
  rotY: number;
  scale?: number;
}

const CHEESE_SPOTS: ToppingPlacement[] = [
  { pos: [-0.42, 0.14, -0.25], rotY: 0.4, scale: 1.05 },
  { pos: [0.35, 0.14, -0.35], rotY: 1.2, scale: 0.95 },
  { pos: [0.08, 0.14, 0.44], rotY: 2.1, scale: 1.1 },
  { pos: [-0.36, 0.14, 0.28], rotY: 0.9, scale: 0.9 },
  { pos: [0.46, 0.14, 0.14], rotY: 2.6, scale: 1.0 },
  { pos: [-0.04, 0.14, -0.04], rotY: 0.2, scale: 1.15 },
];

const CAPSICUM_SPOTS: ToppingPlacement[] = [
  { pos: [-0.28, 0.15, -0.42], rotY: 0.5 },
  { pos: [0.44, 0.15, -0.1], rotY: 1.8 },
  { pos: [-0.48, 0.15, 0.08], rotY: 2.7 },
  { pos: [0.22, 0.15, 0.41], rotY: 0.9 },
  { pos: [-0.14, 0.15, 0.22], rotY: 2.1 },
];

const OLIVE_SPOTS: ToppingPlacement[] = [
  { pos: [0.16, 0.145, -0.44], rotY: 0.3 },
  { pos: [-0.45, 0.145, -0.14], rotY: 1.4 },
  { pos: [0.42, 0.145, 0.3], rotY: 2.2 },
  { pos: [-0.18, 0.145, 0.48], rotY: 0.8 },
  { pos: [0.12, 0.145, 0.08], rotY: 1.9 },
];

const JALAPENO_SPOTS: ToppingPlacement[] = [
  { pos: [-0.16, 0.145, -0.3], rotY: 0.2 },
  { pos: [0.3, 0.145, -0.26], rotY: 1.1 },
  { pos: [-0.28, 0.145, 0.38], rotY: 2.3 },
  { pos: [0.38, 0.145, 0.05], rotY: 1.6 },
];

const MUSHROOM_SPOTS: ToppingPlacement[] = [
  { pos: [-0.36, 0.155, -0.06], rotY: 0.6 },
  { pos: [0.24, 0.155, 0.26], rotY: 2.4 },
  { pos: [0.06, 0.155, -0.36], rotY: 1.5 },
  { pos: [-0.08, 0.155, 0.18], rotY: 2.9 },
];

function AnimatedToppingGroup({
  visible,
  spots,
  indexOffset,
  reducedMotion,
  renderMesh,
}: {
  visible: boolean;
  spots: ToppingPlacement[];
  indexOffset: number;
  reducedMotion: boolean;
  renderMesh: (spot: ToppingPlacement, idx: number) => React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(visible ? 1 : 0);

  useFrame((_, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const target = visible ? 1 : 0;
    if (reducedMotion) {
      progressRef.current = target;
    } else {
      const speed = visible ? 6.5 : 9.0;
      progressRef.current = THREE.MathUtils.lerp(
        progressRef.current,
        target,
        1 - Math.exp(-speed * delta)
      );
      if (Math.abs(progressRef.current - target) < 0.002) {
        progressRef.current = target;
      }
    }

    const p = progressRef.current;
    grp.visible = p > 0.02;
    if (!grp.visible) return;

    grp.children.forEach((child, idx) => {
      const spot = spots[idx];
      if (!spot) return;

      const stagger = Math.min(0.25, idx * 0.045);
      const localT = THREE.MathUtils.clamp((p - stagger) / (1 - stagger), 0, 1);

      // Arc descent (Principle 7) + Squash & Stretch on crust impact (Principle 1)
      const dropY = (1 - localT) * 1.15;
      const arcX = Math.sin(localT * Math.PI) * 0.09 * ((idx + indexOffset) % 2 === 0 ? 1 : -1);
      child.position.set(spot.pos[0] + arcX, spot.pos[1] + dropY, spot.pos[2]);

      let sx = 1;
      let sy = 1;
      if (localT > 0.72 && localT < 0.98 && visible && !reducedMotion) {
        const impactPhase = (localT - 0.72) / 0.26;
        const squash = Math.sin(impactPhase * Math.PI);
        sy = 1 - squash * 0.36;
        sx = 1 + squash * 0.24;
      }
      const baseScale = (spot.scale ?? 1) * Math.min(1, localT * 1.35);
      child.scale.set(baseScale * sx, baseScale * sy, baseScale * sx);
    });
  });

  return (
    <group ref={groupRef}>
      {spots.map((spot, idx) => (
        <group
          key={idx}
          position={spot.pos}
          rotation={[0, spot.rotY, 0]}
        >
          {renderMesh(spot, idx)}
        </group>
      ))}
    </group>
  );
}

export function ProceduralPizza3D({
  activeAddons,
  reducedMotion,
}: ProceduralPizza3DProps) {
  const rigRef = useRef<THREE.Group>(null);
  const introTiltRef = useRef(reducedMotion ? 0 : -0.18);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;

    // Anticipation wind-up settle + gentle turntable spin
    if (!reducedMotion) {
      introTiltRef.current = THREE.MathUtils.lerp(
        introTiltRef.current,
        0,
        1 - Math.exp(-5 * delta)
      );
      rig.rotation.x = introTiltRef.current;
      rig.rotation.y += delta * 0.26;
      rig.position.y = Math.sin(state.clock.elapsedTime * 1.6) * 0.025;
    }
  });

  return (
    <group ref={rigRef}>
      {/* Oak Wooden Peel Board */}
      <mesh position={[0, -0.02, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.18, 1.22, 0.08, 40]} />
        <meshStandardMaterial color="#B98856" roughness={0.78} metalness={0.04} />
      </mesh>
      {/* Peel Handle */}
      <mesh position={[0, -0.02, 1.46]} castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.07, 0.66]} />
        <meshStandardMaterial color="#A87747" roughness={0.82} />
      </mesh>

      {/* Blistered Sourdough Crust Rim */}
      <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <torusGeometry args={[0.9, 0.11, 18, 44]} />
        <meshStandardMaterial color="#DDA663" roughness={0.68} />
      </mesh>

      {/* Pizza Base Dough */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[0.92, 0.94, 0.07, 40]} />
        <meshStandardMaterial color="#E6B97D" roughness={0.72} />
      </mesh>

      {/* San Marzano Tomato Sauce */}
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <cylinderGeometry args={[0.82, 0.82, 0.025, 36]} />
        <meshStandardMaterial
          color="#BA3E22"
          roughness={0.32}
          metalness={0.05}
        />
      </mesh>

      {/* Base Fior di Latte Mozzarella */}
      {[
        [-0.3, 0.12, -0.18],
        [0.25, 0.12, -0.22],
        [0.14, 0.12, 0.28],
        [-0.24, 0.12, 0.25],
      ].map(([x, y, z], i) => (
        <mesh key={`base-mozz-${i}`} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.03, 18]} />
          <meshStandardMaterial color="#FAF2DC" roughness={0.35} />
        </mesh>
      ))}

      {/* Fresh Basil Leaves */}
      {[
        [0.02, 0.135, 0.02, 0.4],
        [-0.34, 0.135, 0.04, 1.5],
        [0.32, 0.135, -0.06, 2.3],
      ].map(([x, y, z, rot], i) => (
        <mesh
          key={`basil-${i}`}
          position={[x, y, z]}
          rotation={[0.08, rot, 0]}
          scale={[1.4, 0.25, 0.8]}
          castShadow
        >
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshStandardMaterial color="#3E6143" roughness={0.5} />
        </mesh>
      ))}

      {/* Live Add-On: Extra Cheese */}
      <AnimatedToppingGroup
        visible={activeAddons.has("cheese")}
        spots={CHEESE_SPOTS}
        indexOffset={0}
        reducedMotion={reducedMotion}
        renderMesh={() => (
          <mesh castShadow>
            <cylinderGeometry args={[0.14, 0.17, 0.045, 16]} />
            <meshStandardMaterial color="#FFF4CC" roughness={0.26} />
          </mesh>
        )}
      />

      {/* Live Add-On: Roasted Capsicum */}
      <AnimatedToppingGroup
        visible={activeAddons.has("capsicum")}
        spots={CAPSICUM_SPOTS}
        indexOffset={1}
        reducedMotion={reducedMotion}
        renderMesh={(_, idx) => (
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.1, 0.024, 10, 18, Math.PI * 1.15]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? "#4D7C46" : "#D44828"}
              roughness={0.4}
            />
          </mesh>
        )}
      />

      {/* Live Add-On: Kalamata Olives */}
      <AnimatedToppingGroup
        visible={activeAddons.has("olives")}
        spots={OLIVE_SPOTS}
        indexOffset={2}
        reducedMotion={reducedMotion}
        renderMesh={() => (
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.065, 0.026, 10, 18]} />
            <meshStandardMaterial color="#271E22" roughness={0.3} />
          </mesh>
        )}
      />

      {/* Live Add-On: Pickled Jalapenos */}
      <AnimatedToppingGroup
        visible={activeAddons.has("jalapeno")}
        spots={JALAPENO_SPOTS}
        indexOffset={3}
        reducedMotion={reducedMotion}
        renderMesh={() => (
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.065, 0.022, 10, 16]} />
            <meshStandardMaterial color="#6D8E34" roughness={0.38} />
          </mesh>
        )}
      />

      {/* Live Add-On: Charred Mushrooms */}
      <AnimatedToppingGroup
        visible={activeAddons.has("mushroom")}
        spots={MUSHROOM_SPOTS}
        indexOffset={4}
        reducedMotion={reducedMotion}
        renderMesh={() => (
          <group>
            <mesh position={[0, 0.02, 0]} scale={[1.1, 0.6, 0.85]} castShadow>
              <sphereGeometry args={[0.095, 14, 10]} />
              <meshStandardMaterial color="#7C5E49" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.01, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.04, 0.05, 10]} />
              <meshStandardMaterial color="#CDB9A5" roughness={0.75} />
            </mesh>
          </group>
        )}
      />
    </group>
  );
}
