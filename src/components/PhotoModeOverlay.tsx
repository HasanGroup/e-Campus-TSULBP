import React from 'react';
import { Camera, Download, X } from 'lucide-react';
import type { AppLanguage } from '../types/campus';

interface PhotoModeOverlayProps {
  isOpen: boolean;
  lang: AppLanguage;
  onCapturePng: () => void;
  onClose: () => void;
}

export const PhotoModeOverlay: React.FC<PhotoModeOverlayProps> = ({
  isOpen,
  lang,
  onCapturePng,
  onClose,
}) => {
  if (!isOpen) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between">
      {/* Subtle Camera Vignette Frame */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          boxShadow: 'inset 0 0 90px rgba(0, 0, 0, 0.52)',
        }}
      />

      {/* Top Subtle Watermark Preview */}
      <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4">
        <div className="rounded-md border border-white/15 bg-black/45 px-2.5 py-1 text-[11px] font-mono-tabular text-slate-200 flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-amber-400" />
          <span>
            {isRu
              ? 'Фоторежим · Вращайте сцену для кадра'
              : isEn
                ? 'Photo Mode · Frame your shot freely'
                : 'Реҷаи аксгирӣ · Манзараро интихоб кунед'}
          </span>
        </div>

        <div className="rounded-md border border-amber-400/30 bg-black/55 px-3 py-1 text-[11px] font-mono-tabular font-semibold text-amber-300">
          e-Campus TSULBP • Hasan Group
        </div>
      </div>

      {/* Bottom Compact Action Toolbar */}
      <div
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="relative z-10 pb-5 flex items-center justify-center px-4"
      >
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-white/20 bg-[rgba(11,18,34,0.92)] p-1.5 shadow-2xl">
          <button
            type="button"
            onClick={onCapturePng}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {isRu
                ? 'Сохранить снимок PNG'
                : isEn
                  ? 'Save PNG Snapshot'
                  : 'Захира кардани PNG'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-semibold text-xs transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>
              {isRu ? 'Выйти' : isEn ? 'Close' : 'Баромад'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
