import * as THREE from 'three';

function makeCanvasTex(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  w = 256,
  h = 256,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/** Motif batik geometris Sunda gelap untuk iket kepala & ikat pinggang Eyang */
function createBatikTexture(): THREE.CanvasTexture {
  return makeCanvasTex((g, w, h) => {
    g.fillStyle = '#1E2024';
    g.fillRect(0, 0, w, h);
    const step = 32;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const cx = x + step * 0.5;
        const cy = y + step * 0.5;
        g.strokeStyle = '#7E8084';
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(cx, y + 3);
        g.lineTo(x + step - 3, cy);
        g.lineTo(cx, y + step - 3);
        g.lineTo(x + 3, cy);
        g.closePath();
        g.stroke();

        g.strokeStyle = '#56595E';
        g.lineWidth = 1.8;
        g.beginPath();
        g.moveTo(cx, y + 9);
        g.lineTo(x + step - 9, cy);
        g.lineTo(cx, y + step - 9);
        g.lineTo(x + 9, cy);
        g.closePath();
        g.stroke();

        g.fillStyle = '#9A9B9E';
        g.fillRect(cx - 2, cy - 2, 4, 4);
      }
    }
    // Subtle dark weave linework
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);
  }, 128, 128, 2, 1);
}

/** Tekstur anyaman bambu sandal Eyang */
function createWovenSandalTexture(): THREE.CanvasTexture {
  return makeCanvasTex((g, w, h) => {
    g.fillStyle = '#B59467';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7E613B';
    g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 14) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(i + h, 0);
      g.lineTo(i, h);
      g.stroke();
    }
    g.fillStyle = 'rgba(255,235,190,0.16)';
    for (let y = 0; y < h; y += 28) g.fillRect(0, y, w, 6);
  }, 128, 128, 1, 1);
}

/** Tekstur kulit badak low-poly dengan variasi abu-hangat, lipatan & corak halus */
function createRhinoHideTexture(): THREE.CanvasTexture {
  return makeCanvasTex((g, w, h) => {
    g.fillStyle = '#8F877B';
    g.fillRect(0, 0, w, h);
    // Faceted tonal patches
    const tones = ['#A7A196', '#978F82', '#7C7367', '#6C6459', '#9E9588'];
    let seed = 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 90; i += 1) {
      const cx = rand() * w;
      const cy = rand() * h;
      const r = 18 + rand() * 34;
      g.fillStyle = tones[i % tones.length];
      g.globalAlpha = 0.34;
      g.beginPath();
      g.moveTo(cx - r, cy + (rand() - 0.5) * r);
      g.lineTo(cx + (rand() - 0.5) * r, cy - r * 0.8);
      g.lineTo(cx + r, cy + (rand() - 0.5) * r);
      g.closePath();
      g.fill();
    }
    // Subtle rib striations & crease lines
    g.globalAlpha = 0.22;
    g.strokeStyle = '#4A433B';
    g.lineWidth = 4;
    for (let x = 40; x < w; x += 38) {
      g.beginPath();
      g.moveTo(x, 30);
      g.quadraticCurveTo(x - 10, h * 0.5, x + 6, h - 30);
      g.stroke();
    }
    g.globalAlpha = 1;
  }, 256, 256, 1, 1);
}

/** Slight deterministic vertex jitter for crisp faceted low-poly silhouettes */
function facetGeo(geo: THREE.BufferGeometry, jitter = 0.015, seed = 1): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const pos = g.attributes.position as THREE.BufferAttribute;
  // Quantize vertex key so shared corners stay watertight
  const cache = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;
    let offset = cache.get(key);
    if (!offset) {
      const s = Math.sin(x * 19.3 + y * 31.7 + z * 13.1 + seed * 7.3);
      const s2 = Math.cos(x * 11.7 + z * 27.9 + seed * 3.9);
      const s3 = Math.sin(y * 23.5 + z * 17.3 + seed * 5.1);
      offset = [s * jitter, s2 * jitter * 0.7, s3 * jitter];
      cache.set(key, offset);
    }
    pos.setXYZ(i, x + offset[0], y + offset[1], z + offset[2]);
  }
  g.computeVertexNormals();
  return g;
}

// =========================================================================
//  EYANG SETIA — Composite Faceted Low-Poly 3D Rig (+ Bambu Kuning Staff!)
// =========================================================================

export interface EyangRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  staffGroup: THREE.Group;
  staffGlowMat: THREE.MeshStandardMaterial;
  allMats: THREE.MeshStandardMaterial[];
  baseEmissiveHex: number[];
}

export function buildEyang3D(): EyangRig3D {
  const batikTex = createBatikTexture();
  const sandalTex = createWovenSandalTexture();

  const matPangsi = new THREE.MeshStandardMaterial({
    color: 0x26292d,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.35,
    flatShading: true,
  });
  const matPangsiDark = new THREE.MeshStandardMaterial({
    color: 0x181a1d,
    roughness: 0.94,
    metalness: 0.05,
    envMapIntensity: 0.3,
    flatShading: true,
  });
  const matBatik = new THREE.MeshStandardMaterial({
    map: batikTex,
    color: 0xd8dadf,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.38,
    flatShading: true,
  });
  const matSkin = new THREE.MeshStandardMaterial({
    color: 0xd59f7e,
    roughness: 0.72,
    metalness: 0.02,
    flatShading: true,
  });
  const matHair = new THREE.MeshStandardMaterial({
    color: 0xd4d6da,
    roughness: 0.84,
    metalness: 0.02,
    flatShading: true,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x1d1612,
    roughness: 0.35,
    flatShading: true,
  });
  const matSandal = new THREE.MeshStandardMaterial({
    map: sandalTex,
    color: 0xd6b888,
    roughness: 0.86,
    flatShading: true,
  });
  const matBambooGold = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    emissive: 0xc97d18,
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.14,
    flatShading: true,
  });
  const matBambooNode = new THREE.MeshStandardMaterial({
    color: 0xc98824,
    emissive: 0x8a520b,
    emissiveIntensity: 0.25,
    roughness: 0.52,
    flatShading: true,
  });
  const matGripLeather = new THREE.MeshStandardMaterial({
    color: 0x72431d,
    roughness: 0.78,
    flatShading: true,
  });
  const matTassel = new THREE.MeshStandardMaterial({
    color: 0xe8b24c,
    emissive: 0xb87014,
    emissiveIntensity: 0.22,
    roughness: 0.65,
    flatShading: true,
  });

  const allMats = [
    matPangsi,
    matPangsiDark,
    matBatik,
    matSkin,
    matHair,
    matSandal,
    matBambooGold,
    matBambooNode,
    matGripLeather,
    matTassel,
  ];
  const baseEmissiveHex = allMats.map((m) => m.emissive.getHex());

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const castShadowMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // --- LEGS + SANDALS (origin at ground y=0, total height ~3.05m) ---
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 1.18, 0);

    // Loose faceted pangsi trousers (upper + lower cuff)
    const upper = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.21, 0.19, 0.58, 7), 0.012, side), matPangsi);
    upper.position.set(0, -0.26, 0);
    pivot.add(upper);

    const lower = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.185, 0.165, 0.46, 7), 0.01, side + 3), matPangsi);
    lower.position.set(0, -0.72, 0.01);
    pivot.add(lower);

    // Cuff hem rim
    const cuff = castShadowMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 7), matPangsiDark);
    cuff.position.set(0, -0.95, 0.01);
    pivot.add(cuff);

    // Ankle & foot
    const ankle = castShadowMesh(new THREE.CylinderGeometry(0.095, 0.105, 0.18, 6), matSkin);
    ankle.position.set(0, -1.03, 0.01);
    pivot.add(ankle);

    const foot = castShadowMesh(new THREE.BoxGeometry(0.21, 0.09, 0.36), matSkin);
    foot.position.set(0, -1.11, 0.09);
    pivot.add(foot);

    // Woven tan bamboo sandal sole + crisscross strap
    const sole = castShadowMesh(new THREE.BoxGeometry(0.25, 0.055, 0.44), matSandal);
    sole.position.set(0, -1.155, 0.095);
    pivot.add(sole);

    const strap = castShadowMesh(new THREE.BoxGeometry(0.26, 0.06, 0.16), matSandal);
    strap.position.set(0, -1.08, 0.09);
    pivot.add(strap);

    return pivot;
  };
  const leftLegPivot = makeLeg(-1);
  const rightLegPivot = makeLeg(1);
  bodyPivot.add(leftLegPivot, rightLegPivot);

  // --- TORSO (Pangsi jacket, Mandarin collar, frog buttons, Batik sash!) ---
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.24, 0);
  bodyPivot.add(torsoGroup);

  // Flared lower jacket skirt over hips
  const skirt = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.42, 0.50, 0.46, 8), 0.016, 4), matPangsi);
  skirt.scale.set(1.06, 1, 0.68);
  skirt.position.set(0, 0.08, 0);
  torsoGroup.add(skirt);

  // Front split dark seam on skirt
  const slit = castShadowMesh(new THREE.BoxGeometry(0.04, 0.32, 0.08), matPangsiDark);
  slit.position.set(0, -0.02, 0.3);
  torsoGroup.add(slit);

  // Main faceted chest/torso
  const chest = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.48, 0.39, 0.92, 8), 0.018, 7), matPangsi);
  chest.scale.set(1.08, 1, 0.66);
  chest.position.set(0, 0.72, 0);
  torsoGroup.add(chest);

  // Center placket + 5 Sundanese frog buttons
  const placket = castShadowMesh(new THREE.BoxGeometry(0.045, 0.98, 0.05), matPangsiDark);
  placket.position.set(0, 0.68, 0.31);
  torsoGroup.add(placket);
  for (let i = 0; i < 5; i += 1) {
    const by = 1.05 - i * 0.21;
    const bz = i === 4 ? 0.305 : 0.325 - i * 0.005;
    const bar = castShadowMesh(new THREE.BoxGeometry(0.24, 0.028, 0.03), matPangsiDark);
    bar.position.set(0, by, bz);
    torsoGroup.add(bar);
    const knot = castShadowMesh(new THREE.OctahedronGeometry(0.032, 0), matPangsiDark);
    knot.position.set(0, by, bz + 0.015);
    torsoGroup.add(knot);
  }

  // Mandarin collar
  const collar = castShadowMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.13, 8), matPangsiDark);
  collar.position.set(0, 1.21, 0.01);
  torsoGroup.add(collar);

  // Patterned Batik waist sash + knot + hanging ribbons (front-left hip matching ref)
  const sash = castShadowMesh(new THREE.CylinderGeometry(0.435, 0.445, 0.19, 10), matBatik);
  sash.scale.set(1.08, 1, 0.71);
  sash.position.set(0, 0.31, 0);
  torsoGroup.add(sash);

  const sashKnot = castShadowMesh(facetGeo(new THREE.DodecahedronGeometry(0.095, 0), 0.01, 2), matBatik);
  sashKnot.position.set(-0.24, 0.29, 0.29);
  torsoGroup.add(sashKnot);

  const sashTailA = castShadowMesh(new THREE.BoxGeometry(0.11, 0.42, 0.045), matBatik);
  sashTailA.position.set(-0.25, 0.06, 0.32);
  sashTailA.rotation.z = 0.08;
  torsoGroup.add(sashTailA);

  const sashTailB = castShadowMesh(new THREE.BoxGeometry(0.095, 0.34, 0.04), matBatik);
  sashTailB.position.set(-0.18, 0.08, 0.335);
  sashTailB.rotation.z = -0.14;
  torsoGroup.add(sashTailB);

  // --- HEAD (Warm tanned skin, white hair, mustache, peaked batik iket + back knot!) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.28, 0.01);
  torsoGroup.add(headPivot);

  const neck = castShadowMesh(new THREE.CylinderGeometry(0.135, 0.155, 0.16, 7), matSkin);
  neck.position.set(0, 0.05, 0);
  headPivot.add(neck);

  // Faceted head cranium + jaw
  const head = castShadowMesh(facetGeo(new THREE.IcosahedronGeometry(0.28, 1), 0.012, 11), matSkin);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.set(0, 0.33, 0.02);
  headPivot.add(head);

  const chin = castShadowMesh(new THREE.BoxGeometry(0.24, 0.16, 0.22), matSkin);
  chin.position.set(0, 0.16, 0.08);
  headPivot.add(chin);

  // Nose bridge
  const nose = castShadowMesh(new THREE.ConeGeometry(0.045, 0.11, 4), matSkin);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.30, 0.295);
  headPivot.add(nose);

  // Ears
  for (const s of [-1, 1]) {
    const ear = castShadowMesh(new THREE.BoxGeometry(0.06, 0.13, 0.09), matSkin);
    ear.position.set(s * 0.26, 0.32, -0.01);
    headPivot.add(ear);
  }

  // Silver brows + dark calm eyes + iconic white Sundanese mustache
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.032, 0.03), matEye);
    eye.position.set(s * 0.095, 0.355, 0.262);
    headPivot.add(eye);

    const brow = castShadowMesh(new THREE.BoxGeometry(0.105, 0.032, 0.04), matHair);
    brow.position.set(s * 0.095, 0.405, 0.262);
    brow.rotation.z = s * -0.1;
    headPivot.add(brow);

    const moust = castShadowMesh(new THREE.BoxGeometry(0.11, 0.048, 0.045), matHair);
    moust.position.set(s * 0.055, 0.225, 0.265);
    moust.rotation.z = s * -0.18;
    headPivot.add(moust);
  }

  // White/silver hair around sides & nape
  const hairBack = castShadowMesh(facetGeo(new THREE.BoxGeometry(0.46, 0.22, 0.28), 0.014, 9), matHair);
  hairBack.position.set(0, 0.31, -0.14);
  headPivot.add(hairBack);

  for (const s of [-1, 1]) {
    const sideBurn = castShadowMesh(new THREE.BoxGeometry(0.07, 0.16, 0.13), matHair);
    sideBurn.position.set(s * 0.23, 0.35, 0.02);
    headPivot.add(sideBurn);
  }

  // Sundanese Batik Iket headband (wrap band + peaked triangular fold + back knot & 2 ribbons!)
  const iketBand = castShadowMesh(new THREE.CylinderGeometry(0.285, 0.275, 0.18, 9), matBatik);
  iketBand.scale.set(0.95, 1, 1.0);
  iketBand.position.set(0, 0.49, 0.01);
  iketBand.rotation.x = -0.06;
  headPivot.add(iketBand);

  const iketPeakL = castShadowMesh(new THREE.ConeGeometry(0.15, 0.18, 4), matBatik);
  iketPeakL.position.set(-0.08, 0.61, 0.09);
  iketPeakL.rotation.z = 0.22;
  headPivot.add(iketPeakL);

  const iketPeakR = castShadowMesh(new THREE.ConeGeometry(0.13, 0.16, 4), matBatik);
  iketPeakR.position.set(0.09, 0.60, 0.04);
  iketPeakR.rotation.z = -0.26;
  headPivot.add(iketPeakR);

  // Subtle rounded crown cap inside the batik iket
  const crownHair = castShadowMesh(facetGeo(new THREE.IcosahedronGeometry(0.16, 0), 0.01, 3), matHair);
  crownHair.scale.set(1.0, 0.35, 1.0);
  crownHair.position.set(0, 0.56, -0.02);
  headPivot.add(crownHair);

  // Back knot + 2 trailing iket ribbons (iconic from back turnaround ref!)
  const iketKnot = castShadowMesh(new THREE.OctahedronGeometry(0.075, 0), matBatik);
  iketKnot.position.set(0, 0.45, -0.28);
  headPivot.add(iketKnot);

  for (const s of [-1, 1]) {
    const rib = castShadowMesh(new THREE.BoxGeometry(0.065, 0.20, 0.028), matBatik);
    rib.position.set(s * 0.075, 0.34, -0.30);
    rib.rotation.z = s * 0.36;
    rib.rotation.x = 0.12;
    headPivot.add(rib);
  }

  // --- ARMS (Loose faceted pangsi sleeves + tanned hands) ---
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.53, 1.07, 0);

    const shoulder = castShadowMesh(facetGeo(new THREE.IcosahedronGeometry(0.16, 0), 0.01, side), matPangsi);
    pivot.add(shoulder);

    const upper = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.135, 0.12, 0.44, 7), 0.01, side + 2), matPangsi);
    upper.position.set(side * 0.08, -0.24, 0.02);
    upper.rotation.z = side * 0.2;
    pivot.add(upper);

    const fore = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.118, 0.112, 0.4, 7), 0.01, side + 5), matPangsi);
    fore.position.set(side * 0.15, -0.58, 0.09);
    fore.rotation.z = side * 0.16;
    fore.rotation.x = -0.28;
    pivot.add(fore);

    const hand = castShadowMesh(new THREE.BoxGeometry(0.125, 0.15, 0.125), matSkin);
    hand.position.set(side * 0.18, -0.82, 0.16);
    pivot.add(hand);

    return pivot;
  };
  const leftArmPivot = makeArm(-1);
  const rightArmPivot = makeArm(1);
  torsoGroup.add(leftArmPivot, rightArmPivot);

  // --- 3D BAMBU KUNING (Haur Kuning golden staff with leather wrap & tassel!) ---
  const staffGroup = new THREE.Group();
  staffGroup.position.set(0.18, -0.80, 0.24);
  staffGroup.rotation.x = Math.PI * 0.42; // Held forward-up in fighting stance
  rightArmPivot.add(staffGroup);

  // Main segmented golden bamboo shaft
  const staffCore = castShadowMesh(new THREE.CylinderGeometry(0.052, 0.058, 2.35, 8), matBambooGold);
  staffCore.position.y = 0.28;
  staffGroup.add(staffCore);

  // Bambu nodes (ruas bambu kuning)
  for (const ny of [-0.72, -0.28, 0.18, 0.62, 1.05, 1.42]) {
    const node = castShadowMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 8), matBambooNode);
    node.position.y = ny;
    staffGroup.add(node);
  }

  // Wrapped brown leather grip at center
  const grip = castShadowMesh(new THREE.CylinderGeometry(0.064, 0.064, 0.56, 8), matGripLeather);
  grip.position.y = 0.04;
  staffGroup.add(grip);

  // Hanging golden rope & dual tassels near tip (inspired by user's Bambu Kuning sheet!)
  const cord = castShadowMesh(new THREE.TorusGeometry(0.072, 0.016, 5, 10), matTassel);
  cord.rotation.x = Math.PI / 2;
  cord.position.y = 0.96;
  staffGroup.add(cord);

  for (const s of [-1, 1]) {
    const tassel = castShadowMesh(new THREE.ConeGeometry(0.036, 0.22, 5), matTassel);
    tassel.position.set(0.08 + s * 0.025, 0.80 - (s === 1 ? 0.05 : 0), 0.02);
    tassel.rotation.z = 0.18 * s;
    staffGroup.add(tassel);
  }

  // Scale slightly so Eyang reads clearly (~3.05m world tall in 9:16 portrait!)
  root.scale.setScalar(1.02);

  return {
    root,
    bodyPivot,
    torsoGroup,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    staffGroup,
    staffGlowMat: matBambooGold,
    allMats,
    baseEmissiveHex,
  };
}

export interface EyangAnimInput {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  moving: boolean;
  distanceWalked: number;
  attackActiveTimer: number;
  parryTimer: number;
  hurtTimer: number;
  inReeds: boolean;
  squashX: number;
  squashY: number;
  nowSec: number;
}

export function updateEyang3D(rig: EyangRig3D, s: EyangAnimInput): void {
  rig.root.position.set(s.x, 0, s.z);
  const targetYaw = Math.atan2(s.dirX, s.dirZ);
  rig.root.rotation.y = targetYaw;

  const stridePhase = s.distanceWalked * 2.15;
  const stride = s.moving ? Math.sin(stridePhase) : 0;
  const bob = s.moving ? Math.abs(Math.sin(stridePhase)) * 0.14 : Math.sin(s.nowSec * 2.4) * 0.025;

  rig.bodyPivot.position.y = bob;
  rig.bodyPivot.scale.set(s.squashX, s.squashY, s.squashX);

  // Leg swing
  rig.leftLegPivot.rotation.x = stride * 0.58;
  rig.rightLegPivot.rotation.x = -stride * 0.58;

  // Torso forward lean when moving/attacking
  const isAttack = s.attackActiveTimer > 0;
  const isParry = s.parryTimer > 0;
  rig.torsoGroup.rotation.x = isAttack ? 0.28 : isParry ? -0.1 : s.moving ? 0.14 : Math.sin(s.nowSec * 2.2) * 0.02;
  rig.torsoGroup.rotation.y = isAttack ? -0.35 : isParry ? 0.42 : stride * 0.08;

  // Arms & Bambu Kuning combat pose!
  if (isAttack) {
    // Dynamic forward bamboo thrust lunge!
    rig.rightArmPivot.rotation.x = -1.32;
    rig.rightArmPivot.rotation.z = -0.12;
    rig.rightArmPivot.position.z = 0.26;
    rig.leftArmPivot.rotation.x = 0.45;
    rig.staffGroup.rotation.x = Math.PI * 0.14;
    rig.staffGlowMat.emissiveIntensity = 1.45;
  } else if (isParry) {
    // Diagonal defensive golden guard across chest
    rig.rightArmPivot.rotation.x = -0.95;
    rig.rightArmPivot.rotation.z = 0.52;
    rig.rightArmPivot.position.z = 0.12;
    rig.leftArmPivot.rotation.x = -0.82;
    rig.staffGroup.rotation.x = Math.PI * 0.62;
    rig.staffGlowMat.emissiveIntensity = 1.85;
  } else {
    rig.rightArmPivot.rotation.x = -stride * 0.45 - 0.18;
    rig.rightArmPivot.rotation.z = 0;
    rig.rightArmPivot.position.z = 0;
    rig.leftArmPivot.rotation.x = stride * 0.52;
    rig.staffGroup.rotation.x = Math.PI * 0.36;
    rig.staffGlowMat.emissiveIntensity = 0.35 + Math.sin(s.nowSec * 3.0) * 0.1;
  }

  // Head subtly counter-rotates to look forward
  rig.headPivot.rotation.y = -rig.torsoGroup.rotation.y * 0.65;
  rig.headPivot.rotation.x = isAttack ? -0.18 : 0;

  // Hurt flash & reed stealth transparency
  const hurtFlash = s.hurtTimer > 0 && Math.sin(s.nowSec * 42) > 0;
  rig.allMats.forEach((m, idx) => {
    if (m === rig.staffGlowMat) return;
    if (hurtFlash) {
      m.emissive.setHex(0xaa3024);
      m.emissiveIntensity = 0.55;
    } else {
      m.emissive.setHex(rig.baseEmissiveHex[idx]);
      m.emissiveIntensity = 0.0;
    }
    const wantTransparent = s.inReeds;
    if (m.transparent !== wantTransparent) {
      m.transparent = wantTransparent;
      m.needsUpdate = true;
    }
    m.opacity = s.inReeds ? 0.68 : 1;
  });
}

// =========================================================================
//  BADAK JAWA — Composite Faceted Low-Poly 3D Rig (Matches turnaround!)
// =========================================================================

export interface BadakRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot: THREE.Group;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  scarMat: THREE.MeshStandardMaterial;
  hideMats: THREE.MeshStandardMaterial[];
  baseHideColors: number[];
}

export function buildBadak3D(): BadakRig3D {
  const hideTex = createRhinoHideTexture();

  const matHideLight = new THREE.MeshStandardMaterial({
    map: hideTex,
    color: 0xa7a196,
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.45,
    flatShading: true,
  });
  const matHideMid = new THREE.MeshStandardMaterial({
    map: hideTex,
    color: 0x887f72,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.42,
    flatShading: true,
  });
  const matHideDark = new THREE.MeshStandardMaterial({
    color: 0x564e43,
    roughness: 0.94,
    metalness: 0.04,
    envMapIntensity: 0.38,
    flatShading: true,
  });
  const matHorn = new THREE.MeshStandardMaterial({
    color: 0xbda786,
    roughness: 0.62,
    metalness: 0.06,
    flatShading: true,
  });
  const matHoof = new THREE.MeshStandardMaterial({
    color: 0x4a433b,
    roughness: 0.84,
    metalness: 0.05,
    flatShading: true,
  });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x201814,
    emissive: 0xd93820,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    flatShading: true,
  });
  const matScar = new THREE.MeshStandardMaterial({
    color: 0x7c2820,
    emissive: 0xc93020,
    emissiveIntensity: 0.0,
    roughness: 0.72,
    transparent: true,
    opacity: 0.0,
    flatShading: true,
  });

  const hideMats = [matHideLight, matHideMid, matHideDark];
  const baseHideColors = hideMats.map((m) => m.color.getHex());

  const castShadowMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // --- ARMORED BARREL TORSO (Shoulder plate + Ribbed barrel + Rump armor fold!) ---
  const midBarrel = castShadowMesh(
    facetGeo(new THREE.CylinderGeometry(0.92, 0.98, 1.85, 9), 0.045, 2),
    matHideMid,
  );
  midBarrel.rotation.x = Math.PI / 2;
  midBarrel.scale.set(0.94, 1.0, 1.06);
  midBarrel.position.set(0, 1.56, -0.05);
  bodyPivot.add(midBarrel);

  // Belly mass underside (darker warm taupe matching side ref!)
  const belly = castShadowMesh(facetGeo(new THREE.IcosahedronGeometry(0.84, 1), 0.035, 8), matHideDark);
  belly.scale.set(0.98, 0.76, 1.38);
  belly.position.set(0, 1.24, -0.05);
  bodyPivot.add(belly);

  // Distinct Javan rhino front shoulder armor plate (raised dorsal hump!)
  const shoulderPlate = castShadowMesh(
    facetGeo(new THREE.CylinderGeometry(0.96, 1.06, 1.05, 9), 0.045, 5),
    matHideLight,
  );
  shoulderPlate.rotation.x = Math.PI / 2;
  shoulderPlate.scale.set(1.0, 1.0, 1.15);
  shoulderPlate.position.set(0, 1.68, 0.88);
  bodyPivot.add(shoulderPlate);

  // Crest ridge hump on shoulders (iconic silhouette from front & side refs!)
  const crest = castShadowMesh(facetGeo(new THREE.ConeGeometry(0.68, 0.85, 5), 0.03, 9), matHideLight);
  crest.scale.set(0.85, 1.0, 1.45);
  crest.position.set(0, 2.38, 0.76);
  bodyPivot.add(crest);

  // Dark crease ring separating shoulder & ribcage armor
  const creaseFront = castShadowMesh(new THREE.TorusGeometry(0.97, 0.065, 5, 10), matHideDark);
  creaseFront.scale.set(0.96, 1.08, 1.0);
  creaseFront.position.set(0, 1.62, 0.42);
  bodyPivot.add(creaseFront);

  // Distinct rear rump armor plate
  const rumpPlate = castShadowMesh(
    facetGeo(new THREE.IcosahedronGeometry(0.96, 1), 0.042, 12),
    matHideMid,
  );
  rumpPlate.scale.set(0.96, 0.98, 0.92);
  rumpPlate.position.set(0, 1.64, -1.06);
  bodyPivot.add(rumpPlate);

  // Dark crease separating ribcage & rump armor
  const creaseBack = castShadowMesh(new THREE.TorusGeometry(0.95, 0.065, 5, 10), matHideDark);
  creaseBack.scale.set(0.95, 1.04, 1.0);
  creaseBack.position.set(0, 1.60, -0.68);
  bodyPivot.add(creaseBack);

  // Subtle scar stripes on shoulder/flank (glow slightly when phaseAngry!)
  for (const s of [-1, 1]) {
    const scar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.09), matScar);
    scar.position.set(s * 0.95, 1.72, 0.65);
    scar.rotation.x = 0.55;
    scar.rotation.z = s * -0.15;
    bodyPivot.add(scar);
  }

  // Heavy neck collar + dewlap throat fold
  const neck = castShadowMesh(facetGeo(new THREE.CylinderGeometry(0.72, 0.92, 0.78, 8), 0.035, 3), matHideLight);
  neck.rotation.x = Math.PI / 2 - 0.14;
  neck.position.set(0, 1.66, 1.48);
  bodyPivot.add(neck);

  // --- HEAD (Single curved horn, flared ears, armored snout, nostrils, glowing eyes!) ---
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.68, 1.82);
  bodyPivot.add(headPivot);

  const skull = castShadowMesh(facetGeo(new THREE.IcosahedronGeometry(0.68, 1), 0.035, 14), matHideLight);
  skull.scale.set(0.92, 0.88, 1.24);
  skull.position.set(0, -0.02, 0.25);
  headPivot.add(skull);

  const snout = castShadowMesh(facetGeo(new THREE.BoxGeometry(0.72, 0.46, 0.82), 0.028, 6), matHideMid);
  snout.position.set(0, -0.18, 0.82);
  snout.rotation.x = 0.12;
  headPivot.add(snout);

  const upperLip = castShadowMesh(new THREE.ConeGeometry(0.32, 0.34, 5), matHideMid);
  upperLip.rotation.x = Math.PI * 0.56;
  upperLip.position.set(0, -0.26, 1.24);
  headPivot.add(upperLip);

  const jaw = castShadowMesh(new THREE.BoxGeometry(0.58, 0.22, 0.68), matHideDark);
  jaw.position.set(0, -0.39, 0.62);
  headPivot.add(jaw);

  // Dark nostrils
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.08), matHoof);
    nostril.position.set(s * 0.21, -0.16, 1.20);
    headPivot.add(nostril);
  }

  // Iconic single curved Javan rhino horn (2 tapered segments!)
  const hornBase = castShadowMesh(facetGeo(new THREE.ConeGeometry(0.20, 0.58, 6), 0.015, 2), matHorn);
  hornBase.position.set(0, 0.22, 0.96);
  hornBase.rotation.x = 0.36;
  headPivot.add(hornBase);

  const hornTip = castShadowMesh(new THREE.ConeGeometry(0.11, 0.44, 5), matHorn);
  hornTip.position.set(0, 0.62, 1.07);
  hornTip.rotation.x = 0.08;
  headPivot.add(hornTip);

  // Glowing amber/red eyes under faceted brow ridge!
  for (const s of [-1, 1]) {
    const brow = castShadowMesh(new THREE.BoxGeometry(0.20, 0.085, 0.24), matHideDark);
    brow.position.set(s * 0.46, 0.16, 0.60);
    brow.rotation.z = s * -0.22;
    headPivot.add(brow);

    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), matEye);
    eye.position.set(s * 0.47, 0.08, 0.64);
    headPivot.add(eye);
  }

  // Flared cupped ears matching front/side turnarounds
  const makeEar = (side: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(side * 0.46, 0.46, -0.02);
    const outer = castShadowMesh(facetGeo(new THREE.ConeGeometry(0.21, 0.44, 5), 0.016, side + 8), matHideMid);
    outer.scale.set(0.62, 1, 1.15);
    outer.position.set(side * 0.06, 0.18, 0);
    outer.rotation.z = side * -0.45;
    outer.rotation.x = -0.25;
    g.add(outer);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 4), matHideDark);
    inner.scale.set(0.4, 1, 0.9);
    inner.position.set(side * 0.06, 0.16, 0.06);
    inner.rotation.z = side * -0.45;
    inner.rotation.x = -0.25;
    g.add(inner);
    return g;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);
  headPivot.add(earL, earR);

  // --- 4 CHUNKY ARTICULATED LEGS WITH 3-TOED HOOVES ---
  const makeLeg = (x: number, y: number, z: number, seed: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const thigh = castShadowMesh(
      facetGeo(new THREE.CylinderGeometry(0.36, 0.27, 0.72, 7), 0.022, seed),
      matHideMid,
    );
    thigh.position.set(0, -0.28, 0);
    pivot.add(thigh);

    const shin = castShadowMesh(
      facetGeo(new THREE.CylinderGeometry(0.26, 0.24, 0.62, 7), 0.018, seed + 3),
      matHideMid,
    );
    shin.position.set(0, -0.78, 0.02);
    pivot.add(shin);

    // Broad foot base + 3 distinct faceted toenails matching front turnaround ref!
    const foot = castShadowMesh(new THREE.CylinderGeometry(0.26, 0.30, 0.22, 7), matHideDark);
    foot.position.set(0, -1.08, 0.04);
    pivot.add(foot);

    for (const tx of [-0.14, 0, 0.14]) {
      const toe = castShadowMesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), matHoof);
      toe.position.set(tx, -1.14, 0.26);
      pivot.add(toe);
    }
    return pivot;
  };
  const legFL = makeLeg(-0.56, 1.18, 0.96, 1);
  const legFR = makeLeg(0.56, 1.18, 0.96, 2);
  const legBL = makeLeg(-0.56, 1.18, -0.96, 3);
  const legBR = makeLeg(0.56, 1.18, -0.96, 4);
  bodyPivot.add(legFL, legFR, legBL, legBR);

  // --- HANGING FACETED TAIL ---
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.72, -1.86);
  bodyPivot.add(tailPivot);

  const tailCord = castShadowMesh(new THREE.CylinderGeometry(0.055, 0.04, 0.85, 5), matHideMid);
  tailCord.position.set(0, -0.40, -0.04);
  tailCord.rotation.x = -0.14;
  tailPivot.add(tailCord);

  const tuft = castShadowMesh(new THREE.ConeGeometry(0.11, 0.34, 5), matHoof);
  tuft.rotation.x = Math.PI;
  tuft.position.set(0, -0.88, -0.10);
  tailPivot.add(tuft);

  root.scale.setScalar(1.06);

  return {
    root,
    bodyPivot,
    headPivot,
    tailPivot,
    earL,
    earR,
    legFL,
    legFR,
    legBL,
    legBR,
    eyeMat: matEye,
    scarMat: matScar,
    hideMats,
    baseHideColors,
  };
}

export interface BadakAnimInput {
  x: number;
  z: number;
  vx: number;
  vz: number;
  mode: 'roam' | 'patrol' | 'aim' | 'charge' | 'rest' | 'stun';
  distanceWalked: number;
  phaseAngry: boolean;
  flashTimer: number;
  nowSec: number;
}

export function updateBadak3D(rig: BadakRig3D, s: BadakAnimInput): void {
  rig.root.position.set(s.x, 0, s.z);
  const yaw = Math.hypot(s.vx, s.vz) > 0.01 ? Math.atan2(s.vx, s.vz) : rig.root.rotation.y;
  rig.root.rotation.y = yaw;

  const sizeScale = s.phaseAngry ? 1.14 : 1.06;
  rig.root.scale.setScalar(sizeScale);

  const enragedGlow = s.phaseAngry || s.mode === 'aim' || s.mode === 'charge';

  // Glowing red-orange eyes & scars during aim/charge/angry (matching enraged ref!)
  rig.eyeMat.emissiveIntensity =
    s.mode === 'charge'
      ? 2.8
      : s.mode === 'aim'
      ? 1.8 + Math.abs(Math.sin(s.nowSec * 14)) * 1.4
      : s.phaseAngry
      ? 1.6
      : 0.25;
  rig.scarMat.opacity = s.phaseAngry ? 0.72 : 0.0;
  rig.scarMat.emissiveIntensity = s.phaseAngry ? 0.65 + Math.sin(s.nowSec * 6) * 0.25 : 0;

  // Hit flash on hide materials
  const flash = s.flashTimer > 0;
  rig.hideMats.forEach((m, idx) => {
    if (flash) {
      m.color.setHex(0xffe6bd);
      m.emissive.setHex(0x7a4a18);
      m.emissiveIntensity = 0.55;
    } else {
      m.color.setHex(rig.baseHideColors[idx]);
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = enragedGlow && idx === 0 ? 0.06 : 0;
    }
  });

  // 4 Animation poses inspired by user's Badak state sheet!
  if (s.mode === 'aim') {
    // PAWING WINDUP: head low, right front hoof pawing back repeatedly!
    const paw = Math.sin(s.nowSec * 15);
    rig.bodyPivot.position.y = Math.abs(paw) * 0.05;
    rig.bodyPivot.rotation.set(0.08, 0, Math.sin(s.nowSec * 12) * 0.025);
    rig.headPivot.rotation.set(0.28 + paw * 0.06, 0, 0);
    rig.legFR.rotation.x = Math.max(-0.2, paw * 0.72);
    rig.legFL.rotation.x = -0.22;
    rig.legBL.rotation.x = 0.16;
    rig.legBR.rotation.x = 0.16;
    rig.tailPivot.rotation.x = 0.65 + Math.sin(s.nowSec * 10) * 0.15;
    rig.earL.rotation.x = -0.35;
    rig.earR.rotation.x = -0.35;
  } else if (s.mode === 'charge') {
    // CHARGE GALLOP: horn lowered, fierce fast stride!
    const gPhase = s.distanceWalked * 1.9;
    const front = Math.sin(gPhase);
    const back = Math.sin(gPhase + Math.PI * 0.85);
    rig.bodyPivot.position.y = Math.abs(front) * 0.22;
    rig.bodyPivot.rotation.set(0.11 + front * 0.06, 0, 0);
    rig.headPivot.rotation.set(0.32, 0, 0);
    rig.legFL.rotation.x = front * 0.68;
    rig.legFR.rotation.x = -front * 0.56;
    rig.legBL.rotation.x = back * 0.64;
    rig.legBR.rotation.x = -back * 0.58;
    rig.tailPivot.rotation.x = 0.95;
    rig.earL.rotation.x = -0.52;
    rig.earR.rotation.x = -0.52;
  } else if (s.mode === 'stun') {
    // STUNNED: wobbling head, drooping ears, knees slightly splayed!
    const wob = Math.sin(s.nowSec * 5.2);
    rig.bodyPivot.position.y = -0.06 + Math.abs(wob) * 0.04;
    rig.bodyPivot.rotation.set(0.03, 0, wob * 0.06);
    rig.headPivot.rotation.set(0.24, wob * 0.28, wob * 0.18);
    rig.legFL.rotation.x = -0.18;
    rig.legFR.rotation.x = 0.18;
    rig.legBL.rotation.x = 0.14;
    rig.legBR.rotation.x = -0.14;
    rig.tailPivot.rotation.x = 0.05;
    rig.earL.rotation.x = 0.28;
    rig.earR.rotation.x = 0.28;
  } else if (s.mode === 'patrol' || s.mode === 'roam') {
    // Heavy lumbering walk cycle
    const wPhase = s.distanceWalked * 1.45;
    const sw = Math.sin(wPhase);
    rig.bodyPivot.position.y = Math.abs(sw) * 0.08;
    rig.bodyPivot.rotation.set(0, 0, sw * 0.03);
    rig.headPivot.rotation.set(0.05 + Math.sin(wPhase * 2) * 0.04, sw * 0.06, 0);
    rig.legFL.rotation.x = sw * 0.42;
    rig.legBR.rotation.x = sw * 0.42;
    rig.legFR.rotation.x = -sw * 0.42;
    rig.legBL.rotation.x = -sw * 0.42;
    rig.tailPivot.rotation.x = 0.15 + sw * 0.12;
    rig.earL.rotation.x = 0;
    rig.earR.rotation.x = 0;
  } else {
    // Heavy breathing idle/rest
    const br = Math.sin(s.nowSec * 3.0);
    rig.bodyPivot.position.y = br * 0.035;
    rig.bodyPivot.rotation.set(0, 0, 0);
    rig.headPivot.rotation.set(0.14 + br * 0.04, Math.sin(s.nowSec * 1.3) * 0.08, 0);
    rig.legFL.rotation.x = 0;
    rig.legFR.rotation.x = 0;
    rig.legBL.rotation.x = 0;
    rig.legBR.rotation.x = 0;
    rig.tailPivot.rotation.x = 0.08 + Math.sin(s.nowSec * 2.2) * 0.08;
    rig.earL.rotation.x = Math.sin(s.nowSec * 2.7) * 0.08;
    rig.earR.rotation.x = Math.cos(s.nowSec * 2.9) * 0.08;
  }
}
