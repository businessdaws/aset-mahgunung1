import * as THREE from 'three';

/**
 * Custom GLSL Rayleigh + Mie Atmospheric Scattering night sky dome
 * featuring deep midnight zenith, scattered horizon haze, moonlight halo,
 * lunar disc, and subtle twinkling starfield.
 */
export interface SkyDomeHandle {
  mesh: THREE.Mesh;
  update: (time: number) => void;
  dispose: () => void;
}

export function createAtmosphericSkyDome(moonDir: THREE.Vector3): SkyDomeHandle {
  const normalizedMoon = moonDir.clone().normalize();
  const geo = new THREE.SphereGeometry(128, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uMoonDir: { value: normalizedMoon },
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color('#132236') },
      uMidSkyColor: { value: new THREE.Color('#233B57') },
      uHorizonColor: { value: new THREE.Color('#4B6B8A') },
      uGroundHaze: { value: new THREE.Color('#3B4B5E') },
      uMoonColor: { value: new THREE.Color('#E3F0FF') },
      uWarmGlow: { value: new THREE.Color('#F2B45C') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMoonDir;
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidSkyColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundHaze;
      uniform vec3 uMoonColor;
      uniform vec3 uWarmGlow;
      varying vec3 vWorldDir;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float sum = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          sum += vnoise(p) * amp;
          p = p * 2.05 + vec2(3.1, 1.7);
          amp *= 0.5;
        }
        return sum;
      }
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -1.0, 1.0);

        // Luminous Rayleigh slate-blue night sky gradient
        float up = smoothstep(-0.08, 0.72, h);
        vec3 sky = mix(uHorizonColor, uMidSkyColor, smoothstep(0.0, 0.36, up));
        sky = mix(sky, uZenithColor, smoothstep(0.32, 0.94, up));

        // Subtle warm golden village lantern horizon glow
        float warmBand = exp(-abs(h - 0.02) * 12.0);
        sky += uWarmGlow * warmBand * 0.14;

        // Lower horizon haze blend below ground plane
        if (h < 0.0) {
          sky = mix(uGroundHaze, uZenithColor * 0.55, smoothstep(0.0, -0.5, h));
        }

        // Mie forward scattering around the moon
        vec3 nMoon = normalize(uMoonDir);
        float mu = max(dot(dir, nMoon), 0.0);
        float mieWide = pow(mu, 5.0) * 0.34;
        float mieTight = pow(mu, 54.0) * 0.72;
        float moonDisc = smoothstep(0.9964, 0.9980, mu);
        sky += uMoonColor * (mieWide + mieTight);
        sky = mix(sky, vec3(0.98, 0.99, 1.0), moonDisc * 0.92);

        // Twinkling high-altitude circular pinprick stars behind clouds
        if (h > 0.08) {
          vec3 scaled = dir * 210.0;
          vec3 grid = floor(scaled);
          float s = hash3(grid);
          if (s > 0.992) {
            float cellDist = length(fract(scaled) - 0.5);
            float core = smoothstep(0.34, 0.05, cellDist);
            float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + fract(s * 91.0) * 3.0) + s * 62.0);
            float fade = smoothstep(0.08, 0.35, h);
            sky += vec3(0.9, 0.95, 1.0) * core * twinkle * fade * 0.72;
          }
        }

        // Dramatic painterly storm cloud layers matching Sundanese folklore sky
        if (h > 0.015) {
          vec2 cloudUv = dir.xz / (h + 0.16) * 1.15 + vec2(uTime * 0.0045, uTime * 0.002);
          float c1 = fbm(cloudUv * 1.25);
          float c2 = fbm(cloudUv * 2.6 - vec2(uTime * 0.006, 1.4));
          float density = smoothstep(0.42, 0.78, c1 * 0.7 + c2 * 0.38);
          float horizonFade = smoothstep(0.015, 0.18, h);
          vec3 cloudDark = vec3(0.075, 0.125, 0.195);
          vec3 cloudEdge = mix(vec3(0.36, 0.48, 0.62), vec3(0.75, 0.84, 0.94), pow(mu, 3.0));
          float rim = smoothstep(0.55, 0.32, c1) * (0.4 + 0.6 * pow(mu, 2.0));
          vec3 cloudCol = mix(cloudDark, cloudEdge, rim * 0.78);
          sky = mix(sky, cloudCol, density * horizonFade * 0.74);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  return {
    mesh,
    update: (time: number) => {
      mat.uniforms.uTime.value = time;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Volumetric Fog system:
 * - Animated FBM ground-level mist sheets swirling across the village
 * - Diagonal volumetric moonlight god-ray shafts falling toward Balai Kampung
 * - Soft additive volumetric warm light cones above each oil lamp
 */
export interface VolumetricFogHandle {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

export function createVolumetricFogSystem(
  lampCoords: Array<[number, number, number]>,
): VolumetricFogHandle {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Layered animated FBM ground mist sheets
  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uColorCool: { value: new THREE.Color('#6F91B8') },
      uColorWarm: { value: new THREE.Color('#F2B45C') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorCool;
      uniform vec3 uColorWarm;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 flow = vWorldPos.xz * 0.075 + vec2(uTime * 0.032, -uTime * 0.018);
        float n = fbm(flow);
        float radial = length(vUv - 0.5) * 2.0;
        // Keep central arena clear for readability, denser swirling mist along outer ring & bamboo forest
        float ring = smoothstep(0.18, 0.62, radial) * (1.0 - smoothstep(0.84, 1.0, radial));
        float alpha = smoothstep(0.32, 0.85, n) * ring * 0.28;
        float warmMix = 1.0 - smoothstep(0.12, 0.58, radial);
        vec3 col = mix(uColorCool, uColorWarm, warmMix * 0.35);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  disposables.push(mistMat);

  const mistGeo = new THREE.PlaneGeometry(76, 76);
  mistGeo.rotateX(-Math.PI / 2);
  disposables.push(mistGeo);

  for (const my of [0.35, 1.05, 1.85]) {
    const sheet = new THREE.Mesh(mistGeo, mistMat);
    sheet.position.y = my;
    sheet.rotation.z = my * 0.4;
    group.add(sheet);
  }

  // 2. Diagonal Volumetric Moonlight God-Ray Shafts (seamless view-normal Fresnel fade)
  const rayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#B4D1F7') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(max(dot(normalize(vNormalView), normalize(vViewPos)), 0.0), 2.4);
        float vert = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.42, vUv.y);
        float pulse = 0.8 + 0.2 * sin(uTime * 0.65 + vUv.y * 4.0);
        float alpha = fresnel * vert * 0.11 * pulse;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  disposables.push(rayMat);

  const rayGeo = new THREE.ConeGeometry(4.8, 26, 24, 1, true);
  disposables.push(rayGeo);

  const raySpots: Array<[number, number, number]> = [
    [-2.5, 11.2, -10.5],
    [5.8, 11.2, -4.5],
    [-6.5, 11.2, 2.5],
  ];
  for (const [rx, ry, rz] of raySpots) {
    const shaft = new THREE.Mesh(rayGeo, rayMat);
    shaft.position.set(rx, ry, rz);
    shaft.rotation.set(0.32, 0, -0.44);
    group.add(shaft);
  }

  // 3. Soft additive volumetric oil-lamp cones illuminating mist around lanterns
  const lampConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color('#F2B45C') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(max(dot(normalize(vNormalView), normalize(vViewPos)), 0.0), 1.9);
        float fadeY = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
        float flicker = 0.85 + 0.15 * sin(uTime * 5.2 + vUv.y * 8.0);
        gl_FragColor = vec4(uColor, fresnel * fadeY * 0.16 * flicker);
      }
    `,
  });
  disposables.push(lampConeMat);

  const lampConeGeo = new THREE.ConeGeometry(2.35, 3.1, 14, 1, true);
  disposables.push(lampConeGeo);
  for (const [lx, ly, lz] of lampCoords) {
    const cone = new THREE.Mesh(lampConeGeo, lampConeMat);
    cone.position.set(lx, ly - 1.15, lz);
    group.add(cone);
  }

  return {
    group,
    update: (time: number) => {
      mistMat.uniforms.uTime.value = time;
      rayMat.uniforms.uTime.value = time;
      lampConeMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Pure GPU Particle System using THREE.Points + custom GLSL ShaderMaterial:
 * - Ambient golden fireflies & forest spores (all oscillation runs on GPU)
 * - Rising courtyard mist motes
 * - Ring-buffered attribute-driven GPU combat bursts (zero per-frame CPU physics loops!)
 */
export interface GpuParticleHandle {
  group: THREE.Group;
  spawnBurst: (x: number, z: number, count: number, hexColor: number, speed?: number, size?: number) => void;
  update: (time: number) => void;
  dispose: () => void;
}

const BURST_POOL = 160;

export function createGpuParticleSystem(): GpuParticleHandle {
  const group = new THREE.Group();

  // --- A. Ambient GPU Fireflies & Rising Motes (340 particles) ---
  const ambientCount = 340;
  const ambPos = new Float32Array(ambientCount * 3);
  const ambSeed = new Float32Array(ambientCount);
  const ambSize = new Float32Array(ambientCount);
  const ambType = new Float32Array(ambientCount); // 0 = firefly, 1 = mist mote

  for (let i = 0; i < ambientCount; i += 1) {
    const isFirefly = i < 210;
    ambPos[i * 3] = (Math.random() - 0.5) * 44;
    ambPos[i * 3 + 1] = isFirefly ? 0.8 + Math.random() * 4.5 : 0.2 + Math.random() * 3.8;
    ambPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    ambSeed[i] = Math.random() * 100.0;
    ambSize[i] = isFirefly ? 18.0 + Math.random() * 14.0 : 28.0 + Math.random() * 20.0;
    ambType[i] = isFirefly ? 0.0 : 1.0;
  }

  const ambGeo = new THREE.BufferGeometry();
  ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
  ambGeo.setAttribute('aSeed', new THREE.BufferAttribute(ambSeed, 1));
  ambGeo.setAttribute('aSize', new THREE.BufferAttribute(ambSize, 1));
  ambGeo.setAttribute('aType', new THREE.BufferAttribute(ambType, 1));

  const ambMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      attribute float aType;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vType;

      void main() {
        vec3 p = position;
        if (aType < 0.5) {
          // Firefly drifting Lissajous motion entirely on GPU
          p.x += sin(uTime * 0.6 + aSeed) * 1.35;
          p.y += sin(uTime * 1.15 + aSeed * 1.7) * 0.72;
          p.z += cos(uTime * 0.52 + aSeed * 0.9) * 1.35;
          vAlpha = 0.42 + 0.52 * sin(uTime * 3.1 + aSeed * 2.4);
        } else {
          // Rising night mist motes
          p.y = mod(p.y + uTime * 0.45 + aSeed, 4.8);
          p.x += sin(uTime * 0.28 + aSeed) * 0.8;
          vAlpha = sin((p.y / 4.8) * 3.14159) * 0.26;
        }
        vType = aType;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPos.z, 1.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vType;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        float glow = pow(1.0 - r, vType < 0.5 ? 2.2 : 1.5);
        vec3 col = vType < 0.5 ? vec3(0.98, 0.78, 0.40) : vec3(0.62, 0.76, 0.92);
        gl_FragColor = vec4(col, glow * vAlpha);
      }
    `,
  });

  const ambientPoints = new THREE.Points(ambGeo, ambMat);
  ambientPoints.frustumCulled = false;
  group.add(ambientPoints);

  // --- B. GPU Combat Burst Ring-Buffer (160 particles, physics on GPU!) ---
  const bOrigin = new Float32Array(BURST_POOL * 3);
  const bVel = new Float32Array(BURST_POOL * 3);
  const bColor = new Float32Array(BURST_POOL * 3);
  const bStart = new Float32Array(BURST_POOL);
  const bLife = new Float32Array(BURST_POOL);
  const bSize = new Float32Array(BURST_POOL);

  for (let i = 0; i < BURST_POOL; i += 1) {
    bStart[i] = -999;
    bLife[i] = 0.01;
  }

  const burstGeo = new THREE.BufferGeometry();
  burstGeo.setAttribute('position', new THREE.BufferAttribute(bOrigin, 3));
  burstGeo.setAttribute('aVel', new THREE.BufferAttribute(bVel, 3));
  burstGeo.setAttribute('aColor', new THREE.BufferAttribute(bColor, 3));
  burstGeo.setAttribute('aStart', new THREE.BufferAttribute(bStart, 1));
  burstGeo.setAttribute('aLife', new THREE.BufferAttribute(bLife, 1));
  burstGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));

  const burstMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aVel;
      attribute vec3 aColor;
      attribute float aStart;
      attribute float aLife;
      attribute float aSize;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float age = uTime - aStart;
        if (age < 0.0 || age > aLife) {
          vAlpha = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        float t = age / aLife;
        vec3 p = position + aVel * age;
        p.y -= 4.2 * age * age;
        p.y = max(0.08, p.y);
        vColor = aColor;
        vAlpha = 1.0 - t * t;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (1.0 - t * 0.45) * (20.0 / max(-mvPos.z, 1.0));
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.01) discard;
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float glow = pow(1.0 - r, 1.8);
        gl_FragColor = vec4(vColor, glow * vAlpha);
      }
    `,
  });

  const burstPoints = new THREE.Points(burstGeo, burstMat);
  burstPoints.frustumCulled = false;
  group.add(burstPoints);

  let cursor = 0;
  let currentTime = 0;
  const tmpCol = new THREE.Color();

  return {
    group,
    spawnBurst: (x, z, count, hexColor, speed = 4.6, size = 28) => {
      tmpCol.setHex(hexColor);
      for (let i = 0; i < count; i += 1) {
        const idx = cursor;
        cursor = (cursor + 1) % BURST_POOL;
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.45 + Math.random() * 0.85);
        bOrigin[idx * 3] = x + (Math.random() - 0.5) * 0.65;
        bOrigin[idx * 3 + 1] = 0.45 + Math.random() * 1.1;
        bOrigin[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.65;
        bVel[idx * 3] = Math.cos(a) * spd;
        bVel[idx * 3 + 1] = 1.6 + Math.random() * 3.1;
        bVel[idx * 3 + 2] = Math.sin(a) * spd;
        bColor[idx * 3] = tmpCol.r;
        bColor[idx * 3 + 1] = tmpCol.g;
        bColor[idx * 3 + 2] = tmpCol.b;
        bStart[idx] = currentTime;
        bLife[idx] = 0.36 + Math.random() * 0.34;
        bSize[idx] = size * (0.75 + Math.random() * 0.7);
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstGeo.attributes.aVel.needsUpdate = true;
      burstGeo.attributes.aColor.needsUpdate = true;
      burstGeo.attributes.aStart.needsUpdate = true;
      burstGeo.attributes.aLife.needsUpdate = true;
      burstGeo.attributes.aSize.needsUpdate = true;
    },
    update: (time: number) => {
      currentTime = time;
      ambMat.uniforms.uTime.value = time;
      burstMat.uniforms.uTime.value = time;
    },
    dispose: () => {
      ambGeo.dispose();
      ambMat.dispose();
      burstGeo.dispose();
      burstMat.dispose();
    },
  };
}

/**
 * Full-screen directional & radial Motion Blur post-pass:
 * On GPU hardware, uses a real WebGLRenderTarget radial zoom/directional blur sample;
 * safely degrades to lightweight GLSL speed-streak overlay on SwiftShader.
 */
export interface MotionBlurHandle {
  render: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    intensity: number,
    dirX: number,
    dirY: number,
    time: number,
  ) => void;
  setSize: (w: number, h: number) => void;
  dispose: () => void;
}

export function createMotionBlurPass(
  w: number,
  h: number,
  isSoftwareGl: boolean,
  useHalfFloat = false,
): MotionBlurHandle {
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const rt = isSoftwareGl
    ? null
    : new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: useHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      });

  const vertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const mat = rt
    ? new THREE.ShaderMaterial({
        transparent: false,
        depthTest: false,
        depthWrite: false,
        toneMapped: true,
        uniforms: {
          tScene: { value: rt.texture },
          uIntensity: { value: 0 },
          uDir: { value: new THREE.Vector2(0, 1) },
          uTime: { value: 0 },
        },
        vertexShader,
        fragmentShader: /* glsl */ `
          uniform sampler2D tScene;
          uniform float uIntensity;
          uniform vec2 uDir;
          uniform float uTime;
          varying vec2 vUv;

          void main() {
            vec2 centered = vUv - 0.5;
            float dist = length(centered);

            // 9-tap directional + radial zoom motion blur in linear HDR space
            vec3 acc = vec3(0.0);
            float total = 0.0;
            vec2 dir = normalize(centered + uDir * 0.55 + vec2(0.0001));
            float blurLen = uIntensity * (0.014 + dist * 0.036);
            for (int i = -4; i <= 4; i++) {
              float w = 1.0 - abs(float(i)) * 0.16;
              vec2 offset = dir * (float(i) / 4.0) * blurLen;
              acc += texture2D(tScene, clamp(vUv + offset, 0.0, 1.0)).rgb * w;
              total += w;
            }
            vec3 col = acc / total;

            // Subtle warm speed streaks at screen rim during dash/charge
            float angle = atan(centered.y, centered.x);
            float streak = pow(max(0.0, sin(angle * 32.0 + uTime * 24.0)), 6.0);
            float rim = smoothstep(0.3, 0.74, dist);
            col += vec3(0.95, 0.80, 0.55) * streak * rim * uIntensity * 0.24;

            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
    : new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uIntensity: { value: 0 },
          uDir: { value: new THREE.Vector2(0, 1) },
          uTime: { value: 0 },
        },
        vertexShader,
        fragmentShader: /* glsl */ `
          uniform float uIntensity;
          uniform vec2 uDir;
          uniform float uTime;
          varying vec2 vUv;

          void main() {
            vec2 centered = vUv - 0.5;
            float dist = length(centered);
            float angle = atan(centered.y, centered.x);
            float streak = pow(max(0.0, sin(angle * 28.0 + uTime * 22.0)), 5.0);
            float rim = smoothstep(0.24, 0.72, dist);
            float alpha = streak * rim * uIntensity * 0.28;
            gl_FragColor = vec4(vec3(0.95, 0.82, 0.58), alpha);
          }
        `,
      });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quad = new THREE.Mesh(quadGeo, mat);
  quadScene.add(quad);

  return {
    render: (renderer, scene, camera, intensity, dirX, dirY, time) => {
      mat.uniforms.uIntensity.value = intensity;
      mat.uniforms.uDir.value.set(dirX, dirY);
      mat.uniforms.uTime.value = time;

      if (rt && intensity > 0.025) {
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        renderer.render(quadScene, quadCam);
      } else {
        renderer.setRenderTarget(null);
        renderer.render(scene, camera);
        if (!rt && intensity > 0.025) {
          renderer.autoClear = false;
          renderer.render(quadScene, quadCam);
          renderer.autoClear = true;
        }
      }
    },
    setSize: (nw, nh) => {
      if (rt) rt.setSize(Math.max(1, nw), Math.max(1, nh));
    },
    dispose: () => {
      rt?.dispose();
      quadGeo.dispose();
      mat.dispose();
    },
  };
}
