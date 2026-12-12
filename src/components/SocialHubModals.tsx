import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Cpu,
  Mail,
  MessageSquare,
  Send,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  CAFETERIA_MENU,
  DEFAULT_STUDENT_REVIEWS,
  STUDENT_ACHIEVEMENTS,
  TECHNOPARK_PROJECTS,
  type StudentReviewEntry,
} from '../data/campusExecutiveData';
import type { AppLanguage, TechnoparkProjectId } from '../types/campus';

const REVIEWS_STORAGE_KEY = 'tsulbp_ereception_reviews_v1';

function loadReviews(): StudentReviewEntry[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return DEFAULT_STUDENT_REVIEWS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as StudentReviewEntry[])
      : DEFAULT_STUDENT_REVIEWS;
  } catch {
    return DEFAULT_STUDENT_REVIEWS;
  }
}

/* -------------------------------------------------------------------------- */
/* 1. E-RECEPTION & STUDENT WALL OF FAME MODAL                                */
/* -------------------------------------------------------------------------- */
interface EReceptionModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  onClose: () => void;
}

export const EReceptionModal: React.FC<EReceptionModalProps> = ({
  isOpen,
  lang,
  onClose,
}) => {
  const [tab, setTab] = useState<'wall' | 'fame'>('wall');
  const [reviews, setReviews] = useState<StudentReviewEntry[]>(() => loadReviews());
  const [author, setAuthor] = useState('');
  const [role, setRole] = useState('');
  const [message, setMessage] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = message.trim();
    if (msg.length < 3) return;
    const entry: StudentReviewEntry = {
      id: `rev_${Date.now()}`,
      author:
        author.trim() ||
        (isRu ? 'Студент ДДҲБСТ' : isEn ? 'TSULBP Student' : 'Донишҷӯи ДДҲБСТ'),
      role:
        role.trim() ||
        (isRu ? 'Кампус 17-й мкр.' : isEn ? 'Khujand Campus' : 'Шаҳраки ДДҲБСТ'),
      message: msg,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...reviews].slice(0, 20);
    setReviews(next);
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setMessage('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const mailtoHref = `mailto:abdulloevhasan965@gmail.com?subject=${encodeURIComponent(
    '[e-Campus TSULBP] Электронная приёмная'
  )}&body=${encodeURIComponent(
    `${author || 'Студент'}: ${message || (reviews[0]?.message ?? '')}`
  )}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
    >
      <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl border border-sky-400/25 bg-[rgba(11,18,34,0.97)] text-slate-100 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-sky-400 via-amber-400 to-emerald-400 shrink-0" />

        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-mono-tabular text-sky-300">
              {isRu
                ? 'ХОЛЛ РЕКТОРАТА И 2-ГО КОРПУСА'
                : isEn
                  ? 'RECTORATE & BLDG 2 LOBBY KIOSK'
                  : 'ВЕСТИБЮЛИ РАЁСАТ ВА БИНОИ 2'}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              {isRu
                ? 'Электронная приёмная и Аллея славы'
                : isEn
                  ? 'E-Reception & Student Wall of Fame'
                  : 'Қабулгоҳи электронӣ ва Лавҳаи шараф'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-2.5 pb-2 border-b border-white/10 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('wall')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
              tab === 'wall'
                ? 'bg-sky-500 border-sky-400 text-slate-950'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>
              {isRu
                ? 'Стена отзывов и идеи'
                : isEn
                  ? 'Review Wall & Ideas'
                  : 'Девори фикрҳо'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('fame')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
              tab === 'fame'
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-slate-900 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>
              {isRu
                ? 'Аллея славы студентов'
                : isEn
                  ? 'Student Hall of Fame'
                  : 'Дастовардҳои донишҷӯён'}
            </span>
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto inspector-scroll space-y-4 text-xs">
          {tab === 'wall' ? (
            <>
              <form
                onSubmit={handleSubmit}
                className="rounded-xl border border-white/10 bg-slate-900/70 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder={
                      isRu ? 'Ваше имя' : isEn ? 'Your name' : 'Номи шумо'
                    }
                    className="px-2.5 py-2 rounded-md bg-slate-950 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder={
                      isRu
                        ? 'Факультет / группа'
                        : isEn
                          ? 'Faculty / Group'
                          : 'Факултет / гурӯҳ'
                    }
                    className="px-2.5 py-2 rounded-md bg-slate-950 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={
                    isRu
                      ? 'Оставьте отзыв на виртуальной стене или идею для ректората / Hasan Group...'
                      : isEn
                        ? 'Leave a message on the virtual student wall or idea for Hasan Group...'
                        : 'Фикр ё пешниҳоди худро дар девори виртуалӣ нависед...'
                  }
                  className="w-full px-2.5 py-2 rounded-md bg-slate-950 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 resize-none"
                />
                {savedNotice && (
                  <div className="flex items-center gap-1.5 text-emerald-300 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {isRu
                        ? 'Запись добавлена на виртуальную стену кампуса!'
                        : isEn
                          ? 'Posted to the virtual campus wall!'
                          : 'Дар девори виртуалӣ сабт гардид!'}
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isRu
                        ? 'Опубликовать на стене'
                        : isEn
                          ? 'Post to Wall'
                          : 'Нашр кардан'}
                    </span>
                  </button>
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-medium"
                  >
                    <Mail className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      {isRu
                        ? 'Направить на Email'
                        : isEn
                          ? 'Send via Email'
                          : 'Фиристодан ба Email'}
                    </span>
                  </a>
                </div>
              </form>

              <div className="space-y-2">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-white/10 bg-slate-900/60 px-3.5 py-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-amber-300">{rev.author}</span>
                      <span className="font-mono-tabular text-slate-400">
                        {rev.createdAt}
                      </span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{rev.message}</p>
                    <div className="text-[10.5px] text-slate-400">{rev.role}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {STUDENT_ACHIEVEMENTS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-amber-400/25 bg-amber-950/15 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono-tabular text-amber-300">
                    <span>{item.year}</span>
                    <Award className="w-3.5 h-3.5 shrink-0" />
                  </div>
                  <div className="text-xs font-bold text-white">
                    {isRu ? item.studentRu : isEn ? item.studentEn : item.studentTj}
                  </div>
                  <p className="text-[11.5px] text-slate-200 leading-snug">
                    {isRu ? item.titleRu : isEn ? item.titleEn : item.titleTj}
                  </p>
                  <div className="text-[10.5px] text-slate-400">
                    {isRu ? item.facultyRu : isEn ? item.facultyEn : item.facultyTj}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. TECHNOPARK STARTUP PROJECTS SHOWCASE MODAL                              */
/* -------------------------------------------------------------------------- */
interface TechnoparkExpoModalProps {
  projectId: TechnoparkProjectId | null;
  lang: AppLanguage;
  onSelectProject: (id: TechnoparkProjectId) => void;
  onTeleportToTechnopark: () => void;
  onClose: () => void;
}

export const TechnoparkExpoModal: React.FC<TechnoparkExpoModalProps> = ({
  projectId,
  lang,
  onSelectProject,
  onTeleportToTechnopark,
  onClose,
}) => {
  useEffect(() => {
    if (!projectId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projectId, onClose]);

  if (!projectId) return null;

  const isRu = lang === 'ru';
  const isEn = lang === 'en';
  const project =
    TECHNOPARK_PROJECTS.find((p) => p.id === projectId) ?? TECHNOPARK_PROJECTS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
    >
      <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-[rgba(11,18,34,0.97)] text-slate-100 shadow-2xl overflow-hidden">
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: project.badgeColor }}
        />

        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-[10.5px] font-mono-tabular text-sky-300">
                {isRu
                  ? 'ВЫСТАВКА ПРОЕКТОВ · ТЕХНОПАРК ДДҲБСТ'
                  : isEn
                    ? 'STARTUP EXHIBITION · TSULBP TECHNOPARK'
                    : 'НАМОИШГОҲИ ЛОИҲАҲО · ТЕХНОПАРК'}
              </div>
              <h2 className="text-base font-bold text-white">{project.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Project Stand Switcher */}
        <div className="px-5 pt-3 flex flex-wrap gap-1.5">
          {TECHNOPARK_PROJECTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectProject(item.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors ${
                item.id === project.id
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-900 border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        <div className="p-5 space-y-3.5 text-xs">
          <div className="text-sm font-semibold text-amber-300">
            {isRu ? project.taglineRu : isEn ? project.taglineEn : project.taglineTj}
          </div>
          <p className="text-slate-200 leading-relaxed">
            {isRu ? project.descRu : isEn ? project.descEn : project.descTj}
          </p>

          <div className="flex flex-wrap gap-1.5">
            {project.stack.map((tech) => (
              <span
                key={tech}
                className="px-2 py-0.5 rounded border border-white/15 bg-slate-900 text-[10.5px] font-mono-tabular text-sky-300"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-400">{project.author}</span>
            <button
              type="button"
              onClick={() => {
                onTeleportToTechnopark();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>
                {isRu
                  ? 'Подойти к стенду в 3D'
                  : isEn
                    ? 'Visit 3D Stand'
                    : 'Рафтан ба стенд дар 3D'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. STUDENT CAFETERIA MENU TERMINAL MODAL                                   */
/* -------------------------------------------------------------------------- */
interface CafeteriaMenuModalProps {
  isOpen: boolean;
  lang: AppLanguage;
  onClose: () => void;
}

export const CafeteriaMenuModal: React.FC<CafeteriaMenuModalProps> = ({
  isOpen,
  lang,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75"
    >
      <div className="w-full max-w-xl max-h-[88dvh] flex flex-col rounded-2xl border border-amber-400/30 bg-[rgba(11,18,34,0.97)] text-slate-100 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 to-emerald-400 shrink-0" />

        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <UtensilsCrossed className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[10.5px] font-mono-tabular text-amber-300">
                {isRu
                  ? 'ОТКРЫТО · 08:00 – 17:00'
                  : isEn
                    ? 'OPEN · 08:00 – 17:00'
                    : 'КУШОДА · 08:00 – 17:00'}
              </div>
              <h2 className="text-base font-bold text-white">
                {isRu
                  ? 'Меню студенческой столовой ДДҲБСТ'
                  : isEn
                    ? 'TSULBP Student Cafeteria Menu'
                    : 'Менюи ошхонаи донишҷӯёни ДДҲБСТ'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto inspector-scroll text-xs">
          {CAFETERIA_MENU.map((dish) => (
            <div
              key={dish.id}
              className="rounded-xl border border-white/10 bg-slate-900/75 px-3.5 py-2.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {isRu ? dish.categoryRu : isEn ? dish.categoryEn : dish.categoryTj}
                </div>
                <div className="text-[13px] font-bold text-white">
                  {isRu ? dish.nameRu : isEn ? dish.nameEn : dish.nameTj}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isRu ? dish.noteRu : isEn ? dish.noteEn : dish.noteTj}
                </div>
              </div>

              <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/35 font-mono-tabular font-bold text-amber-300 whitespace-nowrap shrink-0">
                {dish.priceTjs} TJS
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
