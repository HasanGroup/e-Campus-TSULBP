import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copyright,
  FileText,
  Mail,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/campus';

export type LegalModalTab = 'copyright' | 'privacy' | 'terms' | 'feedback';
export type FeedbackCategory = 'suggestion' | 'bug' | 'complaint';

interface LegalFeedbackModalProps {
  isOpen: boolean;
  initialTab?: LegalModalTab;
  initialCategory?: FeedbackCategory;
  lang: AppLanguage;
  onChangeLang: (lang: AppLanguage) => void;
  onClose: () => void;
}

type FeedbackRole = 'student' | 'faculty' | 'guest';

interface StoredFeedbackEntry {
  id: string;
  category: FeedbackCategory;
  name: string;
  role: FeedbackRole;
  message: string;
  createdAt: string;
}

const FEEDBACK_STORAGE_KEY = 'tsulbp_campus_feedback_v1';

function loadFeedbackHistory(): StoredFeedbackEntry[] {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredFeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

export const LegalFeedbackModal: React.FC<LegalFeedbackModalProps> = ({
  isOpen,
  initialTab = 'copyright',
  initialCategory = 'suggestion',
  lang,
  onChangeLang,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<LegalModalTab>(initialTab);
  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [name, setName] = useState('');
  const [role, setRole] = useState<FeedbackRole>('student');
  const [message, setMessage] = useState('');
  const [submittedBanner, setSubmittedBanner] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [history, setHistory] = useState<StoredFeedbackEntry[]>(() =>
    loadFeedbackHistory()
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCategory(initialCategory);
      setSubmittedBanner(false);
      setFormError(null);
    }
  }, [isOpen, initialTab, initialCategory]);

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

  const tabs: Array<{
    id: LegalModalTab;
    labelRu: string;
    labelTj: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'copyright',
      labelRu: 'Авторские права',
      labelTj: 'Ҳуқуқи муаллиф',
      icon: Copyright,
    },
    {
      id: 'privacy',
      labelRu: 'Конфиденциальность',
      labelTj: 'Махфият',
      icon: ShieldCheck,
    },
    {
      id: 'terms',
      labelRu: 'Соглашение',
      labelTj: 'Шартнома',
      icon: FileText,
    },
    {
      id: 'feedback',
      labelRu: 'Обратная связь',
      labelTj: 'Муроҷиат ва хатогӣ',
      icon: MessageSquarePlus,
    },
  ];

  const categoryLabels: Record<FeedbackCategory, { ru: string; tj: string }> = {
    suggestion: {
      ru: 'Предложение по улучшению',
      tj: 'Пешниҳод барои беҳтарсозӣ',
    },
    bug: {
      ru: 'Сообщить об ошибке / неточности в 3D',
      tj: 'Хабар додан оиди хатогӣ дар 3D',
    },
    complaint: {
      ru: 'Жалоба / Вопрос по кампусу',
      tj: 'Шикоят ё савол оиди шаҳрак',
    },
  };

  const roleLabels: Record<FeedbackRole, { ru: string; tj: string }> = {
    student: { ru: 'Студент', tj: 'Донишҷӯ' },
    faculty: { ru: 'Преподаватель', tj: 'Омӯзгор' },
    guest: { ru: 'Гость / Абитуриент', tj: 'Меҳмон / Довталаб' },
  };

  const persistHistory = (items: StoredFeedbackEntry[]) => {
    setHistory(items);
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 4) {
      setFormError(
        isRu
          ? 'Пожалуйста, введите сообщение (минимум 4 символа).'
          : 'Лутфан матни муроҷиатро нависед (ҳадди ақал 4 аломат).'
      );
      return;
    }

    const entry: StoredFeedbackEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      name: name.trim() || (isRu ? 'Аноним' : 'Номаълум'),
      role,
      message: trimmedMessage,
      createdAt: new Date().toLocaleString(isRu ? 'ru-RU' : 'tg-TJ'),
    };

    const next = [entry, ...history].slice(0, 12);
    persistHistory(next);
    setMessage('');
    setFormError(null);
    setSubmittedBanner(true);
  };

  const buildMailtoHref = () => {
    const catText = isRu
      ? categoryLabels[category].ru
      : categoryLabels[category].tj;
    const roleText = isRu ? roleLabels[role].ru : roleLabels[role].tj;
    const sender = name.trim() || (isRu ? 'Пользователь 3D-портала' : 'Истифодабаранда');
    const bodyText =
      message.trim() ||
      (history[0] ? history[0].message : isRu ? 'Сообщение по кампусу ТГУПБП' : 'Муроҷиат оиди ДДҲБСТ');
    const subject = encodeURIComponent(`[e-Campus TSULBP] ${catText}`);
    const body = encodeURIComponent(
      `${isRu ? 'Отправитель' : 'Фиристанда'}: ${sender} (${roleText})\n` +
        `${isRu ? 'Категория' : 'Гурӯҳ'}: ${catText}\n\n` +
        `${bodyText}`
    );
    return `mailto:abdulloevhasan965@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-xl border border-white/15 bg-[rgba(11,18,34,0.97)] text-slate-100 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular text-amber-400">
              e-Campus TSULBP · Hasan Group
            </div>
            <h2
              id="legal-modal-title"
              className="mt-0.5 text-base sm:text-lg font-bold text-white leading-snug"
            >
              {isRu
                ? 'Правовая информация и обратная связь'
                : 'Маълумоти ҳуқуқӣ ва робита бо мо'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center bg-slate-950/80 p-0.5 rounded-md border border-white/15">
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
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isRu ? 'Закрыть' : 'Пӯшидан'}
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Tabs */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map(({ id, labelRu, labelTj, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[11.5px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 border-amber-400 text-slate-950'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{isRu ? labelRu : labelTj}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="px-4 sm:px-5 py-4 space-y-3.5 overflow-y-auto inspector-scroll text-xs sm:text-[13px] leading-relaxed">
          {activeTab === 'copyright' && (
            <div className="space-y-3 text-slate-200">
              <div className="rounded-lg border border-amber-400/25 bg-amber-950/20 p-3.5 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {isRu
                    ? 'Интеллектуальная собственность и авторские права'
                    : 'Моликияти зеҳнӣ ва ҳуқуқи муаллиф'}
                </div>
                <p>
                  {isRu ? (
                    <>
                      © 2026 <strong className="text-white">Hasan Group</strong> и{' '}
                      <strong className="text-white">
                        Абдуллоев Хасан Акпарович
                      </strong>
                      . Все права на исходный код, 3D-геометрию, архитектурную
                      реконструкцию, текстуры, систему навигации и дизайн
                      интерфейса защищены.
                    </>
                  ) : (
                    <>
                      © 2026 <strong className="text-white">Hasan Group</strong> ва{' '}
                      <strong className="text-white">
                        Абдуллоев Ҳасан Акпарович
                      </strong>
                      . Ҳамаи ҳуқуқҳо ба рамзи барномавӣ, геометрияи 3D,
                      бозсозии меъморӣ, нақшаи роҳнамоӣ ва тарроҳии интерфейс
                      ҳифз карда шудаанд.
                    </>
                  )}
                </p>
              </div>

              <p className="text-slate-300">
                {isRu
                  ? 'Проект создан в качестве академической некоммерческой цифровой демонстрации для Таджикского государственного университета права, бизнеса и политики (ТГУПБП / ДДҲБСТ, г. Худжанд) с целью развития цифровой университетской среды.'
                  : 'Лоиҳа ҳамчун намоиши илмӣ-таълимии ғайритиҷоратӣ барои Донишгоҳи давлатии ҳуқуқ, бизнес ва сиёсати Тоҷикистон (ДДҲБСТ, ш. Хуҷанд) бо мақсади рушди муҳити рақамии донишгоҳ таҳия шудааст.'}
              </p>

              <p className="text-slate-300">
                {isRu
                  ? 'Запрещается несанкционированное копирование, декомпиляция, коммерческое распространение, перепродажа или публикация материалов данного цифрового двойника под чужим именем без предварительного письменного согласия правообладателя (Hasan Group).'
                  : 'Нусхабардории беиҷозат, тақсимоти тиҷоратӣ, фурӯши дубора ё нашри маводҳои ин дугоники рақамӣ бе розигии хаттии соҳиби ҳуқуқ (Hasan Group) қатъиян манъ аст.'}
              </p>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-3 text-slate-200">
              <div className="rounded-lg border border-sky-400/25 bg-sky-950/20 p-3.5 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  {isRu ? 'Политика конфиденциальности' : 'Сиёсати махфият'}
                </div>
                <p>
                  {isRu
                    ? 'Веб-приложение e-Campus TSULBP уважает приватность студентов, преподавателей и гостей кампуса.'
                    : 'Замимаи веби e-Campus TSULBP махфияти донишҷӯён, омӯзгорон ва меҳмонони шаҳракро пурра эҳтиром мекунад.'}
                </p>
              </div>

              <ul className="space-y-2 text-slate-300 list-disc pl-5">
                <li>
                  {isRu
                    ? 'Виртуальная позиция, координаты камеры на радаре и телеметрия дрона обрабатываются исключительно локально в оперативной памяти вашего браузера и никогда не передаются на внешние серверы.'
                    : 'Мавқеи виртуалӣ, координатаҳои радар ва телеметрияи дрон танҳо дар дохили браузери шумо коркард шуда, ба ягон сервери беруна фиристода намешаванд.'}
                </li>
                <li>
                  {isRu
                    ? 'Локальное хранилище браузера (localStorage) используется только для сохранения выбранного языка (RU/TJ), состояния звука и ваших локальных заметок обратной связи.'
                    : 'Хотираи маҳаллии браузер (localStorage) танҳо барои нигоҳ доштани забони интихобшуда (RU/TJ), ҳолати садо ва муроҷиатҳои шумо истифода мешавад.'}
                </li>
                <li>
                  {isRu
                    ? 'Обращения и отчёты об ошибках, отправленные через форму обратной связи или по электронной почте, используются исключительно для уточнения 3D-моделей корпусов и улучшения навигации.'
                    : 'Муроҷиатҳо ва паёмҳо оид ба хатогиҳо, ки тавассути шакли алоқа ё почта фиристода мешаванд, танҳо барои беҳтарсозии модели 3D ва роҳнамоии шаҳрак истифода мегарданд.'}
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-3 text-slate-200">
              <div className="rounded-lg border border-emerald-400/25 bg-emerald-950/20 p-3.5 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  {isRu
                    ? 'Пользовательское соглашение'
                    : 'Шартномаи истифодабарӣ'}
                </div>
                <p>
                  {isRu
                    ? 'Настоящие правила регулируют использование интерактивной 3D-карты и навигационной системы кампуса ДДҲБСТ.'
                    : 'Қоидаҳои мазкур тартиби истифодаи харитаи интерактивии 3D ва низоми роҳнамоии шаҳраки ДДҲБСТ-ро муайян мекунанд.'}
                </p>
              </div>

              <ul className="space-y-2 text-slate-300 list-disc pl-5">
                <li>
                  {isRu
                    ? 'Платформа предназначена для свободного ознакомительного и учебного использования студентами, абитуриентами, преподавателями и гостями университета.'
                    : 'Платформа барои истифодаи озоди иттилоотӣ ва таълимӣ аз ҷониби донишҷӯён, довталабон, омӯзгорон ва меҳмонони донишгоҳ пешбинӣ шудааст.'}
                </li>
                <li>
                  {isRu
                    ? 'Расположение кафедр, аудиторий и расписание звонков носят информационно-справочный характер; при посещении реальных корпусов руководствуйтесь официальными указателями деканатов и сайта tsulbp.tj.'
                    : 'Ҷойгиршавии кафедраҳо, ҳуҷраҳо ва ҷадвали зангҳо хусусияти маълумотӣ доранд; ҳангоми ташриф ба биноҳо ба эълонҳои расмии деканат ва сомонаи tsulbp.tj такя намоед.'}
                </li>
                <li>
                  {isRu
                    ? 'Запрещается использовать автоматизированный парсинг или модифицировать интерфейс с целью введения пользователей в заблуждение.'
                    : 'Истифодаи парсинги худкор ё тағйир додани интерфейс бо мақсади гумроҳ кардани истифодабарандагон манъ аст.'}
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-4">
              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isRu ? 'Категория обращения' : 'Навъи муроҷиат'}
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as FeedbackCategory)
                      }
                      className="w-full px-2.5 py-2 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {(Object.keys(categoryLabels) as FeedbackCategory[]).map(
                        (k) => (
                          <option key={k} value={k}>
                            {isRu ? categoryLabels[k].ru : categoryLabels[k].tj}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isRu ? 'Ваш статус' : 'Мақоми шумо'}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as FeedbackRole)}
                      className="w-full px-2.5 py-2 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      {(Object.keys(roleLabels) as FeedbackRole[]).map((r) => (
                        <option key={r} value={r}>
                          {isRu ? roleLabels[r].ru : roleLabels[r].tj}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    {isRu
                      ? 'Ваше имя (необязательно)'
                      : 'Номи шумо (ихтиёрӣ)'}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      isRu ? 'Например: Алишер К.' : 'Масалан: Алишер Қ.'
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    {isRu ? 'Текст сообщения' : 'Матни паём'}
                  </label>
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      isRu
                        ? 'Опишите идею, неточность в 3D или вопрос по кампусу...'
                        : 'Пешниҳод, нодурустӣ дар 3D ё саволи худро нависед...'
                    }
                    className="w-full px-2.5 py-2 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>

                {formError && (
                  <div className="text-[11px] text-rose-300 bg-rose-950/60 border border-rose-500/35 rounded-md px-3 py-1.5">
                    {formError}
                  </div>
                )}

                {submittedBanner && (
                  <div className="flex items-center gap-2 text-xs text-emerald-200 bg-emerald-950/60 border border-emerald-400/40 rounded-md px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {isRu
                        ? 'Спасибо! Ваше сообщение сохранено. Вы также можете отправить его напрямую разработчику по Email.'
                        : 'Ташаккур! Паёми шумо сабт шуд. Шумо инчунин метавонед онро ба почтаи таҳиягар фиристед.'}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isRu ? 'Отправить отзыв' : 'Фиристодани муроҷиат'}
                    </span>
                  </button>

                  <a
                    href={buildMailtoHref()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-white/15 text-slate-100 font-medium text-xs transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-sky-400" />
                    <span>
                      {isRu ? 'Отправить на Email' : 'Фиристодан ба Email'}
                    </span>
                  </a>
                </div>
              </form>

              {history.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {isRu
                        ? `История обращений (${history.length})`
                        : `Таърихи муроҷиатҳо (${history.length})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => persistHistory([])}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{isRu ? 'Очистить' : 'Тоза кардан'}</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-36 overflow-y-auto inspector-scroll">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-md border border-white/10 bg-slate-900/70 px-3 py-2 text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 font-mono-tabular">
                          <span className="text-amber-300 font-semibold truncate">
                            {isRu
                              ? categoryLabels[item.category].ru
                              : categoryLabels[item.category].tj}
                          </span>
                          <span className="shrink-0">{item.createdAt}</span>
                        </div>
                        <p className="text-slate-200 leading-snug">
                          {item.message}
                        </p>
                        <div className="text-[10px] text-slate-400">
                          {item.name} ·{' '}
                          {isRu
                            ? roleLabels[item.role].ru
                            : roleLabels[item.role].tj}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
