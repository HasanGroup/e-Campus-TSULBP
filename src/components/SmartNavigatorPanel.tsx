import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Footprints,
  Link2,
  MapPin,
  Navigation,
  Route,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { CAMPUS_BUILDINGS, getBuildingShareSlug } from '../data/campusData';
import {
  CAMPUS_LOCATOR_ITEMS,
  TEACHER_DIRECTORY,
  WALKWAY_NODES,
  getTeacherActiveAssignment,
} from '../data/campusNavigation';
import type {
  AppLanguage,
  CampusLocatorItem,
  CampusRouteResult,
} from '../types/campus';

interface SmartNavigatorPanelProps {
  isOpen: boolean;
  lang: AppLanguage;
  activeTab: 'locator' | 'route';
  onChangeTab: (tab: 'locator' | 'route') => void;
  selectedLocator: CampusLocatorItem | null;
  onSelectLocator: (item: CampusLocatorItem) => void;
  isBreakMode: boolean;
  fromId: string;
  toId: string;
  onChangeRouteEndpoints: (fromId: string, toId: string) => void;
  activeRoute: CampusRouteResult | null;
  onClearRoute: () => void;
  onClose: () => void;
}

const KIND_LABELS = {
  department: { ru: 'Кафедра', tj: 'Кафедра' },
  faculty: { ru: 'Факультет', tj: 'Факултет' },
  admin: { ru: 'Ректорат', tj: 'Раёсат' },
  facility: { ru: 'Объект', tj: 'Иншоот' },
} as const;

export const SmartNavigatorPanel: React.FC<SmartNavigatorPanelProps> = ({
  isOpen,
  lang,
  activeTab,
  onChangeTab,
  selectedLocator,
  onSelectLocator,
  isBreakMode,
  fromId,
  toId,
  onChangeRouteEndpoints,
  activeRoute,
  onClearRoute,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [copiedLocator, setCopiedLocator] = useState(false);
  const isRu = lang === 'ru';

  const handleCopyLocatorLink = async (buildingId: string, locatorId: string) => {
    const slug = getBuildingShareSlug(buildingId);
    const hash = `#building=${slug}&locator=${locatorId}`;
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, '', hash);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedLocator(true);
    window.setTimeout(() => setCopiedLocator(false), 1800);
  };

  const routableBuildings = useMemo(() => {
    const validIds = new Set(
      WALKWAY_NODES.map((n) => n.buildingId).filter(Boolean) as string[]
    );
    return CAMPUS_BUILDINGS.filter((b) => validIds.has(b.id));
  }, []);

  const buildingById = useMemo(
    () => new Map(CAMPUS_BUILDINGS.map((b) => [b.id, b])),
    []
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CAMPUS_LOCATOR_ITEMS;
    return CAMPUS_LOCATOR_ITEMS.filter((item) => {
      const b = buildingById.get(item.buildingId);
      const haystack = [
        item.titleRu,
        item.titleTj,
        item.personRu,
        item.personTj,
        item.room,
        item.floorRu,
        item.floorTj,
        b?.nameRu ?? '',
        b?.nameTj ?? '',
        b?.code ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, buildingById]);

  const filteredTeachers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TEACHER_DIRECTORY;
    return TEACHER_DIRECTORY.filter((t) => {
      const haystack = [
        t.nameRu,
        t.nameTj,
        t.roleRu,
        t.roleTj,
        t.facultyRu,
        t.facultyTj,
        t.subjectRu,
        t.subjectTj,
        t.officeRoom,
        t.classRoom,
        t.pairTime,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query]);

  if (!isOpen) return null;

  const selectedBuilding = selectedLocator
    ? buildingById.get(selectedLocator.buildingId)
    : null;

  const presets: Array<{
    from: string;
    to: string;
    labelRu: string;
    labelTj: string;
  }> = [
    {
      from: 'main_gate',
      to: 'building_5_new',
      labelRu: 'Ворота → Библиотека',
      labelTj: 'Дарвоза → Китобхона',
    },
    {
      from: 'rectorate',
      to: 'east_rotunda_hall',
      labelRu: 'Главный → Технопарк',
      labelTj: 'Асосӣ → Парки технологӣ',
    },
    {
      from: 'main_gate',
      to: 'northeast_main_hall',
      labelRu: 'Ворота → 2-й корпус',
      labelTj: 'Дарвоза → Бинои 2-юм',
    },
  ];

  return (
    <aside
      aria-label={isRu ? 'Умный навигатор кампуса' : 'Навигатори оқилонаи шаҳрак'}
      className="fixed top-16 left-3 z-20 w-[348px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-160px)] flex flex-col rounded-lg border border-white/15 bg-[rgba(11,18,34,0.95)] text-slate-100 shadow-2xl overflow-hidden"
    >
      {/* Header + Tabs */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Navigation className="w-4 h-4 text-sky-400 shrink-0" />
            <h2 className="text-[13px] font-semibold text-white truncate">
              {isRu ? 'Навигатор кампуса' : 'Навигатори шаҳрак'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isRu ? 'Закрыть навигатор' : 'Пӯшидани навигатор'}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-slate-950/80 border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'locator'}
            onClick={() => onChangeTab('locator')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'locator'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isRu ? 'Где преподаватель?' : 'Ҷойгиршавии омӯзгор'}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'route'}
            onClick={() => onChangeTab('route')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'route'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Route className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isRu ? 'Маршрут 3D' : 'Масири 3D'}
            </span>
          </button>
        </div>
      </div>

      {/* Tab 1: Teacher & Department Locator */}
      {activeTab === 'locator' && (
        <div className="flex flex-col min-h-0 flex-1">
          <div className="px-3.5 pt-2.5 pb-2 border-b border-white/10">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isRu
                    ? 'ФИО преподавателя, предмет, кафедра, ауд...'
                    : 'Номи омӯзгор, фан, кафедра, ҳуҷра...'
                }
                className="w-full pl-8 pr-7 py-1.5 rounded-md bg-slate-950/85 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={isRu ? 'Очистить' : 'Тоза кардан'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {selectedLocator && selectedBuilding && (
            <div className="mx-3.5 mt-2.5 p-2.5 rounded-md bg-amber-500/12 border border-amber-400/40 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                    {selectedBuilding.code} ·{' '}
                    {isRu ? selectedBuilding.nameRu : selectedBuilding.nameTj}
                  </div>
                  <div className="text-xs font-semibold text-white leading-snug mt-0.5">
                    {isRu ? selectedLocator.titleRu : selectedLocator.titleTj}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="text-[10.5px] text-slate-300 hover:text-white underline shrink-0 cursor-pointer"
                >
                  {isRu ? 'Сброс' : 'Тоза'}
                </button>
              </div>
              <div className="text-[11px] text-slate-200">
                {isRu ? selectedLocator.personRu : selectedLocator.personTj}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-slate-300 font-mono-tabular pt-0.5">
                <span className="inline-flex items-center gap-1 text-amber-200 font-semibold">
                  <MapPin className="w-3 h-3 shrink-0" />
                  {isRu ? selectedLocator.floorRu : selectedLocator.floorTj} ·{' '}
                  {isRu ? 'Каб.' : 'Ҳуҷ.'} {selectedLocator.room}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                  {isRu ? selectedLocator.hoursRu : selectedLocator.hoursTj}
                </span>
              </div>
              {activeRoute && (
                <div className="flex items-center justify-between gap-2 text-[10.5px] text-sky-300 font-mono-tabular pt-1.5 border-t border-white/10">
                  <span className="truncate">
                    {isRu
                      ? `~${activeRoute.distanceMeters} м · ${activeRoute.walkMinutes} мин`
                      : `~${activeRoute.distanceMeters} м · ${activeRoute.walkMinutes} дақ`}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyLocatorLink(
                        selectedLocator.buildingId,
                        selectedLocator.id
                      )
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/15 text-slate-200 shrink-0 cursor-pointer"
                  >
                    {copiedLocator ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Link2 className="w-3 h-3 text-amber-400" />
                    )}
                    <span>
                      {copiedLocator
                        ? isRu
                          ? 'Скопировано'
                          : 'Нусха шуд'
                        : isRu
                          ? 'Скопировать ссылку'
                          : 'Нусхаи пайванд'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="px-3.5 py-2.5 space-y-2.5 overflow-y-auto inspector-scroll">
            {/* Teacher Directory with live Перемена / Пара assignment */}
            {filteredTeachers.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>
                    {isRu
                      ? 'Преподаватели и расписание'
                      : 'Омӯзгорон ва ҷадвал'}
                  </span>
                  <span
                    className={
                      isBreakMode ? 'text-amber-300' : 'text-emerald-300'
                    }
                  >
                    {isBreakMode
                      ? isRu
                        ? 'Перемена'
                        : 'Танаффус'
                      : isRu
                        ? 'Идёт пара'
                        : 'Дарс'}
                  </span>
                </div>
                {filteredTeachers.map((teacher) => {
                  const assignment = getTeacherActiveAssignment(
                    teacher,
                    isBreakMode
                  );
                  const b = buildingById.get(assignment.buildingId);
                  const isSelected =
                    selectedLocator?.id === assignment.locatorItem.id &&
                    selectedLocator?.room === assignment.room;
                  return (
                    <button
                      key={teacher.id}
                      type="button"
                      onClick={() => onSelectLocator(assignment.locatorItem)}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-400/50 text-white'
                          : 'bg-slate-900/80 border-white/10 hover:border-white/25 hover:bg-slate-800/80 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                        <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-white/10 text-amber-300 font-semibold">
                          {b?.code ?? ''} · {assignment.floor}{' '}
                          {isRu ? 'эт.' : 'ош.'}
                        </span>
                        <span className="text-slate-400 shrink-0">
                          {teacher.pairTime}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">
                          {isRu ? teacher.nameRu : teacher.nameTj}
                        </span>
                        <span className="text-[10.5px] text-sky-300 font-mono-tabular shrink-0">
                          {assignment.room}
                        </span>
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] truncate ${
                          isBreakMode ? 'text-amber-200/90' : 'text-emerald-300/90'
                        }`}
                      >
                        {isRu ? assignment.statusRu : assignment.statusTj}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Departments, Faculties & Facilities */}
            {filteredItems.length > 0 && (
              <div className="space-y-1.5 pt-1 border-t border-white/10">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {isRu ? 'Кафедры и объекты' : 'Кафедраҳо ва иншоот'}
                </div>
                {filteredItems.map((item) => {
                  const b = buildingById.get(item.buildingId);
                  const isSelected = item.id === selectedLocator?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectLocator(item)}
                      className={`w-full text-left p-2.5 rounded-md border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/15 border-amber-400/50 text-white'
                          : 'bg-slate-900/75 border-white/10 hover:border-white/25 hover:bg-slate-800/80 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                        <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-white/10 text-amber-300 font-semibold">
                          {b?.code ?? ''}
                        </span>
                        <span className="text-slate-400 truncate">
                          {isRu
                            ? KIND_LABELS[item.kind].ru
                            : KIND_LABELS[item.kind].tj}{' '}
                          · {isRu ? item.floorRu : item.floorTj}, {item.room}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold leading-snug">
                        {isRu ? item.titleRu : item.titleTj}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                        {isRu ? item.personRu : item.personTj}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {filteredTeachers.length === 0 && filteredItems.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                {isRu ? 'Ничего не найдено' : 'Ҳеҷ чиз ёфт нашуд'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: 3D Route Navigation */}
      {activeTab === 'route' && (
        <div className="p-3.5 space-y-3 overflow-y-auto inspector-scroll text-xs">
          <div className="space-y-2">
            <div>
              <label className="block text-[10.5px] text-slate-400 mb-1">
                {isRu ? 'Откуда' : 'Аз куҷо'}
              </label>
              <select
                value={fromId}
                onChange={(e) => onChangeRouteEndpoints(e.target.value, toId)}
                className="w-full px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400 cursor-pointer"
              >
                {routableBuildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {isRu ? b.nameRu : b.nameTj}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => onChangeRouteEndpoints(toId, fromId)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-white/10 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span>{isRu ? 'Поменять местами' : 'Иваз кардан'}</span>
              </button>
            </div>

            <div>
              <label className="block text-[10.5px] text-slate-400 mb-1">
                {isRu ? 'Куда' : 'Ба куҷо'}
              </label>
              <select
                value={toId}
                onChange={(e) => onChangeRouteEndpoints(fromId, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-white/15 text-xs text-white focus:outline-none focus:border-sky-400 cursor-pointer"
              >
                {routableBuildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {isRu ? b.nameRu : b.nameTj}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="pt-2 border-t border-white/10 space-y-1.5">
            <div className="text-[10.5px] text-slate-400">
              {isRu ? 'Популярные маршруты' : 'Масирҳои маъмул'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={`${p.from}-${p.to}`}
                  type="button"
                  onClick={() => onChangeRouteEndpoints(p.from, p.to)}
                  className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-white/10 text-[11px] text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isRu ? p.labelRu : p.labelTj}
                </button>
              ))}
            </div>
          </div>

          {/* Active Route Summary */}
          {activeRoute && (
            <div className="p-3 rounded-md bg-sky-500/12 border border-sky-400/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-sky-300">
                  {isRu ? 'Пешеходный маршрут 3D' : 'Масири пиёдагарди 3D'}
                </span>
                <button
                  type="button"
                  onClick={onClearRoute}
                  className="text-[11px] text-slate-300 hover:text-white underline cursor-pointer"
                >
                  {isRu ? 'Сбросить' : 'Тоза кардан'}
                </button>
              </div>
              <div className="flex items-center gap-4 text-sm font-semibold text-white font-mono-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <Footprints className="w-4 h-4 text-sky-400" />
                  {activeRoute.distanceMeters} {isRu ? 'м' : 'м'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Clock className="w-4 h-4" />~{activeRoute.walkMinutes}{' '}
                  {isRu ? 'мин' : 'дақ'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {activeRoute.targetRoomLabelRu
                  ? isRu
                    ? `Линия 3D ведёт через вход и лестницу прямо до: ${activeRoute.targetRoomLabelRu}.`
                    : `Хатти 3D то даромадгоҳ ва зинапоя ба: ${activeRoute.targetRoomLabelTj ?? activeRoute.targetRoomLabelRu} мебарад.`
                  : isRu
                    ? 'Светящаяся трасса проложена по пешеходным аллеям кампуса.'
                    : 'Хатти равшан дар харитаи 3D аз рӯи роҳравҳои шаҳрак кашида шуд.'}
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
