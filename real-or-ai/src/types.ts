export interface ImagePair {
  id: number;
  real: string;
  ai: string;
}

export type ImageBatch = ImagePair[][];


export interface Manifest {
  pairs: ImagePair[];
  total: number;
}

export interface Round {
  pair: ImagePair;
  isShownReal: boolean; // true if showing real, false if showing AI
  userGuess: 'real' | 'ai' | null;
}

export type GameState = 'menu' | 'playing' | 'results';
