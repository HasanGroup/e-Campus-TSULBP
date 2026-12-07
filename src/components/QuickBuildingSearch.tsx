import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, DoorOpen, Search, X } from 'lucide-react';
import type {
  AppLanguage,
  CampusBuildingMeta,
  CampusLocatorItem,
} from '../types/campus';

interface QuickBuildingSearchProps {
  lang: AppLanguage;
  buildings: CampusBuildingMeta[];
  locators?: CampusLocatorItem[];
  selectedBuildingId: string | null;
  onSelectBuilding: (building: CampusBuildingMeta) => void;
  onSelectLocator?: (item: CampusLocatorItem) => void;
}

export const QuickBuildingSearch: React.FC<QuickBuildingSearchProps> = ({
  lang,
  buildings,
  locators = [],
  selectedBuildingId,
  onSelectBuilding,
  onSelectLocator,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return buildings;
    return buildings.filter((b) => {
      const hay = [
        b.code,
        b.nameRu,
        b.nameTj,
        b.nameEn,
        b.categoryRu,
        b.categoryTj,
        ...b.departmentsRu,
        ...b.departmentsTj,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [buildings, query]);

  const filteredLocators = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return locators
      .filter((item) => {
        const hay = [
          item.titleRu,
          item.titleTj,
          item.personRu,
          item.personTj,
          item.room,
          item.floorRu,
          item.floorTj,
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [locators, query]);

  const findMatchingDept = (b: CampusBuildingMeta): string | null => {
    const q = query.trim().toLowerCase();
    const list = isRu ? b.departmentsRu : b.departmentsTj;
    if (!q) return list[0] ?? null;
    return (
      list.find((d) => d.toLowerCase().includes(q)) ??
      (isRu ? b.departmentsTj : b.departmentsRu).find((d) =>
        d.toLowerCase().includes(q)
      ) ??
      list[0] ??
      null
    );
  };

  const handleSelect = (building: CampusBuildingMeta) => {
    onSelectBuilding(building);
    setOpen(false);
  };

  const handleSelectLoc = (item: CampusLocatorItem) => {
    if (onSelectLocator) {
      onSelectLocator(item);
    } else {
      const b = buildings.find((bld) => bld.id === item.buildingId);
      if (b) onSelectBuilding(b);
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-48 sm:w-60 md:w-64">
      <div className="flex items-center gap-1.5 rounded-md border border-white/15 bg-slate-950/85 px-2.5 py-1.5 focus-within:border-amber-400/70 transition-colors">
        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              (e.target as HTMLInputElement).blur();
            } else if (e.key === 'Enter') {
              if (filteredLocators.length > 0 && filtered.length === 0) {
                handleSelectLoc(filteredLocators[0]);
              } else if (filtered.length > 0) {
                handleSelect(filtered[0]);
              } else if (filteredLocators.length > 0) {
                handleSelectLoc(filteredLocators[0]);
              }
            }
          }}
          placeholder={
            isRu
              ? 'Корпус, аудитория, зал...'
              : 'Бино, синфхона, толор...'
          }
          aria-label={
            isRu ? 'Поиск корпуса или кабинета' : 'Ҷустуҷӯи бино ё утоқ'
          }
          className="w-full bg-transparent text-[11.5px] text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOpen(true);
            }}
            aria-label={isRu ? 'Очистить поиск' : 'Тоза кардани ҷустуҷӯ'}
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 max-h-80 overflow-y-auto inspector-scroll rounded-lg border border-white/15 bg-[rgba(11,18,34,0.97)] shadow-2xl z-40 py-1">
          {filtered.length === 0 && filteredLocators.length === 0 ? (
            <div className="px-3 py-3 text-[11.5px] text-slate-400 text-center">
              {isRu ? 'Корпус или кабинет не найдены' : 'Бино ё утоқ ёфт нашуд'}
            </div>
          ) : (
            <>
              {filteredLocators.length > 0 && (
                <div className="border-b border-white/10 pb-1 mb-1">
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                    {isRu ? 'Кабинеты и залы (маршрут 3D)' : 'Утоқҳо ва толорҳо (масир)'}
                  </div>
                  {filteredLocators.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handleSelectLoc(loc)}
                      className="w-full text-left px-3 py-1.5 flex items-start gap-2.5 hover:bg-sky-500/15 text-slate-100 transition-colors cursor-pointer"
                    >
                      <span className="mt-0.5 inline-flex items-center justify-center min-w-[34px] px-1 py-0.5 rounded bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono-tabular font-bold text-sky-300 shrink-0">
                        {loc.room}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-semibold leading-snug truncate">
                          {isRu ? loc.titleRu : loc.titleTj}
                        </div>
                        <div className="text-[10.5px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <DoorOpen className="w-2.5 h-2.5 shrink-0 text-sky-400" />
                          <span className="truncate">
                            {isRu ? loc.floorRu : loc.floorTj}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {filtered.map((b) => {
                const isSelected = b.id === selectedBuildingId;
                const primaryName = isRu ? b.nameRu : b.nameTj;
                const deptHint = findMatchingDept(b);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelect(b)}
                    className={`w-full text-left px-3 py-2 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/15 text-amber-200'
                        : 'hover:bg-white/10 text-slate-200'
                    }`}
                  >
                    <span className="mt-0.5 inline-flex items-center justify-center min-w-[28px] px-1 py-0.5 rounded bg-slate-800 border border-white/15 text-[10px] font-mono-tabular font-bold text-amber-400 shrink-0">
                      {b.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11.5px] font-semibold leading-snug truncate">
                        {primaryName}
                      </div>
                      {deptHint && (
                        <div className="text-[10.5px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <Building2 className="w-2.5 h-2.5 shrink-0 text-slate-500" />
                          <span className="truncate">{deptHint}</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
};
