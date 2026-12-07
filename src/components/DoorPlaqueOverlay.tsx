import React from 'react';
import { DoorOpen } from 'lucide-react';
import type {
  AppLanguage,
  CampusScheduleStatus,
  DoorPlaqueInfo,
} from '../types/campus';

interface DoorPlaqueOverlayProps {
  lang: AppLanguage;
  door: DoorPlaqueInfo | null;
  scheduleStatus: CampusScheduleStatus;
}

export const DoorPlaqueOverlay: React.FC<DoorPlaqueOverlayProps> = ({
  lang,
  door,
  scheduleStatus,
}) => {
  if (!door) return null;

  const isRu = lang === 'ru';

  let statusLabel = '';
  let statusColor = 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35';

  if (scheduleStatus.isNight || !scheduleStatus.isCampusOpen) {
    statusLabel = isRu ? 'Вне учебного времени' : 'Берун аз вақти дарс';
    statusColor = 'text-slate-300 bg-slate-700/40 border-white/15';
  } else if (door.statusMode === 'office') {
    statusLabel = isRu ? 'Приёмные часы' : 'Соатҳои қабул';
    statusColor = 'text-amber-200 bg-amber-500/15 border-amber-400/40';
  } else if (door.statusMode === 'lab') {
    statusLabel = scheduleStatus.isBreak
      ? isRu
        ? 'Свободно · Тех. перерыв'
        : 'Озод · Танаффус'
      : isRu
        ? 'Идёт практическое занятие'
        : 'Дарси амалӣ идома дорад';
    statusColor = scheduleStatus.isBreak
      ? 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40'
      : 'text-sky-200 bg-sky-500/15 border-sky-400/40';
  } else if (door.statusMode === 'hall') {
    statusLabel = isRu ? 'Открыт для мероприятий' : 'Барои чорабиниҳо кушода';
    statusColor = 'text-amber-200 bg-amber-500/15 border-amber-400/40';
  } else {
    statusLabel = scheduleStatus.isBreak
      ? isRu
        ? 'Свободно (Перемена)'
        : 'Озод (Танаффус)'
      : isRu
        ? 'Идёт лекция'
        : 'Лексия идома дорад';
    statusColor = scheduleStatus.isBreak
      ? 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40'
      : 'text-sky-200 bg-sky-500/15 border-sky-400/40';
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const hasScreenCoords =
    typeof door.screenX === 'number' && typeof door.screenY === 'number';
  const left = hasScreenCoords
    ? Math.min(Math.max(16, (door.screenX ?? 0) + 14), vw - 270)
    : undefined;
  const top = hasScreenCoords
    ? Math.min(Math.max(72, (door.screenY ?? 0) - 32), vh - 165)
    : undefined;

  return (
    <div
      style={
        hasScreenCoords
          ? { left: `${left}px`, top: `${top}px` }
          : undefined
      }
      className={`pointer-events-none fixed z-30 w-[252px] rounded-xl border border-white/20 bg-[rgba(11,18,34,0.88)] backdrop-blur-md p-3 text-slate-100 shadow-2xl ${
        hasScreenCoords ? '' : 'top-28 left-1/2 -translate-x-1/2'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10.5px] font-mono-tabular font-bold text-amber-300">
          <DoorOpen className="w-3 h-3 shrink-0" />
          {door.roomNumber}
        </span>
        <span className="text-[10px] font-mono-tabular text-slate-400">
          {isRu ? `${door.floor}-й этаж` : `Ошёнаи ${door.floor}`}
        </span>
      </div>
      <div className="mt-1.5 text-xs font-semibold text-white leading-snug">
        {isRu ? door.titleRu : door.titleTj}
      </div>
      <div className="mt-0.5 text-[10.5px] text-slate-300 truncate">
        {isRu ? door.departmentRu : door.departmentTj}
      </div>
      <div className="mt-2">
        <span
          className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${statusColor}`}
        >
          {statusLabel}
        </span>
      </div>
    </div>
  );
};
