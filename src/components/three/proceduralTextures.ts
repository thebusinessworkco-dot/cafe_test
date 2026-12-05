import * as THREE from "three";

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

export function getOakWoodTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("oak-wood-v1", 256, (ctx, s) => {
    ctx.fillStyle = "#B98552";
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 3) {
      const shade = 155 + Math.sin(y * 0.08) * 18 + ((y * 13) % 14);
      ctx.fillStyle = `rgba(${shade}, ${Math.round(shade * 0.66)}, ${Math.round(shade * 0.38)}, 0.35)`;
      ctx.fillRect(0, y, s, 2);
    }
    ctx.strokeStyle = "rgba(92, 56, 26, 0.22)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      const yBase = (i * s) / 12;
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(s * 0.33, yBase + 6, s * 0.66, yBase - 6, s, yBase);
      ctx.stroke();
    }
  });
}

export function getBlisteredCrustTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("sourdough-crust-v1", 256, (ctx, s) => {
    const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.5);
    grad.addColorStop(0, "#EBC084");
    grad.addColorStop(0.75, "#D99F59");
    grad.addColorStop(1, "#BA7836");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Wood-fired leopard char blisters
    const blisters = [
      [38, 52, 8], [90, 34, 6], [150, 44, 10], [208, 72, 7],
      [220, 140, 9], [185, 205, 8], [115, 222, 11], [52, 195, 7],
      [30, 128, 9], [130, 128, 5], [75, 88, 5], [178, 96, 6],
    ];
    for (const [x, y, r] of blisters) {
      const bGrad = ctx.createRadialGradient(x, y, 1, x, y, r);
      bGrad.addColorStop(0, "rgba(46, 24, 12, 0.85)");
      bGrad.addColorStop(0.65, "rgba(92, 46, 20, 0.45)");
      bGrad.addColorStop(1, "rgba(92, 46, 20, 0)");
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function getTomatoSauceTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("tomato-sauce-v1", 256, (ctx, s) => {
    const grad = ctx.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s * 0.5);
    grad.addColorStop(0, "#C93E1E");
    grad.addColorStop(0.75, "#B33317");
    grad.addColorStop(1, "#942710");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Crushed tomato chunks & oregano flecks
    for (let i = 0; i < 65; i++) {
      const x = ((i * 73) % (s - 20)) + 10;
      const y = ((i * 137) % (s - 20)) + 10;
      ctx.fillStyle = i % 3 === 0 ? "rgba(62, 88, 42, 0.65)" : "rgba(225, 92, 52, 0.45)";
      ctx.beginPath();
      ctx.arc(x, y, i % 3 === 0 ? 1.8 : 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function getCremaTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("coffee-crema-v1", 256, (ctx, s) => {
    const grad = ctx.createRadialGradient(s / 2, s / 2, 12, s / 2, s / 2, s * 0.5);
    grad.addColorStop(0, "#9A5E36");
    grad.addColorStop(0.55, "#784424");
    grad.addColorStop(0.92, "#542C16");
    grad.addColorStop(1, "#3A1D0D");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Subtle micro-foam bubbles near rim
    ctx.fillStyle = "rgba(222, 184, 142, 0.28)";
    for (let i = 0; i < 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      const radius = s * (0.32 + ((i * 19) % 12) * 0.01);
      ctx.beginPath();
      ctx.arc(
        s / 2 + Math.cos(angle) * radius,
        s / 2 + Math.sin(angle) * radius,
        1.4 + (i % 3) * 0.6,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  });
}

export function getStonewareTexture(): THREE.CanvasTexture | null {
  return makeCanvasTexture("stoneware-v1", 256, (ctx, s) => {
    ctx.fillStyle = "#F5EFE2";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 220; i++) {
      const x = (i * 97) % s;
      const y = (i * 151) % s;
      ctx.fillStyle = i % 2 === 0 ? "rgba(110, 86, 68, 0.24)" : "rgba(160, 134, 110, 0.16)";
      ctx.beginPath();
      ctx.arc(x, y, (i % 3) * 0.5 + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
