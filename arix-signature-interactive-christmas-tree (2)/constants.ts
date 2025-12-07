
import { Color } from 'three';
import { SceneConfig } from './types';

export const COLORS = {
  primary: new Color('#FFD1DC'), // Pale Pink
  secondary: new Color('#FF007F'), // Hot Magenta
  accent: new Color('#E5E4E2'), // Silver
  gold: new Color('#FFD700'), // Gold
  glow: new Color('#FFC0CB'),
  white: new Color('#FFFFFF'),
};

export const CONFIG: SceneConfig = {
  particleCount: 35000,
  ornamentCount: 150,
  treeHeight: 14,
  treeRadius: 5.5,
};

export const RIBBON_CONFIG = {
  particleCount: 12000, // Increased for high density
  loops: 5,
  radiusOffset: 0.8, // Slightly further out
  width: 0.6, // Narrower for a tighter, elegant band
};
