// VELA DRIFT — the game loop: phases, the clock, and the wiring.
// main.js owns the frame: it advances time, asks physics and scanning
// to do their work, handles keys, clicks and buttons, and hands the
// state to render.js. The game exposes its state on window.__veladrift
// so a play-test driver can fly it, and sets window.__shotReady when a
// staged screenshot frame is drawn.

import { CANVAS_HEIGHT, CANVAS_WIDTH, SCAN, SHIP, SOL_SECONDS, STATION, STATION_REFUEL_PER_SECOND } from './config.js';
import {
  createAudio,
  playClick,
  playDiscovery,
  playImpact,
  playPickup,
  playScanBlip,
  setMuted,
  setThrustSound,
  unlockAudio,
} from './audio.js';
import { attachInput, consumeClick, consumeKey, createInput } from './input.js';
import {
  applyThrust,
  checkAsteroidHits,
  checkCanisters,
  checkPlanetCollisions,
  checkSunHeat,
  nearestWorld,
  updateFlare,
  updateOrbits,
} from './physics.js';
import { beginScan, endGame, tryDockAction, updateScan } from './scan.js';
import { drawGame, hoveredTarget } from './render.js';
import { stageShot } from './shots.js';
import { addLog, createWorld, flashMessage, stationPosition } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
const shotName = params.get('shot');
const audio = createAudio();
const input = createInput();
let state = createWorld(seed);
let lastButtons = [];
let lastScanBlip = 0;
let prevHull = state.ship.hull;
let prevCredits = state.credits;
let prevFuel = state.ship.fuel;

window.__veladrift = { state, input };

attachInput(input, canvas, (code) => {
  if (code === 'KeyM') {
    state.muted = !state.muted;
    setMuted(audio, state.muted);
    flashMessage(state, state.muted ? 'SOUND MUTED' : 'SOUND ON');
  }
});

function startSurvey() {
  state = createWorld(seed);
  window.__veladrift.state = state;
  state.phase = 'playing';
  prevHull = state.ship.hull;
  prevCredits = state.credits;
  prevFuel = state.ship.fuel;
  addLog(state, 'Survey launched from Port Meridian. Six sites on the chart — scan them all, then file the report here.');
  flashMessage(state, 'SURVEY LAUNCHED — SCAN ALL SIX SITES');
  unlockAudio(audio);
  playClick(audio);
}

function handleAction(code) {
  if (code === 'Enter' && state.phase === 'menu') startSurvey();
  if (code === 'KeyR' && (state.phase === 'complete' || state.phase === 'over' || state.phase === 'paused' || state.phase === 'playing')) {
    startSurvey();
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      setThrustSound(audio, false);
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
    }
  }
  if (code === 'KeyE' && state.phase === 'playing') {
    const near = nearestWorld(state, 120);
    if (near && near.distance < (near.kind === 'station' ? 64 : near.kind === 'belt' ? 110 : SCAN.range)) {
      if (near.kind === 'station') {
        tryDockAction(state, near);
      } else if (!state.scan) {
        beginScan(state, near);
      }
    }
  }
}

function handleClick(click) {
  const button = lastButtons.find((b) => click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
  if (button) {
    if (button.id === 'start' || button.id === 'restart') startSurvey();
    if (button.id === 'resume') state.phase = 'playing';
    return;
  }
  if (state.phase !== 'playing') return;
  const hovered = hoveredTarget(state, click.x, click.y);
  if (hovered) {
    if (hovered.kind === 'world') {
      state.targetId = hovered.ref.id;
      playClick(audio);
    } else if (hovered.kind === 'belt') {
      state.targetId = 'belt';
      playClick(audio);
    } else {
      state.targetId = 'station';
      playClick(audio);
    }
  } else {
    state.targetId = null;
  }
}

function update(dt) {
  state.time += dt;
  state.solClock += dt;
  if (state.solClock >= SOL_SECONDS) {
    state.solClock -= SOL_SECONDS;
    state.sol += 1;
    addLog(state, `Sol ${state.sol} begins. The survey continues.`);
  }
  if (state.messageTimer > 0) state.messageTimer -= dt;
  updateOrbits(state, dt);
  updateFlare(state, dt);
  applyThrust(state, input, dt);
  checkSunHeat(state, dt);
  checkPlanetCollisions(state);
  if (checkAsteroidHits(state)) playImpact(audio);
  checkCanisters(state);
  updateScan(state, dt);
  // Docked at Port Meridian, the ship refuels on its own.
  const station = stationPosition(state);
  const docked = Math.hypot(state.ship.x - station.x, state.ship.y - station.y) < STATION.radius + 40;
  if (docked && state.ship.fuel < SHIP.fuelMax) {
    state.ship.fuel = Math.min(SHIP.fuelMax, state.ship.fuel + STATION_REFUEL_PER_SECOND * dt);
  }
  // Stranded: no fuel, barely moving, nowhere near home.
  if (state.ship.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 6 && !docked) {
    state.strandedTimer += dt;
    if (state.strandedTimer > 6) endGame(state, 'STRANDED — OUT OF FUEL');
  } else {
    state.strandedTimer = 0;
  }
  if (state.ship.hull <= 0) {
    endGame(state, 'SHIP DESTROYED');
  }
  // Particles and popups age out.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const pop of state.popups) pop.life -= dt;
  state.popups = state.popups.filter((pop) => pop.life > 0);
  // Sound cues on change.
  if (state.credits > prevCredits) playDiscovery(audio);
  prevCredits = state.credits;
  if (state.ship.hull < prevHull) playImpact(audio);
  prevHull = state.ship.hull;
  if (state.ship.fuel > prevFuel + 10) playPickup(audio);
  prevFuel = state.ship.fuel;
  if (state.scan && state.time - lastScanBlip > 0.4) {
    lastScanBlip = state.time;
    playScanBlip(audio);
  }
  setThrustSound(audio, input.thrusting && state.phase === 'playing');
}

let lastTime = performance.now();
let shotReadySent = false;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!state.frozen && state.phase === 'playing') {
    update(dt);
  } else if (!state.frozen && (state.phase === 'menu' || state.phase === 'complete' || state.phase === 'over')) {
    // The chart stays alive behind the panels: slow drift, no stakes.
    state.time += dt;
    updateOrbits(state, dt * 0.25);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
  }
  const click = consumeClick(input);
  if (click) handleClick(click);
  for (const code of ['Enter', 'KeyR', 'KeyP', 'Escape', 'KeyE', 'KeyM']) {
    if (consumeKey(input, code)) handleAction(code);
  }
  const near = state.phase === 'playing' ? nearestWorld(state, 140) : null;
  const drawn = drawGame(ctx, state, input, near);
  lastButtons = drawn.buttons;
  if (shotName && !shotReadySent) {
    shotReadySent = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

if (shotName) {
  stageShot(state, shotName);
}
requestAnimationFrame(frame);
