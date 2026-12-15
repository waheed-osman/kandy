import React from 'react';
import {
  Play,
  RotateCcw,
  Home,
  Star,
  ArrowLeft,
  Award,
} from 'lucide-react';
import { GameState, LevelConfig } from '../game/types';

interface GameModalsProps {
  gameState: GameState;
  level: LevelConfig;
  score: number;
  earnedStars: 0 | 1 | 2 | 3;
  moveBonus: number;
  hasNextLevel: boolean;
  failureReason: string;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onExitToMenu: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  gameState,
  level,
  score,
  earnedStars,
  moveBonus,
  hasNextLevel,
  failureReason,
  onResume,
  onRestart,
  onNextLevel,
  onExitToMenu,
}) => {
  if (gameState !== 'PAUSED' && gameState !== 'VICTORY' && gameState !== 'GAME_OVER') {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-200/20 bg-[#231528] p-7 text-center text-[#fef7ed] shadow-2xl">
        {gameState === 'PAUSED' && (
          <>
            <h2 className="font-display text-2xl font-extrabold text-amber-100">
              إيقاف مؤقت
            </h2>
            <p className="mt-1.5 text-sm text-amber-100/70">
              المرحلة {level.id} · {level.name}
            </p>

            <div className="mt-7 flex flex-col gap-3">
              <button
                type="button"
                onClick={onResume}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 py-3 text-base font-bold text-[#1a0d12] transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>استكمال اللعب</span>
              </button>

              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200/15 bg-[#311e38] px-5 py-3 text-sm font-semibold text-amber-50 transition-colors hover:bg-[#3e2747] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة المرحلة</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-3 text-sm font-medium text-amber-100/80 transition-colors hover:bg-white/5 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>القائمة الرئيسية</span>
              </button>
            </div>
          </>
        )}

        {gameState === 'VICTORY' && (
          <>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-amber-400">
              <Award className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-amber-300">
              أحسنت! اكتملت المرحلة
            </h2>
            <p className="mt-1 text-sm text-amber-100/75">
              المرحلة {level.id} · {level.name}
            </p>

            {/* Stars earned */}
            <div className="my-5 flex items-center justify-center gap-3">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-10 w-10 transition-transform ${
                    s <= earnedStars
                      ? 'fill-amber-400 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.5)] scale-105'
                      : 'text-amber-100/15'
                  }`}
                />
              ))}
            </div>

            <div className="mb-6 flex items-center justify-around border-y border-amber-200/12 py-3 text-sm">
              <div>
                <div className="text-xs text-amber-100/60">النتيجة النهائية</div>
                <div className="font-display text-xl font-bold text-amber-50 tabular-nums">
                  {score.toLocaleString('en-US')}
                </div>
              </div>
              {moveBonus > 0 && (
                <div>
                  <div className="text-xs text-amber-100/60">مكافأة الحركات</div>
                  <div className="font-display text-xl font-bold text-emerald-400 tabular-nums">
                    +{moveBonus.toLocaleString('en-US')}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {hasNextLevel && (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 py-3 text-base font-bold text-[#1a0d12] transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  <span>المرحلة التالية</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200/15 bg-[#311e38] px-5 py-3 text-sm font-semibold text-amber-50 transition-colors hover:bg-[#3e2747] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة اللعب</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-3 text-sm font-medium text-amber-100/80 transition-colors hover:bg-white/5 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>خريطة المراحل</span>
              </button>
            </div>
          </>
        )}

        {gameState === 'GAME_OVER' && (
          <>
            <h2 className="font-display text-2xl font-extrabold text-rose-300">
              انتهت الحركات!
            </h2>
            <p className="mt-2 text-sm text-amber-100/80">{failureReason}</p>

            <div className="my-5 border-y border-amber-200/12 py-3">
              <div className="text-xs text-amber-100/60">النقاط المحققة</div>
              <div className="font-display text-2xl font-bold text-amber-50 tabular-nums">
                {score.toLocaleString('en-US')} /{' '}
                {level.targetScore.toLocaleString('en-US')}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-5 py-3 text-base font-bold text-[#1a0d12] transition-transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>حاول مجدداً</span>
              </button>

              <button
                type="button"
                onClick={onExitToMenu}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-3 text-sm font-medium text-amber-100/80 transition-colors hover:bg-white/5 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                <span>خريطة المراحل</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
