import { useCallback, useEffect, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { GameModals } from './components/GameModals';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TitleScreen } from './components/TitleScreen';
import { soundEngine } from './game/audio';
import { LEVELS } from './game/levels';
import {
  BoosterType,
  GameState,
  SavedProgress,
} from './game/types';

const STORAGE_KEY = 'sweet_crush_windows_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  levels: {
    1: { unlocked: true, stars: 0, bestScore: 0 },
  },
  muted: false,
  boosters: {
    hammer: 3,
    'free-swap': 3,
    shuffle: 3,
  },
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      levels: {
        1: { unlocked: true, stars: 0, bestScore: 0 },
        ...(parsed.levels ?? {}),
      },
      muted: Boolean(parsed.muted),
      boosters: {
        hammer: parsed.boosters?.hammer ?? 3,
        'free-swap': parsed.boosters?.['free-swap'] ?? 3,
        shuffle: parsed.boosters?.shuffle ?? 3,
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(() => {
    const saved = loadProgress();
    const unlockedIds = Object.entries(saved.levels)
      .filter(([, val]) => val.unlocked)
      .map(([id]) => Number(id));
    return unlockedIds.length > 0 ? Math.max(...unlockedIds) : 1;
  });
  const [sessionKey, setSessionKey] = useState<number>(1);
  const [lastScore, setLastScore] = useState<number>(0);
  const [earnedStars, setEarnedStars] = useState<0 | 1 | 2 | 3>(0);
  const [moveBonus, setMoveBonus] = useState<number>(0);
  const [failureReason, setFailureReason] = useState<string>('');

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const currentLevel =
    LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      muted: !prev.muted,
    }));
  }, []);

  const handleStartGame = useCallback((levelId: number) => {
    setSelectedLevelId(levelId);
    setSessionKey((k) => k + 1);
    setGameState('PLAYING');
  }, []);

  const handleConsumeBooster = useCallback((booster: BoosterType) => {
    setProgress((prev) => ({
      ...prev,
      boosters: {
        ...prev.boosters,
        [booster]: Math.max(0, prev.boosters[booster] - 1),
      },
    }));
  }, []);

  const handleVictory = useCallback(
    (finalScore: number, stars: 1 | 2 | 3, bonus: number) => {
      setLastScore(finalScore);
      setEarnedStars(stars);
      setMoveBonus(bonus);
      setGameState('VICTORY');

      setProgress((prev) => {
        const currentLvl = prev.levels[selectedLevelId] ?? {
          unlocked: true,
          stars: 0,
          bestScore: 0,
        };
        const nextLevelId = selectedLevelId + 1;
        const hasNext = LEVELS.some((l) => l.id === nextLevelId);
        const updatedLevels = {
          ...prev.levels,
          [selectedLevelId]: {
            unlocked: true,
            stars: Math.max(currentLvl.stars, stars) as 0 | 1 | 2 | 3,
            bestScore: Math.max(currentLvl.bestScore, finalScore),
          },
        };
        if (hasNext) {
          const existingNext = prev.levels[nextLevelId] ?? {
            unlocked: true,
            stars: 0,
            bestScore: 0,
          };
          updatedLevels[nextLevelId] = {
            ...existingNext,
            unlocked: true,
          };
        }

        // Reward 1 booster on 3-star victory
        const updatedBoosters = { ...prev.boosters };
        if (stars === 3) {
          updatedBoosters.hammer += 1;
        }

        return {
          ...prev,
          levels: updatedLevels,
          boosters: updatedBoosters,
        };
      });
    },
    [selectedLevelId]
  );

  const handleGameOver = useCallback((finalScore: number, reason: string) => {
    setLastScore(finalScore);
    setFailureReason(reason);
    setGameState('GAME_OVER');
  }, []);

  const handleRestart = useCallback(() => {
    setSessionKey((k) => k + 1);
    setGameState('PLAYING');
  }, []);

  const handleNextLevel = useCallback(() => {
    const nextId = selectedLevelId + 1;
    if (LEVELS.some((l) => l.id === nextId)) {
      setSelectedLevelId(nextId);
      setSessionKey((k) => k + 1);
      setGameState('PLAYING');
    } else {
      setGameState('TITLE_MENU');
    }
  }, [selectedLevelId]);

  const handleExitToMenu = useCallback(() => {
    setGameState('TITLE_MENU');
  }, []);

  return (
    <main className="h-screen w-screen overflow-hidden">
      {gameState === 'TITLE_MENU' ? (
        <TitleScreen
          progress={progress}
          selectedLevelId={selectedLevelId}
          onSelectLevel={setSelectedLevelId}
          onStartGame={handleStartGame}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <GameBoard
          key={`${currentLevel.id}-${sessionKey}`}
          level={currentLevel}
          gameState={gameState}
          muted={progress.muted}
          boosters={progress.boosters}
          onConsumeBooster={handleConsumeBooster}
          onToggleMute={handleToggleMute}
          onPause={() => setGameState('PAUSED')}
          onVictory={handleVictory}
          onGameOver={handleGameOver}
        />
      )}

      <GameModals
        gameState={gameState}
        level={currentLevel}
        score={lastScore}
        earnedStars={earnedStars}
        moveBonus={moveBonus}
        hasNextLevel={LEVELS.some((l) => l.id === selectedLevelId + 1)}
        failureReason={failureReason}
        onResume={() => setGameState('PLAYING')}
        onRestart={handleRestart}
        onNextLevel={handleNextLevel}
        onExitToMenu={handleExitToMenu}
      />
      <OfflineIndicator />
    </main>
  );
}
