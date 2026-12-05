import React, { useMemo } from 'react';
import { CAMPUS_BUILDINGS } from '../data/campusData';
import type {
  AppLanguage,
  CampusRouteResult,
  CampusScheduleStatus,
  PlayerTelemetry,
  RouteLiveProgress,
} from '../types/campus';

interface LiveCampusRadarProps {
  lang: AppLanguage;
  telemetry: PlayerTelemetry;
  scheduleStatus: CampusScheduleStatus;
  activeRoute: CampusRouteResult | null;
  routeProgress: RouteLiveProgress | null;
  selectedBuildingId: string | null;
  onSelectBuilding: (id: string) => void;
}

interface RadarFootprint {
  id: string;
  code: string;
  x: number;
  z: number;
  w: number;
  d: number;
}

const RADAR_FOOTPRINTS: RadarFootprint[] = [
  { id: 'rectorate', code: 'B1', x: -86, z: 20, w: 38, d: 18 },
  { id: 'northeast_main_hall', code: 'К2', x: 40, z: -64, w: 49, d: 16 },
  { id: 'building_5_new', code: 'БИБ', x: 44, z: -12, w: 12, d: 28 },
  { id: 'east_rotunda_hall', code: 'ТП', x: 46, z: 19, w: 15, d: 15 },
  { id: 'south_stadium_pavilion', code: 'К5', x: 46, z: -94, w: 22, d: 13 },
  { id: 'sports_gym', code: 'СЗ', x: 19, z: -94, w: 22, d: 13 },
  { id: 'stadium', code: 'СТ', x: 2, z: -10, w: 34, d: 38 },
  { id: 'main_gate', code: 'Д1', x: -76, z: 98, w: 26, d: 6 },
];

export const LiveCampusRadar: React.FC<LiveCampusRadarProps> = ({
  lang,
  telemetry,
  scheduleStatus,
  activeRoute,
  routeProgress,
  selectedBuildingId,
  onSelectBuilding,
}) => {
  const isRu = lang === 'ru';

  // Clamp user marker inside campus radar bounds
  const userX = Math.max(-128, Math.min(128, telemetry.siteX));
  const userZ = Math.max(-114, Math.min(114, telemetry.siteZ));

  // Determine active navigation target (activeRoute destination > selectedBuilding)
  const targetMeta = useMemo(() => {
    const targetId = activeRoute?.toId ?? selectedBuildingId;
    if (!targetId) return null;
    const fp = RADAR_FOOTPRINTS.find((b) => b.id === targetId);
    const meta = CAMPUS_BUILDINGS.find((b) => b.id === targetId);
    if (!fp || !meta) return null;

    const dx = fp.x - userX;
    const dz = fp.z - userZ;
    const directMeters = Math.round(Math.hypot(dx, dz));
    const bearingRad = Math.atan2(dx, -dz);
    const bearingDeg = ((Math.round((bearingRad * 180) / Math.PI) % 360) + 360) % 360;

    return {
      id: targetId,
      code: meta.code,
      x: fp.x,
      z: fp.z,
      bearingDeg,
      distanceMeters:
        activeRoute && routeProgress
          ? routeProgress.remainingMeters
          : activeRoute
            ? activeRoute.distanceMeters
            : directMeters,
    };
  }, [activeRoute, routeProgress, selectedBuildingId, userX, userZ]);

  const occupancyLabel = scheduleStatus.isNight
    ? isRu
      ? 'Закрыто'
      : 'Баста'
    : scheduleStatus.isBreak
      ? isRu
        ? 'Перемена'
        : 'Танаффус'
      : scheduleStatus.isCampusOpen
        ? isRu
          ? 'Занятия'
          : 'Дарсҳо'
        : isRu
          ? 'Утро'
          : 'Субҳ';

  const occupancyColor = scheduleStatus.isNight
    ? '#94a3b8'
    : scheduleStatus.isBreak
      ? '#f59e0b'
      : scheduleStatus.isCampusOpen
        ? '#10b981'
        : '#38bdf8';

  return (
    <div
      aria-label={isRu ? 'Live-радар кампуса' : 'Радари зиндаи шаҳрак'}
      className="flex items-center gap-2.5 rounded-full border border-white/15 bg-[rgba(11,18,34,0.92)] p-1.5 pr-3.5 shadow-2xl"
    >
      {/* Circular Compact Campus Radar */}
      <div className="relative w-[84px] h-[84px] sm:w-[104px] sm:h-[104px] rounded-full overflow-hidden border border-sky-400/35 bg-[#07101f] shrink-0">
        <svg viewBox="-138 -122 276 248" className="w-full h-full block">
          <defs>
            <radialGradient id="compactRadarCone" cx="50%" cy="100%" r="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.03" />
            </radialGradient>
          </defs>

          {/* Subtle range rings */}
          <circle
            cx={0}
            cy={0}
            r={52}
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.2"
          />
          <circle
            cx={0}
            cy={0}
            r={102}
            fill="none"
            stroke="#1e293b"
            strokeWidth="1.2"
          />
          <line x1={-135} y1={0} x2={135} y2={0} stroke="#162238" strokeWidth="1" />
          <line x1={0} y1={-120} x2={0} y2={120} stroke="#162238" strokeWidth="1" />

          {/* Campus perimeter */}
          <rect
            x={-124}
            y={-106}
            width={248}
            height={210}
            rx={6}
            fill="#0b172c"
            fillOpacity={0.78}
            stroke="#334155"
            strokeWidth="1.6"
          />

          {/* Stadium oval */}
          <rect
            x={-17}
            y={-28}
            width={38}
            height={36}
            rx={14}
            fill="#0f382e"
            stroke="#22c55e"
            strokeWidth="1"
            opacity={0.72}
          />

          {/* Building footprints */}
          {RADAR_FOOTPRINTS.map((b) => {
            const isTarget = targetMeta?.id === b.id;
            return (
              <rect
                key={b.id}
                x={b.x - b.w * 0.5}
                y={b.z - b.d * 0.5}
                width={b.w}
                height={b.d}
                rx={2}
                fill={isTarget ? '#f59e0b' : '#24344e'}
                stroke={isTarget ? '#fef3c7' : '#475569'}
                strokeWidth={isTarget ? 2.2 : 1.1}
                onClick={() => onSelectBuilding(b.id)}
                className="cursor-pointer"
              />
            );
          })}

          {/* Active route polyline */}
          {activeRoute && activeRoute.pointsSite.length >= 2 && (
            <polyline
              points={activeRoute.pointsSite.map((p) => `${p[0]},${p[1]}`).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.2"
              strokeDasharray="6 3"
              strokeLinecap="round"
            />
          )}

          {/* Direct target bearing ray when navigating or inspecting */}
          {targetMeta && (
            <>
              <line
                x1={userX}
                y1={userZ}
                x2={targetMeta.x}
                y2={targetMeta.z}
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="4 4"
                opacity={0.8}
              />
              <circle
                cx={targetMeta.x}
                cy={targetMeta.z}
                r={7}
                fill="#f59e0b"
                stroke="#fffbeb"
                strokeWidth="2"
              />
            </>
          )}

          {/* Real-time User Position + Heading Cone */}
          <g transform={`translate(${userX}, ${userZ}) rotate(${telemetry.headingDeg})`}>
            <path
              d="M 0,0 L -22,-54 A 56,56 0 0,1 22,-54 Z"
              fill="url(#compactRadarCone)"
            />
            <circle
              cx={0}
              cy={0}
              r={7}
              fill="#38bdf8"
              stroke="#ffffff"
              strokeWidth="2.4"
            />
          </g>
        </svg>

        {/* North marker */}
        <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[8px] font-mono-tabular font-bold text-slate-400">
          N
        </span>
      </div>

      {/* Compact Live Telemetry & Target Bearing Summary */}
      <div className="min-w-0 flex flex-col gap-0.5 text-[11px] leading-tight max-w-[138px] sm:max-w-[162px]">
        <div className="flex items-center gap-1.5 font-mono-tabular">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
            style={{ backgroundColor: occupancyColor }}
          />
          <span className="font-semibold truncate" style={{ color: occupancyColor }}>
            {occupancyLabel}
          </span>
          <span aria-hidden="true" className="text-slate-500">
            ·
          </span>
          <span className="text-slate-300 shrink-0">{telemetry.headingDeg}°</span>
        </div>

        <div className="font-semibold text-white truncate">
          {isRu ? telemetry.zoneRu : telemetry.zoneTj}
        </div>

        {targetMeta ? (
          <div className="font-mono-tabular text-[10.5px] text-amber-300 truncate">
            {targetMeta.code} · {targetMeta.distanceMeters} м · {targetMeta.bearingDeg}°
          </div>
        ) : (
          <div className="font-mono-tabular text-[10px] text-slate-400 truncate">
            {scheduleStatus.formattedTime} · {Math.round(telemetry.altitudeM)} м
          </div>
        )}
      </div>
    </div>
  );
};
