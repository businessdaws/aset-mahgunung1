import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { LoadedGameTextures } from './assets';
import { BALAI_POS, SWAMP_EXIT_POS, type BuildingKind, type SwampState } from './types';

/**
 * Deteksi otomatis model karakter GLB di /public/assets/ tanpa memicu error 404.
 * Jika file belum tersedia, game otomatis tetap memakai sprite ilustrasi saat ini.
 */
const discoveredGlbs: Record<string, string> =
  typeof (import.meta as unknown as { glob?: unknown }).glob === 'function'
    ? (import.meta.glob('/public/assets/*.glb', { eager: true }) as Record<string, string>)
    : {};

export function findOptionalGlbPath(stem: string): string | null {
  const target = `/${stem.toLowerCase()}.glb`;
  const hit = Object.keys(discoveredGlbs).find((k) => k.toLowerCase().endsWith(target));
  return hit ? hit.replace(/^\/public/, '') : null;
}

export interface LoadedGlbActor {
  root: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  action: THREE.AnimationAction | null;
}

export async function loadOptionalGlbActor(
  stem: string,
  targetHeight: number,
): Promise<LoadedGlbActor | null> {
  const url = findOptionalGlbPath(stem);
  if (!url) return null;
  const loader = new GLTFLoader();
  try {
    const gltf = await loader.loadAsync(url);
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = targetHeight / Math.max(0.01, size.y);
    model.scale.setScalar(scale);

    // Center X/Z and place bottom flush at y = 0
    box.setFromObject(model);
    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.set(-center.x, -box.min.y, -center.z);

    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    const root = new THREE.Group();
    root.add(model);

    let mixer: THREE.AnimationMixer | null = null;
    let action: THREE.AnimationAction | null = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      action = mixer.clipAction(gltf.animations[0]);
      action.play();
    }
    return { root, mixer, action };
  } catch {
    return null;
  }
}

export interface PainterlyMaterials {
  woodDark: THREE.MeshStandardMaterial;
  woodMid: THREE.MeshStandardMaterial;
  bilikWall: THREE.MeshStandardMaterial;
  ijukRoof: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  windowGlow: THREE.MeshStandardMaterial;
  lanternGlow: THREE.MeshStandardMaterial;
  ironDark: THREE.MeshStandardMaterial;
  bambooRail: THREE.MeshStandardMaterial;
  soilSlope: THREE.MeshStandardMaterial;
  grassTop: THREE.MeshStandardMaterial;
  sawahWater: THREE.MeshStandardMaterial;
  swampWater: THREE.MeshStandardMaterial;
  mud: THREE.MeshStandardMaterial;
  rubble: THREE.MeshStandardMaterial;
  bambooFoliage: THREE.MeshStandardMaterial;
  reedFoliage: THREE.MeshStandardMaterial;
}

/** Tekstur bilik anyaman bambu dan papan kayu bergaya lukisan tangan */
function createBilikTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#7C5D3B';
  g.fillRect(0, 0, 256, 256);

  // Diagonal hand-painted woven bamboo strokes
  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const checker = ((x / step + y / step) | 0) % 2 === 0;
      const shade = ((x * 13 + y * 7) % 19) - 9;
      g.fillStyle = checker
        ? `rgb(${132 + shade}, ${98 + shade}, ${64 + shade})`
        : `rgb(${102 + shade}, ${76 + shade}, ${48 + shade})`;
      g.fillRect(x, y, step - 1, step - 1);
      g.fillStyle = 'rgba(40, 26, 14, 0.18)';
      g.fillRect(x, y + step - 2, step, 2);
    }
  }
  // Subtle wood vertical trim hints
  g.fillStyle = 'rgba(54, 36, 20, 0.25)';
  g.fillRect(0, 0, 10, 256);
  g.fillRect(124, 0, 8, 256);
  g.fillRect(246, 0, 10, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = anisotropy;
  return tex;
}

function createWoodPlankTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5B3F26';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i += 1) {
    const y = i * 32;
    const tone = (i % 3) * 8 - 8;
    g.fillStyle = `rgb(${96 + tone}, ${66 + tone}, ${42 + tone})`;
    g.fillRect(0, y, 256, 30);
    g.fillStyle = 'rgba(28, 18, 10, 0.45)';
    g.fillRect(0, y + 30, 256, 2);
    // Painted grain streaks
    g.fillStyle = 'rgba(155, 118, 78, 0.18)';
    g.fillRect((i * 47) % 180, y + 8, 64, 3);
    g.fillRect((i * 93) % 150, y + 19, 82, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

function cloneTex(base: THREE.Texture, rx: number, ry: number): THREE.Texture {
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function createPainterlyMaterials(
  textures: LoadedGameTextures,
  anisotropy: number,
): PainterlyMaterials {
  const bilikTex = createBilikTexture(anisotropy);
  const woodTex = createWoodPlankTexture(anisotropy);

  return {
    woodDark: new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0x8b6745,
      roughness: 0.86,
      metalness: 0.04,
    }),
    woodMid: new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0xc2986d,
      roughness: 0.78,
      metalness: 0.03,
    }),
    bilikWall: new THREE.MeshStandardMaterial({
      map: bilikTex,
      color: 0xddc9a8,
      roughness: 0.92,
      metalness: 0.02,
    }),
    ijukRoof: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundIjuk, 2.4, 2.4),
      color: 0x624f3f,
      roughness: 0.95,
      metalness: 0.02,
    }),
    stone: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundBatu, 1.5, 1.5),
      color: 0x9ca19b,
      roughness: 0.88,
      metalness: 0.05,
    }),
    windowGlow: new THREE.MeshStandardMaterial({
      color: 0xffc864,
      emissive: 0xe68a1e,
      emissiveIntensity: 1.05,
      roughness: 0.35,
      metalness: 0.0,
    }),
    lanternGlow: new THREE.MeshStandardMaterial({
      color: 0xffc400,
      emissive: 0xff9a3c,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.0,
    }),
    ironDark: new THREE.MeshStandardMaterial({
      color: 0x2b3036,
      roughness: 0.52,
      metalness: 0.58,
    }),
    bambooRail: new THREE.MeshStandardMaterial({
      color: 0xb79458,
      roughness: 0.68,
      metalness: 0.04,
    }),
    soilSlope: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundJalan, 4, 1),
      color: 0x8b6c4e,
      roughness: 0.95,
      metalness: 0.0,
    }),
    grassTop: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundRumput, 4, 4),
      color: 0x8fb08e,
      roughness: 0.92,
      metalness: 0.0,
    }),
    sawahWater: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundSawah, 1, 1),
      color: 0x7ca2ad,
      roughness: 0.14,
      metalness: 0.22,
      envMapIntensity: 1.35,
    }),
    swampWater: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundSwampWater, 8, 8),
      color: 0x7ea7b0,
      roughness: 0.12,
      metalness: 0.24,
      envMapIntensity: 1.4,
    }),
    mud: new THREE.MeshStandardMaterial({
      map: cloneTex(textures.groundLumpur, 2, 2),
      color: 0x99806a,
      roughness: 0.58,
      metalness: 0.08,
    }),
    rubble: new THREE.MeshStandardMaterial({
      map: woodTex,
      color: 0x5c4734,
      roughness: 0.94,
      metalness: 0.02,
    }),
    bambooFoliage: new THREE.MeshStandardMaterial({
      map: textures.bambooClump.tex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.0,
    }),
    reedFoliage: new THREE.MeshStandardMaterial({
      map: textures.reedClump.tex,
      transparent: true,
      alphaTest: 0.12,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.0,
    }),
  };
}

/** Atap pelana ijuk miring dengan ujung bubungan silang khas Sunda */
function createGableRoof(
  w: number,
  d: number,
  ridgeH: number,
  mat: THREE.Material,
  woodMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(0, ridgeH);
  shape.lineTo(w * 0.5, 0);
  shape.closePath();

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  extrude.translate(0, 0, -d * 0.5);
  const roofMesh = new THREE.Mesh(extrude, mat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Suhunan (wooden ridge beam)
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, d + 0.55), woodMat);
  ridge.position.y = ridgeH + 0.06;
  ridge.castShadow = true;
  g.add(ridge);

  // Capit gunting (iconic Sundanese crossed roof finials)
  const finialGeo = new THREE.BoxGeometry(0.14, 1.05, 0.14);
  for (const zSign of [-1, 1]) {
    for (const rSign of [-1, 1]) {
      const f = new THREE.Mesh(finialGeo, woodMat);
      f.position.set(rSign * 0.12, ridgeH + 0.28, zSign * (d * 0.5 + 0.18));
      f.rotation.z = rSign * 0.48;
      f.castShadow = true;
      g.add(f);
    }
  }
  return g;
}

export interface BuildingRig3D {
  group: THREE.Group;
  kind: BuildingKind;
  intactGroup: THREE.Group;
  damagedGroup: THREE.Group;
  ruinedGroup: THREE.Group;
  lanternMat?: THREE.MeshStandardMaterial;
}

/** Rumah Panggung 3D khas Cimari lengkap dengan umpak, tiang, dinding bilik, tangga, serambi & atap ijuk */
export function buildRumah3D(mats: PainterlyMaterials, rotY: number): BuildingRig3D {
  const root = new THREE.Group();
  root.rotation.y = rotY;

  const makeStructure = (damaged: boolean) => {
    const grp = new THREE.Group();
    if (damaged) {
      grp.rotation.z = 0.055;
      grp.rotation.x = 0.025;
    }

    // Umpak batu & tiang panggung
    const stiltH = 0.85;
    const xPos = [-1.55, 1.55];
    const zPos = [-1.3, 1.3, 2.05];
    for (const sx of xPos) {
      for (const sz of zPos) {
        const isPorch = sz > 1.8;
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.24, 0.22, 6),
          mats.stone,
        );
        plinth.position.set(sx, 0.11, sz);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        grp.add(plinth);

        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.19, isPorch ? stiltH + 1.55 : stiltH, 0.19),
          mats.woodDark,
        );
        col.position.set(sx, isPorch ? (stiltH + 1.55) * 0.5 + 0.16 : stiltH * 0.5 + 0.16, sz);
        col.castShadow = true;
        col.receiveShadow = true;
        grp.add(col);
      }
    }

    // Lantai panggung + serambi depan
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.18, 4.15), mats.woodMid);
    deck.position.set(0, stiltH + 0.12, 0.35);
    deck.castShadow = true;
    deck.receiveShadow = true;
    grp.add(deck);

    // Dinding bilik
    const wallH = 1.95;
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.45, wallH, 2.95), mats.bilikWall);
    body.position.set(0, stiltH + 0.21 + wallH * 0.5, -0.15);
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Pintu kayu depan
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.38, 0.12), mats.woodDark);
    door.position.set(0, stiltH + 0.9, 1.35);
    grp.add(door);

    // Jendela bercahaya hangat (redup jika rusak)
    const winMat = damaged ? mats.woodDark : mats.windowGlow;
    for (const wx of [-1.05, 1.05]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.1), winMat);
      win.position.set(wx, stiltH + 1.28, 1.35);
      grp.add(win);
    }
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.62), winMat);
    sideWin.position.set(1.74, stiltH + 1.25, -0.15);
    grp.add(sideWin);

    // Cross-braces under stilts for authentic Sundanese rumah panggung carpentry
    for (const sx of xPos) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.75), mats.woodDark);
      brace.position.set(sx, 0.42, 0.0);
      grp.add(brace);
    }
    const frontBeam = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.11, 0.11), mats.woodDark);
    frontBeam.position.set(0, 0.42, 1.3);
    grp.add(frontBeam);

    // Pagar serambi depan dengan tiang baluster kecil
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.1), mats.bambooRail);
    rail.position.set(-1.05, stiltH + 0.85, 2.05);
    grp.add(rail);
    const railR = rail.clone();
    railR.position.x = 1.05;
    grp.add(railR);
    for (const side of [-1, 1]) {
      for (let b = 0; b < 3; b += 1) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 5), mats.bambooRail);
        bal.position.set(side * (0.68 + b * 0.34), stiltH + 0.52, 2.05);
        grp.add(bal);
      }
    }

    // Tangga kayu depan lengkap dengan papan samping (stringers)
    for (const sx of [-0.5, 0.5]) {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.12), mats.woodDark);
      stringer.position.set(sx, 0.52, 2.58);
      stringer.rotation.x = 0.72;
      stringer.castShadow = true;
      grp.add(stringer);
    }
    for (let i = 0; i < 4; i += 1) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.28), mats.woodMid);
      step.position.set(0, 0.22 + i * 0.22, 2.95 - i * 0.26);
      step.castShadow = true;
      step.receiveShadow = true;
      grp.add(step);
    }

    // Atap ijuk pelana
    const roof = createGableRoof(4.9, 5.1, 2.05, mats.ijukRoof, mats.woodDark);
    roof.position.set(0, stiltH + 0.12 + wallH, 0.25);
    if (damaged) {
      roof.rotation.z = -0.09;
      // Debris plank beside house
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.35), mats.rubble);
      plank.position.set(2.1, 0.08, 1.6);
      plank.rotation.y = 0.45;
      grp.add(plank);
    }
    grp.add(roof);
    return grp;
  };

  const makeRuined = () => {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 3.3), mats.rubble);
    base.position.y = 0.14;
    base.receiveShadow = true;
    grp.add(base);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.34), i % 2 ? mats.ijukRoof : mats.woodDark);
      beam.position.set(Math.cos(a) * 0.85, 0.3 + (i % 2) * 0.22, Math.sin(a) * 0.85);
      beam.rotation.set(0.18 * (i % 2 ? 1 : -1), a * 0.7, 0.26);
      beam.castShadow = true;
      beam.receiveShadow = true;
      grp.add(beam);
    }
    return grp;
  };

  const intactGroup = makeStructure(false);
  const damagedGroup = makeStructure(true);
  const ruinedGroup = makeRuined();
  damagedGroup.visible = false;
  ruinedGroup.visible = false;

  root.add(intactGroup, damagedGroup, ruinedGroup);
  return { group: root, kind: 'rumah', intactGroup, damagedGroup, ruinedGroup };
}

/** Balai Kampung 3D (Pendopo panggung terbuka beratap limasan ijuk & dua lentera hangat) */
export function buildBalai3D(mats: PainterlyMaterials): BuildingRig3D {
  const root = new THREE.Group();
  const intactGroup = new THREE.Group();

  // Pondasi batu berundak
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 5.4), mats.stone);
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  intactGroup.add(plinth);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.22, 4.9), mats.woodMid);
  deck.position.y = 0.66;
  deck.castShadow = true;
  deck.receiveShadow = true;
  intactGroup.add(deck);

  // Tangga depan lebar
  for (let i = 0; i < 3; i += 1) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.36), mats.stone);
    st.position.set(0, 0.16 + i * 0.18, 3.05 - i * 0.28);
    st.receiveShadow = true;
    intactGroup.add(st);
  }

  // 6 tiang kayu utama
  for (const px of [-2.45, 0, 2.45]) {
    for (const pz of [-1.85, 1.85]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.65, 8), mats.woodDark);
      pillar.position.set(px, 0.77 + 1.325, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      intactGroup.add(pillar);
    }
  }

  // Balok keliling & pagar belakang rendah
  const ringBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.26, 4.3), mats.woodDark);
  ringBeam.position.y = 3.45;
  ringBeam.castShadow = true;
  intactGroup.add(ringBeam);

  const backRail = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.52, 0.18), mats.bilikWall);
  backRail.position.set(0, 1.03, -1.85);
  intactGroup.add(backRail);

  // Atap limasan ijuk bertingkat
  const roofLow = new THREE.Mesh(new THREE.ConeGeometry(5.25, 2.1, 4), mats.ijukRoof);
  roofLow.rotation.y = Math.PI / 4;
  roofLow.scale.set(1.08, 1, 0.88);
  roofLow.position.y = 4.45;
  roofLow.castShadow = true;
  roofLow.receiveShadow = true;
  intactGroup.add(roofLow);

  const roofTop = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 4), mats.ijukRoof);
  roofTop.rotation.y = Math.PI / 4;
  roofTop.scale.set(1.05, 1, 0.88);
  roofTop.position.y = 5.45;
  roofTop.castShadow = true;
  intactGroup.add(roofTop);

  // Dua lentera gantung amber
  const lanternMat = mats.lanternGlow.clone();
  for (const lx of [-1.85, 1.85]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), mats.ironDark);
    cord.position.set(lx, 3.15, 1.95);
    intactGroup.add(cord);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.32), lanternMat);
    bulb.position.set(lx, 2.75, 1.95);
    intactGroup.add(bulb);
  }

  root.add(intactGroup);
  return {
    group: root,
    kind: 'balai',
    intactGroup,
    damagedGroup: new THREE.Group(),
    ruinedGroup: new THREE.Group(),
    lanternMat,
  };
}

/** Lumbung Padi / Leuit Sunda 3D */
export function buildLumbung3D(mats: PainterlyMaterials, rotY: number): BuildingRig3D {
  const root = new THREE.Group();
  root.rotation.y = rotY;

  const makeLeuit = (damaged: boolean) => {
    const grp = new THREE.Group();
    if (damaged) grp.rotation.z = -0.07;
    // 4 tiang & umpak
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.95, 0.95]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 0.18), mats.woodDark);
        col.position.set(sx, 0.675, sz);
        col.castShadow = true;
        col.receiveShadow = true;
        grp.add(col);
      }
    }
    // Badan trapesium leuit
    const bodyGeo = new THREE.CylinderGeometry(1.15, 1.48, 1.85, 4);
    bodyGeo.rotateY(Math.PI / 4);
    const body = new THREE.Mesh(bodyGeo, mats.bilikWall);
    body.position.y = 2.22;
    body.castShadow = true;
    body.receiveShadow = true;
    grp.add(body);

    // Pintu kecil lumbung
    const hatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.68, 0.12),
      damaged ? mats.woodDark : mats.windowGlow,
    );
    hatch.position.set(0, 2.25, 1.02);
    grp.add(hatch);

    // Atap ijuk tinggi melengkung
    const roof = createGableRoof(3.15, 3.25, 2.15, mats.ijukRoof, mats.woodDark);
    roof.position.y = 3.05;
    if (damaged) roof.rotation.z = 0.08;
    grp.add(roof);

    return grp;
  };

  const makeRuined = () => {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 2.4), mats.rubble);
    base.position.y = 0.12;
    grp.add(base);
    for (let i = 0; i < 4; i += 1) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.35), mats.ijukRoof);
      p.position.set((i - 1.5) * 0.45, 0.32, (i % 2 ? 1 : -1) * 0.4);
      p.rotation.set(0.2, i * 0.8, 0.3);
      p.castShadow = true;
      grp.add(p);
    }
    return grp;
  };

  const intactGroup = makeLeuit(false);
  const damagedGroup = makeLeuit(true);
  const ruinedGroup = makeRuined();
  damagedGroup.visible = false;
  ruinedGroup.visible = false;

  root.add(intactGroup, damagedGroup, ruinedGroup);
  return { group: root, kind: 'lumbung', intactGroup, damagedGroup, ruinedGroup };
}

/** Pagar bambu 3D */
export function buildFence3D(mats: PainterlyMaterials, scale = 1, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const postGeo = new THREE.CylinderGeometry(0.085, 0.095, 1.35, 6);
  for (const px of [-1.4, 0, 1.4]) {
    const post = new THREE.Mesh(postGeo, mats.woodDark);
    post.position.set(px, 0.675, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);
  }
  const railGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.15, 6);
  railGeo.rotateZ(Math.PI / 2);
  for (const ry of [0.45, 0.98]) {
    const rail = new THREE.Mesh(railGeo, mats.bambooRail);
    rail.position.y = ry;
    rail.castShadow = true;
    g.add(rail);
  }
  return g;
}

/** Tiang lampu minyak kayu 3D halus di tepi jalan dengan kaca bercahaya #FF9A3C/#FFC400 & halo lembut */
export function buildLamp3D(
  mats: PainterlyMaterials,
  withPointLight: boolean,
  scale = 1,
  glowTex?: THREE.Texture,
): { group: THREE.Group; bulbMat: THREE.MeshStandardMaterial; light: THREE.PointLight | null } {
  const g = new THREE.Group();
  g.scale.setScalar(scale);

  // Carved stone plinth base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.29, 0.26, 8), mats.stone);
  base.position.y = 0.13;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Tapered turned wooden post with decorative collar ring
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.082, 2.72, 8), mats.woodDark);
  post.position.y = 1.5;
  post.castShadow = true;
  g.add(post);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 8), mats.ironDark);
  collar.position.y = 2.66;
  g.add(collar);

  // Slender curved arm + diagonal iron brace strut
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.085, 0.085), mats.woodDark);
  arm.position.set(0.32, 2.74, 0);
  arm.castShadow = true;
  g.add(arm);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.055, 0.055), mats.ironDark);
  brace.position.set(0.22, 2.52, 0);
  brace.rotation.z = 0.72;
  g.add(brace);

  // Hanging wire hook + hexagonal iron cap
  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), mats.ironDark);
  hook.position.set(0.6, 2.62, 0);
  g.add(hook);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 6), mats.ironDark);
  cap.position.set(0.6, 2.49, 0);
  g.add(cap);

  // Glowing hexagonal glass lantern core (#FFC400 / #FF9A3C)
  const bulbMat = mats.lanternGlow.clone();
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.3, 6), bulbMat);
  bulb.position.set(0.6, 2.26, 0);
  g.add(bulb);

  // Delicate outer iron bars
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.32, 5), mats.ironDark);
    bar.position.set(0.6 + Math.cos(a) * 0.14, 2.26, Math.sin(a) * 0.14);
    g.add(bar);
  }

  const bottomPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.09, 6), mats.ironDark);
  bottomPlate.position.set(0.6, 2.08, 0);
  g.add(bottomPlate);

  // Soft additive warm halo sprite around the lantern glass bulb!
  if (glowTex) {
    const haloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0.6, 2.26, 0);
    halo.scale.set(2.35, 2.35, 1);
    g.add(halo);
  }

  let light: THREE.PointLight | null = null;
  if (withPointLight) {
    light = new THREE.PointLight(0xff9a3c, 10.5, 15, 1.55);
    light.position.set(0.6, 2.26, 0);
    light.castShadow = false;
    g.add(light);
  }

  return { group: g, bulbMat, light };
}

/** Batu alam 3D bertekstur lukisan dengan sedikit variasi bentuk */
export function buildRock3D(mats: PainterlyMaterials, scale = 1, seed = 1): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.65 * scale, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = 0.85 + 0.22 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 - seed);
    pos.setXYZ(i, x * n, Math.max(-0.2 * scale, y * n * 0.72), z * n);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.stone);
  mesh.position.y = 0.22 * scale;
  mesh.rotation.y = seed * 1.4;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Bidang silang (crossed planes) 3D untuk rumpun bambu & ilalang yang bergoyang */
export function buildCrossedFoliage3D(
  mat: THREE.MeshStandardMaterial,
  width: number,
  height: number,
  planes = 2,
): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height * 0.5, 0);
  for (let i = 0; i < planes; i += 1) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.y = (i / planes) * Math.PI;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

/**
 * Tanah bertingkat 3D Kampung Cimari:
 * - Jalan/halaman utama di y = 0
 * - Pematang sawah & bahu rumput sedikit lebih tinggi (y = 0.24)
 * - Petak sawah berair memantulkan cahaya bulan & lentera (y = 0.08)
 */
export function buildVillageTerrain3D(
  worldGroup: THREE.Group,
  textures: LoadedGameTextures,
  mats: PainterlyMaterials,
): THREE.Mesh {
  const bumpTex = cloneTex(textures.groundBump, 10, 10);
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.groundVillage,
    bumpMap: bumpTex,
    bumpScale: 0.14,
    color: 0x7e756c,
    roughness: 0.96,
    metalness: 0.01,
    envMapIntensity: 0.22,
  });
  const baseGeo = new THREE.PlaneGeometry(54, 58);
  baseGeo.rotateX(-Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, roadMat);
  baseMesh.receiveShadow = true;
  worldGroup.add(baseMesh);

  // Sloped layered grass embankments & multi-tier pematang framing both flanks
  const addTerrace = (x: number, z: number, w: number, d: number, h: number) => {
    // Lower tapered skirt softens the hard step into the road/yard
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.75, h * 0.52, d + 0.75),
      mats.soilSlope,
    );
    skirt.position.set(x, h * 0.26, z);
    skirt.receiveShadow = true;
    worldGroup.add(skirt);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.56, d), [
      mats.soilSlope,
      mats.soilSlope,
      mats.grassTop,
      mats.soilSlope,
      mats.soilSlope,
      mats.soilSlope,
    ]);
    upper.position.set(x, h * 0.72, z);
    upper.receiveShadow = true;
    upper.castShadow = true;
    worldGroup.add(upper);
  };

  // Left & right raised pematang sawah berundak
  addTerrace(-18.2, -5.0, 9.0, 16.0, 0.30);
  addTerrace(18.2, -4.5, 9.0, 16.0, 0.30);
  addTerrace(-17.8, 13.5, 8.6, 12.0, 0.26);
  addTerrace(17.9, 14.0, 8.6, 12.0, 0.26);
  addTerrace(0, -21.8, 36, 6.2, 0.50); // raised northern hillside behind Balai

  // Reflective sawah water pools nestled between the sloped pematang
  const addSawahPool = (x: number, z: number, w: number, d: number) => {
    const outerBund = new THREE.Mesh(new THREE.BoxGeometry(w + 1.35, 0.12, d + 1.35), mats.grassTop);
    outerBund.position.set(x, 0.06, z);
    outerBund.receiveShadow = true;
    worldGroup.add(outerBund);

    const bund = new THREE.Mesh(new THREE.BoxGeometry(w + 0.65, 0.18, d + 0.65), mats.soilSlope);
    bund.position.set(x, 0.09, z);
    bund.receiveShadow = true;
    worldGroup.add(bund);

    const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mats.sawahWater);
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, 0.19, z);
    water.receiveShadow = true;
    worldGroup.add(water);
  };

  addSawahPool(-15.5, -13.2, 5.2, 4.4);
  addSawahPool(15.5, -13.0, 5.2, 4.4);
  addSawahPool(-15.2, 4.6, 4.6, 3.8);
  addSawahPool(15.2, 4.8, 4.6, 3.8);

  // Small 3D pebbles (batu kecil) & low edge grass tufts (rumput tepi) softening road borders
  const pebbleGeo = new THREE.DodecahedronGeometry(0.16, 0);
  const edgeGrassSpots: Array<[number, number, number]> = [
    [-3.7, -11.5, 0.9], [3.8, -10.8, 0.85], [-4.2, -5.2, 1.0], [4.1, -3.6, 0.9],
    [-4.0, 1.4, 0.95], [4.2, 3.8, 0.85], [-3.8, 8.2, 0.9], [3.9, 9.6, 0.9],
    [-12.2, -10.4, 1.1], [12.0, -10.2, 1.1], [-12.0, 6.2, 1.05], [12.2, 6.6, 1.05],
    [-8.6, -13.2, 0.95], [8.8, -13.4, 0.95],
  ];
  edgeGrassSpots.forEach(([gx, gz, gs], idx) => {
    const tuft = buildCrossedFoliage3D(mats.reedFoliage, 1.25 * gs, 0.65 * gs, 2);
    tuft.position.set(gx, 0.0, gz);
    tuft.rotation.y = idx * 0.9;
    worldGroup.add(tuft);
    const peb = new THREE.Mesh(pebbleGeo, mats.stone);
    peb.scale.set(1.2 + (idx % 3) * 0.3, 0.55, 1.0 + ((idx + 1) % 2) * 0.35);
    peb.position.set(gx + (idx % 2 === 0 ? 0.55 : -0.55), 0.06, gz + 0.35);
    peb.receiveShadow = true;
    worldGroup.add(peb);
  });

  // Raised stone court slab subtly grounding Balai Kampung
  const court = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.45, 0.08, 24), mats.stone);
  court.position.set(BALAI_POS.x, 0.04, BALAI_POS.z);
  court.receiveShadow = true;
  worldGroup.add(court);

  return baseMesh;
}

/** Tanah & air reflektif bertingkat 3D untuk Rawa Rancabala */
export function buildSwampTerrain3D(
  worldGroup: THREE.Group,
  swamp: SwampState,
  mats: PainterlyMaterials,
): THREE.Mesh {
  const waterGeo = new THREE.PlaneGeometry(54, 58);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, mats.swampWater);
  waterMesh.position.y = -0.04;
  waterMesh.receiveShadow = true;
  worldGroup.add(waterMesh);

  // Raised muddy shoals
  for (const m of swamp.mudPatches) {
    const geo = new THREE.CylinderGeometry(1, 1.12, 0.16, 20);
    const mesh = new THREE.Mesh(geo, mats.mud);
    mesh.scale.set(m.rx, 1, m.rz);
    mesh.position.set(m.x, 0.0, m.z);
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  }

  // Raised grassy islands at north dock & springs
  const addIsland = (x: number, z: number, rx: number, rz: number) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.14, 0.34, 22), mats.soilSlope);
    base.scale.set(rx, 1, rz);
    base.position.set(x, 0.07, z);
    base.receiveShadow = true;
    worldGroup.add(base);

    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.0, 0.08, 22), mats.grassTop);
    top.scale.set(rx, 1, rz);
    top.position.set(x, 0.24, z);
    top.receiveShadow = true;
    worldGroup.add(top);
  };

  addIsland(SWAMP_EXIT_POS.x, SWAMP_EXIT_POS.z, 4.4, 3.2);
  for (const sp of swamp.springs) {
    addIsland(sp.x, sp.z, 3.1, 2.5);
  }

  return waterMesh;
}
