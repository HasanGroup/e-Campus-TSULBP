/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  Camera,
  Check,
  CheckCircle2,
  Footprints,
  Info,
  Navigation,
  Radio,
  ScanLine,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BuildingInspector } from './components/BuildingInspector';
import { CampusViewport } from './components/CampusViewport';
import { ControlDock } from './components/ControlDock';
import { ControlsHelpPopover } from './components/ControlsHelpPopover';
import { DoorPlaqueOverlay } from './components/DoorPlaqueOverlay';
import { FloorSelectorPanel } from './components/FloorSelectorPanel';
import {
  LegalFeedbackModal,
  type LegalModalTab,
} from './components/LegalFeedbackModal';
import { LiveCampusRadar } from './components/LiveCampusRadar';
import { LiveScheduleBadge } from './components/LiveScheduleBadge';
import { QuickBuildingSearch } from './components/QuickBuildingSearch';
import { QuickTeleportMenu } from './components/QuickTeleportMenu';
import { SmartNavigatorPanel } from './components/SmartNavigatorPanel';
import { InteractHudOverlay } from './components/InteractHudOverlay';
import { VirtualTouchControls } from './components/VirtualTouchControls';
import { WelcomeModal } from './components/WelcomeModal';
import {
  AUTO_TOUR_STOPS,
  CAMERA_PRESETS,
  CAMPUS_BUILDINGS,
  CAMPUS_ORIGIN,
  resolveBuildingIdFromSlug,
} from './data/campusData';
import {
  buildIndoorWayfindingRoute,
  CAMPUS_LOCATOR_ITEMS,
  findCampusRoute,
} from './data/campusNavigation';
import {
  getCampusScheduleStatus,
  inferLightingModeFromHour,
  LIGHTING_MODE_HOURS,
} from './data/campusSchedule';
import { campusAudio } from './services/campusAudio';
import type {
  ActiveInteractPrompt,
  AppLanguage,
  CameraPresetId,
  CampusBuildingMeta,
  CampusLocatorItem,
  CampusScheduleMode,
  DoorPlaqueInfo,
  ElevatorHudState,
  FloorSelection,
  LayerVisibility,
  LightingMode,
  NavigationMode,
  PlayerTelemetry,
  RouteLiveProgress,
  TeleportLocation,
  TerminalInfoModalData,
  VirtualInputState,
} from './types/campus';

const LANG_STORAGE_KEY = 'tsulbp_lang_v1';

function readInitialLang(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'tj' ? 'tj' : 'ru';
  } catch {
    return 'ru';
  }
}

function playUniversityBellChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [587.33, 739.99, 880.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + idx * 0.16 + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.9);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio context restrictions
  }
}

export default function App() {
  const [lang, setLangState] = useState<AppLanguage>(() => readInitialLang());
  const [showWelcome, setShowWelcome] = useState(() => !window.location.hash.includes('building='));
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] =
    useState<LegalModalTab>('copyright');
  const [helpOpen, setHelpOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [scheduleMode, setScheduleMode] = useState<CampusScheduleMode>('auto');
  const [navigationMode, setNavigationMode] = useState<NavigationMode>('orbit');
  const [autoTourActive, setAutoTourActive] = useState(false);
  const [tourStopIndex, setTourStopIndex] = useState(0);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [xrayMode, setXrayMode] = useState(false);
  const [selectedFloor, setSelectedFloor] = useState<FloorSelection>('all');
  const [cutawayEnabled, setCutawayEnabled] = useState(false);
  const [hoveredDoor, setHoveredDoor] = useState<DoorPlaqueInfo | null>(null);
  const [walkTeleportTarget, setWalkTeleportTarget] = useState<{
    siteX: number;
    siteY: number;
    siteZ: number;
    yawRad?: number;
    nonce: number;
  } | null>(null);
  const [interactPrompt, setInteractPrompt] =
    useState<ActiveInteractPrompt | null>(null);
  const [interactPulse, setInteractPulse] = useState(0);
  const [liveElevatorState, setLiveElevatorState] =
    useState<ElevatorHudState | null>(null);
  const [elevatorModal, setElevatorModal] = useState<ElevatorHudState | null>(
    null
  );
  const [terminalModal, setTerminalModal] =
    useState<TerminalInfoModalData | null>(null);
  const [elevatorCommand, setElevatorCommand] = useState<{
    buildingId: string;
    targetFloor: number;
    nonce: number;
  } | null>(null);
  const [bellRushActive, setBellRushActive] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(
    null
  );

  // Smart Campus Navigator & Live Turn-by-Turn Route State
  const [navPanelOpen, setNavPanelOpen] = useState(false);
  const [navPanelTab, setNavPanelTab] = useState<'locator' | 'route'>('locator');
  const [selectedLocatorItem, setSelectedLocatorItem] =
    useState<CampusLocatorItem | null>(null);
  const [routeFromId, setRouteFromId] = useState<string>('main_gate');
  const [routeToId, setRouteToId] = useState<string | null>(null);
  const [routeProgress, setRouteProgress] =
    useState<RouteLiveProgress | null>(null);

  // Virtual touch joystick & camera-look shared mutable buffer
  const virtualInputRef = useRef<VirtualInputState>({
    moveX: 0,
    moveY: 0,
    vertical: 0,
    sprint: false,
    lookDx: 0,
    lookDy: 0,
    jumpQueue: 0,
  });

  // Real-time GPS & Drone Telemetry
  const [telemetry, setTelemetry] = useState<PlayerTelemetry>({
    siteX: 2,
    siteZ: -8,
    altitudeM: 138,
    headingDeg: 0,
    speedKmh: 0,
    zoneRu: 'Территория кампуса',
    zoneTj: 'Ҳудуди шаҳрак',
    lat: CAMPUS_ORIGIN.lat,
    lng: CAMPUS_ORIGIN.lng,
  });

  // Photo / PNG Snapshot Mode
  const [photoMode, setPhotoMode] = useState(false);
  const [photoToast, setPhotoToast] = useState(false);
  const captureFnRef = useRef<(() => string | null) | null>(null);
  const lastPhaseRef = useRef<string>('pair_2');

  const [layers, setLayers] = useState<LayerVisibility>({
    buildingLabels: true,
    radar: true,
  });

  const [cameraCommand, setCameraCommand] = useState<{
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null>(null);

  const setLang = useCallback((nextLang: AppLanguage) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const isRu = lang === 'ru';
  const lightingMode = useMemo(
    () => inferLightingModeFromHour(timeOfDay),
    [timeOfDay]
  );
  const scheduleStatus = useMemo(
    () => getCampusScheduleStatus(timeOfDay, scheduleMode),
    [timeOfDay, scheduleMode]
  );

  // Detect touch / mobile capability for virtual dual-thumb joysticks
  useEffect(() => {
    const checkTouch = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const touchPoints =
        'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse || (touchPoints && window.innerWidth <= 1024));
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      campusAudio.setEnabled(false);
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      campusAudio.setEnabled(next);
      return next;
    });
  }, []);

  // Deep-linking via URL hash: e.g. #building=technopark or #building=main&locator=...
  const applyHashLocation = useCallback(() => {
    const rawHash = window.location.hash.replace(/^#/, '');
    if (!rawHash) return;
    const params = new URLSearchParams(rawHash);
    const bParam = params.get('building');
    const resolvedId = resolveBuildingIdFromSlug(bParam);
    if (!resolvedId) return;

    const building = CAMPUS_BUILDINGS.find((b) => b.id === resolvedId);
    if (!building) return;

    setShowWelcome(false);
    setAutoTourActive(false);
    setNavigationMode('orbit');
    setSelectedBuildingId(building.id);
    setCameraCommand({
      position: building.cameraView.position,
      target: building.cameraView.target,
      nonce: Date.now(),
    });

    const locParam = params.get('locator');
    if (locParam) {
      const loc = CAMPUS_LOCATOR_ITEMS.find((i) => i.id === locParam);
      if (loc) {
        setSelectedLocatorItem(loc);
        setRouteFromId('main_gate');
        setRouteToId(loc.buildingId);
        setNavPanelTab('locator');
        setNavPanelOpen(true);
      }
    }
  }, []);

  useEffect(() => {
    applyHashLocation();
    window.addEventListener('hashchange', applyHashLocation);
    return () => window.removeEventListener('hashchange', applyHashLocation);
  }, [applyHashLocation]);

  // Trigger brief student transition rush when crossing a daytime class/break phase
  useEffect(() => {
    if (scheduleStatus.phaseId !== lastPhaseRef.current) {
      lastPhaseRef.current = scheduleStatus.phaseId;
      if (scheduleStatus.isBreak && !scheduleStatus.isNight) {
        setBellRushActive(true);
        const timer = window.setTimeout(() => setBellRushActive(false), 6500);
        return () => window.clearTimeout(timer);
      }
    }
  }, [scheduleStatus.isBreak, scheduleStatus.isNight, scheduleStatus.phaseId]);

  const activeRoute = useMemo(() => {
    if (!routeToId) return null;
    if (selectedLocatorItem) {
      return buildIndoorWayfindingRoute(routeFromId, selectedLocatorItem);
    }
    return findCampusRoute(routeFromId, routeToId);
  }, [routeFromId, routeToId, selectedLocatorItem]);

  // Keyboard shortcuts: H dock, F Walk, V Drone, X 3D X-Ray Scan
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
        setNavigationMode((prev) => (prev === 'walk' ? 'orbit' : 'walk'));
      } else if (key === 'v') {
        setAutoTourActive(false);
        setNavigationMode((prev) => (prev === 'drone' ? 'orbit' : 'drone'));
      } else if (key === 'x') {
        setXrayMode((prev) => !prev);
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

  const handleSelectLighting = useCallback((mode: LightingMode) => {
    setTimeOfDay(LIGHTING_MODE_HOURS[mode]);
  }, []);

  const handleRingBell = useCallback(() => {
    playUniversityBellChime();
    setBellRushActive(true);
    window.setTimeout(() => setBellRushActive(false), 8000);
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

  const handleSelectBuildingFromRadar = useCallback((id: string) => {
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

  const handleSelectFloor = useCallback((floor: FloorSelection) => {
    setSelectedFloor(floor);
    if (typeof floor === 'number') {
      setCutawayEnabled(true);
    } else if (floor === 'roof') {
      setCutawayEnabled(false);
    }
  }, []);

  const handleToggleCutaway = useCallback(() => {
    setCutawayEnabled((prev) => !prev);
  }, []);

  const toFloorSelection = useCallback(
    (num: number): 1 | 2 | 3 | 4 | 5 | 6 | 7 => {
      const clamped = Math.max(1, Math.min(7, Math.round(num)));
      return clamped as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    },
    []
  );

  const handleEnterFloorWalk = useCallback(
    (floor: number) => {
      setAutoTourActive(false);
      const isB2 = selectedBuildingId === 'northeast_main_hall' && floor <= 4;
      const clampedFloor = toFloorSelection(isB2 ? Math.min(4, floor) : floor);
      setSelectedFloor(clampedFloor);
      setCutawayEnabled(true);
      setNavigationMode('walk');
      if (isB2) {
        const y = clampedFloor === 1 ? 0.85 : 4.3 + (clampedFloor - 2) * 3.45;
        setWalkTeleportTarget({
          siteX: 40 + 16.5,
          siteY: y,
          siteZ: -64 + (clampedFloor === 4 ? 4.4 : 0.2),
          nonce: Date.now(),
        });
      } else {
        const y = clampedFloor === 1 ? 0.9 : 4.35 + (clampedFloor - 2) * 3.45;
        setWalkTeleportTarget({
          siteX: -86 + 18.0,
          siteY: y,
          siteZ: 20 + 0.3,
          nonce: Date.now(),
        });
      }
    },
    [selectedBuildingId, toFloorSelection]
  );

  const handleTeleportLocation = useCallback((loc: TeleportLocation) => {
    setShowWelcome(false);
    setAutoTourActive(false);
    setXrayMode(false);
    setCutawayEnabled(false);
    setSelectedFloor('all');
    setSelectedBuildingId(loc.buildingId);
    setNavigationMode('walk');
    setWalkTeleportTarget({
      siteX: loc.siteX,
      siteY: loc.siteY,
      siteZ: loc.siteZ,
      yawRad: loc.yawRad,
      nonce: Date.now(),
    });
  }, []);

  const handleSelectElevatorFloor = useCallback(
    (buildingId: string, floor: number) => {
      setElevatorCommand({
        buildingId,
        targetFloor: floor,
        nonce: Date.now(),
      });
    },
    []
  );

  const handleSelectLocator = useCallback(
    (item: CampusLocatorItem) => {
      setAutoTourActive(false);
      setNavigationMode('orbit');
      setSelectedLocatorItem(item);
      setRouteFromId('main_gate');
      setRouteToId(item.buildingId);
      setSelectedBuildingId(item.buildingId);
      if (item.floorNum) {
        setSelectedFloor(toFloorSelection(item.floorNum));
        setCutawayEnabled(true);
      }
      const b = CAMPUS_BUILDINGS.find(
        (building) => building.id === item.buildingId
      );
      if (b) {
        setCameraCommand({
          position: b.cameraView.position,
          target: b.cameraView.target,
          nonce: Date.now(),
        });
      }
    },
    [toFloorSelection]
  );

  const handleChangeRouteEndpoints = useCallback(
    (fromId: string, toId: string) => {
      setAutoTourActive(false);
      setSelectedLocatorItem(null);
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
    setSelectedLocatorItem(null);
    setRouteFromId('main_gate');
    setRouteToId(building.id);
    setNavPanelTab('route');
    setNavPanelOpen(true);
  }, []);

  const handleClearRoute = useCallback(() => {
    setSelectedLocatorItem(null);
    setRouteToId(null);
    setRouteProgress(null);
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

  const openLegalTab = useCallback((tab: LegalModalTab = 'copyright') => {
    setLegalInitialTab(tab);
    setLegalModalOpen(true);
  }, []);

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#0b1322] select-none">
      {/* Full-Bleed 3D Digital Twin Viewport */}
      <CampusViewport
        lang={lang}
        timeOfDay={timeOfDay}
        navigationMode={navigationMode}
        autoTourActive={autoTourActive}
        xrayMode={xrayMode}
        selectedFloor={selectedFloor}
        cutawayEnabled={cutawayEnabled}
        scheduleMode={scheduleMode}
        bellRushActive={bellRushActive}
        photoMode={photoMode}
        layers={layers}
        selectedBuildingId={selectedBuildingId}
        activeRoute={activeRoute}
        cameraCommand={cameraCommand}
        walkTeleportTarget={walkTeleportTarget}
        elevatorCommand={elevatorCommand}
        interactPulse={interactPulse}
        virtualInputRef={virtualInputRef}
        onSelectBuilding={handleSelectBuildingFromViewport}
        onCameraTargetChange={() => {}}
        onTelemetryChange={setTelemetry}
        onRouteProgressChange={setRouteProgress}
        onDoorHoverChange={setHoveredDoor}
        onInteractPromptChange={setInteractPrompt}
        onElevatorStateChange={setLiveElevatorState}
        onRequestElevatorModal={setElevatorModal}
        onOpenTerminalModal={setTerminalModal}
        onExitWalkMode={() => setNavigationMode('orbit')}
        onStopAutoTour={handleStopAutoTour}
        onTourStopChange={setTourStopIndex}
        onRegisterCapture={handleRegisterCapture}
      />

      {/* Responsive Top-Left Header Bar */}
      {!photoMode && (
        <header
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
          className="pointer-events-none fixed top-2 sm:top-3 left-2 sm:left-3 z-30 max-w-[calc(100vw-1rem)] sm:max-w-[calc(100vw-1.5rem)]"
        >
          <div className="pointer-events-auto inline-flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 rounded-lg border border-white/15 bg-[rgba(11,18,34,0.92)] px-2.5 sm:px-3 py-1.5 shadow-xl max-w-full overflow-visible">
            <div className="pr-1 shrink-0">
              <h1 className="text-[11.5px] sm:text-[13px] font-semibold text-white tracking-tight leading-tight whitespace-nowrap">
                {isRu ? 'ТГУПБП · ДДҲБСТ' : 'ДДҲБСТ · ТГУПБП'}
              </h1>
              <div className="text-[9.5px] sm:text-[10px] text-slate-400 font-mono-tabular whitespace-nowrap">
                {isRu ? 'Худжанд · 17-й мкр.' : 'Хуҷанд · маҳ. 17'}
              </div>
            </div>

            <div className="hidden sm:block h-5 w-px bg-white/15 shrink-0" />

            <div className="shrink-0">
              <QuickBuildingSearch
                lang={lang}
                buildings={CAMPUS_BUILDINGS}
                locators={CAMPUS_LOCATOR_ITEMS}
                selectedBuildingId={selectedBuildingId}
                onSelectBuilding={handleSelectBuildingFromSearch}
                onSelectLocator={handleSelectLocator}
              />
            </div>

            <button
              type="button"
              onClick={() => setNavPanelOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                navPanelOpen || activeRoute
                  ? 'bg-sky-500 border-sky-400 text-slate-950'
                  : 'bg-slate-900/90 border-white/15 text-slate-100 hover:bg-slate-800'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {isRu ? 'Найти преподавателя / Расписание' : 'Омӯзгор ва ҷадвал'}
              </span>
              <span className="sm:hidden">
                {isRu ? 'Преподаватели' : 'Омӯзгорон'}
              </span>
            </button>

            <div className="shrink-0">
              <QuickTeleportMenu
                lang={lang}
                onTeleport={handleTeleportLocation}
              />
            </div>

            {/* Ambient Campus Soundscape Mute/Unmute */}
            <button
              type="button"
              onClick={handleToggleSound}
              title={
                soundEnabled
                  ? isRu
                    ? 'Выключить звуки кампуса'
                    : 'Хомӯш кардани садо'
                  : isRu
                    ? 'Включить звуки кампуса'
                    : 'Фаъол кардани садои шаҳрак'
              }
              aria-label={
                soundEnabled
                  ? isRu
                    ? 'Выключить звуки кампуса'
                    : 'Хомӯш кардани садо'
                  : isRu
                    ? 'Включить звуки кампуса'
                    : 'Фаъол кардани садои шаҳрак'
              }
              className={`inline-flex items-center justify-center p-1.5 rounded-md border transition-colors shrink-0 cursor-pointer ${
                soundEnabled
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-slate-900/90 border-white/15 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {/* Keyboard & Touch Help Tooltip */}
            <ControlsHelpPopover
              lang={lang}
              open={helpOpen}
              onToggle={() => setHelpOpen((v) => !v)}
              onClose={() => setHelpOpen(false)}
            />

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
              className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
            </button>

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
                  className={`px-2 py-1 rounded text-[10.5px] sm:text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowWelcome(true)}
              title={isRu ? 'О проекте' : 'Дар бораи лоиҳа'}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-medium text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden md:inline">
                {isRu ? 'О проекте' : 'Дар бораи лоиҳа'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openLegalTab('copyright')}
              title={
                isRu
                  ? 'Правовая информация и обратная связь'
                  : 'Маълумоти ҳуқуқӣ ва муроҷиат'
              }
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-medium text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="hidden xl:inline">
                {isRu ? 'Права и отзывы' : 'Ҳуқуқ ва фикрҳо'}
              </span>
            </button>
          </div>
        </header>
      )}

      {/* Top-Right Live Bell & Class Schedule Widget */}
      {!photoMode && (
        <div className="hidden lg:block">
          <LiveScheduleBadge
            lang={lang}
            status={scheduleStatus}
            scheduleMode={scheduleMode}
            onChangeScheduleMode={setScheduleMode}
            bellRinging={bellRushActive}
            onRingBell={handleRingBell}
            onJumpToHour={setTimeOfDay}
          />
        </div>
      )}

      {/* FPV Drone Telemetry HUD Overlay */}
      {navigationMode === 'drone' && !photoMode && (
        <>
          <div className="pointer-events-none fixed inset-4 sm:inset-6 z-10">
            <div className="absolute top-0 left-0 w-6 sm:w-7 h-6 sm:h-7 border-t-2 border-l-2 border-sky-400/60" />
            <div className="absolute top-0 right-0 w-6 sm:w-7 h-6 sm:h-7 border-t-2 border-r-2 border-sky-400/60" />
            <div className="absolute bottom-0 left-0 w-6 sm:w-7 h-6 sm:h-7 border-b-2 border-l-2 border-sky-400/60" />
            <div className="absolute bottom-0 right-0 w-6 sm:w-7 h-6 sm:h-7 border-b-2 border-r-2 border-sky-400/60" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center opacity-60">
              <div className="w-4 h-px bg-sky-300" />
              <div className="absolute h-4 w-px bg-sky-300" />
            </div>
          </div>

          <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 max-w-[94vw]">
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 sm:gap-3 rounded-lg border border-sky-400/40 bg-[rgba(11,18,34,0.92)] px-3 py-1.5 text-xs text-slate-100 shadow-2xl">
              <span className="font-semibold text-sky-300 whitespace-nowrap">
                {isRu ? 'FPV Дрон' : 'Парвози дрон'}
              </span>
              <span className="font-mono-tabular text-[11px] text-amber-300 whitespace-nowrap">
                ALT: {telemetry.altitudeM}m · SPD: {telemetry.speedKmh} km/h · HDG:{' '}
                {telemetry.headingDeg}°
              </span>
              <span className="hidden md:inline-flex items-center gap-2 text-[10.5px] text-emerald-300 font-mono-tabular whitespace-nowrap">
                <BatteryCharging className="w-3.5 h-3.5" />
                94%
                <Radio className="w-3.5 h-3.5 text-sky-400 ml-1" />
                HD
              </span>
              <button
                type="button"
                onClick={() => setNavigationMode('orbit')}
                className="rounded px-2 py-0.5 text-[11px] font-medium bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {isRu ? 'Выйти (Esc)' : 'Баромад (Esc)'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Holographic 3D X-Ray Scan Active Banner */}
      {xrayMode && !photoMode && (
        <div
          className={`pointer-events-none fixed ${
            navigationMode === 'drone' || navigationMode === 'walk'
              ? 'top-28'
              : 'top-16'
          } left-1/2 -translate-x-1/2 z-20`}
        >
          <div className="pointer-events-auto inline-flex items-center gap-2.5 rounded-lg border border-cyan-400/50 bg-[rgba(8,22,42,0.92)] px-3 py-1.5 text-xs text-cyan-200 shadow-xl">
            <ScanLine className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-semibold whitespace-nowrap">
              {isRu
                ? '3D-скан этажей (CAD Рентген)'
                : 'Сканкунии 3D-ошёнаҳо'}
            </span>
            <button
              type="button"
              onClick={() => setXrayMode(false)}
              className="text-[11px] text-slate-300 hover:text-white underline cursor-pointer"
            >
              {isRu ? 'Выкл' : 'Хомӯш'}
            </button>
          </div>
        </div>
      )}

      {/* Left-Side Smart Campus Navigator Panel */}
      {!photoMode && (
        <SmartNavigatorPanel
          isOpen={navPanelOpen}
          lang={lang}
          activeTab={navPanelTab}
          onChangeTab={setNavPanelTab}
          selectedLocator={selectedLocatorItem}
          onSelectLocator={handleSelectLocator}
          isBreakMode={scheduleStatus.isBreak}
          fromId={routeFromId}
          toId={routeToId ?? 'building_5_new'}
          onChangeRouteEndpoints={handleChangeRouteEndpoints}
          activeRoute={activeRoute}
          onClearRoute={handleClearRoute}
          onClose={() => setNavPanelOpen(false)}
        />
      )}

      {/* Turn-by-Turn Live Navigation Banner & Arrival Notification */}
      {!photoMode && activeRoute && (
        <div
          className={`fixed ${
            dockCollapsed ? 'bottom-16' : 'bottom-16 md:bottom-28'
          } left-3 z-20 max-w-[min(390px,calc(100vw-1.5rem))] rounded-lg border ${
            routeProgress?.arrived
              ? 'border-emerald-400/60 bg-[rgba(6,44,34,0.95)]'
              : 'border-sky-400/45 bg-[rgba(11,18,34,0.94)]'
          } px-3 py-2 shadow-2xl flex items-center gap-2.5 text-xs text-slate-100`}
        >
          {routeProgress?.arrived ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <Footprints className="w-4 h-4 text-sky-400 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-white truncate">
              {routeProgress
                ? isRu
                  ? routeProgress.instructionRu
                  : routeProgress.instructionTj
                : `${routeFromBuilding?.code ?? ''} → ${routeToBuilding?.code ?? ''}`}
            </div>
            <div className="text-[11px] text-sky-300 font-mono-tabular truncate">
              {routeProgress?.arrived
                ? isRu
                  ? 'Вы прибыли в пункт назначения'
                  : 'Шумо ба макони таъиншуда расидед'
                : activeRoute.targetRoomLabelRu
                  ? `${isRu ? activeRoute.targetRoomLabelRu : activeRoute.targetRoomLabelTj ?? activeRoute.targetRoomLabelRu} · ${routeProgress?.remainingMeters ?? activeRoute.distanceMeters} м`
                  : `${routeProgress?.remainingMeters ?? activeRoute.distanceMeters} м · ~${routeProgress?.walkMinutes ?? activeRoute.walkMinutes} ${isRu ? 'мин' : 'дақ'}`}
            </div>
          </div>
          {!navPanelOpen && (
            <button
              type="button"
              onClick={() => setNavPanelOpen(true)}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRu ? 'Маршрут' : 'Масир'}
            </button>
          )}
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
        <div className="fixed top-16 right-3 sm:right-4 z-20">
          <BuildingInspector
            lang={lang}
            building={selectedBuilding}
            onClose={() => setSelectedBuildingId(null)}
            onFlyTo={handleFlyToBuilding}
            onRouteToBuilding={handleRouteToBuilding}
          />
        </div>
      )}

      {/* Multi-Story Floor Selector & Cutaway Panel */}
      {!photoMode && (
        <FloorSelectorPanel
          lang={lang}
          selectedFloor={selectedFloor}
          cutawayEnabled={cutawayEnabled}
          hasInspectorOpen={Boolean(selectedBuilding)}
          onSelectFloor={handleSelectFloor}
          onToggleCutaway={handleToggleCutaway}
          onEnterFloorWalk={handleEnterFloorWalk}
        />
      )}

      {/* Interactive Glassmorphism Door Plaque Tooltip (Hover / Walk Proximity) */}
      {!photoMode && (
        <DoorPlaqueOverlay
          lang={lang}
          door={hoveredDoor}
          scheduleStatus={scheduleStatus}
        />
      )}

      {/* Center Crosshair, [E] Interaction Prompt, Elevator & Terminal Modals */}
      <InteractHudOverlay
        lang={lang}
        isWalkMode={navigationMode === 'walk'}
        photoMode={photoMode}
        interactPrompt={interactPrompt}
        elevatorModal={elevatorModal}
        liveElevatorState={liveElevatorState}
        terminalModal={terminalModal}
        scheduleStatus={scheduleStatus}
        onTriggerInteract={() => setInteractPulse((p) => p + 1)}
        onSelectElevatorFloor={handleSelectElevatorFloor}
        onCloseElevatorModal={() => setElevatorModal(null)}
        onCloseTerminalModal={() => setTerminalModal(null)}
      />

      {/* Auto-Tour Subtitle Banner */}
      {!photoMode && autoTourActive && currentTourStop && (
        <div
          className={`pointer-events-none fixed ${
            dockCollapsed ? 'bottom-16' : 'bottom-16 md:bottom-32'
          } left-1/2 -translate-x-1/2 z-20 w-[min(620px,calc(100vw-1.5rem))]`}
        >
          <div className="pointer-events-auto rounded-lg border border-sky-400/35 bg-[rgba(11,18,34,0.94)] px-3.5 sm:px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3">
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

      {/* Virtual Dual-Thumb Joystick & Jump/Altitude Controls on Touch Devices */}
      {!photoMode && isTouchDevice && (
        <VirtualTouchControls
          lang={lang}
          navigationMode={navigationMode}
          virtualInputRef={virtualInputRef}
        />
      )}

      {/* Compact Circular Live Campus Radar */}
      {!photoMode &&
        layers.radar &&
        !(isTouchDevice && (navigationMode === 'walk' || navigationMode === 'drone')) && (
          <div className="fixed bottom-16 md:bottom-28 right-3 sm:right-4 z-20">
            <LiveCampusRadar
              lang={lang}
              telemetry={telemetry}
              scheduleStatus={scheduleStatus}
              activeRoute={activeRoute}
              routeProgress={routeProgress}
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={handleSelectBuildingFromRadar}
            />
          </div>
        )}

      {/* Desktop Quiet Legal & Feedback Footer Link */}
      {!photoMode && (
        <div className="hidden lg:flex fixed bottom-3 left-3 z-20 items-center gap-2 text-[11px] text-slate-400">
          <button
            type="button"
            onClick={() => openLegalTab('copyright')}
            className="hover:text-amber-300 underline transition-colors cursor-pointer"
          >
            {isRu ? 'О проекте и права' : 'Дар бораи лоиҳа ва ҳуқуқ'}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openLegalTab('feedback')}
            className="hover:text-sky-300 underline transition-colors cursor-pointer"
          >
            {isRu ? 'Жалобы и предложения' : 'Шикоят ва пешниҳод'}
          </button>
        </div>
      )}

      {/* Responsive Bottom Control Dock (Mobile Horizontal Pill Strip + Drawer / Desktop Full Dock) */}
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
          xrayMode={xrayMode}
          onToggleXrayMode={() => setXrayMode((prev) => !prev)}
          lightingMode={lightingMode}
          timeOfDay={timeOfDay}
          scheduleMode={scheduleMode}
          onChangeScheduleMode={setScheduleMode}
          onSelectLighting={handleSelectLighting}
          onChangeTimeOfDay={setTimeOfDay}
          layers={layers}
          onToggleLayer={handleToggleLayer}
        />
      )}

      {/* Screenshot Saved Toast */}
      {photoToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-md border border-emerald-400/40 bg-[rgba(11,18,34,0.95)] px-3.5 py-2 shadow-xl flex items-center gap-2 text-xs font-medium text-emerald-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isRu
              ? 'Снимок кампуса сохранён (PNG)'
              : 'Акси шаҳрак захира шуд (PNG)'}
          </span>
        </div>
      )}

      {/* Welcome & Project Credits Modal */}
      {!photoMode && (
        <WelcomeModal
          isOpen={showWelcome}
          lang={lang}
          onChangeLang={setLang}
          onOpenLegal={() => openLegalTab('copyright')}
          onClose={() => setShowWelcome(false)}
        />
      )}

      {/* Legal Compliance, Copyright, Privacy, Terms & Feedback Modal */}
      {!photoMode && (
        <LegalFeedbackModal
          isOpen={legalModalOpen}
          initialTab={legalInitialTab}
          lang={lang}
          onChangeLang={setLang}
          onClose={() => setLegalModalOpen(false)}
        />
      )}
    </div>
  );
}
