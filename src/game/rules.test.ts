import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREDITS_TEXT,
  INTRO_PANELS,
  LEVELS,
  getLevelById,
  getNextLevel,
  unlockNextLevel,
} from './levels';
import {
  completeFishingAttempt,
  createInitialSimulation,
  getAttackDamage,
  getRhinoChargeSpeed,
  stepSimulation,
} from './rules';
import {
  BALAI_POS,
  MAX_TRAPS,
  SWAMP_EXIT_POS,
  VILLAGE_FAIL_THRESHOLD,
  type InputState,
} from './types';

const idleInput: InputState = {
  moveX: 0,
  moveZ: 0,
  attackPressed: false,
  dashPressed: false,
  trapPressed: false,
  actionPressed: false,
};

test('intro panels and level definitions match exact Indonesian script', () => {
  assert.equal(INTRO_PANELS.length, 3);
  assert.equal(INTRO_PANELS[0].text, 'Di Ciamis, ada kampung yang hidup tenang.');
  assert.equal(INTRO_PANELS[1].text, 'Lima sesepuh menjaganya.');
  assert.equal(INTRO_PANELS[2].text, 'Sampai suatu malam, tanah bergetar.');

  assert.equal(LEVELS.length, 2);
  assert.equal(LEVELS[0].id, 'cimari');
  assert.equal(LEVELS[0].title, 'Kampung Cimari');
  assert.equal(LEVELS[0].openingDialogue.length, 4);
  assert.equal(LEVELS[0].closingDialogue.length, 3);

  assert.equal(LEVELS[1].id, 'rancabala');
  assert.equal(LEVELS[1].title, 'Rawa Rancabala');
  assert.equal(LEVELS[1].openingDialogue.length, 3);
  assert.equal(LEVELS[1].closingDialogue.length, 3);

  assert.equal(getNextLevel('cimari')?.id, 'rancabala');
  assert.equal(getNextLevel('rancabala'), null);
  assert.equal(unlockNextLevel(1, 'cimari'), 2);
  assert.equal(unlockNextLevel(2, 'rancabala'), 2);
  assert.ok(CREDITS_TEXT.includes('cimari.desa.id'));
  assert.ok(CREDITS_TEXT.includes('Davsplace Studio'));
});

test('initial simulation starts in rescue phase with 3 distinct waiting villagers (ibu, bapak, anak)', () => {
  const sim = createInitialSimulation();
  assert.equal(sim.levelId, 'cimari');
  assert.equal(sim.phase, 'rescue');
  assert.equal(sim.villagers.length, 3);
  assert.deepEqual(
    sim.villagers.map((v) => v.kind),
    ['ibu', 'bapak', 'anak'],
  );
  // Distinct movement speeds across ibu, bapak, anak
  const speeds = new Set(sim.villagers.map((v) => v.speed));
  assert.equal(speeds.size, 3);
  assert.equal(sim.rescuedCount, 0);
  assert.equal(sim.villageIntegrity, 100);
  assert.equal(sim.outcome, 'none');
  for (let i = 0; i < 40; i += 1) {
    stepSimulation(sim, idleInput, 0.05);
  }
  assert.equal(sim.outcome, 'none');
  assert.ok(sim.player.hp > 0);
});

test('trap placement respects stamina, cooldown, and MAX_TRAPS cap of 2', () => {
  const sim = createInitialSimulation();
  sim.player.stamina = 100;
  stepSimulation(sim, { ...idleInput, trapPressed: true }, 0.016);
  assert.equal(sim.traps.length, 1);

  sim.player.trapCooldown = 0;
  stepSimulation(sim, { ...idleInput, trapPressed: true }, 0.016);
  assert.equal(sim.traps.length, 2);

  sim.player.stamina = 100;
  sim.player.trapCooldown = 0;
  stepSimulation(sim, { ...idleInput, trapPressed: true }, 0.016);
  assert.equal(sim.traps.length, MAX_TRAPS);
});

test('bamboo parry (Tangkis) deflects charging rhino without taking HP damage and stuns it', () => {
  const sim = createInitialSimulation('cimari');
  sim.player.x = 0;
  sim.player.z = 0;
  sim.player.hp = 100;
  sim.player.stamina = 100;
  sim.rhino.mode = 'charge';
  sim.rhino.timer = 1.0;
  sim.rhino.x = 1.2;
  sim.rhino.z = 0;
  sim.rhino.vx = -1;
  sim.rhino.vz = 0;
  stepSimulation(sim, { ...idleInput, parryPressed: true }, 0.03);
  assert.equal(sim.player.hp, 100);
  assert.equal(sim.rhino.mode, 'stun');
  assert.equal(sim.parriesLanded, 1);
  assert.ok(sim.player.parryCooldown > 0);
});

test('rhino charge speeds up as HP decreases', () => {
  const fullSpeed = getRhinoChargeSpeed(120, 120, 'rescue');
  const halfSpeed = getRhinoChargeSpeed(60, 120, 'rescue');
  const bossLowSpeed = getRhinoChargeSpeed(20, 120, 'boss');
  assert.ok(halfSpeed > fullSpeed);
  assert.ok(bossLowSpeed > halfSpeed);
});

test('attack damage is highest when rhino is stunned', () => {
  assert.ok(getAttackDamage('stun') > getAttackDamage('rest'));
  assert.ok(getAttackDamage('rest') > getAttackDamage('aim'));
});

test('rescuing all 3 villagers transitions to boss phase and enables victory', () => {
  const sim = createInitialSimulation('cimari');
  for (const v of sim.villagers) {
    v.status = 'following';
    v.x = BALAI_POS.x + 0.5;
    v.z = BALAI_POS.z + 0.5;
  }
  stepSimulation(sim, idleInput, 0.016);
  assert.equal(sim.rescuedCount, 3);
  assert.equal(sim.phase, 'boss');

  sim.rhino.mode = 'stun';
  sim.rhino.timer = 4;
  sim.rhino.hp = 10;
  sim.rhino.x = 0;
  sim.rhino.z = 0;
  sim.player.x = 0;
  sim.player.z = 1.2;
  sim.player.dirX = 0;
  sim.player.dirZ = -1;
  sim.player.attackCooldown = 0;

  stepSimulation(sim, { ...idleInput, attackPressed: true }, 0.016);
  assert.equal(sim.rhino.hp, 0);
  assert.equal(sim.outcome, 'victory');
});

test('charging rhino into armed trap stuns it and consumes trap', () => {
  const sim = createInitialSimulation('cimari');
  sim.rhino.mode = 'charge';
  sim.rhino.timer = 1.2;
  sim.rhino.x = 0;
  sim.rhino.z = 0;
  sim.rhino.vx = 1;
  sim.rhino.vz = 0;
  sim.traps.push({ id: 99, x: 0.6, z: 0, armTimer: 0, lifeTimer: 10 });

  stepSimulation(sim, idleInput, 0.03);
  assert.equal(sim.traps.length, 0);
  assert.equal(sim.rhino.mode, 'stun');
  assert.ok(sim.rhino.hp < sim.rhino.maxHp);
});

test('defeat triggers when village integrity drops to fail threshold or player HP hits 0', () => {
  const simA = createInitialSimulation('cimari');
  simA.villageIntegrity = VILLAGE_FAIL_THRESHOLD;
  stepSimulation(simA, idleInput, 0.016);
  assert.equal(simA.outcome, 'defeat');

  const simB = createInitialSimulation('rancabala');
  simB.player.hp = 0;
  stepSimulation(simB, idleInput, 0.016);
  assert.equal(simB.outcome, 'defeat');
});

test('Level 2 Rawa Rancabala: mud slows movement, reeds conceal from patrol rhino, fish heals, and exit completes level', () => {
  const sim = createInitialSimulation('rancabala');
  assert.equal(sim.phase, 'gather');
  assert.ok(sim.swamp !== null);
  assert.equal(sim.swamp.fishSpots.length, 6);
  assert.equal(sim.swamp.springs.length, 3);
  assert.equal(sim.rhino.mode, 'patrol');

  // Mud slowdown comparison
  const mud = sim.swamp.mudPatches[0];
  sim.player.x = mud.x;
  sim.player.z = mud.z;
  sim.rhino.x = 15;
  sim.rhino.z = 15;
  stepSimulation(sim, { ...idleInput, moveX: 1 }, 0.05);
  assert.equal(sim.player.inMud, true);
  const mudDist = sim.player.distanceWalked;

  const drySim = createInitialSimulation('rancabala');
  drySim.player.x = 0;
  drySim.player.z = -12;
  drySim.rhino.x = 15;
  drySim.rhino.z = 15;
  stepSimulation(drySim, { ...idleInput, moveX: 1 }, 0.05);
  assert.equal(drySim.player.inMud, false);
  assert.ok(mudDist < drySim.player.distanceWalked);

  // Reed stealth hides Eyang from patrolling rhino at medium range
  const reed = sim.swamp.reedPatches[0];
  sim.player.x = reed.x;
  sim.player.z = reed.z;
  sim.rhino.mode = 'patrol';
  sim.rhino.x = reed.x + 6.4;
  sim.rhino.z = reed.z;
  stepSimulation(sim, idleInput, 0.05);
  assert.equal(sim.player.inReeds, true);
  assert.equal(sim.rhino.mode, 'patrol');

  // Fishing restores HP and increments fishCaught; filling all 3 springs + 6 fish unlocks exit
  sim.player.hp = 60;
  const fishId = sim.swamp.fishSpots[0].id;
  assert.equal(completeFishingAttempt(sim, fishId, true), true);
  assert.equal(sim.swamp.fishCaught, 1);
  assert.equal(sim.player.hp, 78);

  // Catch remaining 5 fish
  for (let i = 1; i < sim.swamp.fishSpots.length; i += 1) {
    assert.equal(completeFishingAttempt(sim, sim.swamp.fishSpots[i].id, true), true);
  }
  assert.equal(sim.swamp.fishCaught, 6);
  assert.equal(sim.swamp.exitUnlocked, false);

  // Fill all 3 springs using Aksi (E)
  for (const sp of sim.swamp.springs) {
    sim.player.x = sp.x;
    sim.player.z = sp.z;
    sim.rhino.x = 16;
    sim.rhino.z = 16;
    stepSimulation(sim, { ...idleInput, actionPressed: true }, 0.05);
  }
  assert.equal(sim.swamp.waterFilled, 3);
  assert.equal(sim.swamp.exitUnlocked, true);
  assert.equal(sim.phase, 'escape');

  // Return to safe exit dock triggers victory
  sim.player.x = SWAMP_EXIT_POS.x;
  sim.player.z = SWAMP_EXIT_POS.z;
  stepSimulation(sim, idleInput, 0.05);
  assert.equal(sim.outcome, 'victory');
  assert.equal(getLevelById(sim.levelId).id, 'rancabala');
});
