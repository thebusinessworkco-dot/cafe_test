"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  getBlisteredCrustTexture,
  getOakWoodTexture,
  getStonewareTexture,
} from "@/components/three/proceduralTextures";
import type { AddonVisualType, ProceduralDishType } from "@/types/cafe";

type Dish3DKind =
  | "burger"
  | "bao"
  | "momos"
  | "fries"
  | "garlic_bread"
  | "pasta"
  | "mexican"
  | "salad"
  | "soup"
  | "sizzler"
  | "rice_noodles"
  | "starters"
  | "wings"
  | "mocktail"
  | "choco_lava"
  | "sizzling_brownie"
  | "cheesecake";

function resolveDish3DKind(slug: string, type: ProceduralDishType): Dish3DKind {
  const s = slug.toLowerCase();
  if (s.includes("momo")) return "momos";
  if (type === "burger" || s.includes("bao")) return "bao";
  if (s.includes("fries") || s.includes("wedges")) return "fries";
  if (s.includes("choco-lava")) return "choco_lava";
  if (s.includes("sizzling-brownie")) return "sizzling_brownie";
  if (s.includes("cheese-cake") || s.includes("cheesecake")) return "cheesecake";
  if (type === "pastry" || s.includes("garlic-bread") || s.includes("bruschetta") || s.includes("chetta") || s.includes("focaccia")) {
    return "garlic_bread";
  }
  if (
    s.includes("pasta") ||
    s.includes("lasagna") ||
    s.includes("fondue") ||
    s.includes("arabiatta") ||
    s.includes("alfredo") ||
    s.includes("aglio-olio") ||
    s.includes("creamy-pesto") ||
    s.includes("pink-tango") ||
    s.includes("stroganoff")
  ) {
    return "pasta";
  }
  if (s.includes("tacos") || s.includes("nachos") || s.includes("quesadilla") || s.includes("mezze")) {
    return "mexican";
  }
  if (s.includes("salad")) return "salad";
  if (
    s.includes("soup") ||
    s.includes("thukpa") ||
    s.includes("rustic-fresh-tomato") ||
    s.includes("minestrone") ||
    s.includes("five-treasure") ||
    s.includes("sweet-corn") ||
    s.includes("manchow") ||
    s.includes("tom-yum") ||
    s.includes("lemon-coriander") ||
    s.includes("hot-and-sour") ||
    s.includes("tom-kha")
  ) {
    return "soup";
  }
  if (
    s.includes("sizzler") ||
    s.includes("sizzling-paneer") ||
    s.includes("thai-chilly-fish") ||
    s.includes("sichuan-chicken-with-noodles")
  ) {
    return "sizzler";
  }
  if (
    s.includes("rice") ||
    s.includes("noodle") ||
    s.includes("khowsuey") ||
    s.includes("gravy") ||
    s.includes("curry") ||
    s.includes("devil-sauce") ||
    s.includes("schezwen") ||
    s.includes("manchurian-sauce") ||
    s.includes("prawns-chilly")
  ) {
    return "rice_noodles";
  }
  if (s.includes("wings") || s.includes("grilled") || s.includes("drumsticks") || s.includes("lollypop")) {
    return "wings";
  }
  if (type === "beverage") return "mocktail";
  return "starters";
}

function getMocktailColors(slug: string): { liquid: string; rim: string } {
  const s = slug.toLowerCase();
  if (s.includes("green-apple") || s.includes("kaccha-mango")) return { liquid: "#84CC16", rim: "#4D7C0F" };
  if (s.includes("cranberry") || s.includes("rosy") || s.includes("strawberry")) return { liquid: "#E11D48", rim: "#BE123C" };
  if (s.includes("blue")) return { liquid: "#0284C7", rim: "#0369A1" };
  if (s.includes("black-currant") || s.includes("black-current")) return { liquid: "#7E22CE", rim: "#581C87" };
  if (s.includes("mango") || s.includes("orange") || s.includes("sunshine") || s.includes("sunset") || s.includes("pineapple")) {
    return { liquid: "#F59E0B", rim: "#D97706" };
  }
  if (s.includes("watermelon") || s.includes("guava")) return { liquid: "#FB7185", rim: "#E11D48" };
  return { liquid: "#A3E635", rim: "#65A30D" }; // Mojito / Lime Soda
}

function getPastaOrSoupColor(slug: string): string {
  const s = slug.toLowerCase();
  if (s.includes("alfredo") || s.includes("stroganoff") || s.includes("fondue") || s.includes("sweet-corn") || s.includes("tom-kha")) {
    return "#F6E7C1";
  }
  if (s.includes("pesto") || s.includes("green")) return "#4F7942";
  if (s.includes("pink") || s.includes("tom-yum")) return "#E67E5A";
  if (s.includes("manchow") || s.includes("hot-and-sour") || s.includes("five-treasure") || s.includes("bolognese") || s.includes("gravy")) {
    return "#6E2E1A";
  }
  return "#C84B2A";
}

export function ProceduralOtherDish3D({
  slug = "",
  type,
  activeAddons,
  reducedMotion,
}: {
  slug?: string;
  type: ProceduralDishType;
  activeAddons: Set<AddonVisualType>;
  reducedMotion: boolean;
}) {
  const rigRef = useRef<THREE.Group>(null);
  const introTiltRef = useRef(reducedMotion ? 0 : -0.14);
  const stonewareTex = useMemo(() => getStonewareTexture(), []);
  const woodTex = useMemo(() => getOakWoodTexture(), []);
  const crustTex = useMemo(() => getBlisteredCrustTexture(), []);

  const kind = resolveDish3DKind(slug, type);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig || reducedMotion) return;

    introTiltRef.current = THREE.MathUtils.lerp(
      introTiltRef.current,
      0,
      1 - Math.exp(-5 * delta)
    );
    rig.rotation.x = introTiltRef.current;
    rig.rotation.y += delta * 0.24;
    rig.position.y = Math.sin(state.clock.elapsedTime * 1.4) * 0.022;
  });

  const hasExtraCheese = activeAddons.has("cheese");
  const hasJalapeno = activeAddons.has("jalapeno");
  const hasMushroom = activeAddons.has("mushroom");
  const hasCream = activeAddons.has("whipped_cream");
  const hasCaramel = activeAddons.has("caramel_drizzle");
  const hasEspresso = activeAddons.has("espresso_shot");

  if (kind === "mocktail") {
    const colors = getMocktailColors(slug);
    return (
      <group ref={rigRef} position={[0, -0.45, 0]}>
        {/* Wooden Coaster */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <cylinderGeometry args={[0.56, 0.58, 0.04, 32]} />
          <meshStandardMaterial map={woodTex} color="#A6784E" roughness={0.62} />
        </mesh>
        {/* Outer Tall Glass */}
        <mesh position={[0, 0.62, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.28, 1.15, 36]} />
          <meshPhysicalMaterial
            color="#FFFFFF"
            transparent
            opacity={0.28}
            roughness={0.08}
            metalness={0.05}
          />
        </mesh>
        {/* Liquid Inside */}
        <mesh position={[0, 0.56, 0]}>
          <cylinderGeometry args={[0.34, 0.25, 0.96, 32]} />
          <meshPhysicalMaterial color={colors.liquid} roughness={0.14} transparent opacity={0.86} />
        </mesh>
        {/* Ice Cubes */}
        {[
          [-0.08, 0.92, 0.06],
          [0.11, 0.88, -0.05],
          [-0.02, 0.96, -0.09],
        ].map(([x, y, z], i) => (
          <mesh key={`ice-${i}`} position={[x, y, z]} rotation={[0.4 * i, 0.5, 0.3]}>
            <boxGeometry args={[0.14, 0.14, 0.14]} />
            <meshPhysicalMaterial color="#F0FAFF" transparent opacity={0.68} roughness={0.1} />
          </mesh>
        ))}
        {/* Lime Wheel on Rim */}
        <mesh position={[0.33, 1.18, 0]} rotation={[0.2, 0, -0.5]}>
          <cylinderGeometry args={[0.16, 0.16, 0.03, 20]} />
          <meshStandardMaterial color={colors.rim} roughness={0.35} />
        </mesh>
        {/* Mint Leaves */}
        <mesh position={[-0.08, 1.08, 0.05]} rotation={[0.3, 0.4, -0.4]} scale={[1.3, 0.25, 0.7]}>
          <sphereGeometry args={[0.1, 10, 8]} />
          <meshStandardMaterial color="#3F704D" roughness={0.45} />
        </mesh>
        {/* Straw */}
        <mesh position={[-0.08, 0.82, -0.02]} rotation={[0, 0, 0.18]}>
          <cylinderGeometry args={[0.022, 0.022, 1.42, 12]} />
          <meshStandardMaterial color="#231914" roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (kind === "momos") {
    return (
      <group ref={rigRef} position={[0, -0.18, 0]}>
        {/* Bamboo Steamer Base */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.88, 0.86, 0.26, 36]} />
          <meshStandardMaterial map={woodTex} color="#D8AE78" roughness={0.65} />
        </mesh>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <cylinderGeometry args={[0.8, 0.8, 0.04, 32]} />
          <meshStandardMaterial color="#6D9B64" roughness={0.7} />
        </mesh>
        {/* 5 Pleated Steamed Momos */}
        {[
          [0, 0.22, 0],
          [-0.36, 0.22, 0.18],
          [0.36, 0.22, 0.16],
          [-0.24, 0.22, -0.34],
          [0.26, 0.22, -0.32],
        ].map(([x, y, z], idx) => (
          <group key={`momo-${idx}`} position={[x, y, z]}>
            <mesh scale={[1.15, 0.85, 0.95]} castShadow>
              <sphereGeometry args={[0.18, 18, 14]} />
              <meshStandardMaterial color="#FFF7E6" roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <coneGeometry args={[0.06, 0.08, 10]} />
              <meshStandardMaterial color="#F3E4C6" roughness={0.55} />
            </mesh>
          </group>
        ))}
        {/* Spicy Red Chutney Cup & Mayo Dip */}
        <mesh position={[0.92, 0.1, 0.48]} castShadow>
          <cylinderGeometry args={[0.22, 0.17, 0.16, 20]} />
          <meshStandardMaterial map={stonewareTex} color="#F5EFE2" roughness={0.32} />
        </mesh>
        <mesh position={[0.92, 0.15, 0.48]}>
          <cylinderGeometry args={[0.19, 0.19, 0.06, 20]} />
          <meshStandardMaterial color="#B91C1C" roughness={0.28} />
        </mesh>
      </group>
    );
  }

  if (kind === "sizzler" || kind === "sizzling_brownie") {
    return (
      <group ref={rigRef} position={[0, -0.14, 0]}>
        {/* Wooden Sizzler Board */}
        <mesh position={[0, 0, 0]} receiveShadow castShadow>
          <boxGeometry args={[1.95, 0.09, 1.32]} />
          <meshStandardMaterial map={woodTex} color="#9E6F46" roughness={0.62} />
        </mesh>
        {/* Black Cast Iron Skillet */}
        <mesh position={[0, 0.075, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.07, 1.06]} />
          <meshStandardMaterial color="#1F1C1A" roughness={0.45} metalness={0.55} />
        </mesh>
        {kind === "sizzling_brownie" ? (
          <group position={[0, 0.18, 0]}>
            {/* Fudgy Brownie */}
            <mesh position={[-0.1, 0.06, 0]} castShadow>
              <boxGeometry args={[0.72, 0.22, 0.62]} />
              <meshStandardMaterial color="#3B1E12" roughness={0.58} />
            </mesh>
            {/* Vanilla Ice Cream Scoop */}
            <mesh position={[0.04, 0.28, 0.02]} castShadow>
              <sphereGeometry args={[0.24, 24, 18]} />
              <meshStandardMaterial color="#FFF8E7" roughness={0.35} />
            </mesh>
            {/* Hot Chocolate Melt Pool */}
            <mesh position={[0, 0.01, 0]}>
              <cylinderGeometry args={[0.52, 0.56, 0.03, 28]} />
              <meshStandardMaterial color="#2A1209" roughness={0.14} />
            </mesh>
          </group>
        ) : (
          <group position={[0, 0.14, 0]}>
            {/* Grilled Steak / Patty */}
            <mesh position={[-0.36, 0.08, 0]} castShadow>
              <cylinderGeometry args={[0.32, 0.34, 0.16, 24]} />
              <meshStandardMaterial color="#853D22" roughness={0.5} />
            </mesh>
            {/* Herb Butter Rice Mound */}
            <mesh position={[0.35, 0.1, -0.14]} scale={[1, 0.72, 1]} castShadow>
              <sphereGeometry args={[0.3, 20, 14]} />
              <meshStandardMaterial color="#F2D89B" roughness={0.62} />
            </mesh>
            {/* Crispy Fries */}
            {[-0.1, 0.02, 0.14, 0.26].map((x, idx) => (
              <mesh key={`sf-${idx}`} position={[x + 0.16, 0.08, 0.25]} rotation={[0.15, 0.2 * idx, 0.1]} castShadow>
                <boxGeometry args={[0.06, 0.06, 0.34]} />
                <meshStandardMaterial color="#E6B24C" roughness={0.48} />
              </mesh>
            ))}
            {/* Roasted Veggies */}
            <mesh position={[-0.08, 0.08, -0.26]}>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshStandardMaterial color="#4D7C3E" roughness={0.55} />
            </mesh>
          </group>
        )}
      </group>
    );
  }

  return (
    <group ref={rigRef} position={[0, -0.16, 0]}>
      {/* Handmade Stoneware Plate */}
      <mesh position={[0, 0, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.12, 0.88, 0.08, 44]} />
        <meshStandardMaterial map={stonewareTex} color="#EAE0CD" roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[0.88, 0.88, 0.016, 40]} />
        <meshStandardMaterial map={stonewareTex} color="#FAF6EE" roughness={0.28} />
      </mesh>

      {(kind === "burger" || kind === "bao") && (
        <group position={[0, 0.06, 0]}>
          {kind === "bao" ? (
            <>
              {[-0.3, 0.3].map((x, i) => (
                <group key={`bao-${i}`} position={[x, 0.18, i === 0 ? 0.08 : -0.08]} rotation={[0, i === 0 ? 0.25 : -0.35, 0]}>
                  <mesh scale={[1.1, 0.72, 0.85]} castShadow>
                    <sphereGeometry args={[0.34, 24, 16]} />
                    <meshStandardMaterial color="#FFF9EE" roughness={0.55} />
                  </mesh>
                  <mesh position={[0, 0.02, 0.12]}>
                    <boxGeometry args={[0.42, 0.12, 0.2]} />
                    <meshStandardMaterial color="#9E3B20" roughness={0.42} />
                  </mesh>
                </group>
              ))}
            </>
          ) : (
            <>
              <mesh position={[0, 0.09, 0]} castShadow>
                <cylinderGeometry args={[0.56, 0.51, 0.16, 32]} />
                <meshStandardMaterial color="#D89852" roughness={0.56} />
              </mesh>
              <mesh position={[0, 0.23, 0]} castShadow>
                <cylinderGeometry args={[0.59, 0.58, 0.14, 32]} />
                <meshStandardMaterial color="#5A3320" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.31, 0]} rotation={[0, 0.45, 0]} scale={[1, hasExtraCheese ? 1.8 : 1, 1]} castShadow>
                <boxGeometry args={[0.9, 0.04, 0.9]} />
                <meshStandardMaterial color={hasExtraCheese ? "#FFCA3A" : "#E4A72E"} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.39, 0]} castShadow>
                <cylinderGeometry args={[0.62, 0.58, 0.055, 20]} />
                <meshStandardMaterial color="#46694B" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.44, 0]} scale={[1, 0.66, 1]} castShadow>
                <sphereGeometry args={[0.57, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#DA9546" roughness={0.32} />
              </mesh>
            </>
          )}
        </group>
      )}

      {kind === "fries" && (
        <group position={[0, 0.08, 0]}>
          {Array.from({ length: 14 }).map((_, i) => {
            const angle = (i / 14) * Math.PI * 2;
            const r = 0.12 + (i % 3) * 0.12;
            return (
              <mesh
                key={`fry-${i}`}
                position={[Math.cos(angle) * r, 0.18 + (i % 2) * 0.08, Math.sin(angle) * r]}
                rotation={[0.45 * ((i % 3) - 1), angle, 0.35 * ((i % 2) === 0 ? 1 : -1)]}
                castShadow
              >
                <boxGeometry args={[0.075, 0.58, 0.075]} />
                <meshStandardMaterial color={hasJalapeno ? "#D97724" : "#E7B448"} roughness={0.48} />
              </mesh>
            );
          })}
          {hasExtraCheese && (
            <mesh position={[0, 0.36, 0]} scale={[1.3, 0.4, 1.3]}>
              <sphereGeometry args={[0.25, 14, 10]} />
              <meshStandardMaterial color="#FFD147" roughness={0.22} />
            </mesh>
          )}
          <mesh position={[0.56, 0.08, 0.24]}>
            <cylinderGeometry args={[0.18, 0.14, 0.14, 20]} />
            <meshStandardMaterial color="#C83E2B" roughness={0.32} />
          </mesh>
        </group>
      )}

      {kind === "garlic_bread" && (
        <group position={[0, 0.08, 0]}>
          {[-0.36, -0.12, 0.12, 0.36].map((x, idx) => (
            <group key={`gb-${idx}`} position={[x, 0.1, (idx % 2) * 0.06]} rotation={[0.1, 0.08 * (idx - 1.5), -0.15]}>
              <mesh castShadow>
                <boxGeometry args={[0.22, 0.12, 0.56]} />
                <meshStandardMaterial map={crustTex} color="#D9A35B" roughness={0.58} />
              </mesh>
              <mesh position={[0, 0.07, 0]}>
                <boxGeometry args={[0.19, 0.03, 0.5]} />
                <meshStandardMaterial color={hasExtraCheese ? "#FFF2B2" : "#F3D36B"} roughness={0.28} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {(kind === "pasta" || kind === "soup" || kind === "rice_noodles" || kind === "salad") && (
        <group position={[0, 0.06, 0]}>
          {/* Deep Ceramic Bowl */}
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.48, 0.44, 36]} />
            <meshStandardMaterial map={stonewareTex} color="#F3ECE0" roughness={0.28} />
          </mesh>
          {/* Sauce / Broth / Rice Fill */}
          <mesh position={[0, 0.38, 0]}>
            <cylinderGeometry args={[0.7, 0.66, 0.08, 32]} />
            <meshStandardMaterial
              color={
                kind === "salad"
                  ? "#4E7D44"
                  : kind === "rice_noodles"
                    ? "#DFC086"
                    : getPastaOrSoupColor(slug)
              }
              roughness={kind === "soup" ? 0.15 : 0.45}
            />
          </mesh>
          {/* Twirled Strands / Garnish */}
          {[0, 1, 2, 3, 4].map((idx) => (
            <mesh
              key={`bowl-top-${idx}`}
              position={[Math.cos(idx * 1.2) * 0.26, 0.43, Math.sin(idx * 1.2) * 0.26]}
              rotation={[0.2, idx * 0.7, 0.1]}
            >
              <torusGeometry args={[0.14, 0.035, 8, 18]} />
              <meshStandardMaterial
                color={
                  kind === "salad"
                    ? idx % 2 === 0
                      ? "#DC2626"
                      : "#65A30D"
                    : hasExtraCheese
                      ? "#FFF3C4"
                      : "#E8BA67"
                }
                roughness={0.42}
              />
            </mesh>
          ))}
        </group>
      )}

      {(kind === "mexican" || kind === "wings" || kind === "starters") && (
        <group position={[0, 0.08, 0]}>
          {/* Appetizer Bites / Triangles / Wings */}
          {[
            [-0.28, 0.14, 0.18],
            [0.24, 0.15, 0.2],
            [0.0, 0.18, -0.04],
            [-0.26, 0.13, -0.26],
            [0.26, 0.13, -0.24],
          ].map(([x, y, z], i) => (
            <mesh
              key={`app-${i}`}
              position={[x, y, z]}
              rotation={[0.3 * i, i * 0.9, 0.2]}
              castShadow
            >
              {kind === "mexican" ? (
                <coneGeometry args={[0.22, 0.05, 3]} />
              ) : (
                <capsuleGeometry args={[0.11, 0.16, 8, 12]} />
              )}
              <meshStandardMaterial
                color={
                  kind === "mexican"
                    ? "#E6B450"
                    : kind === "wings"
                      ? "#8F2D19"
                      : "#C4532E"
                }
                roughness={0.35}
              />
            </mesh>
          ))}
          {/* Center Dip Bowl */}
          <mesh position={[0, 0.1, 0.42]}>
            <cylinderGeometry args={[0.2, 0.15, 0.14, 20]} />
            <meshStandardMaterial color="#DC2626" roughness={0.25} />
          </mesh>
        </group>
      )}

      {(kind === "choco_lava" || kind === "cheesecake") && (
        <group position={[0, 0.06, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <cylinderGeometry args={[0.56, 0.62, 0.44, 36]} />
            <meshStandardMaterial
              color={kind === "choco_lava" ? "#3A1C12" : "#F3E0BC"}
              roughness={kind === "choco_lava" ? 0.55 : 0.42}
            />
          </mesh>
          <mesh position={[0, 0.47, 0]} castShadow>
            <cylinderGeometry args={[0.52, 0.56, 0.05, 36]} />
            <meshStandardMaterial
              color={
                kind === "choco_lava"
                  ? "#230E07"
                  : hasEspresso
                    ? "#421F0E"
                    : "#7A3B1E"
              }
              roughness={0.22}
            />
          </mesh>
          {kind === "choco_lava" && (
            <mesh position={[0.22, 0.25, 0.46]} scale={[1.2, 1.8, 0.5]}>
              <sphereGeometry args={[0.14, 14, 12]} />
              <meshStandardMaterial color="#1F0B05" roughness={0.1} />
            </mesh>
          )}
          {hasCream && (
            <mesh position={[-0.12, 0.56, 0.06]} scale={[1.1, 0.78, 1.1]} castShadow>
              <sphereGeometry args={[0.18, 18, 14]} />
              <meshStandardMaterial color="#FFFDF7" roughness={0.32} />
            </mesh>
          )}
          {hasCaramel && (
            <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0.4]}>
              <torusGeometry args={[0.3, 0.024, 10, 28]} />
              <meshStandardMaterial color="#C87518" roughness={0.14} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}
