import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bug,
  Building2,
  Captions,
  CaptionsOff,
  Compass,
  Crown,
  Download,
  ExternalLink,
  Film,
  GraduationCap,
  ShieldCheck,
  Sparkles,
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
    uniTitle: isRu
      ? 'Таджикский государственный университет права, бизнеса и политики (ТГУПБП / ДДҲБСТ)'
      : isEn
        ? 'Tajik State University of Law, Business and Politics (TSULBP)'
        : 'Донишгоҳи давлатии ҳуқуқ, бизнес ва сиёсати Тоҷикистон (ДДҲБСТ / ТГУПБП)',
    subtitle: isRu
      ? 'Интерактивный 3D-двойник кампуса v1.0 · Выберите режим входа или посмотрите кино-трейлер'
      : isEn
        ? 'Interactive 3D Digital Campus Twin v1.0 · Choose your entry experience or watch the premiere trailer'
        : 'Дугоники интерактивии 3D-и шаҳрак v1.0 · Реҷаи воридшавиро интихоб кунед ё трейлерро тамошо намоед',
    studentTitle: isRu
      ? 'Студент / Абитуриент'
      : isEn
        ? 'Student / Applicant'
        : 'Донишҷӯ / Довталаб',
    studentDesc: isRu
      ? 'Прогулка от 3-го лица в стиле GTA за студента, этажи, поиск преподавателей, расписание пар, технопарк и столовая.'
      : isEn
        ? 'GTA-style 3rd-person campus & indoor floor exploration, faculty locator, live schedule, Technopark & canteen.'
        : 'Сайругашт аз намуди 3P дар симои донишҷӯ, ошёнаҳо, ҷустуҷӯи омӯзгорон, ҷадвал, технопарк ва ошхона.',
    studentCta: isRu
      ? 'Войти в кампус'
      : isEn
        ? 'Enter Campus'
        : 'Ворид шудан',
    vipTitle: isRu
      ? 'VIP-тур / Делегация'
      : isEn
        ? 'VIP Tour / Delegation'
        : 'VIP-сайр / Меҳмонон',
    vipDesc: isRu
      ? 'Автоматическая кинематографичная экскурсия для руководства и гостей: Ректорат, приёмная, актовый зал, IT-классы, Технопарк.'
      : isEn
        ? 'Guided automated executive tour across Rectorate reception, 6th-floor conference hall, IT labs, Technopark & Stadium.'
        : 'Экскурсияи худкори ташрифотӣ барои роҳбарият ва меҳмонон: Раёсат, қабулгоҳ, толори конфронс, Технопарк.',
    vipCta: isRu
      ? 'Начать VIP-тур'
      : isEn
        ? 'Start VIP Tour'
        : 'Оғози VIP-сайр',
    trailerCta: isRu
      ? '🎬 Смотреть Reels-историю (55с)'
      : isEn
        ? '🎬 Watch Reels Story (55s)'
        : '🎬 Тамошои Reels-ҳикоя (55с)',
    skipCta: isRu
      ? 'Пропустить в кампус →'
      : isEn
        ? 'Skip to Campus →'
        : 'Гузаштан ба шаҳрак →',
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65"
    >
      <div className="relative w-full max-w-3xl max-h-[92dvh] flex flex-col rounded-2xl border border-white/15 bg-[rgba(11,18,34,0.92)] text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-amber-400">
              <span>e-Campus TSULBP · v1.0</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">{txt.location}</span>
            </div>
            <h2
              id="welcome-modal-title"
              className="mt-1 text-base sm:text-xl font-bold text-white leading-snug tracking-tight"
            >
              {txt.uniTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-300">{txt.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* 3-Language Switcher: TJ / RU / EN */}
            <div className="flex items-center bg-slate-950/85 p-0.5 rounded-md border border-white/15">
              {(['tj', 'ru', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLang(code)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {code === 'tj' ? 'Тоҷикӣ' : code === 'ru' ? 'RU' : 'EN'}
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

        {/* Scrollable Content */}
        <div className="px-4 sm:px-6 py-4 space-y-4 overflow-y-auto inspector-scroll text-xs md:text-[13px] leading-relaxed">
          {/* Primary GTA Reels Story & Browser Video Export Banner */}
          <div className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-sky-500/10 to-slate-900/80 p-3.5 sm:p-4 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  <Film className="w-4 h-4 shrink-0" />
                  <span>
                    {isRu
                      ? 'Reels-история: Один день студента в ДДҲБСТ · 55 сек'
                      : isEn
                        ? 'Reels Story: One Student Day at TSULBP · 55s'
                        : 'Ҳикояи Reels: Як рӯзи донишҷӯ дар ДДҲБСТ · 55с'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-200">
                  {isRu
                    ? '7 юморных сцен в стиле GTA / Bully: опоздание, декан, поломка лифта, битва за комп, дрон Технопарка, победный гол и кубок!'
                    : isEn
                      ? '7 humorous GTA / Bully-style scenes: oversleeping, Dean interception, elevator sparks, 4F PC battle, drone launch, winning goal & trophy!'
                      : '7 саҳнаи шавқовар дар услуби GTA: дермонӣ, декан, лифт, мубориза барои компютер, дрон, гол ва ҷом!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onStartTrailer(withSubtitles)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{txt.trailerCta}</span>
              </button>
            </div>

            {/* Subtitles vs Clean Video Mode Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-950/90 p-0.5 rounded-lg border border-white/15">
                <button
                  type="button"
                  onClick={() => onChangeWithSubtitles(true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    withSubtitles
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Captions className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isRu
                      ? 'С кино-субтитрами (готовый Reels)'
                      : isEn
                        ? 'With Subtitles (Ready Reels)'
                        : 'Бо субтитрҳо (Reels тайёр)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeWithSubtitles(false)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    !withSubtitles
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <CaptionsOff className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isRu
                      ? 'Без текста (чистый кадр)'
                      : isEn
                        ? 'No Text (Clean Frame)'
                        : 'Бе матн (кадри тоза)'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onStartTrailerRecord('9:16', withSubtitles)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors whitespace-nowrap cursor-pointer shadow-lg"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isRu
                    ? 'Скачать Reels-видео (9:16)'
                    : isEn
                      ? 'Download Reels Video (9:16)'
                      : 'Боргирии Reels-видео (9:16)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onStartTrailerRecord('16:9', withSubtitles)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-sky-200 font-bold text-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>16:9</span>
              </button>
            </div>
          </div>

          {/* 2 Role Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onSelectStudent}
              className="group text-left rounded-xl border border-sky-400/30 bg-slate-900/75 hover:bg-sky-950/40 hover:border-sky-400/70 p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                    <GraduationCap className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>{txt.studentTitle}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-sky-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {txt.studentDesc}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-300">
                <Compass className="w-3.5 h-3.5" />
                <span>{txt.studentCta}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={onSelectVipTour}
              className="group text-left rounded-xl border border-amber-400/30 bg-slate-900/75 hover:bg-amber-950/35 hover:border-amber-400/70 p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                    <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>{txt.vipTitle}</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {txt.vipDesc}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{txt.vipCta}</span>
              </div>
            </button>
          </div>

          {/* Expandable About & Authorship Credits */}
          {showAbout && (
            <div className="space-y-3 pt-1">
              <section className="rounded-lg border border-white/10 bg-slate-900/70 p-3.5 space-y-2">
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

              <section className="rounded-lg border border-amber-400/25 bg-amber-950/20 p-3.5 space-y-2">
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
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-slate-950/75 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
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

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
          >
            <span>{txt.skipCta}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
