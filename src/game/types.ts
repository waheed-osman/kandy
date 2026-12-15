export type CandyColor =
  | 'ruby'
  | 'lemon'
  | 'emerald'
  | 'sapphire'
  | 'tangerine'
  | 'amethyst';

export type SpecialType =
  | 'none'
  | 'striped-h'
  | 'striped-v'
  | 'wrapped'
  | 'color-bomb';

export interface CandyTile {
  id: string;
  color: CandyColor;
  special: SpecialType;
  isNew?: boolean;
  isPopping?: boolean;
}

export interface BoardCell {
  row: number;
  col: number;
  blocked: boolean;
  jelly: 0 | 1 | 2;
  locked: boolean;
  candy: CandyTile | null;
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type BoosterType = 'hammer' | 'free-swap' | 'shuffle';

export interface ColorGoal {
  color: CandyColor;
  target: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  moves: number;
  colorsCount: 5 | 6;
  starScores: [number, number, number];
  targetScore: number;
  requireClearAllJelly?: boolean;
  colorGoals?: ColorGoal[];
  blockedCells?: Array<[number, number]>;
  jellyLayout?: Array<[number, number, 1 | 2]>;
  lockedCells?: Array<[number, number]>;
}

export interface LevelProgress {
  unlocked: boolean;
  stars: 0 | 1 | 2 | 3;
  bestScore: number;
}

export interface SavedProgress {
  levels: Record<number, LevelProgress>;
  muted: boolean;
  boosters: Record<BoosterType, number>;
}

export interface Position {
  row: number;
  col: number;
}

export interface MatchGroup {
  cells: Position[];
  color: CandyColor;
  spawnSpecial?: {
    position: Position;
    special: SpecialType;
  };
}

export interface BlastEffect {
  kind: 'row' | 'col' | 'wrapped' | 'color-bomb' | 'pop';
  row: number;
  col: number;
  color: CandyColor;
}
