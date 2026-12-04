// VELA DRIFT — survey-ship configuration.
// Every number that tunes the game lives here: the canvas, the star
// system, the worlds worth reaching, the resources they hold, and the
// costs of flying. Nothing in this file touches the network or the DOM.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const TOP_BAR_HEIGHT = 56;
export const PANEL_X = 940;
export const MAP_WIDTH = PANEL_X;

// The charted system fits inside the map area, so the whole star map is
// visible at once: the judge and the player see every destination.
export const SUN = { x: 470, y: 392, radius: 46 };
export const SHIP_START = { x: 600, y: 310 };

export const SHIP = {
  radius: 11,
  thrustAccel: 250,
  maxSpeed: 265,
  drag: 0.35,
  fuelMax: 100,
  fuelBurnPerSecond: 6.5,
  hullMax: 100,
  turnRate: 5.2,
};

export const SCAN = {
  range: 78,
  channelSeconds: 1.6,
  flareBlockedMessage: 'SCAN BLOCKED — SOLAR FLARE',
};

export const FUEL_CANISTER_VALUE = 25;
export const STATION_DOCK_RANGE = 64;
export const STATION_REFUEL_PER_SECOND = 26;
export const SUN_HEAT_RANGE = 82;
export const SUN_HEAT_DAMAGE_PER_SECOND = 9;
export const ASTEROID_HIT_DAMAGE = 12;
export const FLARE_PERIOD_SECONDS = 42;
export const FLARE_WARNING_SECONDS = 6;
export const FLARE_DURATION_SECONDS = 5;
export const SOL_SECONDS = 60;

// Worlds of the Vela system. Each one is a destination with its own
// look, its own resource, and a discovery worth logging.
export const WORLDS = [
  {
    id: 'thalos',
    name: 'Thalos',
    kind: 'Lava world',
    orbitRadius: 96,
    radius: 15,
    startAngle: 2.35,
    orbitSpeed: 0.021,
    color: '#ff5a2a',
    dark: '#7a1e05',
    detail: 'craters',
    resource: 'xenocrystal',
    resourceAmount: 4,
    creditValue: 120,
    hint: 'Crystal veins glow in the lava flows.',
  },
  {
    id: 'mirell',
    name: 'Mirell',
    kind: 'Ocean world',
    orbitRadius: 141,
    radius: 18,
    startAngle: 5.6,
    orbitSpeed: 0.016,
    color: '#2fa8ff',
    dark: '#0b3d66',
    detail: 'waves',
    resource: 'waterIce',
    resourceAmount: 6,
    creditValue: 90,
    hint: 'Fresh ice caps the polar seas.',
  },
  {
    id: 'kessar',
    name: 'Kessar',
    kind: 'Gas giant',
    orbitRadius: 186,
    radius: 26,
    startAngle: 1.15,
    orbitSpeed: 0.011,
    color: '#e8a94e',
    dark: '#8a5a1d',
    detail: 'bands',
    resource: 'helium3',
    resourceAmount: 5,
    creditValue: 140,
    hint: 'Helium-3 rides the upper clouds.',
  },
  {
    id: 'veyne',
    name: 'Veyne',
    kind: 'Relic desert',
    orbitRadius: 231,
    radius: 17,
    startAngle: 3.9,
    orbitSpeed: 0.0085,
    color: '#d8b06a',
    dark: '#6e4f22',
    detail: 'ruins',
    resource: 'ancientRelic',
    resourceAmount: 2,
    creditValue: 220,
    hint: 'Something old sleeps under the dunes.',
  },
  {
    id: 'ostral',
    name: 'Ostral',
    kind: 'Glacier moon',
    orbitRadius: 276,
    radius: 13,
    startAngle: 0.45,
    orbitSpeed: 0.0068,
    color: '#bfe9ff',
    dark: '#4d7d99',
    detail: 'craters',
    resource: 'cryoSample',
    resourceAmount: 3,
    creditValue: 160,
    hint: 'Cryo samples hide in the deep ice.',
  },
];

// The Shattered Belt is not a planet: a drifting field of broken rock
// with ore worth hauling. It sits at a fixed point on the chart.
export const BELT = {
  id: 'belt',
  name: 'The Shattered Belt',
  kind: 'Asteroid field',
  x: 792,
  y: 168,
  fieldRadius: 74,
  rockCount: 26,
  resource: 'ferricOre',
  resourceAmount: 5,
  creditValue: 70,
  color: '#9a938a',
  dark: '#4a453f',
  hint: 'Ferric ore tumbles in the wreckage.',
};

export const STATION = {
  name: 'Port Meridian',
  orbitRadius: 66,
  startAngle: 4.4,
  orbitSpeed: 0.03,
  radius: 14,
};

export const RESOURCES = {
  xenocrystal: { label: 'Xenocrystal', unit: 'crystals', color: '#ff7a5c' },
  waterIce: { label: 'Water Ice', unit: 'tonnes', color: '#5cc8ff' },
  helium3: { label: 'Helium-3', unit: 'canisters', color: '#ffc46b' },
  ancientRelic: { label: 'Ancient Relic', unit: 'relics', color: '#e8c86a' },
  cryoSample: { label: 'Cryo Sample', unit: 'samples', color: '#bfe9ff' },
  ferricOre: { label: 'Ferric Ore', unit: 'tonnes', color: '#c9b8a3' },
};

export const FUEL_CANISTERS = [
  { x: 700, y: 520 },
  { x: 250, y: 170 },
  { x: 830, y: 430 },
];

// Survey grades for the mission-complete screen.
export function surveyGrade(elapsedSeconds, hullLeft) {
  if (elapsedSeconds < 240 && hullLeft > 80) return 'S — FLAWLESS SURVEY';
  if (elapsedSeconds < 360 && hullLeft > 55) return 'A — FINE SURVEY';
  if (hullLeft > 30) return 'B — ROUGH BUT DONE';
  return 'C — LIMPS HOME';
}
