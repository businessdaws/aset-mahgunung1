import * as THREE from 'three';

export interface ProceduralPbrSet {
  thatchMap: THREE.CanvasTexture;
  thatchNormal: THREE.CanvasTexture;
  thatchRough: THREE.CanvasTexture;
  bilikMap: THREE.CanvasTexture;
  bilikNormal: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRough: THREE.CanvasTexture;
  stoneMap: THREE.CanvasTexture;
  stoneNormal: THREE.CanvasTexture;
  stoneRough: THREE.CanvasTexture;
  rhinoMap: THREE.CanvasTexture;
  rhinoNormal: THREE.CanvasTexture;
  rhinoRough: THREE.CanvasTexture;
  clothMap: THREE.CanvasTexture;
  clothNormal: THREE.CanvasTexture;
  batikMap: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  groundNormal: THREE.CanvasTexture;
  groundRough: THREE.CanvasTexture;
  bambooLeafCard: THREE.CanvasTexture;
  // Shared PBR materials
  woodDark: THREE.MeshStandardMaterial;
  woodWarm: THREE.MeshStandardMaterial;
  thatch: THREE.MeshStandardMaterial;
  thatchDamaged: THREE.MeshStandardMaterial;
  bilik: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  amberGlow: THREE.MeshStandardMaterial;
  bambooYellow: THREE.MeshStandardMaterial;
  bambooGreen: THREE.MeshStandardMaterial;
  bambooLeaf: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = repeatX === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = repeatY === 1 ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += valueNoise2D(x * freq, z * freq) * amp;
    norm += amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Converts a grayscale height canvas into a true tangent-space RGB normal map via Sobel gradients */
function heightToNormalCanvas(src: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const srcCtx = src.getContext('2d', { willReadFrequently: true })!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return srcData[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const t = sample(x, y - 1);
      const b = sample(x, y + 1);
      const dx = (l - r) * strength;
      const dy = (t - b) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((dx * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((dy * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((dz * invLen) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return out;
}

function heightToRoughnessCanvas(src: HTMLCanvasElement, minR = 0.55, maxR = 0.96, invert = true): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const srcCtx = src.getContext('2d', { willReadFrequently: true })!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const outCtx = out.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  for (let i = 0; i < w * h * 4; i += 4) {
    const n = srcData[i] / 255;
    const t = invert ? 1 - n : n;
    const v = Math.round((minR + (maxR - minR) * t) * 255);
    dst[i] = v;
    dst[i + 1] = v;
    dst[i + 2] = v;
    dst[i + 3] = 255;
  }
  outCtx.putImageData(outImg, 0, 0);
  return out;
}

function paintThatch(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const rand = seededRand(401);

  g.fillStyle = isBump ? '#505050' : '#2E2318';
  g.fillRect(0, 0, 512, 512);

  // Overlapping horizontal ijuk palm-fiber shingle layers
  for (let row = 0; row < 16; row += 1) {
    const ry = row * 32;
    if (!isBump) {
      g.fillStyle = 'rgba(12, 9, 6, 0.55)';
      g.fillRect(0, ry + 26, 512, 7);
    } else {
      g.fillStyle = '#242424';
      g.fillRect(0, ry + 26, 512, 6);
    }
    for (let i = 0; i < 160; i += 1) {
      const x = rand() * 512;
      const len = 28 + rand() * 18;
      if (isBump) {
        const v = Math.floor(85 + rand() * 155);
        g.strokeStyle = `rgb(${v},${v},${v})`;
      } else {
        const p = rand();
        g.strokeStyle =
          p < 0.36 ? '#261C14' : p < 0.72 ? '#4D3A27' : p < 0.9 ? '#6D5236' : '#85653E';
      }
      g.lineWidth = 1.4 + rand() * 2.1;
      g.beginPath();
      g.moveTo(x, ry);
      g.quadraticCurveTo(x + (rand() - 0.5) * 5, ry + len * 0.5, x + (rand() - 0.5) * 9, ry + len);
      g.stroke();
    }
  }
  return c;
}

function paintBilik(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const rand = seededRand(522);
  g.fillStyle = isBump ? '#404040' : '#4E3924';
  g.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      const jitter = (rand() - 0.5) * 14;
      if (isBump) {
        const v = Math.min(255, Math.max(0, Math.round((alt ? 195 : 112) + jitter)));
        g.fillStyle = `rgb(${v},${v},${v})`;
      } else {
        const base = alt ? [136, 102, 66] : [96, 70, 44];
        g.fillStyle = `rgb(${Math.round(base[0] + jitter)},${Math.round(base[1] + jitter * 0.7)},${Math.round(base[2] + jitter * 0.5)})`;
      }
      g.fillRect(x + 1, y + 1, step - 2, step - 2);
      if (!isBump) {
        // Subtle woven edge shadow & split bamboo grain
        g.fillStyle = 'rgba(18, 12, 6, 0.34)';
        g.fillRect(x + 1, y + step - 3, step - 2, 2);
        g.fillStyle = alt ? 'rgba(255, 224, 178, 0.14)' : 'rgba(255, 210, 150, 0.06)';
        g.fillRect(x + 2, y + 2, alt ? step - 4 : 3, alt ? 3 : step - 4);
      }
    }
  }
  return c;
}

function paintWood(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const rand = seededRand(812);

  g.fillStyle = isBump ? '#787878' : '#4C3522';
  g.fillRect(0, 0, 512, 512);

  // Subtle plank seams
  for (let py = 0; py < 512; py += 64) {
    g.fillStyle = isBump ? '#202020' : 'rgba(14, 9, 5, 0.55)';
    g.fillRect(0, py, 512, 3);
  }
  // Organic wood grain rings & fibers
  for (let i = 0; i < 360; i += 1) {
    const y = rand() * 512;
    const wave = (rand() - 0.5) * 14;
    if (isBump) {
      const v = Math.floor(55 + rand() * 145);
      g.strokeStyle = `rgb(${v},${v},${v})`;
    } else {
      g.strokeStyle =
        rand() > 0.45 ? 'rgba(28, 18, 10, 0.46)' : 'rgba(122, 86, 52, 0.28)';
    }
    g.lineWidth = 1.2 + rand() * 3.0;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + wave, 340, y - wave * 0.7, 512, y + (rand() - 0.5) * 6);
    g.stroke();
  }
  return c;
}

function paintStone(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const img = g.createImageData(256, 256);
  const d = img.data;
  for (let y = 0; y < 256; y += 1) {
    for (let x = 0; x < 256; x += 1) {
      const n = fbm2D(x * 0.045 + 3.1, y * 0.045 + 8.4, 4);
      const speck = fbm2D(x * 0.18, y * 0.18, 2);
      const moss = fbm2D(x * 0.025 + 22, y * 0.025 + 14, 3);
      const idx = (y * 256 + x) * 4;
      if (isBump) {
        const v = Math.round((n * 0.72 + speck * 0.28) * 255);
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
      } else {
        let r = 68 + n * 48 + speck * 16;
        let gr = 71 + n * 49 + speck * 14;
        let b = 74 + n * 52 + speck * 12;
        if (moss > 0.62) {
          const m = (moss - 0.62) * 1.9;
          r = r * (1 - m) + 46 * m;
          gr = gr * (1 - m) + 74 * m;
          b = b * (1 - m) + 42 * m;
        }
        d[idx] = Math.min(255, r);
        d[idx + 1] = Math.min(255, gr);
        d[idx + 2] = Math.min(255, b);
      }
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Realistic Javan Rhinoceros armored hide with polygonal osteoderm tubercles, deep folds, & mud splatter */
function paintRhinoSkin(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const rand = seededRand(777);

  g.fillStyle = isBump ? '#6E6E6E' : '#4E4944';
  g.fillRect(0, 0, 512, 512);

  // Subtle macro hide discoloration & mud mottling
  const img = g.getImageData(0, 0, 512, 512);
  const d = img.data;
  for (let y = 0; y < 512; y += 1) {
    for (let x = 0; x < 512; x += 1) {
      const n = fbm2D(x * 0.025 + 4, y * 0.025 + 9, 4);
      const mud = fbm2D(x * 0.032 + 40, y * 0.032 + 12, 3);
      const idx = (y * 512 + x) * 4;
      if (isBump) {
        const v = Math.round(80 + n * 75);
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
      } else {
        let r = 68 + n * 38;
        let gr = 63 + n * 34;
        let b = 59 + n * 30;
        if (mud > 0.62) {
          const m = (mud - 0.62) * 1.6;
          r = r * (1 - m) + 74 * m;
          gr = gr * (1 - m) + 56 * m;
          b = b * (1 - m) + 39 * m;
        }
        d[idx] = Math.min(255, r);
        d[idx + 1] = Math.min(255, gr);
        d[idx + 2] = Math.min(255, b);
      }
    }
  }
  g.putImageData(img, 0, 0);

  // Dense Javan rhino armor tubercle scales (osteoderms)
  for (let i = 0; i < 1100; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 3.5 + rand() * 6.5;
    if (isBump) {
      const v = Math.floor(130 + rand() * 100);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.strokeStyle = 'rgba(30,30,30,0.65)';
    } else {
      const tone = 82 + Math.floor(rand() * 32);
      g.fillStyle = `rgb(${tone + 4},${tone},${tone - 4})`;
      g.strokeStyle = 'rgba(34,29,25,0.52)';
    }
    g.lineWidth = 1.1;
    g.beginPath();
    g.ellipse(x, y, r * 1.1, r * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Deep leather crease lines
  for (let i = 0; i < 28; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    g.strokeStyle = isBump ? 'rgba(22,22,22,0.8)' : 'rgba(24,19,16,0.58)';
    g.lineWidth = 2 + rand() * 3;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + (rand() - 0.5) * 90, y + 30 + rand() * 50, x + (rand() - 0.5) * 110, y + 75 + rand() * 60);
    g.stroke();
  }
  return c;
}

/** Neutral woven cotton fabric texture so material.color tints Eyang & villagers cleanly */
function paintClothTexture(isBump: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = isBump ? '#787878' : '#E2DFD9';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) {
    g.fillStyle = isBump
      ? i % 4 === 0 ? 'rgba(210,210,210,0.45)' : 'rgba(60,60,60,0.45)'
      : i % 4 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,126,120,0.24)';
    g.fillRect(0, i, 128, 1);
    g.fillRect(i, 0, 1, 128);
  }
  return c;
}

/** Traditional Sundanese batik sarong pattern (warm sandstone base for clean tinting) */
function paintBatikTexture(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#B89E82';
  g.fillRect(0, 0, 256, 256);

  // Diagonal parang & kawung floral dots
  g.strokeStyle = '#6B4E34';
  g.lineWidth = 3.5;
  for (let y = -256; y < 512; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y + 256);
    g.stroke();
  }
  g.fillStyle = '#E8C98F';
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      g.beginPath();
      g.arc(x, y, 3.6, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x - 6, y - 6, 2.0, 0, Math.PI * 2);
      g.arc(x + 6, y + 6, 2.0, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

/** Crisp alpha-cutout tropical bamboo leaf sprig card (replaces stacked cone triangles!) */
function paintBambooLeafSprig(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 256);

  // Thin drooping dark green twig stem
  g.strokeStyle = '#36542B';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(128, 240);
  g.quadraticCurveTo(132, 130, 128, 42);
  g.stroke();

  const drawLeaf = (ox: number, oy: number, angle: number, len: number, width: number, tone: string) => {
    g.save();
    g.translate(ox, oy);
    g.rotate(angle);
    const grad = g.createLinearGradient(0, 0, 0, -len);
    grad.addColorStop(0, '#2B4A24');
    grad.addColorStop(0.5, tone);
    grad.addColorStop(1, '#688F4A');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-width, -len * 0.35, 0, -len);
    g.quadraticCurveTo(width, -len * 0.35, 0, 0);
    g.closePath();
    g.fill();
    // Subtle central leaf midrib vein
    g.strokeStyle = 'rgba(165, 198, 122, 0.45)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(0, -4);
    g.lineTo(0, -len + 6);
    g.stroke();
    g.restore();
  };

  drawLeaf(128, 190, -1.15, 108, 15, '#3E6832');
  drawLeaf(128, 185, 1.18, 110, 15, '#355B2A');
  drawLeaf(128, 148, -0.88, 118, 16, '#48753A');
  drawLeaf(128, 145, 0.92, 115, 16, '#3C6631');
  drawLeaf(128, 112, -0.58, 106, 15, '#4F7E3F');
  drawLeaf(128, 110, 0.62, 104, 15, '#426F35');
  drawLeaf(128, 76, -0.28, 86, 13, '#528341');
  drawLeaf(128, 76, 0.32, 82, 13, '#467437');
  drawLeaf(128, 56, 0.02, 68, 11, '#5B8D47');
  return c;
}

/**
 * Photorealistic layered village ground texture (1024x1024):
 * FBM-blended damp dark tropical earth, worn village paths, mossy edges, puddles,
 * pebble grain, fallen bamboo leaves, and dense grass — zero cartoon stripes!
 */
function paintRealisticGround(): { albedo: HTMLCanvasElement; height: HTMLCanvasElement; rough: HTMLCanvasElement } {
  const size = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const aCtx = albedo.getContext('2d')!;
  const aImg = aCtx.createImageData(size, size);

  const height = document.createElement('canvas');
  height.width = size;
  height.height = size;
  const hCtx = height.getContext('2d', { willReadFrequently: true })!;
  const hImg = hCtx.createImageData(size, size);

  const rough = document.createElement('canvas');
  rough.width = size;
  rough.height = size;
  const rCtx = rough.getContext('2d')!;
  const rImg = rCtx.createImageData(size, size);

  const ad = aImg.data;
  const hd = hImg.data;
  const rd = rImg.data;

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let y = 0; y < size; y += 1) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * 2 - 1;
      const nMacro = fbm2D(x * 0.011 + 3.2, y * 0.011 + 7.5, 4);
      const nMid = fbm2D(x * 0.036 + 15.1, y * 0.036 + 2.8, 3);
      const nFine = fbm2D(x * 0.14 + 41, y * 0.14 + 29, 2);

      // Organic warped distance to the N-S road, E-W road, and central Balai courtyard
      const warpX = (nMacro - 0.5) * 0.14 + (nMid - 0.5) * 0.04;
      const warpY = (nMacro - 0.5) * 0.14 + (nMid - 0.5) * 0.04;
      const dNS = Math.abs(nx + warpX * 0.65);
      const dEW = Math.abs(ny - 0.02 + warpY * 0.55);
      const dYard = Math.hypot(nx + warpX * 0.4, (ny + 0.02) * 1.05 + warpY * 0.4);

      const roadNS = 1 - smoothstep(0.11, 0.25, dNS);
      const roadEW = 1 - smoothstep(0.08, 0.22, dEW);
      const yardMask = 1 - smoothstep(0.14, 0.36, dYard);
      let dirtMask = Math.max(roadNS, roadEW, yardMask);
      // Organic patchy wear breaking up edges naturally
      dirtMask = Math.max(0, Math.min(1, dirtMask + (nMid - 0.48) * 0.38));

      // Subtle damp mud patches inside the dirt road (no sharp crater rims)
      const puddleNoise = fbm2D(x * 0.02 + 88, y * 0.02 + 34, 3);
      const puddleMask = dirtMask * smoothstep(0.67, 0.85, puddleNoise);

      // Base lush moonlit grass color (rich twilight emerald-olive matching ref images 3 & 4)
      let gR = 30 + nMacro * 22 + nFine * 11;
      let gG = 54 + nMacro * 28 + nFine * 14;
      let gB = 33 + nMacro * 15 + nFine * 9;

      // Base warm-tan compacted tropical dirt road (rich earthy tan, zero white sand glare!)
      let sR = 84 + nMid * 30 + nFine * 14;
      let sG = 66 + nMid * 24 + nFine * 11;
      let sB = 46 + nMid * 17 + nFine * 8;

      // Subtle warm golden brightening near central Balai courtyard
      sR += yardMask * 14 * nFine;
      sG += yardMask * 11 * nFine;
      sB += yardMask * 7 * nFine;

      // Softly darken damp spots without artificial harsh rims
      sR = sR * (1 - puddleMask * 0.24);
      sG = sG * (1 - puddleMask * 0.22);
      sB = sB * (1 - puddleMask * 0.18);

      // Blend grass -> dirt organically
      const r = gR * (1 - dirtMask) + sR * dirtMask;
      const gr = gG * (1 - dirtMask) + sG * dirtMask;
      const b = gB * (1 - dirtMask) + sB * dirtMask;

      // Height field: gently level toward flat water surface inside damp spots
      const rawDirtH = 0.38 + nMid * 0.14 + nFine * 0.18;
      const hVal = dirtMask < 0.5
        ? 0.44 + nMid * 0.18 + nFine * 0.18
        : rawDirtH * (1 - puddleMask * 0.72) + 0.36 * (puddleMask * 0.72);

      // Roughness map: damp earth ~0.52, dry soil ~0.88, grass matte ~0.95
      const rVal = dirtMask < 0.5
        ? 0.92 + nFine * 0.06
        : (0.8 + nFine * 0.12) * (1 - puddleMask) + 0.52 * puddleMask;

      const idx = (y * size + x) * 4;
      ad[idx] = Math.min(255, Math.max(0, r));
      ad[idx + 1] = Math.min(255, Math.max(0, gr));
      ad[idx + 2] = Math.min(255, Math.max(0, b));
      ad[idx + 3] = 255;

      const hv = Math.round(Math.min(1, Math.max(0, hVal)) * 255);
      hd[idx] = hv;
      hd[idx + 1] = hv;
      hd[idx + 2] = hv;
      hd[idx + 3] = 255;

      const rv = Math.round(Math.min(1, Math.max(0, rVal)) * 255);
      rd[idx] = rv;
      rd[idx + 1] = rv;
      rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Scatter subtle river pebbles, fallen dry bamboo leaves & tiny wildflowers along borders
  const rand = seededRand(2025);
  for (let i = 0; i < 680; i += 1) {
    const px = rand() * size;
    const py = rand() * size;
    const roll = rand();
    if (roll < 0.58) {
      // Smooth river pebble
      const pr = 1.2 + rand() * 3.0;
      const tone = 98 + Math.floor(rand() * 44);
      aCtx.fillStyle = `rgba(${tone},${tone - 4},${tone - 9},0.62)`;
      aCtx.beginPath();
      aCtx.ellipse(px, py, pr * 1.2, pr * 0.85, rand() * Math.PI, 0, Math.PI * 2);
      aCtx.fill();
      hCtx.fillStyle = 'rgba(220,220,220,0.65)';
      hCtx.beginPath();
      hCtx.arc(px, py, pr, 0, Math.PI * 2);
      hCtx.fill();
    } else if (roll < 0.9) {
      // Fallen dry golden-brown leaf
      aCtx.save();
      aCtx.translate(px, py);
      aCtx.rotate(rand() * Math.PI * 2);
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(132, 102, 54, 0.56)' : 'rgba(92, 76, 38, 0.52)';
      aCtx.beginPath();
      aCtx.ellipse(0, 0, 5.5, 1.8, 0, 0, Math.PI * 2);
      aCtx.fill();
      aCtx.restore();
    } else {
      // Tiny glowing storybook white/gold wildflower speck
      aCtx.fillStyle = rand() > 0.45 ? 'rgba(245, 240, 212, 0.78)' : 'rgba(248, 206, 114, 0.75)';
      aCtx.beginPath();
      aCtx.arc(px, py, 1.4 + rand() * 1.1, 0, Math.PI * 2);
      aCtx.fill();
    }
  }

  return { albedo, height, rough };
}

export function buildProceduralPbr(maxAnisotropy: number): ProceduralPbrSet {
  const thatchColorC = paintThatch(false);
  const thatchBumpC = paintThatch(true);
  const bilikColorC = paintBilik(false);
  const bilikBumpC = paintBilik(true);
  const woodColorC = paintWood(false);
  const woodBumpC = paintWood(true);
  const stoneColorC = paintStone(false);
  const stoneBumpC = paintStone(true);
  const rhinoColorC = paintRhinoSkin(false);
  const rhinoBumpC = paintRhinoSkin(true);
  const clothColorC = paintClothTexture(false);
  const clothBumpC = paintClothTexture(true);
  const batikColorC = paintBatikTexture();
  const groundSet = paintRealisticGround();
  const leafCardC = paintBambooLeafSprig();

  const thatchMap = makeCanvasTex(thatchColorC, true, 2, 2, maxAnisotropy);
  const thatchNormal = makeCanvasTex(heightToNormalCanvas(thatchBumpC, 3.4), false, 2, 2, maxAnisotropy);
  const thatchRough = makeCanvasTex(heightToRoughnessCanvas(thatchBumpC, 0.85, 0.99, true), false, 2, 2, maxAnisotropy);

  const bilikMap = makeCanvasTex(bilikColorC, true, 2, 1, maxAnisotropy);
  const bilikNormal = makeCanvasTex(heightToNormalCanvas(bilikBumpC, 3.1), false, 2, 1, maxAnisotropy);

  const woodMap = makeCanvasTex(woodColorC, true, 1, 1, maxAnisotropy);
  const woodNormal = makeCanvasTex(heightToNormalCanvas(woodBumpC, 2.5), false, 1, 1, maxAnisotropy);
  const woodRough = makeCanvasTex(heightToRoughnessCanvas(woodBumpC, 0.56, 0.92, true), false, 1, 1, maxAnisotropy);

  const stoneMap = makeCanvasTex(stoneColorC, true, 1, 1, maxAnisotropy);
  const stoneNormal = makeCanvasTex(heightToNormalCanvas(stoneBumpC, 2.9), false, 1, 1, maxAnisotropy);
  const stoneRough = makeCanvasTex(heightToRoughnessCanvas(stoneBumpC, 0.62, 0.94, true), false, 1, 1, maxAnisotropy);

  const rhinoMap = makeCanvasTex(rhinoColorC, true, 2, 2, maxAnisotropy);
  const rhinoNormal = makeCanvasTex(heightToNormalCanvas(rhinoBumpC, 3.6), false, 2, 2, maxAnisotropy);
  const rhinoRough = makeCanvasTex(heightToRoughnessCanvas(rhinoBumpC, 0.54, 0.9, true), false, 2, 2, maxAnisotropy);

  const clothMap = makeCanvasTex(clothColorC, true, 2, 2, maxAnisotropy);
  const clothNormal = makeCanvasTex(heightToNormalCanvas(clothBumpC, 1.8), false, 2, 2, maxAnisotropy);
  const batikMap = makeCanvasTex(batikColorC, true, 2, 2, maxAnisotropy);

  const groundMap = makeCanvasTex(groundSet.albedo, true, 1, 1, maxAnisotropy);
  const groundNormal = makeCanvasTex(heightToNormalCanvas(groundSet.height, 1.4), false, 1, 1, maxAnisotropy);
  const groundRough = makeCanvasTex(groundSet.rough, false, 1, 1, maxAnisotropy);

  const bambooLeafCard = makeCanvasTex(leafCardC, true, 1, 1, maxAnisotropy);
  bambooLeafCard.wrapS = THREE.ClampToEdgeWrapping;
  bambooLeafCard.wrapT = THREE.ClampToEdgeWrapping;

  const woodDark = new THREE.MeshStandardMaterial({
    map: woodMap,
    normalMap: woodNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: woodRough,
    color: 0x8f6b47,
    roughness: 0.92,
    metalness: 0.04,
  });
  const woodWarm = new THREE.MeshStandardMaterial({
    map: woodMap,
    normalMap: woodNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: woodRough,
    color: 0xc9965e,
    roughness: 0.84,
    metalness: 0.05,
  });
  const thatch = new THREE.MeshStandardMaterial({
    map: thatchMap,
    normalMap: thatchNormal,
    normalScale: new THREE.Vector2(1.35, 1.35),
    roughnessMap: thatchRough,
    color: 0xcba16a,
    roughness: 0.96,
    metalness: 0.0,
  });
  const thatchDamaged = new THREE.MeshStandardMaterial({
    map: thatchMap,
    normalMap: thatchNormal,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: thatchRough,
    color: 0x6e5842,
    roughness: 1.0,
    metalness: 0.0,
  });
  const bilik = new THREE.MeshStandardMaterial({
    map: bilikMap,
    normalMap: bilikNormal,
    normalScale: new THREE.Vector2(1.2, 1.2),
    color: 0xdcb886,
    roughness: 0.86,
    metalness: 0.0,
  });
  const stone = new THREE.MeshStandardMaterial({
    map: stoneMap,
    normalMap: stoneNormal,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: stoneRough,
    color: 0xadb8c2,
    roughness: 0.94,
    metalness: 0.08,
  });
  const iron = new THREE.MeshStandardMaterial({
    color: 0x353b47,
    roughness: 0.34,
    metalness: 0.88,
  });
  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xffdc8a,
    emissive: 0xf7a42e,
    emissiveIntensity: 2.1,
    roughness: 0.25,
    metalness: 0.0,
  });
  const bambooYellow = new THREE.MeshStandardMaterial({
    color: 0xf7cc52,
    emissive: 0xd4941f,
    emissiveIntensity: 0.45,
    roughness: 0.26,
    metalness: 0.14,
  });
  const bambooGreen = new THREE.MeshStandardMaterial({
    color: 0x568542,
    roughness: 0.46,
    metalness: 0.06,
  });
  const bambooLeaf = new THREE.MeshStandardMaterial({
    color: 0x4b7a3c,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const rope = new THREE.MeshStandardMaterial({
    color: 0x9c7645,
    roughness: 0.94,
    metalness: 0.0,
  });

  const allTex = [
    thatchMap, thatchNormal, thatchRough,
    bilikMap, bilikNormal,
    woodMap, woodNormal, woodRough,
    stoneMap, stoneNormal, stoneRough,
    rhinoMap, rhinoNormal, rhinoRough,
    clothMap, clothNormal, batikMap,
    groundMap, groundNormal, groundRough,
    bambooLeafCard,
  ];
  const allMat = [
    woodDark, woodWarm, thatch, thatchDamaged, bilik,
    stone, iron, amberGlow, bambooYellow, bambooGreen,
    bambooLeaf, rope,
  ];

  return {
    thatchMap, thatchNormal, thatchRough,
    bilikMap, bilikNormal,
    woodMap, woodNormal, woodRough,
    stoneMap, stoneNormal, stoneRough,
    rhinoMap, rhinoNormal, rhinoRough,
    clothMap, clothNormal, batikMap,
    groundMap, groundNormal, groundRough,
    bambooLeafCard,
    woodDark, woodWarm, thatch, thatchDamaged, bilik,
    stone, iron, amberGlow, bambooYellow, bambooGreen,
    bambooLeaf, rope,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
      allMat.forEach((m) => m.dispose());
    },
  };
}

function addCastReceive(obj: THREE.Object3D, castShadow: boolean): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
    }
  });
}

function makeGableRoofGeometry(width: number, height: number, depth: number, overhang = 0.45): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2 + overhang;
  shape.moveTo(-hw, 0);
  shape.lineTo(0, height);
  shape.lineTo(hw, 0);
  shape.lineTo(hw - 0.14, -0.22);
  shape.lineTo(0, height - 0.28);
  shape.lineTo(-hw + 0.14, -0.22);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth + overhang * 1.6,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  geo.center();
  geo.computeBoundingBox();
  if (geo.boundingBox) geo.translate(0, -geo.boundingBox.min.y, 0);
  return geo;
}

export interface Building3DRig {
  root: THREE.Group;
  structure: THREE.Group;
  ruinPile: THREE.Group;
  roofMesh: THREE.Mesh;
  applyDamageState: (hp: number, maxHp: number) => void;
}

export function createRumahPanggung3D(
  pbr: ProceduralPbrSet,
  castShadow: boolean,
): Building3DRig {
  const root = new THREE.Group();
  const structure = new THREE.Group();
  root.add(structure);

  const stiltPositions: Array<[number, number]> = [
    [-1.25, -1.05], [0, -1.05], [1.25, -1.05],
    [-1.25, 1.05], [0, 1.05], [1.25, 1.05],
  ];
  const stoneGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.36, 9);
  const stiltGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.92, 12);
  const discGeo = new THREE.CylinderGeometry(0.36, 0.34, 0.09, 16);

  for (const [sx, sz] of stiltPositions) {
    const stone = new THREE.Mesh(stoneGeo, pbr.stone);
    stone.position.set(sx, 0.18, sz);
    const post = new THREE.Mesh(stiltGeo, pbr.woodDark);
    post.position.set(sx, 0.78, sz);
    const disc = new THREE.Mesh(discGeo, pbr.woodWarm);
    disc.position.set(sx, 0.88, sz);
    structure.add(stone, post, disc);
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.18, 2.95), pbr.woodWarm);
  deck.position.set(0, 1.24, 0.12);
  const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.16, 0.18), pbr.woodDark);
  frontBeam.position.set(0, 1.12, 1.38);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.68, 1.72, 2.28), pbr.bilik);
  body.position.set(0, 2.18, -0.05);
  structure.add(deck, frontBeam, body);

  const cornerGeo = new THREE.BoxGeometry(0.18, 1.82, 0.18);
  for (const cx of [-1.34, 1.34]) {
    for (const cz of [-1.18, 1.08]) {
      const p = new THREE.Mesh(cornerGeo, pbr.woodDark);
      p.position.set(cx, 2.2, cz);
      structure.add(p);
    }
  }

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.32, 0.12), pbr.woodDark);
  doorFrame.position.set(-0.22, 1.98, 1.11);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.18, 0.14), pbr.woodWarm);
  doorPanel.position.set(-0.22, 1.96, 1.12);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pbr.iron);
  handle.position.set(-0.02, 1.92, 1.21);
  structure.add(doorFrame, doorPanel, handle);

  const addFramedWindow = (x: number, y: number, z: number, rotY = 0) => {
    const winGrp = new THREE.Group();
    winGrp.position.set(x, y, z);
    winGrp.rotation.y = rotY;
    winGrp.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.09), pbr.woodDark),
      new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.11), pbr.amberGlow),
      new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.13), pbr.woodDark),
      new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.13), pbr.woodDark),
    );
    structure.add(winGrp);
  };
  addFramedWindow(0.76, 2.18, 1.11, 0);
  addFramedWindow(-1.35, 2.18, 0.0, -Math.PI / 2);
  addFramedWindow(1.35, 2.18, 0.0, Math.PI / 2);

  const ladder = new THREE.Group();
  ladder.position.set(-0.22, 0.02, 1.56);
  ladder.rotation.x = -0.52;
  const railGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.68, 8);
  const lRail = new THREE.Mesh(railGeo, pbr.woodDark);
  lRail.position.set(-0.32, 0.78, 0);
  const rRail = new THREE.Mesh(railGeo, pbr.woodDark);
  rRail.position.set(0.32, 0.78, 0);
  ladder.add(lRail, rRail);
  const rungGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8);
  rungGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 5; i += 1) {
    const rung = new THREE.Mesh(rungGeo, pbr.woodWarm);
    rung.position.set(0, 0.24 + i * 0.28, 0.02);
    ladder.add(rung);
  }
  structure.add(ladder);

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.38, 0);
  gableShape.lineTo(0, 1.75);
  gableShape.lineTo(1.38, 0);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 2.26, bevelEnabled: false });
  gableGeo.center();
  gableGeo.computeBoundingBox();
  if (gableGeo.boundingBox) gableGeo.translate(0, -gableGeo.boundingBox.min.y, 0);
  const gable = new THREE.Mesh(gableGeo, pbr.woodWarm);
  gable.position.set(0, 3.04, -0.05);
  structure.add(gable);

  const roofMesh = new THREE.Mesh(makeGableRoofGeometry(3.0, 2.02, 2.55, 0.56), pbr.thatch);
  roofMesh.position.set(0, 3.0, -0.05);
  structure.add(roofMesh);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.18, 0.92), pbr.thatch);
  awning.position.set(0, 2.86, 1.42);
  awning.rotation.x = 0.36;
  structure.add(awning);

  const ridgeLog = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.55, 10), pbr.woodDark);
  ridgeLog.rotation.x = Math.PI / 2;
  ridgeLog.position.set(0, 5.02, -0.05);
  structure.add(ridgeLog);

  const tieGeo = new THREE.BoxGeometry(0.55, 0.08, 0.08);
  for (let i = -2; i <= 2; i += 1) {
    const tie = new THREE.Mesh(tieGeo, pbr.woodWarm);
    tie.position.set(0, 5.04, -0.05 + i * 0.62);
    tie.rotation.z = 0.35;
    structure.add(tie);
  }

  const ruinPile = new THREE.Group();
  ruinPile.visible = false;
  const mound = new THREE.Mesh(new THREE.ConeGeometry(2.1, 0.72, 9), pbr.thatchDamaged);
  mound.scale.set(1.15, 1, 0.95);
  mound.position.y = 0.32;
  ruinPile.add(mound);
  for (let i = 0; i < 6; i += 1) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.18), pbr.woodDark);
    beam.position.set((i - 2.5) * 0.45, 0.28 + (i % 2) * 0.18, (i % 3 - 1) * 0.55);
    beam.rotation.set((i % 2) * 0.25, i * 0.65, (i % 2 ? 1 : -1) * 0.3);
    ruinPile.add(beam);
  }
  root.add(ruinPile);

  addCastReceive(root, castShadow);

  return {
    root,
    structure,
    ruinPile,
    roofMesh,
    applyDamageState: (hp: number, maxHp: number) => {
      if (hp <= 0) {
        structure.visible = false;
        ruinPile.visible = true;
      } else if (hp < maxHp) {
        structure.visible = true;
        ruinPile.visible = false;
        structure.rotation.z = -0.065;
        roofMesh.material = pbr.thatchDamaged;
      } else {
        structure.visible = true;
        ruinPile.visible = false;
        structure.rotation.z = 0;
        roofMesh.material = pbr.thatch;
      }
    },
  };
}

export function createLumbung3D(pbr: ProceduralPbrSet, castShadow: boolean): Building3DRig {
  const root = new THREE.Group();
  const structure = new THREE.Group();
  root.add(structure);

  const stoneGeo = new THREE.CylinderGeometry(0.18, 0.27, 0.28, 8);
  const stiltGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.9, 10);
  const discGeo = new THREE.CylinderGeometry(0.3, 0.28, 0.08, 14);

  for (const sx of [-0.75, 0.75]) {
    for (const sz of [-0.65, 0.65]) {
      const s = new THREE.Mesh(stoneGeo, pbr.stone);
      s.position.set(sx, 0.14, sz);
      const p = new THREE.Mesh(stiltGeo, pbr.woodDark);
      p.position.set(sx, 0.72, sz);
      const d = new THREE.Mesh(discGeo, pbr.woodWarm);
      d.position.set(sx, 0.84, sz);
      structure.add(s, p, d);
    }
  }

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.16, 1.75), pbr.woodWarm);
  base.position.y = 1.18;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.88, 1.48, 4), pbr.bilik);
  body.rotation.y = Math.PI / 4;
  body.position.y = 1.98;
  structure.add(base, body);

  const hatchGrp = new THREE.Group();
  hatchGrp.position.set(0, 1.92, 0.87);
  hatchGrp.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.08), pbr.woodDark),
    new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.1), pbr.amberGlow),
    new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.12), pbr.woodDark),
    new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.12), pbr.woodDark),
  );
  structure.add(hatchGrp);

  const roofMesh = new THREE.Mesh(makeGableRoofGeometry(2.05, 1.85, 1.85, 0.42), pbr.thatch);
  roofMesh.position.set(0, 2.52, 0);
  structure.add(roofMesh);

  const ruinPile = new THREE.Group();
  ruinPile.visible = false;
  const mound = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.58, 9), pbr.thatchDamaged);
  mound.position.y = 0.28;
  ruinPile.add(mound);
  root.add(ruinPile);

  addCastReceive(root, castShadow);

  return {
    root,
    structure,
    ruinPile,
    roofMesh,
    applyDamageState: (hp: number, maxHp: number) => {
      if (hp <= 0) {
        structure.visible = false;
        ruinPile.visible = true;
      } else if (hp < maxHp) {
        structure.visible = true;
        ruinPile.visible = false;
        structure.rotation.z = 0.08;
        roofMesh.material = pbr.thatchDamaged;
      } else {
        structure.visible = true;
        ruinPile.visible = false;
        structure.rotation.z = 0;
        roofMesh.material = pbr.thatch;
      }
    },
  };
}

export function createBalaiKampung3D(pbr: ProceduralPbrSet, castShadow: boolean): Building3DRig {
  const root = new THREE.Group();
  const structure = new THREE.Group();
  root.add(structure);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.88, 0.42, 8), pbr.stone);
  plinth.position.y = 0.21;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.52, 0.24, 8), pbr.woodWarm);
  deck.position.y = 0.54;
  structure.add(plinth, deck);

  for (let i = 0; i < 2; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.45), pbr.woodWarm);
    step.position.set(0, 0.16 + i * 0.2, 2.68 - i * 0.28);
    structure.add(step);
  }

  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.25, 10);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const pillar = new THREE.Mesh(pillarGeo, pbr.woodDark);
    pillar.position.set(Math.cos(a) * 2.05, 1.78, Math.sin(a) * 2.05);
    structure.add(pillar);
  }

  const railGeo = new THREE.BoxGeometry(1.5, 0.1, 0.1);
  for (let i = 0; i < 8; i += 1) {
    if (i === 1 || i === 2) continue;
    const a = (i / 8) * Math.PI * 2 + Math.PI / 4;
    const r = new THREE.Mesh(railGeo, pbr.woodWarm);
    r.position.set(Math.cos(a) * 1.98, 1.15, Math.sin(a) * 1.98);
    r.rotation.y = -a + Math.PI / 2;
    structure.add(r);
  }

  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.55, 8), pbr.thatch);
  lowerRoof.position.y = 3.45;
  lowerRoof.rotation.y = Math.PI / 8;
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.15, 8), pbr.thatch);
  upperRoof.position.y = 4.48;
  upperRoof.rotation.y = Math.PI / 8;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), pbr.bambooYellow);
  finial.position.y = 5.1;
  structure.add(lowerRoof, upperRoof, finial);

  for (const lx of [-1.05, 1.05]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), pbr.iron);
    chain.position.set(lx, 2.55, 0.9);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6), pbr.amberGlow);
    bulb.position.set(lx, 2.2, 0.9);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 6), pbr.iron);
    cap.position.set(lx, 2.38, 0.9);
    structure.add(chain, bulb, cap);
  }

  const ruinPile = new THREE.Group();
  ruinPile.visible = false;
  root.add(ruinPile);

  addCastReceive(root, castShadow);

  return {
    root,
    structure,
    ruinPile,
    roofMesh: lowerRoof,
    applyDamageState: () => {},
  };
}

/**
 * Anatomically sculpted Realistic 3D Eyang Setia Tirta Wiguna:
 * LatheGeometry draped Sundanese pangsi tunic + woven cloth PBR + folded beubeur sash +
 * sculpted neck, jaw, nose, brow ridge, ears, silver mustache, pleated black iket with tail fold +
 * tapered articulated limbs + segmented yellow bamboo staff
 */
export interface Eyang3DRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  staff: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
}

export function createEyang3D(pbr: ProceduralPbrSet, castShadow: boolean): Eyang3DRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const clothMat = new THREE.MeshStandardMaterial({
    map: pbr.clothMap,
    normalMap: pbr.clothNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0x313644,
    roughness: 0.86,
    metalness: 0.04,
  });
  const sashMat = new THREE.MeshStandardMaterial({
    map: pbr.batikMap,
    color: 0xd4a464,
    roughness: 0.84,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc98b60,
    roughness: 0.62,
    metalness: 0.02,
  });
  // Traditional brown-amber patterned Sundanese batik iket headband (matches reference portraits!)
  const iketMat = new THREE.MeshStandardMaterial({
    map: pbr.batikMap,
    color: 0xc08b4e,
    roughness: 0.84,
  });
  const mustacheMat = new THREE.MeshStandardMaterial({
    color: 0xe6e0d4,
    roughness: 0.84,
  });

  // Sculpted tapered pangsi legs with knee silhouette & leather sandals
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.88, 0);
    const legPts = [
      new THREE.Vector2(0.08, -0.78),
      new THREE.Vector2(0.11, -0.62),
      new THREE.Vector2(0.14, -0.4),
      new THREE.Vector2(0.155, -0.15),
      new THREE.Vector2(0.175, 0.02),
    ];
    const trouser = new THREE.Mesh(new THREE.LatheGeometry(legPts, 14), clothMat);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), skinMat);
    foot.scale.set(0.95, 0.55, 1.55);
    foot.position.set(0, -0.79, 0.08);
    const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.34), pbr.woodDark);
    sandal.position.set(0, -0.85, 0.08);
    leg.add(trouser, foot, sandal);
    return leg;
  };
  const leftLeg = makeLeg(-0.17);
  const rightLeg = makeLeg(0.17);
  body.add(leftLeg, rightLeg);

  // Draped Sundanese pangsi tunic (LatheGeometry with flared lower hem & rounded shoulders)
  const tunicPts = [
    new THREE.Vector2(0.41, 0.72),
    new THREE.Vector2(0.36, 0.86),
    new THREE.Vector2(0.33, 1.04),
    new THREE.Vector2(0.38, 1.38),
    new THREE.Vector2(0.36, 1.62),
    new THREE.Vector2(0.16, 1.72),
  ];
  const tunic = new THREE.Mesh(new THREE.LatheGeometry(tunicPts, 18), clothMat);
  tunic.scale.set(1.06, 1, 0.82);
  body.add(tunic);

  // Folded waist batik beubeur sash + hanging end flap
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 10, 20), sashMat);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.12, 0.86, 1.25);
  sash.position.y = 0.94;
  const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.05), sashMat);
  sashTail.position.set(-0.12, 0.76, 0.28);
  sashTail.rotation.set(0.12, 0, -0.18);
  body.add(sash, sashTail);

  // Sculpted shoulder scarf/selendang fold across back & chest
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 18), sashMat);
  scarf.position.set(0, 1.62, 0);
  scarf.rotation.x = Math.PI / 2 + 0.14;
  scarf.scale.set(1.38, 0.95, 0.8);
  body.add(scarf);

  // Neck + Sculpted organic Head (jaw, nose, brow, ears, eyes, white mustache, black Sundanese iket)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 12), skinMat);
  neck.position.y = 1.76;
  body.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 2.02;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
  skull.scale.set(0.92, 1.06, 0.98);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 8), skinMat);
  nose.rotation.x = Math.PI / 2 + 0.15;
  nose.position.set(0, -0.01, 0.22);
  const earGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.scale.set(0.5, 1.15, 0.8);
  earL.position.set(-0.21, 0, -0.01);
  const earR = earL.clone();
  earR.position.x = 0.21;
  headGroup.add(skull, nose, earL, earR);

  // Grey hair tucked strictly around nape & lower sides
  const hairBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 16, 12, 0, Math.PI * 2, Math.PI * 0.44, Math.PI * 0.34),
    mustacheMat,
  );
  hairBack.scale.set(0.94, 1.02, 0.98);
  hairBack.position.set(0, 0.0, -0.02);
  headGroup.add(hairBack);

  // Layered pleated black Sundanese iket (makuta/totopong) with hanging back tails
  const iketBand = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.062, 10, 20), iketMat);
  iketBand.rotation.x = Math.PI / 2 - 0.12;
  iketBand.scale.set(0.96, 1.04, 1.15);
  iketBand.position.set(0, 0.12, 0);
  const iketCap = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), iketMat);
  iketCap.scale.set(0.96, 0.92, 1.02);
  iketCap.position.set(0, 0.11, -0.01);
  const iketTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.06), iketMat);
  iketTail.position.set(-0.04, 0.07, -0.24);
  iketTail.rotation.set(0.45, 0, -0.15);
  const iketTail2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.19, 0.06), iketMat);
  iketTail2.position.set(0.05, 0.08, -0.23);
  iketTail2.rotation.set(0.55, 0, 0.2);
  headGroup.add(iketBand, iketCap, iketTail, iketTail2);

  // Deep-set calm eyes + white brows + flowing white mustache
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161210 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
  eyeL.position.set(-0.075, 0.02, 0.198);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.075;
  const browGeo = new THREE.CapsuleGeometry(0.014, 0.055, 4, 6);
  const browL = new THREE.Mesh(browGeo, mustacheMat);
  browL.rotation.z = Math.PI / 2 - 0.1;
  browL.position.set(-0.078, 0.068, 0.205);
  const browR = browL.clone();
  browR.rotation.z = Math.PI / 2 + 0.1;
  browR.position.x = 0.078;
  const stacheL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.1, 4, 8), mustacheMat);
  stacheL.rotation.z = Math.PI / 2 - 0.25;
  stacheL.position.set(-0.055, -0.085, 0.208);
  const stacheR = stacheL.clone();
  stacheR.rotation.z = Math.PI / 2 + 0.25;
  stacheR.position.x = 0.055;
  headGroup.add(eyeL, eyeR, browL, browR, stacheL, stacheR);
  body.add(headGroup);

  // Realistic tapered sleeves & articulated hands
  const makeArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 1.56, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), clothMat);
    const sleevePts = [
      new THREE.Vector2(0.085, -0.58),
      new THREE.Vector2(0.1, -0.32),
      new THREE.Vector2(0.118, -0.04),
    ];
    const sleeve = new THREE.Mesh(new THREE.LatheGeometry(sleevePts, 12), clothMat);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), skinMat);
    hand.scale.set(0.9, 1.15, 0.85);
    hand.position.y = -0.62;
    arm.add(shoulder, sleeve, hand);
    return arm;
  };
  const leftArm = makeArm(-0.42);
  const rightArm = makeArm(0.42);
  body.add(leftArm, rightArm);

  // Tapered segmented 3D Yellow Bamboo staff gripped cleanly in right hand
  const staff = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.054, 2.42, 12), pbr.bambooYellow);
  pole.position.y = 0.22;
  staff.add(pole);
  const nodeGeo = new THREE.TorusGeometry(0.054, 0.015, 6, 12);
  nodeGeo.rotateX(Math.PI / 2);
  for (const ny of [-0.68, -0.18, 0.32, 0.82, 1.28]) {
    const node = new THREE.Mesh(nodeGeo, pbr.woodWarm);
    node.position.y = ny;
    staff.add(node);
  }
  staff.position.set(0.04, -0.45, 0.14);
  staff.rotation.x = 0.18;
  rightArm.add(staff);

  addCastReceive(root, castShadow);

  return { root, body, leftLeg, rightLeg, leftArm, rightArm, staff, bodyMat: clothMat };
}

/**
 * Anatomically sculpted Realistic 3D Badak Jawa (Single-horned Javan Rhinoceros):
 * Muscular shoulder hump, overlapping thick armor plate folds, sculpted bent legs & 3-toed hooves,
 * realistic tapered skull with nostrils/lips/ears/brow ridges, wet snout, curved keratin TubeGeometry horn
 */
export interface Rhino3DRig {
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
  stunHalo: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
}

export function createRhino3D(pbr: ProceduralPbrSet, castShadow: boolean): Rhino3DRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skinMat = new THREE.MeshStandardMaterial({
    map: pbr.rhinoMap,
    normalMap: pbr.rhinoNormal,
    normalScale: new THREE.Vector2(1.45, 1.45),
    roughnessMap: pbr.rhinoRough,
    color: 0xcabca8,
    roughness: 0.92,
    metalness: 0.04,
  });
  const foldShadowMat = new THREE.MeshStandardMaterial({
    map: pbr.rhinoMap,
    normalMap: pbr.rhinoNormal,
    color: 0x5c5045,
    roughness: 0.92,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xa69274,
    roughness: 0.3,
    metalness: 0.14,
  });
  const hoofMat = new THREE.MeshStandardMaterial({
    color: 0x4a3f36,
    roughness: 0.66,
  });

  // Sculpted LatheGeometry muscular torso profile rotated along Z
  const torsoPts = [
    new THREE.Vector2(0.05, -2.02),
    new THREE.Vector2(0.86, -1.68),
    new THREE.Vector2(1.06, -1.05),
    new THREE.Vector2(1.02, -0.35),
    new THREE.Vector2(1.16, 0.35),
    new THREE.Vector2(1.08, 0.95),
    new THREE.Vector2(0.76, 1.48),
    new THREE.Vector2(0.08, 1.65),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 20);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, skinMat);
  torso.scale.set(0.95, 0.92, 1.0);
  torso.position.set(0, 1.62, -0.05);
  body.add(torso);

  // Characteristic Javan rhino muscular shoulder hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), skinMat);
  hump.scale.set(0.88, 0.68, 1.15);
  hump.position.set(0, 2.28, 0.58);
  body.add(hump);

  // Overlapping leather armor collar folds with dark recessed crease rings
  const addArmorFold = (zPos: number, r: number, yPos: number) => {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12, 10, 20), skinMat);
    collar.scale.set(0.94, 0.95, 1.3);
    collar.position.set(0, yPos, zPos);
    const crease = new THREE.Mesh(new THREE.TorusGeometry(r - 0.04, 0.05, 6, 18), foldShadowMat);
    crease.scale.set(0.94, 0.95, 1.0);
    crease.position.set(0, yPos, zPos + 0.11);
    body.add(collar, crease);
  };
  addArmorFold(1.08, 0.88, 1.68); // neck armor fold
  addArmorFold(0.18, 1.04, 1.64); // iconic Javan shoulder saddle fold
  addArmorFold(-0.88, 1.0, 1.56); // haunch fold

  // 4 sculpted bent muscular pillar legs + 3-toed hooves
  const legPositions: Array<[number, number, boolean]> = [
    [-0.64, 0.88, true], [0.64, 0.88, true],
    [-0.66, -0.92, false], [0.66, -0.92, false],
  ];
  const legs: THREE.Group[] = [];
  for (const [lx, lz, isFront] of legPositions) {
    const leg = new THREE.Group();
    leg.position.set(lx, 1.24, lz);
    const legPts = [
      new THREE.Vector2(0.24, -1.12),
      new THREE.Vector2(0.21, -0.78),
      new THREE.Vector2(0.26, -0.45),
      new THREE.Vector2(isFront ? 0.34 : 0.38, -0.04),
      new THREE.Vector2(0.28, 0.16),
    ];
    const shaft = new THREE.Mesh(new THREE.LatheGeometry(legPts, 14), skinMat);
    const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.27, 0.16, 12), hoofMat);
    sole.position.y = -1.16;
    // 3 sculpted keratin toe nails facing forward
    for (const tx of [-0.14, 0, 0.14]) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), hoofMat);
      toe.scale.set(0.95, 0.72, 1.2);
      toe.position.set(tx, -1.18, 0.2);
      leg.add(toe);
    }
    leg.add(shaft, sole);
    body.add(leg);
    legs.push(leg);
  }

  // Sculpted organic Javan rhinoceros Head (no blocky box corners)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 1.38);

  const headPts = [
    new THREE.Vector2(0.06, 1.62), // prehensile lip tip
    new THREE.Vector2(0.26, 1.54),
    new THREE.Vector2(0.36, 1.22), // snout
    new THREE.Vector2(0.5, 0.78), // jaw/cheeks
    new THREE.Vector2(0.62, 0.32), // skull back
    new THREE.Vector2(0.54, -0.08),
  ];
  const headGeo = new THREE.LatheGeometry(headPts, 18);
  headGeo.rotateX(Math.PI / 2);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.scale.set(0.96, 0.86, 1.0);
  headGroup.add(headMesh);

  // Curved thick single keratin horn (TubeGeometry cula satu!)
  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 1.18),
    new THREE.Vector3(0, 0.42, 1.38),
    new THREE.Vector3(0, 0.78, 1.48),
    new THREE.Vector3(0, 1.02, 1.32),
  ]);
  const hornGeo = new THREE.TubeGeometry(hornCurve, 16, 0.14, 12, false);
  const hPos = hornGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i += 1) {
    const ringIdx = Math.floor(i / 13);
    const t = Math.min(1, ringIdx / 16);
    const center = hornCurve.getPoint(t);
    const taper = Math.max(0.12, 1 - t * 0.88);
    hPos.setXYZ(
      i,
      center.x + (hPos.getX(i) - center.x) * taper,
      center.y + (hPos.getY(i) - center.y) * taper,
      center.z + (hPos.getZ(i) - center.z) * taper,
    );
  }
  hornGeo.computeVertexNormals();
  headGroup.add(new THREE.Mesh(hornGeo, hornMat));

  // Nostril slits & subtle prehensile lower lip
  const nostrilGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const nL = new THREE.Mesh(nostrilGeo, hoofMat);
  nL.scale.set(0.6, 0.8, 1.3);
  nL.position.set(-0.14, -0.06, 1.48);
  const nR = nL.clone();
  nR.position.x = 0.14;
  headGroup.add(nL, nR);

  // Sculpted ears
  const earGeo = new THREE.ConeGeometry(0.13, 0.36, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.4, 0.44, 0.28);
  earL.rotation.set(-0.22, 0, 0.38);
  const earR = earL.clone();
  earR.position.x = 0.4;
  earR.rotation.z = -0.38;
  headGroup.add(earL, earR);

  // Heavy brow ridges + glowing amber eyes
  const browGeo = new THREE.CapsuleGeometry(0.06, 0.18, 4, 8);
  const browL = new THREE.Mesh(browGeo, foldShadowMat);
  browL.rotation.x = Math.PI / 2;
  browL.position.set(-0.45, 0.16, 0.72);
  const browR = browL.clone();
  browR.position.x = 0.45;
  const eyeGeo = new THREE.SphereGeometry(0.052, 10, 10);
  const eyeL = new THREE.Mesh(eyeGeo, pbr.amberGlow);
  eyeL.position.set(-0.46, 0.08, 0.76);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.46;
  headGroup.add(browL, browR, eyeL, eyeR);

  body.add(headGroup);

  // Swinging tufted tail
  const tail = new THREE.Group();
  tail.position.set(0, 1.54, -1.96);
  const tailStick = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.025, 0.76, 6), skinMat);
  tailStick.rotation.x = -0.5;
  tailStick.position.set(0, -0.26, -0.22);
  const tailTuft = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 6), hoofMat);
  tailTuft.position.set(0, -0.56, -0.36);
  tailTuft.rotation.x = -2.6;
  tail.add(tailStick, tailTuft);
  body.add(tail);

  const stunHalo = new THREE.Group();
  stunHalo.position.set(0, 3.15, 0.9);
  stunHalo.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.22, 0);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(starGeo, pbr.amberGlow);
    star.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
    stunHalo.add(star);
  }
  root.add(stunHalo);

  addCastReceive(root, castShadow);

  return { root, body, headGroup, legs, tail, stunHalo, skinMat };
}

/** Realistic 3D Sundanese Villager with LatheGeometry batik sarong, fitted kebaya/shirt, and sculpted head */
export interface Villager3DRig {
  root: THREE.Group;
  body: THREE.Group;
  waveArm: THREE.Group;
  beacon: THREE.Group;
}

export function createVillager3D(
  palette: { shirt: number; sarong: number; isFemale: boolean },
  pbr: ProceduralPbrSet,
  castShadow: boolean,
): Villager3DRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shirtMat = new THREE.MeshStandardMaterial({
    map: pbr.clothMap,
    normalMap: pbr.clothNormal,
    color: palette.shirt,
    roughness: 0.88,
  });
  const sarongMat = new THREE.MeshStandardMaterial({
    map: pbr.batikMap,
    color: palette.sarong,
    roughness: 0.92,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xbf8660, roughness: 0.66 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1614, roughness: 0.88 });

  // Flowing draped LatheGeometry batik sarong skirt
  const skirtPts = [
    new THREE.Vector2(0.32, 0.04),
    new THREE.Vector2(0.28, 0.38),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.22, 0.9),
  ];
  const skirt = new THREE.Mesh(new THREE.LatheGeometry(skirtPts, 14), sarongMat);
  body.add(skirt);

  // Fitted kebaya / kampret shirt silhouette
  const torsoPts = [
    new THREE.Vector2(0.24, 0.84),
    new THREE.Vector2(0.22, 1.06),
    new THREE.Vector2(0.26, 1.32),
    new THREE.Vector2(0.14, 1.46),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 14), shirtMat);
  torso.scale.set(1.06, 1, 0.82);
  body.add(torso);

  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.042, 8, 16), pbr.woodWarm);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.06, 0.84, 1);
  sash.position.y = 0.86;
  body.add(sash);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.16, 10), skinMat);
  neck.position.y = 1.48;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), skinMat);
  head.scale.set(0.92, 1.05, 0.96);
  head.position.y = 1.66;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 1.65, 0.17);
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.188, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hair.position.y = 1.69;
  body.add(neck, head, nose, hair);

  if (palette.isFemale) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), hairMat);
    bun.position.set(0, 1.64, -0.18);
    body.add(bun);
  }

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.5, 10), shirtMat);
  armL.position.set(-0.29, 1.15, 0);
  armL.rotation.z = 0.24;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  handL.position.set(-0.35, 0.9, 0);
  body.add(armL, handL);

  const waveArm = new THREE.Group();
  waveArm.position.set(0.24, 1.32, 0);
  const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), shirtMat);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.48, 10), shirtMat);
  armR.position.y = 0.22;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), skinMat);
  handR.position.y = 0.46;
  waveArm.add(shoulderR, armR, handR);
  body.add(waveArm);

  const beacon = new THREE.Group();
  beacon.position.y = 2.4;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.12), pbr.amberGlow);
  bar.position.y = 0.14;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), pbr.amberGlow);
  dot.position.y = -0.17;
  beacon.add(bar, dot);
  root.add(beacon);

  addCastReceive(root, castShadow);
  return { root, body, waveArm, beacon };
}

export function createOilLamp3D(pbr: ProceduralPbrSet, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.26, 6), pbr.stone);
  stoneBase.position.y = 0.13;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 1.95, 10), pbr.woodDark);
  post.position.y = 1.15;
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), pbr.iron);
  shelf.position.y = 2.1;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.46, 4), pbr.amberGlow);
  core.rotation.y = Math.PI / 4;
  core.position.y = 2.36;
  const strutGeo = new THREE.BoxGeometry(0.045, 0.5, 0.045);
  for (const sx of [-0.18, 0.18]) {
    for (const sz of [-0.18, 0.18]) {
      const strut = new THREE.Mesh(strutGeo, pbr.iron);
      strut.position.set(sx, 2.36, sz);
      g.add(strut);
    }
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.3, 4), pbr.iron);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.74;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 12), pbr.iron);
  ring.position.y = 2.92;

  g.add(stoneBase, post, shelf, core, roof, ring);
  addCastReceive(g, castShadow);
  return g;
}

export function createFence3D(pbr: ProceduralPbrSet, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const postGeo = new THREE.BoxGeometry(0.22, 1.15, 0.22);
  const capGeo = new THREE.ConeGeometry(0.17, 0.16, 4);
  for (const px of [-0.95, 0.95]) {
    const post = new THREE.Mesh(postGeo, pbr.woodDark);
    post.position.set(px, 0.575, 0);
    const cap = new THREE.Mesh(capGeo, pbr.woodWarm);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(px, 1.22, 0);
    g.add(post, cap);
  }
  const railGeo = new THREE.BoxGeometry(2.45, 0.16, 0.1);
  for (const ry of [0.38, 0.84]) {
    const rail = new THREE.Mesh(railGeo, pbr.woodWarm);
    rail.position.set(0, ry, 0.04);
    g.add(rail);
  }
  addCastReceive(g, castShadow);
  return g;
}

/**
 * Realistic Tropical Sundanese Bamboo Grove Clump:
 * Gently arching TubeGeometry culms with distinct nodes + airy alpha-cutout multi-leaf sprig cards
 * (completely replaces stacked pine-like cones!)
 */
export function createBambooClump3D(pbr: ProceduralPbrSet, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(505);

  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 0.16, 10), pbr.woodDark);
  mound.position.y = 0.06;
  g.add(mound);

  const sprigMat = new THREE.MeshStandardMaterial({
    map: pbr.bambooLeafCard,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    roughness: 0.68,
    metalness: 0.02,
  });
  const sprigGeo = new THREE.PlaneGeometry(1.55, 1.65);
  sprigGeo.translate(0, 0.68, 0);

  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + rand() * 0.45;
    const dist = 0.12 + rand() * 0.38;
    const h = 3.8 + rand() * 1.6;
    const lean = 0.42 + rand() * 0.48;
    const ox = Math.cos(a) * dist;
    const oz = Math.sin(a) * dist;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, 0, oz),
      new THREE.Vector3(ox + Math.cos(a) * lean * 0.25, h * 0.4, oz + Math.sin(a) * lean * 0.25),
      new THREE.Vector3(ox + Math.cos(a) * lean * 0.72, h * 0.78, oz + Math.sin(a) * lean * 0.72),
      new THREE.Vector3(ox + Math.cos(a) * lean * 1.15, h, oz + Math.sin(a) * lean * 1.15),
    ]);
    const culm = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.068 + rand() * 0.02, 7, false), pbr.bambooGreen);
    g.add(culm);

    // Subtle pale bamboo node rings along arched culm
    for (const t of [0.22, 0.44, 0.66, 0.86]) {
      const pt = curve.getPoint(t);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.015, 5, 8), pbr.woodWarm);
      ring.position.copy(pt);
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
    }

    // Natural airy fanning alpha-cutout bamboo leaf sprigs near top half
    for (let s = 0; s < 4; s += 1) {
      const t = 0.56 + s * 0.14;
      const pt = curve.getPoint(Math.min(0.98, t));
      const card = new THREE.Mesh(sprigGeo, sprigMat);
      card.position.copy(pt);
      card.rotation.set(0.55 + rand() * 0.4, a + s * 1.55 + rand() * 0.5, (rand() - 0.5) * 0.4);
      card.scale.setScalar(0.85 + rand() * 0.38);
      g.add(card);
    }
  }
  addCastReceive(g, castShadow);
  return g;
}

export function createTrap3D(pbr: ProceduralPbrSet): THREE.Group {
  const g = new THREE.Group();
  const pitPad = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.15, 0.08, 16), pbr.woodDark);
  pitPad.position.y = 0.04;
  const ropeRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.095, 8, 22), pbr.rope);
  ropeRing.rotation.x = Math.PI / 2;
  ropeRing.position.y = 0.11;
  g.add(pitPad, ropeRing);

  const stakeGeo = new THREE.CylinderGeometry(0.06, 0.1, 1.65, 8);
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const s = new THREE.Mesh(stakeGeo, pbr.bambooYellow);
    s.position.set(Math.cos(a) * 0.45, 0.28, Math.sin(a) * 0.45);
    s.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
    g.add(s);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), pbr.amberGlow);
  knot.position.y = 0.2;
  g.add(knot);
  return g;
}

export interface Sawah3DHandle {
  group: THREE.Group;
  update: (time: number) => void;
}

/**
 * Curved multi-tier organic Sawah rice paddy terrace with grey riverstone retaining walls,
 * mossy grass embankments, bright silvery-blue moonlit reflecting water shader,
 * and neat rows of bright green rice sprouts (inspired by reference images 3 & 4!)
 */
export function createSawahTerrace3D(pbr: ProceduralPbrSet, w: number, d: number): Sawah3DHandle {
  const g = new THREE.Group();

  const mossBundMat = new THREE.MeshStandardMaterial({
    color: 0x3d6639,
    normalMap: pbr.groundNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.92,
  });

  // Curved kidney-like rounded basin shape
  const makeBasinShape = (rw: number, rd: number, seedOffset: number): THREE.Shape => {
    const s = new THREE.Shape();
    const pts = 24;
    for (let i = 0; i <= pts; i += 1) {
      const a = (i / pts) * Math.PI * 2;
      const wobble = 1 + 0.12 * Math.sin(a * 2 + seedOffset) + 0.07 * Math.cos(a * 3 - seedOffset);
      const px = Math.cos(a) * rw * wobble;
      const pz = Math.sin(a) * rd * wobble;
      if (i === 0) s.moveTo(px, pz);
      else s.lineTo(px, pz);
    }
    return s;
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(-0.35, 0.58, -0.72).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMoonDir;
      varying vec3 vWorldPos;
      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 3.8 + uTime * 1.1) * cos(p.y * 3.2 - uTime * 0.85);
        float w2 = sin((p.x - p.y) * 5.6 - uTime * 1.45);
        vec3 n = normalize(vec3((w1 + w2) * 0.06, 1.0, (w1 - w2) * 0.06));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(n, viewDir), 0.0), 2.2);
        vec3 refl = reflect(-uMoonDir, n);
        float spec = pow(max(dot(refl, viewDir), 0.0), 28.0);
        float sparkle = pow(max(dot(refl, viewDir), 0.0), 92.0);
        // Luminous silvery-blue moonlight reflecting paddy water matching reference images 3 & 4
        vec3 deepCol = vec3(0.24, 0.42, 0.60);
        vec3 skyCol = vec3(0.68, 0.84, 0.96);
        vec3 col = mix(deepCol, skyCol, clamp(0.36 + fresnel * 0.62, 0.0, 1.0));
        col += vec3(0.95, 0.98, 1.0) * (spec * 0.42 + sparkle * 0.92);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // Two stepped organic curved paddy tiers (lower wider + upper nestled)
  const tiers = [
    { rw: w * 0.56, rd: d * 0.52, y: 0.24, ox: 0, oz: 0, seed: 0.4 },
    { rw: w * 0.38, rd: d * 0.34, y: 0.52, ox: -w * 0.14, oz: -d * 0.14, seed: 1.9 },
  ];

  const sproutGeo = new THREE.ConeGeometry(0.062, 0.48, 4);
  for (const t of tiers) {
    // Stone retaining wall base
    const wallShape = makeBasinShape(t.rw, t.rd, t.seed);
    const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: t.y, bevelEnabled: false });
    wallGeo.rotateX(-Math.PI / 2);
    const wall = new THREE.Mesh(wallGeo, pbr.stone);
    wall.position.set(t.ox, 0, t.oz);
    g.add(wall);

    // Mossy green embankment lip
    const lipShape = makeBasinShape(t.rw * 1.03, t.rd * 1.03, t.seed);
    const lipGeo = new THREE.ExtrudeGeometry(lipShape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 2 });
    lipGeo.rotateX(-Math.PI / 2);
    const lip = new THREE.Mesh(lipGeo, mossBundMat);
    lip.position.set(t.ox, t.y - 0.03, t.oz);
    g.add(lip);

    // Silvery-blue moonlit water basin inside
    const waterShape = makeBasinShape(t.rw * 0.88, t.rd * 0.88, t.seed);
    const waterGeo = new THREE.ShapeGeometry(waterShape, 20);
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(t.ox, t.y + 0.075, t.oz);
    g.add(water);

    // Neat bright green rice sprouts standing in the reflecting water
    const step = 0.72;
    for (let rx = -t.rw * 0.72; rx <= t.rw * 0.72; rx += step) {
      for (let rz = -t.rd * 0.72; rz <= t.rd * 0.72; rz += step) {
        if ((rx * rx) / ((t.rw * 0.76) ** 2) + (rz * rz) / ((t.rd * 0.76) ** 2) > 1) continue;
        const tuft = new THREE.Mesh(sproutGeo, pbr.bambooLeaf);
        tuft.position.set(t.ox + rx, t.y + 0.24, t.oz + rz);
        tuft.rotation.z = Math.sin(rx * 2 + rz) * 0.16;
        g.add(tuft);
      }
    }
  }

  return {
    group: g,
    update: (time: number) => {
      waterMat.uniforms.uTime.value = time;
    },
  };
}

/** Graceful curving Coconut Palm tree matching reference image 4 */
export function createPalmTree3D(pbr: ProceduralPbrSet, castShadow: boolean, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(Math.floor(seed * 997) + 17);
  const h = 6.2 + rand() * 1.8;
  const leanX = (rand() - 0.5) * 1.6;
  const leanZ = (rand() - 0.5) * 1.6;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, h * 0.35, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.75, h * 0.72, leanZ * 0.75),
    new THREE.Vector3(leanX, h, leanZ),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.22, 8, false), pbr.woodDark);
  g.add(trunk);

  const top = curve.getPoint(1);
  // Subtle coconut cluster
  const nutMat = new THREE.MeshStandardMaterial({ color: 0x5c4228, roughness: 0.78 });
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), nutMat);
    nut.position.set(top.x + Math.cos(a) * 0.22, top.y - 0.16, top.z + Math.sin(a) * 0.22);
    g.add(nut);
  }

  // Natural drooping palm frond blades extending horizontally along +Z & arching gracefully DOWN (-Y)
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x2f5a2f,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.28, 0.55, 0.34, 1.35);
  frondShape.quadraticCurveTo(0.22, 2.35, 0.08, 3.05);
  frondShape.lineTo(0, 3.45);
  frondShape.lineTo(-0.08, 3.05);
  frondShape.quadraticCurveTo(-0.22, 2.35, -0.34, 1.35);
  frondShape.quadraticCurveTo(-0.28, 0.55, 0, 0);
  const frondGeo = new THREE.ShapeGeometry(frondShape, 8);
  // Orient blade along +Z and bend smoothly downward into a natural umbrella arc
  frondGeo.rotateX(Math.PI / 2);
  const fPos = frondGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i += 1) {
    const z = fPos.getZ(i);
    const t = Math.max(0, z / 3.45);
    fPos.setY(i, Math.sin(t * Math.PI * 0.52) * 0.55 - t * t * 1.95);
  }
  frondGeo.computeVertexNormals();

  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + rand() * 0.28;
    const frond = new THREE.Mesh(frondGeo, frondMat);
    frond.position.copy(top);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = a;
    frond.rotation.x = (i % 3 === 0 ? -0.18 : 0.14) + rand() * 0.14;
    frond.scale.setScalar(0.88 + rand() * 0.22);
    g.add(frond);
  }

  addCastReceive(g, castShadow);
  return g;
}

/** Lush broad-leaf Indonesian Banana tree matching reference image 4 */
export function createBananaTree3D(pbr: ProceduralPbrSet, castShadow: boolean, seed = 2): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(Math.floor(seed * 613) + 31);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.26, 2.4, 8),
    pbr.bambooGreen,
  );
  stem.position.y = 1.2;
  g.add(stem);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3a6a33,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.42, 0.45, 0.36, 1.45);
  shape.quadraticCurveTo(0.22, 2.1, 0, 2.35);
  shape.quadraticCurveTo(-0.22, 2.1, -0.36, 1.45);
  shape.quadraticCurveTo(-0.42, 0.45, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 7);
  geo.rotateX(Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const t = Math.max(0, z / 2.35);
    pos.setY(i, Math.sin(t * Math.PI * 0.5) * 0.32 - t * t * 1.15);
  }
  geo.computeVertexNormals();

  for (let i = 0; i < 6; i += 1) {
    const leaf = new THREE.Mesh(geo, leafMat);
    leaf.position.y = 2.15 + rand() * 0.25;
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = (i / 6) * Math.PI * 2 + rand() * 0.3;
    leaf.rotation.x = (i % 2 === 0 ? -0.15 : 0.1) + rand() * 0.12;
    g.add(leaf);
  }

  addCastReceive(g, castShadow);
  return g;
}

/** Instanced 3D swaying wild tropical grass tufts bordering roads, houses & hills (680+ blades!) */
export interface FoliageHandle {
  mesh: THREE.Group;
  dispose: () => void;
}

export function createVillageFoliage3D(): FoliageHandle {
  const group = new THREE.Group();
  const count = 720;
  // Tapered curved grass blade cluster geometry (3 blades crossed into a natural tuft)
  const positions: number[] = [];
  const uvs: number[] = [];
  const addBlade = (ox: number, oz: number, angle: number, h: number, w: number, bend: number) => {
    const cx = Math.cos(angle);
    const cz = Math.sin(angle);
    const px = -cz * w;
    const pz = cx * w;
    const tipX = ox + cx * bend;
    const tipZ = oz + cz * bend;
    const midX = ox + cx * bend * 0.35;
    const midZ = oz + cz * bend * 0.35;
    positions.push(
      ox - px, 0, oz - pz,
      ox + px, 0, oz + pz,
      midX + px * 0.58, h * 0.52, midZ + pz * 0.58,
      ox - px, 0, oz - pz,
      midX + px * 0.58, h * 0.52, midZ + pz * 0.58,
      midX - px * 0.58, h * 0.52, midZ - pz * 0.58,
    );
    uvs.push(0, 0, 1, 0, 1, 0.5, 0, 0, 1, 0.5, 0, 0.5);
    positions.push(
      midX - px * 0.58, h * 0.52, midZ - pz * 0.58,
      midX + px * 0.58, h * 0.52, midZ + pz * 0.58,
      tipX, h, tipZ,
    );
    uvs.push(0, 0.5, 1, 0.5, 0.5, 1);
  };
  addBlade(0, 0, 0, 0.44, 0.068, 0.14);
  addBlade(0.06, -0.04, 2.09, 0.38, 0.064, 0.12);
  addBlade(-0.06, 0.04, 4.18, 0.34, 0.06, 0.13);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const flowerGeo = new THREE.SphereGeometry(0.075, 6, 5);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x5c4c24,
    emissiveIntensity: 0.42,
    roughness: 0.65,
  });
  const flowerCount = 95;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const rand = seededRand(4242);

  const sawahRects: Array<[number, number, number, number]> = [
    [-12.8, -12.6, 3.0, 2.6],
    [12.8, -12.6, 3.0, 2.6],
    [-16.8, 6.2, 2.5, 3.2],
    [16.8, 6.6, 2.5, 3.2],
  ];

  let placed = 0;
  let fPlaced = 0;
  let attempts = 0;
  while (placed < count && attempts < 4500) {
    attempts += 1;
    const x = (rand() - 0.5) * 44;
    const z = (rand() - 0.5) * 44;
    if (Math.abs(x) < 3.6 && Math.abs(z) < 20) continue;
    if (Math.abs(z) < 2.6 && Math.abs(x) < 18) continue;
    if (Math.hypot(x, z - 0.5) < 4.8) continue;
    let inSawah = false;
    for (const [sx, sz, hx, hz] of sawahRects) {
      if (Math.abs(x - sx) < hx && Math.abs(z - sz) < hz) {
        inSawah = true;
        break;
      }
    }
    if (inSawah) continue;

    const s = 0.65 + rand() * 0.9;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.8 + rand() * 0.55), s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);

    const gTone = rand();
    // Linear RGB for lush moonlit olive-emerald grass (matches reference images 3 & 4)
    color.setRGB(
      0.048 + gTone * 0.036,
      0.105 + gTone * 0.068,
      0.035 + gTone * 0.022,
    );
    mesh.setColorAt(placed, color);
    placed += 1;

    if (fPlaced < flowerCount && rand() < 0.16) {
      dummy.position.set(x + (rand() - 0.5) * 0.25, 0.2 + rand() * 0.14, z + (rand() - 0.5) * 0.25);
      dummy.scale.setScalar(0.75 + rand() * 0.55);
      dummy.updateMatrix();
      flowers.setMatrixAt(fPlaced, dummy.matrix);
      flowers.setColorAt(
        fPlaced,
        rand() > 0.45 ? new THREE.Color(0xf7f1da) : new THREE.Color(0xf7c966),
      );
      fPlaced += 1;
    }
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;

  flowers.count = fPlaced;
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;

  group.add(mesh, flowers);

  return {
    mesh: group,
    dispose: () => {
      geo.dispose();
      mat.dispose();
      flowerGeo.dispose();
      flowerMat.dispose();
    },
  };
}

export function createMountainTerrain3D(pbr: ProceduralPbrSet): THREE.Mesh {
  const segs = 80;
  const size = 210;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color('#2E4D32');
  const cMid = new THREE.Color('#254233');
  const cRock = new THREE.Color('#344E63');
  const cPeak = new THREE.Color('#1F354D');
  const temp = new THREE.Color();

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dx = Math.max(0, Math.abs(x) - 18.5);
    const dz = Math.max(0, Math.abs(z) - 19.5);
    const edgeDist = Math.hypot(dx, dz);

    let y = -0.05;
    if (edgeDist > 0) {
      const ramp = Math.min(1, edgeDist / 28);
      const smoothRamp = ramp * ramp * (3 - 2 * ramp);
      const n1 = fbm2D(x * 0.045 + 11.3, z * 0.045 + 7.1);
      const n2 = fbm2D(x * 0.11 + 3.4, z * 0.11 + 19.2);
      const northBoost = z < -12 ? 1.55 : 0.9;
      y = -0.05 + smoothRamp * (6.8 + n1 * 18.0 + n2 * 5.0) * northBoost;
    }
    pos.setY(i, y);

    const hNorm = Math.max(0, Math.min(1, y / 22));
    if (hNorm < 0.28) temp.copy(cLow).lerp(cMid, hNorm / 0.28);
    else if (hNorm < 0.62) temp.copy(cMid).lerp(cRock, (hNorm - 0.28) / 0.34);
    else temp.copy(cRock).lerp(cPeak, (hNorm - 0.62) / 0.38);

    colors[i * 3] = temp.r;
    colors[i * 3 + 1] = temp.g;
    colors[i * 3 + 2] = temp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: pbr.groundNormal,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.22,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function createBoulder3D(
  pbr: ProceduralPbrSet,
  seed: number,
  scale: number,
  castShadow: boolean,
): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(0.68, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm2D(x * 1.9 + seed * 3.1, z * 1.9 + y * 1.4 + seed * 1.7);
    const disp = 0.78 + n * 0.42;
    pos.setXYZ(i, x * disp * 1.15, Math.max(-0.25, y * disp * 0.72), z * disp);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, pbr.stone);
  mesh.scale.setScalar(scale);
  mesh.position.y = 0.16 * scale;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

export function createSteppingPath3D(pbr: ProceduralPbrSet): THREE.Group {
  const g = new THREE.Group();
  const rand = seededRand(909);
  const stoneGeo = new THREE.CylinderGeometry(0.52, 0.62, 0.07, 8);

  for (let z = -9.6; z <= 14.2; z += 2.35) {
    const s = new THREE.Mesh(stoneGeo, pbr.stone);
    s.position.set((rand() - 0.5) * 0.9, 0.02, z);
    s.scale.set(0.9 + rand() * 0.45, 1, 0.7 + rand() * 0.35);
    s.rotation.y = rand() * Math.PI;
    s.receiveShadow = true;
    g.add(s);
  }
  return g;
}
