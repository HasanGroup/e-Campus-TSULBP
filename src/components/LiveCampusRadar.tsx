import React, { useMemo } from 'react';
import { CAMPUS_BUILDINGS } from '../data/campusData';
import { getRoomSmartStatus } from '../data/campusExecutiveData';
import { getBuildingFloorPlan } from '../data/campusFloorPlans';
import type {
  AppLanguage,
  CampusRouteResult,
  CampusScheduleMode,
  CampusScheduleStatus,
  FloorSelection,
  PlayerTelemetry,
  RouteLiveProgress,
} from '../types/campus';

interface LiveCampusRadarProps {
  lang: AppLanguage;
  telemetry: PlayerTelemetry;
  scheduleStatus: CampusScheduleStatus;
  scheduleMode?: CampusScheduleMode;
  monitoringMode?: boolean;
  onToggleMonitoringMode?: () => void;
  selectedFloor?: FloorSelection;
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
  { id: 'rectorate', code: 'R', x: -86, z: 20, w: 38, d: 18 },
  { id: 'northeast_main_hall', code: '2', x: 40, z: -64, w: 49, d: 16 },
  { id: 'building_5_new', code: 'L', x: 44, z: -12, w: 12, d: 28 },
  { id: 'east_rotunda_hall', code: 'T', x: 46, z: 19, w: 15, d: 15 },
  { id: 'south_stadium_pavilion', code: '5', x: 46, z: -94, w: 22, d: 13 },
  { id: 'sports_gym', code: 'G', x: 19, z: -94, w: 22, d: 13 },
  { id: 'stadium', code: 'S', x: 2, z: -10, w: 34, d: 38 },
  { id: 'main_gate', code: 'GATE', x: -76, z: 98, w: 26, d: 6 },
];

export const LiveCampusRadar: React.FC<LiveCampusRadarProps> = ({
  lang,
  telemetry,
  scheduleStatus,
  scheduleMode = 'auto',
  monitoringMode = false,
  onToggleMonitoringMode,
  selectedFloor = 'all',
  activeRoute,
  routeProgress,
  selectedBuildingId,
  onSelectBuilding,
}) => {
  const isRu = lang === 'ru';
  const isEn = lang === 'en';

  // Clamp user marker inside campus radar bounds
  const userX = Math.max(-128, Math.min(128, telemetry.siteX));
  const userZ = Math.max(-114, Math.min(114, telemetry.siteZ));

  // Auto Architectural Floor-Plan Mode when inside a building OR when Smart Campus Monitoring is active
  const floorPlan = useMemo(() => {
    const targetBId =
      telemetry.insideBuildingId ||
      (monitoringMode ? selectedBuildingId ?? 'rectorate' : null);
    if (!targetBId) return null;
    const flNum = telemetry.insideBuildingId
      ? telemetry.activeFloor ?? 1
      : typeof selectedFloor === 'number'
        ? selectedFloor
        : 2;
    return getBuildingFloorPlan(targetBId, flNum);
  }, [
    telemetry.insideBuildingId,
    telemetry.activeFloor,
    monitoringMode,
    selectedBuildingId,
    selectedFloor,
  ]);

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
      : isEn
        ? 'Closed'
        : 'Баста'
    : scheduleStatus.isBreak
      ? isRu
        ? 'Перемена'
        : isEn
          ? 'Break'
          : 'Танаффус'
      : scheduleStatus.isCampusOpen
        ? isRu
          ? 'Занятия'
          : isEn
            ? 'In Class'
            : 'Дарсҳо'
        : isRu
          ? 'Утро'
          : isEn
            ? 'Morning'
            : 'Субҳ';

  const occupancyColor = scheduleStatus.isNight
    ? '#94a3b8'
    : scheduleStatus.isBreak
      ? '#f59e0b'
      : scheduleStatus.isCampusOpen
        ? '#10b981'
        : '#38bdf8';

  const renderIndoorFloorPlanSvg = () => {
    if (!floorPlan) return null;
    const pad = 4;
    const span = Math.max(floorPlan.halfW, floorPlan.halfD) + pad;
    const relX = telemetry.siteX - floorPlan.originX;
    const relZ = telemetry.siteZ - floorPlan.originZ;
    const scale = span / 28;

    return (
      <svg viewBox={`${-span} ${-span} ${span * 2} ${span * 2}`} className="w-full h-full block">
        <defs>
          <radialGradient id="indoorRadarCone" cx="50%" cy="100%" r="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.06" />
          </radialGradient>
        </defs>

        {/* Building Floor Outline */}
        <rect
          x={-floorPlan.halfW}
          y={-floorPlan.halfD}
          width={floorPlan.halfW * 2}
          height={floorPlan.halfD * 2}
          rx={1}
          fill="#0c1a33"
          stroke="#64748b"
          strokeWidth={0.65 * scale}
        />

        {/* Corridor Strip */}
        {floorPlan.corridor && (
          <rect
            x={floorPlan.corridor.x - floorPlan.corridor.w * 0.5}
            y={floorPlan.corridor.z - floorPlan.corridor.d * 0.5}
            width={floorPlan.corridor.w}
            height={floorPlan.corridor.d}
            fill="#16294a"
          />
        )}

        {/* Rooms & Room Numbers (colored by Smart Campus Monitoring status when enabled) */}
        {floorPlan.rooms.map((rm, idx) => {
          let fill =
            rm.highlight === 'lab'
              ? '#0e3a5c'
              : rm.highlight === 'hall'
                ? '#3b2416'
                : rm.highlight === 'office'
                  ? '#1e2c44'
                  : '#1b283f';
          let stroke =
            rm.highlight === 'lab'
              ? '#38bdf8'
              : rm.highlight === 'hall'
                ? '#f59e0b'
                : '#475569';

          if (monitoringMode) {
            const st = getRoomSmartStatus(
              rm.label,
              rm.highlight,
              scheduleStatus.timeHours,
              scheduleMode
            );
            if (st === 'class') {
              fill = '#064e3b';
              stroke = '#10b981';
            } else if (st === 'free') {
              fill = '#451a03';
              stroke = '#f59e0b';
            } else {
              fill = '#0c4a6e';
              stroke = '#38bdf8';
            }
          }

          return (
            <g key={`${rm.label}_${idx}`}>
              <rect
                x={rm.x - rm.w * 0.5}
                y={rm.z - rm.d * 0.5}
                width={rm.w}
                height={rm.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={0.55 * scale}
              />
              <text
                x={rm.x}
                y={rm.z + 0.8 * scale}
                textAnchor="middle"
                fill="#e2e8f0"
                fontSize={Math.max(1.8, 2.1 * scale)}
                fontFamily="monospace"
                fontWeight="bold"
              >
                {rm.label.slice(0, 7)}
              </text>
            </g>
          );
        })}

        {/* Staircase Zone */}
        {floorPlan.stairs && (
          <rect
            x={floorPlan.stairs.x - floorPlan.stairs.w * 0.5}
            y={floorPlan.stairs.z - floorPlan.stairs.d * 0.5}
            width={floorPlan.stairs.w}
            height={floorPlan.stairs.d}
            fill="#064e3b"
            stroke="#10b981"
            strokeWidth={0.55 * scale}
          />
        )}

        {/* Elevator Zone */}
        {floorPlan.elevator && (
          <rect
            x={floorPlan.elevator.x - floorPlan.elevator.w * 0.5}
            y={floorPlan.elevator.z - floorPlan.elevator.d * 0.5}
            width={floorPlan.elevator.w}
            height={floorPlan.elevator.d}
            fill="#0c4a6e"
            stroke="#38bdf8"
            strokeWidth={0.55 * scale}
          />
        )}

        {/* Main Entrance Marker */}
        {floorPlan.doorX !== undefined && floorPlan.doorZ !== undefined && (
          <circle
            cx={floorPlan.doorX}
            cy={floorPlan.doorZ}
            r={1.1 * scale}
            fill="#f59e0b"
          />
        )}

        {/* Active Indoor Route Points */}
        {activeRoute?.indoorPointsSite && activeRoute.indoorPointsSite.length >= 2 && (
          <polyline
            points={activeRoute.indoorPointsSite
              .map((p) => `${p[0] - floorPlan.originX},${p[2] - floorPlan.originZ}`)
              .join(' ')}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={0.85 * scale}
            strokeDasharray={`${1.4 * scale} ${0.9 * scale}`}
            strokeLinecap="round"
          />
        )}

        {/* Player Position & Heading Cone inside Floor Plan */}
        <g transform={`translate(${relX}, ${relZ}) rotate(${telemetry.headingDeg})`}>
          <path
            d={`M 0,0 L ${-3.8 * scale},${-9.5 * scale} A ${10 * scale},${10 * scale} 0 0,1 ${3.8 * scale},${-9.5 * scale} Z`}
            fill="url(#indoorRadarCone)"
          />
          <circle
            cx={0}
            cy={0}
            r={1.35 * scale}
            fill="#38bdf8"
            stroke="#ffffff"
            strokeWidth={0.45 * scale}
          />
        </g>
      </svg>
    );
  };

  const displayedFloorNum = telemetry.insideBuildingId
    ? telemetry.activeFloor ?? 1
    : typeof selectedFloor === 'number'
      ? selectedFloor
      : 2;

  return (
    <div className="flex flex-col items-end gap-1.5">
      {monitoringMode && (
        <div className="rounded-lg border border-sky-400/35 bg-[rgba(11,18,34,0.94)] px-2.5 py-1.5 text-[10px] shadow-xl flex flex-wrap items-center gap-x-2.5 gap-y-1 max-w-[290px]">
          <span className="font-semibold text-sky-300 uppercase tracking-wide">
            {isRu ? 'Smart-мониторинг:' : isEn ? 'Smart Campus:' : 'Мониторинг:'}
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
            <span className="w-2 h-2 rounded-xs bg-[#10b981]" />
            {isRu ? 'Идёт пара' : isEn ? 'Class' : 'Дарс'}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300 font-medium">
            <span className="w-2 h-2 rounded-xs bg-[#f59e0b]" />
            {isRu ? 'Свободна' : isEn ? 'Free' : 'Озод'}
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300 font-medium">
            <span className="w-2 h-2 rounded-xs bg-[#38bdf8]" />
            {isRu ? 'Конф./Лаб.' : isEn ? 'Lab/Conf' : 'Озм./Тол.'}
          </span>
        </div>
      )}

      <div
        aria-label={isRu ? 'Live-радар кампуса' : isEn ? 'Live campus radar' : 'Радари зиндаи шаҳрак'}
        className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[rgba(11,18,34,0.92)] p-1.5 pr-3 shadow-2xl"
      >
        {/* GTA-Style Corner Square Minimap / Auto Floor-Plan Mode */}
        <div className="relative w-[86px] h-[86px] sm:w-[108px] sm:h-[108px] rounded-xl overflow-hidden border-2 border-amber-400/35 bg-[#07101f] shrink-0">
          {floorPlan ? (
            renderIndoorFloorPlanSvg()
          ) : (
            <svg viewBox="-138 -122 276 248" className="w-full h-full block">
              <defs>
                <radialGradient id="compactRadarCone" cx="50%" cy="100%" r="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.03" />
                </radialGradient>
              </defs>

              <circle cx={0} cy={0} r={52} fill="none" stroke="#1e293b" strokeWidth="1.2" />
              <circle cx={0} cy={0} r={102} fill="none" stroke="#1e293b" strokeWidth="1.2" />
              <line x1={-135} y1={0} x2={135} y2={0} stroke="#162238" strokeWidth="1" />
              <line x1={0} y1={-120} x2={0} y2={120} stroke="#162238" strokeWidth="1" />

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

              {RADAR_FOOTPRINTS.map((b) => {
                const isTarget = targetMeta?.id === b.id;
                return (
                  <g
                    key={b.id}
                    onClick={() => onSelectBuilding(b.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={b.x - b.w * 0.5}
                      y={b.z - b.d * 0.5}
                      width={b.w}
                      height={b.d}
                      rx={2}
                      fill={isTarget ? '#f59e0b' : '#24344e'}
                      stroke={isTarget ? '#fef3c7' : '#475569'}
                      strokeWidth={isTarget ? 2.2 : 1.1}
                    />
                    {b.code.length <= 2 && (
                      <text
                        x={b.x}
                        y={b.z + 4}
                        textAnchor="middle"
                        fill={isTarget ? '#020617' : '#fde68a'}
                        fontSize="12"
                        fontWeight="bold"
                        fontFamily="sans-serif"
                      >
                        {b.code}
                      </text>
                    )}
                  </g>
                );
              })}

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

              <g transform={`translate(${userX}, ${userZ}) rotate(${telemetry.headingDeg})`}>
                <path
                  d="M 0,0 L -22,-54 A 56,56 0 0,1 22,-54 Z"
                  fill="url(#compactRadarCone)"
                />
                <circle cx={0} cy={0} r={7} fill="#38bdf8" stroke="#ffffff" strokeWidth="2.4" />
              </g>
            </svg>
          )}

          <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[8px] font-mono-tabular font-bold text-slate-300 bg-[#07101f]/75 px-1 rounded">
            {floorPlan ? `${displayedFloorNum} ЭТ` : 'N'}
          </span>
        </div>

        {/* Compact Live Telemetry & Floor/Target Summary */}
        <div className="min-w-0 flex flex-col gap-0.5 text-[11px] leading-tight max-w-[148px] sm:max-w-[172px]">
          <div className="flex items-center gap-1.5 font-mono-tabular">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: floorPlan ? '#38bdf8' : occupancyColor }}
            />
            <span
              className="font-semibold truncate"
              style={{ color: floorPlan ? '#38bdf8' : occupancyColor }}
            >
              {floorPlan
                ? isRu
                  ? `План · ${displayedFloorNum} эт.`
                  : isEn
                    ? `Floor ${displayedFloorNum}`
                    : `Нақша · Ош. ${displayedFloorNum}`
                : occupancyLabel}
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

          {onToggleMonitoringMode && (
            <button
              type="button"
              onClick={onToggleMonitoringMode}
              className={`mt-0.5 self-start px-2 py-0.5 rounded text-[9.5px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                monitoringMode
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : 'bg-slate-900/90 border-white/15 text-sky-300 hover:bg-slate-800'
              }`}
            >
              {monitoringMode
                ? isRu
                  ? 'Мониторинг: ВКЛ'
                  : isEn
                    ? 'Smart Grid: ON'
                    : 'Мониторинг: ФАЪОЛ'
                : isRu
                  ? 'Аудитории Smart'
                  : isEn
                    ? 'Room Status'
                    : 'Мониторинг'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

