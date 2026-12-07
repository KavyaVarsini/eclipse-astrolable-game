/**
 * Core constants, color palette, physics tuning, and state enums for G1721: Eclipse Astrolabe.
 */

export const PALETTE = {
  midnightNavy: '#110509',
  deepIndigo: '#240a14',
  celestialPurple: '#4b1224',
  softViolet: '#c95b7b',
  electricCyan: '#ff4d6d',
  moonlightSilver: '#f8e9ee',
  antiqueGold: '#eab696',
  solarAmber: '#ff9642',
  crimsonUmbra: '#ff1f44',
  emeraldValid: '#4ce6a6',
  stoneLight: '#a68492',
  stoneDark: '#2e1824',
};

export const PHYSICS = {
  gravity: 1350,
  maxFallSpeed: 820,
  moveAccel: 2200,
  moveDecel: 2600,
  airControl: 0.72,
  maxSpeed: 275,
  penumbraSpeedFactor: 0.82,
  jumpVelocity: -565,
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  playerWidth: 28,
  playerHeight: 46,
  crumbleDuration: 2.0,       // Exact 2-second collapse timer after stepping on tile
  crumbleReformTime: 6.5,     // Time before collapsed tile reforms (or instant on checkpoint)
  umbraGraceTime: 0.45,       // Grace window before deep umbra forces respawn
  interactRadius: 68,
};

export const GAME_STATES = {
  MENU: 'menu',
  LEVEL_INTRO: 'level_intro',
  SITE_BRIEFING: 'site_briefing',
  PLAYING: 'playing',
  TELESCOPE: 'telescope',
  ASTROLABE: 'astrolabe',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
  VICTORY_CINEMATIC: 'victory_cinematic',
  VICTORY: 'victory',
};

export const LOGICAL_VIEWPORT = {
  width: 1280,
  height: 720,
};

export const SCORING = {
  starFragment: 250,
  bearingDiscovered: 400,
  triangulationLock: 600,
  apertureActivated: 500,
  astrolabeSolved: 1000,
  levelBaseClear: 1200,
  timeBonusPerSec: 12,
  noHazardPenaltyBonus: 500,
};
