import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bug,
  Download,
  Film,
  Monitor,
  Smartphone,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CINEMA_TRAILER_SCENES } from '../data/campusExecutiveData';
import type {
  AppLanguage,
  TrailerAspect,
  TrailerExportState,
} from '../types/campus';
import { encodeQrMatrixV3 } from '../utils/miniQr';

const PORTAL_QR_URL = 'https://hasangroup.github.io/e-Campus-TSULBP';

interface CinemaTrailerOverlayProps {
  isOpen: boolean;
  lang: AppLanguage;
  sceneIndex: number;
  trailerCompleted: boolean;
  trailerMuted: boolean;
  storiesAspectMode: boolean;
  exportState: TrailerExportState;
  fadeElRef: React.RefObject<HTMLDivElement | null>;
  onChangeLang: (lang: AppLanguage) => void;
  onToggleMute: () => void;
  onToggleStoriesMode: () => void;
  onStartRecord: (aspect: TrailerAspect) => void;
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
  exportState,
  fadeElRef,
  onChangeLang,
  onToggleMute,
  onToggleStoriesMode,
  onStartRecord,
  onEnterCampus,
  onReportBug,
}) => {
  const qrMatrix = useMemo(() => encodeQrMatrixV3(PORTAL_QR_URL), []);

  if (!isOpen) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';
  const scene =
    CINEMA_TRAILER_SCENES[
      Math.max(0, Math.min(CINEMA_TRAILER_SCENES.length - 1, sceneIndex))
    ];
  const isFinale =
    trailerCompleted || sceneIndex === CINEMA_TRAILER_SCENES.length - 1;
  const isRecording = exportState.recording;
  const isVideoReady = !exportState.recording && Boolean(exportState.videoUrl);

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
            <span>TRAILER v1.0 · GTA CAM</span>
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
            {scene.sceneNum} / {CINEMA_TRAILER_SCENES.length}
          </span>
          {isRecording && (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10.5px] font-mono-tabular font-semibold whitespace-nowrap">
              <Video className="w-3 h-3 text-rose-400 shrink-0" />
              <span>
                {isRu
                  ? `Запись трейлера: ${exportState.progressPct}%...`
                  : isEn
                    ? `Recording trailer: ${exportState.progressPct}%...`
                    : `Сабти трейлер: ${exportState.progressPct}%...`}
              </span>
            </span>
          )}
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

          {/* One-Tap Record Stories 9:16 */}
          <button
            type="button"
            onClick={() => onStartRecord('9:16')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              storiesAspectMode || (isRecording && exportState.aspect === '9:16')
                ? 'bg-rose-500 border-rose-400 text-white'
                : 'bg-slate-900 border-white/20 text-slate-200 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isRu ? 'Запись 9:16' : isEn ? 'Record 9:16' : 'Сабт 9:16'}
            </span>
          </button>

          {/* One-Tap Record Widescreen 16:9 */}
          <button
            type="button"
            onClick={() => onStartRecord('16:9')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              !storiesAspectMode && isRecording && exportState.aspect === '16:9'
                ? 'bg-amber-500 border-amber-300 text-slate-950'
                : 'bg-slate-900 border-white/20 text-slate-200 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isRu ? 'Запись 16:9' : isEn ? 'Record 16:9' : 'Сабт 16:9'}
            </span>
          </button>

          {/* Toggle Preview Aspect */}
          <button
            type="button"
            onClick={onToggleStoriesMode}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded border border-white/20 bg-slate-900 text-slate-200 hover:text-white text-[11px] whitespace-nowrap cursor-pointer"
          >
            <span>{storiesAspectMode ? '9:16' : '16:9'}</span>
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

      {/* Center QR Finale Card + Inline Video Export Preview */}
      {isFinale && (
        <div className="pointer-events-auto relative z-30 flex flex-col items-center justify-center px-3">
          <div className="rounded-2xl border border-white/20 bg-[rgba(8,14,28,0.92)] p-3.5 sm:p-4 shadow-2xl flex flex-col sm:flex-row items-center gap-4 max-w-xl">
            {/* Crisp Scannable QR Code for Portal */}
            <div className="flex flex-col items-center bg-white rounded-xl p-2.5 shrink-0 shadow-lg">
              <svg
                viewBox={`0 0 ${qrMatrix.length + 2} ${qrMatrix.length + 2}`}
                className="w-24 h-24 sm:w-28 sm:h-28 block"
                shapeRendering="crispEdges"
              >
                <rect
                  x={0}
                  y={0}
                  width={qrMatrix.length + 2}
                  height={qrMatrix.length + 2}
                  fill="#ffffff"
                />
                {qrMatrix.map((row, r) =>
                  row.map((on, c) =>
                    on ? (
                      <rect
                        key={`${r}_${c}`}
                        x={c + 1}
                        y={r + 1}
                        width={1}
                        height={1}
                        fill="#0f172a"
                      />
                    ) : null
                  )
                )}
              </svg>
              <span className="mt-1 text-[9px] font-mono-tabular font-bold text-slate-900">
                e-Campus TSULBP
              </span>
            </div>

            <div className="text-center sm:text-left space-y-2">
              <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                {isRu
                  ? 'Открой цифровой кампус в телефоне'
                  : isEn
                    ? 'Scan to launch on your phone'
                    : 'Кампусро дар телефон кушоед'}
              </div>
              <div className="text-[11px] font-mono-tabular text-sky-300 break-all">
                {PORTAL_QR_URL}
              </div>

              {isVideoReady && exportState.videoUrl && (
                <div className="space-y-2 pt-1">
                  <video
                    controls
                    playsInline
                    src={exportState.videoUrl}
                    className="w-full max-w-[230px] max-h-[140px] rounded-lg border border-white/20 bg-black mx-auto sm:mx-0"
                  />
                  <a
                    href={exportState.videoUrl}
                    download={`tsulbp-campus-trailer-${
                      exportState.aspect === '9:16' ? 'stories-9x16' : '16x9'
                    }.${exportState.fileExt}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {isRu
                        ? 'Скачать видео заново'
                        : isEn
                          ? 'Download Video Again'
                          : 'Боз боргирии видео'}
                    </span>
                  </a>
                </div>
              )}

              {exportState.errorMsg && (
                <div className="text-[11px] text-rose-300">
                  {exportState.errorMsg}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Cinema Titles & Black Letterbox Bar */}
      <div className="relative z-30 flex flex-col items-center">
        {/* Scene Title Card Floating Cleanly Over Lower Third */}
        <div
          className={`pointer-events-auto mb-3 px-4 text-center transition-all ${
            storiesAspectMode ? 'max-w-[340px]' : 'max-w-3xl'
          }`}
        >
          <div className="inline-block rounded-xl border border-white/15 bg-[rgba(6,10,20,0.88)] px-4 sm:px-6 py-3 shadow-2xl">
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

            {/* Interactive Call-to-Action Buttons */}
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs cursor-pointer shadow-lg"
                >
                  <Bug className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isRu
                      ? 'Пожаловаться / Оставить отзыв'
                      : isEn
                        ? 'Report Bug / Feedback'
                        : 'Хатогӣ / Пешниҳод'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Letterbox Bar + 4-Scene Progress Strip */}
        <div
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          className="pointer-events-auto w-full min-h-[46px] sm:min-h-[56px] bg-black border-t border-white/10 px-4 sm:px-8 flex flex-col justify-center gap-1.5"
        >
          <div className="w-full max-w-4xl mx-auto grid grid-cols-4 gap-1.5">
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
          {isRecording && (
            <div className="w-full max-w-4xl mx-auto h-1 rounded-full bg-white/15 overflow-hidden">
              <div
                style={{ width: `${exportState.progressPct}%` }}
                className="h-full bg-rose-500 transition-all duration-150"
              />
            </div>
          )}
          <div className="text-center text-[10px] font-mono-tabular text-slate-400 tracking-widest uppercase">
            e-Campus TSULBP · Hasan Group · 2026
          </div>
        </div>
      </div>
    </div>
  );
};
