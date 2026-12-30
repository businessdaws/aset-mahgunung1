import { getLevelById } from './levels';
import {
  ATTACK_COOLDOWN_SEC,
  BALAI_POS,
  BALAI_RADIUS,
  DASH_COOLDOWN_SEC,
  DASH_STAMINA_COST,
  MAX_TRAPS,
  PARRY_ACTIVE_SEC,
  PARRY_COOLDOWN_SEC,
  PARRY_STAMINA_COST,
  PLAY_MAX_X,
  PLAY_MAX_Z,
  PLAY_MIN_X,
  PLAY_MIN_Z,
  SWAMP_EXIT_POS,
  SWAMP_EXIT_RADIUS,
  SWAMP_FISH_GOAL,
  SWAMP_WATER_GOAL,
  TRAP_COOLDOWN_SEC,
  TRAP_STAMINA_COST,
  VILLAGE_FAIL_THRESHOLD,
  VILLAGER_TOTAL,
  type BuildingState,
  type ChapterPhase,
  type HudSnapshot,
  type InputState,
  type LevelId,
  type PropState,
  type SimulationState,
  type SwampState,
  type VillagerState,
} from './types';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function distXZ(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

export const SWAMP_PATROL_WAYPOINTS: Array<{ x: number; z: number }> = [
  { x: -7.5, z: -2.0 },
  { x: 7.5, z: -3.2 },
  { x: 8.2, z: 7.2 },
  { x: -6.8, z: 8.6 },
];

export function createVillageBuildings(): BuildingState[] {
  return [
    {
      id: 'balai',
      kind: 'balai',
      name: 'Balai Kampung',
      x: BALAI_POS.x,
      z: BALAI_POS.z,
      radius: 2.35,
      hp: 99,
      maxHp: 99,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: false,
    },
    {
      id: 'rumah-barat-laut',
      kind: 'rumah',
      name: 'Rumah Panggung Barat',
      x: -10.5,
      z: -6.2,
      radius: 2.15,
      hp: 3,
      maxHp: 3,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: true,
    },
    {
      id: 'rumah-timur-laut',
      kind: 'rumah',
      name: 'Rumah Panggung Timur',
      x: 10.6,
      z: -5.4,
      radius: 2.15,
      hp: 3,
      maxHp: 3,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: true,
    },
    {
      id: 'rumah-barat-daya',
      kind: 'rumah',
      name: 'Rumah Panggung Selatan',
      x: -9.8,
      z: 9.8,
      radius: 2.15,
      hp: 3,
      maxHp: 3,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: true,
    },
    {
      id: 'lumbung-timur',
      kind: 'lumbung',
      name: 'Lumbung Padi',
      x: 10.8,
      z: 8.8,
      radius: 1.75,
      hp: 2,
      maxHp: 2,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: true,
    },
    {
      id: 'lumbung-barat',
      kind: 'lumbung',
      name: 'Lumbung Barat',
      x: -12.6,
      z: 2.2,
      radius: 1.7,
      hp: 2,
      maxHp: 2,
      flashTimer: 0,
      shakeTimer: 0,
      destructible: true,
    },
  ];
}

export function createInitialVillagers(): VillagerState[] {
  return [
    {
      id: 'w1',
      kind: 'ibu',
      name: 'Ibu Sari',
      speed: 5.0,
      x: -7.2,
      z: -1.8,
      status: 'waiting',
      wavePhase: 0.2,
      facingLeft: false,
    },
    {
      id: 'w2',
      kind: 'bapak',
      name: 'Bapak Ujang',
      speed: 4.15,
      x: 7.8,
      z: 3.4,
      status: 'waiting',
      wavePhase: 1.9,
      facingLeft: true,
    },
    {
      id: 'w3',
      kind: 'anak',
      name: 'Anak Lilis',
      speed: 6.7,
      x: -1.2,
      z: 13.8,
      status: 'waiting',
      wavePhase: 3.5,
      facingLeft: false,
    },
  ];
}

export function createInitialSwampState(): SwampState {
  return {
    fishSpots: [
      { id: 'fish-1', x: -9.8, z: -5.4, caught: false, ripplePhase: 0.2 },
      { id: 'fish-2', x: -11.2, z: 2.8, caught: false, ripplePhase: 1.1 },
      { id: 'fish-3', x: -7.8, z: 12.2, caught: false, ripplePhase: 2.4 },
      { id: 'fish-4', x: 9.6, z: -5.0, caught: false, ripplePhase: 3.1 },
      { id: 'fish-5', x: 11.0, z: 3.6, caught: false, ripplePhase: 4.2 },
      { id: 'fish-6', x: 8.2, z: 12.4, caught: false, ripplePhase: 5.0 },
    ],
    springs: [
      { id: 'spring-1', name: 'Mata Air Barat', x: -13.2, z: -10.8, filled: false },
      { id: 'spring-2', name: 'Mata Air Timur', x: 13.4, z: -9.6, filled: false },
      { id: 'spring-3', name: 'Mata Air Selatan', x: 0.0, z: 14.8, filled: false },
    ],
    mudPatches: [
      { x: -3.2, z: -2.6, rx: 3.6, rz: 2.5 },
      { x: 4.4, z: 1.8, rx: 3.8, rz: 2.6 },
      { x: -3.8, z: 8.4, rx: 3.4, rz: 2.4 },
      { x: 3.6, z: -9.2, rx: 3.2, rz: 2.1 },
    ],
    reedPatches: [
      { x: -5.8, z: -9.6, radius: 2.7 },
      { x: 6.2, z: -7.8, radius: 2.6 },
      { x: -1.4, z: 3.6, radius: 2.6 },
      { x: 5.4, z: 9.8, radius: 2.7 },
      { x: -6.4, z: 4.2, radius: 2.4 },
    ],
    fishCaught: 0,
    fishGoal: SWAMP_FISH_GOAL,
    waterFilled: 0,
    waterGoal: SWAMP_WATER_GOAL,
    exitUnlocked: false,
  };
}

export function createVillageProps(): PropState[] {
  const props: PropState[] = [
    // Oil lamps placed cleanly along the edges of the main village road
    { kind: 'lamp', x: -3.25, z: -10.2, scale: 0.98, flip: false },
    { kind: 'lamp', x: 3.25, z: -10.2, scale: 0.98, flip: true },
    { kind: 'lamp', x: -3.35, z: -0.6, scale: 0.95, flip: false },
    { kind: 'lamp', x: 3.35, z: 1.8, scale: 0.95, flip: true },
    { kind: 'lamp', x: -3.3, z: 10.2, scale: 0.94, flip: false },
    { kind: 'lamp', x: 3.3, z: 10.8, scale: 0.94, flip: true },

    // Wooden perimeter fences framing the village cleanly (southern center kept open!)
    { kind: 'fence', x: -8.5, z: -15.6, scale: 1.05, flip: false },
    { kind: 'fence', x: 8.5, z: -15.6, scale: 1.05, flip: true },
    { kind: 'fence', x: -16.2, z: -11.5, scale: 1.0, flip: false },
    { kind: 'fence', x: 16.2, z: -11.5, scale: 1.0, flip: true },
    { kind: 'fence', x: -15.2, z: 16.8, scale: 1.0, flip: false },
    { kind: 'fence', x: 15.2, z: 16.8, scale: 1.0, flip: true },
  ];

  // Dense bamboo grove bordering outer hills (no tall clumps blocking southern camera center!)
  const bambooRing: Array<[number, number, number]> = [
    [-19.5, -18.5, 1.35], [-14.2, -20.5, 1.2], [-9.2, -21.2, 1.3], [-4.5, -21.8, 1.2],
    [4.6, -21.8, 1.25], [9.8, -21.2, 1.3], [14.8, -20.4, 1.2], [19.8, -18.2, 1.4],
    [-20.4, -12.5, 1.3], [-21.2, -6.4, 1.25], [-21.0, 0.4, 1.35], [-20.8, 7.2, 1.25],
    [-20.2, 14.2, 1.3], [-18.8, 20.4, 1.3],
    [20.4, -12.2, 1.25], [21.0, -5.8, 1.3], [21.4, 1.2, 1.3], [20.6, 8.2, 1.25],
    [20.2, 14.8, 1.35], [18.8, 20.4, 1.3],
    // Small scenic clumps near inner flanks
    [-15.6, -2.8, 0.88], [15.6, 2.2, 0.9], [15.8, -10.0, 0.86], [-15.4, 12.2, 0.86],
  ];

  bambooRing.forEach(([x, z, scale], idx) => {
    props.push({
      kind: 'bamboo',
      x,
      z,
      scale,
      flip: idx % 2 === 1,
    });
  });

  return props;
}

export function createInitialSimulation(levelId: LevelId = 'cimari'): SimulationState {
  const level = getLevelById(levelId);
  const isSwamp = level.mode === 'swamp_gather';

  return {
    levelId: level.id,
    phase: isSwamp ? 'gather' : 'rescue',
    elapsedTime: 0,
    hitstopTimer: 0,
    trauma: 0,
    villageIntegrity: 100,
    rescuedCount: 0,
    trapsUsed: 0,
    hitsLanded: 0,
    damageTaken: 0,
    parriesLanded: 0,
    player: {
      x: 0,
      z: isSwamp ? -8.6 : 3.4,
      dirX: 0,
      dirZ: isSwamp ? 1 : -1,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      maxStamina: 100,
      dashTimer: 0,
      dashCooldown: 0,
      attackCooldown: 0,
      attackActiveTimer: 0,
      attackHitApplied: false,
      parryTimer: 0,
      parryCooldown: 0,
      trapCooldown: 0,
      hurtTimer: 0,
      invulnTimer: 0,
      distanceWalked: 0,
      squashX: 1,
      squashY: 1,
      facingLeft: false,
      inMud: false,
      inReeds: false,
    },
    rhino: {
      x: isSwamp ? 6.8 : 6.4,
      z: isSwamp ? 2.4 : -6.2,
      vx: -0.62,
      vz: 0.78,
      hp: level.rhinoMaxHp,
      maxHp: level.rhinoMaxHp,
      mode: isSwamp ? 'patrol' : 'aim',
      timer: isSwamp ? 0.5 : 2.3,
      hitPlayerThisCharge: false,
      facingLeft: true,
      flashTimer: 0,
      distanceWalked: 0,
      phaseAngry: false,
      enrageTriggered: false,
      targetHouseId: null,
      chargeHitHouse: false,
      patrolIndex: 0,
      alerted: false,
    },
    buildings: isSwamp ? [] : createVillageBuildings(),
    villagers: isSwamp ? [] : createInitialVillagers(),
    traps: [],
    swamp: isSwamp ? createInitialSwampState() : null,
    nearbyAction: { kind: 'none', id: '', label: '' },
    nextTrapId: 1,
    calloutText: isSwamp
      ? 'Tangkap 6 ikan & isi 3 wadah air di Rawa Rancabala!'
      : 'Antar 3 warga (Ibu, Bapak, Anak) ke Balai Kampung!',
    calloutTimer: 2.0,
    outcome: 'none',
    defeatReason: '',
    endDelayTimer: 0,
    events: [],
  };
}

export function isPointInMud(x: number, z: number, swamp: SwampState | null): boolean {
  if (!swamp) return false;
  for (const m of swamp.mudPatches) {
    const nx = (x - m.x) / m.rx;
    const nz = (z - m.z) / m.rz;
    if (nx * nx + nz * nz <= 1.0) return true;
  }
  return false;
}

export function isPointInReeds(x: number, z: number, swamp: SwampState | null): boolean {
  if (!swamp) return false;
  for (const r of swamp.reedPatches) {
    if (distXZ(x, z, r.x, r.z) <= r.radius) return true;
  }
  return false;
}

export function completeFishingAttempt(
  sim: SimulationState,
  fishSpotId: string,
  success: boolean,
): boolean {
  const swamp = sim.swamp;
  if (!swamp) return false;
  const spot = swamp.fishSpots.find((f) => f.id === fishSpotId && !f.caught);
  if (!spot) return false;

  if (!success) {
    sim.calloutText = 'Ikan lepas! Coba ketuk tepat di zona emas.';
    sim.calloutTimer = 2.0;
    sim.events.push({ kind: 'fish_miss', x: spot.x, z: spot.z });
    return false;
  }

  spot.caught = true;
  swamp.fishCaught += 1;
  sim.player.hp = Math.min(sim.player.maxHp, sim.player.hp + 18);
  sim.player.stamina = Math.min(sim.player.maxStamina, sim.player.stamina + 25);
  sim.events.push({ kind: 'fish_catch', x: spot.x, z: spot.z, amount: 18 });

  if (!swamp.exitUnlocked && swamp.fishCaught >= swamp.fishGoal && swamp.waterFilled >= swamp.waterGoal) {
    swamp.exitUnlocked = true;
    sim.phase = 'escape';
    sim.calloutText = 'Bekal cukup! Pulang lewat dermaga utara!';
    sim.calloutTimer = 2.0;
    sim.events.push({ kind: 'exit_unlock', x: SWAMP_EXIT_POS.x, z: SWAMP_EXIT_POS.z });
  } else {
    sim.calloutText = `Ikan tertangkap (${swamp.fishCaught}/${swamp.fishGoal}) · +18 Nyawa!`;
    sim.calloutTimer = 2.0;
  }
  return true;
}

export function pushOutOfBuildings(
  x: number,
  z: number,
  entityRadius: number,
  buildings: BuildingState[],
): { x: number; z: number; hitBuilding: BuildingState | null } {
  let rx = x;
  let rz = z;
  let hitBuilding: BuildingState | null = null;

  for (const b of buildings) {
    if (b.destructible && b.hp <= 0) continue;
    const dx = rx - b.x;
    const dz = rz - b.z;
    const minDist = entityRadius + b.radius;
    const d = Math.hypot(dx, dz);
    if (d < minDist) {
      if (!hitBuilding) hitBuilding = b;
      const nx = d > 0.0001 ? dx / d : 0;
      const nz = d > 0.0001 ? dz / d : 1;
      rx = b.x + nx * minDist;
      rz = b.z + nz * minDist;
    }
  }

  return {
    x: clamp(rx, PLAY_MIN_X, PLAY_MAX_X),
    z: clamp(rz, PLAY_MIN_Z, PLAY_MAX_Z),
    hitBuilding,
  };
}

export function getRhinoChargeSpeed(
  rhinoHp: number,
  rhinoMaxHp: number,
  phase: ChapterPhase,
  speedMult = 1.0,
): number {
  const missingRatio = clamp(1 - rhinoHp / rhinoMaxHp, 0, 1);
  const phaseBonus = phase === 'boss' ? 1.8 : 0;
  return (11.8 + missingRatio * 6.4 + phaseBonus) * speedMult;
}

export function getAttackDamage(rhinoMode: SimulationState['rhino']['mode']): number {
  if (rhinoMode === 'stun') return 18;
  if (rhinoMode === 'rest') return 13;
  return 8;
}

export function getAimDuration(rhinoHp: number, rhinoMaxHp: number): number {
  const ratio = clamp(rhinoHp / rhinoMaxHp, 0, 1);
  return 0.92 + ratio * 0.62;
}

function updateNearbyAction(sim: SimulationState): void {
  const p = sim.player;
  if (sim.swamp) {
    if (sim.swamp.exitUnlocked && distXZ(p.x, p.z, SWAMP_EXIT_POS.x, SWAMP_EXIT_POS.z) < SWAMP_EXIT_RADIUS + 1.4) {
      sim.nearbyAction = { kind: 'exit', id: 'exit', label: 'Pulang' };
      return;
    }
    let bestFish: { id: string; d: number } | null = null;
    for (const f of sim.swamp.fishSpots) {
      if (f.caught) continue;
      const d = distXZ(p.x, p.z, f.x, f.z);
      if (d < 3.4 && (!bestFish || d < bestFish.d)) bestFish = { id: f.id, d };
    }
    if (bestFish) {
      sim.nearbyAction = { kind: 'fish', id: bestFish.id, label: 'Pancing' };
      return;
    }
    let bestSpring: { id: string; d: number } | null = null;
    for (const s of sim.swamp.springs) {
      if (s.filled) continue;
      const d = distXZ(p.x, p.z, s.x, s.z);
      if (d < 3.1 && (!bestSpring || d < bestSpring.d)) bestSpring = { id: s.id, d };
    }
    if (bestSpring) {
      sim.nearbyAction = { kind: 'water', id: bestSpring.id, label: 'Isi Air' };
      return;
    }
    sim.nearbyAction = { kind: 'none', id: '', label: '' };
    return;
  }

  let bestVillager: { id: string; d: number } | null = null;
  for (const v of sim.villagers) {
    if (v.status !== 'waiting') continue;
    const d = distXZ(p.x, p.z, v.x, v.z);
    if (d < 4.2 && (!bestVillager || d < bestVillager.d)) bestVillager = { id: v.id, d };
  }
  if (bestVillager) {
    sim.nearbyAction = { kind: 'villager', id: bestVillager.id, label: 'Ajak' };
  } else {
    sim.nearbyAction = { kind: 'none', id: '', label: '' };
  }
}

export function stepSimulation(sim: SimulationState, input: InputState, rawDt: number): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  sim.events.length = 0;

  if (sim.outcome !== 'none') {
    sim.trauma = Math.max(0, sim.trauma - dt * 1.8);
    if (sim.endDelayTimer > 0) sim.endDelayTimer = Math.max(0, sim.endDelayTimer - dt);
    return;
  }

  const level = getLevelById(sim.levelId);
  const isSwamp = sim.swamp !== null;

  // Decay visual timers even during hitstop so flashes/shake feel crisp
  sim.trauma = Math.max(0, sim.trauma - dt * 2.2);
  sim.player.hurtTimer = Math.max(0, sim.player.hurtTimer - dt);
  sim.player.invulnTimer = Math.max(0, sim.player.invulnTimer - dt);
  sim.rhino.flashTimer = Math.max(0, sim.rhino.flashTimer - dt);
  for (const b of sim.buildings) {
    b.flashTimer = Math.max(0, b.flashTimer - dt);
    b.shakeTimer = Math.max(0, b.shakeTimer - dt);
  }
  if (sim.calloutTimer > 0) {
    sim.calloutTimer = Math.max(0, sim.calloutTimer - dt);
    if (sim.calloutTimer === 0) sim.calloutText = '';
  }

  // Hitstop freezes simulation physics briefly on heavy impact
  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return;
  }

  sim.elapsedTime += dt;
  const p = sim.player;
  const r = sim.rhino;

  // Recover squash & stretch smoothly
  const squashAlpha = 1 - Math.exp(-12 * dt);
  p.squashX += (1 - p.squashX) * squashAlpha;
  p.squashY += (1 - p.squashY) * squashAlpha;

  // Cooldowns & stamina regen
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.parryCooldown = Math.max(0, p.parryCooldown - dt);
  p.parryTimer = Math.max(0, p.parryTimer - dt);
  p.trapCooldown = Math.max(0, p.trapCooldown - dt);
  p.dashTimer = Math.max(0, p.dashTimer - dt);
  p.attackActiveTimer = Math.max(0, p.attackActiveTimer - dt);
  p.stamina = Math.min(p.maxStamina, p.stamina + (p.dashTimer > 0 ? 4 : 21) * dt);

  // Swamp terrain modifiers (mud slows, reeds hide)
  p.inMud = isPointInMud(p.x, p.z, sim.swamp);
  p.inReeds = isPointInReeds(p.x, p.z, sim.swamp);

  // Input normalization
  const moveMag = Math.hypot(input.moveX, input.moveZ);
  let mx = 0;
  let mz = 0;
  if (moveMag > 0.08) {
    const scale = moveMag > 1 ? 1 / moveMag : 1;
    mx = input.moveX * scale;
    mz = input.moveZ * scale;
    const norm = Math.hypot(mx, mz) || 1;
    p.dirX = mx / norm;
    p.dirZ = mz / norm;
    if (Math.abs(mx) > 0.12) p.facingLeft = mx < 0;
  }

  // One-shot actions: Dash (Hindar)
  if (
    input.dashPressed &&
    p.dashTimer <= 0 &&
    p.dashCooldown <= 0 &&
    p.stamina >= DASH_STAMINA_COST
  ) {
    p.stamina -= DASH_STAMINA_COST;
    p.dashTimer = 0.24;
    p.dashCooldown = DASH_COOLDOWN_SEC;
    p.invulnTimer = Math.max(p.invulnTimer, 0.3);
    p.squashX = 1.24;
    p.squashY = 0.8;
    sim.events.push({ kind: 'dash', x: p.x, z: p.z });
  }

  // One-shot action: Trap (Jebakan, max 2 active)
  if (
    input.trapPressed &&
    p.trapCooldown <= 0 &&
    p.stamina >= TRAP_STAMINA_COST &&
    sim.traps.length < MAX_TRAPS
  ) {
    p.stamina -= TRAP_STAMINA_COST;
    p.trapCooldown = TRAP_COOLDOWN_SEC;
    const tx = clamp(p.x + p.dirX * 1.35, PLAY_MIN_X + 1.2, PLAY_MAX_X - 1.2);
    const tz = clamp(p.z + p.dirZ * 1.35, PLAY_MIN_Z + 1.2, PLAY_MAX_Z - 1.2);
    sim.traps.push({
      id: sim.nextTrapId++,
      x: tx,
      z: tz,
      armTimer: 0.25,
      lifeTimer: 26,
    });
    sim.trapsUsed += 1;
    p.squashX = 1.15;
    p.squashY = 0.86;
    sim.events.push({ kind: 'trap_place', x: tx, z: tz });
  }

  // One-shot action: Bamboo Parry (Tangkis)
  if (
    input.parryPressed &&
    p.parryTimer <= 0 &&
    p.parryCooldown <= 0 &&
    p.stamina >= PARRY_STAMINA_COST
  ) {
    p.stamina -= PARRY_STAMINA_COST;
    p.parryTimer = PARRY_ACTIVE_SEC;
    p.parryCooldown = PARRY_COOLDOWN_SEC;
    p.squashX = 0.92;
    p.squashY = 1.1;
    sim.events.push({ kind: 'parry_start', x: p.x, z: p.z });
  }

  // One-shot action: Bamboo Thrust (Tusuk)
  let madeNoise = p.dashTimer > 0;
  if (input.attackPressed && p.attackCooldown <= 0) {
    p.attackCooldown = ATTACK_COOLDOWN_SEC;
    p.attackActiveTimer = 0.2;
    p.attackHitApplied = false;
    p.squashX = 1.18;
    p.squashY = 0.88;
    madeNoise = true;
    sim.events.push({ kind: 'attack_swing', x: p.x, z: p.z });
  }

  // Move player (mud slows normal walking to 58%, dash still escapes!)
  const mudFactor = p.inMud && p.dashTimer <= 0 ? 0.58 : 1.0;
  const speed = p.dashTimer > 0 ? 15.8 : moveMag > 0.08 ? 6.6 * mudFactor * Math.min(1, moveMag) : 0;
  const moveDirX = p.dashTimer > 0 ? p.dirX : mx;
  const moveDirZ = p.dashTimer > 0 ? p.dirZ : mz;
  const prevPx = p.x;
  const prevPz = p.z;

  const resolvedPlayer = pushOutOfBuildings(
    p.x + moveDirX * speed * dt,
    p.z + moveDirZ * speed * dt,
    0.68,
    sim.buildings,
  );
  p.x = resolvedPlayer.x;
  p.z = resolvedPlayer.z;
  p.distanceWalked += Math.hypot(p.x - prevPx, p.z - prevPz);

  // Refresh nearby contextual action (Aksi / E)
  updateNearbyAction(sim);

  // Handle contextual Action button (E / Aksi)
  if (input.actionPressed && sim.nearbyAction.kind !== 'none') {
    if (sim.nearbyAction.kind === 'fish' && sim.swamp) {
      const spot = sim.swamp.fishSpots.find((f) => f.id === sim.nearbyAction.id && !f.caught);
      if (spot) {
        sim.events.push({ kind: 'fish_start', x: spot.x, z: spot.z, text: spot.id });
      }
    } else if (sim.nearbyAction.kind === 'water' && sim.swamp) {
      const spring = sim.swamp.springs.find((s) => s.id === sim.nearbyAction.id && !s.filled);
      if (spring) {
        spring.filled = true;
        sim.swamp.waterFilled += 1;
        p.stamina = Math.min(p.maxStamina, p.stamina + 20);
        sim.events.push({ kind: 'water_fill', x: spring.x, z: spring.z, text: spring.name });
        if (
          !sim.swamp.exitUnlocked &&
          sim.swamp.fishCaught >= sim.swamp.fishGoal &&
          sim.swamp.waterFilled >= sim.swamp.waterGoal
        ) {
          sim.swamp.exitUnlocked = true;
          sim.phase = 'escape';
          sim.calloutText = 'Bekal cukup! Pulang lewat dermaga utara!';
          sim.calloutTimer = 2.0;
          sim.events.push({ kind: 'exit_unlock', x: SWAMP_EXIT_POS.x, z: SWAMP_EXIT_POS.z });
        } else {
          sim.calloutText = `${spring.name} terisi (${sim.swamp.waterFilled}/${sim.swamp.waterGoal})`;
          sim.calloutTimer = 2.0;
        }
      }
    } else if (sim.nearbyAction.kind === 'villager') {
      const v = sim.villagers.find((item) => item.id === sim.nearbyAction.id && item.status === 'waiting');
      if (v) {
        v.status = 'following';
        sim.calloutText = `${v.name} mengikuti Eyang! Bawa ke Balai Kampung.`;
        sim.calloutTimer = 2.0;
        sim.events.push({ kind: 'villager_follow', x: v.x, z: v.z, text: v.name });
      }
    } else if (sim.nearbyAction.kind === 'exit' && sim.swamp?.exitUnlocked) {
      sim.outcome = 'victory';
      sim.endDelayTimer = 0.55;
      sim.calloutText = 'Bekal aman dibawa pulang dari Rawa Rancabala!';
      sim.calloutTimer = 2.0;
      sim.events.push({ kind: 'victory', x: p.x, z: p.z });
      return;
    }
    updateNearbyAction(sim);
  }

  // Resolve bamboo thrust hit window
  if (p.attackActiveTimer > 0 && !p.attackHitApplied) {
    const tipX = p.x + p.dirX * 1.65;
    const tipZ = p.z + p.dirZ * 1.65;
    const dRhino = Math.min(distXZ(p.x, p.z, r.x, r.z), distXZ(tipX, tipZ, r.x, r.z));
    if (dRhino < 2.85 && r.mode !== 'charge') {
      p.attackHitApplied = true;
      const dmg = getAttackDamage(r.mode);
      // In rescue phase, rhino resists falling below 35%; in swamp gather phase, hits stun/discourage it
      const minHp = sim.phase === 'rescue' || isSwamp ? Math.ceil(r.maxHp * 0.35) : 0;
      r.hp = Math.max(minHp, r.hp - dmg);
      r.flashTimer = 0.1;
      sim.hitsLanded += 1;
      const isHeavy = r.mode === 'stun';
      sim.hitstopTimer = isHeavy ? 0.055 : 0.032;
      sim.trauma = Math.min(1, sim.trauma + (isHeavy ? 0.45 : 0.25));
      sim.events.push({
        kind: isHeavy ? 'attack_heavy' : 'attack_hit',
        x: r.x,
        z: r.z,
        amount: dmg,
      });
      if (sim.phase === 'rescue' && r.hp <= Math.ceil(r.maxHp * 0.35) && dmg > 0) {
        sim.calloutText = 'Selamatkan semua warga agar badak bisa ditenangkan!';
        sim.calloutTimer = 2.0;
      } else if (isSwamp && r.mode === 'patrol') {
        r.mode = 'aim';
        r.timer = 1.05;
        r.alerted = true;
      }
    }
  }

  // Update traps
  for (let i = sim.traps.length - 1; i >= 0; i -= 1) {
    const t = sim.traps[i];
    t.armTimer = Math.max(0, t.armTimer - dt);
    t.lifeTimer -= dt;
    if (t.lifeTimer <= 0) {
      sim.traps.splice(i, 1);
    }
  }

  // Update swamp ambient fish ripples & automatic exit dock trigger
  if (sim.swamp) {
    for (const f of sim.swamp.fishSpots) {
      if (!f.caught) f.ripplePhase += dt * 2.4;
    }
    if (
      sim.swamp.exitUnlocked &&
      distXZ(p.x, p.z, SWAMP_EXIT_POS.x, SWAMP_EXIT_POS.z) < SWAMP_EXIT_RADIUS
    ) {
      sim.outcome = 'victory';
      sim.endDelayTimer = 0.55;
      sim.calloutText = 'Bekal aman dibawa pulang dari Rawa Rancabala!';
      sim.calloutTimer = 2.0;
      sim.events.push({ kind: 'victory', x: p.x, z: p.z });
      return;
    }
  }

  // Update villagers (Level 1 rescue loop)
  let followingIndex = 0;
  for (const v of sim.villagers) {
    if (v.status === 'rescued') continue;
    v.wavePhase += dt * 4.2;

    if (v.status === 'waiting') {
      if (distXZ(p.x, p.z, v.x, v.z) < 2.65) {
        v.status = 'following';
        sim.calloutText = `${v.name} mengikuti Eyang! Bawa ke Balai Kampung.`;
        sim.calloutTimer = 2.0;
        sim.events.push({ kind: 'villager_follow', x: v.x, z: v.z, text: v.name });
      }
    }

    if (v.status === 'following') {
      const followOffset = 1.6 + followingIndex * 1.1;
      followingIndex += 1;
      const targetX = p.x - p.dirX * followOffset * 0.85;
      const targetZ = p.z - p.dirZ * followOffset * 0.85;
      const dx = targetX - v.x;
      const dz = targetZ - v.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.35) {
        // Distinct speed per villager (anak fastest, ibu medium, bapak steady)
        const vSpeed = d > 6.5 ? v.speed * 1.12 : v.speed;
        const step = Math.min(d, vSpeed * dt);
        const res = pushOutOfBuildings(v.x + (dx / d) * step, v.z + (dz / d) * step, 0.5, sim.buildings);
        v.x = res.x;
        v.z = res.z;
        if (Math.abs(dx) > 0.05) v.facingLeft = dx < 0;
      }

      if (distXZ(v.x, v.z, BALAI_POS.x, BALAI_POS.z) < BALAI_RADIUS + 0.9) {
        v.status = 'rescued';
        sim.rescuedCount += 1;
        p.stamina = Math.min(p.maxStamina, p.stamina + 25);
        p.hp = Math.min(p.maxHp, p.hp + 8);
        sim.events.push({ kind: 'villager_rescue', x: BALAI_POS.x, z: BALAI_POS.z, text: v.name });
        if (sim.rescuedCount >= VILLAGER_TOTAL && sim.phase === 'rescue') {
          sim.phase = 'boss';
          sim.calloutText = 'Semua warga selamat! Pancing badak ke jebakan dan tusuk!';
          sim.calloutTimer = 2.0;
          sim.trauma = Math.min(1, sim.trauma + 0.35);
          sim.events.push({ kind: 'phase_boss', x: r.x, z: r.z });
        } else {
          sim.calloutText = `${v.name} tiba di Balai (${sim.rescuedCount}/${VILLAGER_TOTAL})`;
          sim.calloutTimer = 2.0;
        }
      }
    }
  }

  // Enrage check below 50% rhino HP (Level 1 combat emphasis)
  if (!isSwamp && !r.enrageTriggered && r.hp <= r.maxHp * 0.5) {
    r.enrageTriggered = true;
    r.phaseAngry = true;
    sim.trauma = Math.min(1, sim.trauma + 0.55);
    sim.calloutText = 'Badak semakin mengamuk! Waspadai serudukan cepat!';
    sim.calloutTimer = 2.0;
    sim.events.push({ kind: 'rhino_enrage', x: r.x, z: r.z });
  }

  // Rhino AI state machine
  r.timer -= dt;
  if (r.mode === 'patrol') {
    const wp = SWAMP_PATROL_WAYPOINTS[r.patrolIndex % SWAMP_PATROL_WAYPOINTS.length];
    const dx = wp.x - r.x;
    const dz = wp.z - r.z;
    const dWp = Math.hypot(dx, dz);
    if (dWp < 1.1) {
      r.patrolIndex = (r.patrolIndex + 1) % SWAMP_PATROL_WAYPOINTS.length;
    } else {
      const patrolSpeed = 3.25 * level.rhinoSpeedMult;
      r.vx = dx / dWp;
      r.vz = dz / dWp;
      r.x = clamp(r.x + r.vx * patrolSpeed * dt, PLAY_MIN_X + 1.0, PLAY_MAX_X - 1.0);
      r.z = clamp(r.z + r.vz * patrolSpeed * dt, PLAY_MIN_Z + 1.0, PLAY_MAX_Z - 1.0);
      r.distanceWalked += patrolSpeed * dt;
      if (Math.abs(r.vx) > 0.08) r.facingLeft = r.vx < 0;
    }

    // Spot player if within sight radius (reeds hide Eyang; noise expands radius)
    const sightRadius = p.inReeds && !madeNoise ? 4.8 : madeNoise ? 11.2 : 8.5;
    if (distXZ(p.x, p.z, r.x, r.z) <= sightRadius) {
      r.mode = 'aim';
      r.timer = 1.25;
      r.alerted = true;
      sim.calloutText = 'Badak melihat Eyang! Hindar atau sembunyi di ilalang!';
      sim.calloutTimer = 2.0;
      sim.events.push({ kind: 'rhino_aim', x: r.x, z: r.z });
    }
  } else if (r.mode === 'aim') {
    if (r.timer > 0.34) {
      let tx = p.x;
      let tz = p.z;
      if (!isSwamp && r.targetHouseId) {
        const house = sim.buildings.find((b) => b.id === r.targetHouseId && b.hp > 0);
        if (house) {
          tx = house.x;
          tz = house.z;
        }
      }
      const dx = tx - r.x;
      const dz = tz - r.z;
      const d = Math.hypot(dx, dz) || 1;
      r.vx = dx / d;
      r.vz = dz / d;
      if (Math.abs(r.vx) > 0.08) r.facingLeft = r.vx < 0;
    }
    if (r.timer <= 0) {
      r.mode = 'charge';
      r.timer = r.phaseAngry ? 1.15 : 1.32;
      r.hitPlayerThisCharge = false;
      r.chargeHitHouse = false;
      sim.events.push({ kind: 'rhino_charge', x: r.x, z: r.z });
    }
  } else if (r.mode === 'charge') {
    const cSpeed = getRhinoChargeSpeed(r.hp, r.maxHp, sim.phase, level.rhinoSpeedMult);
    const prevRx = r.x;
    const prevRz = r.z;
    const nextRx = r.x + r.vx * cSpeed * dt;
    const nextRz = r.z + r.vz * cSpeed * dt;

    // Check trap collision
    const trapIdx = sim.traps.findIndex(
      (t) => t.armTimer <= 0 && distXZ(t.x, t.z, nextRx, nextRz) < 1.95,
    );
    if (trapIdx >= 0) {
      const trap = sim.traps[trapIdx];
      sim.traps.splice(trapIdx, 1);
      r.x = clamp(nextRx, PLAY_MIN_X + 0.8, PLAY_MAX_X - 0.8);
      r.z = clamp(nextRz, PLAY_MIN_Z + 0.8, PLAY_MAX_Z - 0.8);
      r.mode = 'stun';
      r.timer = r.phaseAngry ? 2.6 : 3.2;
      const minHp = sim.phase === 'rescue' || isSwamp ? Math.ceil(r.maxHp * 0.35) : 0;
      r.hp = Math.max(minHp, r.hp - 12);
      r.flashTimer = 0.16;
      sim.hitstopTimer = 0.065;
      sim.trauma = Math.min(1, sim.trauma + 0.65);
      sim.calloutText = isSwamp
        ? 'Badak terperangkap! Manfaatkan waktu untuk ambil bekal!'
        : 'Terperangkap! Segera Tusuk badak!';
      sim.calloutTimer = 2.0;
      sim.events.push({ kind: 'trap_snap', x: trap.x, z: trap.z, amount: 12 });
    } else {
      // Check building collisions
      const bRes = pushOutOfBuildings(nextRx, nextRz, 1.38, sim.buildings);
      r.x = bRes.x;
      r.z = bRes.z;
      r.distanceWalked += Math.hypot(r.x - prevRx, r.z - prevRz);

      if (bRes.hitBuilding && !r.chargeHitHouse) {
        r.chargeHitHouse = true;
        const b = bRes.hitBuilding;
        b.shakeTimer = 0.45;
        b.flashTimer = 0.14;
        if (b.destructible && b.hp > 0) {
          b.hp = Math.max(0, b.hp - 1);
          sim.villageIntegrity = Math.max(0, sim.villageIntegrity - 10);
          sim.hitstopTimer = 0.05;
          sim.trauma = Math.min(1, sim.trauma + 0.55);
          sim.calloutText = `${b.name} tertabrak! Keselamatan Kampung turun!`;
          sim.calloutTimer = 2.0;
          sim.events.push({ kind: 'house_hit', x: b.x, z: b.z, text: b.name });
        } else {
          sim.trauma = Math.min(1, sim.trauma + 0.38);
        }
        r.mode = 'rest';
        r.timer = r.phaseAngry ? 1.45 : 1.8;
      }

      // Check player hit (unless dodging / invulnerable / parrying!)
      if (!r.hitPlayerThisCharge && distXZ(p.x, p.z, r.x, r.z) < 2.25) {
        if (p.parryTimer > 0) {
          // Perfect bamboo parry deflects the rhino charge and briefly stuns it
          r.hitPlayerThisCharge = true;
          p.parryTimer = 0;
          p.invulnTimer = 0.65;
          p.stamina = Math.min(p.maxStamina, p.stamina + 14);
          sim.parriesLanded += 1;
          r.mode = 'stun';
          r.timer = 1.65;
          const minHp = sim.phase === 'rescue' || isSwamp ? Math.ceil(r.maxHp * 0.35) : 0;
          r.hp = Math.max(minHp, r.hp - 6);
          r.flashTimer = 0.16;
          sim.hitstopTimer = 0.07;
          sim.trauma = Math.min(1, sim.trauma + 0.52);
          sim.calloutText = 'Tangkisan tepat! Badak terhuyung!';
          sim.calloutTimer = 2.0;
          sim.events.push({ kind: 'parry_block', x: p.x, z: p.z, amount: 6 });
        } else if (p.invulnTimer <= 0 && distXZ(p.x, p.z, r.x, r.z) < 2.05) {
          r.hitPlayerThisCharge = true;
          const dmg = r.phaseAngry ? 26 : 22;
          p.hp = Math.max(0, p.hp - dmg);
          p.hurtTimer = 0.42;
          p.invulnTimer = 0.85;
          p.squashX = 1.28;
          p.squashY = 0.72;
          sim.damageTaken += dmg;
          sim.hitstopTimer = 0.06;
          sim.trauma = Math.min(1, sim.trauma + 0.65);
          const pushX = -r.vz;
          const pushZ = r.vx;
          const kb = pushOutOfBuildings(p.x + pushX * 1.4, p.z + pushZ * 1.4, 0.68, sim.buildings);
          p.x = kb.x;
          p.z = kb.z;
          sim.events.push({ kind: 'player_hurt', x: p.x, z: p.z, amount: dmg });
        }
      }

      // Check arena boundary
      const hitEdge =
        nextRx <= PLAY_MIN_X + 0.2 ||
        nextRx >= PLAY_MAX_X - 0.2 ||
        nextRz <= PLAY_MIN_Z + 0.2 ||
        nextRz >= PLAY_MAX_Z - 0.2;

      if (r.mode === 'charge' && (hitEdge || r.timer <= 0)) {
        r.mode = 'rest';
        r.timer = r.phaseAngry ? 1.2 : 1.55;
        if (hitEdge) sim.trauma = Math.min(1, sim.trauma + 0.3);
      }
    }
  } else if (r.mode === 'rest' || r.mode === 'stun') {
    if (r.timer <= 0) {
      if (isSwamp) {
        const dPlayer = distXZ(p.x, p.z, r.x, r.z);
        const reSpot = p.inReeds ? 5.2 : 10.5;
        if (dPlayer > reSpot) {
          r.mode = 'patrol';
          r.alerted = false;
          r.timer = 1.0;
        } else {
          r.mode = 'aim';
          r.timer = 1.25;
          sim.events.push({ kind: 'rhino_aim', x: r.x, z: r.z });
        }
      } else {
        r.mode = 'aim';
        r.timer = getAimDuration(r.hp, r.maxHp);
        const intactHouses = sim.buildings.filter((b) => b.destructible && b.hp > 0);
        if (intactHouses.length > 0 && Math.random() < 0.28) {
          const picked = intactHouses[Math.floor(Math.random() * intactHouses.length)];
          r.targetHouseId = picked.id;
        } else {
          r.targetHouseId = null;
        }
        sim.events.push({ kind: 'rhino_aim', x: r.x, z: r.z });
      }
    }
  }

  // Win / Loss evaluation
  if (!isSwamp && sim.phase === 'boss' && r.hp <= 0) {
    sim.outcome = 'victory';
    sim.endDelayTimer = 0.65;
    sim.calloutText = 'Badak kelelahan. Kampung Cimari selamat!';
    sim.calloutTimer = 2.0;
    sim.events.push({ kind: 'victory', x: r.x, z: r.z });
  } else if (p.hp <= 0) {
    sim.outcome = 'defeat';
    sim.defeatReason = isSwamp
      ? 'Eyang tumbang di Rawa Rancabala sebelum bekal terkumpul.'
      : 'Eyang tumbang sebelum badak berhasil ditenangkan.';
    sim.endDelayTimer = 0.55;
    sim.events.push({ kind: 'defeat', x: p.x, z: p.z });
  } else if (!isSwamp && sim.villageIntegrity <= VILLAGE_FAIL_THRESHOLD) {
    sim.outcome = 'defeat';
    sim.defeatReason = 'Terlalu banyak rumah kampung yang rusak.';
    sim.endDelayTimer = 0.55;
    sim.events.push({ kind: 'defeat', x: p.x, z: p.z });
  }
}

export function buildHudSnapshot(sim: SimulationState): HudSnapshot {
  const level = getLevelById(sim.levelId);
  const followingCount = sim.villagers.filter((v) => v.status === 'following').length;
  return {
    levelId: sim.levelId,
    levelName: level.title,
    phase: sim.phase,
    hp: Math.round(sim.player.hp),
    maxHp: sim.player.maxHp,
    stamina: Math.round(sim.player.stamina),
    maxStamina: sim.player.maxStamina,
    villageIntegrity: Math.round(sim.villageIntegrity),
    rhinoHp: Math.round(sim.rhino.hp),
    rhinoMaxHp: sim.rhino.maxHp,
    rhinoMode: sim.rhino.mode,
    rescuedCount: sim.rescuedCount,
    totalVillagers: VILLAGER_TOTAL,
    followingCount,
    fishCaught: sim.swamp?.fishCaught ?? 0,
    fishGoal: sim.swamp?.fishGoal ?? 0,
    waterFilled: sim.swamp?.waterFilled ?? 0,
    waterGoal: sim.swamp?.waterGoal ?? 0,
    exitUnlocked: sim.swamp?.exitUnlocked ?? false,
    inMud: sim.player.inMud,
    inReeds: sim.player.inReeds,
    parryActive: sim.player.parryTimer > 0,
    nearbyAction: sim.nearbyAction,
    trapCount: sim.traps.length,
    maxTraps: MAX_TRAPS,
    attackReady: sim.player.attackCooldown <= 0,
    dashReady: sim.player.dashCooldown <= 0 && sim.player.stamina >= DASH_STAMINA_COST,
    trapReady:
      sim.player.trapCooldown <= 0 &&
      sim.traps.length < MAX_TRAPS &&
      sim.player.stamina >= TRAP_STAMINA_COST,
    parryReady: sim.player.parryCooldown <= 0 && sim.player.stamina >= PARRY_STAMINA_COST,
    attackCdRatio: clamp(sim.player.attackCooldown / ATTACK_COOLDOWN_SEC, 0, 1),
    dashCdRatio: clamp(sim.player.dashCooldown / DASH_COOLDOWN_SEC, 0, 1),
    trapCdRatio: clamp(sim.player.trapCooldown / TRAP_COOLDOWN_SEC, 0, 1),
    parryCdRatio: clamp(sim.player.parryCooldown / PARRY_COOLDOWN_SEC, 0, 1),
    attackCdLeft: sim.player.attackCooldown,
    dashCdLeft: sim.player.dashCooldown,
    trapCdLeft: sim.player.trapCooldown,
    parryCdLeft: sim.player.parryCooldown,
    elapsedTime: sim.elapsedTime,
    hitsLanded: sim.hitsLanded,
    damageTaken: Math.round(sim.damageTaken),
    calloutText: sim.calloutText,
    defeatReason: sim.defeatReason,
    minimap: {
      player: { x: sim.player.x, z: sim.player.z },
      rhino: { x: sim.rhino.x, z: sim.rhino.z, mode: sim.rhino.mode },
      balai: sim.swamp ? { x: SWAMP_EXIT_POS.x, z: SWAMP_EXIT_POS.z } : { x: BALAI_POS.x, z: BALAI_POS.z },
      villagers: sim.villagers.map((v) => ({ x: v.x, z: v.z, status: v.status, kind: v.kind })),
      houses: sim.buildings.map((b) => ({
        x: b.x,
        z: b.z,
        hp: b.hp,
        maxHp: b.maxHp,
        kind: b.kind,
      })),
      traps: sim.traps.map((t) => ({ x: t.x, z: t.z })),
      fishSpots: sim.swamp ? sim.swamp.fishSpots.map((f) => ({ x: f.x, z: f.z, caught: f.caught })) : [],
      springs: sim.swamp ? sim.swamp.springs.map((s) => ({ x: s.x, z: s.z, filled: s.filled })) : [],
      mudPatches: sim.swamp
        ? sim.swamp.mudPatches.map((m) => ({ x: m.x, z: m.z, rx: m.rx, rz: m.rz }))
        : [],
      exitUnlocked: sim.swamp?.exitUnlocked ?? false,
    },
  };
}
