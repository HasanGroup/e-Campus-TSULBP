import React, { useEffect } from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  ExternalLink,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/campus';

interface WelcomeModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  onOpenLegal?: () => void;
  onClose: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  lang,
  onChangeLang,
  onOpenLegal,
  onClose,
}) => {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
    >
      <div className="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-xl border border-white/15 bg-[rgba(11,18,34,0.97)] text-slate-100 shadow-2xl overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 shrink-0" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular text-amber-400">
              <span>e-Campus TSULBP</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">
                {isRu
                  ? 'Худжанд · 17-й микрорайон'
                  : 'Хуҷанд · Маҳаллаи 17-ум'}
              </span>
            </div>
            <h2
              id="welcome-modal-title"
              className="mt-1 text-lg md:text-xl font-bold text-white leading-snug tracking-tight"
            >
              {isRu
                ? 'Таджикский государственный университет права, бизнеса и политики (ТГУПБП / ДДҲБСТ)'
                : 'Донишгоҳи давлатии ҳуқуқ, бизнес ва сиёсати Тоҷикистон (ДДҲБСТ / ТГУПБП)'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center bg-slate-950/80 p-0.5 rounded-md border border-white/15">
              {(['ru', 'tj'] as const).map((code) => (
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
                  {code === 'ru' ? 'RU' : 'TJ'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isRu ? 'Закрыть окно' : 'Пӯшидани равзана'}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="px-5 py-4 space-y-4 overflow-y-auto inspector-scroll text-xs md:text-[13px] leading-relaxed">
          {/* 1. Welcome & University Info */}
          <section className="rounded-lg border border-white/10 bg-slate-900/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs uppercase tracking-wider">
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>
                  {isRu ? 'Добро пожаловать в кампус' : 'Хуш омадед ба кампус'}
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
            <p className="text-slate-200">
              {isRu
                ? 'Добро пожаловать на интерактивный 3D-портал Таджикского государственного университета права, бизнеса и политики (ТГУПБП / ДДҲБСТ), расположенного в 17-м микрорайоне города Худжанд вдоль проспекта Ташкентский. Цифровой двойник объединяет Главный 7-этажный корпус (Ректорат), 2-й и 5-й учебные корпуса, Технопарк, Научную библиотеку, Спортзал и центральный стадион.'
                : 'Хуш омадед ба портали интерактивии 3D-и Донишгоҳи давлатии ҳуқуқ, бизнес ва сиёсати Тоҷикистон (ДДҲБСТ), ки дар маҳаллаи 17-уми шаҳри Хуҷанд дар канори хиёбони Тошканд ҷойгир аст. Ин муҳити рақамӣ бинои 7-ошёнаи асосӣ (Раёсат), биноҳои 2-юм ва 5-ум, Парки технологӣ, Китобхонаи илмӣ, Толори варзишӣ ва варзишгоҳи марказиро фаро мегирад.'}
            </p>
          </section>

          {/* 2. Purpose of the Project */}
          <section className="rounded-lg border border-white/10 bg-slate-900/70 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-sky-300 font-semibold text-xs uppercase tracking-wider">
              <Compass className="w-4 h-4 shrink-0" />
              <span>{isRu ? 'Цель проекта' : 'Мақсади лоиҳа'}</span>
            </div>
            <p className="text-slate-300">
              {isRu
                ? 'Помочь студентам, абитуриентам, преподавателям и гостям свободно ориентироваться на территории кампуса, находить нужные корпуса, факультеты и кафедры в реальном времени, а также совершать виртуальные прогулки и панорамные экскурсии с открытыми интерьерами ключевых зданий.'
                : 'Кумак ба донишҷӯён, довталабон, омӯзгорон ва меҳмонон барои шиносоии осон бо қаламрави донишгоҳ, ҷустуҷӯи фаврии биноҳо, факултетҳо ва кафедраҳо, инчунин анҷоми сайругашти виртуалӣ ва тамошои дохили биноҳои асосӣ.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-300">
              <div className="rounded border border-white/10 bg-slate-950/60 px-2.5 py-2 flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>
                  {isRu
                    ? 'Кликабельные корпуса и интерьеры'
                    : 'Биноҳои интерактивӣ ва дохили онҳо'}
                </span>
              </div>
              <div className="rounded border border-white/10 bg-slate-950/60 px-2.5 py-2 flex items-center gap-2">
                <Compass className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  {isRu
                    ? 'Режим прогулки WASD и авто-экскурсия'
                    : 'Сайругашти WASD ва экскурсия'}
                </span>
              </div>
              <div className="rounded border border-white/10 bg-slate-950/60 px-2.5 py-2 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  {isRu
                    ? 'День · Закат · Ночь и поиск'
                    : 'Рӯз · Ғуруб · Шаб ва ҷустуҷӯ'}
                </span>
              </div>
            </div>
          </section>

          {/* 3. Authorship & Credits */}
          <section className="rounded-lg border border-amber-400/25 bg-amber-950/20 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-xs uppercase tracking-wider">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>
                {isRu ? 'Авторство и разработчики' : 'Муаллиф ва таҳиягарон'}
              </span>
            </div>
            <p className="text-slate-100">
              {isRu ? (
                <>
                  Проект спроектирован и разработан{' '}
                  <strong className="text-white">
                    Хасаном Абдуллоевым (Абдуллоев Хасан Акпарович / Hasan Abdulloev)
                  </strong>{' '}
                  — студентом 2-го курса факультета инновационных технологий и
                  бухгалтерии (специальность «Веб-дизайн и компьютерная
                  графика», группа{' '}
                  <span className="font-mono-tabular text-amber-300">
                    1-31.03.04.08
                  </span>
                  ) и основателем{' '}
                  <strong className="text-amber-300">Hasan Group</strong> — в
                  сотрудничестве с{' '}
                  <strong className="text-sky-300">
                    Искусственным интеллектом (Gemini / AI-assisted 3D engineering)
                  </strong>{' '}
                  в рамках цифровой трансформации ТГУПБП (ДДҲБСТ).
                </>
              ) : (
                <>
                  Лоиҳа аз ҷониби{' '}
                  <strong className="text-white">
                    Ҳасан Абдуллоев (Абдуллоев Хасан Акпарович / Hasan Abdulloev)
                  </strong>{' '}
                  — донишҷӯи курси 2-юми факултети технологияҳои инноватсионӣ
                  ва баҳисобгирӣ (ихтисоси «Веб-дизайн ва графикаи компютерӣ»,
                  гурӯҳи{' '}
                  <span className="font-mono-tabular text-amber-300">
                    1-31.03.04.08
                  </span>
                  ) ва муассиси{' '}
                  <strong className="text-amber-300">Hasan Group</strong> — дар
                  ҳамкорӣ бо{' '}
                  <strong className="text-sky-300">
                    Зеҳни сунъӣ (Gemini / AI-assisted 3D engineering)
                  </strong>{' '}
                  дар доираи табдилдиҳии рақамии ДДҲБСТ тарроҳӣ ва таҳия
                  шудааст.
                </>
              )}
            </p>
          </section>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {onOpenLegal ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLegal();
              }}
              className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 hover:text-amber-300 underline cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                {isRu
                  ? 'Правовая информация и обратная связь'
                  : 'Маълумоти ҳуқуқӣ ва робита'}
              </span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400 font-mono-tabular">
              © 2026 Hasan Group
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
          >
            <span>{isRu ? 'Войти в кампус' : 'Ворид шудан ба донишгоҳ'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
