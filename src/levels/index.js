/**
 * Level registry for G1721: Eclipse Astrolabe.
 */

import { LEVEL_1 } from './level1.js';
import { LEVEL_2 } from './level2.js';
import { LEVEL_3 } from './level3.js';
import { LEVEL_4 } from './level4.js';

export const LEVELS = [LEVEL_1, LEVEL_2, LEVEL_3, LEVEL_4];

export function getLevelById(id) {
  return LEVELS.find((l) => l.id === Number(id)) || LEVELS[0];
}
