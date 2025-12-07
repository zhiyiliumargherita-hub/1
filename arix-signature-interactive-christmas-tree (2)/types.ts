export enum TreeState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE'
}

export interface DualPosition {
  tree: [number, number, number];
  scatter: [number, number, number];
}

export interface SceneConfig {
  particleCount: number;
  ornamentCount: number;
  treeHeight: number;
  treeRadius: number;
}