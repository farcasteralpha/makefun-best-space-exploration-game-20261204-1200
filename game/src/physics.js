// VELA DRIFT — flight physics: thrust, drift, gravity, and damage.
// The ship has real inertia: thrust adds velocity, drag bleeds it, the
// sun pulls, and rocks and heat hurt. Flying a route is the decision.

import {
  ASTEROID_HIT_DAMAGE,
  BELT,
  CANVAS_HEIGHT,
  FUEL_CANISTER_VALUE,
  MAP_WIDTH,
  SHIP,
  STATION,
  SUN,
  SUN_HEAT_DAMAGE_PER_SECOND,
  SUN_HEAT_RANGE,
  TOP_BAR_HEIGHT,
} from './config.js';
import { addParticles, addPopup, flashMessage, stationPosition, worldPosition } from './world.js';

export function applyThrust(state, input, dt) {
  const ship = state.ship;
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= SHIP.thrustAccel;
  if (input.down) ay += SHIP.thrustAccel;
  if (input.left) ax -= SHIP.thrustAccel;
  if (input.right) ax += SHIP.thrustAccel;
  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * SHIP.thrustAccel * dt;
    ship.vy += (ay / len) * SHIP.thrustAccel * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - 6.5 * dt);
    if (Math.random() < 0.6) {
      addParticles(state, ship.x - Math.cos(ship.angle) * 12, ship.y - Math.sin(ship.angle) * 12, '#ffb347', 1, 40);
    }
  }
  // The sun's gravity tugs the ship inward, but only close in: beyond
  // 160u it is nothing, so an idle ship holds its place instead of
  // spiralling into the fire. Close passes still bend a route.
  const dx = SUN.x - ship.x;
  const dy = SUN.y - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist > SUN.radius + 10 && dist < 160) {
    const pull = 14 * (1 - (dist - 56) / 104);
    ship.vx += (dx / dist) * pull * dt;
    ship.vy += (dy / dist) * pull * dt;
  }
  // Drag and speed cap keep the ship controllable.
  ship.vx *= Math.max(0, 1 - SHIP.drag * dt);
  ship.vy *= Math.max(0, 1 - SHIP.drag * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  state.stats.distance += speed * dt;
  // The chart has edges: bounce softly off the map bounds.
  if (ship.x < 14) { ship.x = 14; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > MAP_WIDTH - 14) { ship.x = MAP_WIDTH - 14; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < TOP_BAR_HEIGHT + 14) { ship.y = TOP_BAR_HEIGHT + 14; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CANVAS_HEIGHT - 14) { ship.y = CANVAS_HEIGHT - 14; ship.vy = -Math.abs(ship.vy) * 0.5; }
}

export function checkSunHeat(state, dt) {
  const ship = state.ship;
  const dist = Math.hypot(SUN.x - ship.x, SUN.y - ship.y);
  if (dist < SUN.radius + SHIP.radius) {
    // The sun is solid: bounce off its surface instead of flying through it.
    const nx = (ship.x - SUN.x) / Math.max(1, dist);
    const ny = (ship.y - SUN.y) / Math.max(1, dist);
    ship.x = SUN.x + nx * (SUN.radius + SHIP.radius + 1);
    ship.y = SUN.y + ny * (SUN.radius + SHIP.radius + 1);
    ship.vx = nx * 120;
    ship.vy = ny * 120;
    ship.hull = Math.max(0, ship.hull - 8);
    state.stats.hits += 1;
    addParticles(state, ship.x, ship.y, '#ff6a2a', 16, 140);
    addPopup(state, ship.x, ship.y - 22, '-8 HULL', '#ff7a5c');
    flashMessage(state, 'SOLAR IMPACT — BOUNCED OFF VELA PRIME');
    return;
  }
  if (dist < SUN_HEAT_RANGE) {
    ship.hull = Math.max(0, ship.hull - SUN_HEAT_DAMAGE_PER_SECOND * dt);
    flashMessage(state, 'WARNING — TOO CLOSE TO THE SUN', 0.4);
    if (Math.random() < 0.3) {
      addParticles(state, ship.x, ship.y, '#ff6a2a', 1, 30);
    }
  }
}

export function checkPlanetCollisions(state) {
  const ship = state.ship;
  for (const world of state.worlds) {
    const pos = worldPosition(world);
    const dx = ship.x - pos.x;
    const dy = ship.y - pos.y;
    const dist = Math.hypot(dx, dy);
    const minDist = world.radius + SHIP.radius;
    if (dist < minDist && dist > 0.01) {
      // Worlds are solid: the ship rests on the surface instead of
      // flying through the planet. No damage — planets are not hazards.
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = pos.x + nx * (minDist + 1);
      ship.y = pos.y + ny * (minDist + 1);
      const radial = ship.vx * nx + ship.vy * ny;
      if (radial < 0) {
        ship.vx -= radial * nx * 1.5;
        ship.vy -= radial * ny * 1.5;
      }
    }
  }
}

export function checkAsteroidHits(state) {
  const ship = state.ship;
  for (const rock of state.beltRocks) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    const minDist = rock.radius + SHIP.radius;
    if (dist < minDist && dist > 0.01) {
      ship.hull = Math.max(0, ship.hull - ASTEROID_HIT_DAMAGE);
      state.stats.hits += 1;
      const push = 190 / dist;
      ship.vx += dx * push;
      ship.vy += dy * push;
      addParticles(state, ship.x, ship.y, '#c9b8a3', 14, 130);
      addPopup(state, ship.x, ship.y - 22, '-12 HULL', '#ff7a5c');
      flashMessage(state, 'HULL BREACH — ASTEROID IMPACT');
      // Shove the rock aside so one hit cannot repeat every frame.
      rock.x -= dx * 0.6;
      rock.y -= dy * 0.6;
      return true;
    }
  }
  return false;
}

export function checkCanisters(state) {
  const ship = state.ship;
  for (const can of state.canisters) {
    if (can.taken) continue;
    if (Math.hypot(ship.x - can.x, ship.y - can.y) < SHIP.radius + 16) {
      can.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + FUEL_CANISTER_VALUE);
      state.stats.canisters += 1;
      addParticles(state, can.x, can.y, '#7dff9a', 12, 90);
      addPopup(state, can.x, can.y - 18, '+25 FUEL', '#7dff9a');
      flashMessage(state, 'FUEL CANISTER RECOVERED  +25');
    }
  }
}

export function updateFlare(state, dt) {
  const flare = state.flare;
  if (flare.state === 'calm') {
    flare.nextIn -= dt;
    if (flare.nextIn <= 0) {
      flare.state = 'warning';
      flare.timer = 6;
      flashMessage(state, 'SOLAR FLARE INCOMING — SCANNERS WILL DROP');
    }
  } else if (flare.state === 'warning') {
    flare.timer -= dt;
    if (flare.timer <= 0) {
      flare.state = 'active';
      flare.timer = 5;
      flashMessage(state, 'SOLAR FLARE — SCANNING OFFLINE');
    }
  } else if (flare.state === 'active') {
    flare.timer -= dt;
    if (flare.timer <= 0) {
      flare.state = 'calm';
      flare.nextIn = 42;
      flashMessage(state, 'FLARE PASSED — SCANNERS BACK ONLINE');
    }
  }
}

export function updateOrbits(state, dt) {
  for (const world of state.worlds) {
    world.angle += world.orbitSpeed * dt;
  }
  state.stationAngle += STATION.orbitSpeed * dt;
  for (const rock of state.beltRocks) {
    rock.angle += rock.spin * dt;
    rock.x += rock.driftX * dt;
    rock.y += rock.driftY * dt;
    // Rocks wander inside their field and turn back at its edge.
    const dx = rock.x - BELT.x;
    const dy = rock.y - BELT.y;
    if (Math.hypot(dx, dy) > BELT.fieldRadius) {
      rock.driftX = -Math.sign(dx) * (1 + Math.random() * 3);
      rock.driftY = -Math.sign(dy) * (1 + Math.random() * 3);
    }
  }
}

export function nearestWorld(state, maxRange) {
  const ship = state.ship;
  let best = null;
  let bestDist = maxRange;
  for (const world of state.worlds) {
    const pos = worldPosition(world);
    const d = Math.hypot(ship.x - pos.x, ship.y - pos.y) - world.radius;
    if (d < bestDist) {
      bestDist = d;
      best = { kind: 'world', ref: world, pos, distance: d };
    }
  }
  const beltDist = Math.hypot(ship.x - BELT.x, ship.y - BELT.y) - BELT.fieldRadius;
  if (beltDist < bestDist) {
    bestDist = beltDist;
    best = { kind: 'belt', ref: null, pos: { x: BELT.x, y: BELT.y }, distance: beltDist };
  }
  const station = stationPosition(state);
  const stationDist = Math.hypot(ship.x - station.x, ship.y - station.y) - STATION.radius;
  if (stationDist < bestDist) {
    bestDist = stationDist;
    best = { kind: 'station', ref: null, pos: station, distance: stationDist };
  }
  return best;
}
