// VELA DRIFT — screenshot staging (?shot=…&seed=…).
// The maker photographs the game through these staged states, so the
// screenshots show the game at its best and most complete: the menu
// over the live star map, a flight with a course set, a scan landing,
// and the filed report. Staged states freeze time, so the same seed
// always renders the same frame.

import { BELT, RESOURCES, SHIP } from './config.js';
import { addLog, missionClock, worldPosition } from './world.js';

function setWorldAngles(state, angles) {
  state.worlds.forEach((world, i) => {
    world.angle = angles[i];
  });
}

function giveDiscovery(state, worldId, clockText) {
  const world = state.worlds.find((w) => w.id === worldId);
  if (!world || world.surveyed) return;
  world.surveyed = true;
  const info = RESOURCES[world.resource];
  state.resources[world.resource] += world.resourceAmount;
  state.credits += world.creditValue;
  state.stats.scans += 1;
  addLog(state, `Surveyed ${world.name} (${world.kind}) — ${world.resourceAmount} ${info.unit} of ${info.label} secured, +${world.creditValue} CR. ${world.hint}`);
}

export function stageShot(state, shot) {
  state.frozen = true;
  state.phase = 'playing';
  state.time = 12;
  // A composed chart: every world on screen, none hiding behind the sun.
  setWorldAngles(state, [2.5, 5.7, 1.3, 4.0, 0.6]);
  state.stationAngle = 4.5;
  state.ship.x = 600;
  state.ship.y = 310;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = -0.6;

  if (shot === 'start') {
    state.phase = 'menu';
    state.time = 4;
    return;
  }
  if (shot === 'play') {
    state.sol = 1;
    state.solClock = 14 * 60 + 22;
    state.ship.x = 430;
    state.ship.y = 470;
    state.ship.vx = 60;
    state.ship.vy = -40;
    state.ship.angle = 0.5;
    state.ship.fuel = 68;
    state.ship.hull = 92;
    state.targetId = 'thalos';
    state.credits = 210;
    state.resources.waterIce = 6;
    state.resources.helium3 = 0;
    giveDiscovery(state, 'mirell', missionClock(state));
    giveDiscovery(state, 'thalos', missionClock(state));
    // The second world is shown mid-route, not surveyed: un-survey the
    // target again so the course line points at live work, and keep
    // only the Mirell entry in the log.
    const thalos = state.worlds.find((w) => w.id === 'thalos');
    thalos.surveyed = false;
    state.resources.xenocrystal = 0;
    state.credits = 90;
    state.stats.scans = 1;
    state.log = state.log.slice(1);
    return;
  }
  if (shot === 'survey') {
    state.sol = 2;
    state.solClock = 7 * 60 + 41;
    const mirell = state.worlds.find((w) => w.id === 'mirell');
    const pos = worldPosition(mirell);
    state.ship.x = pos.x + 52;
    state.ship.y = pos.y + 30;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.atan2(pos.y - state.ship.y, pos.x - state.ship.x);
    state.ship.fuel = 55;
    state.ship.hull = 88;
    giveDiscovery(state, 'thalos', missionClock(state));
    giveDiscovery(state, 'kessar', missionClock(state));
    state.log = state.log.slice(0, 2);
    state.scan = {
      near: { kind: 'world', ref: mirell, pos, distance: 20 },
      progress: 0.62,
    };
    state.targetId = 'mirell';
    return;
  }
  if (shot === 'end') {
    state.sol = 3;
    state.solClock = 11 * 60 + 5;
    state.ship.fuel = 41;
    state.ship.hull = 84;
    state.credits = 0;
    for (const world of state.worlds) {
      giveDiscovery(state, world.id, missionClock(state));
    }
    state.beltSurveyed = true;
    state.resources[BELT.resource] += BELT.resourceAmount;
    state.credits += BELT.creditValue;
    addLog(state, `Surveyed ${BELT.name} — ${BELT.resourceAmount} ${RESOURCES[BELT.resource].unit} of ${RESOURCES[BELT.resource].label} hauled from the wreckage, +${BELT.creditValue} CR. ${BELT.hint}`);
    const elapsed = state.solClock + (state.sol - 1) * 60;
    state.endStats = {
      credits: state.credits,
      sites: 6,
      total: 6,
      elapsedSeconds: Math.round(elapsed),
      hull: Math.round(state.ship.hull),
      distance: 48210,
      grade: 'A — FINE SURVEY',
    };
    state.endReason = 'REPORT FILED';
    state.phase = 'complete';
    return;
  }
  // Unknown shot name: plain live play, frozen on the opening chart.
  state.phase = 'playing';
}
