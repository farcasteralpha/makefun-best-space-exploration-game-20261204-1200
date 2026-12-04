// VELA DRIFT — the world: the star system, the ship, and the mission state.
// createWorld builds one fresh survey from a seed. Everything the game
// draws, flies through, scans or logs lives in the state it returns.

import {
  BELT,
  CANVAS_HEIGHT,
  FUEL_CANISTERS,
  MAP_WIDTH,
  RESOURCES,
  SHIP,
  SHIP_START,
  STATION,
  SUN,
  TOP_BAR_HEIGHT,
  WORLDS,
} from './config.js';
import { mulberry32, rangeRandom } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 210; i += 1) {
    stars.push({
      x: rng() * MAP_WIDTH,
      y: TOP_BAR_HEIGHT + rng() * (CANVAS_HEIGHT - TOP_BAR_HEIGHT),
      size: 0.5 + rng() * 1.7,
      twinkle: rng() * Math.PI * 2,
      layer: rng() < 0.6 ? 1 : 2,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#1c2a55', '#3a1c4d', '#123f3a', '#40260f'];
  for (let i = 0; i < 5; i += 1) {
    nebulae.push({
      x: rng() * MAP_WIDTH,
      y: TOP_BAR_HEIGHT + rng() * (CANVAS_HEIGHT - TOP_BAR_HEIGHT),
      radius: 130 + rng() * 150,
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  const worlds = WORLDS.map((w) => ({
    ...w,
    angle: w.startAngle + rangeRandom(rng, -0.25, 0.25),
    surveyed: false,
    surfaceSeed: Math.floor(rng() * 100000),
  }));
  const beltRocks = [];
  for (let i = 0; i < BELT.rockCount; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = rangeRandom(rng, 8, BELT.fieldRadius);
    beltRocks.push({
      x: BELT.x + Math.cos(a) * d,
      y: BELT.y + Math.sin(a) * d * 0.82,
      radius: 3 + rng() * 7,
      angle: rng() * Math.PI * 2,
      spin: rangeRandom(rng, -0.6, 0.6),
      driftX: rangeRandom(rng, -4, 4),
      driftY: rangeRandom(rng, -3, 3),
      seed: Math.floor(rng() * 100000),
    });
  }
  const canisters = FUEL_CANISTERS.map((c) => ({ ...c, taken: false, bob: rng() * Math.PI * 2 }));
  const resources = {};
  for (const key of Object.keys(RESOURCES)) resources[key] = 0;

  return {
    seed,
    phase: 'menu',
    frozen: false,
    time: 0,
    sol: 1,
    solClock: 0,
    credits: 0,
    resources,
    log: [],
    stars,
    nebulae,
    worlds,
    beltRocks,
    canisters,
    stationAngle: STATION.startAngle,
    ship: {
      x: SHIP_START.x,
      y: SHIP_START.y,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
    },
    targetId: null,
    scan: null,
    beltSurveyed: false,
    flare: { state: 'calm', timer: 0, nextIn: 30 },
    particles: [],
    popups: [],
    strandedTimer: 0,
    stats: { scans: 0, hits: 0, distance: 0, canisters: 0 },
    muted: false,
    message: '',
    messageTimer: 0,
    endReason: '',
    endStats: null,
  };
}

export function worldPosition(world) {
  return {
    x: SUN.x + Math.cos(world.angle) * world.orbitRadius,
    y: SUN.y + Math.sin(world.angle) * world.orbitRadius,
  };
}

export function stationPosition(state) {
  return {
    x: SUN.x + Math.cos(state.stationAngle) * STATION.orbitRadius,
    y: SUN.y + Math.sin(state.stationAngle) * STATION.orbitRadius,
  };
}

export function surveyedCount(state) {
  let n = 0;
  for (const w of state.worlds) if (w.surveyed) n += 1;
  if (state.beltSurveyed) n += 1;
  return n;
}

export function totalSites(state) {
  return state.worlds.length + 1;
}

export function allSurveyed(state) {
  return surveyedCount(state) >= totalSites(state);
}

export function missionClock(state) {
  const minutes = Math.floor(state.solClock / 60);
  const seconds = Math.floor(state.solClock % 60);
  return `SOL ${state.sol} — ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function addLog(state, text) {
  state.log.unshift({ time: missionClock(state), text });
  if (state.log.length > 40) state.log.length = 40;
}

export function addParticles(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      color,
      size: 1.5 + Math.random() * 2.5,
    });
  }
  if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
}

export function addPopup(state, x, y, text, color) {
  state.popups.push({ x, y, text, color, life: 1.4 });
  if (state.popups.length > 12) state.popups.shift();
}

export function flashMessage(state, text, seconds = 2.6) {
  state.message = text;
  state.messageTimer = seconds;
}
