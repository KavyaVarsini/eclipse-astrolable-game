/**
 * Level 4: The Eclipse Sanctuary (Expert / Final Stage)
 * Combines all mechanics: 3 telescope stations with restricted observation windows,
 * 4 rotatable mirrors across twin spectral beams, rapidly crumbling bridges,
 * moving platforms, sweeping solar umbra/penumbra hazards, and a 4-ring 2-stage
 * Grand Eclipse Astrolabe ending in a grand constellation activation cinematic.
 */

export const LEVEL_4 = {
  id: 4,
  name: 'The Eclipse Sanctuary',
  subtitle: 'Act IV — Restoration of the Celestial Network',
  difficulty: 'Expert',
  dawnDuration: 420,
  theme: {
    skyTop: '#0a0205',
    skyMid: '#2d0a16',
    skyHorizon: '#6b1c2a',
    cloudColor: 'rgba(234, 182, 150, 0.16)',
    architecture: 'sanctuary',
  },
  description:
    'At the summit of the ancient sky network stands the Grand Eclipse Sanctuary. Navigate crumbling celestial arches and sweeping solar eclipses, triangulate three stars, align the four-mirror constellation array, and synchronize both stages of the four-ring Eclipse Astrolabe before sunrise.',
  bounds: { minX: 0, maxX: 2800, minY: 0, maxY: 1150, abyssY: 1100 },
  spawn: { x: 100, y: 760 },

  platforms: [
    { id: 'l4_west', x: 40, y: 820, w: 390, h: 48, style: 'balcony' },
    { id: 'l4_west_opt', x: 610, y: 640, w: 360, h: 40, style: 'balcony' },
    { id: 'l4_west_high', x: 850, y: 420, w: 220, h: 24, oneWay: true, style: 'ledge' },
    { id: 'l4_move_w', x: 460, y: 720, w: 115, h: 22, moveType: 'vertical', rangeY: 85, speed: 1.1, phase: 0, style: 'brass_lift' },
    { id: 'l4_center', x: 1160, y: 620, w: 480, h: 46, style: 'sanctuary_core' },
    { id: 'l4_center_top', x: 1210, y: 440, w: 380, h: 26, oneWay: true, style: 'ledge' },
    { id: 'l4_east_opt', x: 1790, y: 660, w: 370, h: 40, style: 'balcony' },
    { id: 'l4_east_high', x: 1750, y: 440, w: 220, h: 24, oneWay: true, style: 'ledge' },
    { id: 'l4_move_e', x: 2190, y: 720, w: 110, h: 22, moveType: 'horizontal', rangeX: 55, speed: 1.2, phase: 0.9, style: 'brass_lift' },
    { id: 'l4_east_tel', x: 2330, y: 760, w: 400, h: 48, style: 'balcony' },
    { id: 'l4_step_e', x: 2480, y: 665, w: 120, h: 20, oneWay: true, style: 'ledge' },
  ],

  crumblingTiles: [
    { id: 'l4_c1', x: 995, y: 635, w: 72, h: 22 },
    { id: 'l4_c2', x: 1080, y: 628, w: 72, h: 22 },
    { id: 'l4_c3', x: 1655, y: 635, w: 62, h: 22 },
    { id: 'l4_c4', x: 1725, y: 648, w: 58, h: 22 },
  ],

  ladders: [
    { id: 'l4_lad_w', x: 900, y: 420, w: 34, h: 220 },
    { id: 'l4_lad_c', x: 1380, y: 440, w: 34, h: 180 },
    { id: 'l4_lad_e', x: 1890, y: 440, w: 34, h: 220 },
  ],

  checkpoints: [
    { id: 'l4_cp1', x: 110, y: 820 },
    { id: 'l4_cp2', x: 1390, y: 620 },
    { id: 'l4_cp3', x: 2380, y: 760 },
  ],

  fragments: [
    { id: 'l4_f1', x: 700, y: 600, clueName: 'Stage I Corona: 60° · 180° · 300° · 90°', hint: 'Corona alignment sequence.' },
    { id: 'l4_f2', x: 1395, y: 400, clueName: 'Stage II Zenith: 150° · 270° · 45° · 315°', hint: 'Final sanctuary calibration.' },
    { id: 'l4_f3', x: 2540, y: 625, clueName: 'Fomalhaut Sanctuary Meridian', hint: 'Observe Arcturus, Antares, and Fomalhaut.' },
  ],

  telescopes: [
    {
      id: 'l4_tel_west',
      name: 'Western Horizon Telescope',
      x: 310,
      y: 820,
      skyOriginX: -150,
      skyOriginY: 95,
      hint: 'Observe Arcturus from the western threshold.',
    },
    {
      id: 'l4_tel_center',
      name: 'Sanctuary Zenith Telescope',
      x: 1300,
      y: 440,
      skyOriginX: 10,
      skyOriginY: 115,
      hint: 'Observe Antares between solar eclipse sweeps.',
    },
    {
      id: 'l4_tel_east',
      name: 'Eastern Abyss Telescope',
      x: 2440,
      y: 760,
      skyOriginX: 160,
      skyOriginY: 90,
      hint: 'Observe Fomalhaut during the clear observation window.',
    },
  ],

  emitters: [
    { id: 'l4_em_cyan', x: 640, y: 600, angleDeg: 0, color: '#ff4d6d', active: true },
    { id: 'l4_em_gold', x: 2110, y: 620, angleDeg: 180, color: '#eab696', active: true },
  ],

  mirrors: [
    { id: 'l4_m1', label: 'West Lower Mirror', x: 920, y: 600, angleDeg: 105, halfLength: 28, rotatable: true },
    { id: 'l4_m2', label: 'West Upper Mirror', x: 920, y: 380, angleDeg: 105, halfLength: 28, rotatable: true },
    { id: 'l4_m3', label: 'East Lower Mirror', x: 1840, y: 620, angleDeg: 15, halfLength: 28, rotatable: true },
    { id: 'l4_m4', label: 'East Upper Mirror', x: 1840, y: 400, angleDeg: 15, halfLength: 28, rotatable: true },
  ],

  apertures: [
    { id: 'l4_ap_cyan', label: 'Sanctuary Crimson Node', x: 1245, y: 380, radius: 22, requiredColor: '#ff4d6d' },
    { id: 'l4_ap_gold', label: 'Sanctuary Solar Node', x: 1535, y: 400, radius: 22, requiredColor: '#eab696' },
  ],

  blockers: [],

  shadowZones: [
    {
      id: 'l4_umbra_w',
      kind: 'oscillating_umbra',
      shape: 'rect',
      x: 990,
      y: 540,
      w: 150,
      h: 120,
      cyclePeriod: 9.5,
      activeDuration: 2.8,
      warningDuration: 1.6,
      phaseOffset: 0.5,
    },
    {
      id: 'l4_umbra_c',
      kind: 'oscillating_umbra',
      shape: 'circle',
      x: 1300,
      y: 410,
      radius: 76,
      cyclePeriod: 11.5,
      activeDuration: 3.0,
      warningDuration: 1.8,
      phaseOffset: 3.0,
      blocksTelescope: true,
    },
    {
      id: 'l4_pen_e',
      kind: 'penumbra',
      shape: 'rect',
      x: 1650,
      y: 550,
      w: 160,
      h: 130,
      moveAmpX: 40,
      moveSpeed: 0.9,
    },
    {
      id: 'l4_umbra_e_tel',
      kind: 'oscillating_umbra',
      shape: 'circle',
      x: 2440,
      y: 730,
      radius: 75,
      cyclePeriod: 10.5,
      activeDuration: 2.8,
      warningDuration: 1.7,
      phaseOffset: 5.5,
      blocksTelescope: true,
    },
  ],

  astrolabePos: { x: 1410, y: 620 },
  beacon: { x: 1525, y: 620, name: 'Grand Sanctuary Control Beacon' },

  astrolabe: {
    id: 'l4_astro',
    name: 'Grand Eclipse Astrolabe',
    requiredBearings: 3,
    triangulationTarget: { x: -15, y: -125, toleranceRadius: 48 },
    stages: [
      {
        id: 'stage-1',
        label: 'Stage I — Eclipse Corona Synchronization',
        ringTargets: [60, 180, 300, 90],
      },
      {
        id: 'stage-2',
        label: 'Stage II — Final Celestial Triangulation',
        ringTargets: [150, 270, 45, 315],
      },
    ],
    rings: [
      { id: 'r1', name: 'Corona Outer Ring', initialDeg: 0, targetDeg: 60, toleranceDeg: 8, stepDeg: 15, color: '#eab696' },
      { id: 'r2', name: 'Ecliptic Ring', initialDeg: 90, targetDeg: 180, toleranceDeg: 8, stepDeg: 15, color: '#ff9642' },
      { id: 'r3', name: 'Lunar Azimuth Ring', initialDeg: 150, targetDeg: 300, toleranceDeg: 8, stepDeg: 15, color: '#c95b7b' },
      { id: 'r4', name: 'Zenith Core Ring', initialDeg: 0, targetDeg: 90, toleranceDeg: 8, stepDeg: 15, color: '#ff4d6d' },
    ],
  },

  skyChart: {
    stars: [
      { id: 'arcturus', name: 'Arcturus', constellation: 'Boötes', x: -75.75, y: -26, magnitude: -0.05, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'antares', name: 'Antares', constellation: 'Scorpius', x: -3.75, y: -17, magnitude: 0.96, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'fomalhaut', name: 'Fomalhaut', constellation: 'Piscis Austrinus', x: 63.75, y: -28.25, magnitude: 1.16, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'decoy_1', name: 'Achernar', constellation: 'Eridanus', x: -175, y: -150, magnitude: 0.46, isTarget: false },
      { id: 'decoy_2', name: 'Hadar', constellation: 'Centaurus', x: 170, y: -145, magnitude: 0.61, isTarget: false },
    ],
  },

  tutorials: [
    { x1: 600, x2: 960, text: 'Redirect the Cyan Beam through both Western Mirrors into the Cyan Node above the Sanctuary.' },
    { x1: 1220, x2: 1620, text: 'The Grand Eclipse Astrolabe requires BOTH alignment stages after triangulation and twin-beam activation!' },
  ],
};
