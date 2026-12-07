/**
 * Level 3: The Umbra Labyrinth (Hard)
 * Features overlapping oscillating umbra & penumbra shadow cycles,
 * restricted telescope observation windows, 3 telescope stations,
 * a secondary conduit astrolabe, 3 mirrors + 2 apertures, and rapid crumbling chains.
 */

export const LEVEL_3 = {
  id: 3,
  name: 'The Umbra Labyrinth',
  subtitle: 'Act III — Chambers of the Shifting Eclipse',
  difficulty: 'Hard',
  dawnDuration: 360,
  theme: {
    skyTop: '#0d0307',
    skyMid: '#260814',
    skyHorizon: '#4a1122',
    cloudColor: 'rgba(180, 70, 95, 0.2)',
    architecture: 'labyrinth',
  },
  description:
    'Inside the great celestial dome, rhythmic solar umbras sweep across the corridors and obscure telescope sightlines. Time your crossings during safe windows, unlock the Conduit Astrolabe, align three mirrors across dual beams, and restore the Master Astrolabe.',
  bounds: { minX: 0, maxX: 2500, minY: 0, maxY: 1050, abyssY: 1010 },
  spawn: { x: 100, y: 680 },

  platforms: [
    { id: 'l3_west', x: 40, y: 740, w: 390, h: 48, style: 'balcony' },
    { id: 'l3_step_w', x: 350, y: 645, w: 95, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l3_conduit_plat', x: 780, y: 740, w: 300, h: 44, style: 'balcony' },
    { id: 'l3_move_up', x: 1010, y: 580, w: 110, h: 22, moveType: 'vertical', rangeY: 95, speed: 1.05, phase: 0, style: 'brass_lift' },
    { id: 'l3_upper_catwalk', x: 1130, y: 420, w: 590, h: 36, style: 'balcony' },
    { id: 'l3_lower_hub', x: 1140, y: 740, w: 590, h: 46, style: 'balcony' },
    { id: 'l3_bridge_gate', x: 1620, y: 580, w: 160, h: 22, opensOnSubAstrolabe: true, style: 'energy_bridge' },
    { id: 'l3_move_east', x: 1790, y: 690, w: 110, h: 22, moveType: 'horizontal', rangeX: 70, speed: 1.15, phase: 1.1, style: 'brass_lift' },
    { id: 'l3_east_terrace', x: 1920, y: 680, w: 520, h: 48, style: 'balcony' },
    { id: 'l3_step_e', x: 2060, y: 585, w: 120, h: 20, oneWay: true, style: 'ledge' },
    { id: 'l3_alcove_e', x: 2210, y: 500, w: 210, h: 22, oneWay: true, style: 'ledge' },
  ],

  crumblingTiles: [
    { id: 'l3_c1', x: 470, y: 740, w: 90, h: 22 },
    { id: 'l3_c2', x: 580, y: 740, w: 90, h: 22 },
    { id: 'l3_c3', x: 685, y: 740, w: 80, h: 22 },
    { id: 'l3_c4', x: 1755, y: 740, w: 80, h: 22 },
  ],

  ladders: [
    { id: 'l3_lad_mid', x: 1290, y: 420, w: 36, h: 320 },
  ],

  checkpoints: [
    { id: 'l3_cp1', x: 110, y: 740 },
    { id: 'l3_cp2', x: 830, y: 740 },
    { id: 'l3_cp3', x: 1960, y: 680 },
  ],

  fragments: [
    { id: 'l3_f1', x: 395, y: 605, clueName: 'Altair Horizon (135°)', hint: 'West Alcove sighting.' },
    { id: 'l3_f2', x: 1210, y: 380, clueName: 'Cygnus Eclipse Window (270°)', hint: 'Wait for the dome umbra to recede at the Upper Catwalk.' },
    { id: 'l3_f3', x: 2310, y: 460, clueName: 'Spica Vault Key (45°)', hint: 'Power the Conduit Astrolabe (60°, 240°) to unlock the gold emitter.' },
  ],

  telescopes: [
    {
      id: 'l3_tel_west',
      name: 'West Alcove Telescope',
      x: 290,
      y: 740,
      skyOriginX: -140,
      skyOriginY: 90,
      hint: 'Sight Altair before crossing the crumbling bridge.',
    },
    {
      id: 'l3_tel_upper',
      name: 'Upper Dome Telescope',
      x: 1185,
      y: 420,
      skyOriginX: 0,
      skyOriginY: 110,
      hint: 'Watch the eclipse cycle! Operate during the clear sky window.',
    },
    {
      id: 'l3_tel_east',
      name: 'East Vault Telescope',
      x: 2040,
      y: 680,
      skyOriginX: 150,
      skyOriginY: 85,
      hint: 'Sight Spica between passing penumbra waves.',
    },
  ],

  emitters: [
    { id: 'l3_em_cyan', x: 1190, y: 545, angleDeg: 0, color: '#ff4d6d', active: true },
    { id: 'l3_em_gold', x: 1680, y: 380, angleDeg: 180, color: '#eab696', active: false, requiresSubAstrolabe: true },
  ],

  mirrors: [
    { id: 'l3_m1', label: 'Upper Hub Mirror', x: 1480, y: 545, angleDeg: 10, halfLength: 28, rotatable: true },
    { id: 'l3_m2', label: 'Lower Hub Mirror', x: 1480, y: 700, angleDeg: 80, halfLength: 28, rotatable: true },
    { id: 'l3_m3', label: 'Solar Dome Mirror', x: 1380, y: 380, angleDeg: 10, halfLength: 28, rotatable: true },
  ],

  apertures: [
    { id: 'l3_ap_cyan', label: 'Crimson Labyrinth Core', x: 1690, y: 700, radius: 22, requiredColor: '#ff4d6d' },
    { id: 'l3_ap_gold', label: 'Solar Zenith Core', x: 1380, y: 240, radius: 22, requiredColor: '#eab696' },
  ],

  blockers: [
    { id: 'l3_gate', x: 1710, y: 590, w: 22, h: 150, opensOnSubAstrolabe: true },
  ],

  shadowZones: [
    {
      id: 'l3_umbra_bridge',
      kind: 'oscillating_umbra',
      shape: 'rect',
      x: 540,
      y: 650,
      w: 155,
      h: 120,
      cyclePeriod: 9.0,
      activeDuration: 3.0,
      warningDuration: 1.6,
      phaseOffset: 1.5,
    },
    {
      id: 'l3_umbra_tel2',
      kind: 'oscillating_umbra',
      shape: 'circle',
      x: 1185,
      y: 385,
      radius: 75,
      cyclePeriod: 11.0,
      activeDuration: 3.2,
      warningDuration: 1.8,
      phaseOffset: 0.0,
      blocksTelescope: true,
    },
    {
      id: 'l3_pen_tel3',
      kind: 'penumbra',
      shape: 'rect',
      x: 1950,
      y: 590,
      w: 175,
      h: 110,
      cyclePeriod: 10.0,
      activeDuration: 3.8,
      warningDuration: 1.5,
      phaseOffset: 4.5,
      blocksTelescope: true,
    },
  ],

  subAstrolabePos: { x: 885, y: 740 },
  subAstrolabe: {
    id: 'l3_sub_astro',
    name: 'Conduit Sub-Astrolabe',
    requiredBearings: 0,
    triangulationTarget: { x: 0, y: 0, toleranceRadius: 999 },
    rings: [
      { id: 'conduit_a', name: 'Conduit Outer', initialDeg: 0, targetDeg: 60, toleranceDeg: 8, stepDeg: 15, color: '#eab696' },
      { id: 'conduit_b', name: 'Conduit Inner', initialDeg: 90, targetDeg: 240, toleranceDeg: 8, stepDeg: 15, color: '#ff4d6d' },
    ],
  },

  astrolabePos: { x: 2180, y: 680 },
  beacon: { x: 2350, y: 680, name: 'Third Observatory Beacon' },

  astrolabe: {
    id: 'l3_astro',
    name: 'Umbra Labyrinth Master Astrolabe',
    requiredBearings: 3,
    triangulationTarget: { x: 20, y: -115, toleranceRadius: 48 },
    rings: [
      { id: 'outer', name: 'Umbra Outer Ring', initialDeg: 30, targetDeg: 135, toleranceDeg: 8, stepDeg: 15, color: '#eab696' },
      { id: 'middle', name: 'Dome Azimuth Ring', initialDeg: 180, targetDeg: 270, toleranceDeg: 8, stepDeg: 15, color: '#c95b7b' },
      { id: 'inner', name: 'Zenith Core Ring', initialDeg: 315, targetDeg: 45, toleranceDeg: 8, stepDeg: 15, color: '#ff4d6d' },
    ],
  },

  skyChart: {
    stars: [
      { id: 'altair', name: 'Altair', constellation: 'Aquila', x: -52, y: -22.75, magnitude: 0.76, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'cygnus', name: 'Cygnus Zenith', constellation: 'Cygnus', x: 11, y: -13.75, magnitude: 1.25, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'spica', name: 'Spica', constellation: 'Virgo', x: 78.5, y: -25, magnitude: 0.97, isTarget: true, stationOffsetX: 0, stationOffsetY: 0 },
      { id: 'decoy_1', name: 'Fomalhaut', constellation: 'Piscis Austrinus', x: -165, y: -140, magnitude: 1.16, isTarget: false },
      { id: 'decoy_2', name: 'Regulus', constellation: 'Leo', x: 170, y: -125, magnitude: 1.35, isTarget: false },
    ],
  },

  tutorials: [
    { x1: 770, x2: 1050, text: 'Activate the Conduit Sub-Astrolabe (60°, 240°) to unlock the Solar Gold Emitter and Eastern Gate!' },
    { x1: 1120, x2: 1440, text: 'Warning: Amber outlines telegraph incoming Umbra cycles! Observe with the Upper Telescope during clear windows.' },
  ],
};
