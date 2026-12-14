import React, { useEffect, useState } from 'react';
import {
  ArrowDownUp,
  Bug,
  Building2,
  Captions,
  CaptionsOff,
  Compass,
  Crown,
  Download,
  ExternalLink,
  Film,
  Footprints,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppLanguage, TrailerAspect } from '../types/campus';

interface WelcomeModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  withSubtitles: boolean;
  onChangeWithSubtitles: (next: boolean) => void;
  onChangeLang: (lang: AppLanguage) => void;
  onSelectStudent: () => void;
  onSelectVipTour: () => void;
  onStartTrailer: (withSubtitles: boolean) => void;
  onStartTrailerRecord: (aspect: TrailerAspect, withSubtitles: boolean) => void;
  onOpenLegal?: () => void;
  onReportBug?: () => void;
  onClose: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  lang,
  withSubtitles,
  onChangeWithSubtitles,
  onChangeLang,
  onSelectStudent,
  onSelectVipTour,
  onStartTrailer,
  onStartTrailerRecord,
  onOpenLegal,
  onReportBug,
  onClose,
}) => {
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';

  const txt = {
    location: isRu
      ? 'Худжанд · 17-й микрорайон'
      : isEn
        ? 'Khujand · 17th Microdistrict'
        : 'Хуҷанд · Маҳаллаи 17-ум',
    headline: isRu
      ? 'e-Campus TSULBP — Цифровой кампус ДДҲБСТ (Худжанд)'
      : isEn
        ? 'e-Campus TSULBP — Digital Campus Twin (Khujand)'
        : 'e-Campus TSULBP — Шаҳраки рақамии ДДҲБСТ (Хуҷанд)',
    subtitle: isRu
      ? 'Интерактивный 3D-двойник университета · Версия 1.0 (Hasan Group)'
      : isEn
        ? 'Interactive 3D Digital University Twin · Version 1.0 (Hasan Group)'
        : 'Дугоники интерактивии 3D-и донишгоҳ · Версияи 1.0 (Hasan Group)',
    enterWalkCta: isRu
      ? 'Войти в кампус (от 1-го лица)'
      : isEn
        ? 'Enter Campus (First-Person 1P)'
        : 'Ворид ба шаҳрак (аз намуди 1P)',
    overviewCta: isRu
      ? 'Смотреть обзор кампуса'
      : isEn
        ? 'Explore Campus Overview'
        : 'Намоиши умумии шаҳрак',
    vipCta: isRu
      ? 'VIP-тур / Делегация'
      : isEn
        ? 'VIP Tour / Delegation'
        : 'VIP-сайр / Меҳмонон',
    trailerCta: isRu
      ? 'Смотреть Reels-историю (55с)'
      : isEn
        ? 'Watch Reels Story (55s)'
        : 'Тамошои Reels-ҳикоя (55с)',
    aboutBtn: isRu
      ? 'О проекте и авторах'
      : isEn
        ? 'About & Credits'
        : 'Дар бораи лоиҳа',
    legalBtn: isRu
      ? 'Права и обратная связь'
      : isEn
        ? 'Legal & Feedback'
        : 'Ҳуқуқ ва муроҷиат',
  };

  const featureHighlights = [
    {
      icon: Footprints,
      accent: 'text-emerald-400',
      label: isRu
        ? 'Прогулка от 1-го лица'
        : isEn
          ? 'First-Person 1P Walk'
          : 'Сайругашт аз 1-ум шахс',
    },
    {
      icon: Building2,
      accent: 'text-sky-400',
      label: isRu
        ? 'Все корпуса и аудитории'
        : isEn
          ? 'All Buildings & Rooms'
          : 'Ҳамаи биноҳо ва синфхонаҳо',
    },
    {
      icon: ArrowDownUp,
      accent: 'text-amber-400',
      label: isRu
        ? 'Лифты и маршруты'
        : isEn
          ? 'Elevators & Routes'
          : 'Лифтҳо ва масирҳо',
    },
    {
      icon: Film,
      accent: 'text-rose-400',
      label: isRu
        ? 'Сюжетный трейлер'
        : isEn
          ? 'Story Reels Trailer'
          : 'Трейлери сужетӣ',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/45"
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl border border-white/15 bg-[rgba(11,18,34,0.88)] text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 shrink-0" />

        {/* Intro Header */}
        <div className="px-4 sm:px-6 pt-4 pb-3.5 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-amber-400">
              <span>{txt.location}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-300">ТГУПБП / ДДҲБСТ</span>
            </div>
            <h1
              id="welcome-modal-title"
              className="mt-1.5 text-lg sm:text-2xl font-bold text-white leading-tight tracking-tight"
            >
              {txt.headline}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">{txt.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* 3-Language Switcher: RU / TJ / EN */}
            <div
              role="group"
              aria-label={isRu ? 'Язык интерфейса' : isEn ? 'Interface language' : 'Забони интерфейс'}
              className="flex items-center bg-slate-950/85 p-0.5 rounded-md border border-white/15"
            >
              {(['ru', 'tj', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === code
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {code === 'tj' ? 'TJ' : code === 'ru' ? 'RU' : 'EN'}
                </button>
              ))}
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
        </div>

        {/* Scrollable Intro Body */}
        <div className="px-4 sm:px-6 py-4 space-y-4 overflow-y-auto inspector-scroll text-xs md:text-[13px] leading-relaxed">
          {/* 4 Concise Feature Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {featureHighlights.map(({ icon: Icon, accent, label }) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-slate-900/75 px-3 py-2.5 flex items-center gap-2.5"
              >
                <Icon className={`w-4 h-4 ${accent} shrink-0`} />
                <span className="text-xs font-medium text-slate-100 leading-snug">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Primary Bright Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onSelectStudent}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Footprints className="w-4 h-4 shrink-0" />
              <span>{txt.enterWalkCta}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>{txt.overviewCta}</span>
            </button>
          </div>

          {/* Secondary Modes: VIP Tour + Reels Story Trailer */}
          <div className="rounded-xl border border-white/12 bg-slate-900/70 p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Film className="w-4 h-4 shrink-0" />
                <span>
                  {isRu
                    ? 'Сюжетный детектив «Дело о пропавшем проекте» (55 сек) и VIP-тур'
                    : isEn
                      ? '55s GTA Detective Thriller Reels & VIP Executive Tour'
                      : 'Детективи «Парвандаи лоиҳаи гумшуда» (55с) ва VIP-сайр'}
                </span>
              </div>

              <button
                type="button"
                onClick={onSelectVipTour}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{txt.vipCta}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onStartTrailer(withSubtitles)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{txt.trailerCta}</span>
              </button>

              <button
                type="button"
                onClick={() => onStartTrailerRecord('9:16', withSubtitles)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/45 text-amber-200 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isRu ? 'Скачать Reels (9:16)' : isEn ? 'Download 9:16' : 'Боргирӣ (9:16)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onStartTrailerRecord('16:9', withSubtitles)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>16:9</span>
              </button>

              <div className="flex items-center gap-1 bg-slate-950/90 p-0.5 rounded-lg border border-white/15 ml-auto">
                <button
                  type="button"
                  onClick={() => onChangeWithSubtitles(true)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    withSubtitles
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Captions className="w-3 h-3 shrink-0" />
                  <span>{isRu ? 'С текстом' : isEn ? 'Subtitles' : 'Бо матн'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWithSubtitles(false)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    !withSubtitles
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <CaptionsOff className="w-3 h-3 shrink-0" />
                  <span>{isRu ? 'Чистый кадр' : isEn ? 'Clean' : 'Тоза'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Expandable About & Authorship Credits */}
          {showAbout && (
            <div className="space-y-3 pt-1">
              <section className="rounded-lg border border-white/10 bg-slate-900/75 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 text-sky-300 font-semibold text-xs uppercase tracking-wider">
                    <Building2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isRu
                        ? 'Цифровой двойник кампуса'
                        : isEn
                          ? 'Digital Campus Twin'
                          : 'Дугоники рақамии шаҳрак'}
                    </span>
                  </div>
                  <a
                    href="https://tsulbp.tj"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 underline"
                  >
                    <span>tsulbp.tj</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-slate-300 text-xs">
                  {isRu
                    ? 'Объединяет Главный 7-этажный корпус (Ректорат), 2-й и 5-й учебные корпуса, Технопарк, Научную библиотеку, Спортзал и центральный стадион с открытыми этажами, лифтами и живым расписанием.'
                    : isEn
                      ? 'Unites the 7-story Main Rectorate tower, 2nd & 5th Academic buildings, Technopark, Scientific Library, Sports Arena, and Central Stadium with open interior floors, working elevators, and live schedules.'
                      : 'Бинои 7-ошёнаи Раёсат, биноҳои таълимии 2 ва 5, Парки технологӣ, Китобхонаи илмӣ, Толори варзишӣ ва Варзишгоҳи марказиро бо ошёнаҳои кушода ва лифтҳо муттаҳид месозад.'}
                </p>
              </section>

              <section className="rounded-lg border border-amber-400/25 bg-amber-950/25 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs uppercase tracking-wider">
                  <UserCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isRu
                      ? 'Авторство и разработчики'
                      : isEn
                        ? 'Authorship & Engineering'
                        : 'Муаллиф ва таҳиягарон'}
                  </span>
                </div>
                <p className="text-slate-100 text-xs">
                  {isRu ? (
                    <>
                      Проект спроектирован и разработан{' '}
                      <strong className="text-white">
                        Хасаном Абдуллоевым (Абдуллоев Хасан Акпарович / Hasan Abdulloev)
                      </strong>{' '}
                      — студентом 2-го курса факультета инновационных технологий и бухгалтерии (группа{' '}
                      <span className="font-mono-tabular text-amber-300">1-31.03.04.08</span>) и основателем{' '}
                      <strong className="text-amber-300">Hasan Group</strong> в рамках цифровой трансформации ТГУПБП (ДДҲБСТ).
                    </>
                  ) : isEn ? (
                    <>
                      Designed and engineered by{' '}
                      <strong className="text-white">
                        Hasan Abdulloev (Abdulloev Hasan Akparovich)
                      </strong>{' '}
                      — 2nd-year student of the Faculty of Innovation Technologies & Accounting (Group{' '}
                      <span className="font-mono-tabular text-amber-300">1-31.03.04.08</span>) and founder of{' '}
                      <strong className="text-amber-300">Hasan Group</strong> as part of the digital transformation of TSULBP.
                    </>
                  ) : (
                    <>
                      Лоиҳа аз ҷониби{' '}
                      <strong className="text-white">
                        Ҳасан Абдуллоев (Абдуллоев Хасан Акпарович / Hasan Abdulloev)
                      </strong>{' '}
                      — донишҷӯи курси 2-юми факултети технологияҳои инноватсионӣ ва баҳисобгирӣ (гурӯҳи{' '}
                      <span className="font-mono-tabular text-amber-300">1-31.03.04.08</span>) ва муассиси{' '}
                      <strong className="text-amber-300">Hasan Group</strong> дар доираи рақамикунонии ДДҲБСТ таҳия шудааст.
                    </>
                  )}
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-slate-950/75 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAbout((v) => !v)}
              className="text-[11px] font-medium text-slate-300 hover:text-white underline cursor-pointer"
            >
              {txt.aboutBtn}
            </button>
            {onOpenLegal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLegal();
                }}
                className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-amber-300 underline cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{txt.legalBtn}</span>
              </button>
            )}
            {onReportBug && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReportBug();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/50 text-[11px] font-semibold text-rose-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  {isRu
                    ? 'Пожаловаться / Оставить отзыв'
                    : isEn
                      ? 'Report Bug / Feedback'
                      : 'Хатогӣ / Пешниҳод'}
                </span>
              </button>
            )}
          </div>
          <span className="text-[11px] text-slate-400 font-mono-tabular">
            {isRu
              ? 'Клавиша C — 1P / 3P · Esc — выход'
              : isEn
                ? 'Press C — 1P / 3P · Esc — exit'
                : 'Тугмаи C — 1P / 3P · Esc — баромад'}
          </span>
        </div>
      </div>
    </div>
  );
};
