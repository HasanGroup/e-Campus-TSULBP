/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BatteryCharging,
  Bug,
  Camera,
  Check,
  CheckCircle2,
  Crown,
  Film,
  Footprints,
  Info,
  MessageSquare,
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
import { CinemaTrailerOverlay } from './components/CinemaTrailerOverlay';
import { ControlDock } from './components/ControlDock';
import { ControlsHelpPopover } from './components/ControlsHelpPopover';
import { DigitalPassportModal } from './components/DigitalPassportModal';
import { DoorPlaqueOverlay } from './components/DoorPlaqueOverlay';
import { FloorSelectorPanel } from './components/FloorSelectorPanel';
import {
  LegalFeedbackModal,
  type FeedbackCategory,
  type LegalModalTab,
} from './components/LegalFeedbackModal';
import { LiveCampusRadar } from './components/LiveCampusRadar';
import { LiveScheduleBadge } from './components/LiveScheduleBadge';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { QuickBuildingSearch } from './components/QuickBuildingSearch';
import { QuickTeleportMenu } from './components/QuickTeleportMenu';
import { SmartNavigatorPanel } from './components/SmartNavigatorPanel';
import {
  CafeteriaMenuModal,
  EReceptionModal,
  TechnoparkExpoModal,
} from './components/SocialHubModals';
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
import { VIP_TOUR_STOPS } from './data/campusExecutiveData';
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
import { TrailerVideoRecorder } from './services/trailerRecorder';
import type {
  ActiveInteractPrompt,
  ActiveTourMode,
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
  TechnoparkProjectId,
  TeleportLocation,
  TerminalInfoModalData,
  TrailerAspect,
  TrailerExportState,
  VirtualInputState,
  WalkPerspective,
} from './types/campus';

const LANG_STORAGE_KEY = 'tsulbp_lang_v1';

function readInitialLang(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'tj' || saved === 'en' ? saved : 'ru';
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
  const [legalInitialCategory, setLegalInitialCategory] =
    useState<FeedbackCategory>('suggestion');
  const [helpOpen, setHelpOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [scheduleMode, setScheduleMode] = useState<CampusScheduleMode>('auto');
  const [navigationMode, setNavigationMode] = useState<NavigationMode>('orbit');
  const [walkPerspective, setWalkPerspective] =
    useState<WalkPerspective>('first');
  const [tourMode, setTourMode] = useState<ActiveTourMode>('none');
  const autoTourActive = tourMode === 'standard' || tourMode === 'vip';
  const [tourStopIndex, setTourStopIndex] = useState(0);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Executive Suite, Social Hub & Cinema Trailer v1.0 States
  const [passportOpen, setPassportOpen] = useState(false);
  const [monitoringMode, setMonitoringMode] = useState(false);
  const [ereceptionOpen, setEReceptionOpen] = useState(false);
  const [cafeteriaOpen, setCafeteriaOpen] = useState(false);
  const [expoProjectId, setExpoProjectId] =
    useState<TechnoparkProjectId | null>(null);
  const [trailerSceneIndex, setTrailerSceneIndex] = useState(0);
  const [trailerNonce, setTrailerNonce] = useState(0);
  const [trailerCompleted, setTrailerCompleted] = useState(false);
  const [trailerMuted, setTrailerMuted] = useState(false);
  const [storiesAspectMode, setStoriesAspectMode] = useState(false);
  const [trailerWithSubtitles, setTrailerWithSubtitles] = useState(true);
  const trailerFadeElRef = useRef<HTMLDivElement | null>(null);
  const trailerRecorderRef = useRef<TrailerVideoRecorder | null>(null);
  const [trailerExportState, setTrailerExportState] =
    useState<TrailerExportState>({
      recording: false,
      progressPct: 0,
      aspect: '9:16',
      withSubtitles: true,
      videoUrl: null,
      fileExt: 'webm',
      errorMsg: null,
    });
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
  const isEn = lang === 'en';
  const isTrailerActive = tourMode === 'trailer';
  const isHudHidden = photoMode || isTrailerActive;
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

  // Cleanup audio & trailer recorder on unmount
  useEffect(() => {
    return () => {
      trailerRecorderRef.current?.dispose();
      trailerRecorderRef.current = null;
      campusAudio.setTrailerScore(false, false);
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
    setTourMode('none');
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
        setTourMode('none');
        campusAudio.setTrailerScore(false, false);
        setNavigationMode((prev) => (prev === 'walk' ? 'orbit' : 'walk'));
      } else if (key === 'v') {
        setTourMode('none');
        campusAudio.setTrailerScore(false, false);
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

  const currentTourStop =
    tourMode === 'vip'
      ? VIP_TOUR_STOPS[tourStopIndex] ?? VIP_TOUR_STOPS[0]
      : AUTO_TOUR_STOPS[tourStopIndex] ?? AUTO_TOUR_STOPS[0];

  const handleSelectPreset = useCallback((presetId: CameraPresetId) => {
    setTourMode('none');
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
    setTourMode('none');
    setNavigationMode(mode);
  }, []);

  const handleToggleAutoTour = useCallback(() => {
    setTourMode((prev) => {
      const next: ActiveTourMode = prev === 'standard' ? 'none' : 'standard';
      if (next === 'standard') {
        setNavigationMode('orbit');
        setSelectedBuildingId(null);
        setTourStopIndex(0);
      }
      return next;
    });
  }, []);

  const handleStartVipTour = useCallback(() => {
    setShowWelcome(false);
    setPassportOpen(false);
    setNavigationMode('orbit');
    setSelectedBuildingId(null);
    setTourStopIndex(0);
    setTourMode('vip');
  }, []);

  const handleToggleWalkPerspective = useCallback(() => {
    setWalkPerspective((prev) => (prev === 'third' ? 'first' : 'third'));
  }, []);

  const handleStartTrailer = useCallback(
    (
      aspect: TrailerAspect = '16:9',
      recordVideo = false,
      subtitlesOverride?: boolean
    ) => {
      const useSubtitles =
        subtitlesOverride !== undefined ? subtitlesOverride : trailerWithSubtitles;
      setTrailerWithSubtitles(useSubtitles);
      setShowWelcome(false);
      setPassportOpen(false);
      setLegalModalOpen(false);
      setSelectedBuildingId(null);
      setNavPanelOpen(false);
      setCutawayEnabled(false);
      setSelectedFloor('all');
      setXrayMode(false);
      setNavigationMode('orbit');
      setStoriesAspectMode(aspect === '9:16');
      setTrailerSceneIndex(0);
      setTrailerNonce((n) => n + 1);
      setTrailerCompleted(false);
      setTourMode('trailer');
      campusAudio.setTrailerScore(true, trailerMuted);

      if (recordVideo) {
        if (!trailerRecorderRef.current) {
          trailerRecorderRef.current = new TrailerVideoRecorder();
        }
        setTrailerExportState({
          recording: true,
          progressPct: 0,
          aspect,
          withSubtitles: useSubtitles,
          videoUrl: null,
          fileExt: 'webm',
          errorMsg: null,
        });
        const started = trailerRecorderRef.current.startRecording({
          aspect,
          withSubtitles: useSubtitles,
          onFinished: (res) => {
            setTrailerExportState((prev) => ({
              ...prev,
              recording: false,
              progressPct: 100,
              videoUrl: res.url,
              fileExt: res.ext,
            }));
          },
          onError: (msg) => {
            setTrailerExportState((prev) => ({
              ...prev,
              recording: false,
              errorMsg: msg,
            }));
          },
        });
        if (!started) {
          setTrailerExportState((prev) => ({
            ...prev,
            recording: false,
            errorMsg: 'MediaRecorder unavailable',
          }));
        }
      } else {
        trailerRecorderRef.current?.stopRecording(false);
        setTrailerExportState({
          recording: false,
          progressPct: 0,
          aspect,
          withSubtitles: useSubtitles,
          videoUrl: null,
          fileExt: 'webm',
          errorMsg: null,
        });
      }
    },
    [trailerMuted, trailerWithSubtitles]
  );

  const handleExitTrailerToWalk = useCallback(() => {
    trailerRecorderRef.current?.stopRecording(false);
    campusAudio.setTrailerScore(false, false);
    setStoriesAspectMode(false);
    setTrailerCompleted(false);
    setCutawayEnabled(false);
    setSelectedFloor('all');
    setTourMode('none');
    setWalkPerspective('first');
    setNavigationMode('walk');
    setWalkTeleportTarget({
      siteX: -54,
      siteY: 0.9,
      siteZ: 20,
      yawRad: Math.PI / 2,
      nonce: Date.now(),
    });
  }, []);

  const handleTrailerComplete = useCallback(() => {
    setTrailerCompleted(true);
    campusAudio.setTrailerScore(false, false);
    if (trailerRecorderRef.current?.isRecording()) {
      trailerRecorderRef.current.stopRecording(true);
    }
  }, []);

  // Auto-transition smoothly from finished trailer into 3P Walk Mode (unless exporting video preview)
  useEffect(() => {
    if (
      tourMode !== 'trailer' ||
      !trailerCompleted ||
      trailerExportState.recording ||
      Boolean(trailerExportState.videoUrl)
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      handleExitTrailerToWalk();
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [
    handleExitTrailerToWalk,
    tourMode,
    trailerCompleted,
    trailerExportState.recording,
    trailerExportState.videoUrl,
  ]);

  const handleToggleTrailerMute = useCallback(() => {
    setTrailerMuted((prev) => {
      const next = !prev;
      if (tourMode === 'trailer') {
        campusAudio.setTrailerScore(true, next);
      }
      return next;
    });
  }, [tourMode]);

  const handleSelectStudentMode = useCallback(() => {
    setShowWelcome(false);
    setTourMode('none');
    setWalkPerspective('first');
    setNavigationMode('walk');
  }, []);

  const handleStopAutoTour = useCallback(() => {
    campusAudio.setTrailerScore(false, false);
    setTourMode('none');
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
    setTourMode('none');
    setNavigationMode('orbit');
    setCameraCommand({
      position: building.cameraView.position,
      target: building.cameraView.target,
      nonce: Date.now(),
    });
  }, []);

  const handleSelectBuildingFromSearch = useCallback(
    (building: CampusBuildingMeta) => {
      setTourMode('none');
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
      setTourMode((prev) => (prev === 'trailer' ? prev : 'none'));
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
    setTourMode('none');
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

  const handleJumpFromPassport = useCallback(
    (buildingId: string, floor?: number) => {
      setTourMode('none');
      setNavigationMode('orbit');
      setSelectedBuildingId(buildingId);
      if (typeof floor === 'number') {
        setSelectedFloor(toFloorSelection(floor));
        setCutawayEnabled(true);
      } else {
        setSelectedFloor('all');
        setCutawayEnabled(false);
      }
      const b = CAMPUS_BUILDINGS.find((item) => item.id === buildingId);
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

  const handleEnterFloorWalk = useCallback(
    (floor: number) => {
      setTourMode('none');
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
    setTourMode('none');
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
      setTourMode('none');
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
      setTourMode('none');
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
    setTourMode('none');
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

  const handleSavePhotoPng = useCallback(() => {
    const rawDataUrl = captureFnRef.current?.();
    if (!rawDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        // Subtle photographic edge vignette
        const grad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          Math.min(canvas.width, canvas.height) * 0.35,
          canvas.width / 2,
          canvas.height / 2,
          Math.max(canvas.width, canvas.height) * 0.72
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Clean bottom-right watermark badge
        const pad = Math.max(18, Math.round(canvas.width * 0.018));
        const fontSize = Math.max(14, Math.round(canvas.width * 0.014));
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const label = 'e-Campus TSULBP • Hasan Group';
        const metrics = ctx.measureText(label);
        const boxW = metrics.width + 24;
        const boxH = fontSize + 16;
        const bx = canvas.width - boxW - pad;
        const by = canvas.height - boxH - pad;
        ctx.fillStyle = 'rgba(11, 18, 34, 0.78)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, boxW, boxH);
        ctx.fillStyle = '#fcd34d';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 12, by + boxH / 2 + 1);
      }

      const finalUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = finalUrl;
      link.download = `tsulbp-campus-${lightingMode}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setPhotoToast(true);
      window.setTimeout(() => setPhotoToast(false), 2400);
    };
    img.src = rawDataUrl;
  }, [lightingMode]);

  const openLegalTab = useCallback(
    (
      tab: LegalModalTab = 'copyright',
      category: FeedbackCategory = 'suggestion'
    ) => {
      setLegalInitialTab(tab);
      setLegalInitialCategory(category);
      setLegalModalOpen(true);
    },
    []
  );

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-[#0b1322] select-none">
      {/* Full-Bleed 3D Digital Twin Viewport */}
      <CampusViewport
        lang={lang}
        timeOfDay={timeOfDay}
        navigationMode={navigationMode}
        walkPerspective={walkPerspective}
        autoTourActive={autoTourActive}
        introFlyover={showWelcome}
        tourMode={tourMode}
        storiesAspectMode={storiesAspectMode}
        trailerNonce={trailerNonce}
        trailerFadeElRef={trailerFadeElRef}
        trailerRecorderRef={trailerRecorderRef}
        onTrailerRecordProgress={(pct) =>
          setTrailerExportState((prev) =>
            prev.recording ? { ...prev, progressPct: pct } : prev
          )
        }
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
        onToggleWalkPerspective={handleToggleWalkPerspective}
        onCameraTargetChange={() => {}}
        onTelemetryChange={setTelemetry}
        onRouteProgressChange={setRouteProgress}
        onDoorHoverChange={setHoveredDoor}
        onInteractPromptChange={setInteractPrompt}
        onElevatorStateChange={setLiveElevatorState}
        onRequestElevatorModal={setElevatorModal}
        onOpenTerminalModal={setTerminalModal}
        onOpenEReception={() => setEReceptionOpen(true)}
        onOpenCafeteria={() => setCafeteriaOpen(true)}
        onOpenProjectShowcase={setExpoProjectId}
        onExitWalkMode={() => setNavigationMode('orbit')}
        onStopAutoTour={handleStopAutoTour}
        onTourStopChange={setTourStopIndex}
        onTrailerSceneChange={setTrailerSceneIndex}
        onTrailerComplete={handleTrailerComplete}
        onRegisterCapture={handleRegisterCapture}
      />

      {/* Responsive Top-Left Header Bar */}
      {!isHudHidden && (
        <header
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
          className="pointer-events-none fixed top-2 sm:top-3 left-2 sm:left-3 z-30 max-w-[calc(100vw-1rem)] sm:max-w-[calc(100vw-1.5rem)]"
        >
          <div className="pointer-events-auto inline-flex flex-wrap lg:flex-nowrap items-center gap-1.5 sm:gap-2 rounded-lg border border-white/15 bg-[rgba(11,18,34,0.92)] px-2.5 sm:px-3 py-1.5 shadow-xl max-w-full overflow-visible">
            <div className="pr-1 shrink-0">
              <h1 className="text-[11.5px] sm:text-[13px] font-semibold text-white tracking-tight leading-tight whitespace-nowrap">
                {isRu ? 'ТГУПБП · ДДҲБСТ' : isEn ? 'TSULBP · KHUJAND' : 'ДДҲБСТ · ТГУПБП'}
              </h1>
              <div className="text-[9.5px] sm:text-[10px] text-slate-400 font-mono-tabular whitespace-nowrap">
                {isRu ? 'Худжанд · 17-й мкр.' : isEn ? '17th Microdistrict' : 'Хуҷанд · маҳ. 17'}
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
              <span className="hidden xl:inline">
                {isRu
                  ? 'Преподаватели и расписание'
                  : isEn
                    ? 'Faculty & Schedule'
                    : 'Омӯзгор ва ҷадвал'}
              </span>
              <span className="xl:hidden">
                {isRu ? 'Навигатор' : isEn ? 'Locator' : 'Омӯзгорон'}
              </span>
            </button>

            <div className="shrink-0">
              <QuickTeleportMenu
                lang={lang}
                onTeleport={handleTeleportLocation}
              />
            </div>

            {/* Executive Digital University Passport */}
            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md border border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden md:inline">
                {isRu ? 'Паспорт' : isEn ? 'Passport' : 'Шиноснома'}
              </span>
            </button>

            {/* VIP Delegation Tour */}
            <button
              type="button"
              onClick={
                tourMode === 'vip' ? handleStopAutoTour : handleStartVipTour
              }
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tourMode === 'vip'
                  ? 'bg-amber-500 border-amber-400 text-slate-950'
                  : 'bg-slate-900/90 border-white/15 text-amber-200 hover:bg-slate-800'
              }`}
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">
                {isRu ? 'VIP-тур' : isEn ? 'VIP Tour' : 'VIP-сайр'}
              </span>
            </button>

            {/* Reels Story: One Day in TSULBP (55s GTA/Bully Story & Video Export) */}
            <button
              type="button"
              onClick={() => handleStartTrailer('9:16', true, trailerWithSubtitles)}
              title={
                isRu
                  ? 'Reels-история: Один день студента в ДДҲБСТ (55с)'
                  : isEn
                    ? 'Reels Story: One Student Day at TSULBP (55s)'
                    : 'Ҳикояи Reels: Як рӯзи донишҷӯ дар ДДҲБСТ (55с)'
              }
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md border border-amber-400/45 bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden lg:inline">
                {isRu ? 'Reels 9:16' : isEn ? 'Reels 9:16' : 'Reels 9:16'}
              </span>
            </button>

            {/* Interactive Photo Mode */}
            <button
              type="button"
              onClick={() => setPhotoMode(true)}
              title={
                isRu
                  ? 'Фоторежим и снимок 3D (PNG)'
                  : isEn
                    ? 'Interactive Photo Mode (PNG)'
                    : 'Реҷаи аксгирӣ (PNG)'
              }
              aria-label={
                isRu ? 'Фоторежим' : isEn ? 'Photo Mode' : 'Реҷаи аксгирӣ'
              }
              className="inline-flex items-center justify-center p-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-slate-200 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
            </button>

            {/* Student E-Reception & Wall of Fame */}
            <button
              type="button"
              onClick={() => setEReceptionOpen(true)}
              title={
                isRu
                  ? 'Электронная приёмная и Аллея славы'
                  : isEn
                    ? 'E-Reception & Wall of Fame'
                    : 'Қабулгоҳи электронӣ'
              }
              className="hidden md:inline-flex items-center justify-center p-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-sky-300 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            </button>

            {/* Ambient Campus Soundscape Mute/Unmute */}
            <button
              type="button"
              onClick={handleToggleSound}
              title={
                soundEnabled
                  ? isRu
                    ? 'Выключить звуки кампуса'
                    : isEn
                      ? 'Mute campus audio'
                      : 'Хомӯш кардани садо'
                  : isRu
                    ? 'Включить звуки кампуса'
                    : isEn
                      ? 'Enable campus audio'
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

            {/* 3-Language Switcher: TJ / RU / EN */}
            <div
              role="group"
              aria-label={isRu ? 'Язык интерфейса' : 'Забони интерфейс'}
              className="flex items-center bg-slate-950/80 p-0.5 rounded-md border border-white/15 shrink-0"
            >
              {(['ru', 'tj', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-1.5 py-1 rounded text-[10px] sm:text-[10.5px] font-semibold uppercase transition-colors cursor-pointer ${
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
              title={isRu ? 'Стартовое меню и о проекте' : isEn ? 'Start & About' : 'Дар бораи лоиҳа'}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-medium text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            </button>

            {/* Prominent Bug Report / Feedback Button */}
            <button
              type="button"
              onClick={() => openLegalTab('feedback', 'bug')}
              title={
                isRu
                  ? 'Пожаловаться / Оставить отзыв'
                  : isEn
                    ? 'Report Bug / Feedback'
                    : 'Хатогӣ / Пешниҳод'
              }
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md border border-rose-400/45 bg-rose-500/20 hover:bg-rose-500/35 text-[11px] font-semibold text-rose-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bug className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="hidden xl:inline">
                {isRu
                  ? 'Пожаловаться / Отзыв'
                  : isEn
                    ? 'Report / Feedback'
                    : 'Шикоят / Фикр'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => openLegalTab('copyright', 'suggestion')}
              title={
                isRu
                  ? 'Правовая информация'
                  : isEn
                    ? 'Legal & Copyright'
                    : 'Маълумоти ҳуқуқӣ'
              }
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-white/15 bg-slate-900/90 hover:bg-slate-800 text-[11px] font-medium text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            </button>
          </div>
        </header>
      )}

      {/* Top-Right Live Bell & Class Schedule Widget */}
      {!isHudHidden && (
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
      {navigationMode === 'drone' && !isHudHidden && (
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
                {isRu ? 'FPV Дрон' : isEn ? 'FPV Drone' : 'Парвози дрон'}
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
                {isRu ? 'Выйти (Esc)' : isEn ? 'Exit (Esc)' : 'Баромад (Esc)'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Holographic 3D X-Ray Scan Active Banner */}
      {xrayMode && !isHudHidden && (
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
                : isEn
                  ? '3D X-Ray Floor Scan'
                  : 'Сканкунии 3D-ошёнаҳо'}
            </span>
            <button
              type="button"
              onClick={() => setXrayMode(false)}
              className="text-[11px] text-slate-300 hover:text-white underline cursor-pointer"
            >
              {isRu ? 'Выкл' : isEn ? 'Off' : 'Хомӯш'}
            </button>
          </div>
        </div>
      )}

      {/* Left-Side Smart Campus Navigator Panel */}
      {!isHudHidden && (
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
      {!isHudHidden && activeRoute && (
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
                  : isEn
                    ? 'You have arrived'
                    : 'Шумо ба макони таъиншуда расидед'
                : activeRoute.targetRoomLabelRu
                  ? `${isRu ? activeRoute.targetRoomLabelRu : activeRoute.targetRoomLabelTj ?? activeRoute.targetRoomLabelRu} · ${routeProgress?.remainingMeters ?? activeRoute.distanceMeters} м`
                  : `${routeProgress?.remainingMeters ?? activeRoute.distanceMeters} м · ~${routeProgress?.walkMinutes ?? activeRoute.walkMinutes} ${isRu ? 'мин' : isEn ? 'min' : 'дақ'}`}
            </div>
          </div>
          {!navPanelOpen && (
            <button
              type="button"
              onClick={() => setNavPanelOpen(true)}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isRu ? 'Маршрут' : isEn ? 'Route' : 'Масир'}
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
      {!isHudHidden && selectedBuilding && (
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
      {!isHudHidden && (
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
      {!isHudHidden && (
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
        photoMode={isHudHidden}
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

      {/* Standard / VIP Delegation Auto-Tour Subtitle Banner */}
      {!isHudHidden && autoTourActive && currentTourStop && (
        <div
          className={`pointer-events-none fixed ${
            dockCollapsed ? 'bottom-16' : 'bottom-16 md:bottom-32'
          } left-1/2 -translate-x-1/2 z-20 w-[min(640px,calc(100vw-1.5rem))]`}
        >
          <div
            className={`pointer-events-auto rounded-lg border ${
              tourMode === 'vip'
                ? 'border-amber-400/45 bg-[rgba(14,18,32,0.95)]'
                : 'border-sky-400/35 bg-[rgba(11,18,34,0.94)]'
            } px-3.5 sm:px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3`}
          >
            <div className="min-w-0">
              <div
                className={`flex items-center gap-2 text-[10.5px] font-mono-tabular ${
                  tourMode === 'vip' ? 'text-amber-300' : 'text-sky-300'
                }`}
              >
                <span>
                  {tourMode === 'vip'
                    ? isRu
                      ? 'VIP-тур для делегаций'
                      : isEn
                        ? 'VIP Executive Tour'
                        : 'VIP-сайри меҳмонон'
                    : isRu
                      ? 'Авто-экскурсия'
                      : isEn
                        ? 'Campus Tour'
                        : 'Экскурсияи худкор'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {tourStopIndex + 1}/
                  {tourMode === 'vip'
                    ? VIP_TOUR_STOPS.length
                    : AUTO_TOUR_STOPS.length}
                </span>
              </div>
              <div className="mt-0.5 text-xs md:text-[13px] font-semibold text-white truncate">
                {isRu
                  ? currentTourStop.titleRu
                  : isEn && tourMode === 'vip'
                    ? (VIP_TOUR_STOPS[tourStopIndex] ?? VIP_TOUR_STOPS[0]).titleEn
                    : currentTourStop.titleTj}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {isRu
                  ? currentTourStop.subtitleRu
                  : isEn && tourMode === 'vip'
                    ? (VIP_TOUR_STOPS[tourStopIndex] ?? VIP_TOUR_STOPS[0]).subtitleEn
                    : currentTourStop.subtitleTj}
              </div>
            </div>

            <button
              type="button"
              onClick={handleStopAutoTour}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{isRu ? 'Стоп' : isEn ? 'Stop' : 'Ист'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Virtual Dual-Thumb Joystick, Contextual Action & Mobile Thumb Bar */}
      {!isHudHidden && isTouchDevice && (
        <VirtualTouchControls
          lang={lang}
          navigationMode={navigationMode}
          walkPerspective={walkPerspective}
          interactPrompt={interactPrompt}
          liveElevatorState={liveElevatorState}
          virtualInputRef={virtualInputRef}
          onToggleWalkPerspective={handleToggleWalkPerspective}
          onTriggerInteract={() => setInteractPulse((p) => p + 1)}
          onOpenElevator={() => {
            if (liveElevatorState) setElevatorModal(liveElevatorState);
          }}
          onOpenPhotoMode={() => setPhotoMode(true)}
          onStartTrailerStories={() => handleStartTrailer('9:16', true)}
        />
      )}

      {/* GTA-Style Corner Minimap / Live Campus Radar */}
      {!isHudHidden && layers.radar && (
        <div
          className={`fixed z-20 ${
            isTouchDevice && (navigationMode === 'walk' || navigationMode === 'drone')
              ? 'bottom-[192px] left-3'
              : 'bottom-16 md:bottom-28 right-3 sm:right-4'
          }`}
        >
          <LiveCampusRadar
            lang={lang}
            telemetry={telemetry}
            scheduleStatus={scheduleStatus}
            scheduleMode={scheduleMode}
            monitoringMode={monitoringMode}
            onToggleMonitoringMode={() =>
              setMonitoringMode((prev) => !prev)
            }
            selectedFloor={selectedFloor}
            activeRoute={activeRoute}
            routeProgress={routeProgress}
            selectedBuildingId={selectedBuildingId}
            onSelectBuilding={handleSelectBuildingFromRadar}
          />
        </div>
      )}

      {/* Desktop Quiet Legal & Bug-Report Footer Links */}
      {!isHudHidden && (
        <div className="hidden lg:flex fixed bottom-3 left-3 z-20 items-center gap-2 text-[11px] text-slate-400">
          <button
            type="button"
            onClick={() => openLegalTab('copyright', 'suggestion')}
            className="hover:text-amber-300 underline transition-colors cursor-pointer"
          >
            {isRu ? 'О проекте и права' : isEn ? 'Legal & Credits' : 'Дар бораи лоиҳа ва ҳуқуқ'}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openLegalTab('feedback', 'bug')}
            className="hover:text-rose-300 underline transition-colors cursor-pointer"
          >
            {isRu
              ? 'Нашли баг? / Оставить отзыв'
              : isEn
                ? 'Report Bug / Feedback'
                : 'Хатогӣ ё пешниҳод'}
          </button>
        </div>
      )}

      {/* Responsive Bottom Control Dock */}
      {!isHudHidden && (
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

      {/* Interactive Photo Mode Overlay */}
      <PhotoModeOverlay
        isOpen={photoMode}
        lang={lang}
        onCapturePng={handleSavePhotoPng}
        onClose={() => setPhotoMode(false)}
      />

      {/* 55s GTA / Bully Reels Story Overlay & Browser Exporter */}
      <CinemaTrailerOverlay
        isOpen={isTrailerActive}
        lang={lang}
        sceneIndex={trailerSceneIndex}
        trailerCompleted={trailerCompleted}
        trailerMuted={trailerMuted}
        storiesAspectMode={storiesAspectMode}
        withSubtitles={trailerWithSubtitles}
        exportState={trailerExportState}
        fadeElRef={trailerFadeElRef}
        onToggleMute={handleToggleTrailerMute}
        onToggleSubtitles={setTrailerWithSubtitles}
        onStartRecord={(aspect, withSubs) =>
          handleStartTrailer(aspect, true, withSubs)
        }
        onCancelRecord={handleExitTrailerToWalk}
        onEnterCampus={handleExitTrailerToWalk}
        onReportBug={() => {
          handleExitTrailerToWalk();
          openLegalTab('feedback', 'bug');
        }}
      />

      {/* Screenshot Saved Toast */}
      {photoToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-md border border-emerald-400/40 bg-[rgba(11,18,34,0.95)] px-3.5 py-2 shadow-xl flex items-center gap-2 text-xs font-medium text-emerald-200">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            {isRu
              ? 'Снимок кампуса сохранён (PNG)'
              : isEn
                ? 'Campus snapshot saved (PNG)'
                : 'Акси шаҳрак захира шуд (PNG)'}
          </span>
        </div>
      )}

      {/* Executive Digital University Passport Modal */}
      {!isHudHidden && (
        <DigitalPassportModal
          isOpen={passportOpen}
          lang={lang}
          onJumpToLocation={handleJumpFromPassport}
          onClose={() => setPassportOpen(false)}
        />
      )}

      {/* Student E-Reception & Wall of Fame Modal */}
      {!isHudHidden && (
        <EReceptionModal
          isOpen={ereceptionOpen}
          lang={lang}
          onClose={() => setEReceptionOpen(false)}
        />
      )}

      {/* Technopark Startup Projects Showcase Modal */}
      {!isHudHidden && (
        <TechnoparkExpoModal
          projectId={expoProjectId}
          lang={lang}
          onSelectProject={setExpoProjectId}
          onTeleportToTechnopark={() =>
            handleTeleportLocation({
              id: 'technopark',
              buildingId: 'east_rotunda_hall',
              floor: 1,
              labelRu: 'Технопарк',
              labelTj: 'Технопарк',
              subRu: 'Выставка стартапов',
              subTj: 'Намоишгоҳи стартапҳо',
              siteX: 46,
              siteY: 0.9,
              siteZ: 15,
              yawRad: 0,
            })
          }
          onClose={() => setExpoProjectId(null)}
        />
      )}

      {/* Student Cafeteria Menu Terminal Modal */}
      {!isHudHidden && (
        <CafeteriaMenuModal
          isOpen={cafeteriaOpen}
          lang={lang}
          onClose={() => setCafeteriaOpen(false)}
        />
      )}

      {/* 3-Language Start Screen & Role Selector */}
      {!isHudHidden && (
        <WelcomeModal
          isOpen={showWelcome}
          lang={lang}
          withSubtitles={trailerWithSubtitles}
          onChangeWithSubtitles={setTrailerWithSubtitles}
          onChangeLang={setLang}
          onSelectStudent={handleSelectStudentMode}
          onSelectVipTour={handleStartVipTour}
          onStartTrailer={(withSubs) =>
            handleStartTrailer('9:16', false, withSubs)
          }
          onStartTrailerRecord={(aspect, withSubs) =>
            handleStartTrailer(aspect, true, withSubs)
          }
          onOpenLegal={() => openLegalTab('copyright', 'suggestion')}
          onReportBug={() => openLegalTab('feedback', 'bug')}
          onClose={() => {
            setShowWelcome(false);
            setTourMode('none');
            setNavigationMode('orbit');
          }}
        />
      )}

      {/* Legal Compliance, Copyright, Privacy, Terms & Bug/Feedback Modal */}
      {!isHudHidden && (
        <LegalFeedbackModal
          isOpen={legalModalOpen}
          initialTab={legalInitialTab}
          initialCategory={legalInitialCategory}
          lang={lang}
          onChangeLang={setLang}
          onClose={() => setLegalModalOpen(false)}
        />
      )}
    </div>
  );
}
