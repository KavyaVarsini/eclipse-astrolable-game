/**
 * Level 2: The Shattered Balconies (Medium)
 * Introduces 2.0-second crumbling stone tiles, moving astronomical lifts,
 * dual telescope stations, a 2-mirror light chain, creeping solar penumbras, and a 3-ring astrolabe.
 */

export const LEVEL_2 = {
  id: 2,
  name: 'The Shattered Balconies',
  subtitle: 'Act II — Fractured Bridges of Starlight',
  difficulty: 'Medium',
  dawnDuration: 300,
  theme: {
    skyTop: '#13050a',
    skyMid: '#310d1b',
    skyHorizon: '#5e1a2b',
    cloudColor: 'rgba(225, 120, 125, 0.18)',
    architecture: 'shattered',
  },
  description:
    'Traverse broken stone bridges and moving brass lifts. Unstable floor tiles collapse 2 seconds after being stepped on. Use two separate telescopes, chain two optical mirrors across the chasm, and align the three-ring astrolabe.',
  bounds: { minX: 0, maxX: 2200, minY: 0, maxY: 950, abyssY: 910 },
  spawn: { x: 110, y: 560 },

  platforms: [
    { id: 'l2_start', x: 40, y: 620, w: 420, h: 46, style: 'balcony' },
    { id: 'l2_mid_west', x: 890, y: 590, w: 350, h: 44, style: 'balcony' },
    { id: 'l2_upper_m', x: 1050, y: 455, w: 220, h: 22, oneWay: true, style: 'ledge' },
    { id: 'l2_move_h', x: 1320, y: 500, w: 120, h: 22, moveType: 'horizontal', rangeX: 90, speed: 1.0, phase: 0, style: 'brass_lift' },
    { id: 'l2_mid_east', x: 1440, y: 650, w: 260, h: 40, style: 'balcony' },
    { id: 'l2_move_v', x: 1620, y: 520, w: 110, h: 22, moveType: 'vertical', rangeY: 75, speed: 1.15, phase: 0.7, style: 'brass_lift' },
    { id: 'l2_spire', x: 1730, y: 460, w: 410, h: 48, style: 'balcony' },
    { id: 'l2_alcove_nw', x: 160, y: 490, w: 190, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l2_step_nw', x: 350, y: 550, w: 95, h: 20, oneWay: true, style: 'ledge' },
  ],

  crumblingTiles: [
    { id: 'l2_c1', x: 510, y: 615, w: 96, h: 22 },
    { id: 'l2_c2', x: 640, y: 605, w: 96, h: 22 },
    { id: 'l2_c3', x: 770, y: 595, w: 96, h: 22 },
    { id: 'l2_c4', x: 1280, y: 635, w: 110, h: 22 },
  ],

  ladders: [
    { id: 'l2_lad1', x: 1080, y: 455, w: 34, h: 135 },
  ],

  checkpoints: [
    { id: 'l2_cp1', x: 120, y: 620 },
    { id: 'l2_cp2', x: 960, y: 590 },
    { id: 'l2_cp3', x: 1790, y: 460 },
  ],

  fragments: [
    { id: 'l2_f1', x: 245, y: 455, clueName: 'Sirius West Azimuth (90°)', hint: 'Observed from the West Balcony Telescope.' },
    { id: 'l2_f2', x: 1155, y: 415, clueName: 'Rigel Meridian Lock (210°)', hint: 'Align the dual mirrors across the chasm.' },
    { id: 'l2_f3', x: 1560, y: 610, clueName: 'Capella East Bearing (330°)', hint: 'Observed from the East Spire Telescope.' },
  ],

  telescopes: [
    {
      id: 'l2_tel_west',
      name: 'West Balcony Telescope',
      x: 340,
      y: 620,
      skyOriginX: -130,
      skyOriginY: 85,
      hint: 'Observe Sirius from the western balcony.',
    },
    {
      id: 'l2_tel_east',
      name: 'East Spire Telescope',
      x: 1850,
      y: 460,
      skyOriginX: 130,
      skyOriginY: 85,
      hint: 'Observe Capella and Rigel Zenith from the eastern spire.',
    },
  ],

  emitters: [
    { id: 'l2_em1', x: 930, y: 415, angleDeg: 0, color: '#ff4d6d', active: true },
  ],

  mirrors: [
    { id: 'l2_m1', label: 'Upper Relay Mirror', x: 1160, y: 415, angleDeg: 15, halfLength: 28, rotatable: true },
    { id: 'l2_m2', label: 'Lower Chasm Mirror', x: 1160, y: 550, angleDeg: 75, halfLength: 28, rotatable: true },
  ],

  apertures: [
    { id: 'l2_ap1', label: 'Shattered Bridge Receptor', x: 1490, y: 550, radius: 22, requiredColor: '#ff4d6d' },
  ],

  blockers: [],

  shadowZones: [
    {
      id: 'l2_pen1',
      kind: 'penumbra',
      shape: 'rect',
      x: 560,
      y: 500,
      w: 220,
      h: 140,
      moveAmpX: 110,
      moveSpeed: 0.65,
    },
    {
      id: 'l2_pen2',
      kind: 'penumbra',
      shape: 'rect',
      x: 1430,
      y: 540,
      w: 160,
      h: 120,
      moveAmpX: 70,
      moveSpeed: 0.8,
      phaseOffset: 1.5,
    },
  ],

  astrolabePos: { x: 1960, y: 460 },
  beacon: { x: 2080, y: 460, name: 'Second Observatory Beacon' },

  astrolabe: {
    id: 'l2_astro',
    name: 'Shattered Balconies Astrolabe',
    requiredBearings: 3,
    triangulationTarget: { x: 0, y: -110, toleranceRadius: 48 },
    rings: [
      { id: 'outer', name: 'Outer Ecliptic Ring', initialDeg: 180, targetDeg: 90, toleranceDeg: 8, stepDeg: 15, color: '#eab696' },
      { id: 'middle', name: 'Lunar Azimuth Ring', initialDeg: 45, targetDeg: 210, toleranceDeg: 8, stepDeg: 15, color: '#c95b7b' },
      { id: 'inner', name: 'Inner Stellar Ring', initialDeg: 120, targetDeg: 330, toleranceDeg: 8, stepDeg: 15, color: '#ff4d6d' },
    ],
  },

  skyChart: {
    stars: [
      { id: 'sirius', name: 'Sirius Arc', constellation: 'Canis Major', x: -52, y: -32, magnitude: -1.46, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'capella', name: 'Capella', constellation: 'Auriga', x: 52, y: -32, magnitude: 0.08, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'rigel', name: 'Rigel Zenith', constellation: 'Orion', x: 0, y: -15, magnitude: 0.13, isTarget: true, stationOffsetX: -130, stationOffsetY: 15 },
      { id: 'decoy_a', name: 'Betelgeuse', constellation: 'Orion', x: -175, y: -95, magnitude: 0.5, isTarget: false },
      { id: 'decoy_b', name: 'Procyon', constellation: 'Canis Minor', x: 165, y: -145, magnitude: 0.38, isTarget: false },
    ],
  },

  tutorials: [
    { x1: 420, x2: 880, text: 'Crumbling floor tiles crack and collapse 2 seconds after you step on them—keep moving!' },
    { x1: 900, x2: 1280, text: 'Chain Mirror 1 (upper deck) downward into Mirror 2 (lower deck), then right into the Receptor.' },
  ],
};
