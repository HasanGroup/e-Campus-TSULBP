import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  Layers,
  Moon,
  Navigation2,
  Play,
  Radar,
  ScanLine,
  SlidersHorizontal,
  Square,
  Sun,
  Sunrise,
  Sunset,
  Tag,
} from 'lucide-react';
import { CAMERA_PRESETS } from '../data/campusData';
import { formatTimeHours } from '../data/campusSchedule';
import type {
  AppLanguage,
  CameraPresetId,
  CampusScheduleMode,
  LayerVisibility,
  LightingMode,
  NavigationMode,
} from '../types/campus';

interface ControlDockProps {
  lang: AppLanguage;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activePreset: CameraPresetId;
  onSelectPreset: (presetId: CameraPresetId) => void;
  navigationMode: NavigationMode;
  onChangeNavigationMode: (mode: NavigationMode) => void;
  autoTourActive: boolean;
  onToggleAutoTour: () => void;
  xrayMode: boolean;
  onToggleXrayMode: () => void;
  lightingMode: LightingMode;
  timeOfDay: number;
  scheduleMode: CampusScheduleMode;
  onChangeScheduleMode: (mode: CampusScheduleMode) => void;
  onSelectLighting: (mode: LightingMode) => void;
  onChangeTimeOfDay: (hours: number) => void;
  layers: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  lang,
  collapsed,
  onToggleCollapse,
  activePreset,
  onSelectPreset,
  navigationMode,
  onChangeNavigationMode,
  autoTourActive,
  onToggleAutoTour,
  xrayMode,
  onToggleXrayMode,
  lightingMode,
  timeOfDay,
  scheduleMode,
  onChangeScheduleMode,
  onSelectLighting,
  onChangeTimeOfDay,
  layers,
  onToggleLayer,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const isRu = lang === 'ru';

  const scheduleOptions: Array<{
    id: CampusScheduleMode;
    labelRu: string;
    labelTj: string;
  }> = [
    { id: 'auto', labelRu: 'Авто', labelTj: 'Авто' },
    { id: 'break', labelRu: 'Перемена', labelTj: 'Танаффус' },
    { id: 'class', labelRu: 'Пара', labelTj: 'Дарс' },
  ];

  const lightingPresets: Array<{
    id: LightingMode;
    labelRu: string;
    labelTj: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'morning', labelRu: 'Утро', labelTj: 'Субҳ', icon: Sunrise },
    { id: 'day', labelRu: 'День', labelTj: 'Рӯз', icon: Sun },
    { id: 'midday', labelRu: 'Обед', labelTj: 'Нисфирӯз', icon: Sun },
    { id: 'sunset', labelRu: 'Закат', labelTj: 'Ғуруб', icon: Sunset },
    { id: 'night', labelRu: 'Ночь', labelTj: 'Шаб', icon: Moon },
  ];

  return (
    <div
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      className="pointer-events-none fixed bottom-2 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[calc(100vw-1rem)] sm:w-auto max-w-[min(1180px,97vw)]"
    >
      {/* Mobile Expandable Drawer (Camera Presets + Solar Lighting & Slider) */}
      {mobileDrawerOpen && (
        <div className="md:hidden pointer-events-auto mb-1.5 w-full rounded-lg border border-white/15 bg-[rgba(15,23,42,0.96)] p-2.5 shadow-2xl space-y-2.5">
          {/* Presets row */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            <Camera className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-1" />
            {CAMERA_PRESETS.map((preset) => {
              const active =
                navigationMode === 'orbit' &&
                !autoTourActive &&
                activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onSelectPreset(preset.id);
                    setMobileDrawerOpen(false);
                  }}
                  className={`px-2.5 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'bg-slate-900/90 border border-white/10 text-slate-200'
                  }`}
                >
                  {isRu ? preset.shortLabelRu : preset.shortLabelTj}
                </button>
              );
            })}
          </div>

          {/* Lighting quick presets */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {lightingPresets.map(({ id, labelRu, labelTj, icon: Icon }) => {
              const active = lightingMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectLighting(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-900/90 border border-white/10 text-slate-300'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{isRu ? labelRu : labelTj}</span>
                </button>
              );
            })}
          </div>

          {/* Time-of-day slider */}
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] text-slate-400 font-mono-tabular">
              06:00
            </span>
            <input
              type="range"
              min={6}
              max={24}
              step={0.1}
              value={timeOfDay}
              aria-label={
                isRu ? 'Время суток (06:00 – 24:00)' : 'Вақти рӯз (06:00 – 24:00)'
              }
              onChange={(e) => onChangeTimeOfDay(parseFloat(e.target.value))}
              className="flex-1 h-2 accent-amber-400 bg-slate-800 rounded-lg cursor-pointer"
            />
            <span className="px-2 py-0.5 rounded bg-slate-950 border border-white/15 text-[11px] font-semibold text-amber-300 font-mono-tabular">
              {formatTimeHours(timeOfDay)}
            </span>
          </div>

          {/* Mobile Schedule Mode Toggle (Авто / Перемена / Пара) */}
          <div className="flex items-center gap-1">
            {scheduleOptions.map((opt) => {
              const active = scheduleMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeScheduleMode(opt.id)}
                  className={`flex-1 py-1 rounded text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    active
                      ? opt.id === 'break'
                        ? 'bg-amber-500 text-slate-950'
                        : opt.id === 'class'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-sky-500 text-slate-950'
                      : 'bg-slate-900/90 border border-white/10 text-slate-300'
                  }`}
                >
                  {isRu ? opt.labelRu : opt.labelTj}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Compact Horizontal Scrollable Control Strip (< md) */}
      <div className="md:hidden pointer-events-auto w-full rounded-lg border border-white/15 bg-[rgba(15,23,42,0.95)] px-2 py-1.5 shadow-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => onChangeNavigationMode('orbit')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            navigationMode === 'orbit' && !autoTourActive
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900/90 border border-white/10 text-slate-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? 'Обзор' : 'Намоиш'}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeNavigationMode('walk')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            navigationMode === 'walk'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-900/90 border border-white/10 text-slate-200'
          }`}
        >
          <Footprints className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? 'Прогулка' : 'Сайругашт'}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeNavigationMode('drone')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            navigationMode === 'drone'
              ? 'bg-sky-400 text-slate-950'
              : 'bg-slate-900/90 border border-white/10 text-slate-200'
          }`}
        >
          <Navigation2 className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? 'Дрон' : 'Дрон'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleXrayMode}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            xrayMode
              ? 'bg-cyan-400 text-slate-950'
              : 'bg-slate-900/90 border border-cyan-400/35 text-cyan-200'
          }`}
        >
          <ScanLine className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? '3D-скан' : 'Скан'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAutoTour}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            autoTourActive
              ? 'bg-rose-500 text-white'
              : 'bg-sky-500/15 border border-sky-400/40 text-sky-200'
          }`}
        >
          {autoTourActive ? (
            <Square className="w-3 h-3 fill-current shrink-0" />
          ) : (
            <Play className="w-3 h-3 fill-current shrink-0" />
          )}
          <span>{autoTourActive ? (isRu ? 'Стоп' : 'Ист') : isRu ? 'Тур' : 'Тур'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleLayer('radar')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            layers.radar
              ? 'bg-slate-800 border border-amber-400/50 text-amber-200'
              : 'bg-slate-900/80 border border-white/10 text-slate-400'
          }`}
        >
          <Radar className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? 'Радар' : 'Радар'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleLayer('buildingLabels')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
            layers.buildingLabels
              ? 'bg-slate-800 border border-amber-400/50 text-amber-200'
              : 'bg-slate-900/80 border border-white/10 text-slate-400'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span>{isRu ? 'Метки' : 'Номҳо'}</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawerOpen((v) => !v)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
            mobileDrawerOpen
              ? 'bg-amber-500 border-amber-400 text-slate-950'
              : 'bg-slate-900 border-white/20 text-slate-100'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span>{formatTimeHours(timeOfDay)}</span>
        </button>
      </div>

      {/* Desktop Collapse / Expand Handle (md+) */}
      <button
        type="button"
        onClick={onToggleCollapse}
        title={isRu ? 'Скрыть/показать панель (H)' : 'Пинҳон/нишон додани панел (H)'}
        className="hidden md:inline-flex pointer-events-auto mb-1.5 items-center gap-1.5 px-3 py-1 rounded-md border border-white/15 bg-[rgba(15,23,42,0.92)] text-[11px] font-medium text-slate-200 hover:text-white hover:border-white/30 transition-colors shadow-lg whitespace-nowrap cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
            <span>{isRu ? 'Показать панель' : 'Нишон додани панел'}</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
            <span>{isRu ? 'Скрыть панель' : 'Пинҳон кардани панел'}</span>
          </>
        )}
      </button>

      {/* Desktop Main Unified Bottom Dock (md+) */}
      {!collapsed && (
        <div className="hidden md:flex pointer-events-auto w-full rounded-lg border border-white/15 bg-[rgba(15,23,42,0.95)] px-3 py-2 shadow-2xl flex-col gap-2">
          {/* Row 1: Camera Presets + Modes (Orbit / Walk / Drone / Tour) + X-Ray Scan + Layers */}
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
            {/* Camera Presets */}
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 mr-0.5 whitespace-nowrap">
                <Camera className="w-3.5 h-3.5" />
              </span>
              <div className="flex items-center gap-0.5 bg-slate-950/75 p-0.5 rounded-md border border-white/10">
                {CAMERA_PRESETS.map((preset) => {
                  const active =
                    navigationMode === 'orbit' &&
                    !autoTourActive &&
                    activePreset === preset.id;
                  const fullLabel = isRu ? preset.labelRu : preset.labelTj;
                  const shortLabel = isRu
                    ? preset.shortLabelRu
                    : preset.shortLabelTj;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      title={fullLabel}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-5 w-px bg-white/15" />

            {/* Navigation Mode: Orbit / Walk / FPV Drone + Auto-Tour */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 bg-slate-950/75 p-0.5 rounded-md border border-white/10">
                <button
                  type="button"
                  onClick={() => onChangeNavigationMode('orbit')}
                  title={isRu ? 'Режим орбиты (F)' : 'Ҳолати намоиш (F)'}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    navigationMode === 'orbit' && !autoTourActive
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Compass className="w-3 h-3 shrink-0" />
                  <span>{isRu ? 'Обзор' : 'Намоиш'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeNavigationMode('walk')}
                  title={
                    isRu
                      ? 'Режим прогулки от 1-го лица (F)'
                      : 'Сайругашт дар кампус (F)'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    navigationMode === 'walk'
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Footprints className="w-3 h-3 shrink-0" />
                  <span>{isRu ? 'Прогулка' : 'Сайругашт'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeNavigationMode('drone')}
                  title={
                    isRu
                      ? 'Режим полёта FPV-дрона (V)'
                      : 'Режими парвози дрон (V)'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    navigationMode === 'drone'
                      ? 'bg-sky-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Navigation2 className="w-3 h-3 shrink-0" />
                  <span>{isRu ? 'Дрон' : 'Дрон'}</span>
                </button>
              </div>

              {/* Cinematic Auto-Tour Toggle */}
              <button
                type="button"
                onClick={onToggleAutoTour}
                title={
                  isRu
                    ? 'Авто-экскурсия по кампусу'
                    : 'Экскурсияи худкор дар кампус'
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  autoTourActive
                    ? 'bg-rose-500 border-rose-400 text-white'
                    : 'bg-sky-500/15 border-sky-400/45 text-sky-200 hover:bg-sky-500/25'
                }`}
              >
                {autoTourActive ? (
                  <>
                    <Square className="w-3 h-3 fill-current shrink-0" />
                    <span>{isRu ? 'Стоп' : 'Ист'}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3 fill-current shrink-0" />
                    <span>{isRu ? 'Экскурсия' : 'Экскурсия'}</span>
                  </>
                )}
              </button>
            </div>

            <div className="h-5 w-px bg-white/15" />

            {/* Holographic X-Ray / Blueprint Scan + Layer Toggles */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleXrayMode}
                title={
                  isRu
                    ? 'Голографический 3D-скан / рентген этажей (X)'
                    : 'Сканкунии 3D-голографӣ / рентгени ошёнаҳо (X)'
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  xrayMode
                    ? 'bg-cyan-400 border-cyan-300 text-slate-950'
                    : 'bg-slate-900/90 border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/15'
                }`}
              >
                <ScanLine className="w-3.5 h-3.5 shrink-0" />
                <span>{isRu ? '3D-скан' : 'Скан 3D'}</span>
              </button>

              <span className="inline-flex items-center text-[11px] text-slate-400 mx-0.5">
                <Layers className="w-3.5 h-3.5" />
              </span>
              {(
                [
                  {
                    key: 'buildingLabels',
                    labelRu: 'Метки',
                    labelTj: 'Номҳо',
                    icon: Tag,
                  },
                  {
                    key: 'radar',
                    labelRu: 'Радар',
                    labelTj: 'Радар',
                    icon: Radar,
                  },
                ] as const
              ).map(({ key, labelRu, labelTj, icon: Icon }) => {
                const enabled = layers[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleLayer(key)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      enabled
                        ? 'bg-slate-800 border-amber-400/60 text-amber-200'
                        : 'bg-slate-950/50 border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{isRu ? labelRu : labelTj}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Lighting Quick Presets (Утро / День / Обед / Закат / Ночь) + Time-of-Day Slider (06:00–24:00) */}
          <div className="pt-1.5 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
            <div className="flex items-center gap-0.5 bg-slate-950/75 p-0.5 rounded-md border border-white/10">
              {lightingPresets.map(({ id, labelRu, labelTj, icon: Icon }) => {
                const active = lightingMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectLighting(id)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{isRu ? labelRu : labelTj}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 min-w-[230px] sm:min-w-[280px]">
              <span className="text-[10.5px] text-slate-400 font-mono-tabular whitespace-nowrap">
                06:00
              </span>
              <input
                type="range"
                min={6}
                max={24}
                step={0.1}
                value={timeOfDay}
                aria-label={isRu ? 'Время суток (06:00 – 24:00)' : 'Вақти рӯз (06:00 – 24:00)'}
                onChange={(e) => onChangeTimeOfDay(parseFloat(e.target.value))}
                className="flex-1 h-1.5 accent-amber-400 bg-slate-800 rounded-lg cursor-pointer"
              />
              <span className="text-[10.5px] text-slate-400 font-mono-tabular whitespace-nowrap">
                24:00
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-950 border border-white/15 text-[11px] font-semibold text-amber-300 font-mono-tabular whitespace-nowrap">
                {formatTimeHours(timeOfDay)}
              </span>
            </div>

            <div className="h-5 w-px bg-white/15" />

            <div className="flex items-center gap-0.5 bg-slate-950/75 p-0.5 rounded-md border border-white/10">
              {scheduleOptions.map((opt) => {
                const active = scheduleMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeScheduleMode(opt.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? opt.id === 'break'
                          ? 'bg-amber-500 text-slate-950'
                          : opt.id === 'class'
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {isRu ? opt.labelRu : opt.labelTj}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
