/**
 * Level 1: The Forgotten Observatory (Easy)
 * Introduces exploration, jumping, star-chart fragments, telescope star-bearing observation,
 * basic optical mirror alignment, and the 2-ring Eclipse Astrolabe.
 */

export const LEVEL_1 = {
  id: 1,
  name: 'The Forgotten Observatory',
  subtitle: 'Act I — Awakening Above the Cloud Sea',
  difficulty: 'Easy',
  dawnDuration: 240,
  theme: {
    skyTop: '#070b1a',
    skyMid: '#151c42',
    skyHorizon: '#2a2458',
    cloudColor: 'rgba(130, 150, 220, 0.16)',
    architecture: 'marble',
  },
  description:
    'Explore a tranquil marble observatory floating above midnight clouds. Recover three star-chart fragments, record three star bearings through the primary telescope, align the optical mirror, and calibrate the first Eclipse Astrolabe.',
  bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 850, abyssY: 820 },
  spawn: { x: 130, y: 560 },

  platforms: [
    { id: 'l1_west', x: 50, y: 620, w: 460, h: 48, style: 'balcony' },
    { id: 'l1_step1', x: 420, y: 540, w: 110, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l1_alcove_w', x: 170, y: 465, w: 220, h: 22, oneWay: true, style: 'ledge' },
    { id: 'l1_center', x: 560, y: 560, w: 540, h: 48, style: 'balcony' },
    { id: 'l1_step2', x: 640, y: 470, w: 140, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l1_alcove_c', x: 820, y: 395, w: 240, h: 22, oneWay: true, style: 'ledge' },
    { id: 'l1_east', x: 1150, y: 510, w: 540, h: 52, style: 'balcony' },
    { id: 'l1_step3', x: 1140, y: 435, w: 110, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l1_alcove_e', x: 1270, y: 365, w: 240, h: 22, oneWay: true, style: 'ledge' },
  ],

  crumblingTiles: [],
  ladders: [],

  checkpoints: [
    { id: 'l1_cp1', x: 130, y: 620 },
    { id: 'l1_cp2', x: 1200, y: 510 },
  ],

  fragments: [
    { id: 'l1_f1', x: 260, y: 430, clueName: 'Polaris Meridian (45°)', hint: 'Look for Polaris in the northwest quadrant.' },
    { id: 'l1_f2', x: 940, y: 360, clueName: 'Vega Zenith Arc (120°)', hint: 'Vega shines high along the central meridian.' },
    { id: 'l1_f3', x: 1420, y: 330, clueName: 'Aldebaran Horizon', hint: 'Aldebaran rises toward the northeast.' },
  ],

  telescopes: [
    {
      id: 'l1_tel1',
      name: 'Primary Brass Telescope',
      x: 700,
      y: 560,
      skyOriginX: 0,
      skyOriginY: 90,
      hint: 'Aim at Polaris, Vega, and Aldebaran to record three intersecting bearings.',
    },
  ],

  emitters: [
    { id: 'l1_em1', x: 610, y: 520, angleDeg: 0, color: '#38e8ff', active: true },
  ],

  mirrors: [
    { id: 'l1_m1', label: 'Collimator Mirror', x: 920, y: 520, angleDeg: 105, halfLength: 28, rotatable: true },
  ],

  apertures: [
    { id: 'l1_ap1', label: 'Zenith Prism Receptor', x: 920, y: 350, radius: 22, requiredColor: '#38e8ff' },
  ],

  blockers: [],

  shadowZones: [
    {
      id: 'l1_pen_intro',
      kind: 'penumbra',
      shape: 'rect',
      x: 1370,
      y: 285,
      w: 110,
      h: 80,
      moveAmpX: 30,
      moveSpeed: 0.55,
    },
  ],

  astrolabePos: { x: 1370, y: 510 },
  beacon: { x: 1580, y: 510, name: 'First Observatory Beacon' },

  astrolabe: {
    id: 'l1_astro',
    name: 'Forgotten Observatory Astrolabe',
    requiredBearings: 3,
    triangulationTarget: { x: 0, y: -110, toleranceRadius: 48 },
    rings: [
      { id: 'outer', name: 'Outer Ecliptic Ring', initialDeg: 0, targetDeg: 45, toleranceDeg: 8, stepDeg: 15, color: '#f2c15a' },
      { id: 'inner', name: 'Inner Stellar Ring', initialDeg: 270, targetDeg: 120, toleranceDeg: 8, stepDeg: 15, color: '#38e8ff' },
    ],
  },

  skyChart: {
    stars: [
      { id: 'polaris', name: 'Polaris Minor', constellation: 'Ursa', x: -48, y: -34, magnitude: 1.9, isTarget: true, stationOffsetX: -120, stationOffsetY: -10 },
      { id: 'vega', name: 'Vega Prime', constellation: 'Lyra', x: 0, y: -26, magnitude: 0.1, isTarget: true, stationOffsetX: 0, stationOffsetY: 10 },
      { id: 'aldebaran', name: 'Aldebaran', constellation: 'Taurus', x: 48, y: -34, magnitude: 0.85, isTarget: true, stationOffsetX: 120, stationOffsetY: -10 },
      { id: 'decoy_1', name: 'Denebola', constellation: 'Leo', x: -165, y: -120, magnitude: 2.1, isTarget: false },
      { id: 'decoy_2', name: 'Castor', constellation: 'Gemini', x: 155, y: -135, magnitude: 1.6, isTarget: false },
      { id: 'decoy_3', name: 'Mirfak', constellation: 'Perseus', x: -95, y: -165, magnitude: 1.8, isTarget: false },
    ],
  },

  tutorials: [
    { x1: 40, x2: 430, text: 'Move with A/D or Arrow Keys. Press Space to Jump onto the upper alcove for your first Star-Chart Fragment.' },
    { x1: 540, x2: 830, text: 'Stand by the Brass Telescope and press E to observe the night sky and record 3 star bearings.' },
    { x1: 840, x2: 1120, text: 'Stand near the Optical Mirror and press Q / R (or click) to bounce the cyan beam upward into the Prism Receptor!' },
    { x1: 1150, x2: 1690, text: 'Press E at the Central Astrolabe to align its rings to the triangulated coordinates, then activate the Control Beacon!' },
  ],
};
