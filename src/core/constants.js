/**
 * Core constants, color palette, physics tuning, and state enums for G1721: Eclipse Astrolabe.
 */

export const PALETTE = {
  midnightNavy: '#070b1a',
  deepIndigo: '#131636',
  celestialPurple: '#2c1f54',
  softViolet: '#7c5cbf',
  electricCyan: '#38e8ff',
  moonlightSilver: '#e2eafc',
  antiqueGold: '#f2c15a',
  solarAmber: '#ff8c3a',
  crimsonUmbra: '#ff3b5c',
  emeraldValid: '#3de69c',
  stoneLight: '#8c94b8',
  stoneDark: '#262b4a',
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
