import * as THREE from 'three';

/**
 * Deteksi otomatis aset drop-in di /public/assets/ agar user cukup menaruh file PNG/JPG
 * dengan nama standar (eyang.png, badak.png, rumah.png, tanah.jpg, dst.) tanpa error 404.
 */
const discoveredDropInAssets: Record<string, string> =
  typeof (import.meta as unknown as { glob?: unknown }).glob === 'function'
    ? (import.meta.glob('/public/assets/*.{png,jpg,jpeg,webp}', { eager: true }) as Record<
        string,
        string
      >)
    : {};

function dropIn(stem: string, fallback: string): string {
  const lower = `/${stem.toLowerCase()}.`;
  const hit = Object.keys(discoveredDropInAssets).find((p) => {
    const file = p.toLowerCase();
    return (
      file.includes(lower) &&
      (file.endsWith('.png') ||
        file.endsWith('.jpg') ||
        file.endsWith('.jpeg') ||
        file.endsWith('.webp'))
    );
  });
  return hit ? hit.replace(/^\/public/, '') : fallback;
}

export const ASSET_PATHS = {
  eyang: dropIn('eyang', '/assets/aistudio/873207031_1798585672166035_0965d458.jpeg'),
  eyangBelakang: dropIn(
    'eyang-belakang',
    '/assets/aistudio/607114400_1798585694056552_a156e853.jpeg',
  ),
  eyangLari: dropIn('eyang-lari', '/assets/aistudio/877179149_1798585698680312_24230f4f.jpeg'),
  eyangTusuk: dropIn('eyang-tusuk', '/assets/aistudio/337656021_1798585703918650_ad1849ad.jpeg'),
  badak: dropIn('badak', '/assets/aistudio/419448722_1798585744026318_e279b73d.jpeg'),
  badakSeruduk: dropIn(
    'badak-seruduk',
    '/assets/aistudio/787129082_1798585735535189_2954b182.jpeg',
  ),
  badakMurka: '/assets/aistudio/238412949_1798614019515207_30231079.jpeg',
  badakPusing: dropIn('badak-pusing', '/assets/aistudio/419448722_1798585744026318_e279b73d.jpeg'),
  ibu: dropIn('ibu', '/assets/aistudio/675571170_1798585990408991_bbfc477f.jpeg'),
  ibuLari: dropIn('ibu-lari', '/assets/aistudio/286643547_1798585723880278_03f34d78.jpeg'),
  bapak: dropIn('bapak', '/assets/aistudio/1059878305_1798585718922512_ed3b1d3b.jpeg'),
  bapakLari: dropIn('bapak-lari', '/assets/aistudio/772746250_1798585728979149_5da9316d.jpeg'),
  anak: dropIn('anak', '/assets/aistudio/429718416_1798585713790405_7b4a4ef6.jpeg'),
  anakLari: dropIn('anak-lari', '/assets/aistudio/505655626_1798585734006482_ca3d7a34.jpeg'),
  rumah: dropIn('rumah', '/assets/aistudio/116101349_1798507262811412_c91f3588.jpg'),
  rumahRusak: dropIn('rumah-rusak', ''),
  lumbung: dropIn('lumbung', ''),
  rumpun: dropIn('rumpun', ''),
  ilalang: dropIn('ilalang', ''),
  bambooWeapon: '/assets/aistudio/92889530_1798507206746718_79a1fb02.jpg',
  propsSheet: '/assets/aistudio/424434520_1798507212149847_d79d0445.jpg',
  // Tileable & landscape environment textures
  tanah: dropIn('tanah', '/assets/aistudio/16020082_1798586107901528_ba8100dd.jpeg'),
  jalan: dropIn('jalan', '/assets/aistudio/814331238_1798585594021799_6a2e1aa6.jpeg'),
  rumput: dropIn('rumput', '/assets/aistudio/370414915_1798586103116464_c6c9af77.jpeg'),
  sawah: dropIn('sawah', '/assets/aistudio/892432376_1798586107993822_ea4c11d3.jpeg'),
  air: dropIn('air', '/assets/aistudio/229559701_1798586097789780_b0ecf149.jpeg'),
  lumpur: dropIn('lumpur', '/assets/aistudio/431386214_1798586123095176_92484713.jpeg'),
  batu: dropIn('batu', '/assets/aistudio/878546471_1798586117824277_02eec223.jpeg'),
  ijuk: dropIn('ijuk', '/assets/aistudio/365513033_1798586117844612_fc2b8e08.jpeg'),
  langit: dropIn('langit', '/assets/aistudio/867601489_1798586087839796_3593b4d3.jpeg'),
  parallaxHills: '/assets/aistudio/361495551_1798586049962600_fda48aed.jpeg',
  // UI art
  menuBackdrop: '/assets/aistudio/307481040_1798507332348614_2980d559.jpg',
  loadingEye: '/assets/aistudio/690827154_1798504076603541_4c507d98.jpg',
  victoryArt: '/assets/aistudio/925437776_1798507437235400_20d29a10.jpg',
  defeatArt: '/assets/aistudio/593211235_1798507423141685_a0aba6b6.jpg',
} as const;

export interface SpriteAssetBundle {
  tex: THREE.Texture;
  aspect: number; // width / height after tight crop
}

export interface LoadedGameTextures {
  // Character sprites (2.5D billboards)
  eyang: SpriteAssetBundle;
  eyangBelakang: SpriteAssetBundle;
  eyangLari: SpriteAssetBundle;
  eyangTusuk: SpriteAssetBundle;
  badak: SpriteAssetBundle;
  badakSeruduk: SpriteAssetBundle;
  badakMurka: SpriteAssetBundle;
  badakPusing: SpriteAssetBundle;
  ibu: SpriteAssetBundle;
  ibuLari: SpriteAssetBundle;
  bapak: SpriteAssetBundle;
  bapakLari: SpriteAssetBundle;
  anak: SpriteAssetBundle;
  anakLari: SpriteAssetBundle;
  // Buildings & props
  balai: SpriteAssetBundle;
  rumahIntact: SpriteAssetBundle;
  rumahDamaged: SpriteAssetBundle;
  rumahRuined: SpriteAssetBundle;
  lumbungIntact: SpriteAssetBundle;
  lumbungDamaged: SpriteAssetBundle;
  lumbungRuined: SpriteAssetBundle;
  lamp: SpriteAssetBundle;
  fence: SpriteAssetBundle;
  bambooClump: SpriteAssetBundle;
  reedClump: SpriteAssetBundle;
  bambooWeapon: SpriteAssetBundle;
  trap: THREE.Texture;
  // Environment textures
  groundVillage: THREE.Texture;
  groundSwampWater: THREE.Texture;
  groundRumput: THREE.Texture;
  groundLumpur: THREE.Texture;
  groundJalan: THREE.Texture;
  groundSawah: THREE.Texture;
  groundBatu: THREE.Texture;
  groundIjuk: THREE.Texture;
  groundBump: THREE.Texture;
  langit: THREE.Texture;
  parallaxHills: THREE.Texture;
  // Soft decals & particles
  shadow: THREE.Texture;
  glowAmber: THREE.Texture;
  glowTeal: THREE.Texture;
  particleSoft: THREE.Texture;
  warningLane: THREE.Texture;
  // Cutout URLs for React UI & bonus chase
  eyangCutoutDataUrl: string | null;
  eyangBelakangDataUrl: string | null;
  eyangLariDataUrl: string | null;
  badakSerudukDataUrl: string | null;
  bambooWeaponDataUrl: string | null;
  jalanTextureUrl: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function makeCanvasTexture(
  canvas: HTMLCanvasElement,
  repeat = false,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeBundle(canvas: HTMLCanvasElement, repeat = false, anisotropy = 4): SpriteAssetBundle {
  return {
    tex: makeCanvasTexture(canvas, repeat, anisotropy),
    aspect: Math.max(0.25, canvas.width / Math.max(1, canvas.height)),
  };
}

/**
 * Menghapus latar belakang polos hijau (#00ff00), hijau daun lembut, atau magenta (#ff00ff),
 * disertai despill warna tepi dan crop rapat agar telapak kaki karakter menempel presisi di tanah.
 */
function chromaKeyCrop(
  img: HTMLImageElement,
  region: { y0: number; y1: number; x0?: number; x1?: number } = { y0: 0, y1: 1 },
  mode: 'pureGreen' | 'pureGreenSmoke' | 'softGreen' | 'magenta' = 'pureGreen',
  maxOutSize = 512,
  cropTight = true,
): HTMLCanvasElement {
  const sx = Math.floor((region.x0 ?? 0) * img.naturalWidth);
  const sw = Math.floor(((region.x1 ?? 1) - (region.x0 ?? 0)) * img.naturalWidth);
  const sy = Math.floor(region.y0 * img.naturalHeight);
  const sh = Math.floor((region.y1 - region.y0) * img.naturalHeight);

  const tmp = document.createElement('canvas');
  const scale = Math.min(1, maxOutSize / Math.max(sw, sh));
  const w = Math.max(16, Math.round(sw * scale));
  const h = Math.max(16, Math.round(sh * scale));
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Dynamic corner sampling for softGreen / magenta
  let bgR = 0;
  let bgG = 255;
  let bgB = 0;
  if (mode === 'softGreen' || mode === 'magenta') {
    const sampleCoords = [
      [4, 4],
      [w - 5, 4],
    ];
    let sr = 0;
    let sg = 0;
    let sb = 0;
    for (const [cx, cy] of sampleCoords) {
      const idx = (cy * w + cx) * 4;
      sr += d[idx];
      sg += d[idx + 1];
      sb += d[idx + 2];
    }
    bgR = sr / 2;
    bgG = sg / 2;
    bgB = sb / 2;
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];
      let alpha = 255;

      if (mode === 'magenta') {
        const dominance = Math.min(r, b) - g;
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        if ((dominance > 52 && r > 120 && b > 120) || (dist < 70 && r > 150 && b > 150 && g < 110)) {
          alpha = 0;
        } else if (dominance > 14 && r > 90 && b > 90) {
          alpha = Math.round(255 * Math.max(0, 1 - (dominance - 14) / 40));
          // Despill magenta fringe toward natural slate blue-green
          const cap = Math.min(255, g + 18);
          r = Math.min(r, cap);
          b = Math.min(b, Math.min(255, g + 36));
        }
      } else if (mode === 'pureGreen' || mode === 'pureGreenSmoke') {
        const dominance = g - Math.max(r, b);
        if (dominance > 50 && g > 105) {
          alpha = 0;
        } else if (dominance > 16 && g > 85) {
          alpha = Math.round(255 * Math.max(0, 1 - (dominance - 16) / 36));
          g = Math.min(g, Math.round(Math.max(r, b) * 1.03));
        } else if (dominance > 5) {
          g = Math.round(g * 0.72 + Math.max(r, b) * 0.28);
        }
        if (mode === 'pureGreenSmoke' && alpha > 0) {
          // Strip cool bluish-teal semi-transparent smoke/shadow under badakMurka hooves
          const blueCast = b - r;
          const greenCast = g - r;
          const isSmokeZone = y > h * 0.44;
          const isRedEyeOrEmber = r > g + 26 && r > b + 20;
          if (isSmokeZone && !isRedEyeOrEmber) {
            if ((blueCast > 14 && b > 52) || (greenCast > 18 && g > 68)) {
              alpha = 0;
            } else if ((blueCast > 7 && b > 44) || (greenCast > 10 && g > 56)) {
              const fade = Math.max(blueCast - 7, greenCast - 10) / 10;
              alpha = Math.min(alpha, Math.round(255 * Math.max(0, 1 - fade)));
              b = Math.min(b, r + 6);
              g = Math.min(g, r + 6);
            }
          }
        }
      } else {
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        const isBrightGreen = g > r + 18 && g > b - 18;
        if (dist < 76 && isBrightGreen) {
          alpha = 0;
        } else if (dist < 124 && isBrightGreen) {
          alpha = Math.round(255 * ((dist - 76) / 48));
          g = Math.round(g * 0.65 + Math.max(r, b) * 0.35);
        } else if (isBrightGreen && g > Math.max(r, b) + 36) {
          g = Math.round(g * 0.72 + Math.max(r, b) * 0.28);
        }
      }

      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = alpha;

      if (alpha > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (!cropTight || maxX <= minX || maxY <= minY) {
    return tmp;
  }

  const pad = 4;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d')!;
  octx.drawImage(tmp, cx, cy, cw, ch, 0, 0, cw, ch);
  return out;
}

function makeTintedCopy(source: HTMLCanvasElement, filterCss: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  const g = c.getContext('2d')!;
  g.filter = filterCss;
  g.drawImage(source, 0, 0);
  g.filter = 'none';
  return c;
}

function imageToCanvas(img: HTMLImageElement, maxSize = 1024): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(16, Math.round(img.naturalWidth * scale));
  c.height = Math.max(16, Math.round(img.naturalHeight * scale));
  const g = c.getContext('2d')!;
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function paintRadialCanvas(innerColor: string, outerColor: string, size = 128): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/**
 * Jalur peringatan serangan badak: gradien merah-amber transparan bertepi lembut
 * dengan garis panah halus agar tidak menutup jalan secara kaku.
 */
function paintWarningLaneCanvas(): HTMLCanvasElement {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;

  // Horizontal feathered lane wash (soft edges!)
  const sideGrad = g.createLinearGradient(0, 0, w, 0);
  sideGrad.addColorStop(0.0, 'rgba(217, 72, 59, 0.0)');
  sideGrad.addColorStop(0.16, 'rgba(217, 72, 59, 0.14)');
  sideGrad.addColorStop(0.5, 'rgba(255, 118, 56, 0.34)');
  sideGrad.addColorStop(0.84, 'rgba(217, 72, 59, 0.14)');
  sideGrad.addColorStop(1.0, 'rgba(217, 72, 59, 0.0)');
  g.fillStyle = sideGrad;
  g.fillRect(0, 0, w, h);

  // Soft longitudinal fade-out toward start & end tip
  g.globalCompositeOperation = 'destination-in';
  const lenGrad = g.createLinearGradient(0, 0, 0, h);
  lenGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  lenGrad.addColorStop(0.16, 'rgba(255,255,255,0.92)');
  lenGrad.addColorStop(0.78, 'rgba(255,255,255,1.0)');
  lenGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = lenGrad;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';

  // Soft thin glowing chevron flow guides pointing forward away from Badak (toward y=h / +Z)
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = 0; i < 4; i += 1) {
    const cy = 96 + i * 108;
    const alpha = 0.34 + i * 0.1;
    g.strokeStyle = `rgba(255, 168, 92, ${alpha})`;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(w * 0.27, cy);
    g.lineTo(w * 0.5, cy + 28);
    g.lineTo(w * 0.73, cy);
    g.stroke();
  }

  // Subtle dashed inner edge rails framing the lane
  g.strokeStyle = 'rgba(255, 96, 68, 0.42)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(w * 0.14, h * 0.15);
  g.lineTo(w * 0.14, h * 0.92);
  g.moveTo(w * 0.86, h * 0.15);
  g.lineTo(w * 0.86, h * 0.92);
  g.stroke();

  return c;
}

/** Bump map organik halus agar tekstur tanah, jalan & rumput tidak tampak licin seperti plastik */
function paintGroundBumpCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  const d = img.data;
  let seed = 91;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(96 + rand() * 90);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Add soft soil lumps
  for (let i = 0; i < 110; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 14;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const bright = rand() > 0.45 ? 210 : 50;
    grad.addColorStop(0, `rgba(${bright},${bright},${bright},0.35)`);
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
}

/**
 * Menggabungkan tekstur seamless asli (rumput, tanah, sawah, jalan) menjadi peta lantai Kampung Cimari
 * yang kaya, realistis, dan bebas pola kotak-kotak.
 */
function paintVillageGroundCanvas(
  rumputImg: HTMLImageElement | null,
  tanahImg: HTMLImageElement | null,
  jalanImg: HTMLImageElement | null,
  sawahImg: HTMLImageElement | null,
  batuImg: HTMLImageElement | null,
): HTMLCanvasElement {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;

  // 1) Base dark tropical forest grass (using uploaded seamless rumput)
  if (rumputImg) {
    const pat = g.createPattern(rumputImg, 'repeat');
    if (pat) {
      g.save();
      g.scale(0.32, 0.32);
      g.fillStyle = pat;
      g.fillRect(0, 0, size / 0.32, size / 0.32);
      g.restore();
    }
  } else {
    g.fillStyle = '#1F3328';
    g.fillRect(0, 0, size, size);
  }
  // Subtle night blue-green mood wash (keeping ground clearly readable!)
  g.fillStyle = 'rgba(20, 34, 46, 0.24)';
  g.fillRect(0, 0, size, size);

  // 2) Flooded sawah rice paddy patches along west & east flanks
  const drawSawah = (x: number, y: number, w: number, h: number, rot: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    // Mud bund border
    g.fillStyle = '#3E2E20';
    g.beginPath();
    g.roundRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 20);
    g.fill();
    g.beginPath();
    g.roundRect(-w / 2, -h / 2, w, h, 14);
    g.clip();
    if (sawahImg) {
      g.drawImage(sawahImg, -w / 2, -h / 2, w, h);
    } else {
      g.fillStyle = '#253D4F';
      g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.fillStyle = 'rgba(23, 36, 58, 0.22)';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.restore();
  };
  drawSawah(145, 310, 175, 250, -0.09);
  drawSawah(880, 300, 175, 250, 0.09);
  drawSawah(155, 735, 165, 210, 0.07);
  drawSawah(875, 735, 165, 210, -0.07);

  // 3) Soft feathered central village soil yard using real tanah texture (blurred alpha mask!)
  const soilLayer = document.createElement('canvas');
  soilLayer.width = size;
  soilLayer.height = size;
  const sg = soilLayer.getContext('2d')!;
  if (tanahImg) {
    const pat = sg.createPattern(tanahImg, 'repeat');
    if (pat) {
      sg.save();
      sg.scale(0.36, 0.36);
      sg.fillStyle = pat;
      sg.fillRect(0, 0, size / 0.36, size / 0.36);
      sg.restore();
    }
  } else {
    sg.fillStyle = '#5A432F';
    sg.fillRect(0, 0, size, size);
  }
  sg.fillStyle = 'rgba(130, 96, 62, 0.16)';
  sg.fillRect(0, 0, size, size);

  const soilMask = document.createElement('canvas');
  soilMask.width = size;
  soilMask.height = size;
  const mg = soilMask.getContext('2d')!;
  mg.filter = 'blur(26px)';
  mg.fillStyle = '#fff';
  mg.beginPath();
  mg.ellipse(512, 515, 232, 286, 0, 0, Math.PI * 2);
  mg.ellipse(512, 248, 168, 118, 0, 0, Math.PI * 2);
  mg.ellipse(512, 770, 152, 108, 0, 0, Math.PI * 2);
  mg.roundRect(410, 26, 204, 968, 52);
  mg.roundRect(175, 456, 674, 128, 52);
  mg.fill();
  mg.filter = 'none';

  sg.globalCompositeOperation = 'destination-in';
  sg.drawImage(soilMask, 0, 0);
  g.drawImage(soilLayer, 0, 0);

  // 4) Soft feathered central winding dirt road texture overlay
  if (jalanImg) {
    const roadLayer = document.createElement('canvas');
    roadLayer.width = size;
    roadLayer.height = size;
    const rg = roadLayer.getContext('2d')!;
    rg.drawImage(jalanImg, 326, 0, 372, 1024);

    const roadMask = document.createElement('canvas');
    roadMask.width = size;
    roadMask.height = size;
    const rmg = roadMask.getContext('2d')!;
    rmg.filter = 'blur(24px)';
    rmg.fillStyle = '#fff';
    rmg.beginPath();
    rmg.roundRect(398, -20, 228, 1064, 60);
    rmg.fill();
    rmg.filter = 'none';

    rg.globalCompositeOperation = 'destination-in';
    rg.drawImage(roadMask, 0, 0);
    g.save();
    g.globalAlpha = 0.68;
    g.drawImage(roadLayer, 0, 0);
    g.restore();
  }

  // Scattered subtle edge pebbles & mossy tufts along road shoulders for natural transition
  let pSeed = 42;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 160; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = 512 + side * (112 + pRand() * 68);
    const py = pRand() * size;
    if (i % 3 === 0) {
      g.fillStyle = `rgba(38, 62, 42, ${0.26 + pRand() * 0.2})`;
      g.beginPath();
      g.ellipse(px, py, 8 + pRand() * 14, 5 + pRand() * 8, pRand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillStyle = `rgba(118, 114, 104, ${0.32 + pRand() * 0.25})`;
      g.beginPath();
      g.ellipse(px, py, 2.5 + pRand() * 4.5, 2 + pRand() * 3.5, pRand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }

  // 5) Feathered cobblestone courtyard around Balai Kampung using real batu texture
  if (batuImg) {
    const courtLayer = document.createElement('canvas');
    courtLayer.width = size;
    courtLayer.height = size;
    const cg = courtLayer.getContext('2d')!;
    cg.drawImage(batuImg, 380, 152, 264, 196);
    cg.fillStyle = 'rgba(242, 180, 92, 0.14)';
    cg.fillRect(380, 152, 264, 196);

    const courtMask = document.createElement('canvas');
    courtMask.width = size;
    courtMask.height = size;
    const cmg = courtMask.getContext('2d')!;
    cmg.filter = 'blur(12px)';
    cmg.fillStyle = '#fff';
    cmg.beginPath();
    cmg.ellipse(512, 248, 108, 72, 0, 0, Math.PI * 2);
    cmg.fill();
    cmg.filter = 'none';

    cg.globalCompositeOperation = 'destination-in';
    cg.drawImage(courtMask, 0, 0);
    g.drawImage(courtLayer, 0, 0);
  }

  // Warm soft spotlight under Balai so destination reads clearly from anywhere
  const balaiWarm = g.createRadialGradient(512, 248, 18, 512, 248, 175);
  balaiWarm.addColorStop(0, 'rgba(242, 180, 92, 0.30)');
  balaiWarm.addColorStop(1, 'rgba(242, 180, 92, 0)');
  g.fillStyle = balaiWarm;
  g.fillRect(320, 60, 384, 384);

  return c;
}

/** Painted Sundanese Balai Kampung using real thatched roof feel */
function paintBalaiCanvas(ijukImg: HTMLImageElement | null): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 420;
  c.height = 380;
  const g = c.getContext('2d')!;

  const glow = g.createRadialGradient(210, 225, 18, 210, 225, 150);
  glow.addColorStop(0, 'rgba(242, 180, 92, 0.45)');
  glow.addColorStop(1, 'rgba(242, 180, 92, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 70, 420, 280);

  g.fillStyle = '#4B5054';
  for (const px of [98, 172, 248, 322]) g.fillRect(px - 10, 318, 20, 16);

  g.fillStyle = '#5A3E28';
  g.beginPath();
  g.roundRect(76, 286, 268, 36, 6);
  g.fill();
  g.fillStyle = '#7C5838';
  g.beginPath();
  g.roundRect(82, 272, 256, 20, 5);
  g.fill();

  g.fillStyle = '#6A492E';
  g.fillRect(174, 304, 72, 12);
  g.fillStyle = '#85603E';
  g.fillRect(168, 316, 84, 14);

  g.fillStyle = '#432D1B';
  for (const px of [102, 168, 252, 318]) g.fillRect(px - 7, 172, 14, 118);
  g.fillStyle = '#6E4C2E';
  g.fillRect(94, 244, 232, 8);
  g.fillRect(94, 262, 232, 6);

  for (const lx of [144, 276]) {
    g.strokeStyle = '#302317';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(lx, 175);
    g.lineTo(lx, 206);
    g.stroke();
    g.fillStyle = '#F2B45C';
    g.beginPath();
    g.ellipse(lx, 212, 9, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#FFF0BE';
    g.beginPath();
    g.ellipse(lx, 212, 4, 6, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Pyramidal ijuk thatched roof textured with real ijuk image!
  g.save();
  g.beginPath();
  g.moveTo(210, 48);
  g.lineTo(394, 184);
  g.quadraticCurveTo(210, 204, 26, 184);
  g.closePath();
  g.clip();
  if (ijukImg) {
    g.drawImage(ijukImg, 20, 44, 380, 170);
    const shade = g.createLinearGradient(210, 48, 210, 198);
    shade.addColorStop(0, 'rgba(242, 180, 92, 0.14)');
    shade.addColorStop(0.7, 'rgba(26, 20, 15, 0.25)');
    shade.addColorStop(1, 'rgba(18, 12, 8, 0.55)');
    g.fillStyle = shade;
    g.fillRect(20, 44, 380, 170);
  } else {
    g.fillStyle = '#3E3227';
    g.fillRect(20, 44, 380, 170);
  }
  g.restore();

  g.fillStyle = '#9C7346';
  g.beginPath();
  g.arc(210, 48, 9, 0, Math.PI * 2);
  g.fill();

  return c;
}

function paintLumbungCanvas(damage: 0 | 1 | 2, ijukImg: HTMLImageElement | null): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = 320;
  const g = c.getContext('2d')!;

  if (damage === 2) {
    g.fillStyle = 'rgba(12, 16, 18, 0.55)';
    g.beginPath();
    g.ellipse(150, 262, 95, 32, 0, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 10; i += 1) {
      g.save();
      g.translate(92 + i * 13, 240 + (i % 3) * 9);
      g.rotate((i % 2 ? 1 : -1) * 0.35);
      g.fillStyle = '#563E29';
      g.fillRect(-26, -6, 52, 12);
      g.restore();
    }
    return c;
  }

  g.save();
  if (damage === 1) {
    g.translate(150, 270);
    g.rotate(0.05);
    g.translate(-150, -270);
  }
  g.fillStyle = '#4A3321';
  g.fillRect(88, 224, 15, 62);
  g.fillRect(197, 224, 15, 62);

  const body = g.createLinearGradient(0, 118, 0, 232);
  body.addColorStop(0, damage === 1 ? '#6A4E33' : '#8A6743');
  body.addColorStop(1, '#4C3622');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(86, 128);
  g.lineTo(214, 128);
  g.lineTo(226, 232);
  g.lineTo(74, 232);
  g.closePath();
  g.fill();

  g.save();
  g.beginPath();
  g.moveTo(150, 32);
  g.quadraticCurveTo(232, 92, 244, 166);
  g.lineTo(56, 166);
  g.quadraticCurveTo(68, 92, 150, 32);
  g.closePath();
  g.clip();
  if (ijukImg) {
    g.drawImage(ijukImg, 50, 28, 200, 145);
    g.fillStyle = damage === 1 ? 'rgba(18, 12, 8, 0.42)' : 'rgba(20, 16, 12, 0.18)';
    g.fillRect(50, 28, 200, 145);
  } else {
    g.fillStyle = '#4A392B';
    g.fillRect(50, 28, 200, 145);
  }
  g.restore();

  g.fillStyle = damage === 0 ? '#F2B45C' : '#3E2C1E';
  g.beginPath();
  g.roundRect(136, 178, 28, 30, 3);
  g.fill();
  g.restore();
  return c;
}

function makeHouseVariantCanvas(base: HTMLCanvasElement, damage: 0 | 1 | 2): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = base.width;
  c.height = base.height;
  const g = c.getContext('2d')!;
  const w = c.width;
  const h = c.height;

  if (damage === 0) {
    g.filter = 'brightness(0.88) contrast(1.06)';
    g.drawImage(base, 0, 0);
    g.filter = 'none';
    return c;
  }
  if (damage === 1) {
    g.save();
    g.translate(w * 0.5, h * 0.94);
    g.rotate(-0.048);
    g.translate(-w * 0.5, -h * 0.94);
    g.filter = 'brightness(0.68) saturate(0.82)';
    g.drawImage(base, 0, 0);
    g.filter = 'none';
    g.restore();
    g.fillStyle = 'rgba(24, 17, 12, 0.8)';
    g.beginPath();
    g.moveTo(w * 0.58, h * 0.28);
    g.lineTo(w * 0.72, h * 0.37);
    g.lineTo(w * 0.67, h * 0.49);
    g.lineTo(w * 0.55, h * 0.42);
    g.closePath();
    g.fill();
    g.fillStyle = '#523824';
    g.save();
    g.translate(w * 0.24, h * 0.9);
    g.rotate(-0.28);
    g.fillRect(-w * 0.08, -h * 0.015, w * 0.16, h * 0.03);
    g.restore();
    return c;
  }
  g.save();
  g.translate(w * 0.5, h * 0.96);
  g.scale(1.02, 0.38);
  g.rotate(0.06);
  g.translate(-w * 0.5, -h * 0.96);
  g.filter = 'brightness(0.46) saturate(0.55)';
  g.drawImage(base, 0, 0);
  g.filter = 'none';
  g.restore();
  return c;
}

function paintReedClumpCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 220;
  c.height = 240;
  const g = c.getContext('2d')!;
  const blades = 16;
  for (let i = 0; i < blades; i += 1) {
    const t = i / (blades - 1);
    const bx = 36 + t * 148;
    const tipX = bx + (t - 0.5) * 62 + Math.sin(i * 2.1) * 18;
    const tipY = 24 + (i % 4) * 20;
    const grad = g.createLinearGradient(bx, 232, tipX, tipY);
    grad.addColorStop(0, '#14261E');
    grad.addColorStop(0.55, '#2A4D38');
    grad.addColorStop(1, '#587A52');
    g.strokeStyle = grad;
    g.lineWidth = 6 + (i % 3) * 2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(bx, 236);
    g.quadraticCurveTo(bx + (tipX - bx) * 0.4, 128, tipX, tipY);
    g.stroke();
    // Seed plume on taller reeds
    if (i % 3 === 1) {
      g.fillStyle = 'rgba(182, 168, 124, 0.72)';
      g.beginPath();
      g.ellipse(tipX, tipY + 4, 5, 16, (tipX - bx) * 0.008, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

function paintTrapCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const aura = g.createRadialGradient(128, 128, 10, 128, 128, 112);
  aura.addColorStop(0, 'rgba(242, 180, 92, 0.56)');
  aura.addColorStop(1, 'rgba(242, 180, 92, 0)');
  g.fillStyle = aura;
  g.fillRect(0, 0, 256, 256);

  g.strokeStyle = '#C49A5C';
  g.lineWidth = 8;
  g.beginPath();
  g.arc(128, 128, 72, 0, Math.PI * 2);
  g.stroke();

  const drawStake = (angle: number) => {
    g.save();
    g.translate(128, 128);
    g.rotate(angle);
    const sg = g.createLinearGradient(-84, 0, 84, 0);
    sg.addColorStop(0, '#D49A34');
    sg.addColorStop(0.5, '#F6CE73');
    sg.addColorStop(1, '#B87C22');
    g.fillStyle = sg;
    g.beginPath();
    g.roundRect(-84, -10, 168, 20, 8);
    g.fill();
    g.restore();
  };
  drawStake(Math.PI / 4);
  drawStake(-Math.PI / 4);
  g.fillStyle = '#5A3A1E';
  g.beginPath();
  g.arc(128, 128, 16, 0, Math.PI * 2);
  g.fill();
  return c;
}

function makeFallbackChar(isRhino: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  if (isRhino) {
    g.fillStyle = '#6B6E78';
    g.beginPath();
    g.ellipse(128, 150, 82, 48, 0, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = '#242A3C';
    g.beginPath();
    g.ellipse(128, 175, 42, 58, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#B9825A';
    g.beginPath();
    g.arc(128, 92, 26, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

export async function loadGameTextures(
  anisotropy = 4,
  onProgress?: (pct: number) => void,
): Promise<LoadedGameTextures> {
  onProgress?.(8);

  const [
    eyangImg,
    eyangBelakangImg,
    eyangLariImg,
    eyangTusukImg,
    badakImg,
    badakSerudukImg,
    badakMurkaImg,
    ibuImg,
    ibuLariImg,
    bapakImg,
    bapakLariImg,
    anakImg,
    anakLariImg,
  ] = await Promise.all([
    loadImage(ASSET_PATHS.eyang).catch(() => null),
    loadImage(ASSET_PATHS.eyangBelakang).catch(() => null),
    loadImage(ASSET_PATHS.eyangLari).catch(() => null),
    loadImage(ASSET_PATHS.eyangTusuk).catch(() => null),
    loadImage(ASSET_PATHS.badak).catch(() => null),
    loadImage(ASSET_PATHS.badakSeruduk).catch(() => null),
    loadImage(ASSET_PATHS.badakMurka).catch(() => null),
    loadImage(ASSET_PATHS.ibu).catch(() => null),
    loadImage(ASSET_PATHS.ibuLari).catch(() => null),
    loadImage(ASSET_PATHS.bapak).catch(() => null),
    loadImage(ASSET_PATHS.bapakLari).catch(() => null),
    loadImage(ASSET_PATHS.anak).catch(() => null),
    loadImage(ASSET_PATHS.anakLari).catch(() => null),
  ]);
  onProgress?.(46);

  const [
    rumahImg,
    propsImg,
    bambooImg,
    rumputImg,
    tanahImg,
    jalanImg,
    sawahImg,
    airImg,
    lumpurImg,
    batuImg,
    ijukImg,
    langitImg,
    parallaxImg,
  ] = await Promise.all([
    loadImage(ASSET_PATHS.rumah).catch(() => null),
    loadImage(ASSET_PATHS.propsSheet).catch(() => null),
    loadImage(ASSET_PATHS.bambooWeapon).catch(() => null),
    loadImage(ASSET_PATHS.rumput).catch(() => null),
    loadImage(ASSET_PATHS.tanah).catch(() => null),
    loadImage(ASSET_PATHS.jalan).catch(() => null),
    loadImage(ASSET_PATHS.sawah).catch(() => null),
    loadImage(ASSET_PATHS.air).catch(() => null),
    loadImage(ASSET_PATHS.lumpur).catch(() => null),
    loadImage(ASSET_PATHS.batu).catch(() => null),
    loadImage(ASSET_PATHS.ijuk).catch(() => null),
    loadImage(ASSET_PATHS.langit).catch(() => null),
    loadImage(ASSET_PATHS.parallaxHills).catch(() => null),
  ]);
  onProgress?.(72);

  // Chroma-key green characters (sharp silhouettes, bottom-aligned tight crop)
  const eyangCanvas = eyangImg
    ? chromaKeyCrop(eyangImg, { y0: 0, y1: 1 }, 'pureGreen', 512)
    : makeFallbackChar(false);
  const eyangBelakangCanvas = eyangBelakangImg
    ? chromaKeyCrop(eyangBelakangImg, { y0: 0, y1: 1 }, 'pureGreen', 512)
    : eyangCanvas;
  const eyangLariCanvas = eyangLariImg
    ? chromaKeyCrop(eyangLariImg, { y0: 0, y1: 1 }, 'pureGreen', 512)
    : eyangCanvas;
  const eyangTusukCanvas = eyangTusukImg
    ? chromaKeyCrop(eyangTusukImg, { y0: 0, y1: 1 }, 'pureGreen', 512)
    : eyangCanvas;

  const badakCanvas = badakImg
    ? chromaKeyCrop(badakImg, { y0: 0, y1: 1 }, 'pureGreen', 560)
    : makeFallbackChar(true);
  const badakSerudukCanvas = badakSerudukImg
    ? chromaKeyCrop(badakSerudukImg, { y0: 0, y1: 1 }, 'pureGreen', 560)
    : badakCanvas;
  const badakMurkaCanvas = badakMurkaImg
    ? chromaKeyCrop(badakMurkaImg, { y0: 0, y1: 1 }, 'pureGreenSmoke', 560)
    : badakSerudukCanvas;
  const badakPusingCanvas = makeTintedCopy(badakCanvas, 'brightness(0.86) sepia(0.28)');

  const ibuCanvas = ibuImg
    ? chromaKeyCrop(ibuImg, { y0: 0, y1: 1 }, 'pureGreen', 420)
    : makeFallbackChar(false);
  const ibuLariCanvas = ibuLariImg
    ? chromaKeyCrop(ibuLariImg, { y0: 0, y1: 1 }, 'pureGreen', 420)
    : ibuCanvas;
  const bapakCanvas = bapakImg
    ? chromaKeyCrop(bapakImg, { y0: 0, y1: 1 }, 'pureGreen', 420)
    : makeFallbackChar(false);
  const bapakLariCanvas = bapakLariImg
    ? chromaKeyCrop(bapakLariImg, { y0: 0, y1: 1 }, 'pureGreen', 420)
    : bapakCanvas;
  const anakCanvas = anakImg
    ? chromaKeyCrop(anakImg, { y0: 0, y1: 1 }, 'pureGreen', 380)
    : makeFallbackChar(false);
  const anakLariCanvas = anakLariImg
    ? chromaKeyCrop(anakLariImg, { y0: 0, y1: 1 }, 'pureGreen', 380)
    : anakCanvas;

  // Chroma-key buildings & prop sheet
  const rumahBaseCanvas = rumahImg
    ? chromaKeyCrop(rumahImg, { y0: 0, y1: 1 }, 'softGreen', 540)
    : paintBalaiCanvas(ijukImg);
  const lampCanvas = propsImg
    ? chromaKeyCrop(propsImg, { y0: 0.01, y1: 0.34, x0: 0.25, x1: 0.75 }, 'softGreen', 300)
    : paintRadialCanvas('#F2B45C', 'rgba(242,180,92,0)', 128);
  const fenceCanvas = propsImg
    ? chromaKeyCrop(propsImg, { y0: 0.35, y1: 0.63, x0: 0.14, x1: 0.86 }, 'softGreen', 340)
    : paintTrapCanvas();
  const bambooClumpCanvas = propsImg
    ? chromaKeyCrop(propsImg, { y0: 0.64, y1: 0.99, x0: 0.12, x1: 0.88 }, 'softGreen', 380)
    : paintReedClumpCanvas();
  const bambooWeaponCanvas = bambooImg
    ? chromaKeyCrop(bambooImg, { y0: 0, y1: 1 }, 'pureGreen', 256)
    : paintTrapCanvas();

  // Chroma-key MAGENTA sky from layered parallax hills backdrop!
  const parallaxCanvas = parallaxImg
    ? chromaKeyCrop(parallaxImg, { y0: 0, y1: 1 }, 'magenta', 1024, false)
    : paintRadialCanvas('rgba(31,51,40,0.4)', 'rgba(23,36,58,0)', 256);

  const langitCanvas = langitImg
    ? imageToCanvas(langitImg, 1024)
    : paintRadialCanvas('#1E3454', '#0E1726', 256);

  onProgress?.(90);

  const repeatTex = (img: HTMLImageElement | null, fallbackHex: string) => {
    const c = img ? imageToCanvas(img, 512) : (() => {
      const tmp = document.createElement('canvas');
      tmp.width = 128;
      tmp.height = 128;
      const g = tmp.getContext('2d')!;
      g.fillStyle = fallbackHex;
      g.fillRect(0, 0, 128, 128);
      return tmp;
    })();
    return makeCanvasTexture(c, true, anisotropy);
  };

  const groundVillage = makeCanvasTexture(
    paintVillageGroundCanvas(rumputImg, tanahImg, jalanImg, sawahImg, batuImg),
    false,
    anisotropy,
  );

  const textures: LoadedGameTextures = {
    eyang: makeBundle(eyangCanvas, false, anisotropy),
    eyangBelakang: makeBundle(eyangBelakangCanvas, false, anisotropy),
    eyangLari: makeBundle(eyangLariCanvas, false, anisotropy),
    eyangTusuk: makeBundle(eyangTusukCanvas, false, anisotropy),
    badak: makeBundle(badakCanvas, false, anisotropy),
    badakSeruduk: makeBundle(badakSerudukCanvas, false, anisotropy),
    badakMurka: makeBundle(badakMurkaCanvas, false, anisotropy),
    badakPusing: makeBundle(badakPusingCanvas, false, anisotropy),
    ibu: makeBundle(ibuCanvas, false, anisotropy),
    ibuLari: makeBundle(ibuLariCanvas, false, anisotropy),
    bapak: makeBundle(bapakCanvas, false, anisotropy),
    bapakLari: makeBundle(bapakLariCanvas, false, anisotropy),
    anak: makeBundle(anakCanvas, false, anisotropy),
    anakLari: makeBundle(anakLariCanvas, false, anisotropy),
    balai: makeBundle(paintBalaiCanvas(ijukImg), false, anisotropy),
    rumahIntact: makeBundle(makeHouseVariantCanvas(rumahBaseCanvas, 0), false, anisotropy),
    rumahDamaged: makeBundle(makeHouseVariantCanvas(rumahBaseCanvas, 1), false, anisotropy),
    rumahRuined: makeBundle(makeHouseVariantCanvas(rumahBaseCanvas, 2), false, anisotropy),
    lumbungIntact: makeBundle(paintLumbungCanvas(0, ijukImg), false, anisotropy),
    lumbungDamaged: makeBundle(paintLumbungCanvas(1, ijukImg), false, anisotropy),
    lumbungRuined: makeBundle(paintLumbungCanvas(2, ijukImg), false, anisotropy),
    lamp: makeBundle(lampCanvas, false, anisotropy),
    fence: makeBundle(fenceCanvas, false, anisotropy),
    bambooClump: makeBundle(bambooClumpCanvas, false, anisotropy),
    reedClump: makeBundle(paintReedClumpCanvas(), false, anisotropy),
    bambooWeapon: makeBundle(bambooWeaponCanvas, false, anisotropy),
    trap: makeCanvasTexture(paintTrapCanvas(), false, anisotropy),
    groundVillage,
    groundSwampWater: repeatTex(airImg, '#173640'),
    groundRumput: repeatTex(rumputImg, '#1F3328'),
    groundLumpur: repeatTex(lumpurImg, '#4B3A2A'),
    groundJalan: repeatTex(jalanImg, '#5A432F'),
    groundSawah: repeatTex(sawahImg, '#253D4F'),
    groundBatu: repeatTex(batuImg, '#484D4A'),
    groundIjuk: repeatTex(ijukImg, '#3B2E24'),
    groundBump: makeCanvasTexture(paintGroundBumpCanvas(), true, anisotropy),
    langit: makeCanvasTexture(langitCanvas, false, anisotropy),
    parallaxHills: makeCanvasTexture(parallaxCanvas, false, anisotropy),
    shadow: makeCanvasTexture(paintRadialCanvas('rgba(4, 7, 12, 0.84)', 'rgba(4, 7, 12, 0)', 128)),
    glowAmber: makeCanvasTexture(
      paintRadialCanvas('rgba(255, 196, 64, 0.88)', 'rgba(255, 138, 32, 0)', 128),
    ),
    glowTeal: makeCanvasTexture(
      paintRadialCanvas('rgba(104, 218, 224, 0.72)', 'rgba(104, 218, 224, 0)', 128),
    ),
    particleSoft: makeCanvasTexture(
      paintRadialCanvas('rgba(255, 240, 200, 1)', 'rgba(255, 205, 120, 0)', 64),
    ),
    warningLane: makeCanvasTexture(paintWarningLaneCanvas(), false, anisotropy),
    eyangCutoutDataUrl: eyangCanvas.toDataURL('image/png'),
    eyangBelakangDataUrl: eyangBelakangCanvas.toDataURL('image/png'),
    eyangLariDataUrl: eyangLariCanvas.toDataURL('image/png'),
    badakSerudukDataUrl: badakSerudukCanvas.toDataURL('image/png'),
    bambooWeaponDataUrl: bambooImg ? bambooWeaponCanvas.toDataURL('image/png') : null,
    jalanTextureUrl: ASSET_PATHS.jalan,
  };

  onProgress?.(100);
  return textures;
}

export function disposeGameTextures(tex: LoadedGameTextures): void {
  const seen = new Set<THREE.Texture>();
  const disposeOne = (t: THREE.Texture) => {
    if (!seen.has(t)) {
      seen.add(t);
      t.dispose();
    }
  };
  Object.values(tex).forEach((val) => {
    if (val instanceof THREE.Texture) {
      disposeOne(val);
    } else if (val && typeof val === 'object' && 'tex' in val && val.tex instanceof THREE.Texture) {
      disposeOne(val.tex);
    }
  });
}
