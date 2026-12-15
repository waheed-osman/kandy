import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Volume2,
  VolumeX,
  Lightbulb,
  Hammer,
  ArrowLeftRight,
  Shuffle,
  Star,
  Check,
  Lock,
} from 'lucide-react';
import {
  applyGravityAndRefill,
  areAdjacent,
  BOARD_SIZE,
  cloneBoard,
  collectBlastTargets,
  createInitialBoard,
  findMatches,
  findValidMove,
  getLevelColors,
  nextCandyId,
  shuffleBoardCandies,
} from '../game/engine';
import { CANDY_LABELS_AR } from '../game/levels';
import { soundEngine } from '../game/audio';
import {
  BoardCell,
  BoosterType,
  CandyColor,
  GameState,
  LevelConfig,
  Position,
} from '../game/types';
import { CandyGraphic } from './CandyGraphic';
import { ParticleCanvas, ParticleCanvasHandle } from './ParticleCanvas';

interface GameBoardProps {
  level: LevelConfig;
  gameState: GameState;
  muted: boolean;
  boosters: Record<BoosterType, number>;
  onConsumeBooster: (booster: BoosterType) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onVictory: (finalScore: number, stars: 1 | 2 | 3, moveBonus: number) => void;
  onGameOver: (finalScore: number, reason: string) => void;
}

const PRAISE_WORDS = ['جميل!', 'رائع!', 'مذهل!', 'ساحق!', 'أسطوري!'];

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

export const GameBoard: React.FC<GameBoardProps> = ({
  level,
  gameState,
  muted,
  boosters,
  onConsumeBooster,
  onToggleMute,
  onPause,
  onVictory,
  onGameOver,
}) => {
  const [board, setBoard] = useState<BoardCell[][]>(() =>
    createInitialBoard(level)
  );
  const [movesLeft, setMovesLeft] = useState<number>(level.moves);
  const [score, setScore] = useState<number>(0);
  const [collectedColors, setCollectedColors] = useState<
    Partial<Record<CandyColor, number>>
  >({});
  const [selected, setSelected] = useState<Position | null>(null);
  const [cursor, setCursor] = useState<Position>({ row: 3, col: 3 });
  const [hintPair, setHintPair] = useState<[Position, Position] | null>(null);
  const [activeBooster, setActiveBooster] = useState<BoosterType | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [invalidPair, setInvalidPair] = useState<[Position, Position] | null>(
    null
  );
  const [boardShaking, setBoardShaking] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const particlesRef = useRef<ParticleCanvasHandle | null>(null);
  const dragStartRef = useRef<{
    pos: Position;
    x: number;
    y: number;
  } | null>(null);
  const boardRef = useRef(board);
  boardRef.current = board;
  const isMountedRef = useRef(true);
  const lastActivityRef = useRef<number>(Date.now());
  const endedRef = useRef<boolean>(false);

  const levelColors = useMemo(() => getLevelColors(level), [level]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      if (isMountedRef.current) {
        setToastMsg((prev) => (prev === msg ? null : prev));
      }
    }, 1800);
  }, []);

  const triggerBoardShake = useCallback(() => {
    setBoardShaking(true);
    setTimeout(() => {
      if (isMountedRef.current) setBoardShaking(false);
    }, 230);
  }, []);

  const countRemainingJelly = (b: BoardCell[][]): number => {
    let total = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        total += b[r][c].jelly;
      }
    }
    return total;
  };

  const remainingJelly = useMemo(() => countRemainingJelly(board), [board]);

  const checkGoalsSatisfied = useCallback(
    (
      currentBoard: BoardCell[][],
      currentScore: number,
      currentCollected: Partial<Record<CandyColor, number>>
    ): { won: boolean; failureReason: string } => {
      if (currentScore < level.targetScore) {
        return {
          won: false,
          failureReason: `تحتاج للوصول إلى ${level.targetScore.toLocaleString('en-US')} نقطة لإكمال المرحلة.`,
        };
      }
      if (level.requireClearAllJelly && countRemainingJelly(currentBoard) > 0) {
        return {
          won: false,
          failureReason: 'لم تتم إزالة جميع مربعات الجيلي بعد.',
        };
      }
      if (level.colorGoals) {
        for (const g of level.colorGoals) {
          if ((currentCollected[g.color] ?? 0) < g.target) {
            return {
              won: false,
              failureReason: `تبقّى جمع المزيد من حلوى ${CANDY_LABELS_AR[g.color]}.`,
            };
          }
        }
      }
      return { won: true, failureReason: '' };
    },
    [level]
  );

  // Idle Hint timer (auto-hints after 4.8 seconds of idle time)
  useEffect(() => {
    if (gameState !== 'PLAYING' || isBusy) return;
    const timer = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= 4800 && !hintPair) {
        const move = findValidMove(boardRef.current);
        if (move) {
          setHintPair([move.a, move.b]);
        }
      }
    }, 800);
    return () => clearInterval(timer);
  }, [gameState, isBusy, hintPair]);

  const triggerManualHint = useCallback(() => {
    if (isBusy || gameState !== 'PLAYING') return;
    lastActivityRef.current = Date.now();
    const move = findValidMove(boardRef.current);
    if (move) {
      soundEngine.playSelect();
      setHintPair([move.a, move.b]);
    }
  }, [isBusy, gameState]);

  const resolveBoardCascades = useCallback(
    async (
      workingBoard: BoardCell[][],
      startingScore: number,
      startingCollected: Partial<Record<CandyColor, number>>,
      nextMovesLeft: number,
      swapBias?: [Position, Position],
      preForcedClears?: {
        cells: Position[];
        colorBombColor?: CandyColor;
        customBlasts?: Array<{
          kind: 'row' | 'col' | 'wrapped' | 'color-bomb';
          row: number;
          col: number;
          color: CandyColor;
        }>;
      }
    ) => {
      let currentBoard = cloneBoard(workingBoard);
      let currentScore = startingScore;
      const currentCollected = { ...startingCollected };
      let combo = 0;

      // Handle forced special-combo or hammer clear first if provided
      if (preForcedClears && preForcedClears.cells.length > 0) {
        combo = 1;
        const { cellsToClear, blasts } = collectBlastTargets(
          currentBoard,
          preForcedClears.cells,
          preForcedClears.colorBombColor
        );

        const allBlasts = [
          ...(preForcedClears.customBlasts ?? []),
          ...blasts,
        ];

        for (const bl of allBlasts) {
          if (bl.kind === 'row') {
            particlesRef.current?.emitRowBeam(bl.row, bl.color);
            soundEngine.playStripeBlast();
          } else if (bl.kind === 'col') {
            particlesRef.current?.emitColBeam(bl.col, bl.color);
            soundEngine.playStripeBlast();
          } else if (bl.kind === 'wrapped') {
            particlesRef.current?.emitShockwave(bl.row, bl.col, bl.color);
            soundEngine.playWrappedBlast();
            triggerBoardShake();
          } else if (bl.kind === 'color-bomb') {
            particlesRef.current?.emitShockwave(bl.row, bl.col, bl.color);
            soundEngine.playColorBomb();
            triggerBoardShake();
          }
        }

        // Mark popping
        for (const p of cellsToClear) {
          const cell = currentBoard[p.row][p.col];
          if (cell.candy) {
            cell.candy.isPopping = true;
            particlesRef.current?.emitPop(p.row, p.col, cell.candy.color, 9);
          }
        }
        setBoard(cloneBoard(currentBoard));
        await sleep(185);
        if (!isMountedRef.current) return;

        let gained = 0;
        for (const p of cellsToClear) {
          const cell = currentBoard[p.row][p.col];
          if (cell.locked) {
            cell.locked = false;
            gained += 90;
            continue;
          }
          if (cell.jelly > 0) {
            cell.jelly = (cell.jelly - 1) as 0 | 1 | 2;
            gained += 110;
          }
          if (cell.candy) {
            currentCollected[cell.candy.color] =
              (currentCollected[cell.candy.color] ?? 0) + 1;
            gained += 55;
            cell.candy = null;
          }
        }
        currentScore += gained;
        setScore(currentScore);
        setCollectedColors({ ...currentCollected });

        const center = cellsToClear[Math.floor(cellsToClear.length / 2)];
        if (center) {
          particlesRef.current?.emitFloatingText(
            center.row,
            center.col,
            `+${gained}`
          );
        }

        currentBoard = applyGravityAndRefill(currentBoard, levelColors);
        setBoard(cloneBoard(currentBoard));
        await sleep(195);
        if (!isMountedRef.current) return;
      }

      // Standard Match-3 Cascade Loop
      while (true) {
        const matches = findMatches(
          currentBoard,
          combo === 0 ? swapBias : undefined
        );
        if (matches.length === 0) break;

        combo++;
        soundEngine.playMatch(combo);

        const spawnMap = new Map<
          string,
          { color: CandyColor; special: BoardCell['candy'] extends infer T ? T extends { special: infer S } ? S : never : never }
        >();
        const initialCells: Position[] = [];

        for (const group of matches) {
          for (const pos of group.cells) {
            initialCells.push(pos);
          }
          if (group.spawnSpecial) {
            const sp = group.spawnSpecial;
            spawnMap.set(`${sp.position.row},${sp.position.col}`, {
              color: group.color,
              special: sp.special,
            });
            soundEngine.playSpecialCreate();
          }
        }

        const { cellsToClear, blasts } = collectBlastTargets(
          currentBoard,
          initialCells
        );

        for (const bl of blasts) {
          if (bl.kind === 'row') {
            particlesRef.current?.emitRowBeam(bl.row, bl.color);
            soundEngine.playStripeBlast();
          } else if (bl.kind === 'col') {
            particlesRef.current?.emitColBeam(bl.col, bl.color);
            soundEngine.playStripeBlast();
          } else if (bl.kind === 'wrapped') {
            particlesRef.current?.emitShockwave(bl.row, bl.col, bl.color);
            soundEngine.playWrappedBlast();
            triggerBoardShake();
          } else if (bl.kind === 'color-bomb') {
            particlesRef.current?.emitShockwave(bl.row, bl.col, bl.color);
            soundEngine.playColorBomb();
            triggerBoardShake();
          }
        }

        // Mark popping (skip spawn spots so they morph smoothly)
        for (const p of cellsToClear) {
          const key = `${p.row},${p.col}`;
          const cell = currentBoard[p.row][p.col];
          if (cell.candy && !spawnMap.has(key)) {
            cell.candy.isPopping = true;
            particlesRef.current?.emitPop(p.row, p.col, cell.candy.color, 8);
          }
        }
        setBoard(cloneBoard(currentBoard));
        await sleep(175);
        if (!isMountedRef.current) return;

        let stepGain = 0;
        const mult = Math.min(4, 1 + (combo - 1) * 0.4);

        for (const p of cellsToClear) {
          const key = `${p.row},${p.col}`;
          const cell = currentBoard[p.row][p.col];

          if (cell.locked) {
            cell.locked = false;
            stepGain += Math.round(90 * mult);
            continue;
          }

          if (cell.jelly > 0) {
            cell.jelly = (cell.jelly - 1) as 0 | 1 | 2;
            stepGain += Math.round(110 * mult);
          }

          if (cell.candy) {
            currentCollected[cell.candy.color] =
              (currentCollected[cell.candy.color] ?? 0) + 1;
            stepGain += Math.round(45 * mult);
          }

          if (spawnMap.has(key)) {
            const sp = spawnMap.get(key)!;
            cell.candy = {
              id: nextCandyId(),
              color: sp.color,
              special: sp.special,
              isNew: false,
            };
            stepGain += Math.round(80 * mult);
          } else {
            cell.candy = null;
          }
        }

        currentScore += stepGain;
        setScore(currentScore);
        setCollectedColors({ ...currentCollected });

        const anchor = matches[0].cells[Math.floor(matches[0].cells.length / 2)];
        const praise =
          combo >= 2
            ? `${PRAISE_WORDS[Math.min(combo - 2, PRAISE_WORDS.length - 1)]} ×${combo}`
            : `+${stepGain}`;
        particlesRef.current?.emitFloatingText(
          anchor.row,
          anchor.col,
          praise,
          combo >= 2 ? '#FDE047' : '#FEF3C7'
        );

        currentBoard = applyGravityAndRefill(currentBoard, levelColors);
        setBoard(cloneBoard(currentBoard));
        await sleep(195);
        if (!isMountedRef.current) return;
      }

      // Check deadlock after cascades settle
      if (!findValidMove(currentBoard)) {
        showToast('لا توجد حركات متاحة — جاري خلط اللوح');
        await sleep(320);
        if (!isMountedRef.current) return;
        currentBoard = shuffleBoardCandies(currentBoard);
        setBoard(cloneBoard(currentBoard));
      }

      // Evaluate Win / Loss
      const outcome = checkGoalsSatisfied(
        currentBoard,
        currentScore,
        currentCollected
      );
      if (outcome.won && !endedRef.current) {
        endedRef.current = true;
        const moveBonus = nextMovesLeft * 150;
        const finalTotal = currentScore + moveBonus;
        const stars: 1 | 2 | 3 =
          finalTotal >= level.starScores[2]
            ? 3
            : finalTotal >= level.starScores[1]
            ? 2
            : 1;
        soundEngine.playVictory();
        setIsBusy(false);
        onVictory(finalTotal, stars, moveBonus);
        return;
      }

      if (nextMovesLeft <= 0 && !endedRef.current) {
        endedRef.current = true;
        soundEngine.playGameOver();
        setIsBusy(false);
        onGameOver(currentScore, outcome.failureReason);
        return;
      }

      setIsBusy(false);
    },
    [
      checkGoalsSatisfied,
      level,
      levelColors,
      onGameOver,
      onVictory,
      showToast,
      triggerBoardShake,
    ]
  );

  const attemptSwap = useCallback(
    async (a: Position, b: Position, forceFreeSwap = false) => {
      if (isBusy || gameState !== 'PLAYING' || endedRef.current) return;
      if (!areAdjacent(a, b)) return;

      const cellA = boardRef.current[a.row][a.col];
      const cellB = boardRef.current[b.row][b.col];
      if (
        cellA.blocked ||
        cellB.blocked ||
        cellA.locked ||
        cellB.locked ||
        !cellA.candy ||
        !cellB.candy
      ) {
        soundEngine.playInvalid();
        setInvalidPair([a, b]);
        setTimeout(() => setInvalidPair(null), 230);
        return;
      }

      lastActivityRef.current = Date.now();
      setHintPair(null);
      setSelected(null);
      setIsBusy(true);

      const swapped = cloneBoard(boardRef.current);
      const candyA = swapped[a.row][a.col].candy!;
      const candyB = swapped[b.row][b.col].candy!;
      swapped[a.row][a.col].candy = candyB;
      swapped[b.row][b.col].candy = candyA;

      soundEngine.playSwap();
      setBoard(swapped);
      await sleep(165);
      if (!isMountedRef.current) return;

      // Check Special + Special or Color Bomb combos
      const isAOrb = candyA.special === 'color-bomb';
      const isBOrb = candyB.special === 'color-bomb';
      const isASpecial = candyA.special !== 'none';
      const isBSpecial = candyB.special !== 'none';

      // Case 1: Color Bomb + Color Bomb -> Clear entire board!
      if (isAOrb && isBOrb) {
        const allCells: Position[] = [];
        for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            if (!swapped[r][c].blocked) allCells.push({ row: r, col: c });
          }
        }
        const nextMoves = movesLeft - 1;
        setMovesLeft(nextMoves);
        await resolveBoardCascades(
          swapped,
          score,
          collectedColors,
          nextMoves,
          [a, b],
          {
            cells: allCells,
            customBlasts: [
              { kind: 'color-bomb', row: b.row, col: b.col, color: 'amethyst' },
            ],
          }
        );
        return;
      }

      // Case 2: Color Bomb + Any Candy
      if (isAOrb || isBOrb) {
        const orbPos = isAOrb ? b : a; // swapped positions!
        const otherCandy = isAOrb ? candyB : candyA;
        const targetColor = otherCandy.color;
        const targets: Position[] = [orbPos];

        for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
            const cnd = swapped[r][c].candy;
            if (!swapped[r][c].blocked && cnd && cnd.color === targetColor) {
              if (
                otherCandy.special === 'striped-h' ||
                otherCandy.special === 'striped-v'
              ) {
                swapped[r][c].candy = {
                  ...cnd,
                  special: Math.random() > 0.5 ? 'striped-h' : 'striped-v',
                };
              } else if (otherCandy.special === 'wrapped') {
                swapped[r][c].candy = { ...cnd, special: 'wrapped' };
              }
              targets.push({ row: r, col: c });
            }
          }
        }

        const nextMoves = movesLeft - 1;
        setMovesLeft(nextMoves);
        await resolveBoardCascades(
          swapped,
          score,
          collectedColors,
          nextMoves,
          [a, b],
          {
            cells: targets,
            colorBombColor: targetColor,
          }
        );
        return;
      }

      // Case 3: Striped + Striped / Striped + Wrapped / Wrapped + Wrapped
      if (isASpecial && isBSpecial) {
        const targets: Position[] = [];
        const customBlasts: Array<{
          kind: 'row' | 'col' | 'wrapped';
          row: number;
          col: number;
          color: CandyColor;
        }> = [];

        const isAStripe =
          candyA.special === 'striped-h' || candyA.special === 'striped-v';
        const isBStripe =
          candyB.special === 'striped-h' || candyB.special === 'striped-v';

        if (isAStripe && isBStripe) {
          for (let i = 0; i < BOARD_SIZE; i++) {
            targets.push({ row: b.row, col: i }, { row: i, col: b.col });
          }
          customBlasts.push(
            { kind: 'row', row: b.row, col: b.col, color: candyA.color },
            { kind: 'col', row: b.row, col: b.col, color: candyB.color }
          );
        } else if (
          (isAStripe && candyB.special === 'wrapped') ||
          (isBStripe && candyA.special === 'wrapped')
        ) {
          for (let d = -1; d <= 1; d++) {
            const rr = b.row + d;
            const cc = b.col + d;
            for (let i = 0; i < BOARD_SIZE; i++) {
              if (rr >= 0 && rr < BOARD_SIZE) targets.push({ row: rr, col: i });
              if (cc >= 0 && cc < BOARD_SIZE) targets.push({ row: i, col: cc });
            }
            if (rr >= 0 && rr < BOARD_SIZE) {
              customBlasts.push({
                kind: 'row',
                row: rr,
                col: b.col,
                color: candyA.color,
              });
            }
            if (cc >= 0 && cc < BOARD_SIZE) {
              customBlasts.push({
                kind: 'col',
                row: b.row,
                col: cc,
                color: candyB.color,
              });
            }
          }
        } else {
          // Wrapped + Wrapped -> 5x5 mega explosion
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const nr = b.row + dr;
              const nc = b.col + dc;
              if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
                targets.push({ row: nr, col: nc });
              }
            }
          }
          customBlasts.push({
            kind: 'wrapped',
            row: b.row,
            col: b.col,
            color: candyA.color,
          });
        }

        const nextMoves = movesLeft - 1;
        setMovesLeft(nextMoves);
        await resolveBoardCascades(
          swapped,
          score,
          collectedColors,
          nextMoves,
          [a, b],
          { cells: targets, customBlasts }
        );
        return;
      }

      // Standard Match Check
      const matches = findMatches(swapped, [a, b]);
      if (matches.length === 0) {
        if (forceFreeSwap) {
          onConsumeBooster('free-swap');
          setActiveBooster(null);
          showToast('تم تنفيذ التبديل الحر');
          setIsBusy(false);
          return;
        }
        // Revert swap
        soundEngine.playInvalid();
        setInvalidPair([a, b]);
        setBoard(cloneBoard(boardRef.current));
        await sleep(180);
        if (isMountedRef.current) {
          setInvalidPair(null);
          setIsBusy(false);
        }
        return;
      }

      if (forceFreeSwap) {
        onConsumeBooster('free-swap');
        setActiveBooster(null);
      }

      const nextMoves = forceFreeSwap ? movesLeft : movesLeft - 1;
      setMovesLeft(nextMoves);
      await resolveBoardCascades(
        swapped,
        score,
        collectedColors,
        nextMoves,
        [a, b]
      );
    },
    [
      collectedColors,
      gameState,
      isBusy,
      movesLeft,
      onConsumeBooster,
      resolveBoardCascades,
      score,
      showToast,
    ]
  );

  const handleHammerClick = useCallback(
    async (pos: Position) => {
      if (isBusy || gameState !== 'PLAYING' || endedRef.current) return;
      const cell = boardRef.current[pos.row][pos.col];
      if (cell.blocked || (!cell.candy && !cell.locked && cell.jelly === 0)) {
        return;
      }
      lastActivityRef.current = Date.now();
      setActiveBooster(null);
      onConsumeBooster('hammer');
      setIsBusy(true);
      soundEngine.playHammer();
      triggerBoardShake();

      await resolveBoardCascades(
        boardRef.current,
        score,
        collectedColors,
        movesLeft,
        undefined,
        { cells: [pos] }
      );
    },
    [
      collectedColors,
      gameState,
      isBusy,
      movesLeft,
      onConsumeBooster,
      resolveBoardCascades,
      score,
      triggerBoardShake,
    ]
  );

  const handleCellActivate = useCallback(
    (pos: Position) => {
      if (isBusy || gameState !== 'PLAYING') return;
      lastActivityRef.current = Date.now();
      setHintPair(null);
      setCursor(pos);

      if (activeBooster === 'hammer') {
        handleHammerClick(pos);
        return;
      }

      const cell = boardRef.current[pos.row][pos.col];
      if (cell.blocked || cell.locked || !cell.candy) {
        setSelected(null);
        return;
      }

      if (!selected) {
        soundEngine.playSelect();
        setSelected(pos);
        return;
      }

      if (selected.row === pos.row && selected.col === pos.col) {
        setSelected(null);
        return;
      }

      if (areAdjacent(selected, pos)) {
        attemptSwap(selected, pos, activeBooster === 'free-swap');
      } else {
        soundEngine.playSelect();
        setSelected(pos);
      }
    },
    [activeBooster, attemptSwap, gameState, handleHammerClick, isBusy, selected]
  );

  const handleBoosterClick = (type: BoosterType) => {
    if (isBusy || gameState !== 'PLAYING' || boosters[type] <= 0) return;
    lastActivityRef.current = Date.now();

    if (type === 'shuffle') {
      onConsumeBooster('shuffle');
      soundEngine.playSpecialCreate();
      const shuffled = shuffleBoardCandies(boardRef.current);
      setBoard(shuffled);
      setSelected(null);
      setHintPair(null);
      showToast('تم خلط الحلوى!');
      return;
    }

    setActiveBooster((prev) => (prev === type ? null : type));
    setSelected(null);
  };

  // Keyboard navigation (RTL-aware left/right!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (activeBooster) {
          setActiveBooster(null);
        } else if (gameState === 'PLAYING') {
          onPause();
        }
        return;
      }

      if (gameState !== 'PLAYING') return;

      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        triggerManualHint();
        return;
      }

      if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        onToggleMute();
        return;
      }

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp') dr = -1;
      else if (e.key === 'ArrowDown') dr = 1;
      else if (e.key === 'ArrowLeft') dc = -1;
      else if (e.key === 'ArrowRight') dc = 1;

      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        const nextRow = Math.max(0, Math.min(BOARD_SIZE - 1, cursor.row + dr));
        const nextCol = Math.max(0, Math.min(BOARD_SIZE - 1, cursor.col + dc));
        const nextPos = { row: nextRow, col: nextCol };
        setCursor(nextPos);
        if (selected && areAdjacent(selected, nextPos)) {
          attemptSwap(selected, nextPos, activeBooster === 'free-swap');
        }
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleCellActivate(cursor);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeBooster,
    attemptSwap,
    cursor,
    gameState,
    handleCellActivate,
    onPause,
    onToggleMute,
    selected,
    triggerManualHint,
  ]);

  const starProgressPct = Math.min(
    100,
    Math.round((score / level.starScores[2]) * 100)
  );

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#1d1122] via-[#150c19] to-[#0f0812] p-4 lg:p-6">
      {/* Main Desktop Layout: Compact Perimeter HUD + Dominant Central Board */}
      <div className="flex h-full w-full max-w-6xl flex-col items-center justify-center gap-5 lg:flex-row lg:items-center lg:justify-center lg:gap-8">
        {/* Perimeter HUD Column (RTL Right Side) */}
        <aside className="flex w-full max-w-[540px] flex-col gap-3 rounded-2xl border border-amber-200/12 bg-[#231428]/95 p-4 shadow-xl lg:w-72 lg:shrink-0 lg:p-5">
          {/* Header Row: Level Info + Action Icons */}
          <div className="flex items-center justify-between gap-2 border-b border-amber-200/10 pb-3">
            <div>
              <div className="text-xs font-medium text-amber-300/85">
                المرحلة {level.id}
              </div>
              <h1 className="font-display text-lg font-extrabold text-amber-50 leading-tight">
                {level.name}
              </h1>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={triggerManualHint}
                title="تلميح (H)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/12 bg-[#2f1c36] text-amber-300 transition-colors hover:bg-[#3d2546] cursor-pointer"
              >
                <Lightbulb className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                title="الصوت (M)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/12 bg-[#2f1c36] text-amber-100 transition-colors hover:bg-[#3d2546] cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-amber-300" />
                )}
              </button>
              <button
                type="button"
                onClick={onPause}
                title="إيقاف مؤقت (Esc)"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-200/12 bg-[#2f1c36] text-amber-100 transition-colors hover:bg-[#3d2546] cursor-pointer"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Moves & Score Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#180d1c] p-3 text-center">
              <div className="text-xs text-amber-100/60">الحركات</div>
              <div
                className={`font-display mt-0.5 text-3xl font-extrabold tabular-nums ${
                  movesLeft <= 5 ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                {movesLeft}
              </div>
            </div>

            <div className="rounded-xl bg-[#180d1c] p-3 text-center">
              <div className="text-xs text-amber-100/60">النقاط</div>
              <div className="font-display mt-0.5 text-2xl font-extrabold text-amber-50 tabular-nums">
                {score.toLocaleString('en-US')}
              </div>
            </div>
          </div>

          {/* 3-Star Progress Bar */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs text-amber-100/70">
              <span>الهدف: {level.targetScore.toLocaleString('en-US')}</span>
              <div className="flex items-center gap-1">
                {level.starScores.map((threshold, idx) => (
                  <Star
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      score >= threshold
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-amber-100/20'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#150b18]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
                style={{ width: `${starProgressPct}%` }}
              />
            </div>
          </div>

          {/* Level Objectives */}
          <div className="border-t border-amber-200/10 pt-3">
            <div className="mb-2 text-xs font-medium text-amber-100/65">
              أهداف المرحلة
            </div>
            <div className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-amber-50/85">النقاط المطلوبة</span>
                <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                  {score >= level.targetScore ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : null}
                  {Math.min(score, level.targetScore).toLocaleString('en-US')} /{' '}
                  {level.targetScore.toLocaleString('en-US')}
                </span>
              </div>

              {level.requireClearAllJelly && (
                <div className="flex items-center justify-between">
                  <span className="text-amber-50/85">إزالة الجيلي</span>
                  <span className="flex items-center gap-1.5 font-semibold tabular-nums">
                    {remainingJelly === 0 ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-300">مكتمل</span>
                      </>
                    ) : (
                      <span className="text-sky-300">
                        متبقٍ {remainingJelly}
                      </span>
                    )}
                  </span>
                </div>
              )}

              {level.colorGoals?.map((goal) => {
                const count = collectedColors[goal.color] ?? 0;
                const done = count >= goal.target;
                return (
                  <div
                    key={goal.color}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <CandyGraphic
                        color={goal.color}
                        className="h-5 w-5 shrink-0"
                      />
                      <span className="text-amber-50/85">
                        {CANDY_LABELS_AR[goal.color]}
                      </span>
                    </div>
                    <span
                      className={`font-semibold tabular-nums ${
                        done ? 'text-emerald-400' : 'text-amber-100'
                      }`}
                    >
                      {Math.min(count, goal.target)} / {goal.target}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Power-up Boosters */}
          <div className="border-t border-amber-200/10 pt-3">
            <div className="mb-2 flex items-center justify-between text-xs text-amber-100/65">
              <span>أدوات المساعدة</span>
              {activeBooster && (
                <button
                  type="button"
                  onClick={() => setActiveBooster(null)}
                  className="text-amber-300 underline cursor-pointer"
                >
                  إلغاء الأداة
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={boosters.hammer <= 0 || isBusy}
                onClick={() => handleBoosterClick('hammer')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 px-2 text-xs transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  activeBooster === 'hammer'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-amber-200/12 bg-[#2d1b34] text-amber-50 hover:bg-[#3a2344]'
                }`}
              >
                <Hammer className="h-4 w-4 text-amber-400" />
                <span className="whitespace-nowrap">مطرقة</span>
                <span className="font-mono text-[11px] text-amber-200/80 tabular-nums">
                  ×{boosters.hammer}
                </span>
              </button>

              <button
                type="button"
                disabled={boosters['free-swap'] <= 0 || isBusy}
                onClick={() => handleBoosterClick('free-swap')}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 px-2 text-xs transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  activeBooster === 'free-swap'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-amber-200/12 bg-[#2d1b34] text-amber-50 hover:bg-[#3a2344]'
                }`}
              >
                <ArrowLeftRight className="h-4 w-4 text-sky-400" />
                <span className="whitespace-nowrap">تبديل حر</span>
                <span className="font-mono text-[11px] text-amber-200/80 tabular-nums">
                  ×{boosters['free-swap']}
                </span>
              </button>

              <button
                type="button"
                disabled={boosters.shuffle <= 0 || isBusy}
                onClick={() => handleBoosterClick('shuffle')}
                className="flex flex-col items-center justify-center gap-1 rounded-xl border border-amber-200/12 bg-[#2d1b34] py-2.5 px-2 text-xs text-amber-50 transition-all hover:bg-[#3a2344] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <Shuffle className="h-4 w-4 text-emerald-400" />
                <span className="whitespace-nowrap">خلط</span>
                <span className="font-mono text-[11px] text-amber-200/80 tabular-nums">
                  ×{boosters.shuffle}
                </span>
              </button>
            </div>
            {activeBooster === 'hammer' && (
              <p className="mt-2 text-center text-xs text-amber-300">
                انقر على أي قطعة حلوى لكسرها فوراً
              </p>
            )}
            {activeBooster === 'free-swap' && (
              <p className="mt-2 text-center text-xs text-sky-300">
                اختر قطعتين متجاورتين لتبديلهما دون استهلاك حركة
              </p>
            )}
          </div>
        </aside>

        {/* Central 8x8 Match-3 Board */}
        <div className="relative flex flex-col items-center justify-center">
          {/* Board Frame */}
          <div
            dir="ltr"
            className={`relative rounded-2xl border-2 border-amber-200/20 bg-[#28182e] p-2.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-3.5 ${
              boardShaking ? 'animate-board-shake' : ''
            }`}
          >
            {/* Toast banner (pointer-events-none) */}
            {toastMsg && (
              <div
                dir="rtl"
                className="pointer-events-none absolute left-1/2 top-3 z-30 -translate-x-1/2 rounded-lg bg-[#160e19]/95 px-4 py-1.5 text-xs font-bold text-amber-300 shadow-lg border border-amber-400/30 whitespace-nowrap"
              >
                {toastMsg}
              </div>
            )}

            <div
              className="relative grid grid-cols-8 gap-1 sm:gap-1.5"
              onPointerMove={(e) => {
                const drag = dragStartRef.current;
                if (!drag) return;
                const dx = e.clientX - drag.x;
                const dy = e.clientY - drag.y;
                const threshold = 18;
                if (Math.abs(dx) >= threshold || Math.abs(dy) >= threshold) {
                  dragStartRef.current = null;
                  let targetRow = drag.pos.row;
                  let targetCol = drag.pos.col;
                  if (Math.abs(dx) > Math.abs(dy)) {
                    targetCol += dx > 0 ? 1 : -1;
                  } else {
                    targetRow += dy > 0 ? 1 : -1;
                  }
                  if (
                    targetRow >= 0 &&
                    targetRow < BOARD_SIZE &&
                    targetCol >= 0 &&
                    targetCol < BOARD_SIZE
                  ) {
                    attemptSwap(
                      drag.pos,
                      { row: targetRow, col: targetCol },
                      activeBooster === 'free-swap'
                    );
                  }
                }
              }}
              onPointerUp={() => {
                if (dragStartRef.current) {
                  const p = dragStartRef.current.pos;
                  dragStartRef.current = null;
                  handleCellActivate(p);
                }
              }}
              onPointerCancel={() => {
                dragStartRef.current = null;
              }}
            >
              {/* Isolated Canvas Particle & Beam Overlay */}
              <ParticleCanvas ref={particlesRef} boardSize={BOARD_SIZE} />

              {board.map((rowArr, r) =>
                rowArr.map((cell, c) => {
                  const isSelected =
                    selected?.row === r && selected?.col === c;
                  const isCursor =
                    gameState === 'PLAYING' &&
                    cursor.row === r &&
                    cursor.col === c;
                  const isHint =
                    hintPair &&
                    ((hintPair[0].row === r && hintPair[0].col === c) ||
                      (hintPair[1].row === r && hintPair[1].col === c));
                  const isInvalid =
                    invalidPair &&
                    ((invalidPair[0].row === r && invalidPair[0].col === c) ||
                      (invalidPair[1].row === r && invalidPair[1].col === c));

                  if (cell.blocked) {
                    return (
                      <div
                        key={`${r}-${c}`}
                        className="h-11 w-11 sm:h-13 sm:w-13 md:h-14 md:w-14"
                      />
                    );
                  }

                  const checkerboard = (r + c) % 2 === 0;

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onPointerDown={(e) => {
                        if (isBusy || gameState !== 'PLAYING') return;
                        dragStartRef.current = {
                          pos: { row: r, col: c },
                          x: e.clientX,
                          y: e.clientY,
                        };
                      }}
                      aria-label={`صف ${r + 1} عمود ${c + 1}`}
                      className={`relative flex h-11 w-11 items-center justify-center rounded-lg transition-transform duration-150 focus:outline-none sm:h-13 sm:w-13 md:h-14 md:w-14 ${
                        checkerboard ? 'bg-[#1d1022]' : 'bg-[#231329]'
                      } ${
                        isSelected
                          ? 'ring-2 ring-amber-300 bg-amber-500/20 scale-105 z-10'
                          : isCursor
                          ? 'ring-1 ring-amber-200/45'
                          : ''
                      } ${
                        activeBooster === 'hammer'
                          ? 'hover:ring-2 hover:ring-rose-400 cursor-crosshair'
                          : 'cursor-pointer'
                      } ${isInvalid ? 'animate-invalid-shake' : ''}`}
                    >
                      {/* Jelly Glaze Underlay */}
                      {cell.jelly > 0 && (
                        <div
                          className={`pointer-events-none absolute inset-0.5 rounded-md ${
                            cell.jelly === 2
                              ? 'border-2 border-sky-300/80 bg-sky-400/35 shadow-[inset_0_0_10px_rgba(125,211,252,0.45)]'
                              : 'border border-sky-200/50 bg-sky-300/20'
                          }`}
                        />
                      )}

                      {/* Candy Tile */}
                      {cell.candy && (
                        <div
                          key={cell.candy.id}
                          className={`relative z-10 h-[84%] w-[84%] transition-transform duration-150 ${
                            cell.candy.isPopping
                              ? 'animate-candy-pop'
                              : cell.candy.isNew
                              ? 'animate-candy-spawn'
                              : isHint
                              ? 'animate-hint-pulse'
                              : 'hover:scale-105'
                          }`}
                        >
                          <CandyGraphic
                            color={cell.candy.color}
                            special={cell.candy.special}
                          />
                        </div>
                      )}

                      {/* Locked Caramel Lattice Cage */}
                      {cell.locked && (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-lg border-2 border-amber-500/80 bg-amber-900/25">
                          <Lock className="h-4 w-4 text-amber-200 drop-shadow" />
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
