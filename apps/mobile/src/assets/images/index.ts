/**
 * Centralized image asset exports.
 *
 * Usage:
 *   import { logoSmall, logoMedium, logoLarge } from '../assets/images';
 */

/** 64×64 icon — use in headers, nav bars */
export const logoSmall = require('./logo-small.png');

/** 128×128 icon — use in auth screens, cards */
export const logoMedium = require('./logo-medium.png');

/** 256×256 icon — use in splash, onboarding */
export const logoLarge = require('./logo-large.png');

/** Full horizontal logo with wordmark — use where space allows */
export const logoFull = require('./logo-full.png');

/** App icon (1024×1024) — used by Expo for store icons */
export const appIcon = require('./icon.png');
