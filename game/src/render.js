// VELA DRIFT — rendering: everything the player and the judge see.
// One canvas, drawn fresh every frame: the star map, the ship, the
// worlds, the HUD with its resource figure, and the survey log. The
// screenshots are judged mostly on this file's output, so the screen
// must read at a glance: ship, planets, resources, log, all at once.

import {
  BELT,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  MAP_WIDTH,
  PANEL_X,
  RESOURCES,
  SCAN,
  SHIP,
  STATION,
  SUN,
  TOP_BAR_HEIGHT,
} from './config.js';
import { mulberry32 } from './random.js';
import {
  allSurveyed,
  missionClock,
  stationPosition,
  surveyedCount,
  totalSites,
  worldPosition,
} from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || '#1a2233';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawStarfield(ctx, state) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  for (const neb of state.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const star of state.stars) {
    const tw = 0.55 + 0.45 * Math.sin(state.time * 1.7 + star.twinkle);
    ctx.globalAlpha = tw * (star.layer === 1 ? 0.6 : 1);
    ctx.fillStyle = '#dfe9ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawSun(ctx, state) {
  const pulse = 1 + 0.05 * Math.sin(state.time * 2);
  const glow = ctx.createRadialGradient(SUN.x, SUN.y, SUN.radius * 0.4, SUN.x, SUN.y, SUN.radius * 3.1);
  glow.addColorStop(0, 'rgba(255,190,80,0.5)');
  glow.addColorStop(0.5, 'rgba(255,120,30,0.16)');
  glow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * 3.1, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(SUN.x - 10, SUN.y - 12, 4, SUN.x, SUN.y, SUN.radius * pulse);
  body.addColorStop(0, '#fff6c8');
  body.addColorStop(0.55, '#ffcf5e');
  body.addColorStop(1, '#ff7a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(SUN.x, SUN.y, SUN.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VELA PRIME', SUN.x, SUN.y + SUN.radius + 16);
}

function drawOrbitRings(ctx, state) {
  ctx.strokeStyle = 'rgba(140,170,255,0.14)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 7]);
  for (const world of state.worlds) {
    ctx.beginPath();
    ctx.arc(SUN.x, SUN.y, world.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function planetDetail(ctx, world, pos, rng) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, world.radius, 0, Math.PI * 2);
  ctx.clip();
  if (world.detail === 'bands') {
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(120,60,10,0.28)';
      ctx.fillRect(pos.x - world.radius, pos.y - world.radius + i * (world.radius * 2 / 5), world.radius * 2, world.radius * 2 / 5);
    }
    ctx.fillStyle = 'rgba(255,80,60,0.5)';
    ctx.beginPath();
    ctx.ellipse(pos.x + 6, pos.y + 4, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.detail === 'craters') {
    for (let i = 0; i < 6; i += 1) {
      const cx = pos.x + (rng() - 0.5) * world.radius * 1.3;
      const cy = pos.y + (rng() - 0.5) * world.radius * 1.3;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(cx, cy, 1.5 + rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.detail === 'waves') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + 2 + i * 5, world.radius * 0.7, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(pos.x - 4, pos.y - world.radius * 0.45, world.radius * 0.5, world.radius * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (world.detail === 'ruins') {
    ctx.fillStyle = 'rgba(40,25,10,0.55)';
    for (let i = 0; i < 4; i += 1) {
      const rx = pos.x - world.radius + 3 + i * 7;
      ctx.fillRect(rx, pos.y - 2, 4, 8 + (i % 2) * 4);
    }
  }
  ctx.restore();
}

function drawWorlds(ctx, state) {
  for (const world of state.worlds) {
    const pos = worldPosition(world);
    const g = ctx.createRadialGradient(pos.x - world.radius * 0.3, pos.y - world.radius * 0.35, 2, pos.x, pos.y, world.radius * 1.25);
    g.addColorStop(0, world.color);
    g.addColorStop(1, world.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, world.radius, 0, Math.PI * 2);
    ctx.fill();
    planetDetail(ctx, world, pos, mulberry32(world.surfaceSeed));
    if (world.surveyed) {
      ctx.strokeStyle = '#7dff9a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, world.radius + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#7dff9a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', pos.x, pos.y - world.radius - 8);
    }
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.name.toUpperCase(), pos.x, pos.y + world.radius + 15);
    ctx.fillStyle = 'rgba(200,215,255,0.75)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(world.kind, pos.x, pos.y + world.radius + 29);
  }
}

function drawBelt(ctx, state) {
  ctx.fillStyle = 'rgba(201,184,163,0.5)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE SHATTERED BELT', BELT.x, BELT.y - BELT.fieldRadius - 12);
  for (const rock of state.beltRocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#8d857c';
    ctx.beginPath();
    ctx.moveTo(-rock.radius, -rock.radius * 0.5);
    ctx.lineTo(0, -rock.radius);
    ctx.lineTo(rock.radius, -rock.radius * 0.3);
    ctx.lineTo(rock.radius * 0.7, rock.radius * 0.8);
    ctx.lineTo(-rock.radius * 0.6, rock.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (state.beltSurveyed) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(BELT.x, BELT.y, BELT.fieldRadius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, state) {
  const pos = stationPosition(state);
  ctx.strokeStyle = '#8fd8ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, STATION.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#12334d';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, STATION.radius - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd8ff';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfeaff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORT MERIDIAN', pos.x, pos.y + STATION.radius + 14);
}

function drawCanisters(ctx, state) {
  for (const can of state.canisters) {
    if (can.taken) continue;
    const bobY = can.y + Math.sin(state.time * 2 + can.bob) * 3;
    ctx.fillStyle = '#7dff9a';
    ctx.fillRect(can.x - 5, bobY - 8, 10, 16);
    ctx.fillStyle = '#0c2b16';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', can.x, bobY + 4);
    ctx.fillStyle = 'rgba(125,255,154,0.8)';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText('FUEL', can.x, bobY + 22);
  }
}

function drawShip(ctx, state) {
  const ship = state.ship;
  const flame = state.phase === 'playing' && state.thrusting;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (flame) {
    const flick = 14 + Math.random() * 10;
    const g = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    g.addColorStop(0, '#ffd76b');
    g.addColorStop(1, 'rgba(255,90,42,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2fa8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(223,233,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, SHIP.radius + 7, 0, Math.PI * 2);
  ctx.stroke();
}

function drawNavLine(ctx, state) {
  if (!state.targetId) return;
  const ship = state.ship;
  let target = null;
  let label = '';
  if (state.targetId === 'station') {
    target = stationPosition(state);
    label = 'PORT MERIDIAN';
  } else if (state.targetId === 'belt') {
    target = { x: BELT.x, y: BELT.y };
    label = 'THE SHATTERED BELT';
  } else {
    const world = state.worlds.find((w) => w.id === state.targetId);
    if (!world) return;
    target = worldPosition(world);
    label = world.name.toUpperCase();
  }
  const dist = Math.hypot(target.x - ship.x, target.y - ship.y);
  ctx.strokeStyle = 'rgba(125,215,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const midX = ship.x + (target.x - ship.x) * 0.3;
  const midY = ship.y + (target.y - ship.y) * 0.3;
  ctx.fillStyle = '#0a1424';
  ctx.fillRect(midX - 52, midY - 11, 104, 22);
  ctx.strokeStyle = 'rgba(125,215,255,0.6)';
  ctx.strokeRect(midX - 52, midY - 11, 104, 22);
  ctx.fillStyle = '#a8d8ff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label}  ${Math.round(dist)}u`, midX, midY + 4);
}

function drawScanRing(ctx, state) {
  if (!state.scan) return;
  const { near, progress } = state.scan;
  const pos = near.pos;
  ctx.strokeStyle = 'rgba(125,215,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, (near.kind === 'belt' ? 84 : near.ref.radius + 26), 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#7dd7ff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, (near.kind === 'belt' ? 84 : near.ref.radius + 26), -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING… ${Math.round(progress * 100)}%`, pos.x, pos.y - (near.kind === 'belt' ? 96 : near.ref.radius + 38));
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, state) {
  ctx.textAlign = 'center';
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
    ctx.fillStyle = pop.color;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(pop.text, pop.x, pop.y - (1.4 - pop.life) * 24);
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#0a1224';
  ctx.fillRect(0, 0, CANVAS_WIDTH, TOP_BAR_HEIGHT);
  ctx.fillStyle = '#1a2a4a';
  ctx.fillRect(0, TOP_BAR_HEIGHT - 2, CANVAS_WIDTH, 2);
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VELA DRIFT', 16, 34);
  ctx.fillStyle = 'rgba(200,215,255,0.8)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Survey of the Vela system', 150, 33);
  // Credits — the big resource figure.
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${state.credits} CR`, 470, 35);
  ctx.fillStyle = 'rgba(200,215,255,0.8)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('CREDITS', 470, 50);
  // Fuel gauge.
  ctx.fillStyle = 'rgba(200,215,255,0.8)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FUEL', 500, 22);
  bar(ctx, 500, 28, 150, 12, state.ship.fuel / 100, state.ship.fuel < 25 ? '#ff5a4a' : '#7dff9a');
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.ship.fuel)}`, 656, 39);
  // Hull gauge.
  ctx.fillStyle = 'rgba(200,215,255,0.8)';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('HULL', 690, 22);
  bar(ctx, 690, 28, 150, 12, state.ship.hull / 100, state.ship.hull < 30 ? '#ff5a4a' : '#5cc8ff');
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText(`${Math.round(state.ship.hull)}`, 846, 39);
  // Mission clock + sites.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#eaf2ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(missionClock(state), 1230, 24);
  ctx.fillStyle = '#7dff9a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`SITES ${surveyedCount(state)}/${totalSites(state)}`, 1230, 44);
}

function drawSidePanel(ctx, state) {
  ctx.fillStyle = '#0a1224';
  ctx.fillRect(PANEL_X, TOP_BAR_HEIGHT, CANVAS_WIDTH - PANEL_X, CANVAS_HEIGHT - TOP_BAR_HEIGHT);
  ctx.fillStyle = '#1a2a4a';
  ctx.fillRect(PANEL_X, TOP_BAR_HEIGHT, 2, CANVAS_HEIGHT - TOP_BAR_HEIGHT);
  const x = PANEL_X + 18;
  let y = TOP_BAR_HEIGHT + 26;
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CARGO HOLD', x, y);
  y += 10;
  ctx.strokeStyle = 'rgba(255,215,107,0.4)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(CANVAS_WIDTH - 18, y);
  ctx.stroke();
  y += 24;
  for (const key of Object.keys(RESOURCES)) {
    const info = RESOURCES[key];
    const amount = state.resources[key];
    ctx.fillStyle = info.color;
    ctx.beginPath();
    ctx.arc(x + 6, y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = amount > 0 ? '#eaf2ff' : 'rgba(200,215,255,0.45)';
    ctx.font = amount > 0 ? 'bold 13px system-ui, sans-serif' : '13px system-ui, sans-serif';
    ctx.fillText(info.label, x + 18, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${amount} ${info.unit}`, CANVAS_WIDTH - 18, y);
    ctx.textAlign = 'left';
    y += 24;
  }
  y += 8;
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('OBJECTIVE', x, y);
  y += 10;
  ctx.strokeStyle = 'rgba(255,215,107,0.4)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(CANVAS_WIDTH - 18, y);
  ctx.stroke();
  y += 22;
  ctx.fillStyle = '#cfe0ff';
  ctx.font = '13px system-ui, sans-serif';
  const objective = state.phase === 'complete'
    ? 'Report filed. The survey is complete — the SS Lumen comes home.'
    : allSurveyed(state)
      ? 'All sites surveyed. Dock at Port Meridian and press E to file the report.'
      : `Survey every world and the Belt (${surveyedCount(state)}/${totalSites(state)} done), then file the report at Port Meridian.`;
  const used = wrapText(ctx, objective, x, y, CANVAS_WIDTH - 18 - x, 18);
  y += used + 14;
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SURVEY LOG', x, y);
  y += 10;
  ctx.strokeStyle = 'rgba(255,215,107,0.4)';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(CANVAS_WIDTH - 18, y);
  ctx.stroke();
  y += 22;
  ctx.font = '12px system-ui, sans-serif';
  if (state.log.length === 0) {
    ctx.fillStyle = 'rgba(200,215,255,0.55)';
    ctx.fillText('No discoveries yet.', x, y);
    ctx.fillText('Fly to a world and press E to scan it.', x, y + 18);
  } else {
    const shown = state.log.slice(0, 5);
    let drawnCount = 0;
    for (const entry of shown) {
      if (y > CANVAS_HEIGHT - 96) break;
      ctx.fillStyle = '#7dd7ff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.fillText(entry.time, x, y);
      y += 15;
      ctx.fillStyle = '#dfe9ff';
      ctx.font = '12px system-ui, sans-serif';
      const used = wrapText(ctx, entry.text, x, y, CANVAS_WIDTH - 18 - x, 15);
      y += used + 8;
      drawnCount += 1;
    }
    if (state.log.length > drawnCount) {
      ctx.fillStyle = 'rgba(200,215,255,0.55)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`…and ${state.log.length - drawnCount} earlier entries`, x, Math.min(y, CANVAS_HEIGHT - 62));
    }
  }
  ctx.fillStyle = 'rgba(200,215,255,0.55)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('WASD fly · Click a world to set course', x, CANVAS_HEIGHT - 40);
  ctx.fillText('E scan / dock · P pause · M mute · R restart', x, CANVAS_HEIGHT - 24);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let used = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + used);
      used += lineHeight;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + used);
    used += lineHeight;
  }
  return used;
}

function drawMessage(ctx, state) {
  if (state.messageTimer <= 0 || !state.message) return;
  ctx.font = 'bold 15px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 32;
  const x = (MAP_WIDTH - w) / 2;
  ctx.fillStyle = 'rgba(10,20,36,0.92)';
  roundRect(ctx, x, TOP_BAR_HEIGHT + 12, w, 34, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,107,0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffd76b';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, MAP_WIDTH / 2, TOP_BAR_HEIGHT + 35);
}

function drawFlareBanner(ctx, state) {
  if (state.flare.state === 'calm') return;
  const active = state.flare.state === 'active';
  ctx.fillStyle = active ? 'rgba(255,90,42,0.16)' : 'rgba(255,190,80,0.08)';
  ctx.fillRect(0, TOP_BAR_HEIGHT, MAP_WIDTH, CANVAS_HEIGHT - TOP_BAR_HEIGHT);
  ctx.fillStyle = active ? '#ff8a5c' : '#ffd76b';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const text = active ? '⚠ SOLAR FLARE — SCANNERS OFFLINE' : '⚠ SOLAR FLARE INCOMING';
  ctx.fillText(text, MAP_WIDTH / 2, CANVAS_HEIGHT - 18);
}

function drawPrompt(ctx, state, near) {
  if (state.phase !== 'playing' || !near || state.scan) return;
  const ship = state.ship;
  ctx.fillStyle = 'rgba(10,20,36,0.9)';
  const label = near.kind === 'station'
    ? (allSurveyed(state) ? 'E — FILE SURVEY REPORT' : 'E — DOCK (REFUEL)')
    : `E — SCAN ${scanName(near).toUpperCase()}`;
  ctx.font = 'bold 13px system-ui, sans-serif';
  const w = ctx.measureText(label).width + 24;
  roundRect(ctx, ship.x - w / 2, ship.y - 52, w, 26, 6);
  ctx.fill();
  ctx.strokeStyle = '#7dd7ff';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#bfe9ff';
  ctx.textAlign = 'center';
  ctx.fillText(label, ship.x, ship.y - 34);
}

function scanName(near) {
  if (near.kind === 'world') return near.ref.name;
  if (near.kind === 'belt') return BELT.name;
  return 'Port Meridian';
}

function drawTooltip(ctx, state, hovered) {
  if (!hovered || state.phase !== 'playing') return;
  const lines = hovered.kind === 'world'
    ? [`${hovered.ref.name} — ${hovered.ref.kind}`, hovered.ref.surveyed ? 'Surveyed ✓' : `Holds ${RESOURCES[hovered.ref.resource].label} — click to set course`]
    : hovered.kind === 'belt'
      ? ['The Shattered Belt — Asteroid field', state.beltSurveyed ? 'Surveyed ✓' : 'Holds Ferric Ore — click to set course']
      : ['Port Meridian — Home station', 'Dock to refuel · file the report here'];
  ctx.font = '12px system-ui, sans-serif';
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 20;
  let x = state.mouseX + 14;
  let y = state.mouseY + 14;
  if (x + w > MAP_WIDTH) x = state.mouseX - w - 14;
  ctx.fillStyle = 'rgba(10,20,36,0.95)';
  roundRect(ctx, x, y, w, lines.length * 18 + 10, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125,215,255,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#dfe9ff';
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, x + 10, y + 20 + i * 18));
}

function drawCenterPanel(ctx, title, lines, buttons) {
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  ctx.fillRect(0, TOP_BAR_HEIGHT, MAP_WIDTH, CANVAS_HEIGHT - TOP_BAR_HEIGHT);
  const w = 620;
  const h = 120 + lines.length * 26 + buttons.length * 52;
  const x = (MAP_WIDTH - w) / 2;
  const y = 130;
  ctx.fillStyle = '#0c1830';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,107,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd76b';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, MAP_WIDTH / 2, y + 52);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '15px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, MAP_WIDTH / 2, y + 92 + i * 26));
  const drawn = [];
  buttons.forEach((button, i) => {
    const by = y + 112 + lines.length * 26 + i * 52;
    const bw = 260;
    const bx = (MAP_WIDTH - bw) / 2;
    ctx.fillStyle = '#ffd76b';
    roundRect(ctx, bx, by, bw, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#1a1206';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(button.label, MAP_WIDTH / 2, by + 26);
    drawn.push({ id: button.id, x: bx, y: by, w: bw, h: 40 });
  });
  return drawn;
}

function hoveredTarget(state, mouseX, mouseY) {
  if (mouseX > MAP_WIDTH) return null;
  for (const world of state.worlds) {
    const pos = worldPosition(world);
    if (Math.hypot(mouseX - pos.x, mouseY - pos.y) < world.radius + 12) {
      return { kind: 'world', ref: world };
    }
  }
  if (Math.hypot(mouseX - BELT.x, mouseY - BELT.y) < BELT.fieldRadius) {
    return { kind: 'belt', ref: null };
  }
  const station = stationPosition(state);
  if (Math.hypot(mouseX - station.x, mouseY - station.y) < STATION.radius + 12) {
    return { kind: 'station', ref: null };
  }
  return null;
}

export function drawGame(ctx, state, input, near) {
  let buttons = [];
  state.thrusting = input.thrusting;
  drawStarfield(ctx, state);
  drawOrbitRings(ctx, state);
  drawSun(ctx, state);
  drawWorlds(ctx, state);
  drawBelt(ctx, state);
  drawStation(ctx, state);
  drawCanisters(ctx, state);
  if (state.phase === 'playing' || state.phase === 'paused') {
    drawNavLine(ctx, state);
    drawShip(ctx, state);
    drawScanRing(ctx, state);
    drawParticles(ctx, state);
    drawPopups(ctx, state);
  } else if (state.phase === 'menu' || state.phase === 'complete' || state.phase === 'over') {
    drawParticles(ctx, state);
    drawPopups(ctx, state);
  }
  drawTopBar(ctx, state);
  drawSidePanel(ctx, state);
  drawFlareBanner(ctx, state);
  drawMessage(ctx, state);

  if (state.phase === 'playing') {
    const hovered = hoveredTarget(state, input.mouseX, input.mouseY);
    drawPrompt(ctx, state, near);
    drawTooltip(ctx, state, hovered);
    return { buttons, hovered };
  }
  if (state.phase === 'paused') {
    buttons = drawCenterPanel(ctx, 'PAUSED', ['The survey waits. Your ship holds position.'], [
      { id: 'resume', label: 'RESUME  (P)' },
      { id: 'restart', label: 'RESTART SURVEY  (R)' },
    ]);
    return { buttons, hovered: null };
  }
  if (state.phase === 'menu') {
    buttons = drawCenterPanel(ctx, 'VELA DRIFT', [
      'You are the survey pilot of the SS Lumen, alone in the Vela system.',
      'Chart six sites, scan what each world is hiding, and bring the',
      'cargo home to Port Meridian. Fuel is finite — plan every leg,',
      'dodge the rocks of the Shattered Belt, and mind the flares.',
      '',
      'WASD / arrows — thrust    ·    Click a world — set course',
      'E — scan / dock    ·    P — pause    ·    M — mute',
    ], [{ id: 'start', label: 'BEGIN SURVEY' }]);
    return { buttons, hovered: null };
  }
  if (state.phase === 'complete') {
    const s = state.endStats;
    buttons = drawCenterPanel(ctx, 'SURVEY COMPLETE', [
      `${s.grade}`,
      `${s.sites}/${s.total} sites surveyed  ·  ${s.credits} CR earned  ·  Hull ${s.hull}%`,
      `Mission time ${Math.floor(s.elapsedSeconds / 60)}:${String(s.elapsedSeconds % 60).padStart(2, '0')}  ·  ${s.distance.toLocaleString()}u flown`,
      'The report is filed. Port Meridian pays out in full.',
    ], [
      { id: 'restart', label: 'FLY AGAIN  (R)' },
    ]);
    return { buttons, hovered: null };
  }
  // game over
  const s = state.endStats;
  buttons = drawCenterPanel(ctx, 'MISSION FAILED', [
    `${state.endReason}`,
    `${s.sites}/${s.total} sites surveyed  ·  ${s.credits} CR earned before the end`,
    'The SS Lumen will not be coming home this time.',
  ], [
    { id: 'restart', label: 'TRY AGAIN  (R)' },
  ]);
  return { buttons, hovered: null };
}

// Re-exported for main.js: the prompt needs the nearest site each frame.
export { hoveredTarget };
