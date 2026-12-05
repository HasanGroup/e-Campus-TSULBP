/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Footprints,
  Info,
  Navigation,
  Square,
  X,
} from 'lucide-react';
import { BuildingInspector } from './components/BuildingInspector';
import { CampusViewport } from './components/CampusViewport';
import { ControlDock } from './components/ControlDock';
import { GoogleMapsMiniMap } from './components/GoogleMapsMiniMap';
import { QuickBuildingSearch } from './components/QuickBuildingSearch';
import { SmartNavigatorPanel } from './components/SmartNavigatorPanel';
import { WelcomeModal } from './components/WelcomeModal';
import {
  AUTO_TOUR_STOPS,
  CAMERA_PRESETS,
  CAMPUS_BUILDINGS,
  CAMPUS_ORIGIN,
  latLonToLocal,
} from './data/campusData';
import { findCampusRoute } from './data/campusNavigation';
import type {
  AppLanguage,
  CameraPresetId,
  CampusBuildingMeta,
  CampusLocatorItem,
  LayerVisibility,
  LightingMode,
  NavigationMode,
} from './types/campus';

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [lang, setLang] = useState<AppLanguage>('ru');
  const [showWelcome, setShowWelcome] = useState(true);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [navigationMode, setNavigationMode] = useState<NavigationMode>('orbit');
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [tourStopIndex, setTourStopIndex] = useState(0);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(
    null
  );

  // Smart Campus Navigator & 3D Route State
  const [navPanelOpen, setNavPanelOpen] = useState(false);
  const [navPanelTab, setNavPanelTab] = useState<'locator' | 'route'>('locator');
  const [selectedLocatorId, setSelectedLocatorId] = useState<string | null>(
    null
  );
  const [routeFromId, setRouteFromId] = useState<string>('main_gate');
  const [routeToId, setRouteToId] = useState<string | null>(null);

  // Photo / PNG Snapshot Mode
  const [photoMode, setPhotoMode] = useState(false);
  const [photoToast, setPhotoToast] = useState(false);
  const captureFnRef = useRef<(() => string | null) | null>(null);

  const [layers, setLayers] = useState<LayerVisibility>({
    buildingLabels: true,
    miniMap: true,
  });
  const [mapCenterCoords, setMapCenterCoords] = useState<{
    lat: number;
    lng: number;
  }>({
    lat: CAMPUS_ORIGIN.lat,
    lng: CAMPUS_ORIGIN.lng,
  });

  const [cameraCommand, setCameraCommand] = useState<{
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null>(null);

  const isRu = lang === 'ru';

  const activeRoute = useMemo(() => {
    if (!routeToId) return null;
    return findCampusRoute(routeFromId, routeToId);
  }, [routeFromId, routeToId]);

  // Listen for Google Maps quota exceeded event
  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Keyboard shortcuts: 'H' toggles HUD dock, 'F' toggles Walk/Orbit mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (key === 'f') {
        setAutoTourActive(false);
        setNavigationMode((prev) => (prev === 'orbit' ? 'walk' : 'orbit'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedBuilding = useMemo(
    () => CAMPUS_BUILDINGS.find((b) => b.id === selectedBuildingId) ?? null,
    [selectedBuildingId]
  );

  const routeFromBuilding = useMemo(
    () => CAMPUS_BUILDINGS.find((b) => b.id === routeFromId) ?? null,
    [routeFromId]
  );

  const routeToBuilding = useMemo(
    () =>
      routeToId
        ? CAMPUS_BUILDINGS.find((b) => b.id === routeToId) ?? null
        : null,
    [routeToId]
  );

  const currentTourStop = AUTO_TOUR_STOPS[tourStopIndex] ?? AUTO_TOUR_STOPS[0];

  const handleSelectPreset = useCallback((presetId: CameraPresetId) => {
    setAutoTourActive(false);
    setNavigationMode('orbit');
    setActivePreset(presetId);
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCameraCommand({
      position: preset.position,
      target: preset.target,
      nonce: Date.now(),
    });
  }, []);

  const handleChangeNavigationMode = useCallback((mode: NavigationMode) => {
    setAutoTourActive(false);
    setNavigationMode(mode);
  }, []);

  const handleToggleAutoTour = useCallback(() => {
    setAutoTourActive((prev) => {
      const next = !prev;
      if (next) {
        setNavigationMode('orbit');
        setSelectedBuildingId(null);
        setTourStopIndex(0);
      }
      return next;
    });
  }, []);

  const handleStopAutoTour = useCallback(() => {
    setAutoTourActive(false);
  }, []);

  const handleFlyToBuilding = useCallback((building: CampusBuildingMeta) => {
    setAutoTourActive(false);
    setNavigationMode('orbit');
    setCameraCommand({
      position: building.cameraView.position,
      target: building.cameraView.target,
      nonce: Date.now(),
    });
  }, []);

  const handleSelectBuildingFromSearch = useCallback(
    (building: CampusBuildingMeta) => {
      setAutoTourActive(false);
      setNavigationMode('orbit');
      setSelectedBuildingId(building.id);
      setCameraCommand({
        position: building.cameraView.position,
        target: building.cameraView.target,
        nonce: Date.now(),
      });
    },
    []
  );

  const handleSelectBuildingFromViewport = useCallback((id: string | null) => {
    if (id) {
      setAutoTourActive(false);
    }
    setSelectedBuildingId(id);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayers((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const handleMiniMapCoordClick = useCallback(
    (coords: { lat: number; lng: number }) => {
      const [lx, lz] = latLonToLocal(coords.lat, coords.lng);
      setAutoTourActive(false);
      setNavigationMode('orbit');
      setCameraCommand({
        position: [lx - 20, 75, lz + 85],
        target: [lx, 4, lz],
        nonce: Date.now(),
      });
    },
    []
  );

  const handleSelectBuildingFromMiniMap = useCallback((id: string) => {
    setAutoTourActive(false);
    setSelectedBuildingId(id);
    const b = CAMPUS_BUILDINGS.find((item) => item.id === id);
    if (b) {
      setNavigationMode('orbit');
      setCameraCommand({
        position: b.cameraView.position,
        target: b.cameraView.target,
        nonce: Date.now(),
      });
    }
  }, []);

  const handleSelectLocator = useCallback((item: CampusLocatorItem) => {
    setAutoTourActive(false);
    setNavigationMode('orbit');
    setSelectedLocatorId(item.id);
    setRouteFromId('main_gate');
    setRouteToId(item.buildingId);
    setSelectedBuildingId(item.buildingId);
    const b = CAMPUS_BUILDINGS.find((building) => building.id === item.buildingId);
    if (b) {
      setCameraCommand({
        position: b.cameraView.position,
        target: b.cameraView.target,
        nonce: Date.now(),
      });
    }
  }, []);

  const handleChangeRouteEndpoints = useCallback(
    (fromId: string, toId: string) => {
      setAutoTourActive(false);
      setSelectedLocatorId(null);
      setRouteFromId(fromId);
      setRouteToId(toId);
      const dest = CAMPUS_BUILDINGS.find((b) => b.id === toId);
      if (dest) {
        setSelectedBuildingId(dest.id);
      }
    },
    []
  );

  const handleRouteToBuilding = useCallback((building: CampusBuildingMeta) => {
    setAutoTourActive(false);
    setSelectedLocatorId(null);
    setRouteFromId('main_gate');
    setRouteToId(building.id);
    setNavPanelTab('route');
    setNavPanelOpen(true);
  }, []);

  const handleClearRoute = useCallback(() => {
    setSelectedLocatorId(null);
    setRouteToId(null);
  }, []);

  const handleRegisterCapture = useCallback(
    (captureFn: (() => string | null) | null) => {
      captureFnRef.current = captureFn;
    },
    []
  );

  const handleTakeScreenshot = useCallback(() => {
    if (photoMode) return;
    setPhotoMode(true);
    window.setTimeout(() => {
      try {
        const dataUrl = captureFnRef.current?.();
        if (dataUrl) {
          const link = document.createElement('a');
          link.href = dataUrl;
          link.download = `tsulbp-campus-${lightingMode}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setPhotoToast(true);
          window.setTimeout(() => setPhotoToast(false), 2200);
        }
      } finally {
        setPhotoMode(false);
      }
    }, 90);
  }, [lightingMode, photoMode]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b1322] select-none">
      {/* Demo Key Quota Banner (triggered only on gmp-quota-exceeded) */}
      {gmpQuotaExceeded && !photoMode && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Full-Bleed 3D Digital Twin Viewport */}
      <CampusViewport
        lang={lang}
        lightingMode={lightingMode}
        navigationMode={navigationMode}
        autoTourActive={autoTourActive}
        photoMode={photoMode}
        layers={layers}
        selectedBuildingId={selectedBuildingId}
        activeRoute={activeRoute}
        cameraCommand={cameraCommand}
        onSelectBuilding={handleSelectBuildingFromViewport}
        onCameraTargetChange={setMapCenterCoords}
        onExitWalkMode={() => setNavigationMode('orbit')}
        onStopAutoTour={handleStopAutoTour}
        onTourStopChange={setTourStopIndex}
        onRegisterCapture={handleRegisterCapture}
      />

      {/* Compact Top Bar: Brand Identity + Quick Search + Smart Navigator + Photo + RU/TJ + Info */}
      {!photoMode && (
        <header className="pointer-events-none fixed top-3 left-3 z-30 max-w-[calc(100vw-1.5rem)]">
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 rounded-lg border border-white/15 bg-[rgba(11,18,34,0.92)] px-3 py-1.5 shadow-xl">
            {/* University Title */}
            <div className="pr-1">
              <h1 className="text-xs md:text-[13px] font-semibold text-white tracking-tight leading-tight whitespace-nowrap">
                {isRu ? 'ТГУПБП · ДДҲБСТ' : 'ДДҲБСТ · ТГУПБП'}
              </h1>
              <div className="text-[10px] text-slate-400 font-mono-tabular whitespace-nowrap">
                {isRu ? 'Худжанд · 17-й мкр.' : 'Хуҷанд · маҳ. 17'}
              </div>
            </div>

            <div className="hidden sm:block h-5 w-px bg-white/15" />

            {/* Quick Building & Department Search */}
            <QuickBuildingSearch
              lang={lang}
              buildings={CAMPUS_BUILDINGS}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={handleSelectBuildingFromSearch}
            />

            {/* Smart Campus Navigator Button */}
            <button
              type="button"
              onClick={() => setNavPanelOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                navPanelOpen || activeRoute
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : 'bg-slate-900/90 border-white/15 text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isRu ? 'Навигатор и кафедры' : 'Навигатор ва кафедраҳо'}
              </span>
            </button>

            {/* Screenshot / Photo Capture Button */}
            <button
              type="button"
              onClick={handleTakeScreenshot}
              title={
                isRu
                  ? 'Сделать чистый снимок 3D (PNG)'
                  : 'Аксгирии тозаи 3D (PNG)'
              }
              aria-label={
                isRu
                  ? 'Сделать чистый снимок 3D (PNG)'
                  : 'Аксгирии тозаи 3D (PNG)'
              }
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
            </button>

            {/* Language Switcher (RU / TJ) */}
            <div
              role="group"
              aria-label={isRu ? 'Язык интерфейса' : 'Забони интерфейс'}
              className="flex items-center bg-slate-950/80 p-0.5 rounded-md border border-white/15 shrink-0"
            >
              {(['ru', 'tj'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            {/* Open Welcome / About Modal */}
            <button
              type="button"
              onClick={() => setShowWelcome(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-medium text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{isRu ? 'О проекте' : 'Дар бораи лоиҳа'}</span>
            </button>
          </div>
        </header>
      )}

      {/* Left-Side Smart Campus Navigator Panel */}
      {!photoMode && (
        <SmartNavigatorPanel
          isOpen={navPanelOpen}
          lang={lang}
          activeTab={navPanelTab}
          onChangeTab={setNavPanelTab}
          selectedLocatorId={selectedLocatorId}
          onSelectLocator={handleSelectLocator}
          fromId={routeFromId}
          toId={routeToId ?? 'building_5_new'}
          onChangeRouteEndpoints={handleChangeRouteEndpoints}
          activeRoute={activeRoute}
          onClearRoute={handleClearRoute}
          onClose={() => setNavPanelOpen(false)}
        />
      )}

      {/* Compact Active Route Summary Badge when panel is closed */}
      {!photoMode && activeRoute && !navPanelOpen && (
        <div
          className={`fixed ${
            dockCollapsed ? 'bottom-16' : 'bottom-20'
          } left-3 z-20 max-w-[calc(100vw-1.5rem)] rounded-lg border border-sky-400/40 bg-[rgba(11,18,34,0.94)] px-3 py-2 shadow-xl flex items-center gap-3 text-xs text-slate-100`}
        >
          <Footprints className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-semibold text-white truncate">
              {routeFromBuilding?.code} → {routeToBuilding?.code} ·{' '}
              <span className="text-sky-300 font-mono-tabular">
                {activeRoute.distanceMeters} м (~{activeRoute.walkMinutes}{' '}
                {isRu ? 'мин' : 'дақ'})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNavPanelOpen(true)}
            className="text-[11px] text-amber-300 hover:text-amber-200 underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isRu ? 'Детали' : 'Тафсилот'}
          </button>
          <button
            type="button"
            onClick={handleClearRoute}
            aria-label={isRu ? 'Очистить маршрут' : 'Тоза кардани масир'}
            className="p-0.5 text-slate-400 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top-Right Selected Building Inspector */}
      {!photoMode && selectedBuilding && (
        <div className="fixed top-16 right-4 z-20">
          <BuildingInspector
            lang={lang}
            building={selectedBuilding}
            onClose={() => setSelectedBuildingId(null)}
            onFlyTo={handleFlyToBuilding}
            onRouteToBuilding={handleRouteToBuilding}
          />
        </div>
      )}

      {/* Auto-Tour Subtitle Banner */}
      {!photoMode && autoTourActive && currentTourStop && (
        <div
          className={`pointer-events-none fixed ${
            dockCollapsed ? 'bottom-16' : 'bottom-28'
          } left-1/2 -translate-x-1/2 z-20 w-[min(620px,calc(100vw-2rem))]`}
        >
          <div className="pointer-events-auto rounded-lg border border-sky-400/35 bg-[rgba(11,18,34,0.94)] px-4 py-2.5 shadow-2xl flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10.5px] font-mono-tabular text-sky-300">
                <span>
                  {isRu ? 'Авто-экскурсия' : 'Экскурсияи худкор'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {tourStopIndex + 1}/{AUTO_TOUR_STOPS.length}
                </span>
              </div>
              <div className="mt-0.5 text-xs md:text-[13px] font-semibold text-white truncate">
                {isRu ? currentTourStop.titleRu : currentTourStop.titleTj}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {isRu
                  ? currentTourStop.subtitleRu
                  : currentTourStop.subtitleTj}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStopAutoTour}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{isRu ? 'Стоп' : 'Ист'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Right Synced Google Maps Satellite Mini-Map */}
      {!photoMode && layers.miniMap && !dockCollapsed && (
        <div className="hidden sm:block fixed bottom-20 right-4 z-20">
          <GoogleMapsMiniMap
            lang={lang}
            centerCoords={mapCenterCoords}
            selectedBuildingId={selectedBuildingId}
            onSelectBuilding={handleSelectBuildingFromMiniMap}
            onMapCoordinateClick={handleMiniMapCoordClick}
          />
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      {!photoMode && (
        <ControlDock
          lang={lang}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
          activePreset={activePreset}
          onSelectPreset={handleSelectPreset}
          navigationMode={navigationMode}
          onChangeNavigationMode={handleChangeNavigationMode}
          autoTourActive={autoTourActive}
          onToggleAutoTour={handleToggleAutoTour}
          lightingMode={lightingMode}
          onSelectLighting={setLightingMode}
          layers={layers}
          onToggleLayer={handleToggleLayer}
        />
      )}

      {/* Screenshot Saved Toast */}
      {photoToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-md border border-emerald-400/40 bg-[rgba(11,18,34,0.95)] px-3.5 py-2 shadow-xl flex items-center gap-2 text-xs font-medium text-emerald-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isRu ? 'Снимок кампуса сохранён (PNG)' : 'Акси шаҳрак захира шуд (PNG)'}
          </span>
        </div>
      )}

      {/* Welcome & Project Credits Overlay Modal */}
      {!photoMode && (
        <WelcomeModal
          isOpen={showWelcome}
          lang={lang}
          onChangeLang={setLang}
          onClose={() => setShowWelcome(false)}
        />
      )}
    </div>
  );
}
