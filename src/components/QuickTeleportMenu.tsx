import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { TELEPORT_LOCATIONS } from '../data/campusFloorPlans';
import type { AppLanguage, TeleportLocation } from '../types/campus';

interface QuickTeleportMenuProps {
  lang: AppLanguage;
  onTeleport: (loc: TeleportLocation) => void;
}

export const QuickTeleportMenu: React.FC<QuickTeleportMenuProps> = ({
  lang,
  onTeleport,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isRu = lang === 'ru';

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/15 hover:bg-sky-500/25 px-2.5 py-1.5 text-xs font-medium text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
        title={isRu ? 'Быстрый телепорт в корпус и этаж' : 'Кӯчидани фаврӣ ба бино ва ошёна'}
      >
        <MapPin className="w-3.5 h-3.5 text-sky-300 shrink-0" />
        <span className="hidden sm:inline">
          {isRu ? 'Телепорт' : 'Кӯчидан'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-sky-300/80 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 max-h-[70vh] overflow-y-auto rounded-xl border border-white/15 bg-[rgba(11,18,34,0.96)] p-1.5 shadow-2xl z-50"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {isRu ? 'Быстрый телепорт в локацию' : 'Кӯчидани фаврӣ ба макон'}
          </div>
          <div className="space-y-0.5">
            {TELEPORT_LOCATIONS.map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => {
                  onTeleport(loc);
                  setOpen(false);
                }}
                className="w-full flex flex-col items-start text-left rounded-lg px-2.5 py-2 hover:bg-sky-500/20 border border-transparent hover:border-sky-400/30 transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-white leading-tight">
                  {isRu ? loc.labelRu : loc.labelTj}
                </span>
                <span className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  {isRu ? loc.subRu : loc.subTj}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
