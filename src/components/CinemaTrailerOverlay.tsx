import React from 'react';
import {
  ArrowRight,
  Bug,
  Film,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CINEMA_TRAILER_SCENES } from '../data/campusExecutiveData';
import type { AppLanguage } from '../types/campus';

interface CinemaTrailerOverlayProps {
  isOpen: boolean;
  lang: AppLanguage;
  sceneIndex: number;
  trailerCompleted: boolean;
  trailerMuted: boolean;
  storiesAspectMode: boolean;
  fadeElRef: React.RefObject<HTMLDivElement | null>;
  onChangeLang: (lang: AppLanguage) => void;
  onToggleMute: () => void;
  onToggleStoriesMode: () => void;
  onEnterCampus: () => void;
  onReportBug: () => void;
}

export const CinemaTrailerOverlay: React.FC<CinemaTrailerOverlayProps> = ({
  isOpen,
  lang,
  sceneIndex,
  trailerCompleted,
  trailerMuted,
  storiesAspectMode,
  fadeElRef,
  onChangeLang,
  onToggleMute,
  onToggleStoriesMode,
  onEnterCampus,
  onReportBug,
}) => {
  if (!isOpen) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';
  const scene =
    CINEMA_TRAILER_SCENES[
      Math.max(0, Math.min(CINEMA_TRAILER_SCENES.length - 1, sceneIndex))
    ];
  const isFinale =
    trailerCompleted || sceneIndex === CINEMA_TRAILER_SCENES.length - 1;

  const headline = isRu
    ? scene.headlineRu
    : isEn
      ? scene.headlineEn
      : scene.headlineTj;
  const subline = isRu
    ? scene.sublineRu
    : isEn
      ? scene.sublineEn
      : scene.sublineTj;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between overflow-hidden">
      {/* 60 FPS Zero-Re-Render Fade-to-Black Curtain */}
      <div
        ref={fadeElRef}
        style={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 z-10 bg-black"
      />

      {/* Soft Edge Framing Vignette (keeps 3D crystal sharp in center) */}
      <div
        className="pointer-events-none fixed inset-0 z-20"
        style={{
          boxShadow: 'inset 0 0 110px rgba(0, 0, 0, 0.72)',
        }}
      />

      {/* Top Black Cinema Letterbox Bar */}
      <div
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
        className="pointer-events-auto relative z-30 w-full min-h-[56px] sm:min-h-[68px] bg-black border-b border-white/10 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular font-bold text-amber-400 tracking-wider uppercase whitespace-nowrap">
            <Film className="w-3.5 h-3.5 shrink-0" />
            <span>PREMIERE TEASER v1.0</span>
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
            {scene.sceneNum} / {CINEMA_TRAILER_SCENES.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Subtitle Language Switcher */}
          <div className="flex items-center bg-slate-900 p-0.5 rounded border border-white/15">
            {(['tj', 'ru', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase cursor-pointer ${
                  lang === code
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Stories 9:16 Recording Frame Toggle */}
          <button
            type="button"
            onClick={onToggleStoriesMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              storiesAspectMode
                ? 'bg-rose-500 border-rose-400 text-white'
                : 'bg-slate-900 border-white/20 text-slate-200 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isRu
                ? 'Формат Stories (9:16)'
                : isEn
                  ? 'Stories Frame (9:16)'
                  : 'Формати Stories (9:16)'}
            </span>
          </button>

          {/* Soundtrack Mute Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={trailerMuted ? 'Unmute trailer' : 'Mute trailer'}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-white/20 bg-slate-900 text-slate-200 hover:text-white text-[11px] cursor-pointer"
          >
            {trailerMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>

          {/* Skip to Campus */}
          <button
            type="button"
            onClick={onEnterCampus}
            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
          >
            <span>
              {isRu
                ? 'Пропустить в кампус →'
                : isEn
                  ? 'Skip to Campus →'
                  : 'Гузаштан ба шаҳрак →'}
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Cinema Titles & Black Letterbox Bar */}
      <div className="relative z-30 flex flex-col items-center">
        {/* Scene Title Card Floating Cleanly Over Lower Third */}
        <div
          className={`pointer-events-auto mb-3 px-4 text-center transition-all ${
            storiesAspectMode ? 'max-w-[340px]' : 'max-w-3xl'
          }`}
        >
          <div className="inline-block rounded-xl border border-white/15 bg-[rgba(6,10,20,0.84)] px-4 sm:px-6 py-3 shadow-2xl">
            <h2
              className={`font-extrabold tracking-wide text-white uppercase leading-tight ${
                storiesAspectMode
                  ? 'text-sm sm:text-base'
                  : 'text-base sm:text-xl md:text-2xl'
              }`}
            >
              {headline}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-amber-300 font-medium">
              {subline}
            </p>

            {/* Scene 5 / Finale Interactive Call-to-Action Buttons */}
            {isFinale && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onEnterCampus}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wide cursor-pointer shadow-lg"
                >
                  <span>
                    {isRu
                      ? 'ВОЙТИ В КАМПУС'
                      : isEn
                        ? 'ENTER CAMPUS'
                        : 'ВОРИД ШУДАН'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onReportBug}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/20 text-white font-semibold text-xs cursor-pointer"
                >
                  <Bug className="w-3.5 h-3.5 text-rose-400" />
                  <span>
                    {isRu
                      ? 'СООБЩИТЬ О БАГЕ / ОТЗЫВ'
                      : isEn
                        ? 'REPORT BUG / FEEDBACK'
                        : 'ХАБАР ДАР БОРАИ ХАТОГӢ'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Letterbox Bar + 5-Scene Progress Strip */}
        <div
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          className="pointer-events-auto w-full min-h-[46px] sm:min-h-[56px] bg-black border-t border-white/10 px-4 sm:px-8 flex flex-col justify-center gap-1.5"
        >
          <div className="w-full max-w-4xl mx-auto grid grid-cols-5 gap-1.5">
            {CINEMA_TRAILER_SCENES.map((sc, idx) => (
              <div
                key={sc.id}
                className={`h-1 rounded-full transition-colors ${
                  idx < sceneIndex
                    ? 'bg-amber-400'
                    : idx === sceneIndex
                      ? 'bg-sky-400'
                      : 'bg-white/20'
                }`}
              />
            ))}
          </div>
          <div className="text-center text-[10px] font-mono-tabular text-slate-400 tracking-widest uppercase">
            e-Campus TSULBP · Hasan Group · 2026
          </div>
        </div>
      </div>
    </div>
  );
};
