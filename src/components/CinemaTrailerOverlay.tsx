import React from 'react';
import {
  ArrowRight,
  Bug,
  Captions,
  CaptionsOff,
  Download,
  Film,
  Monitor,
  Smartphone,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CINEMA_TRAILER_SCENES } from '../data/campusExecutiveData';
import type {
  AppLanguage,
  TrailerAspect,
  TrailerExportState,
} from '../types/campus';

interface CinemaTrailerOverlayProps {
  isOpen: boolean;
  lang: AppLanguage;
  sceneIndex: number;
  trailerCompleted: boolean;
  trailerMuted: boolean;
  storiesAspectMode: boolean;
  withSubtitles: boolean;
  exportState: TrailerExportState;
  fadeElRef: React.RefObject<HTMLDivElement | null>;
  onToggleMute: () => void;
  onToggleSubtitles: (next: boolean) => void;
  onStartRecord: (aspect: TrailerAspect, withSubtitles: boolean) => void;
  onCancelRecord: () => void;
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
  withSubtitles,
  exportState,
  fadeElRef,
  onToggleMute,
  onToggleSubtitles,
  onStartRecord,
  onCancelRecord,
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
  const isRecording = exportState.recording;
  const isVideoReady = !exportState.recording && Boolean(exportState.videoUrl);
  const showFinishedModal = isVideoReady || (trailerCompleted && !isRecording);

  const sceneLabel = isRu
    ? scene.labelRu
    : isEn
      ? scene.labelEn
      : scene.labelTj;
  const sceneSubtitle = isRu
    ? scene.subtitleRu
    : isEn
      ? scene.subtitleEn
      : scene.subtitleTj;
  const showSubtitlesNow = isRecording ? exportState.withSubtitles : withSubtitles;
  const activeAspect: TrailerAspect = isRecording
    ? exportState.aspect
    : storiesAspectMode
      ? '9:16'
      : '16:9';

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-between overflow-hidden">
      {/* Transparent ref placeholder kept for hook compatibility */}
      <div
        ref={fadeElRef}
        style={{ opacity: 0 }}
        className="pointer-events-none fixed inset-0 -z-10"
      />

      {/* Compact Top Story Controls & Recording Progress Bar (never captured by WebGL canvas) */}
      {!showFinishedModal ? (
        <>
          <div
            style={{ marginTop: 'max(0.75rem, env(safe-area-inset-top))' }}
            className="pointer-events-auto mx-3 w-full max-w-xl rounded-xl border border-white/15 bg-[rgba(8,14,28,0.92)] px-3.5 py-2.5 text-slate-100 shadow-2xl space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {isRecording ? (
                  <Video className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Film className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white whitespace-nowrap font-mono-tabular">
                    {isRecording
                      ? isRu
                        ? `Запись Reels-истории: ${exportState.progressPct}%`
                        : isEn
                          ? `Recording Reels Story: ${exportState.progressPct}%`
                          : `Сабти ҳикояи Reels: ${exportState.progressPct}%`
                      : isRu
                        ? 'Reels-детектив · Дело о пропавшем проекте · 55с'
                        : isEn
                          ? 'Reels Thriller · The Missing AI Project · 55s'
                          : 'Reels-детективи ДДҲБСТ · 55с'}
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {scene.sceneNum}/{CINEMA_TRAILER_SCENES.length} · {sceneLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-white/15 text-[10px] font-mono-tabular font-semibold text-amber-300 whitespace-nowrap">
                  {activeAspect}
                </span>

                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={trailerMuted ? 'Unmute story' : 'Mute story'}
                  className="p-1.5 rounded-md border border-white/15 bg-slate-900 text-slate-200 hover:text-white cursor-pointer"
                >
                  {trailerMuted ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                </button>

                {!isRecording && (
                  <>
                    <button
                      type="button"
                      onClick={() => onStartRecord('9:16', withSubtitles)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10.5px] whitespace-nowrap cursor-pointer"
                    >
                      <Smartphone className="w-3 h-3 shrink-0" />
                      <span>9:16</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartRecord('16:9', withSubtitles)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/45 text-sky-200 font-bold text-[10.5px] whitespace-nowrap cursor-pointer"
                    >
                      <Monitor className="w-3 h-3 shrink-0" />
                      <span>16:9</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={isRecording ? onCancelRecord : onEnterCampus}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 hover:text-white text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isRecording
                      ? isRu
                        ? 'Отмена'
                        : isEn
                          ? 'Cancel'
                          : 'Бекор'
                      : isRu
                        ? 'Пропустить'
                        : isEn
                          ? 'Skip'
                          : 'Гузаштан'}
                  </span>
                </button>
              </div>
            </div>

            {/* Subtitles vs Clean Video Mode Selector */}
            {!isRecording && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                <div className="flex items-center gap-1 bg-slate-950/90 p-0.5 rounded-lg border border-white/10">
                  <button
                    type="button"
                    onClick={() => onToggleSubtitles(true)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      withSubtitles
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Captions className="w-3 h-3 shrink-0" />
                    <span>
                      {isRu
                        ? 'С кино-субтитрами (Reels)'
                        : isEn
                          ? 'With Subtitles (Reels)'
                          : 'Бо субтитрҳо (Reels)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSubtitles(false)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      !withSubtitles
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <CaptionsOff className="w-3 h-3 shrink-0" />
                    <span>
                      {isRu
                        ? 'Без текста (чистый кадр)'
                        : isEn
                          ? 'Clean Frame (No Text)'
                          : 'Бе матн (кадри тоза)'}
                    </span>
                  </button>
                </div>

                <span className="text-[10px] text-slate-400 whitespace-nowrap">
                  {isRu
                    ? 'Детектив GTA · 7 сцен'
                    : isEn
                      ? 'GTA Thriller · 7 Scenes'
                      : 'Детективи GTA · 7 саҳна'}
                </span>
              </div>
            )}

            {isRecording && (
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  style={{ width: `${exportState.progressPct}%` }}
                  className="h-full bg-rose-500 transition-all duration-150"
                />
              </div>
            )}
          </div>

          {/* Lower-Third Humorous Reels Subtitle Banner (Hidden when "Clean Frame" is active) */}
          {showSubtitlesNow && (
            <div
              style={{ marginBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}
              className={`pointer-events-none mx-3 px-4 py-2.5 rounded-xl border border-amber-400/50 bg-[rgba(8,13,26,0.9)] text-center shadow-2xl ${
                activeAspect === '9:16'
                  ? 'max-w-[min(90vw,360px)]'
                  : 'max-w-[min(92vw,580px)]'
              }`}
            >
              <p className="text-xs sm:text-sm font-bold text-slate-50 leading-snug">
                {sceneSubtitle}
              </p>
            </div>
          )}
        </>
      ) : (
        /* Story Completed Modal: Preview, Auto-Downloaded File, Switch Subtitles/Aspect, Enter Walk Mode & Bug Report */
        <div className="pointer-events-auto my-auto mx-3 w-full max-w-md rounded-2xl border border-white/15 bg-[rgba(8,14,28,0.95)] p-4 sm:p-5 text-slate-100 shadow-2xl space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Film className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {isRu
                  ? 'Reels-история готова (55 сек)'
                  : isEn
                    ? 'Reels Story Ready (55s)'
                    : 'Ҳикояи Reels тайёр шуд (55с)'}
              </span>
            </div>
            <button
              type="button"
              onClick={onEnterCampus}
              aria-label={isRu ? 'Закрыть' : 'Close'}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {exportState.videoUrl && (
            <video
              controls
              playsInline
              src={exportState.videoUrl}
              className="w-full max-h-[38dvh] rounded-lg border border-white/15 bg-black"
            />
          )}

          {exportState.errorMsg && (
            <div className="text-xs text-rose-300">{exportState.errorMsg}</div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {exportState.videoUrl && (
              <a
                href={exportState.videoUrl}
                download={`tsulbp-detective-reels-${
                  exportState.withSubtitles ? 'reels' : 'clean'
                }-${exportState.aspect === '9:16' ? '9x16' : '16x9'}.${exportState.fileExt}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isRu
                    ? 'Скачать снова'
                    : isEn
                      ? 'Download Again'
                      : 'Боз боргирӣ'}
                </span>
              </a>
            )}

            <button
              type="button"
              onClick={() =>
                onStartRecord(
                  exportState.aspect === '9:16' ? '16:9' : '9:16',
                  withSubtitles
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              {exportState.aspect === '9:16' ? (
                <Monitor className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {isRu
                  ? `Записать ${exportState.aspect === '9:16' ? '16:9' : '9:16'}`
                  : isEn
                    ? `Record ${exportState.aspect === '9:16' ? '16:9' : '9:16'}`
                    : `Сабти ${exportState.aspect === '9:16' ? '16:9' : '9:16'}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onStartRecord(exportState.aspect, !exportState.withSubtitles)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-200 font-semibold text-xs whitespace-nowrap cursor-pointer"
            >
              {exportState.withSubtitles ? (
                <CaptionsOff className="w-3.5 h-3.5 shrink-0 text-sky-300" />
              ) : (
                <Captions className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              )}
              <span>
                {exportState.withSubtitles
                  ? isRu
                    ? 'Записать без текста'
                    : isEn
                      ? 'Record Clean'
                      : 'Сабти бе матн'
                  : isRu
                    ? 'Записать с субтитрами'
                    : isEn
                      ? 'Record Subtitled'
                      : 'Сабт бо субтитр'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={onReportBug}
              className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/45 text-rose-200 text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Bug className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>
                {isRu
                  ? 'Сообщить о баге / Идея'
                  : isEn
                    ? 'Report Bug / Idea'
                    : 'Хатогӣ / Пешниҳод'}
              </span>
            </button>

            <button
              type="button"
              onClick={onEnterCampus}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer ml-auto"
            >
              <span>
                {isRu
                  ? 'Войти в кампус'
                  : isEn
                    ? 'Enter Campus'
                    : 'Ворид шудан'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
