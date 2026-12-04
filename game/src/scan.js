// VELA DRIFT — scanning, discovery, and the survey log.
// Flying up to a world is only half the job: hold a scan, read what
// the world is hiding, and write it into the log. Each discovery pays
// credits and changes what the next leg of the route is worth.

import { BELT, RESOURCES, SCAN, surveyGrade } from './config.js';
import {
  addLog,
  addParticles,
  addPopup,
  allSurveyed,
  flashMessage,
  stationPosition,
  surveyedCount,
  totalSites,
} from './world.js';

export function scanTargetName(near) {
  if (!near) return '';
  if (near.kind === 'world') return near.ref.name;
  if (near.kind === 'belt') return BELT.name;
  return 'Port Meridian';
}

export function beginScan(state, near) {
  if (state.flare.state === 'active') {
    flashMessage(state, SCAN.flareBlockedMessage);
    return;
  }
  if (near.kind === 'station') return;
  if (near.kind === 'world' && near.ref.surveyed) {
    flashMessage(state, `${near.ref.name.toUpperCase()} ALREADY SURVEYED`);
    return;
  }
  if (near.kind === 'belt' && state.beltSurveyed) {
    flashMessage(state, 'THE SHATTERED BELT IS ALREADY SURVEYED');
    return;
  }
  state.scan = { near, progress: 0 };
}

export function updateScan(state, dt) {
  if (!state.scan) return;
  const { near } = state.scan;
  // The scan breaks if the ship drifts out of range or a flare hits.
  const ship = state.ship;
  const dist = Math.hypot(ship.x - near.pos.x, ship.y - near.pos.y);
  const limit = near.kind === 'belt' ? 110 : SCAN.range + 30;
  if (dist > limit || state.flare.state === 'active') {
    state.scan = null;
    flashMessage(state, 'SCAN INTERRUPTED');
    return;
  }
  state.scan.progress += dt / SCAN.channelSeconds;
  if (Math.random() < 0.5) {
    addParticles(state, near.pos.x, near.pos.y, '#7dd7ff', 1, 26);
  }
  if (state.scan.progress >= 1) {
    completeScan(state);
  }
}

function completeScan(state) {
  const { near } = state.scan;
  state.scan = null;
  state.stats.scans += 1;
  if (near.kind === 'world') {
    const world = near.ref;
    world.surveyed = true;
    const info = RESOURCES[world.resource];
    state.resources[world.resource] += world.resourceAmount;
    state.credits += world.creditValue;
    addParticles(state, near.pos.x, near.pos.y, world.color, 26, 150);
    addPopup(state, near.pos.x, near.pos.y - world.radius - 14, `+${world.creditValue} CR`, '#ffd76b');
    addLog(state, `Surveyed ${world.name} (${world.kind}) — ${world.resourceAmount} ${info.unit} of ${info.label} secured, +${world.creditValue} CR. ${world.hint}`);
    flashMessage(state, `DISCOVERY — ${world.name.toUpperCase()}: ${info.label.toUpperCase()} +${world.creditValue} CR`);
  } else if (near.kind === 'belt') {
    state.beltSurveyed = true;
    const info = RESOURCES[BELT.resource];
    state.resources[BELT.resource] += BELT.resourceAmount;
    state.credits += BELT.creditValue;
    addParticles(state, near.pos.x, near.pos.y, '#c9b8a3', 26, 150);
    addPopup(state, near.pos.x, near.pos.y - 30, `+${BELT.creditValue} CR`, '#ffd76b');
    addLog(state, `Surveyed ${BELT.name} — ${BELT.resourceAmount} ${info.unit} of ${info.label} hauled from the wreckage, +${BELT.creditValue} CR. ${BELT.hint}`);
    flashMessage(state, `DISCOVERY — ${BELT.name.toUpperCase()}: ${info.label.toUpperCase()} +${BELT.creditValue} CR`);
  }
  if (allSurveyed(state)) {
    addLog(state, 'All six sites surveyed. Return to Port Meridian and file the report to complete the mission.');
    flashMessage(state, 'SURVEY COMPLETE — RETURN TO PORT MERIDIAN');
  }
}

export function tryDockAction(state, near) {
  if (!near || near.kind !== 'station') return false;
  // Refuelling at the station is continuous while docked (see main.js);
  // the E key here is for filing the finished survey report.
  if (allSurveyed(state)) {
    finishMission(state, 'REPORT FILED');
    return true;
  }
  if (state.ship.fuel < 100) {
    flashMessage(state, 'DOCKED — REFUELLING… SURVEY ALL SITES, THEN PRESS E TO FILE THE REPORT');
  } else {
    flashMessage(state, 'FUEL FULL — SURVEY ALL SITES, THEN PRESS E HERE TO FILE THE REPORT');
  }
  return true;
}

export function finishMission(state, reason) {
  state.phase = 'complete';
  state.endReason = reason;
  const elapsed = state.solClock + (state.sol - 1) * 60;
  state.endStats = {
    credits: state.credits,
    sites: surveyedCount(state),
    total: totalSites(state),
    elapsedSeconds: Math.round(elapsed),
    hull: Math.round(state.ship.hull),
    distance: Math.round(state.stats.distance),
    grade: surveyGrade(elapsed, state.ship.hull),
  };
  addLog(state, `Mission complete — report filed at Port Meridian. ${state.credits} CR earned across ${surveyedCount(state)} sites.`);
}

export function endGame(state, reason) {
  state.phase = 'over';
  state.endReason = reason;
  const elapsed = state.solClock + (state.sol - 1) * 60;
  state.endStats = {
    credits: state.credits,
    sites: surveyedCount(state),
    total: totalSites(state),
    elapsedSeconds: Math.round(elapsed),
    hull: Math.round(state.ship.hull),
    distance: Math.round(state.stats.distance),
    grade: 'MISSION FAILED',
  };
  addLog(state, `Mission failed — ${reason.toLowerCase()}.`);
}
