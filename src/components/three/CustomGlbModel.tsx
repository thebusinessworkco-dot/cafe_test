"use client";

import { useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface CustomGlbModelProps {
  url: string;
  reducedMotion: boolean;
}

export function CustomGlbModel({ url, reducedMotion }: CustomGlbModelProps) {
  // Enables both Draco and Meshopt decoders in @react-three/drei
  const gltf = useGLTF(url, true, true);
  const rigRef = useRef<THREE.Group>(null);

  const normalizedScene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const targetScale = 1.9 / maxDim;

    cloned.scale.setScalar(targetScale);
    cloned.position.set(
      -center.x * targetScale,
      -box.min.y * targetScale - 0.15,
      -center.z * targetScale
    );

    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    return cloned;
  }, [gltf.scene]);

  useFrame((_, delta) => {
    if (rigRef.current && !reducedMotion) {
      rigRef.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <group ref={rigRef}>
      <primitive object={normalizedScene} />
    </group>
  );
}
