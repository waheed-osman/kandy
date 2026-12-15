import { ALL_CANDY_COLORS } from './levels';
import {
  BlastEffect,
  BoardCell,
  CandyColor,
  CandyTile,
  LevelConfig,
  MatchGroup,
  Position,
  SpecialType,
} from './types';

export const BOARD_SIZE = 8;

let idCounter = 1;
export const nextCandyId = (): string => `c_${idCounter++}`;

export function getLevelColors(level: LevelConfig): CandyColor[] {
  return ALL_CANDY_COLORS.slice(0, level.colorsCount);
}

export function randomColor(colors: CandyColor[]): CandyColor {
  return colors[Math.floor(Math.random() * colors.length)];
}

export function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((row) =>
    row.map((cell) => ({
      ...cell,
      candy: cell.candy ? { ...cell.candy } : null,
    }))
  );
}

export function createInitialBoard(level: LevelConfig): BoardCell[][] {
  const colors = getLevelColors(level);
  const blockedSet = new Set(
    (level.blockedCells ?? []).map(([r, c]) => `${r},${c}`)
  );
  const lockedSet = new Set(
    (level.lockedCells ?? []).map(([r, c]) => `${r},${c}`)
  );
  const jellyMap = new Map<string, 1 | 2>();
  for (const [r, c, j] of level.jellyLayout ?? []) {
    jellyMap.set(`${r},${c}`, j);
  }

  let board: BoardCell[][] = [];
  let attempts = 0;

  do {
    attempts++;
    board = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: BoardCell[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        const key = `${r},${c}`;
        const blocked = blockedSet.has(key);
        const jelly = blocked ? 0 : (jellyMap.get(key) ?? 0);
        const locked = blocked ? false : lockedSet.has(key);

        let candy: CandyTile | null = null;
        if (!blocked) {
          const forbidden = new Set<CandyColor>();
          if (
            c >= 2 &&
            row[c - 1]?.candy &&
            row[c - 2]?.candy &&
            row[c - 1].candy!.color === row[c - 2].candy!.color
          ) {
            forbidden.add(row[c - 1].candy!.color);
          }
          if (
            r >= 2 &&
            board[r - 1][c]?.candy &&
            board[r - 2][c]?.candy &&
            board[r - 1][c].candy!.color === board[r - 2][c].candy!.color
          ) {
            forbidden.add(board[r - 1][c].candy!.color);
          }
          const validColors = colors.filter((col) => !forbidden.has(col));
          const chosen =
            validColors.length > 0 ? randomColor(validColors) : randomColor(colors);
          candy = {
            id: nextCandyId(),
            color: chosen,
            special: 'none',
          };
        }

        row.push({
          row: r,
          col: c,
          blocked,
          jelly,
          locked,
          candy,
        });
      }
      board.push(row);
    }
  } while (!findValidMove(board) && attempts < 20);

  return board;
}

export function areAdjacent(a: Position, b: Position): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return dr + dc === 1;
}

interface RawRun {
  cells: Position[];
  color: CandyColor;
  orientation: 'h' | 'v';
}

export function findMatches(
  board: BoardCell[][],
  swapBias?: [Position, Position]
): MatchGroup[] {
  const runs: RawRun[] = [];

  // Horizontal runs
  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const cell = board[r][c];
      if (cell.blocked || !cell.candy || cell.candy.special === 'color-bomb') {
        c++;
        continue;
      }
      const color = cell.candy.color;
      const seq: Position[] = [{ row: r, col: c }];
      let k = c + 1;
      while (
        k < BOARD_SIZE &&
        !board[r][k].blocked &&
        board[r][k].candy &&
        board[r][k].candy!.special !== 'color-bomb' &&
        board[r][k].candy!.color === color
      ) {
        seq.push({ row: r, col: k });
        k++;
      }
      if (seq.length >= 3) {
        runs.push({ cells: seq, color, orientation: 'h' });
      }
      c = k;
    }
  }

  // Vertical runs
  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const cell = board[r][c];
      if (cell.blocked || !cell.candy || cell.candy.special === 'color-bomb') {
        r++;
        continue;
      }
      const color = cell.candy.color;
      const seq: Position[] = [{ row: r, col: c }];
      let k = r + 1;
      while (
        k < BOARD_SIZE &&
        !board[k][c].blocked &&
        board[k][c].candy &&
        board[k][c].candy!.special !== 'color-bomb' &&
        board[k][c].candy!.color === color
      ) {
        seq.push({ row: k, col: c });
        k++;
      }
      if (seq.length >= 3) {
        runs.push({ cells: seq, color, orientation: 'v' });
      }
      r = k;
    }
  }

  if (runs.length === 0) return [];

  // Merge intersecting runs of the same color into MatchGroups
  const used = new Array(runs.length).fill(false);
  const groups: MatchGroup[] = [];

  const shareCell = (a: Position[], b: Position[]): Position | null => {
    for (const pa of a) {
      for (const pb of b) {
        if (pa.row === pb.row && pa.col === pb.col) return pa;
      }
    }
    return null;
  };

  for (let i = 0; i < runs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const queue = [runs[i]];
    const mergedRuns = [runs[i]];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < runs.length; j++) {
        if (used[j] || runs[j].color !== curr.color) continue;
        if (shareCell(curr.cells, runs[j].cells)) {
          used[j] = true;
          queue.push(runs[j]);
          mergedRuns.push(runs[j]);
        }
      }
    }

    const cellMap = new Map<string, Position>();
    let maxRunLen = 0;
    let maxRunOrient: 'h' | 'v' = 'h';
    let hasH = false;
    let hasV = false;

    for (const run of mergedRuns) {
      if (run.orientation === 'h') hasH = true;
      if (run.orientation === 'v') hasV = true;
      if (run.cells.length > maxRunLen) {
        maxRunLen = run.cells.length;
        maxRunOrient = run.orientation;
      }
      for (const p of run.cells) {
        cellMap.set(`${p.row},${p.col}`, p);
      }
    }

    const cells = Array.from(cellMap.values());
    let special: SpecialType | undefined;

    if (maxRunLen >= 5) {
      special = 'color-bomb';
    } else if (hasH && hasV) {
      special = 'wrapped';
    } else if (maxRunLen === 4) {
      special = maxRunOrient === 'h' ? 'striped-v' : 'striped-h';
    }

    let spawnPos: Position | undefined;
    if (special) {
      if (swapBias) {
        const matchBias = cells.find(
          (p) =>
            (p.row === swapBias[0].row && p.col === swapBias[0].col) ||
            (p.row === swapBias[1].row && p.col === swapBias[1].col)
        );
        spawnPos = matchBias ?? cells[Math.floor(cells.length / 2)];
      } else {
        spawnPos = cells[Math.floor(cells.length / 2)];
      }
    }

    groups.push({
      cells,
      color: mergedRuns[0].color,
      spawnSpecial:
        special && spawnPos
          ? { position: spawnPos, special }
          : undefined,
    });
  }

  return groups;
}

export function findValidMove(
  board: BoardCell[][]
): { a: Position; b: Position } | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
  ];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cellA = board[r][c];
      if (cellA.blocked || cellA.locked || !cellA.candy) continue;

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= BOARD_SIZE || nc >= BOARD_SIZE) continue;
        const cellB = board[nr][nc];
        if (cellB.blocked || cellB.locked || !cellB.candy) continue;

        // Color bomb swapped with any normal/special candy is always valid
        if (
          cellA.candy.special === 'color-bomb' ||
          cellB.candy.special === 'color-bomb'
        ) {
          return { a: { row: r, col: c }, b: { row: nr, col: nc } };
        }

        // Two specials together are always valid
        if (
          cellA.candy.special !== 'none' &&
          cellB.candy.special !== 'none'
        ) {
          return { a: { row: r, col: c }, b: { row: nr, col: nc } };
        }

        if (cellA.candy.color === cellB.candy.color) continue;

        const test = cloneBoard(board);
        const tmp = test[r][c].candy;
        test[r][c].candy = test[nr][nc].candy;
        test[nr][nc].candy = tmp;

        if (findMatches(test).length > 0) {
          return { a: { row: r, col: c }, b: { row: nr, col: nc } };
        }
      }
    }
  }

  return null;
}

export function shuffleBoardCandies(board: BoardCell[][]): BoardCell[][] {
  const next = cloneBoard(board);
  const movableCoords: Position[] = [];
  const movableCandies: CandyTile[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = next[r][c];
      if (!cell.blocked && !cell.locked && cell.candy) {
        movableCoords.push({ row: r, col: c });
        movableCandies.push(cell.candy);
      }
    }
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    for (let i = movableCandies.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [movableCandies[i], movableCandies[j]] = [
        movableCandies[j],
        movableCandies[i],
      ];
    }

    movableCoords.forEach((pos, idx) => {
      next[pos.row][pos.col].candy = {
        ...movableCandies[idx],
        isNew: true,
      };
    });

    if (findMatches(next).length === 0 && findValidMove(next)) {
      return next;
    }
  }

  return next;
}

export function collectBlastTargets(
  board: BoardCell[][],
  initialTargets: Position[],
  colorBombTargetColor?: CandyColor
): {
  cellsToClear: Position[];
  blasts: BlastEffect[];
} {
  const visited = new Set<string>();
  const clearMap = new Map<string, Position>();
  const blasts: BlastEffect[] = [];
  const queue: Position[] = [...initialTargets];

  const addCell = (r: number, c: number) => {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return;
    if (board[r][c].blocked) return;
    const key = `${r},${c}`;
    if (!clearMap.has(key)) {
      clearMap.set(key, { row: r, col: c });
    }
    if (!visited.has(key) && board[r][c].candy) {
      queue.push({ row: r, col: c });
    }
  };

  while (queue.length > 0) {
    const pos = queue.shift()!;
    const key = `${pos.row},${pos.col}`;
    if (visited.has(key)) continue;
    visited.add(key);

    const cell = board[pos.row]?.[pos.col];
    if (!cell || cell.blocked) continue;
    clearMap.set(key, pos);

    const candy = cell.candy;
    if (!candy) continue;

    if (candy.special === 'striped-h') {
      blasts.push({
        kind: 'row',
        row: pos.row,
        col: pos.col,
        color: candy.color,
      });
      for (let c = 0; c < BOARD_SIZE; c++) {
        addCell(pos.row, c);
      }
    } else if (candy.special === 'striped-v') {
      blasts.push({
        kind: 'col',
        row: pos.row,
        col: pos.col,
        color: candy.color,
      });
      for (let r = 0; r < BOARD_SIZE; r++) {
        addCell(r, pos.col);
      }
    } else if (candy.special === 'wrapped') {
      blasts.push({
        kind: 'wrapped',
        row: pos.row,
        col: pos.col,
        color: candy.color,
      });
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          addCell(pos.row + dr, pos.col + dc);
        }
      }
    } else if (candy.special === 'color-bomb') {
      const targetColor = colorBombTargetColor ?? candy.color;
      blasts.push({
        kind: 'color-bomb',
        row: pos.row,
        col: pos.col,
        color: targetColor,
      });
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          if (
            !board[r][c].blocked &&
            board[r][c].candy &&
            board[r][c].candy!.color === targetColor
          ) {
            addCell(r, c);
          }
        }
      }
    }
  }

  return {
    cellsToClear: Array.from(clearMap.values()),
    blasts,
  };
}

export function applyGravityAndRefill(
  board: BoardCell[][],
  colors: CandyColor[]
): BoardCell[][] {
  const next = cloneBoard(board);

  for (let c = 0; c < BOARD_SIZE; c++) {
    // Clear transient flags
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (next[r][c].candy) {
        next[r][c].candy!.isNew = false;
        next[r][c].candy!.isPopping = false;
      }
    }

    // Gravity drop within segments split by blocked or locked cells
    // Note: locked or blocked cells act as barriers; candies fall into non-blocked, non-locked slots below them.
    let writeRow = BOARD_SIZE - 1;
    while (writeRow >= 0) {
      if (next[writeRow][c].blocked || next[writeRow][c].locked) {
        writeRow--;
        continue;
      }
      if (next[writeRow][c].candy !== null) {
        writeRow--;
        continue;
      }

      // Find nearest candy above without crossing a locked or blocked barrier
      let readRow = writeRow - 1;
      let hitBarrier = false;
      while (readRow >= 0) {
        if (next[readRow][c].blocked || next[readRow][c].locked) {
          hitBarrier = true;
          break;
        }
        if (next[readRow][c].candy !== null) {
          break;
        }
        readRow--;
      }

      if (!hitBarrier && readRow >= 0 && next[readRow][c].candy !== null) {
        next[writeRow][c].candy = {
          ...next[readRow][c].candy!,
          isNew: true,
        };
        next[readRow][c].candy = null;
        writeRow--;
      } else {
        // Fill empty slot with a fresh candy
        next[writeRow][c].candy = {
          id: nextCandyId(),
          color: randomColor(colors),
          special: 'none',
          isNew: true,
        };
        writeRow--;
      }
    }
  }

  return next;
}
