import React, { useState } from 'react';
import { Bell, ChevronDown, Clock } from 'lucide-react';
import type {
  AppLanguage,
  CampusScheduleMode,
  CampusScheduleStatus,
} from '../types/campus';

interface LiveScheduleBadgeProps {
  lang: AppLanguage;
  status: CampusScheduleStatus;
  scheduleMode: CampusScheduleMode;
  onChangeScheduleMode: (mode: CampusScheduleMode) => void;
  bellRinging: boolean;
  onRingBell: () => void;
  onJumpToHour: (hour: number) => void;
}

const BELL_SCHEDULE_ITEMS: Array<{
  hour: number;
  time: string;
  labelRu: string;
  labelTj: string;
}> = [
  { hour: 8.1, time: '08:00', labelRu: '1-я пара', labelTj: 'Дарси 1-ум' },
  { hour: 9.4, time: '09:20', labelRu: 'Перемена', labelTj: 'Танаффус' },
  { hour: 9.7, time: '09:35', labelRu: '2-я пара', labelTj: 'Дарси 2-юм' },
  { hour: 11.0, time: '10:55', labelRu: 'Перемена', labelTj: 'Танаффус' },
  { hour: 13.0, time: '12:30', labelRu: 'Обед', labelTj: 'Танаффуси нисфирӯзӣ' },
  { hour: 13.7, time: '13:30', labelRu: '4-я пара', labelTj: 'Дарси 4-ум' },
  { hour: 18.5, time: '18:30', labelRu: 'Закат', labelTj: 'Ғуруб' },
  { hour: 22.0, time: '22:00', labelRu: 'Ночь (закрыто)', labelTj: 'Шаб (баста)' },
];

export const LiveScheduleBadge: React.FC<LiveScheduleBadgeProps> = ({
  lang,
  status,
  scheduleMode,
  onChangeScheduleMode,
  bellRinging,
  onRingBell,
  onJumpToHour,
}) => {
  const [open, setOpen] = useState(false);
  const isRu = lang === 'ru';

  const dotColor = status.isNight
    ? '#64748b'
    : status.isBreak
      ? '#f59e0b'
      : status.isCampusOpen
        ? '#10b981'
        : '#38bdf8';

  const modeOptions: Array<{
    id: CampusScheduleMode;
    labelRu: string;
    labelTj: string;
  }> = [
    { id: 'auto', labelRu: 'Авто', labelTj: 'Авто' },
    { id: 'break', labelRu: 'Перемена', labelTj: 'Танаффус' },
    { id: 'class', labelRu: 'Идёт пара', labelTj: 'Дарс' },
  ];

  return (
    <div className="fixed top-3 right-4 z-30 flex flex-col items-end">
      <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[rgba(11,18,34,0.92)] px-2.5 py-1.5 shadow-xl text-xs text-slate-100">
        <button
          type="button"
          onClick={onRingBell}
          disabled={status.isNight}
          title={
            status.isNight
              ? isRu
                ? 'Ночью звонок отключён'
                : 'Дар вақти шаб занг хомӯш аст'
              : isRu
                ? 'Подать университетский звонок'
                : 'Занги донишгоҳро задан'
          }
          className={`p-1 rounded border transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            bellRinging
              ? 'bg-amber-500 border-amber-300 text-slate-950'
              : 'bg-slate-900 border-white/10 text-amber-400 hover:bg-slate-800'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-left cursor-pointer"
        >
          <span
            className="inline-block w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: dotColor }}
          />
          <span className="font-semibold text-white whitespace-nowrap max-w-[200px] truncate">
            {isRu ? status.labelRu : status.labelTj}
          </span>
          <span aria-hidden="true" className="text-slate-500">
            ·
          </span>
          <span className="font-mono-tabular text-amber-300 font-semibold whitespace-nowrap">
            {status.formattedTime}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>

      {open && (
        <div className="mt-1.5 w-[278px] rounded-lg border border-white/15 bg-[rgba(11,18,34,0.96)] p-2.5 shadow-2xl text-xs text-slate-200 space-y-2">
          <div className="pb-1.5 border-b border-white/10">
            <div className="text-[11px] font-semibold text-white">
              {isRu ? 'Расписание звонков ДДҲБСТ' : 'Ҷадвали зангҳои ДДҲБСТ'}
            </div>
            <div className="text-[10.5px] text-slate-400 mt-0.5">
              {isRu ? status.subLabelRu : status.subLabelTj}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-md bg-slate-950/90 border border-white/10">
            {modeOptions.map((opt) => {
              const active = scheduleMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScheduleMode(opt.id)}
                  className={`px-1.5 py-1 rounded text-[10.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? opt.id === 'break'
                        ? 'bg-amber-500 text-slate-950'
                        : opt.id === 'class'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isRu ? opt.labelRu : opt.labelTj}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1">
            {BELL_SCHEDULE_ITEMS.map((item) => (
              <button
                key={item.time}
                type="button"
                onClick={() => {
                  onJumpToHour(item.hour);
                  setOpen(false);
                }}
                className="flex items-center justify-between gap-1 px-2 py-1.5 rounded bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-left transition-colors cursor-pointer"
              >
                <span className="truncate text-[11px] text-slate-100">
                  {isRu ? item.labelRu : item.labelTj}
                </span>
                <span className="font-mono-tabular text-[10px] text-amber-300 shrink-0">
                  {item.time}
                </span>
              </button>
            ))}
          </div>

          <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[10.5px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {isRu ? 'Активность кампуса' : 'Фаъолияти шаҳрак'}
            </span>
            <span className="font-mono-tabular font-semibold text-slate-200">
              {status.occupancyPct}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
