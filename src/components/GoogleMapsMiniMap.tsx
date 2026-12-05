import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Maximize2,
  Minimize2,
  MapPin,
  Radar,
  Satellite,
  Sun,
  Moon,
} from 'lucide-react';
import {
  CAMPUS_BUILDINGS,
  CAMPUS_ORIGIN,
  localToLatLon,
  siteToWorld,
} from '../data/campusData';
import type {
  AppLanguage,
  CampusRouteResult,
  CampusScheduleStatus,
  PlayerTelemetry,
} from '../types/campus';

interface GoogleMapsMiniMapProps {
  lang: AppLanguage;
  centerCoords: { lat: number; lng: number };
  telemetry: PlayerTelemetry;
  scheduleStatus: CampusScheduleStatus;
  activeRoute: CampusRouteResult | null;
  selectedBuildingId: string | null;
  onSelectBuilding: (id: string) => void;
  onMapCoordinateClick: (coords: { lat: number; lng: number }) => void;
}

const CameraSyncHelper: React.FC<{
  centerCoords: { lat: number; lng: number };
}> = ({ centerCoords }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.panTo(centerCoords);
  }, [map, centerCoords.lat, centerCoords.lng]);

  return null;
};

interface RadarBuildingFootprint {
  id: string;
  code: string;
  x: number;
  z: number;
  w: number;
  d: number;
  academic?: boolean;
}

const RADAR_BUILDINGS: RadarBuildingFootprint[] = [
  { id: 'rectorate', code: 'B1', x: -86, z: 20, w: 38, d: 18, academic: true },
  { id: 'northeast_main_hall', code: 'К2', x: 40, z: -64, w: 49, d: 16, academic: true },
  { id: 'building_5_new', code: 'Б3', x: 44, z: -13.5, w: 12, d: 28, academic: true },
  { id: 'east_rotunda_hall', code: 'ТП', x: 46, z: 19, w: 15, d: 15, academic: true },
  { id: 'south_stadium_pavilion', code: 'К5', x: 46, z: -84, w: 22, d: 13, academic: true },
  { id: 'sports_gym', code: 'СЗ', x: 19, z: -84, w: 22, d: 13, academic: true },
  { id: 'stadium', code: 'СТ', x: 2, z: -10, w: 34, d: 38 },
  { id: 'main_gate', code: 'ГВ', x: -76, z: 98, w: 26, d: 6 },
];

export const GoogleMapsMiniMap: React.FC<GoogleMapsMiniMapProps> = ({
  lang,
  centerCoords,
  telemetry,
  scheduleStatus,
  activeRoute,
  selectedBuildingId,
  onSelectBuilding,
  onMapCoordinateClick,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [radarMode, setRadarMode] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [apiKey, setApiKey] = useState<string>(
    () => import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
  );
  const [keyChecked, setKeyChecked] = useState<boolean>(
    () => Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY)
  );
  const isRu = lang === 'ru';

  useEffect(() => {
    if (apiKey) return;
    let active = true;
    fetch('/api/maps-config')
      .then((res) => (res.ok ? res.json() : { apiKey: '' }))
      .then((data: { apiKey?: string }) => {
        if (!active) return;
        if (data.apiKey) setApiKey(data.apiKey);
        setKeyChecked(true);
      })
      .catch(() => {
        if (active) setKeyChecked(true);
      });
    return () => {
      active = false;
    };
  }, [apiKey]);

  const widthClass = expanded ? 'w-[346px]' : 'w-[264px]';
  const heightClass = expanded ? 'h-[246px]' : 'h-[176px]';

  // Clamp user marker inside Radar viewBox [-138..185, -108..140]
  const userX = Math.max(-132, Math.min(178, telemetry.siteX));
  const userZ = Math.max(-102, Math.min(134, telemetry.siteZ));

  // Sun azimuth indicator along radar edge (sweeps East -> South -> West from 06:00 to 19:00)
  const dayRatio = Math.max(0, Math.min(1, (scheduleStatus.timeHours - 6) / 13));
  const sunAzimuthLabel = scheduleStatus.isNight
    ? isRu
      ? 'Ночь'
      : 'Шаб'
    : `${Math.round(80 + dayRatio * 200)}°`;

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
          ? 'Идут занятия'
          : 'Дарсҳо мераванд'
        : isRu
          ? 'Утро'
          : 'Субҳ';

  const occupancyColor = scheduleStatus.isNight
    ? '#64748b'
    : scheduleStatus.isBreak
      ? '#f59e0b'
      : scheduleStatus.isCampusOpen
        ? '#10b981'
        : '#38bdf8';

  const handleRadarClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const sx = -138 + nx * 323;
    const sz = -108 + ny * 248;
    const [wx, wz] = siteToWorld(sx, sz);
    onMapCoordinateClick(localToLatLon(wx, wz));
  };

  return (
    <div
      className={`${widthClass} rounded-lg border border-white/15 bg-[rgba(11,18,34,0.94)] shadow-2xl overflow-hidden transition-[width] duration-200`}
    >
      {/* Header strip with Live Campus Radar Toggle */}
      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/10 text-[11px] text-slate-200 gap-1.5">
        <div className="flex items-center gap-1.5 font-medium min-w-0">
          {radarMode ? (
            <Radar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          ) : (
            <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          )}
          <span className="truncate">
            {radarMode
              ? isRu
                ? 'Live-радар кампуса'
                : 'Радари зиндаи шаҳрак'
              : isRu
                ? 'Карта Худжанда'
                : 'Харитаи Хуҷанд'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setRadarMode((v) => !v)}
            title={
              radarMode
                ? isRu
                  ? 'Переключить на спутник Google Maps'
                  : 'Гузаштан ба харитаи Google'
                : isRu
                  ? 'Переключить на Live Campus Radar'
                  : 'Гузаштан ба радари зинда'
            }
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-semibold transition-colors cursor-pointer ${
              radarMode
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                : 'bg-slate-800 border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            {radarMode ? (
              <>
                <Satellite className="w-3 h-3" />
                <span>Maps</span>
              </>
            ) : (
              <>
                <Radar className="w-3 h-3" />
                <span>Radar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={
              expanded
                ? isRu
                  ? 'Свернуть'
                  : 'Хурд кардан'
                : isRu
                  ? 'Развернуть'
                  : 'Калон кардан'
            }
            className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className={`${heightClass} w-full relative bg-[#07101f]`}>
        {radarMode ? (
          <div className="w-full h-full relative">
            <svg
              ref={svgRef}
              viewBox="-138 -108 323 248"
              onClick={handleRadarClick}
              className="w-full h-full cursor-crosshair block"
            >
              <defs>
                <radialGradient id="radarConeGrad" cx="50%" cy="100%" r="100%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
                </radialGradient>
              </defs>

              {/* Grid lines */}
              {[-100, -50, 0, 50, 100, 150].map((gx) => (
                <line
                  key={`gx-${gx}`}
                  x1={gx}
                  y1={-108}
                  x2={gx}
                  y2={140}
                  stroke="#1e293b"
                  strokeWidth="0.6"
                />
              ))}
              {[-75, -25, 25, 75, 125].map((gz) => (
                <line
                  key={`gz-${gz}`}
                  x1={-138}
                  y1={gz}
                  x2={185}
                  y2={gz}
                  stroke="#1e293b"
                  strokeWidth="0.6"
                />
              ))}

              {/* Campus Perimeter */}
              <polygon
                points="-132,104 128,104 128,-102 -132,-102"
                fill="#0b172c"
                stroke="#334155"
                strokeWidth="1.2"
              />

              {/* Tashkent Avenue + Roundabout */}
              <rect
                x={-138}
                y={109.5}
                width={323}
                height={16}
                fill="#111c30"
              />
              <circle
                cx={162}
                cy={117.5}
                r={19}
                fill="none"
                stroke="#334155"
                strokeWidth="4"
              />
              <circle cx={162} cy={117.5} r={5} fill="#eab308" opacity={0.8} />

              {/* Central Promenade & Fountain */}
              <rect x={4} y={24} width={14} height={80} fill="#172844" />
              <rect
                x={-110}
                y={40}
                width={34}
                height={8}
                rx={1.5}
                fill="#0284c7"
                opacity={0.75}
              />

              {/* Stadium oval */}
              <rect
                x={-18}
                y={-28}
                width={40}
                height={36}
                rx={14}
                fill="#0f382e"
                stroke="#22c55e"
                strokeWidth="0.8"
                opacity={0.7}
              />

              {/* Buildings with Live Occupancy Dots */}
              {RADAR_BUILDINGS.map((b) => {
                const isSelected = b.id === selectedBuildingId;
                return (
                  <g
                    key={b.id}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onSelectBuilding(b.id);
                    }}
                    className="cursor-pointer"
                  >
                    <rect
                      x={b.x - b.w * 0.5}
                      y={b.z - b.d * 0.5}
                      width={b.w}
                      height={b.d}
                      rx={1.5}
                      fill={isSelected ? '#d97706' : '#1e293b'}
                      stroke={isSelected ? '#fde68a' : '#475569'}
                      strokeWidth={isSelected ? 1.5 : 0.9}
                    />
                    <text
                      x={b.x}
                      y={b.z + 2.5}
                      textAnchor="middle"
                      fontSize="7"
                      fontWeight="700"
                      fill={isSelected ? '#0f172a' : '#cbd5e1'}
                    >
                      {b.code}
                    </text>
                    {b.academic && (
                      <circle
                        cx={b.x + b.w * 0.5 - 2.5}
                        cy={b.z - b.d * 0.5 + 2.5}
                        r={2.4}
                        fill={occupancyColor}
                      />
                    )}
                  </g>
                );
              })}

              {/* Active 3D Route Polyline on Radar */}
              {activeRoute && activeRoute.pointsSite.length >= 2 && (
                <>
                  <polyline
                    points={activeRoute.pointsSite
                      .map((p) => `${p[0]},${p[1]}`)
                      .join(' ')}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.4"
                    strokeDasharray="4 2.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={
                      activeRoute.pointsSite[
                        activeRoute.pointsSite.length - 1
                      ][0]
                    }
                    cy={
                      activeRoute.pointsSite[
                        activeRoute.pointsSite.length - 1
                      ][1]
                    }
                    r={4.2}
                    fill="#f59e0b"
                    stroke="#fef3c7"
                    strokeWidth="1.2"
                  />
                </>
              )}

              {/* Live User Position + Rotating Directional FOV Cone */}
              <g
                transform={`translate(${userX}, ${userZ}) rotate(${telemetry.headingDeg})`}
              >
                <path
                  d="M 0,0 L -15,-34 A 36,36 0 0,1 15,-34 Z"
                  fill="url(#radarConeGrad)"
                />
                <circle
                  cx={0}
                  cy={0}
                  r={4.4}
                  fill="#38bdf8"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                />
              </g>
            </svg>

            {/* Top-left live zone + occupancy overlay */}
            <div className="pointer-events-none absolute top-1.5 left-2 right-2 flex items-center justify-between gap-2 text-[10px]">
              <span className="px-1.5 py-0.5 rounded bg-slate-950/85 border border-white/10 text-slate-100 font-medium truncate">
                {isRu ? telemetry.zoneRu : telemetry.zoneTj}
              </span>
              <span
                className="px-1.5 py-0.5 rounded bg-slate-950/85 border border-white/10 font-mono-tabular whitespace-nowrap shrink-0 flex items-center gap-1"
                style={{ color: occupancyColor }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: occupancyColor }}
                />
                {occupancyLabel}
              </span>
            </div>
          </div>
        ) : apiKey ? (
          <APIProvider apiKey={apiKey} libraries={['marker']}>
            <GoogleMap
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              mapId="DEMO_MAP_ID"
              defaultCenter={CAMPUS_ORIGIN}
              defaultZoom={17}
              mapTypeId="satellite"
              disableDefaultUI={true}
              gestureHandling="greedy"
              onClick={(ev) => {
                if (ev.detail.latLng) {
                  onMapCoordinateClick({
                    lat: ev.detail.latLng.lat,
                    lng: ev.detail.latLng.lng,
                  });
                }
              }}
              style={{ width: '100%', height: '100%' }}
            >
              <CameraSyncHelper centerCoords={centerCoords} />
              {CAMPUS_BUILDINGS.map((b) => {
                const isSelected = b.id === selectedBuildingId;
                const titleText = isRu
                  ? `${b.nameRu} / ${b.nameTj}`
                  : `${b.nameTj} / ${b.nameRu}`;
                return (
                  <AdvancedMarker
                    key={b.id}
                    position={{ lat: b.lat, lng: b.lng }}
                    title={titleText}
                    onClick={() => onSelectBuilding(b.id)}
                  >
                    <Pin
                      background={isSelected ? '#f59e0b' : '#1e293b'}
                      borderColor={isSelected ? '#fef3c7' : '#e2e8f0'}
                      glyphColor={isSelected ? '#0f172a' : '#f8fafc'}
                      scale={isSelected ? 1.05 : 0.78}
                    >
                      <span className="text-[9px] font-bold">{b.code}</span>
                    </Pin>
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-xs text-slate-300">
            <span>
              {keyChecked
                ? isRu
                  ? 'Ключ Google Maps недоступен в окружении.'
                  : 'Калиди Google Maps дар муҳит мавҷуд нест.'
                : isRu
                  ? 'Подключение к Google Maps...'
                  : 'Пайвастшавӣ ба Google Maps...'}
            </span>
          </div>
        )}
      </div>

      {/* Footer telemetry strip */}
      <div className="px-2.5 py-1 bg-slate-950/90 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-mono-tabular gap-2">
        <span className="truncate">
          {radarMode
            ? `X:${Math.round(telemetry.siteX)} Z:${Math.round(telemetry.siteZ)} · ${telemetry.headingDeg}°`
            : `${centerCoords.lat.toFixed(5)}°, ${centerCoords.lng.toFixed(5)}°`}
        </span>
        <span className="inline-flex items-center gap-1 text-slate-300 shrink-0">
          {scheduleStatus.isNight ? (
            <Moon className="w-3 h-3 text-sky-400" />
          ) : (
            <Sun className="w-3 h-3 text-amber-400" />
          )}
          <span>
            {scheduleStatus.formattedTime} · {sunAzimuthLabel}
          </span>
        </span>
      </div>
    </div>
  );
};
