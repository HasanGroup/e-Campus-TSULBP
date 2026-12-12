import React, { useEffect } from 'react';
import { ArrowUpRight, Award, Building2, X } from 'lucide-react';
import { CAMPUS_PASSPORT_STATS } from '../data/campusExecutiveData';
import type { AppLanguage } from '../types/campus';

interface DigitalPassportModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  onJumpToLocation: (buildingId: string, floor?: number) => void;
  onClose: () => void;
}

export const DigitalPassportModal: React.FC<DigitalPassportModalProps> = ({
  isOpen,
  lang,
  onJumpToLocation,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
    >
      <div className="relative w-full max-w-3xl max-h-[90dvh] flex flex-col rounded-2xl border border-amber-400/25 bg-[rgba(11,18,34,0.96)] text-slate-100 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 shrink-0" />

        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-amber-400">
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isRu
                  ? 'РЕКТОРАТ И ГОСТИ · EXECUTIVE SUITE'
                  : isEn
                    ? 'EXECUTIVE SUITE · TSULBP KHUJAND'
                    : 'РАЁСАТ ВА МЕҲМОНОН · EXECUTIVE SUITE'}
              </span>
            </div>
            <h2
              id="passport-modal-title"
              className="mt-0.5 text-base sm:text-lg font-bold text-white"
            >
              {isRu
                ? 'Цифровой паспорт ДДҲБСТ (ТГУПБП)'
                : isEn
                  ? 'TSULBP Digital University Passport'
                  : 'Шиносномаи рақамии ДДҲБСТ'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {isRu
                ? 'Нажмите на любую карточку, чтобы мгновенно перейти к соответствующему корпусу или этажу'
                : isEn
                  ? 'Click any metric card to fly immediately to the corresponding campus building or floor'
                  : 'Барои гузариш ба бино ё ошёнаи зарурӣ ба дилхоҳ корт пахш кунед'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isRu ? 'Закрыть' : isEn ? 'Close' : 'Пӯшидан'}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto inspector-scroll">
          {CAMPUS_PASSPORT_STATS.map((stat) => (
            <button
              key={stat.id}
              type="button"
              onClick={() => {
                onJumpToLocation(stat.buildingId, stat.floor);
                onClose();
              }}
              className="group text-left rounded-xl border border-white/15 bg-slate-900/75 hover:bg-slate-800/90 hover:border-amber-400/55 p-4 flex flex-col justify-between gap-2.5 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-extrabold text-amber-400 leading-none">
                  {stat.value}
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-300 transition-colors shrink-0" />
              </div>

              <div>
                <div className="text-xs sm:text-[13px] font-bold text-white">
                  {isRu ? stat.labelRu : isEn ? stat.labelEn : stat.labelTj}
                </div>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug">
                  {isRu ? stat.hintRu : isEn ? stat.hintEn : stat.hintTj}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-sky-300 pt-1 border-t border-white/10">
                <Building2 className="w-3 h-3 shrink-0" />
                <span>
                  {isRu
                    ? 'Перейти к объекту'
                    : isEn
                      ? 'Fly to location'
                      : 'Гузаштан ба бино'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
