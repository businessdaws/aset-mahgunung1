export const PALETTE = {
  navy: '#17243A',
  navyDeep: '#0E1726',
  forest: '#1F3328',
  forestLight: '#2A4536',
  soil: '#5A432F',
  soilDark: '#3F2F21',
  amber: '#F2B45C',
  amberSoft: '#F6CE8D',
  amberDeep: '#9E6222',
  cream: '#F5EAD2',
  danger: '#D9483B',
  health: '#68B86A',
  stamina: '#F2B45C',
  village: '#62B3D1',
} as const;

export const WORLD_HALF_W = 24;
export const WORLD_HALF_H = 26;
export const PLAY_MIN_X = -17.5;
export const PLAY_MAX_X = 17.5;
export const PLAY_MIN_Z = -20;
export const PLAY_MAX_Z = 20;

export const BALAI_POS = { x: 0, z: -13.2 };
export const BALAI_RADIUS = 3.2;

export const SWAMP_EXIT_POS = { x: 0, z: -14.2 };
export const SWAMP_EXIT_RADIUS = 3.0;

export const MAX_TRAPS = 2;
export const VILLAGER_TOTAL = 3;
export const VILLAGE_FAIL_THRESHOLD = 40;
export const SWAMP_FISH_GOAL = 6;
export const SWAMP_WATER_GOAL = 3;

export const ATTACK_COOLDOWN_SEC = 0.46;
export const DASH_COOLDOWN_SEC = 0.52;
export const PARRY_COOLDOWN_SEC = 1.65;
export const PARRY_ACTIVE_SEC = 0.48;
export const PARRY_STAMINA_COST = 16;
export const TRAP_COOLDOWN_SEC = 1.1;
export const TRAP_STAMINA_COST = 32;
export const DASH_STAMINA_COST = 26;

export type ScreenMode =
  | 'loading'
  | 'intro'
  | 'title'
  | 'dialogue'
  | 'playing'
  | 'paused'
  | 'bonus_chase'
  | 'victory'
  | 'defeat';

export type LevelId = 'cimari' | 'rancabala';

export type ChapterPhase = 'rescue' | 'boss' | 'gather' | 'escape';

export type RhinoMode = 'roam' | 'patrol' | 'aim' | 'charge' | 'rest' | 'stun';

export type BuildingKind = 'balai' | 'rumah' | 'lumbung';

export type VillagerKind = 'ibu' | 'bapak' | 'anak';

export type VillagerStatus = 'waiting' | 'following' | 'rescued';

export type CameraViewMode = 'dekat' | 'normal' | 'jauh';

export type JoystickMode = 'tetap' | 'mengikuti';

export type GraphicsQuality = 'ringan' | 'seimbang' | 'tinggi';

export type NearbyActionKind = 'none' | 'fish' | 'water' | 'villager' | 'exit';

export interface PlayerState {
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  dashTimer: number;
  dashCooldown: number;
  attackCooldown: number;
  attackActiveTimer: number;
  attackHitApplied: boolean;
  parryTimer: number;
  parryCooldown: number;
  trapCooldown: number;
  hurtTimer: number;
  invulnTimer: number;
  distanceWalked: number;
  squashX: number;
  squashY: number;
  facingLeft: boolean;
  inMud: boolean;
  inReeds: boolean;
}

export interface RhinoState {
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  mode: RhinoMode;
  timer: number;
  hitPlayerThisCharge: boolean;
  facingLeft: boolean;
  flashTimer: number;
  distanceWalked: number;
  phaseAngry: boolean;
  enrageTriggered: boolean;
  targetHouseId: string | null;
  chargeHitHouse: boolean;
  patrolIndex: number;
  alerted: boolean;
}

export interface BuildingState {
  id: string;
  kind: BuildingKind;
  name: string;
  x: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  flashTimer: number;
  shakeTimer: number;
  destructible: boolean;
}

export interface VillagerState {
  id: string;
  kind: VillagerKind;
  name: string;
  speed: number;
  x: number;
  z: number;
  status: VillagerStatus;
  wavePhase: number;
  facingLeft: boolean;
}

export interface TrapState {
  id: number;
  x: number;
  z: number;
  armTimer: number;
  lifeTimer: number;
}

export interface FishSpotState {
  id: string;
  x: number;
  z: number;
  caught: boolean;
  ripplePhase: number;
}

export interface WaterSpringState {
  id: string;
  name: string;
  x: number;
  z: number;
  filled: boolean;
}

export interface MudPatchState {
  x: number;
  z: number;
  rx: number;
  rz: number;
}

export interface ReedPatchState {
  x: number;
  z: number;
  radius: number;
}

export interface SwampState {
  fishSpots: FishSpotState[];
  springs: WaterSpringState[];
  mudPatches: MudPatchState[];
  reedPatches: ReedPatchState[];
  fishCaught: number;
  fishGoal: number;
  waterFilled: number;
  waterGoal: number;
  exitUnlocked: boolean;
}

export interface PropState {
  kind: 'lamp' | 'fence' | 'bamboo';
  x: number;
  z: number;
  scale: number;
  flip: boolean;
  rotY?: number;
}

export type GameEventKind =
  | 'attack_swing'
  | 'attack_hit'
  | 'attack_heavy'
  | 'parry_start'
  | 'parry_block'
  | 'dash'
  | 'trap_place'
  | 'trap_snap'
  | 'player_hurt'
  | 'rhino_aim'
  | 'rhino_charge'
  | 'rhino_enrage'
  | 'house_hit'
  | 'villager_follow'
  | 'villager_rescue'
  | 'phase_boss'
  | 'fish_start'
  | 'fish_catch'
  | 'fish_miss'
  | 'water_fill'
  | 'exit_unlock'
  | 'victory'
  | 'defeat'
  | 'callout';

export interface GameEvent {
  kind: GameEventKind;
  x: number;
  z: number;
  text?: string;
  amount?: number;
}

export interface SimulationState {
  levelId: LevelId;
  phase: ChapterPhase;
  elapsedTime: number;
  hitstopTimer: number;
  trauma: number;
  villageIntegrity: number;
  rescuedCount: number;
  trapsUsed: number;
  hitsLanded: number;
  damageTaken: number;
  parriesLanded: number;
  player: PlayerState;
  rhino: RhinoState;
  buildings: BuildingState[];
  villagers: VillagerState[];
  traps: TrapState[];
  swamp: SwampState | null;
  nearbyAction: {
    kind: NearbyActionKind;
    id: string;
    label: string;
  };
  nextTrapId: number;
  calloutText: string;
  calloutTimer: number;
  outcome: 'none' | 'victory' | 'defeat';
  defeatReason: string;
  endDelayTimer: number;
  events: GameEvent[];
}

export interface InputState {
  moveX: number;
  moveZ: number;
  attackPressed: boolean;
  dashPressed: boolean;
  trapPressed: boolean;
  parryPressed?: boolean;
  actionPressed?: boolean;
}

export interface GameSettings {
  cameraView: CameraViewMode;
  buttonScale: number;
  buttonOpacity: number;
  joystickMode: JoystickMode;
  joystickSensitivity: number;
  leftHanded: boolean;
  vibrationEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  musicVolume: number;
  sfxVolume: number;
}

export interface CampaignProgress {
  unlockedCount: number;
  completedIds: LevelId[];
  lastSelectedLevelId: LevelId;
}

export interface SaveSnapshot {
  version: number;
  savedAt: number;
  sim: Omit<SimulationState, 'events'>;
}

export interface HudSnapshot {
  levelId: LevelId;
  levelName: string;
  phase: ChapterPhase;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  villageIntegrity: number;
  rhinoHp: number;
  rhinoMaxHp: number;
  rhinoMode: RhinoMode;
  rescuedCount: number;
  totalVillagers: number;
  followingCount: number;
  fishCaught: number;
  fishGoal: number;
  waterFilled: number;
  waterGoal: number;
  exitUnlocked: boolean;
  inMud: boolean;
  inReeds: boolean;
  parryActive: boolean;
  nearbyAction: {
    kind: NearbyActionKind;
    id: string;
    label: string;
  };
  trapCount: number;
  maxTraps: number;
  attackReady: boolean;
  dashReady: boolean;
  trapReady: boolean;
  parryReady: boolean;
  attackCdRatio: number;
  dashCdRatio: number;
  trapCdRatio: number;
  parryCdRatio: number;
  attackCdLeft: number;
  dashCdLeft: number;
  trapCdLeft: number;
  parryCdLeft: number;
  elapsedTime: number;
  hitsLanded: number;
  damageTaken: number;
  calloutText: string;
  defeatReason: string;
  activeGraphicsQuality?: GraphicsQuality;
  rhinoOffscreen?: {
    visible: boolean;
    xPct: number;
    yPct: number;
    angleDeg: number;
  };
  minimap: {
    player: { x: number; z: number };
    rhino: { x: number; z: number; mode: RhinoMode };
    balai: { x: number; z: number };
    villagers: Array<{ x: number; z: number; status: VillagerStatus; kind: VillagerKind }>;
    houses: Array<{ x: number; z: number; hp: number; maxHp: number; kind: BuildingKind }>;
    traps: Array<{ x: number; z: number }>;
    fishSpots: Array<{ x: number; z: number; caught: boolean }>;
    springs: Array<{ x: number; z: number; filled: boolean }>;
    mudPatches: Array<{ x: number; z: number; rx: number; rz: number }>;
    exitUnlocked: boolean;
  };
}
