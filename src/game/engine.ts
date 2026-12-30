import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  disposeGameTextures,
  loadGameTextures,
  type LoadedGameTextures,
  type SpriteAssetBundle,
} from './assets';
import {
  buildBalai3D,
  buildCrossedFoliage3D,
  buildFence3D,
  buildLamp3D,
  buildLumbung3D,
  buildRock3D,
  buildRumah3D,
  buildSwampTerrain3D,
  buildVillageTerrain3D,
  createPainterlyMaterials,
  loadOptionalGlbActor,
  type BuildingRig3D,
  type LoadedGlbActor,
  type PainterlyMaterials,
} from './world3d';
import { getLevelById } from './levels';
import {
  buildHudSnapshot,
  completeFishingAttempt,
  createInitialSimulation,
  createVillageProps,
  stepSimulation,
} from './rules';
import {
  BALAI_POS,
  BALAI_RADIUS,
  PLAY_MAX_X,
  PLAY_MAX_Z,
  PLAY_MIN_X,
  PLAY_MIN_Z,
  SWAMP_EXIT_POS,
  SWAMP_EXIT_RADIUS,
  WORLD_HALF_H,
  WORLD_HALF_W,
  type CameraViewMode,
  type GameSettings,
  type GraphicsQuality,
  type HudSnapshot,
  type InputState,
  type LevelId,
  type SimulationState,
} from './types';
import { GameAudio } from './audio';

export interface LoadedUiAssets {
  eyangCutoutUrl: string | null;
  eyangBelakangUrl: string | null;
  eyangLariUrl: string | null;
  badakSerudukUrl: string | null;
  bambooWeaponUrl: string | null;
  jalanTextureUrl: string;
}

export interface EngineCallbacks {
  onLoadProgress: (pct: number, uiAssets?: LoadedUiAssets) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onFishingStart: (spotId: string) => void;
  onOutcome: (outcome: 'victory' | 'defeat', hud: HudSnapshot) => void;
  onCheckpointSave: (sim: SimulationState) => void;
  onAutoPause?: () => void;
}

interface DustParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface Firefly {
  sprite: THREE.Sprite;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  amp: number;
}

const CAMERA_PRESETS: Record<CameraViewMode, { dist: number; height: number; fov: number }> = {
  dekat: { dist: 7.4, height: 6.2, fov: 45 },
  normal: { dist: 9.8, height: 8.2, fov: 45 },
  jauh: { dist: 13.5, height: 11.3, fov: 45 },
};

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

/**
 * Billboard sprite helper anchored bottom-center so feet sit flush on ground (y = 0).
 */
function createStandingBillboard(
  bundle: SpriteAssetBundle,
  worldHeight: number,
  opacity = 1,
): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const geo = new THREE.PlaneGeometry(worldHeight * bundle.aspect, worldHeight);
  geo.translate(0, worldHeight * 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: bundle.tex,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
    opacity,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  return { mesh, mat };
}

function setBillboardBundle(
  mesh: THREE.Mesh,
  mat: THREE.MeshBasicMaterial,
  bundle: SpriteAssetBundle,
  worldHeight: number,
  flipX: boolean,
): void {
  if (mat.map !== bundle.tex) {
    mat.map = bundle.tex;
    mat.needsUpdate = true;
  }
  const targetW = worldHeight * bundle.aspect;
  mesh.scale.set(flipX ? -targetW : targetW, worldHeight, 1);
}

/** Normalized unit quad billboard (scaleX sets signed width, scaleY sets height). */
function createDynamicBillboard(
  bundle: SpriteAssetBundle,
  worldHeight: number,
): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: bundle.tex,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(worldHeight * bundle.aspect, worldHeight, 1);
  return { mesh, mat };
}

function createGroundDecal(
  tex: THREE.Texture,
  w: number,
  h: number,
  yOffset = 0.03,
  opacity = 0.65,
  additive = false,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yOffset;
  return mesh;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;
  private activeQuality: GraphicsQuality;
  private audio: GameAudio;
  private isSoftwareGl: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: LoadedGameTextures | null = null;
  private mats3D: PainterlyMaterials | null = null;
  private glbActors: {
    eyang: LoadedGlbActor | null;
    badak: LoadedGlbActor | null;
    ibu: LoadedGlbActor | null;
    bapak: LoadedGlbActor | null;
    anak: LoadedGlbActor | null;
  } = { eyang: null, badak: null, ibu: null, bapak: null, anak: null };

  private sim: SimulationState;
  private mode: 'loading' | 'title' | 'playing' | 'paused' = 'loading';
  private outcomeReported = false;

  // Groups rebuilt cleanly per level
  private worldGroup = new THREE.Group();
  private skyPlane: THREE.Mesh | null = null;
  private parallaxPlane: THREE.Mesh | null = null;
  private groundMesh: THREE.Mesh | null = null;
  private swampWaterTex: THREE.Texture | null = null;

  // Dynamic actors (GLB model if provided, otherwise crisp 2.5D illustrated billboard sprites!)
  private playerMesh: THREE.Mesh | null = null;
  private playerMat: THREE.MeshBasicMaterial | null = null;
  private playerGlb: THREE.Group | null = null;
  private playerShadow: THREE.Mesh | null = null;
  private playerRing: THREE.Mesh | null = null;
  private parryRing: THREE.Mesh | null = null;

  private rhinoMesh: THREE.Mesh | null = null;
  private rhinoMat: THREE.MeshBasicMaterial | null = null;
  private rhinoGlb: THREE.Group | null = null;
  private rhinoShadow: THREE.Mesh | null = null;
  private stunStarsGroup = new THREE.Group();
  private chargeArrowGroup = new THREE.Group();
  private chargeArrowMesh: THREE.Mesh | null = null;

  private buildingRigs = new Map<string, { rig: BuildingRig3D; baseX: number; baseZ: number }>();
  private villagerEntries = new Map<
    string,
    {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      glb: THREE.Group | null;
      shadow: THREE.Mesh;
      baseH: number;
    }
  >();
  private trapEntries = new Map<number, THREE.Mesh>();
  private fishEntries = new Map<string, { ring: THREE.Mesh; glow: THREE.Mesh }>();
  private springEntries = new Map<string, { ring: THREE.Mesh; glow: THREE.Mesh }>();
  private swayingFoliage: Array<{ obj: THREE.Object3D; phase: number; baseRot: number; amp: number }> = [];
  private lampHalos: Array<{ mesh: THREE.Mesh; baseOpacity: number; phase: number }> = [];
  private dynamicLights: Array<{ light: THREE.PointLight; baseIntensity: number; phase: number }> = [];
  private exitBeacon: THREE.Mesh | null = null;

  // Effects
  private dustPool: DustParticle[] = [];
  private dustCursor = 0;
  private fireflies: Firefly[] = [];
  private dustSpawnAccum = 0;

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyZ = 0;
  private queuedAttack = false;
  private queuedDash = false;
  private queuedTrap = false;
  private queuedParry = false;
  private queuedAction = false;

  // Timing, camera, FPS auto-downgrade
  private rafId = 0;
  private lastTime = 0;
  private hudAccum = 0;
  private checkpointAccum = 0;
  private disposed = false;
  private camFocusX = 0;
  private camFocusZ = 0;
  private camExtraDist = 0;
  private projVec = new THREE.Vector3();
  private fpsSamples: number[] = [];
  private fpsCheckAccum = 0;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  constructor(container: HTMLElement, initialSettings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.activeQuality = initialSettings.graphicsQuality;
    this.callbacks = callbacks;
    this.audio = new GameAudio(initialSettings);
    this.isSoftwareGl = detectSoftwareGl();
    this.sim = createInitialSimulation('cimari');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0F1B2E');
    this.scene.fog = new THREE.FogExp2(0x0f1b2e, 0.0155);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.5, 160);
    this.camera.position.set(0, 8.2, 9.8);
    this.camera.lookAt(0, 1.0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.activeQuality !== 'ringan',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.90;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.applyQualitySettings();
    this.renderer.setSize(w, h);

    // Zero-dependency procedural environment map for reflective water & subtle highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    // Dark-mood moonlit slate sky fill + warm village side/back rim light
    this.hemiLight = new THREE.HemisphereLight(0x6e98c8, 0x2a1f16, 0.78);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xb2d0f5, 1.24);
    this.keyLight.position.set(-16, 26, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 75;
    this.keyLight.shadow.camera.left = -24;
    this.keyLight.shadow.camera.right = 24;
    this.keyLight.shadow.camera.top = 24;
    this.keyLight.shadow.camera.bottom = -24;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.03;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xffb24c, 1.15);
    this.rimLight.position.set(15, 11, -16);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);

    this.bindEvents();
    this.initAssetsAndStart();
  }

  private async initAssetsAndStart(): Promise<void> {
    const anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);
    const loaded = await loadGameTextures(anisotropy, (pct) => {
      if (pct < 92) this.callbacks.onLoadProgress(pct);
    });
    if (this.disposed) {
      disposeGameTextures(loaded);
      return;
    }
    // Check optional GLB character models from /public/assets/ (zero 404s if absent)
    const [eyangGlb, badakGlb, ibuGlb, bapakGlb, anakGlb] = await Promise.all([
      loadOptionalGlbActor('eyang', 3.1),
      loadOptionalGlbActor('badak', 3.2),
      loadOptionalGlbActor('ibu', 2.8),
      loadOptionalGlbActor('bapak', 2.95),
      loadOptionalGlbActor('anak', 2.25),
    ]);
    this.glbActors = {
      eyang: eyangGlb,
      badak: badakGlb,
      ibu: ibuGlb,
      bapak: bapakGlb,
      anak: anakGlb,
    };

    this.textures = loaded;
    this.mats3D = createPainterlyMaterials(loaded, anisotropy);
    this.buildSkyAndParallax();
    this.buildParticlePools();
    this.buildLevelScene(this.sim.levelId);
    this.mode = 'title';
    this.callbacks.onHudUpdate(this.getSnapshot());
    this.callbacks.onLoadProgress(100, {
      eyangCutoutUrl: loaded.eyangCutoutDataUrl,
      eyangBelakangUrl: loaded.eyangBelakangDataUrl,
      eyangLariUrl: loaded.eyangLariDataUrl,
      badakSerudukUrl: loaded.badakSerudukDataUrl,
      bambooWeaponUrl: loaded.bambooWeaponDataUrl,
      jalanTextureUrl: loaded.jalanTextureUrl,
    });

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private applyQualitySettings(): void {
    const dprCap = this.isSoftwareGl
      ? 1
      : this.activeQuality === 'ringan'
      ? 1
      : this.activeQuality === 'seimbang'
      ? 1.5
      : Math.min(window.devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dprCap);
    this.fireflies.forEach((f, idx) => {
      f.sprite.visible =
        this.activeQuality === 'tinggi' ||
        (this.activeQuality === 'seimbang' && idx < 16) ||
        idx < 8;
    });
  }

  private clearWorldGroup(): void {
    this.worldGroup.clear();
    this.buildingRigs.clear();
    this.villagerEntries.clear();
    this.trapEntries.clear();
    this.fishEntries.clear();
    this.springEntries.clear();
    this.swayingFoliage = [];
    this.lampHalos = [];
    this.dynamicLights = [];
    this.exitBeacon = null;
    this.playerMesh = null;
    this.playerMat = null;
    this.playerGlb = null;
    this.playerShadow = null;
    this.playerRing = null;
    this.parryRing = null;
    this.rhinoMesh = null;
    this.rhinoMat = null;
    this.rhinoGlb = null;
    this.rhinoShadow = null;
    this.chargeArrowMesh = null;
    this.swampWaterTex = null;
  }

  private buildSkyAndParallax(): void {
    if (!this.textures) return;

    // Distant starry moonlit night sky backdrop
    const skyGeo = new THREE.PlaneGeometry(140, 82);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.langit,
      fog: false,
      depthWrite: false,
    });
    this.skyPlane = new THREE.Mesh(skyGeo, skyMat);
    this.skyPlane.position.set(0, 18, -58);
    this.skyPlane.renderOrder = -10;
    this.scene.add(this.skyPlane);

    // Mid-distance layered bamboo mountains (magenta sky keyed out!)
    const hillGeo = new THREE.PlaneGeometry(118, 48);
    const hillMat = new THREE.MeshBasicMaterial({
      map: this.textures.parallaxHills,
      transparent: true,
      alphaTest: 0.08,
      fog: true,
      depthWrite: false,
    });
    this.parallaxPlane = new THREE.Mesh(hillGeo, hillMat);
    this.parallaxPlane.position.set(0, 9.2, -38);
    this.parallaxPlane.renderOrder = -5;
    this.scene.add(this.parallaxPlane);
  }

  private buildParticlePools(): void {
    if (!this.textures) return;
    // Dust burst pool
    for (let i = 0; i < 36; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.particleSoft,
        color: 0xd0b08a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.dustPool.push({
        sprite,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        baseScale: 1,
      });
    }

    // Drifting golden fireflies
    for (let i = 0; i < 24; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.glowAmber,
        color: 0xffe49c,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const bx = (Math.random() - 0.5) * 34;
      const by = 0.8 + Math.random() * 3.8;
      const bz = (Math.random() - 0.5) * 36;
      sprite.position.set(bx, by, bz);
      const s = 0.34 + Math.random() * 0.28;
      sprite.scale.set(s, s, 1);
      this.scene.add(sprite);
      this.fireflies.push({
        sprite,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 0.9,
        amp: 0.5 + Math.random() * 0.7,
      });
    }
    this.applyQualitySettings();
  }

  private spawnDust(x: number, z: number, count: number, colorHex = 0xcfb08a, speed = 2.6): void {
    if (this.activeQuality === 'ringan' && count > 2) count = Math.ceil(count * 0.5);
    for (let i = 0; i < count; i += 1) {
      const p = this.dustPool[this.dustCursor % this.dustPool.length];
      this.dustCursor += 1;
      const angle = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random() * 0.8);
      p.sprite.position.set(x + (Math.random() - 0.5) * 0.8, 0.25, z + (Math.random() - 0.5) * 0.8);
      p.vx = Math.cos(angle) * sp;
      p.vy = 1.2 + Math.random() * 1.4;
      p.vz = Math.sin(angle) * sp;
      p.maxLife = 0.35 + Math.random() * 0.3;
      p.life = p.maxLife;
      p.baseScale = 0.8 + Math.random() * 0.95;
      p.sprite.scale.set(p.baseScale, p.baseScale, 1);
      const mat = p.sprite.material as THREE.SpriteMaterial;
      mat.color.setHex(colorHex);
      mat.opacity = 0.62;
      p.sprite.visible = true;
    }
  }

  private buildLevelScene(levelId: LevelId): void {
    if (!this.textures) return;
    this.clearWorldGroup();

    const level = getLevelById(levelId);
    const atm = level.atmosphere;
    this.scene.background = new THREE.Color(atm.bgHex).lerp(new THREE.Color('#0C1524'), 0.42);
    this.scene.fog = new THREE.FogExp2(0x0f1b2e, Math.max(atm.fogDensity, 0.0155));
    this.hemiLight.color.setHex(0x6e98c8);
    this.hemiLight.groundColor.setHex(0x2a1f16);
    this.hemiLight.intensity = atm.hemiIntensity * 0.85;
    this.keyLight.color.setHex(0xb2d0f5);
    this.keyLight.intensity = atm.moonIntensity * 0.92;
    this.rimLight.color.setHex(0xffb24c);
    this.rimLight.intensity = Math.max(atm.warmRimIntensity, 1.15);

    const isSwamp = level.mode === 'swamp_gather';

    if (isSwamp && this.sim.swamp && this.mats3D) {
      this.groundMesh = buildSwampTerrain3D(this.worldGroup, this.sim.swamp, this.mats3D);
      const waterMat = this.groundMesh.material as THREE.MeshStandardMaterial;
      this.swampWaterTex = waterMat.map ?? null;
      this.buildSwampEnvironment();
    } else if (this.mats3D) {
      this.groundMesh = buildVillageTerrain3D(this.worldGroup, this.textures, this.mats3D);
      this.buildVillageEnvironment();
    }

    // Player contact shadow, razor-thin amber ground ring, and golden parry shield ring
    this.playerShadow = createGroundDecal(this.textures.shadow, 2.05, 1.15, 0.055, 0.92);
    this.worldGroup.add(this.playerShadow);

    const ringGeo = new THREE.RingGeometry(0.95, 1.00, 48);
    ringGeo.rotateX(-Math.PI / 2);
    this.playerRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffc864,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      }),
    );
    this.playerRing.position.y = 0.065;
    this.worldGroup.add(this.playerRing);

    const parryGeo = new THREE.RingGeometry(1.16, 1.32, 48);
    parryGeo.rotateX(-Math.PI / 2);
    this.parryRing = new THREE.Mesh(
      parryGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffe484,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.parryRing.position.y = 0.08;
    this.worldGroup.add(this.parryRing);

    // Player actor: GLB if available, otherwise crisp 2.5D illustrated Eyang sprite billboard
    if (this.glbActors.eyang) {
      this.playerGlb = this.glbActors.eyang.root;
      this.worldGroup.add(this.playerGlb);
    }
    const pBill = createDynamicBillboard(this.textures.eyang, 3.35);
    this.playerMesh = pBill.mesh;
    this.playerMat = pBill.mat;
    this.playerMesh.rotation.x = -0.26;
    this.playerMesh.visible = !this.playerGlb;
    this.worldGroup.add(this.playerMesh);

    // Rhino contact shadow, soft pulsing gradient warning lane, stun stars, and actor
    this.rhinoShadow = createGroundDecal(this.textures.shadow, 4.55, 2.2, 0.055, 0.92);
    this.worldGroup.add(this.rhinoShadow);

    // Soft feathered pulsing warning lane along ground during rhino aim (replaces solid red arrow!)
    this.chargeArrowGroup = new THREE.Group();
    const laneGeo = new THREE.PlaneGeometry(3.2, 13.5);
    laneGeo.rotateX(-Math.PI / 2);
    laneGeo.translate(0, 0.065, 6.75);
    this.chargeArrowMesh = new THREE.Mesh(
      laneGeo,
      new THREE.MeshBasicMaterial({
        map: this.textures.warningLane,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.chargeArrowGroup.add(this.chargeArrowMesh);
    this.chargeArrowGroup.visible = false;
    this.worldGroup.add(this.chargeArrowGroup);

    if (this.glbActors.badak) {
      this.rhinoGlb = this.glbActors.badak.root;
      this.worldGroup.add(this.rhinoGlb);
    }
    const rBill = createDynamicBillboard(this.textures.badak, 3.65);
    this.rhinoMesh = rBill.mesh;
    this.rhinoMat = rBill.mat;
    this.rhinoMesh.rotation.x = -0.26;
    this.rhinoMesh.visible = !this.rhinoGlb;
    this.worldGroup.add(this.rhinoMesh);

    // Orbiting amber dizzy stars above stunned rhino
    this.stunStarsGroup = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: this.textures.glowAmber,
        color: 0xffdf78,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const star = new THREE.Sprite(mat);
      star.scale.set(0.68, 0.68, 1);
      this.stunStarsGroup.add(star);
    }
    this.stunStarsGroup.visible = false;
    this.worldGroup.add(this.stunStarsGroup);

    this.syncDynamicActors(0);
  }

  private buildVillageEnvironment(): void {
    if (!this.textures || !this.mats3D) return;
    const mats = this.mats3D;

    // Balai safe-zone amber ground ring
    const balaiRingGeo = new THREE.RingGeometry(BALAI_RADIUS - 0.14, BALAI_RADIUS + 0.12, 48);
    balaiRingGeo.rotateX(-Math.PI / 2);
    const balaiRing = new THREE.Mesh(
      balaiRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf2b45c,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    balaiRing.position.set(BALAI_POS.x, 0.11, BALAI_POS.z);
    this.worldGroup.add(balaiRing);

    // Varied natural rotations for 3D buildings so Kampung Cimari feels organic
    const houseRotations: Record<string, number> = {
      'rumah-barat-laut': 0.34,
      'rumah-timur-laut': -0.32,
      'rumah-barat-daya': 0.56,
      'lumbung-timur': -0.45,
      'lumbung-barat': 0.42,
    };

    // True 3D painted-texture Sundanese buildings (Balai, Rumah Panggung, Lumbung)
    for (const b of this.sim.buildings) {
      let rig: BuildingRig3D;
      if (b.kind === 'balai') {
        rig = buildBalai3D(mats);
        const balaiLight = new THREE.PointLight(0xffa43c, 11, 16, 1.6);
        balaiLight.position.set(0, 2.75, 2.2);
        rig.group.add(balaiLight);
        this.dynamicLights.push({ light: balaiLight, baseIntensity: 11, phase: 0.5 });

        const halo = createGroundDecal(this.textures.glowAmber, 10.5, 10.5, 0.095, 0.34, true);
        halo.position.set(b.x, 0.095, b.z + 1.8);
        this.worldGroup.add(halo);
        this.lampHalos.push({ mesh: halo, baseOpacity: 0.32, phase: 0.4 });
      } else if (b.kind === 'lumbung') {
        rig = buildLumbung3D(mats, houseRotations[b.id] ?? 0.25);
      } else {
        rig = buildRumah3D(mats, houseRotations[b.id] ?? 0.2);
      }
      rig.group.position.set(b.x, 0, b.z);
      this.worldGroup.add(rig.group);
      this.buildingRigs.set(b.id, { rig, baseX: b.x, baseZ: b.z });
    }

    // 3 Distinct Villagers (Ibu, Bapak, Anak) — GLB if available, else illustrated sprites
    for (const v of this.sim.villagers) {
      const bundle =
        v.kind === 'ibu'
          ? this.textures.ibu
          : v.kind === 'bapak'
          ? this.textures.bapak
          : this.textures.anak;
      const baseH = v.kind === 'anak' ? 2.4 : v.kind === 'ibu' ? 2.9 : 3.05;
      const shadow = createGroundDecal(this.textures.shadow, 1.8, 1.0, 0.04, 0.72);
      shadow.position.set(v.x, 0.04, v.z);
      this.worldGroup.add(shadow);

      const glbActor = this.glbActors[v.kind];
      let glbRoot: THREE.Group | null = null;
      if (glbActor) {
        glbRoot = glbActor.root;
        glbRoot.position.set(v.x, 0, v.z);
        this.worldGroup.add(glbRoot);
      }
      const { mesh, mat } = createDynamicBillboard(bundle, baseH);
      mesh.position.set(v.x, 0, v.z);
      mesh.rotation.x = -0.26;
      mesh.visible = !glbRoot;
      this.worldGroup.add(mesh);
      this.villagerEntries.set(v.id, { mesh, mat, glb: glbRoot, shadow, baseH });
    }

    // True 3D roadside oil lamps with glowing halo sprites, fences, and crossed swaying bamboo
    const props = createVillageProps();
    let lampLightCount = 0;
    props.forEach((p, idx) => {
      if (p.kind === 'lamp') {
        // Keep real PointLights focused on first 4 roadside lamps for crisp mobile performance
        const addPoint = lampLightCount < 4;
        if (addPoint) lampLightCount += 1;
        const { group, light } = buildLamp3D(mats, addPoint, p.scale, this.textures!.glowAmber);
        group.position.set(p.x, 0, p.z);
        // Aim arm inward toward the central village road!
        group.rotation.y = p.x < 0 ? 0 : Math.PI;
        this.worldGroup.add(group);
        if (light) {
          this.dynamicLights.push({ light, baseIntensity: 10.5, phase: idx * 1.1 });
        }
        const halo = createGroundDecal(this.textures!.glowAmber, 6.0, 6.0, 0.04, 0.42, true);
        halo.position.set(p.x + (p.x < 0 ? 0.58 : -0.58), 0.04, p.z);
        this.worldGroup.add(halo);
        this.lampHalos.push({ mesh: halo, baseOpacity: 0.40, phase: idx * 1.1 });
      } else if (p.kind === 'fence') {
        const rotY = Math.abs(p.x) > 13 ? Math.PI / 2 : 0;
        const fence = buildFence3D(mats, p.scale, rotY);
        fence.position.set(p.x, 0, p.z);
        this.worldGroup.add(fence);
      } else {
        const clump = buildCrossedFoliage3D(mats.bambooFoliage, 5.2 * p.scale, 6.4 * p.scale, 3);
        clump.position.set(p.x, 0.22, p.z);
        clump.rotation.y = (idx * 0.9) % Math.PI;
        this.worldGroup.add(clump);
        this.swayingFoliage.push({ obj: clump, phase: idx * 0.7, baseRot: 0, amp: 0.035 });
      }
    });

    // Natural 3D mossy rocks along the pematang sawah & roadside edges
    const rocks: Array<[number, number, number]> = [
      [-6.8, -11.4, 0.9], [7.2, -11.0, 0.78], [-12.6, -12.6, 1.05], [12.4, -12.2, 0.92],
      [-5.6, 13.8, 0.75], [5.8, 14.5, 0.85], [-13.4, 8.8, 1.1], [13.2, 13.6, 0.95],
      [-4.1, -6.2, 0.55], [4.2, -4.4, 0.52],
    ];
    rocks.forEach(([rx, rz, rs], i) => {
      const rock = buildRock3D(mats, rs, i + 1);
      rock.position.set(rx, 0, rz);
      this.worldGroup.add(rock);
    });
  }

  private buildSwampEnvironment(): void {
    if (!this.textures || !this.mats3D || !this.sim.swamp) return;
    const swamp = this.sim.swamp;
    const mats = this.mats3D;

    // Exit dock beacon (turns vivid emerald when unlocked!)
    const exitGeo = new THREE.RingGeometry(SWAMP_EXIT_RADIUS - 0.25, SWAMP_EXIT_RADIUS + 0.2, 42);
    exitGeo.rotateX(-Math.PI / 2);
    this.exitBeacon = new THREE.Mesh(
      exitGeo,
      new THREE.MeshBasicMaterial({
        color: 0x7be8a2,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    );
    this.exitBeacon.position.set(SWAMP_EXIT_POS.x, 0.3, SWAMP_EXIT_POS.z);
    this.worldGroup.add(this.exitBeacon);

    // True 3D oil lamp guiding the north exit dock with warm halo glow
    const { group: dockLamp, light: dockLight } = buildLamp3D(
      mats,
      true,
      1.08,
      this.textures.glowAmber,
    );
    dockLamp.position.set(SWAMP_EXIT_POS.x - 2.6, 0.24, SWAMP_EXIT_POS.z + 0.6);
    this.worldGroup.add(dockLamp);
    if (dockLight) {
      this.dynamicLights.push({ light: dockLight, baseIntensity: 18, phase: 0 });
    }
    const dockHalo = createGroundDecal(this.textures.glowAmber, 6.2, 6.2, 0.29, 0.42, true);
    dockHalo.position.set(SWAMP_EXIT_POS.x - 2.0, 0.29, SWAMP_EXIT_POS.z + 0.6);
    this.worldGroup.add(dockHalo);
    this.lampHalos.push({ mesh: dockHalo, baseOpacity: 0.38, phase: 0 });

    // Crossed swaying ilalang reed clumps (stealth zones!)
    swamp.reedPatches.forEach((r, idx) => {
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + idx * 0.6;
        const dist = 0.8 + (i % 2) * 0.9;
        const clump = buildCrossedFoliage3D(mats.reedFoliage, 2.3, 2.95 + (i % 2) * 0.45, 2);
        clump.position.set(r.x + Math.cos(a) * dist, -0.02, r.z + Math.sin(a) * dist);
        clump.rotation.y = a;
        this.worldGroup.add(clump);
        this.swayingFoliage.push({
          obj: clump,
          phase: idx * 1.3 + i * 0.9,
          baseRot: (i - 1.5) * 0.03,
          amp: 0.06,
        });
      }
    });

    // Fish spots (shimmering teal ripple rings)
    for (const f of swamp.fishSpots) {
      const rGeo = new THREE.RingGeometry(0.95, 1.18, 28);
      rGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        rGeo,
        new THREE.MeshBasicMaterial({
          color: 0x7be4f2,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      );
      ring.position.set(f.x, 0.03, f.z);
      this.worldGroup.add(ring);

      const glow = createGroundDecal(this.textures.glowTeal, 3.2, 3.2, 0.02, 0.48, true);
      glow.position.set(f.x, 0.02, f.z);
      this.worldGroup.add(glow);
      this.fishEntries.set(f.id, { ring, glow });
    }

    // Water springs (emerald markers on raised grassy islands)
    for (const s of swamp.springs) {
      const rGeo = new THREE.RingGeometry(1.15, 1.45, 32);
      rGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        rGeo,
        new THREE.MeshBasicMaterial({
          color: 0x6be09a,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
        }),
      );
      ring.position.set(s.x, 0.3, s.z);
      this.worldGroup.add(ring);

      const glow = createGroundDecal(this.textures.glowTeal, 4.0, 4.0, 0.28, 0.42, true);
      glow.position.set(s.x, 0.28, s.z);
      this.worldGroup.add(glow);
      this.springEntries.set(s.id, { ring, glow });
    }

    // Shoreline 3D mossy rocks
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const rock = buildRock3D(mats, 0.85 + (i % 3) * 0.2, i + 4);
      rock.position.set(Math.cos(a) * 16.5, -0.02, Math.sin(a) * 17.0);
      this.worldGroup.add(rock);
    }

    // Natural crossed bamboo border around outer swamp (leave southern center clear!)
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const bx = Math.cos(a) * 21.5;
      const bz = Math.sin(a) * 22.0;
      if (Math.abs(bx) < 4 && bz < -17) continue;
      if (Math.abs(bx) < 10 && bz > 15) continue;
      const clump = buildCrossedFoliage3D(mats.bambooFoliage, 5.2, 6.2 + (i % 3) * 0.6, 3);
      clump.position.set(bx, 0, bz);
      clump.rotation.y = a;
      this.worldGroup.add(clump);
      this.swayingFoliage.push({ obj: clump, phase: i * 0.8, baseRot: 0, amp: 0.032 });
    }
  }

  private syncDynamicActors(nowSec: number): void {
    if (!this.textures) return;
    const p = this.sim.player;
    const r = this.sim.rhino;

    // Animated swamp water drift
    if (this.swampWaterTex) {
      this.swampWaterTex.offset.x = (nowSec * 0.03) % 1;
      this.swampWaterTex.offset.y = Math.sin(nowSec * 0.25) * 0.04;
    }

    // Player 2.5D illustrated sprite billboard (or GLB override) with crisp Y-sorting
    if (this.playerShadow && this.playerRing && this.parryRing) {
      const moving =
        this.joyX * this.joyX + this.joyZ * this.joyZ > 0.02 ||
        this.keys.has('w') ||
        this.keys.has('a') ||
        this.keys.has('s') ||
        this.keys.has('d') ||
        this.keys.has('arrowup') ||
        this.keys.has('arrowdown') ||
        this.keys.has('arrowleft') ||
        this.keys.has('arrowright') ||
        p.dashTimer > 0;

      const bob = moving ? Math.abs(Math.sin(p.distanceWalked * 2.1)) * 0.16 : Math.sin(nowSec * 2.4) * 0.03;
      if (this.playerGlb) {
        this.playerGlb.position.set(p.x, bob * 0.6, p.z);
        this.playerGlb.rotation.y = Math.atan2(p.dirX, p.dirZ);
      } else if (this.playerMesh && this.playerMat) {
        this.playerMesh.visible = true;
        let bundle = this.textures.eyang;
        let flipX = p.facingLeft; // Eyang base art faces RIGHT
        if (p.attackActiveTimer > 0 || p.parryTimer > 0) {
          bundle = this.textures.eyangTusuk;
        } else if (moving && p.dirZ < -0.62 && Math.abs(p.dirX) < 0.65) {
          bundle = this.textures.eyangBelakang;
          flipX = false;
        } else if (moving) {
          bundle = this.textures.eyangLari;
        }
        setBillboardBundle(this.playerMesh, this.playerMat, bundle, 3.35 * p.squashY, flipX);
        this.playerMesh.scale.x *= p.squashX;
        this.playerMesh.position.set(p.x, bob, p.z);
        this.playerMesh.rotation.z = moving ? Math.sin(p.distanceWalked * 2.1) * 0.04 : 0;
        this.playerMesh.renderOrder = Math.round(p.z * 100);
        this.playerMat.color.setHex(p.parryTimer > 0 ? 0xffeeb0 : 0xffffff);
        this.playerMat.opacity =
          p.hurtTimer > 0 ? 0.55 + Math.sin(nowSec * 42) * 0.35 : p.inReeds ? 0.72 : 1;
      }

      const shScale = 1 - Math.min(0.18, bob * 0.75);
      this.playerShadow.position.set(p.x, 0.085, p.z);
      this.playerShadow.scale.set(shScale, 1, shScale);
      this.playerRing.position.set(p.x, 0.095, p.z);
      this.parryRing.position.set(p.x, 0.11, p.z);
      const parryMat = this.parryRing.material as THREE.MeshBasicMaterial;
      parryMat.opacity = p.parryTimer > 0 ? 0.68 + Math.sin(nowSec * 22) * 0.2 : 0;
    }

    // Rhino 2.5D illustrated sprite billboard (or GLB override) with crisp Y-sorting
    if (this.rhinoShadow) {
      const gallop =
        r.mode === 'charge'
          ? Math.abs(Math.sin(r.distanceWalked * 1.9)) * 0.22
          : r.mode === 'patrol'
          ? Math.abs(Math.sin(r.distanceWalked * 1.45)) * 0.10
          : r.mode === 'aim'
          ? Math.abs(Math.sin(nowSec * 14)) * 0.05
          : 0;
      const scaleH = r.phaseAngry ? 3.85 : 3.65;
      if (this.rhinoGlb) {
        this.rhinoGlb.position.set(r.x, gallop * 0.7, r.z);
        this.rhinoGlb.rotation.y = Math.atan2(r.vx, r.vz);
      } else if (this.rhinoMesh && this.rhinoMat) {
        this.rhinoMesh.visible = true;
        // badakMurka faces RIGHT; badak/badakSeruduk/badakPusing face LEFT!
        const useMurka = (r.phaseAngry || r.mode === 'aim' || r.mode === 'charge') && r.mode !== 'stun';
        const bundle =
          r.mode === 'stun'
            ? this.textures.badakPusing
            : useMurka
            ? this.textures.badakMurka
            : r.mode === 'charge'
            ? this.textures.badakSeruduk
            : this.textures.badak;
        const flipX = useMurka ? r.facingLeft : !r.facingLeft;
        setBillboardBundle(this.rhinoMesh, this.rhinoMat, bundle, scaleH, flipX);
        this.rhinoMesh.position.set(r.x, gallop, r.z);
        this.rhinoMesh.rotation.z =
          r.mode === 'stun'
            ? Math.sin(nowSec * 6.5) * 0.07
            : r.mode === 'charge'
            ? (r.facingLeft ? 0.04 : -0.04)
            : 0;
        this.rhinoMesh.renderOrder = Math.round(r.z * 100);
        this.rhinoMat.color.setHex(r.flashTimer > 0 ? 0xffdfb0 : 0xffffff);
      }

      const rShScale = (r.phaseAngry ? 1.12 : 1.0) * (1 - Math.min(0.16, gallop * 0.45));
      this.rhinoShadow.position.set(r.x, 0.085, r.z);
      this.rhinoShadow.scale.set(rShScale, 1, rShScale);

      // Soft pulsing gradient warning lane during rhino aim!
      if (this.chargeArrowGroup && this.chargeArrowMesh) {
        this.chargeArrowGroup.visible = r.mode === 'aim';
        if (r.mode === 'aim') {
          this.chargeArrowGroup.position.set(r.x, 0, r.z);
          this.chargeArrowGroup.rotation.y = Math.atan2(r.vx, r.vz);
          const pulse = 0.48 + Math.abs(Math.sin(nowSec * 9.5)) * 0.42;
          const lMat = this.chargeArrowMesh.material as THREE.MeshBasicMaterial;
          lMat.opacity = pulse;
        }
      }

      // Orbiting amber dizzy stars when stunned
      this.stunStarsGroup.visible = r.mode === 'stun';
      if (r.mode === 'stun') {
        this.stunStarsGroup.position.set(r.x, scaleH + 0.15, r.z);
        this.stunStarsGroup.children.forEach((child, i) => {
          const a = nowSec * 4.2 + (i / 4) * Math.PI * 2;
          child.position.set(Math.cos(a) * 1.35, Math.sin(a * 2) * 0.16, Math.sin(a) * 0.7);
        });
      }
    }

    // 3D Buildings damage state & shake
    for (const b of this.sim.buildings) {
      const entry = this.buildingRigs.get(b.id);
      if (!entry) continue;
      if (b.kind !== 'balai') {
        const ruined = b.hp <= 0;
        const damaged = !ruined && b.hp < b.maxHp;
        entry.rig.intactGroup.visible = !ruined && !damaged;
        entry.rig.damagedGroup.visible = damaged;
        entry.rig.ruinedGroup.visible = ruined;
      }
      const sx = b.shakeTimer > 0 ? Math.sin(nowSec * 65) * 0.22 : 0;
      entry.rig.group.position.set(entry.baseX + sx, 0, entry.baseZ);
    }

    // 3 Distinct Villagers (ibu, bapak, anak) with GLB fallback & idle/running pose swap
    for (const v of this.sim.villagers) {
      const entry = this.villagerEntries.get(v.id);
      if (!entry) continue;
      const visible = v.status !== 'rescued';
      entry.mesh.visible = visible && !entry.glb;
      if (entry.glb) entry.glb.visible = visible;
      entry.shadow.visible = visible;
      if (!visible) continue;

      const isRun = v.status === 'following';
      const bob = isRun ? Math.abs(Math.sin(nowSec * 12 + v.wavePhase)) * 0.16 : Math.sin(nowSec * 3.2 + v.wavePhase) * 0.05;
      if (entry.glb) {
        entry.glb.position.set(v.x, bob * 0.7, v.z);
      } else {
        const bundle =
          v.kind === 'ibu'
            ? isRun
              ? this.textures.ibuLari
              : this.textures.ibu
            : v.kind === 'bapak'
            ? isRun
              ? this.textures.bapakLari
              : this.textures.bapak
            : isRun
            ? this.textures.anakLari
            : this.textures.anak;
        setBillboardBundle(entry.mesh, entry.mat, bundle, entry.baseH, v.facingLeft);
        entry.mesh.position.set(v.x, bob, v.z);
        entry.mesh.renderOrder = Math.round(v.z * 100);
      }
      entry.shadow.position.set(v.x, 0.04, v.z);
    }

    // Traps sync
    const activeIds = new Set(this.sim.traps.map((t) => t.id));
    for (const [id, mesh] of this.trapEntries.entries()) {
      if (!activeIds.has(id)) {
        this.worldGroup.remove(mesh);
        this.trapEntries.delete(id);
      }
    }
    for (const t of this.sim.traps) {
      let mesh = this.trapEntries.get(t.id);
      if (!mesh) {
        mesh = createGroundDecal(this.textures.trap, 2.55, 2.55, 0.05, 0.96);
        this.worldGroup.add(mesh);
        this.trapEntries.set(t.id, mesh);
      }
      mesh.position.set(t.x, 0.05, t.z);
      mesh.rotation.y = nowSec * 0.2;
    }

    // Swamp fish spots, springs, reeds & exit beacon
    if (this.sim.swamp) {
      for (const f of this.sim.swamp.fishSpots) {
        const entry = this.fishEntries.get(f.id);
        if (!entry) continue;
        entry.ring.visible = !f.caught;
        entry.glow.visible = !f.caught;
        if (!f.caught) {
          const s = 0.85 + Math.sin(f.ripplePhase) * 0.18;
          entry.ring.scale.set(s, 1, s);
        }
      }
      for (const sp of this.sim.swamp.springs) {
        const entry = this.springEntries.get(sp.id);
        if (!entry) continue;
        entry.ring.visible = !sp.filled;
        entry.glow.visible = !sp.filled;
      }
      if (this.exitBeacon) {
        const mat = this.exitBeacon.material as THREE.MeshBasicMaterial;
        mat.opacity = this.sim.swamp.exitUnlocked ? 0.55 + Math.sin(nowSec * 5) * 0.2 : 0.22;
      }
    }

    // Gentle breeze sway across all crossed bamboo & ilalang foliage
    for (const fol of this.swayingFoliage) {
      fol.obj.rotation.z = fol.baseRot + Math.sin(nowSec * 1.65 + fol.phase) * fol.amp;
    }

    // Warm oil lamp flicker (both halos and real PointLights)
    for (const h of this.lampHalos) {
      (h.mesh.material as THREE.MeshBasicMaterial).opacity =
        h.baseOpacity + Math.sin(nowSec * 4.5 + h.phase) * 0.07;
    }
    for (const dl of this.dynamicLights) {
      dl.light.intensity = dl.baseIntensity + Math.sin(nowSec * 5.2 + dl.phase) * 1.8;
    }
  }

  private updateEffects(dt: number, nowSec: number): void {
    // Dust particles
    for (const p of this.dustPool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.sprite.visible = false;
        continue;
      }
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.vy -= 2.8 * dt;
      const t = 1 - p.life / p.maxLife;
      const sc = p.baseScale * (1 + t * 0.75);
      p.sprite.scale.set(sc, sc, 1);
      (p.sprite.material as THREE.SpriteMaterial).opacity = 0.56 * (1 - t);
    }

    // Gentle fireflies
    for (const f of this.fireflies) {
      if (!f.sprite.visible) continue;
      f.sprite.position.x = f.baseX + Math.sin(nowSec * f.speed + f.phase) * f.amp;
      f.sprite.position.y = f.baseY + Math.cos(nowSec * f.speed * 0.8 + f.phase) * 0.45;
      f.sprite.position.z = f.baseZ + Math.sin(nowSec * f.speed * 0.6 + f.phase * 1.3) * f.amp;
      (f.sprite.material as THREE.SpriteMaterial).opacity =
        0.35 + Math.abs(Math.sin(nowSec * 2.1 + f.phase)) * 0.55;
    }
  }

  private updateCamera(dt: number, nowSec: number): void {
    const preset = CAMERA_PRESETS[this.settings.cameraView] ?? CAMERA_PRESETS.normal;
    if (Math.abs(this.camera.fov - preset.fov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, preset.fov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    let targetX = this.sim.player.x;
    let targetZ = this.sim.player.z;
    let desiredExtraDist = 0;

    if (this.mode === 'title') {
      targetX = Math.sin(nowSec * 0.22) * 3.5;
      targetZ = -2.0;
    } else {
      // Smooth dynamic pull-back when Badak drifts far/off-screen so both stay framed!
      const p = this.sim.player;
      const r = this.sim.rhino;
      const sepDist = Math.hypot(r.x - p.x, r.z - p.z);
      this.projVec.set(r.x, 1.5, r.z).project(this.camera);
      const rhinoNearEdge =
        Math.abs(this.projVec.x) > 0.72 ||
        Math.abs(this.projVec.y) > 0.70 ||
        this.projVec.z > 1;
      if (rhinoNearEdge || sepDist > 5.0) {
        desiredExtraDist = Math.min(10.5, Math.max(0, (sepDist - 3.8) * 0.96));
        const blend = Math.min(0.24, sepDist > 11 ? 0.24 : Math.max(0.12, (sepDist - 4.2) * 0.035));
        targetX = THREE.MathUtils.lerp(p.x, r.x, blend);
        targetZ = THREE.MathUtils.lerp(p.z, r.z, Math.min(0.32, blend * 1.35));
      }
    }

    this.camFocusX = THREE.MathUtils.damp(this.camFocusX, targetX, 5.4, dt);
    this.camFocusZ = THREE.MathUtils.damp(this.camFocusZ, targetZ, 5.4, dt);
    this.camExtraDist = THREE.MathUtils.damp(this.camExtraDist, desiredExtraDist, 3.2, dt);

    // Subtle trauma camera shake
    const shakeAmt = this.sim.trauma * this.sim.trauma * 0.9;
    const sx = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt : 0;
    const sy = shakeAmt > 0 ? (Math.random() - 0.5) * shakeAmt * 0.7 : 0;

    const totalDist = preset.dist + this.camExtraDist;
    const totalHeight = preset.height + this.camExtraDist * 0.78;
    this.camera.position.set(
      this.camFocusX + sx,
      totalHeight + sy,
      this.camFocusZ + totalDist,
    );
    this.camera.lookAt(this.camFocusX, 1.0, this.camFocusZ - 1.2);

    // Subtle sky & mountain parallax tracking lateral camera position
    if (this.skyPlane) {
      this.skyPlane.position.x = this.camFocusX * 0.85;
      this.skyPlane.position.z = this.camFocusZ - 54;
    }
    if (this.parallaxPlane) {
      this.parallaxPlane.position.x = this.camFocusX * 0.52;
      this.parallaxPlane.position.z = this.camFocusZ - 32;
    }
  }

  private processEvents(): void {
    for (const ev of this.sim.events) {
      this.audio.playEvent(ev.kind);
      switch (ev.kind) {
        case 'dash':
          this.spawnDust(ev.x, ev.z, 5, 0xd8b890, 2.2);
          break;
        case 'attack_hit':
        case 'attack_heavy':
          this.spawnDust(ev.x, ev.z, 6, 0xf6cf88, 3.4);
          break;
        case 'parry_block':
          this.spawnDust(ev.x, ev.z, 9, 0xffe896, 4.4);
          break;
        case 'trap_snap':
          this.spawnDust(ev.x, ev.z, 8, 0xf2b45c, 4.0);
          break;
        case 'house_hit':
          this.spawnDust(ev.x, ev.z, 10, 0x9c7b59, 4.6);
          break;
        case 'fish_start':
          if (ev.text) this.callbacks.onFishingStart(ev.text);
          break;
        default:
          break;
      }
    }
  }

  private monitorAutoQuality(rawDt: number): void {
    if (this.isSoftwareGl || this.activeQuality === 'ringan' || rawDt <= 0) return;
    this.fpsSamples.push(1 / rawDt);
    if (this.fpsSamples.length > 90) this.fpsSamples.shift();
    this.fpsCheckAccum += rawDt;
    if (this.fpsCheckAccum >= 3.0 && this.fpsSamples.length >= 45) {
      this.fpsCheckAccum = 0;
      const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
      if (avg < 45) {
        this.activeQuality = this.activeQuality === 'tinggi' ? 'seimbang' : 'ringan';
        this.fpsSamples = [];
        this.applyQualitySettings();
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const nowSec = now * 0.001;

    if (this.mode === 'playing') {
      const input: InputState = {
        moveX:
          (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) -
          (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0) +
          this.joyX,
        moveZ:
          (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0) -
          (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0) +
          this.joyZ,
        attackPressed: this.queuedAttack,
        dashPressed: this.queuedDash,
        trapPressed: this.queuedTrap,
        parryPressed: this.queuedParry,
        actionPressed: this.queuedAction,
      };
      this.queuedAttack = false;
      this.queuedDash = false;
      this.queuedTrap = false;
      this.queuedParry = false;
      this.queuedAction = false;

      stepSimulation(this.sim, input, rawDt);
      this.processEvents();

      // Continuous charge dust puffs + subtle hoof warning dust wisps during aim!
      if (this.sim.rhino.mode === 'charge') {
        this.dustSpawnAccum += rawDt;
        if (this.dustSpawnAccum >= 0.08) {
          this.dustSpawnAccum = 0;
          this.spawnDust(this.sim.rhino.x, this.sim.rhino.z, 2, 0xc3a27a, 1.8);
        }
      } else if (this.sim.rhino.mode === 'aim') {
        this.dustSpawnAccum += rawDt;
        if (this.dustSpawnAccum >= 0.22) {
          this.dustSpawnAccum = 0;
          this.spawnDust(this.sim.rhino.x, this.sim.rhino.z, 1, 0xffa66b, 0.9);
        }
      }

      if (this.sim.outcome !== 'none' && !this.outcomeReported && this.sim.endDelayTimer <= 0) {
        this.outcomeReported = true;
        this.callbacks.onOutcome(this.sim.outcome, this.getSnapshot());
      }

      this.checkpointAccum += rawDt;
      if (this.checkpointAccum >= 12) {
        this.checkpointAccum = 0;
        this.callbacks.onCheckpointSave(this.sim);
      }

      this.hudAccum += rawDt;
      if (this.hudAccum >= 0.085) {
        this.hudAccum = 0;
        this.callbacks.onHudUpdate(this.getSnapshot());
      }
      this.monitorAutoQuality(rawDt);
    }

    this.syncDynamicActors(nowSec);
    this.updateEffects(rawDt, nowSec);
    this.updateCamera(rawDt, nowSec);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          this.rafId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.rafId = window.setTimeout(this.tick, 80);
        }
      };
      this.rafId = window.setTimeout(poll, 5);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  private getSnapshot(): HudSnapshot {
    const snap = buildHudSnapshot(this.sim);
    snap.activeGraphicsQuality = this.activeQuality;

    // Project Badak world position to screen NDC for off-screen red edge arrow
    const r = this.sim.rhino;
    this.projVec.set(r.x, 1.6, r.z).project(this.camera);
    let nx = this.projVec.x;
    let ny = -this.projVec.y; // flip Y for CSS screen coordinates
    if (this.projVec.z > 1) {
      nx = -nx;
      ny = -ny;
    }
    const offscreen =
      this.projVec.z > 1 || Math.abs(nx) > 1.08 || Math.abs(ny) > 1.02;
    if (offscreen && this.mode === 'playing') {
      const angRad = Math.atan2(ny, nx);
      // Clamp cleanly inside safe screen margins (8%..92% X, 16%..76% Y)
      const scale = Math.max(Math.abs(nx) / 0.86, Math.abs(ny) / 0.72, 0.001);
      const clampedX = Math.max(-0.84, Math.min(0.84, nx / scale));
      const clampedY = Math.max(-0.66, Math.min(0.56, ny / scale));
      snap.rhinoOffscreen = {
        visible: true,
        xPct: 50 + clampedX * 50,
        yPct: 50 + clampedY * 50,
        angleDeg: (angRad * 180) / Math.PI + 90,
      };
    } else {
      snap.rhinoOffscreen = { visible: false, xPct: 50, yPct: 50, angleDeg: 0 };
    }
    return snap;
  }

  // ---- Public API ----

  public startNewGame(levelId: LevelId = 'cimari'): void {
    this.audio.unlock();
    this.sim = createInitialSimulation(levelId);
    this.outcomeReported = false;
    this.joyX = 0;
    this.joyZ = 0;
    this.queuedAttack = false;
    this.queuedDash = false;
    this.queuedTrap = false;
    this.queuedParry = false;
    this.queuedAction = false;
    this.buildLevelScene(levelId);
    const startSep = Math.hypot(
      this.sim.rhino.x - this.sim.player.x,
      this.sim.rhino.z - this.sim.player.z,
    );
    const startBlend = Math.min(0.24, Math.max(0, (startSep - 4.2) * 0.035));
    this.camFocusX = THREE.MathUtils.lerp(this.sim.player.x, this.sim.rhino.x, startBlend);
    this.camFocusZ = THREE.MathUtils.lerp(this.sim.player.z, this.sim.rhino.z, startBlend);
    this.camExtraDist = Math.min(10.5, Math.max(0, (startSep - 3.8) * 0.96));
    this.mode = 'playing';
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  public resumeSavedGame(saved: SimulationState): void {
    this.audio.unlock();
    this.sim = saved;
    this.outcomeReported = false;
    this.buildLevelScene(saved.levelId);
    const sep = Math.hypot(saved.rhino.x - saved.player.x, saved.rhino.z - saved.player.z);
    const blend = Math.min(0.24, Math.max(0, (sep - 4.2) * 0.035));
    this.camFocusX = THREE.MathUtils.lerp(saved.player.x, saved.rhino.x, blend);
    this.camFocusZ = THREE.MathUtils.lerp(saved.player.z, saved.rhino.z, blend);
    this.camExtraDist = Math.min(10.5, Math.max(0, (sep - 3.8) * 0.96));
    this.mode = 'playing';
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  public setPaused(paused: boolean): void {
    this.mode = paused ? 'paused' : 'playing';
    if (paused) this.callbacks.onCheckpointSave(this.sim);
  }

  public returnToTitle(): void {
    this.mode = 'title';
    this.joyX = 0;
    this.joyZ = 0;
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.activeQuality = next.graphicsQuality;
    this.fpsSamples = [];
    this.audio.updateSettings(next);
    this.applyQualitySettings();
  }

  public setCameraView(view: CameraViewMode): void {
    this.settings = { ...this.settings, cameraView: view };
  }

  public setJoystick(dx: number, dz: number): void {
    this.joyX = Math.max(-1, Math.min(1, dx));
    this.joyZ = Math.max(-1, Math.min(1, dz));
  }

  public triggerAttack(): void {
    this.audio.unlock();
    this.queuedAttack = true;
  }
  public triggerDash(): void {
    this.audio.unlock();
    this.queuedDash = true;
  }
  public triggerTrap(): void {
    this.audio.unlock();
    this.queuedTrap = true;
  }
  public triggerParry(): void {
    this.audio.unlock();
    this.queuedParry = true;
  }
  public triggerAction(): void {
    this.audio.unlock();
    this.queuedAction = true;
  }

  public finishFishing(spotId: string, success: boolean): void {
    completeFishingAttempt(this.sim, spotId, success);
    this.processEvents();
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  // ---- Input & lifecycle listeners ----

  private onKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (this.mode !== 'playing') return;
    if (k === 'j') this.triggerAttack();
    else if (k === 'k') this.triggerDash();
    else if (k === 'l') this.triggerTrap();
    else if (k === 'i') this.triggerParry();
    else if (k === 'e') this.triggerAction();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private onResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onVisibilityChange = (): void => {
    if (document.hidden && this.mode === 'playing') {
      this.setPaused(true);
      this.callbacks.onAutoPause?.();
    }
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.audio.dispose();
    if (this.textures) disposeGameTextures(this.textures);
    this.renderer.dispose();
  }
}

// Keep TypeScript happy if unused constants are referenced for bounds
void PLAY_MIN_X;
void PLAY_MAX_X;
void PLAY_MIN_Z;
void PLAY_MAX_Z;
