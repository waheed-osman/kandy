import React, { useEffect } from 'react';
import { Play, Star, Lock, Volume2, VolumeX, Trophy } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { SavedProgress } from '../game/types';
import backdropImg from '../assets/images/candy_kingdom_backdrop_1797355470713.jpg';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  progress: SavedProgress;
  selectedLevelId: number;
  onSelectLevel: (levelId: number) => void;
  onStartGame: (levelId: number) => void;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  progress,
  selectedLevelId,
  onSelectLevel,
  onStartGame,
  onToggleMute,
}) => {
  const selectedLevel =
    LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];

  const totalStars = Object.values(progress.levels).reduce(
    (sum, item) => sum + item.stars,
    0
  );
  const maxStars = LEVELS.length * 3;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartGame(selectedLevel.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartGame, selectedLevel.id]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#160e19] text-[#fef7ed]">
      {/* Atmospheric generated patisserie backdrop with fallback gradient */}
      <div
        className="absolute inset-0 bg-gradient-to-br from-[#2d1832] via-[#1c1020] to-[#120a14]"
        aria-hidden="true"
      />
      <img
        src={backdropImg}
        alt="مشهد ورشة الحلوى"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover opacity-80"
      />
      {/* Measured scrim keeping right-side title lockup legible and 4.5:1+ contrast */}
      <div
        className="absolute inset-0 bg-gradient-to-l from-[#140b18]/92 via-[#140b18]/65 to-[#140b18]/78"
        aria-hidden="true"
      />

      {/* Top right quiet controls (Sound + Total Stars) */}
      <div className="relative z-10 flex items-center justify-between px-8 pt-6">
        <div className="flex items-center gap-3 text-sm text-amber-100/85 tabular-nums">
          <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
          <span>
            النجوم: {totalStars} / {maxStars}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center gap-2 rounded-lg border border-amber-200/15 bg-[#231528]/80 px-3.5 py-2 text-sm font-medium text-amber-50 transition-colors hover:bg-[#321f39] focus-visible:outline-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={progress.muted ? 'تفعيل الصوت' : 'كتم الصوت'}
          >
            {progress.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-400" />
            )}
            <span>{progress.muted ? 'الصوت مكتوم' : 'الصوت مفعل'}</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Title Lockup + Primary CTA on calm right space, Level Map on left */}
      <div className="relative z-10 mx-auto grid h-[calc(100vh-116px)] max-w-6xl grid-cols-1 items-center gap-10 px-8 lg:grid-cols-12">
        {/* Right Column (in RTL): Bespoke SVG Title Lockup & Start CTA */}
        <div className="flex flex-col items-start justify-center lg:col-span-5">
          {/* Bespoke inline SVG Title Lockup */}
          <svg
            viewBox="0 0 380 120"
            className="mb-4 w-full max-w-[360px] drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="سويت كراش"
          >
            <defs>
              <linearGradient id="goldTitle" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="50%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            {/* Ornamental Crest Diamond */}
            <polygon
              points="348,22 362,36 348,50 334,36"
              fill="#E11D48"
              stroke="#FDE68A"
              strokeWidth="2"
            />
            <polygon
              points="348,28 355,36 348,44 341,36"
              fill="#FB7185"
            />
            <text
              x="320"
              y="62"
              textAnchor="end"
              fill="url(#goldTitle)"
              stroke="#2D121F"
              strokeWidth="5"
              paintOrder="stroke"
              style={{
                fontFamily: 'Cairo, sans-serif',
                fontSize: '52px',
                fontWeight: 800,
              }}
            >
              سويت كراش
            </text>
            <text
              x="320"
              y="96"
              textAnchor="end"
              fill="#FDE68A"
              opacity="0.88"
              style={{
                fontFamily: 'Tajawal, sans-serif',
                fontSize: '18px',
                fontWeight: 500,
                letterSpacing: '0.04em',
              }}
            >
              SWEET CRUSH · إصدار سطح المكتب
            </text>
          </svg>

          <p className="mb-6 max-w-md text-base leading-relaxed text-amber-50/85">
            طابق ثلاث قطع حلوى أو أكثر، اصنع القنابل اللونية والحلويات المخططة،
            وأكمل تحديات الجيلي والأقفاص عبر ١٠ مراحل متدرجة.
          </p>

          {/* Selected Level Briefing (unboxed clean typography) */}
          <div className="mb-6 border-t border-amber-200/15 pt-4 w-full max-w-md">
            <div className="flex items-center gap-2 text-sm text-amber-300 font-medium">
              <span>المرحلة {selectedLevel.id}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedLevel.name}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{selectedLevel.moves} حركة</span>
            </div>
            <p className="mt-1 text-sm text-amber-50/75">
              {selectedLevel.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartGame(selectedLevel.id)}
            className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 px-8 py-3.5 text-lg font-bold text-[#1a0d12] shadow-[0_8px_24px_rgba(245,158,11,0.35)] transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>ابدأ المرحلة {selectedLevel.id}</span>
          </button>
        </div>

        {/* Left Column (in RTL): Clean 10-Level Selector Panel */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-amber-200/15 bg-[#1e1223]/88 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-amber-50">
                اختر المرحلة
              </h2>
              <span className="text-xs text-amber-100/65">
                انقر على مرحلة مفتوحة للتحديد أو اللعب
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {LEVELS.map((lvl) => {
                const lvlProg = progress.levels[lvl.id] ?? {
                  unlocked: lvl.id === 1,
                  stars: 0,
                  bestScore: 0,
                };
                const isSelected = lvl.id === selectedLevel.id;
                const unlocked = lvlProg.unlocked;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectLevel(lvl.id)}
                    onDoubleClick={() => unlocked && onStartGame(lvl.id)}
                    className={`group relative flex flex-col items-center justify-between rounded-xl border p-3.5 text-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      !unlocked
                        ? 'border-white/5 bg-white/[0.03] text-white/35 cursor-not-allowed'
                        : isSelected
                        ? 'border-amber-400 bg-amber-500/15 text-amber-50 shadow-[0_0_0_1px_rgba(251,191,36,0.45)] cursor-pointer'
                        : 'border-amber-200/12 bg-[#291930]/80 text-amber-50 hover:border-amber-300/45 hover:bg-[#321f3b] cursor-pointer'
                    }`}
                  >
                    <span className="font-display text-xl font-extrabold tabular-nums">
                      {lvl.id}
                    </span>
                    <span className="mt-1 line-clamp-1 text-xs font-medium opacity-85">
                      {lvl.name}
                    </span>

                    <div className="mt-2.5 flex items-center justify-center gap-1">
                      {!unlocked ? (
                        <Lock className="h-3.5 w-3.5 opacity-60" />
                      ) : (
                        [1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= lvlProg.stars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-amber-100/20'
                            }`}
                          />
                        ))
                      )}
                    </div>

                    {unlocked && lvlProg.bestScore > 0 && (
                      <span className="mt-1 text-[11px] text-amber-200/65 tabular-nums">
                        {lvlProg.bestScore.toLocaleString('en-US')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 pb-4 text-center text-xs text-amber-100/60">
        اسحب أو انقر للتبديل · الأسهم + مسافة للتحكم · H تلميح · Esc إيقاف مؤقت
      </div>
    </div>
  );
};
