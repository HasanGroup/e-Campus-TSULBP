import React from 'react';
import { Eye, Footprints, Layers } from 'lucide-react';
import type { AppLanguage, FloorSelection } from '../types/campus';

interface FloorSelectorPanelProps {
  lang: AppLanguage;
  selectedFloor: FloorSelection;
  cutawayEnabled: boolean;
  hasInspectorOpen: boolean;
  onSelectFloor: (floor: FloorSelection) => void;
  onToggleCutaway: () => void;
  onEnterFloorWalk: (floor: number) => void;
}

const FLOOR_OPTIONS: FloorSelection[] = ['all', 'roof', 7, 6, 5, 4, 3, 2, 1];

const FLOOR_HINTS: Record<number, { ru: string; tj: string }> = {
  1: { ru: 'Вестибюль, охрана, гардероб, ауд.', tj: 'Вестибюл, муҳофизат, гардероб' },
  2: { ru: 'Ректорат, Бухгалтерия, Кадры', tj: 'Раёсат, Муҳосибот, Кадрҳо' },
  3: { ru: 'Админ (50%) / Деканат и кафедры (50%)', tj: 'Маъмурӣ (50%) / Таълимӣ (50%)' },
  4: { ru: 'Аудитории и Компьютерные классы', tj: 'Синфхонаҳо ва Компютерҳо' },
  5: { ru: 'Факультет бизнеса и аудитории', tj: 'Факултети бизнес ва синфхонаҳо' },
  6: { ru: 'Актовый зал (сцена и трибуна)', tj: 'Толори маҷлисгоҳ (Актовый зал)' },
  7: { ru: 'Магистратура и верхние кафедры', tj: 'Магистратура ва кафедраҳо' },
};

export const FloorSelectorPanel: React.FC<FloorSelectorPanelProps> = ({
  lang,
  selectedFloor,
  cutawayEnabled,
  hasInspectorOpen,
  onSelectFloor,
  onToggleCutaway,
  onEnterFloorWalk,
}) => {
  const isRu = lang === 'ru';
  const numericFloor = typeof selectedFloor === 'number' ? selectedFloor : null;

  return (
    <aside
      aria-label={isRu ? 'Выбор этажа и разрез' : 'Интихоби ошёна ва буриш'}
      className={`fixed z-20 transition-all duration-200 ${
        hasInspectorOpen
          ? 'top-16 left-3 sm:left-auto sm:right-[23.5rem]'
          : 'top-28 sm:top-32 right-3 sm:right-4'
      }`}
    >
      <div className="rounded-xl border border-white/15 bg-[rgba(11,18,34,0.9)] backdrop-blur-md p-2 shadow-2xl flex flex-col gap-1.5 w-[132px] sm:w-[148px]">
        <div className="flex items-center justify-between gap-1 px-1">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-200">
            <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{isRu ? 'Этажи' : 'Ошёнаҳо'}</span>
          </span>
          <button
            type="button"
            onClick={onToggleCutaway}
            title={
              isRu
                ? 'Режим разреза (скрыть крышу и верхние этажи)'
                : 'Ҳолати буриш (пинҳони бом)'
            }
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
              cutawayEnabled
                ? 'bg-cyan-400 border-cyan-300 text-slate-950'
                : 'bg-slate-900/90 border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Eye className="w-2.5 h-2.5 shrink-0" />
            <span>{isRu ? 'Разрез' : 'Буриш'}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {FLOOR_OPTIONS.map((opt) => {
            const active = selectedFloor === opt;
            const label =
              opt === 'all'
                ? isRu
                  ? 'Все'
                  : 'Ҳама'
                : opt === 'roof'
                  ? isRu
                    ? 'Крыша'
                    : 'Бом'
                  : `${opt}`;
            const spanClass =
              opt === 'all' ? 'col-span-1' : opt === 'roof' ? 'col-span-2' : '';
            return (
              <button
                key={String(opt)}
                type="button"
                onClick={() => onSelectFloor(opt)}
                className={`${spanClass} px-1.5 py-1 rounded text-[10.5px] font-semibold font-mono-tabular transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900/85 border border-white/10 text-slate-200 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {numericFloor !== null && (
          <div className="pt-1 border-t border-white/10 space-y-1.5">
            <div className="text-[10px] text-slate-300 leading-tight px-0.5">
              {isRu
                ? FLOOR_HINTS[numericFloor]?.ru
                : FLOOR_HINTS[numericFloor]?.tj}
            </div>
            <button
              type="button"
              onClick={() => onEnterFloorWalk(numericFloor)}
              className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10.5px] font-semibold transition-colors cursor-pointer"
            >
              <Footprints className="w-3 h-3 shrink-0" />
              <span>
                {isRu ? `Войти (${numericFloor} эт.)` : `Ворид (${numericFloor} ош.)`}
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
