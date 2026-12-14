import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AUTO_TOUR_STOPS,
  CAMPUS_BUILDINGS,
  CAMPUS_TILT_RAD,
  localToLatLon,
  siteToWorld,
  siteVecToWorld,
  worldToSite,
} from '../data/campusData';
import { detectInsideBuildingAndFloor } from '../data/campusFloorPlans';
import {
  computeLiveRouteProgress,
  detectCampusZone,
} from '../data/campusNavigation';
import {
  buildCampusArchitecture,
  type CampusBuildArtifacts,
} from '../three/campusBuilders';
import {
  getWalkGroundHeight,
  resolveCameraSpringArm,
  resolveWalkCollision,
} from '../three/campusCollision';
import { updatePlayerStudentActor } from '../three/gtaActors';
import { TextureRegistry } from '../three/textures';
import { campusAudio } from '../services/campusAudio';
import type { TrailerVideoRecorder } from '../services/trailerRecorder';
import {
  CINEMA_TRAILER_SCENES,
  VIP_TOUR_STOPS,
} from '../data/campusExecutiveData';
import type {
  ActiveInteractPrompt,
  ActiveTourMode,
  AppLanguage,
  CampusRouteResult,
  CampusScheduleMode,
  DoorPlaqueInfo,
  ElevatorHudState,
  FloorSelection,
  LayerVisibility,
  NavigationMode,
  PlayerTelemetry,
  ProjectedLabel,
  RouteLiveProgress,
  TechnoparkProjectId,
  TerminalInfoModalData,
  VirtualInputState,
  WalkPerspective,
} from '../types/campus';

interface CampusViewportProps {
  lang: AppLanguage;
  timeOfDay: number;
  navigationMode: NavigationMode;
  walkPerspective?: WalkPerspective;
  autoTourActive: boolean;
  introFlyover?: boolean;
  tourMode?: ActiveTourMode;
  storiesAspectMode?: boolean;
  trailerNonce?: number;
  trailerFadeElRef?: React.RefObject<HTMLDivElement | null>;
  trailerRecorderRef?: React.MutableRefObject<TrailerVideoRecorder | null>;
  onTrailerRecordProgress?: (pct: number) => void;
  xrayMode: boolean;
  selectedFloor: FloorSelection;
  cutawayEnabled: boolean;
  walkTeleportTarget?: {
    siteX: number;
    siteY: number;
    siteZ: number;
    yawRad?: number;
    nonce: number;
  } | null;
  elevatorCommand?: {
    buildingId: string;
    targetFloor: number;
    nonce: number;
  } | null;
  interactPulse?: number;
  scheduleMode: CampusScheduleMode;
  bellRushActive: boolean;
  photoMode: boolean;
  layers: LayerVisibility;
  selectedBuildingId: string | null;
  activeRoute: CampusRouteResult | null;
  cameraCommand: {
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null;
  virtualInputRef?: React.MutableRefObject<VirtualInputState>;
  onSelectBuilding: (id: string | null) => void;
  onToggleWalkPerspective?: () => void;
  onDoorHoverChange?: (door: DoorPlaqueInfo | null) => void;
  onInteractPromptChange?: (prompt: ActiveInteractPrompt | null) => void;
  onElevatorStateChange?: (state: ElevatorHudState | null) => void;
  onRequestElevatorModal?: (state: ElevatorHudState) => void;
  onOpenTerminalModal?: (modal: TerminalInfoModalData) => void;
  onOpenEReception?: () => void;
  onOpenCafeteria?: () => void;
  onOpenProjectShowcase?: (projectId: TechnoparkProjectId) => void;
  onCameraTargetChange: (coords: { lat: number; lng: number }) => void;
  onTelemetryChange?: (telemetry: PlayerTelemetry) => void;
  onRouteProgressChange?: (progress: RouteLiveProgress | null) => void;
  onExitWalkMode?: () => void;
  onStopAutoTour?: () => void;
  onTourStopChange?: (stopIndex: number) => void;
  onTrailerSceneChange?: (sceneIndex: number) => void;
  onTrailerComplete?: () => void;
  onRegisterCapture?: (captureFn: (() => string | null) | null) => void;
}

// Pre-allocated scratch math objects (zero GC inside tick loop)
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _skyTopColor = new THREE.Color();
const _fogColor = new THREE.Color();
const _sunColor = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _sunDirNorm = new THREE.Vector3();
const _rimColor = new THREE.Color();
const _walkForward = new THREE.Vector3();
const _walkRight = new THREE.Vector3();
const _walkMove = new THREE.Vector3();
const _droneTargetVel = new THREE.Vector3();
const _orbitLookDir = new THREE.Vector3();
const _tourPos = new THREE.Vector3();
const _tourLook = new THREE.Vector3();
const _beadPos = new THREE.Vector3();
const _chevronPos = new THREE.Vector3();
const _chevronTan = new THREE.Vector3();
const _chevronLook = new THREE.Vector3();
const _centerNdc = new THREE.Vector2(0, 0);
const _wallRayDir = new THREE.Vector3();
const _wallRaycaster = new THREE.Raycaster();
const _walkPivotWorld = new THREE.Vector3();
const _storyPivotWorld = new THREE.Vector3();
const _storyDesWorld = new THREE.Vector3();
const _storyMidWorld = new THREE.Vector3();

const OVERVIEW_POS = siteVecToWorld(2, 138, 212);
const OVERVIEW_TARGET = siteVecToWorld(2, 4, -8);

interface LightingStateSnapshot {
  skyColor: THREE.Color;
  skyTopColor: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  sunPos: THREE.Vector3;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  envIntensity: number;
  windowEmissive: number;
  lampEmissive: number;
  plazaGlow: number;
  fogDensity: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  sunGlow: number;
}

interface LightingPresetSpec {
  skyHex: number;
  skyTopHex: number;
  sunHex: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimHex: number;
  rimIntensity: number;
  envIntensity: number;
  windowEmissive: number;
  lampEmissive: number;
  plazaGlow: number;
  fogDensity: number;
  exposure: number;
  bloomStrength: number;
  bloomThreshold: number;
  sunGlow: number;
}

interface SolarKeyframe extends LightingPresetSpec {
  hour: number;
}

const SOLAR_KEYFRAMES: SolarKeyframe[] = [
  {
    hour: 6.0,
    skyHex: 0xc29fa8,
    skyTopHex: 0x3b5998,
    sunHex: 0xffb37a,
    sunIntensity: 1.18,
    sunPos: [200, 30, 65],
    hemiSkyHex: 0x9cb8e8,
    hemiGroundHex: 0x5c4a3f,
    hemiIntensity: 0.62,
    rimHex: 0xfdba74,
    rimIntensity: 0.34,
    envIntensity: 0.52,
    windowEmissive: 0.35,
    lampEmissive: 1.0,
    plazaGlow: 45,
    fogDensity: 0.00088,
    exposure: 1.04,
    bloomStrength: 0.14,
    bloomThreshold: 0.94,
    sunGlow: 0.45,
  },
  {
    hour: 8.0,
    skyHex: 0xc2daf2,
    skyTopHex: 0x4f84c8,
    sunHex: 0xffdeb3,
    sunIntensity: 1.9,
    sunPos: [148, 68, 112],
    hemiSkyHex: 0x9ec5f0,
    hemiGroundHex: 0x85745b,
    hemiIntensity: 0.72,
    rimHex: 0x93c5fd,
    rimIntensity: 0.3,
    envIntensity: 0.78,
    windowEmissive: 0.0,
    lampEmissive: 0.08,
    plazaGlow: 0,
    fogDensity: 0.00088,
    exposure: 1.04,
    bloomStrength: 0.1,
    bloomThreshold: 0.96,
    sunGlow: 0.34,
  },
  {
    hour: 10.5,
    skyHex: 0xc8e0f6,
    skyTopHex: 0x4a86cd,
    sunHex: 0xffefd2,
    sunIntensity: 2.12,
    sunPos: [62, 140, 128],
    hemiSkyHex: 0x9ec5f0,
    hemiGroundHex: 0x85745b,
    hemiIntensity: 0.72,
    rimHex: 0x93c5fd,
    rimIntensity: 0.3,
    envIntensity: 0.78,
    windowEmissive: 0.0,
    lampEmissive: 0.04,
    plazaGlow: 0,
    fogDensity: 0.00085,
    exposure: 1.04,
    bloomStrength: 0.08,
    bloomThreshold: 0.97,
    sunGlow: 0.28,
  },
  {
    hour: 13.0,
    skyHex: 0xcce3f8,
    skyTopHex: 0x4682ca,
    sunHex: 0xfff3de,
    sunIntensity: 2.2,
    sunPos: [-48, 178, 86],
    hemiSkyHex: 0x9ec5f0,
    hemiGroundHex: 0x85745b,
    hemiIntensity: 0.74,
    rimHex: 0x93c5fd,
    rimIntensity: 0.28,
    envIntensity: 0.76,
    windowEmissive: 0.0,
    lampEmissive: 0.04,
    plazaGlow: 0,
    fogDensity: 0.00082,
    exposure: 1.03,
    bloomStrength: 0.06,
    bloomThreshold: 0.98,
    sunGlow: 0.24,
  },
  {
    hour: 16.0,
    skyHex: 0xd0e2f2,
    skyTopHex: 0x4d82c4,
    sunHex: 0xffe4ba,
    sunIntensity: 2.04,
    sunPos: [-138, 108, 118],
    hemiSkyHex: 0x9ec5f0,
    hemiGroundHex: 0x806c53,
    hemiIntensity: 0.7,
    rimHex: 0xfdba74,
    rimIntensity: 0.32,
    envIntensity: 0.75,
    windowEmissive: 0.0,
    lampEmissive: 0.08,
    plazaGlow: 0,
    fogDensity: 0.0009,
    exposure: 1.04,
    bloomStrength: 0.1,
    bloomThreshold: 0.95,
    sunGlow: 0.34,
  },
  {
    hour: 18.5,
    skyHex: 0xd98a6c,
    skyTopHex: 0x354775,
    sunHex: 0xff944d,
    sunIntensity: 1.85,
    sunPos: [-195, 48, 112],
    hemiSkyHex: 0xfdba74,
    hemiGroundHex: 0x3f2e3e,
    hemiIntensity: 0.68,
    rimHex: 0xfb923c,
    rimIntensity: 0.45,
    envIntensity: 0.58,
    windowEmissive: 0.72,
    lampEmissive: 1.7,
    plazaGlow: 95,
    fogDensity: 0.001,
    exposure: 1.05,
    bloomStrength: 0.24,
    bloomThreshold: 0.86,
    sunGlow: 0.54,
  },
  {
    hour: 20.0,
    skyHex: 0x16233d,
    skyTopHex: 0x070d1c,
    sunHex: 0x93b8e8,
    sunIntensity: 0.72,
    sunPos: [-150, 95, -40],
    hemiSkyHex: 0x26446e,
    hemiGroundHex: 0x111827,
    hemiIntensity: 0.5,
    rimHex: 0x60a5fa,
    rimIntensity: 0.3,
    envIntensity: 0.28,
    windowEmissive: 1.35,
    lampEmissive: 2.5,
    plazaGlow: 210,
    fogDensity: 0.00118,
    exposure: 1.03,
    bloomStrength: 0.34,
    bloomThreshold: 0.78,
    sunGlow: 0.1,
  },
  {
    hour: 22.0,
    skyHex: 0x0b1528,
    skyTopHex: 0x040814,
    sunHex: 0x8bb4e8,
    sunIntensity: 0.56,
    sunPos: [-90, 145, -110],
    hemiSkyHex: 0x1e3a5f,
    hemiGroundHex: 0x0f172a,
    hemiIntensity: 0.48,
    rimHex: 0x60a5fa,
    rimIntensity: 0.28,
    envIntensity: 0.22,
    windowEmissive: 1.48,
    lampEmissive: 2.85,
    plazaGlow: 245,
    fogDensity: 0.00124,
    exposure: 1.02,
    bloomStrength: 0.38,
    bloomThreshold: 0.76,
    sunGlow: 0.06,
  },
  {
    hour: 24.0,
    skyHex: 0x091122,
    skyTopHex: 0x030610,
    sunHex: 0x82ace0,
    sunIntensity: 0.52,
    sunPos: [30, 155, -120],
    hemiSkyHex: 0x1a3355,
    hemiGroundHex: 0x0c1322,
    hemiIntensity: 0.46,
    rimHex: 0x60a5fa,
    rimIntensity: 0.26,
    envIntensity: 0.2,
    windowEmissive: 1.48,
    lampEmissive: 2.85,
    plazaGlow: 245,
    fogDensity: 0.00125,
    exposure: 1.02,
    bloomStrength: 0.38,
    bloomThreshold: 0.76,
    sunGlow: 0.05,
  },
];

function createSnapshotFromPreset(preset: LightingPresetSpec): LightingStateSnapshot {
  return {
    skyColor: new THREE.Color(preset.skyHex),
    skyTopColor: new THREE.Color(preset.skyTopHex),
    sunColor: new THREE.Color(preset.sunHex),
    sunIntensity: preset.sunIntensity,
    sunPos: new THREE.Vector3(...preset.sunPos),
    hemiSky: new THREE.Color(preset.hemiSkyHex),
    hemiGround: new THREE.Color(preset.hemiGroundHex),
    hemiIntensity: preset.hemiIntensity,
    rimColor: new THREE.Color(preset.rimHex),
    rimIntensity: preset.rimIntensity,
    envIntensity: preset.envIntensity,
    windowEmissive: preset.windowEmissive,
    lampEmissive: preset.lampEmissive,
    plazaGlow: preset.plazaGlow,
    fogDensity: preset.fogDensity,
    exposure: preset.exposure,
    bloomStrength: preset.bloomStrength,
    bloomThreshold: preset.bloomThreshold,
    sunGlow: preset.sunGlow,
  };
}

function evaluateSolarLighting(
  hours: number,
  xrayActive: boolean,
  out: LightingStateSnapshot
): void {
  const h = Math.max(6, Math.min(24, hours));
  let a = SOLAR_KEYFRAMES[0];
  let b = SOLAR_KEYFRAMES[SOLAR_KEYFRAMES.length - 1];
  for (let i = 0; i < SOLAR_KEYFRAMES.length - 1; i++) {
    if (h >= SOLAR_KEYFRAMES[i].hour && h <= SOLAR_KEYFRAMES[i + 1].hour) {
      a = SOLAR_KEYFRAMES[i];
      b = SOLAR_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, b.hour - a.hour);
  const t = Math.max(0, Math.min(1, (h - a.hour) / span));

  _skyColor.setHex(a.skyHex);
  _skyTopColor.setHex(b.skyHex);
  out.skyColor.copy(_skyColor).lerp(_skyTopColor, t);

  _skyColor.setHex(a.skyTopHex);
  _skyTopColor.setHex(b.skyTopHex);
  out.skyTopColor.copy(_skyColor).lerp(_skyTopColor, t);

  _sunColor.setHex(a.sunHex);
  _rimColor.setHex(b.sunHex);
  out.sunColor.copy(_sunColor).lerp(_rimColor, t);

  _hemiSky.setHex(a.hemiSkyHex);
  _hemiGround.setHex(b.hemiSkyHex);
  out.hemiSky.copy(_hemiSky).lerp(_hemiGround, t);

  _hemiSky.setHex(a.hemiGroundHex);
  _hemiGround.setHex(b.hemiGroundHex);
  out.hemiGround.copy(_hemiSky).lerp(_hemiGround, t);

  _sunColor.setHex(a.rimHex);
  _rimColor.setHex(b.rimHex);
  out.rimColor.copy(_sunColor).lerp(_rimColor, t);

  out.sunPos.set(
    THREE.MathUtils.lerp(a.sunPos[0], b.sunPos[0], t),
    THREE.MathUtils.lerp(a.sunPos[1], b.sunPos[1], t),
    THREE.MathUtils.lerp(a.sunPos[2], b.sunPos[2], t)
  );
  out.sunIntensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
  out.rimIntensity = THREE.MathUtils.lerp(a.rimIntensity, b.rimIntensity, t);
  out.envIntensity = THREE.MathUtils.lerp(a.envIntensity, b.envIntensity, t);
  out.windowEmissive = THREE.MathUtils.lerp(a.windowEmissive, b.windowEmissive, t);
  out.lampEmissive = THREE.MathUtils.lerp(a.lampEmissive, b.lampEmissive, t);
  out.plazaGlow = THREE.MathUtils.lerp(a.plazaGlow, b.plazaGlow, t);
  out.fogDensity = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, t);
  out.exposure = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
  out.bloomStrength = THREE.MathUtils.lerp(a.bloomStrength, b.bloomStrength, t);
  out.bloomThreshold = THREE.MathUtils.lerp(a.bloomThreshold, b.bloomThreshold, t);
  out.sunGlow = THREE.MathUtils.lerp(a.sunGlow, b.sunGlow, t);

  if (xrayActive) {
    _skyColor.setHex(0x061326);
    _skyTopColor.setHex(0x020712);
    out.skyColor.lerp(_skyColor, 0.72);
    out.skyTopColor.lerp(_skyTopColor, 0.75);
    out.sunIntensity *= 0.55;
    out.hemiIntensity *= 0.65;
    out.envIntensity *= 0.5;
    out.bloomStrength = Math.max(out.bloomStrength, 0.28);
    out.bloomThreshold = Math.min(out.bloomThreshold, 0.8);
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const CampusViewport: React.FC<CampusViewportProps> = ({
  lang,
  timeOfDay,
  navigationMode,
  walkPerspective = 'first',
  autoTourActive,
  introFlyover = false,
  tourMode = 'none',
  storiesAspectMode = false,
  trailerNonce = 0,
  trailerFadeElRef,
  trailerRecorderRef,
  onTrailerRecordProgress,
  xrayMode,
  selectedFloor,
  cutawayEnabled,
  walkTeleportTarget,
  elevatorCommand,
  interactPulse,
  scheduleMode,
  bellRushActive,
  photoMode,
  layers,
  selectedBuildingId,
  activeRoute,
  cameraCommand,
  virtualInputRef,
  onSelectBuilding,
  onToggleWalkPerspective,
  onDoorHoverChange,
  onInteractPromptChange,
  onElevatorStateChange,
  onRequestElevatorModal,
  onOpenTerminalModal,
  onOpenEReception,
  onOpenCafeteria,
  onOpenProjectShowcase,
  onCameraTargetChange,
  onTelemetryChange,
  onRouteProgressChange,
  onExitWalkMode,
  onStopAutoTour,
  onTourStopChange,
  onTrailerSceneChange,
  onTrailerComplete,
  onRegisterCapture,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs so React UI updates never re-initialize the WebGL canvas
  const langRef = useRef<AppLanguage>(lang);
  const timeOfDayRef = useRef<number>(timeOfDay);
  const navModeRef = useRef<NavigationMode>(navigationMode);
  const walkPerspectiveRef = useRef<WalkPerspective>(walkPerspective);
  const autoTourRef = useRef<boolean>(autoTourActive);
  const introFlyoverRef = useRef<boolean>(introFlyover);
  const tourModeRef = useRef<ActiveTourMode>(tourMode);
  const trailerFadeDomRef = useRef(trailerFadeElRef);
  const trailerRecorderDomRef = useRef(trailerRecorderRef);
  const onTrailerRecordProgressRef = useRef(onTrailerRecordProgress);
  const xrayRef = useRef<boolean>(xrayMode);
  const selectedFloorRef = useRef<FloorSelection>(selectedFloor);
  const cutawayRef = useRef<boolean>(cutawayEnabled);
  const scheduleModeRef = useRef<CampusScheduleMode>(scheduleMode);
  const bellRushRef = useRef<boolean>(bellRushActive);
  const layersRef = useRef<LayerVisibility>(layers);
  const selectedIdRef = useRef<string | null>(selectedBuildingId);
  const activeRouteRef = useRef<CampusRouteResult | null>(activeRoute);
  const onSelectRef = useRef(onSelectBuilding);
  const onToggleWalkPerspectiveRef = useRef(onToggleWalkPerspective);
  const onDoorHoverRef = useRef(onDoorHoverChange);
  const onInteractPromptRef = useRef(onInteractPromptChange);
  const onElevatorStateRef = useRef(onElevatorStateChange);
  const onRequestElevatorModalRef = useRef(onRequestElevatorModal);
  const onOpenTerminalModalRef = useRef(onOpenTerminalModal);
  const onOpenEReceptionRef = useRef(onOpenEReception);
  const onOpenCafeteriaRef = useRef(onOpenCafeteria);
  const onOpenProjectShowcaseRef = useRef(onOpenProjectShowcase);
  const onTargetChangeRef = useRef(onCameraTargetChange);
  const onTelemetryRef = useRef(onTelemetryChange);
  const onRouteProgressRef = useRef(onRouteProgressChange);
  const onExitWalkRef = useRef(onExitWalkMode);
  const onStopAutoTourRef = useRef(onStopAutoTour);
  const onTourStopChangeRef = useRef(onTourStopChange);
  const onTrailerSceneChangeRef = useRef(onTrailerSceneChange);
  const onTrailerCompleteRef = useRef(onTrailerComplete);
  const onRegisterCaptureRef = useRef(onRegisterCapture);

  langRef.current = lang;
  timeOfDayRef.current = timeOfDay;
  navModeRef.current = navigationMode;
  walkPerspectiveRef.current = walkPerspective;
  autoTourRef.current = autoTourActive;
  introFlyoverRef.current = introFlyover;
  tourModeRef.current = tourMode;
  trailerFadeDomRef.current = trailerFadeElRef;
  trailerRecorderDomRef.current = trailerRecorderRef;
  onTrailerRecordProgressRef.current = onTrailerRecordProgress;
  xrayRef.current = xrayMode;
  selectedFloorRef.current = selectedFloor;
  cutawayRef.current = cutawayEnabled;
  scheduleModeRef.current = scheduleMode;
  bellRushRef.current = bellRushActive;
  layersRef.current = layers;
  selectedIdRef.current = selectedBuildingId;
  activeRouteRef.current = activeRoute;
  onSelectRef.current = onSelectBuilding;
  onToggleWalkPerspectiveRef.current = onToggleWalkPerspective;
  onDoorHoverRef.current = onDoorHoverChange;
  onInteractPromptRef.current = onInteractPromptChange;
  onElevatorStateRef.current = onElevatorStateChange;
  onRequestElevatorModalRef.current = onRequestElevatorModal;
  onOpenTerminalModalRef.current = onOpenTerminalModal;
  onOpenEReceptionRef.current = onOpenEReception;
  onOpenCafeteriaRef.current = onOpenCafeteria;
  onOpenProjectShowcaseRef.current = onOpenProjectShowcase;
  onTargetChangeRef.current = onCameraTargetChange;
  onTelemetryRef.current = onTelemetryChange;
  onRouteProgressRef.current = onRouteProgressChange;
  onExitWalkRef.current = onExitWalkMode;
  onStopAutoTourRef.current = onStopAutoTour;
  onTourStopChangeRef.current = onTourStopChange;
  onTrailerSceneChangeRef.current = onTrailerSceneChange;
  onTrailerCompleteRef.current = onTrailerComplete;
  onRegisterCaptureRef.current = onRegisterCapture;

  const flyStateRef = useRef<{
    active: boolean;
    position: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    position: OVERVIEW_POS,
    target: OVERVIEW_TARGET,
  });

  const visibilitySyncRef = useRef<(() => void) | null>(null);
  const walkModeSyncRef = useRef<((mode: NavigationMode) => void) | null>(null);
  const walkTeleportFnRef = useRef<((target: { siteX: number; siteY: number; siteZ: number; yawRad?: number }) => void) | null>(null);
  const elevatorCommandFnRef = useRef<((cmd: { buildingId: string; targetFloor: number }) => void) | null>(null);
  const triggerInteractFnRef = useRef<(() => void) | null>(null);
  const tourResetRef = useRef<(() => void) | null>(null);
  const routeSyncRef = useRef<((route: CampusRouteResult | null) => void) | null>(null);
  const xraySyncRef = useRef<((enabled: boolean) => void) | null>(null);
  const floorCutawaySyncRef = useRef<((fl: FloorSelection, cut: boolean) => void) | null>(null);

  useEffect(() => {
    if (autoTourActive || tourMode !== 'none') {
      flyStateRef.current.active = false;
      tourResetRef.current?.();
    } else {
      xraySyncRef.current?.(xrayMode);
      floorCutawaySyncRef.current?.(selectedFloor, cutawayEnabled);
    }
  }, [autoTourActive, tourMode, trailerNonce, xrayMode, selectedFloor, cutawayEnabled]);

  useEffect(() => {
    if (!cameraCommand) return;
    flyStateRef.current = {
      active: true,
      position: cameraCommand.position,
      target: cameraCommand.target,
    };
  }, [cameraCommand]);

  useEffect(() => {
    visibilitySyncRef.current?.();
  }, [layers, selectedBuildingId]);

  useEffect(() => {
    routeSyncRef.current?.(activeRoute);
  }, [activeRoute]);

  useEffect(() => {
    xraySyncRef.current?.(xrayMode);
  }, [xrayMode]);

  useEffect(() => {
    floorCutawaySyncRef.current?.(selectedFloor, cutawayEnabled);
  }, [selectedFloor, cutawayEnabled]);

  useEffect(() => {
    walkModeSyncRef.current?.(navigationMode);
  }, [navigationMode]);

  useEffect(() => {
    if (!walkTeleportTarget) return;
    walkTeleportFnRef.current?.(walkTeleportTarget);
  }, [walkTeleportTarget]);

  useEffect(() => {
    if (!elevatorCommand) return;
    elevatorCommandFnRef.current?.(elevatorCommand);
  }, [elevatorCommand]);

  useEffect(() => {
    if (!interactPulse) return;
    triggerInteractFnRef.current?.();
  }, [interactPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isMobileGpu =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900);
    const maxAllowedDpr = isMobileGpu ? 1.25 : 1.5;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const initialPreset = SOLAR_KEYFRAMES[2];
    const currentLighting = createSnapshotFromPreset(initialPreset);
    const targetLighting = createSnapshotFromPreset(initialPreset);
    evaluateSolarLighting(timeOfDayRef.current, xrayRef.current, currentLighting);
    evaluateSolarLighting(timeOfDayRef.current, xrayRef.current, targetLighting);

    scene.background = currentLighting.skyColor.clone();
    scene.fog = new THREE.FogExp2(
      currentLighting.skyColor.getHex(),
      currentLighting.fogDensity
    );

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.18, 2200);
    camera.position.set(...OVERVIEW_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isMobileGpu,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : Math.min(Math.max(window.devicePixelRatio || 1, 1), maxAllowedDpr)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = currentLighting.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      handleContextRestored
    );

    // Procedural Studio PMREM Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envMap = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envMap;
    scene.environmentIntensity = currentLighting.envIntensity;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textureRegistry = new TextureRegistry();

    // Procedural Atmospheric Sky Dome
    const skyUniforms = {
      uTopColor: { value: currentLighting.skyTopColor.clone() },
      uHorizonColor: { value: currentLighting.skyColor.clone() },
      uSunColor: { value: currentLighting.sunColor.clone() },
      uSunDir: {
        value: currentLighting.sunPos.clone().normalize(),
      },
      uSunGlow: { value: currentLighting.sunGlow },
    };
    const skyDomeGeo = new THREE.SphereGeometry(1050, 32, 16);
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunGlow;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y * 1.45, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunAmt, 14.0) * (0.28 * uSunGlow);
          col += uSunColor * pow(sunAmt, 140.0) * (0.65 * uSunGlow);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDomeMesh.frustumCulled = false;
    scene.add(skyDomeMesh);

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      currentLighting.hemiSky.getHex(),
      currentLighting.hemiGround.getHex(),
      currentLighting.hemiIntensity
    );
    hemiLight.position.set(0, 120, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      currentLighting.sunColor.getHex(),
      currentLighting.sunIntensity
    );
    sunLight.position.copy(currentLighting.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isMobileGpu ? 512 : 1024, isMobileGpu ? 512 : 1024);
    sunLight.shadow.camera.near = 20;
    sunLight.shadow.camera.far = 480;
    sunLight.shadow.camera.left = -165;
    sunLight.shadow.camera.right = 165;
    sunLight.shadow.camera.top = 165;
    sunLight.shadow.camera.bottom = -165;
    sunLight.shadow.radius = 2.4;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(
      currentLighting.rimColor.getHex(),
      currentLighting.rimIntensity
    );
    rimLight.position.set(-140, 80, -180);
    scene.add(rimLight);

    // Nighttime real lighting rig (plazas, lampposts, fountain LEDs & stadium floodlights)
    // All secondary lights use castShadow = false to keep GPU/WebGL performance snappy
    const rectorateNightLight = new THREE.PointLight(0xffb74d, 0, 105, 1.5);
    rectorateNightLight.position.set(...siteVecToWorld(-74, 18, 48));
    scene.add(rectorateNightLight);

    const b5NightLight = new THREE.PointLight(0xffcf70, 0, 105, 1.5);
    b5NightLight.position.set(...siteVecToWorld(42, 18, -74));
    scene.add(b5NightLight);

    const steleNightLight = new THREE.PointLight(0xffd27d, 0, 85, 1.5);
    steleNightLight.position.set(...siteVecToWorld(162, 14, 117.5));
    scene.add(steleNightLight);

    const campusLamppostLights: THREE.PointLight[] = [
      new THREE.PointLight(0xffbe5c, 0, 52, 1.7),
      new THREE.PointLight(0xffbe5c, 0, 52, 1.7),
      new THREE.PointLight(0xffbe5c, 0, 54, 1.7),
      new THREE.PointLight(0xffbe5c, 0, 54, 1.7),
      new THREE.PointLight(0xffbe5c, 0, 54, 1.7),
    ];
    const lampLightCoords: Array<[number, number, number]> = [
      [-76, 8, 86],   // Main Gate Entrance
      [11, 8, 72],    // Promenade South
      [11, 8, 36],    // Promenade North
      [56, 8, 12],    // East Plaza (Technopark & Library)
      [40, 8, -42],   // Building 2 Courtyard
    ];
    campusLamppostLights.forEach((lt, idx) => {
      lt.position.set(...siteVecToWorld(...lampLightCoords[idx]));
      scene.add(lt);
    });

    // Fountain Underwater Cyan LED Accent Lights
    const fountainLedLight = new THREE.PointLight(0x38bdf8, 0, 44, 1.6);
    fountainLedLight.position.set(...siteVecToWorld(-94, 3.2, 44));
    scene.add(fountainLedLight);

    // Stadium Floodlights (2 high crisp-white pools illuminating the sunken pitch)
    const stadiumFloodLights: THREE.PointLight[] = [
      new THREE.PointLight(0xe0f2fe, 0, 88, 1.4),
      new THREE.PointLight(0xe0f2fe, 0, 88, 1.4),
    ];
    stadiumFloodLights[0].position.set(...siteVecToWorld(-14, 17, -24));
    stadiumFloodLights[1].position.set(...siteVecToWorld(18, 17, 4));
    stadiumFloodLights.forEach((lt) => scene.add(lt));

    // Hero Campus + 17th Microdistrict Architectural Reconstruction
    const campusArtifacts: CampusBuildArtifacts = buildCampusArchitecture(
      textureRegistry,
      maxAnisotropy,
      isSoftwareGl
    );
    scene.add(campusArtifacts.campusRoot);

    xraySyncRef.current = (enabled: boolean) => {
      campusArtifacts.setXrayMode(enabled);
      const isWalk = navModeRef.current === 'walk';
      const [csx, csz] = worldToSite(camera.position.x, camera.position.z);
      const inside = isWalk ? detectInsideBuildingAndFloor(csx, csz, camera.position.y) : null;
      campusArtifacts.updateDynamicCulling(
        csx,
        csz,
        inside?.buildingId ?? null,
        inside?.floor ?? null,
        selectedFloorRef.current,
        cutawayRef.current,
        enabled,
        isWalk
      );
    };
    campusArtifacts.setXrayMode(xrayRef.current);

    floorCutawaySyncRef.current = (fl: FloorSelection, cut: boolean) => {
      campusArtifacts.setFloorCutaway(fl, cut);
      const isWalk = navModeRef.current === 'walk';
      const [csx, csz] = worldToSite(camera.position.x, camera.position.z);
      const inside = isWalk ? detectInsideBuildingAndFloor(csx, csz, camera.position.y) : null;
      campusArtifacts.updateDynamicCulling(
        csx,
        csz,
        inside?.buildingId ?? null,
        inside?.floor ?? null,
        fl,
        cut,
        xrayRef.current,
        isWalk
      );
    };
    campusArtifacts.setFloorCutaway(selectedFloorRef.current, cutawayRef.current);
    campusArtifacts.updateDynamicCulling(
      0,
      0,
      null,
      null,
      selectedFloorRef.current,
      cutawayRef.current,
      xrayRef.current,
      navModeRef.current === 'walk'
    );

    // Interactive 3D Campus Navigation Path, Glowing Chevrons & Breadcrumb Beads
    const wallFadeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.72,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    const occludedWallRestore: Array<{
      mesh: THREE.Mesh;
      origMat: THREE.Material | THREE.Material[];
    }> = [];
    const applyCameraWallOcclusion = (
      focusWorld: THREE.Vector3,
      camWorld: THREE.Vector3,
      pullCameraForward: boolean
    ) => {
      _wallRayDir.subVectors(camWorld, focusWorld);
      const rayDist = _wallRayDir.length();
      if (rayDist < 0.35) return;
      _wallRayDir.divideScalar(rayDist);
      _wallRaycaster.set(focusWorld, _wallRayDir);
      _wallRaycaster.near = 0.2;
      _wallRaycaster.far = Math.max(0.25, rayDist - 0.1);
      const hits = _wallRaycaster.intersectObjects(
        campusArtifacts.wallOcclusionMeshes,
        false
      );
      if (hits.length === 0) return;

      let closestVisibleHitDist = rayDist;
      for (let hi = 0; hi < hits.length; hi++) {
        const hit = hits[hi];
        const m = hit.object as THREE.Mesh;
        if (!m.visible) continue;
        let treeVis = true;
        let cur: THREE.Object3D | null = m;
        while (cur) {
          if (!cur.visible) {
            treeVis = false;
            break;
          }
          cur = cur.parent;
        }
        if (!treeVis) continue;
        if (hit.distance < closestVisibleHitDist) {
          closestVisibleHitDist = hit.distance;
        }
        if (m.material !== wallFadeMat) {
          occludedWallRestore.push({ mesh: m, origMat: m.material });
          m.material = wallFadeMat;
        }
      }

      if (pullCameraForward && closestVisibleHitDist < rayDist - 0.15) {
        const safeDist = Math.max(0.55, closestVisibleHitDist - 0.24);
        camWorld.copy(focusWorld).addScaledVector(_wallRayDir, safeDist);
      }
    };

    const routeGroup = new THREE.Group();
    routeGroup.name = 'campus-3d-route';
    scene.add(routeGroup);

    let routeCurve: THREE.CatmullRomCurve3 | null = null;
    const routeBeads: THREE.Mesh[] = [];
    const routeChevrons: THREE.Mesh[] = [];
    let routeStartBeacon: THREE.Mesh | null = null;
    let routeEndBeacon: THREE.Mesh | null = null;
    const routeDisposableGeos: THREE.BufferGeometry[] = [];
    const routeDisposableMats: THREE.Material[] = [];

    const clearActiveRouteMeshes = () => {
      while (routeGroup.children.length > 0) {
        routeGroup.remove(routeGroup.children[0]);
      }
      for (const g of routeDisposableGeos) g.dispose();
      for (const m of routeDisposableMats) m.dispose();
      routeDisposableGeos.length = 0;
      routeDisposableMats.length = 0;
      routeBeads.length = 0;
      routeChevrons.length = 0;
      routeCurve = null;
      routeStartBeacon = null;
      routeEndBeacon = null;
    };

    const rebuildRouteMeshes = (route: CampusRouteResult | null) => {
      clearActiveRouteMeshes();
      if (!route || route.pointsSite.length < 2) {
        onRouteProgressRef.current?.(null);
        return;
      }

      const worldPts: THREE.Vector3[] = [];
      if (route.indoorPointsSite && route.indoorPointsSite.length >= 2) {
        for (let i = 0; i < route.indoorPointsSite.length; i++) {
          const [sx, sy, sz] = route.indoorPointsSite[i];
          const [wx, wz] = siteToWorld(sx, sz);
          worldPts.push(new THREE.Vector3(wx, Math.max(0.32, sy + 0.12), wz));
        }
      } else {
        for (let i = 0; i < route.pointsSite.length; i++) {
          const [sx, sz] = route.pointsSite[i];
          const gy = getWalkGroundHeight(campusArtifacts.spatial, sx, sz);
          const [wx, wz] = siteToWorld(sx, sz);
          worldPts.push(new THREE.Vector3(wx, Math.max(0.32, gy + 0.32), wz));
        }
      }

      routeCurve = new THREE.CatmullRomCurve3(worldPts, false, 'catmullrom', 0.16);

      const tubeGeo = new THREE.TubeGeometry(routeCurve, 96, 0.28, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0ea5e9),
        emissiveIntensity: 1.65,
        roughness: 0.2,
        transparent: true,
        opacity: 0.9,
      });
      routeDisposableGeos.push(tubeGeo);
      routeDisposableMats.push(tubeMat);
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      routeGroup.add(tubeMesh);

      // Soft outer halo ribbon beneath tube
      const haloGeo = new THREE.TubeGeometry(routeCurve, 72, 0.56, 8, false);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      });
      routeDisposableGeos.push(haloGeo);
      routeDisposableMats.push(haloMat);
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      routeGroup.add(haloMesh);

      // Animated glowing breadcrumb spheres traveling along route
      const beadGeo = new THREE.SphereGeometry(0.4, 12, 12);
      const beadMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      routeDisposableGeos.push(beadGeo);
      routeDisposableMats.push(beadMat);

      const beadCount = Math.max(6, Math.min(18, Math.round(route.distanceMeters / 16)));
      for (let i = 0; i < beadCount; i++) {
        const bead = new THREE.Mesh(beadGeo, beadMat);
        routeGroup.add(bead);
        routeBeads.push(bead);
      }

      // Directional 3D Ground Chevrons pointing along the route toward destination
      const chevShape = new THREE.Shape();
      chevShape.moveTo(0, 0.9);
      chevShape.lineTo(0.72, -0.35);
      chevShape.lineTo(0.32, -0.35);
      chevShape.lineTo(0, 0.25);
      chevShape.lineTo(-0.32, -0.35);
      chevShape.lineTo(-0.72, -0.35);
      chevShape.closePath();
      const chevGeo = new THREE.ExtrudeGeometry(chevShape, {
        depth: 0.12,
        bevelEnabled: false,
      });
      chevGeo.rotateX(Math.PI * 0.5);
      const chevMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x38bdf8),
        emissiveIntensity: 2.0,
        roughness: 0.2,
      });
      routeDisposableGeos.push(chevGeo);
      routeDisposableMats.push(chevMat);

      const chevCount = Math.max(6, Math.min(16, Math.round(route.distanceMeters / 18)));
      for (let i = 0; i < chevCount; i++) {
        const chev = new THREE.Mesh(chevGeo, chevMat);
        routeGroup.add(chev);
        routeChevrons.push(chev);
      }

      // Start (emerald) & Destination (amber) beacons
      const startGeo = new THREE.RingGeometry(1.1, 1.75, 28);
      startGeo.rotateX(-Math.PI * 0.5);
      const startMat = new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      routeDisposableGeos.push(startGeo);
      routeDisposableMats.push(startMat);
      routeStartBeacon = new THREE.Mesh(startGeo, startMat);
      routeStartBeacon.position.copy(worldPts[0]);
      routeStartBeacon.position.y += 0.08;
      routeGroup.add(routeStartBeacon);

      const endGeo = new THREE.RingGeometry(1.5, 2.35, 32);
      endGeo.rotateX(-Math.PI * 0.5);
      const endMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      routeDisposableGeos.push(endGeo);
      routeDisposableMats.push(endMat);
      routeEndBeacon = new THREE.Mesh(endGeo, endMat);
      routeEndBeacon.position.copy(worldPts[worldPts.length - 1]);
      routeEndBeacon.position.y += 0.08;
      routeGroup.add(routeEndBeacon);
    };

    routeSyncRef.current = rebuildRouteMeshes;
    rebuildRouteMeshes(activeRouteRef.current);

    // Selection Highlight Ring on the Ground
    const ringGeo = new THREE.RingGeometry(16, 18.5, 48);
    ringGeo.rotateX(-Math.PI * 0.5);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.position.y = 0.28;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const syncVisibilityAndSelection = () => {
      const selId = selectedIdRef.current;
      if (selId) {
        const meta = CAMPUS_BUILDINGS.find((b) => b.id === selId);
        if (meta) {
          selectionRing.position.set(meta.localPos[0], 0.34, meta.localPos[1]);
          selectionRing.visible = true;
        }
      } else {
        selectionRing.visible = false;
      }
    };
    visibilitySyncRef.current = syncVisibilityAndSelection;
    syncVisibilityAndSelection();

    // Single-pass ACESFilmicToneMapping renderer (direct render without multi-pass composer for locked 60 FPS)

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minDistance = 12;
    controls.maxDistance = 480;
    controls.update();

    controls.addEventListener('start', () => {
      flyStateRef.current.active = false;
      if (autoTourRef.current) {
        onStopAutoTourRef.current?.();
      }
    });

    // Cinematic Auto-Tour & VIP Delegation CatmullRomCurve3 Spline Paths + 5-Scene Trailer
    const tourPosCurve = new THREE.CatmullRomCurve3(
      AUTO_TOUR_STOPS.map((s) => new THREE.Vector3(...s.position)),
      true,
      'catmullrom',
      0.45
    );
    const tourLookCurve = new THREE.CatmullRomCurve3(
      AUTO_TOUR_STOPS.map((s) => new THREE.Vector3(...s.target)),
      true,
      'catmullrom',
      0.45
    );
    const vipPosCurve = new THREE.CatmullRomCurve3(
      VIP_TOUR_STOPS.map((s) => new THREE.Vector3(...s.position)),
      true,
      'catmullrom',
      0.4
    );
    const vipLookCurve = new THREE.CatmullRomCurve3(
      VIP_TOUR_STOPS.map((s) => new THREE.Vector3(...s.target)),
      true,
      'catmullrom',
      0.4
    );
    const TOUR_DURATION_SEC = 42;
    const VIP_TOUR_DURATION_SEC = 56;
    const TOTAL_TRAILER_SEC = CINEMA_TRAILER_SCENES.reduce(
      (sum, sc) => sum + sc.durationSec,
      0
    );
    let tourElapsed = 0;
    let trailerElapsed = 0;
    let trailerCompletedEmitted = false;
    let lastEmittedStopIdx = -1;
    let lastEmittedTrailerScene = -1;
    let lastTrailerBeatKey = '';
    let activeInspectKey = '';
    let trailerElevStartIdx = -1;
    let trailerWalkActorPos: [number, number, number] | null = null;
    const firedStorySfxKeys = new Set<string>();

    tourResetRef.current = () => {
      tourElapsed = 0;
      trailerElapsed = 0;
      trailerCompletedEmitted = false;
      lastEmittedStopIdx = 0;
      lastEmittedTrailerScene = -1;
      lastTrailerBeatKey = '';
      activeInspectKey = '';
      trailerElevStartIdx = -1;
      trailerWalkActorPos = null;
      firedStorySfxKeys.clear();
      onTourStopChangeRef.current?.(0);
      onTrailerSceneChangeRef.current?.(0);
      if (trailerFadeDomRef.current?.current) {
        trailerFadeDomRef.current.current.style.opacity = '0';
      }
      if (tourModeRef.current === 'trailer') {
        const s0 = CINEMA_TRAILER_SCENES[0];
        camera.position.set(...s0.startPos);
        controls.target.set(...s0.startTarget);
        controls.enabled = false;
        camera.up.set(0, 1, 0);
        camera.lookAt(controls.target);
        campusArtifacts.playerAvatar.setDetectiveMode(true);
        campusArtifacts.playerAvatar.group.visible = true;
        if (s0.studentWalkPath && s0.studentWalkPath.length > 0) {
          campusArtifacts.playerAvatar.group.position.set(...s0.studentWalkPath[0]);
        }
        campusArtifacts.setXrayMode(false);
        campusArtifacts.setFloorCutaway('all', false);
        campusArtifacts.storyCast.setActive(true);
        const rectElev = campusArtifacts.elevators.find((e) => e.buildingId === 'rectorate');
        if (rectElev) {
          rectElev.currentFloor = 1;
          rectElev.targetFloor = 1;
          rectElev.cabinY = rectElev.floorHeights[0];
          rectElev.cabinGroup.position.y = rectElev.cabinY;
          rectElev.moving = false;
          rectElev.cabinLedMat.emissiveIntensity = 0.95;
          rectElev.sosGlowMat.color.setHex(0xef4444);
          if (rectElev.floorDisplayMat.map !== rectElev.floorDisplayTextures['1']) {
            rectElev.floorDisplayMat.map = rectElev.floorDisplayTextures['1'];
            rectElev.floorDisplayMat.needsUpdate = true;
          }
          if (rectElev.doors[0]) {
            rectElev.doors[0].openRatio = 1;
            rectElev.doors[0].leftLeaf.position.x = rectElev.doors[0].closedLeftX - 0.78;
            rectElev.doors[0].rightLeaf.position.x = rectElev.doors[0].closedRightX + 0.78;
          }
          for (let di = 1; di < rectElev.doors.length; di++) {
            const sl = rectElev.doors[di];
            sl.openRatio = 0;
            sl.leftLeaf.position.x = sl.closedLeftX;
            sl.rightLeaf.position.x = sl.closedRightX;
          }
        }
      } else {
        campusArtifacts.playerAvatar.setDetectiveMode(false);
        campusArtifacts.storyCast.setActive(false);
        campusArtifacts.setXrayMode(xrayRef.current);
        campusArtifacts.setFloorCutaway(selectedFloorRef.current, cutawayRef.current);
      }
    };

    // First/Third-Person GTA Student Walk & FPV Drone Flight Mode State
    const pressedKeys = new Set<string>();
    let walkYaw = CAMPUS_TILT_RAD;
    let walkPitch = -0.1;
    let walkFeetY = 0.24;
    let walkVelY = 0;
    let walkHeightOffset = 0;
    let playerSiteX = -65.5;
    let playerSiteZ = 42.0;
    let playerFacingYaw = CAMPUS_TILT_RAD + Math.PI;
    let currentChaseArm = 3.55;
    let walkBobPhase = 0;
    let walkBobAmp = 0;
    let droneYaw = CAMPUS_TILT_RAD - 0.35;
    let dronePitch = -0.22;
    let droneBank = 0;
    let droneTiltPitch = 0;
    const droneVel = new THREE.Vector3();
    let currentSpeedKmh = 0;
    let isDraggingLook = false;
    let prevPointerX = 0;
    let prevPointerY = 0;

    const syncWalkMode = (mode: NavigationMode) => {
      if (mode === 'walk') {
        flyStateRef.current.active = false;
        controls.enabled = false;
        playerSiteX = -65.5;
        playerSiteZ = 42.0;
        walkFeetY = getWalkGroundHeight(campusArtifacts.spatial, playerSiteX, playerSiteZ);
        walkVelY = 0;
        walkHeightOffset = 0;
        walkYaw = CAMPUS_TILT_RAD;
        walkPitch = walkPerspectiveRef.current === 'third' ? -0.14 : -0.03;
        playerFacingYaw = Math.PI;
        currentChaseArm = 3.55;
        const startPos = siteVecToWorld(playerSiteX, walkFeetY + 1.72, playerSiteZ);
        camera.position.set(startPos[0], startPos[1], startPos[2]);
        camera.rotation.order = 'YXZ';
        camera.rotation.set(walkPitch, walkYaw, 0);
      } else if (mode === 'drone') {
        flyStateRef.current.active = false;
        controls.enabled = false;
        droneVel.set(0, 0, 0);
        droneBank = 0;
        droneTiltPitch = 0;
        const droneStart = siteVecToWorld(-42, 28, 76);
        camera.position.set(droneStart[0], droneStart[1], droneStart[2]);
        droneYaw = CAMPUS_TILT_RAD - 0.38;
        dronePitch = -0.22;
        camera.rotation.order = 'YXZ';
        camera.rotation.set(dronePitch, droneYaw, 0);
      } else {
        pressedKeys.clear();
        isDraggingLook = false;
        currentSpeedKmh = 0;
        if (tourModeRef.current === 'none') {
          _orbitLookDir.set(0, 0, -1).applyEuler(camera.rotation);
          const lookDist = 22;
          controls.target.set(
            camera.position.x + _orbitLookDir.x * lookDist,
            Math.max(1.5, camera.position.y + _orbitLookDir.y * lookDist),
            camera.position.z + _orbitLookDir.z * lookDist
          );
          controls.enabled = true;
          controls.minDistance = 12;
          controls.update();
        } else {
          controls.enabled = false;
        }
      }
      const isWalkNow = mode === 'walk';
      const [rawCsx, rawCsz] = worldToSite(camera.position.x, camera.position.z);
      const csx = isWalkNow ? playerSiteX : rawCsx;
      const csz = isWalkNow ? playerSiteZ : rawCsz;
      const inside = isWalkNow ? detectInsideBuildingAndFloor(csx, csz, walkFeetY) : null;
      campusArtifacts.updateDynamicCulling(
        csx,
        csz,
        inside?.buildingId ?? null,
        inside?.floor ?? null,
        selectedFloorRef.current,
        cutawayRef.current,
        xrayRef.current,
        isWalkNow
      );
    };
    walkModeSyncRef.current = syncWalkMode;
    let activeInteractTarget: ActiveInteractPrompt | null = null;
    let lastInteractKey = '';
    let lastElevatorKey = '';
    let activeElevatorRideId: string | null = null;

    const triggerInteractAction = () => {
      if (navModeRef.current !== 'walk' || !activeInteractTarget) return;
      const target = activeInteractTarget;
      if (target.kind === 'door' && target.doorId) {
        const clicked = campusArtifacts.interactiveDoors.find((d) => d.id === target.doorId);
        if (clicked) {
          const isOpenNow = Math.abs(clicked.currentAngle - clicked.closedAngle) > 0.35;
          const nextState: 'open' | 'closed' = isOpenNow ? 'closed' : 'open';
          clicked.manualState = nextState;
          if (clicked.pairId) {
            for (const other of campusArtifacts.interactiveDoors) {
              if (other.pairId === clicked.pairId) {
                other.manualState = nextState;
              }
            }
          }
        }
      } else if (target.kind === 'elevator' && target.elevatorBuildingId) {
        const elev = campusArtifacts.elevators.find(
          (el) => el.buildingId === target.elevatorBuildingId
        );
        if (elev) {
          onRequestElevatorModalRef.current?.({
            buildingId: elev.buildingId,
            maxFloors: elev.maxFloors,
            currentFloor: elev.currentFloor,
            targetFloor: elev.targetFloor,
            moving: elev.moving,
          });
        }
      } else if (target.kind === 'ereception') {
        onOpenEReceptionRef.current?.();
      } else if (target.kind === 'cafeteria') {
        onOpenCafeteriaRef.current?.();
      } else if (target.kind === 'project_expo') {
        onOpenProjectShowcaseRef.current?.(target.projectId ?? 'mars');
      } else if (
        target.kind === 'schedule' ||
        target.kind === 'computer' ||
        target.kind === 'printer'
      ) {
        onOpenTerminalModalRef.current?.({
          kind: target.kind,
          titleRu: target.labelRu,
          titleTj: target.labelTj,
          subtitleRu: target.subRu ?? '',
          subtitleTj: target.subTj ?? '',
          buildingId: target.buildingId,
        });
      }
    };
    triggerInteractFnRef.current = triggerInteractAction;

    elevatorCommandFnRef.current = (cmd) => {
      const elev = campusArtifacts.elevators.find((el) => el.buildingId === cmd.buildingId);
      if (!elev) return;
      const clampedFloor = Math.max(1, Math.min(elev.maxFloors, cmd.targetFloor));
      elev.targetFloor = clampedFloor;
      if (clampedFloor !== elev.currentFloor) {
        elev.moving = true;
        elev.doorHoldTimer = 0;
      } else {
        elev.moving = false;
        elev.doorHoldTimer = 4.5;
      }
    };

    walkTeleportFnRef.current = (target) => {
      playerSiteX = target.siteX;
      playerSiteZ = target.siteZ;
      walkFeetY = target.siteY;
      walkVelY = 0;
      walkHeightOffset = 0;
      activeElevatorRideId = null;
      const wp = siteVecToWorld(target.siteX, target.siteY + 1.72, target.siteZ);
      camera.position.set(wp[0], wp[1], wp[2]);
      walkYaw = target.yawRad ?? CAMPUS_TILT_RAD + Math.PI * 0.5;
      walkPitch = walkPerspectiveRef.current === 'third' ? -0.14 : -0.04;
      const [fsx, fsz] = worldToSite(-Math.sin(walkYaw), -Math.cos(walkYaw));
      const [zox, zoz] = worldToSite(0, 0);
      playerFacingYaw = Math.atan2(fsx - zox, fsz - zoz);
      currentChaseArm = 3.55;
      camera.rotation.order = 'YXZ';
      camera.rotation.set(walkPitch, walkYaw, 0);
    };
    if (navModeRef.current !== 'orbit') {
      syncWalkMode(navModeRef.current);
    }

    const handleWalkKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (
        autoTourRef.current &&
        (e.code === 'KeyW' ||
          e.code === 'KeyA' ||
          e.code === 'KeyS' ||
          e.code === 'KeyD' ||
          e.code === 'ArrowUp' ||
          e.code === 'ArrowDown' ||
          e.code === 'ArrowLeft' ||
          e.code === 'ArrowRight' ||
          e.key === 'Escape')
      ) {
        onStopAutoTourRef.current?.();
      }
      if (navModeRef.current === 'orbit') return;
      if (e.key === 'Escape') {
        onExitWalkRef.current?.();
        return;
      }
      if (e.code === 'KeyE' && navModeRef.current === 'walk' && !e.repeat) {
        triggerInteractAction();
        return;
      }
      if (e.code === 'KeyC' && navModeRef.current === 'walk' && !e.repeat) {
        onToggleWalkPerspectiveRef.current?.();
        return;
      }
      if (e.code === 'Space' && navModeRef.current === 'drone') {
        e.preventDefault();
      }
      pressedKeys.add(e.code);
    };

    const handleWalkKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    window.addEventListener('keydown', handleWalkKeyDown);
    window.addEventListener('keyup', handleWalkKeyUp);

    // Pointer click raycasting & Walk/Drone Mode drag-look
    const raycaster = new THREE.Raycaster();
    const interactRaycaster = new THREE.Raycaster();
    interactRaycaster.far = 4.2;
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      if (navModeRef.current === 'walk' || navModeRef.current === 'drone') {
        isDraggingLook = true;
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      isDraggingLook = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) {
        if (navModeRef.current === 'walk' || navModeRef.current === 'drone') {
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);

      // Direct pointer click on visible interactive social kiosks / Technopark project stands
      const interactHits = raycaster.intersectObjects(
        campusArtifacts.interactableMeshes,
        false
      );
      const visibleInteractHit = interactHits.find((h) =>
        isObjectVisibleInTree(h.object)
      );
      if (visibleInteractHit?.object.userData.interactable) {
        const meta = visibleInteractHit.object.userData
          .interactable as ActiveInteractPrompt;
        if (meta.kind === 'ereception') {
          onOpenEReceptionRef.current?.();
          return;
        }
        if (meta.kind === 'cafeteria') {
          onOpenCafeteriaRef.current?.();
          return;
        }
        if (meta.kind === 'project_expo') {
          onOpenProjectShowcaseRef.current?.(meta.projectId ?? 'mars');
          return;
        }
      }

      const hits = raycaster.intersectObjects(
        campusArtifacts.clickableMeshes,
        false
      );
      if (hits.length > 0) {
        const bId = hits[0].object.userData.buildingId as string | undefined;
        if (bId) {
          onSelectRef.current(bId);
          return;
        }
      }
      onSelectRef.current(null);
    };

    const isObjectVisibleInTree = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (!cur.visible) return false;
        cur = cur.parent;
      }
      return true;
    };

    let hoverPlaqueActive = false;
    let lastHoverCheckMs = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (
        (navModeRef.current === 'walk' || navModeRef.current === 'drone') &&
        isDraggingLook
      ) {
        const dx = e.clientX - prevPointerX;
        const dy = e.clientY - prevPointerY;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        if (navModeRef.current === 'walk') {
          walkYaw -= dx * 0.0038;
          walkPitch = THREE.MathUtils.clamp(
            walkPitch - dy * 0.0032,
            -Math.PI / 2.6,
            Math.PI / 2.6
          );
        } else {
          droneYaw -= dx * 0.0036;
          dronePitch = THREE.MathUtils.clamp(
            dronePitch - dy * 0.003,
            -Math.PI / 2.3,
            Math.PI / 4
          );
        }
        return;
      }

      const nowMs = performance.now();
      if (nowMs - lastHoverCheckMs < 48) return;
      lastHoverCheckMs = nowMs;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      const allowPlaqueCheck =
        navModeRef.current === 'walk' ||
        cutawayRef.current ||
        xrayRef.current ||
        (selectedFloorRef.current !== 'all' && selectedFloorRef.current !== 'roof');
      if (allowPlaqueCheck) {
        const plaqueHits = raycaster.intersectObjects(
          campusArtifacts.doorPlaqueMeshes,
          false
        );
        const visiblePlaqueHit = plaqueHits.find((h) =>
          isObjectVisibleInTree(h.object)
        );
        if (visiblePlaqueHit) {
          const meta = visiblePlaqueHit.object.userData.doorPlaque as
            | DoorPlaqueInfo
            | undefined;
          if (meta) {
            hoverPlaqueActive = true;
            renderer.domElement.style.cursor = 'pointer';
            onDoorHoverRef.current?.({
              ...meta,
              screenX: e.clientX,
              screenY: e.clientY,
            });
            return;
          }
        }
      }

      if (hoverPlaqueActive) {
        hoverPlaqueActive = false;
        onDoorHoverRef.current?.(null);
      }

      const hits = raycaster.intersectObjects(
        campusArtifacts.clickableMeshes,
        false
      );
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Register synchronous PNG screenshot capture handler (renders right before toDataURL)
    onRegisterCaptureRef.current?.(() => {
      if (disposed) return null;
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    });

    // Handle Resize + Stories 9:16 Container ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setPixelRatio(
        isSoftwareGl
          ? 1
          : Math.min(Math.max(window.devicePixelRatio || 1, 1), maxAllowedDpr)
      );
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);

    // Animation Loop with Software-WebGL pacing
    let frameId = 0;
    let lastTime = performance.now();
    let labelFrameCounter = 0;
    let targetEmitCounter = 0;
    let telemetryEmitCounter = 0;
    let lastEmittedLat = 0;
    let lastEmittedLng = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      while (occludedWallRestore.length > 0) {
        const prev = occludedWallRestore.pop()!;
        prev.mesh.material = prev.origMat;
      }
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const elapsed = now * 0.001;

      // 1. Continuous Solar Time-of-Day & X-Ray Lighting Damping
      let trailerSceneIdx = 0;
      let trailerSceneLocalElapsed = 0;
      let trailerLocalU = 0;
      let trailerSceneActive = false;
      let trailerEffectiveXray = xrayRef.current;
      if (tourModeRef.current === 'trailer') {
        trailerSceneActive = true;
        trailerElapsed = Math.min(TOTAL_TRAILER_SEC, trailerElapsed + dt);
        const clampedT = Math.min(trailerElapsed, TOTAL_TRAILER_SEC - 0.001);
        let acc = 0;
        for (let i = 0; i < CINEMA_TRAILER_SCENES.length; i++) {
          const dur = CINEMA_TRAILER_SCENES[i].durationSec;
          if (clampedT < acc + dur || i === CINEMA_TRAILER_SCENES.length - 1) {
            trailerSceneIdx = i;
            trailerSceneLocalElapsed = Math.max(0, clampedT - acc);
            trailerLocalU = THREE.MathUtils.clamp(trailerSceneLocalElapsed / dur, 0, 1);
            break;
          }
          acc += dur;
        }
        const activeTrScene = CINEMA_TRAILER_SCENES[trailerSceneIdx];
        trailerEffectiveXray =
          activeTrScene.xrayWindow !== undefined &&
          trailerLocalU >= activeTrScene.xrayWindow[0] &&
          trailerLocalU <= activeTrScene.xrayWindow[1];
      }
      const curHour = trailerSceneActive
        ? CINEMA_TRAILER_SCENES[trailerSceneIdx].timeOfDay
        : timeOfDayRef.current;
      evaluateSolarLighting(curHour, trailerEffectiveXray, targetLighting);

      const dampRate = 6.0;
      const alpha = 1 - Math.exp(-dampRate * dt);
      currentLighting.skyColor.lerp(targetLighting.skyColor, alpha);
      currentLighting.skyTopColor.lerp(targetLighting.skyTopColor, alpha);
      currentLighting.sunColor.lerp(targetLighting.sunColor, alpha);
      currentLighting.hemiSky.lerp(targetLighting.hemiSky, alpha);
      currentLighting.hemiGround.lerp(targetLighting.hemiGround, alpha);
      currentLighting.rimColor.lerp(targetLighting.rimColor, alpha);
      currentLighting.sunPos.lerp(targetLighting.sunPos, alpha);

      currentLighting.sunIntensity = THREE.MathUtils.damp(currentLighting.sunIntensity, targetLighting.sunIntensity, dampRate, dt);
      currentLighting.hemiIntensity = THREE.MathUtils.damp(currentLighting.hemiIntensity, targetLighting.hemiIntensity, dampRate, dt);
      currentLighting.rimIntensity = THREE.MathUtils.damp(currentLighting.rimIntensity, targetLighting.rimIntensity, dampRate, dt);
      currentLighting.envIntensity = THREE.MathUtils.damp(currentLighting.envIntensity, targetLighting.envIntensity, dampRate, dt);
      currentLighting.windowEmissive = THREE.MathUtils.damp(currentLighting.windowEmissive, targetLighting.windowEmissive, dampRate, dt);
      currentLighting.lampEmissive = THREE.MathUtils.damp(currentLighting.lampEmissive, targetLighting.lampEmissive, dampRate, dt);
      currentLighting.plazaGlow = THREE.MathUtils.damp(currentLighting.plazaGlow, targetLighting.plazaGlow, dampRate, dt);
      currentLighting.fogDensity = THREE.MathUtils.damp(currentLighting.fogDensity, targetLighting.fogDensity, dampRate, dt);
      currentLighting.exposure = THREE.MathUtils.damp(currentLighting.exposure, targetLighting.exposure, dampRate, dt);
      currentLighting.bloomStrength = THREE.MathUtils.damp(currentLighting.bloomStrength, targetLighting.bloomStrength, dampRate, dt);
      currentLighting.bloomThreshold = THREE.MathUtils.damp(currentLighting.bloomThreshold, targetLighting.bloomThreshold, dampRate, dt);
      currentLighting.sunGlow = THREE.MathUtils.damp(currentLighting.sunGlow, targetLighting.sunGlow, dampRate, dt);

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(currentLighting.skyColor);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        _fogColor.copy(currentLighting.skyColor);
        scene.fog.color.copy(_fogColor);
        scene.fog.density = currentLighting.fogDensity;
      }
      skyUniforms.uTopColor.value.copy(currentLighting.skyTopColor);
      skyUniforms.uHorizonColor.value.copy(currentLighting.skyColor);
      skyUniforms.uSunColor.value.copy(currentLighting.sunColor);
      _sunDirNorm.copy(currentLighting.sunPos).normalize();
      skyUniforms.uSunDir.value.copy(_sunDirNorm);
      skyUniforms.uSunGlow.value = currentLighting.sunGlow;

      scene.environmentIntensity = currentLighting.envIntensity;
      renderer.toneMappingExposure = currentLighting.exposure;

      sunLight.color.copy(currentLighting.sunColor);
      sunLight.intensity = currentLighting.sunIntensity;
      sunLight.position.copy(currentLighting.sunPos);

      hemiLight.color.copy(currentLighting.hemiSky);
      hemiLight.groundColor.copy(currentLighting.hemiGround);
      hemiLight.intensity = currentLighting.hemiIntensity;

      rimLight.color.copy(currentLighting.rimColor);
      rimLight.intensity = currentLighting.rimIntensity;

      for (const mat of campusArtifacts.nightEmissiveMaterials) {
        mat.emissiveIntensity = currentLighting.windowEmissive;
      }
      campusArtifacts.lampHeadMaterial.emissiveIntensity = currentLighting.lampEmissive;
      campusArtifacts.stadiumFloodMaterial.emissiveIntensity = currentLighting.lampEmissive * 1.25;
      campusArtifacts.fountainLedMaterial.emissiveIntensity = 0.25 + currentLighting.lampEmissive * 0.95;

      rectorateNightLight.intensity = currentLighting.plazaGlow;
      b5NightLight.intensity = currentLighting.plazaGlow;
      steleNightLight.intensity = currentLighting.plazaGlow * 0.75;

      const lampGlow = currentLighting.plazaGlow * 0.55;
      for (const lt of campusLamppostLights) {
        lt.intensity = lampGlow;
      }
      fountainLedLight.intensity = currentLighting.plazaGlow * 0.42;
      const floodIntensity = currentLighting.plazaGlow * 1.35;
      for (const lt of stadiumFloodLights) {
        lt.intensity = floodIntensity;
      }

      // 2. Camera Navigation & Zone-Aware Campus Soundscape
      const [camSx, camSz] = worldToSite(camera.position.x, camera.position.z);
      const playerSx = navModeRef.current === 'walk' ? playerSiteX : camSx;
      const playerSz = navModeRef.current === 'walk' ? playerSiteZ : camSz;
      const isNightEmpty = curHour >= 20.0 || curHour < 7.0;
      const isTwilightThin = curHour >= 19.0 && curHour < 20.0;
      const autoBreakTime =
        (curHour >= 9.33 && curHour < 9.58) ||
        (curHour >= 10.91 && curHour < 11.17) ||
        (curHour >= 12.5 && curHour < 13.5) ||
        (curHour >= 14.83 && curHour < 15.08);
      const isBreakTime =
        !isNightEmpty &&
        (scheduleModeRef.current === 'break'
          ? true
          : scheduleModeRef.current === 'class'
            ? false
            : autoBreakTime);

      const distFountain = Math.hypot(playerSx - -94, playerSz - 44);
      const fountainProximity = Math.max(0, 1 - distFountain / 45);
      const distRectF6 = Math.hypot(playerSx - -86, playerSz - 20);
      const nearF6 =
        distRectF6 < 34 &&
        (camera.position.y > 16 || selectedFloorRef.current === 6);
      const conferenceProximity = nearF6 ? Math.max(0, 1 - distRectF6 / 34) : 0;
      const stadiumDist = Math.hypot(playerSx - 2, playerSz - -10);
      const gymDist = Math.hypot(playerSx - 19, playerSz - -94);
      const stadiumProximity = Math.max(
        Math.max(0, 1 - stadiumDist / 42),
        Math.max(0, 1 - gymDist / 24)
      );
      campusAudio.updateEnvironment(
        curHour,
        fountainProximity,
        conferenceProximity,
        stadiumProximity,
        !isNightEmpty,
        isBreakTime
      );

      const vInput = virtualInputRef?.current;

      if (navModeRef.current === 'walk') {
        if (vInput && (vInput.lookDx !== 0 || vInput.lookDy !== 0)) {
          walkYaw -= vInput.lookDx * 0.0052;
          walkPitch = THREE.MathUtils.clamp(
            walkPitch - vInput.lookDy * 0.0044,
            -Math.PI / 2.6,
            Math.PI / 2.6
          );
          vInput.lookDx = 0;
          vInput.lookDy = 0;
        }

        _walkForward.set(-Math.sin(walkYaw), 0, -Math.cos(walkYaw));
        _walkRight.set(Math.cos(walkYaw), 0, -Math.sin(walkYaw));
        _walkMove.set(0, 0, 0);

        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) {
          _walkMove.add(_walkForward);
        }
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) {
          _walkMove.sub(_walkForward);
        }
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) {
          _walkMove.add(_walkRight);
        }
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) {
          _walkMove.sub(_walkRight);
        }

        if (vInput) {
          if (Math.abs(vInput.moveY) > 0.08) {
            _walkMove.addScaledVector(_walkForward, vInput.moveY);
          }
          if (Math.abs(vInput.moveX) > 0.08) {
            _walkMove.addScaledVector(_walkRight, vInput.moveX);
          }
        }

        const wantJump =
          pressedKeys.has('Space') || (vInput !== undefined && vInput.jumpQueue > 0);
        if (wantJump && walkHeightOffset <= 0.02) {
          walkVelY = 6.2;
        }
        if (vInput) {
          vInput.jumpQueue = 0;
        }
        if (walkHeightOffset > 0 || walkVelY > 0) {
          walkVelY -= 17.5 * dt;
          walkHeightOffset += walkVelY * dt;
          if (walkHeightOffset < 0) {
            walkHeightOffset = 0;
            walkVelY = 0;
          }
        }

        const isMoving = _walkMove.lengthSq() > 0.004;
        const isSprinting =
          pressedKeys.has('ShiftLeft') ||
          pressedKeys.has('ShiftRight') ||
          Boolean(vInput?.sprint);
        let finalSx = playerSiteX;
        let finalSz = playerSiteZ;
        let actualSpeedMs = 0;

        if (isMoving) {
          const mag = Math.min(1, _walkMove.length());
          const speed = (isSprinting ? 13.5 : 6.8) * mag;
          actualSpeedMs = speed;
          currentSpeedKmh = speed * 3.6;
          _walkMove.normalize().multiplyScalar(speed * dt);
          const [curWx, curWz] = siteToWorld(playerSiteX, playerSiteZ);
          const [targetSx, targetSz] = worldToSite(
            curWx + _walkMove.x,
            curWz + _walkMove.z
          );
          [finalSx, finalSz] = resolveWalkCollision(
            campusArtifacts.spatial,
            playerSiteX,
            playerSiteZ,
            targetSx,
            targetSz,
            walkFeetY,
            0.44
          );
          const moveDsx = targetSx - playerSiteX;
          const moveDsz = targetSz - playerSiteZ;
          if (moveDsx * moveDsx + moveDsz * moveDsz > 1e-6) {
            const targetFacing = Math.atan2(moveDsx, moveDsz);
            let diff = targetFacing - playerFacingYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            playerFacingYaw += diff * Math.min(1, dt * 12);
          }
          if (walkHeightOffset <= 0.02 && mag > 0.2) {
            campusAudio.triggerFootstep(isSprinting);
          }
        } else {
          currentSpeedKmh = 0;
        }

        // Prevent walking into an empty elevator shaft when cabin isn't present or doors are closed
        for (let eIdx = 0; eIdx < campusArtifacts.elevators.length; eIdx++) {
          const elev = campusArtifacts.elevators[eIdx];
          const inShaftX = Math.abs(finalSx - elev.siteX) < 1.12;
          const inShaftZ = finalSz < elev.doorSiteZ + 0.36 && finalSz > elev.cabinCenterZ - 1.15;
          const wasInside =
            Math.abs(playerSiteX - elev.siteX) < 1.05 &&
            playerSiteZ <= elev.doorSiteZ + 0.05 &&
            playerSiteZ >= elev.cabinCenterZ - 1.1;
          const doorSlice = elev.doors[elev.currentFloor - 1];
          const cabAligned =
            !elev.moving &&
            Math.abs(elev.cabinY - walkFeetY) < 0.5 &&
            (doorSlice?.openRatio ?? 0) > 0.5;

          if (wasInside) {
            if (elev.moving || (doorSlice?.openRatio ?? 0) < 0.5) {
              finalSx = THREE.MathUtils.clamp(finalSx, elev.siteX - 0.85, elev.siteX + 0.85);
              finalSz = THREE.MathUtils.clamp(finalSz, elev.cabinCenterZ - 0.72, elev.cabinCenterZ + 0.68);
            }
            activeElevatorRideId = elev.buildingId;
          } else if (inShaftX && inShaftZ && !cabAligned) {
            finalSz = Math.max(finalSz, elev.doorSiteZ + 0.42);
            activeElevatorRideId = null;
          } else if (activeElevatorRideId === elev.buildingId && !inShaftZ) {
            activeElevatorRideId = null;
          }
        }

        const ridingElev = activeElevatorRideId
          ? campusArtifacts.elevators.find((el) => el.buildingId === activeElevatorRideId)
          : undefined;

        if (ridingElev && (ridingElev.moving || Math.abs(ridingElev.cabinY - walkFeetY) < 0.55)) {
          walkFeetY = ridingElev.cabinY;
          walkVelY = 0;
          walkHeightOffset = 0;
        } else {
          const targetFeetY = getWalkGroundHeight(
            campusArtifacts.spatial,
            finalSx,
            finalSz,
            walkFeetY
          );
          walkFeetY = THREE.MathUtils.damp(walkFeetY, targetFeetY, 12.0, dt);
        }

        playerSiteX = finalSx;
        playerSiteZ = finalSz;

        const [wx, wz] = siteToWorld(finalSx, finalSz);
        const wantWalkBob = isMoving && walkHeightOffset <= 0.02 && !ridingElev?.moving;
        if (wantWalkBob) {
          walkBobPhase += dt * (isSprinting ? 13.0 : 8.6);
        }
        walkBobAmp = THREE.MathUtils.damp(
          walkBobAmp,
          wantWalkBob ? (isSprinting ? 0.044 : 0.026) : 0,
          10.0,
          dt
        );
        const bob = Math.sin(walkBobPhase) * walkBobAmp;

        const isThirdPerson = walkPerspectiveRef.current === 'third';
        campusArtifacts.playerAvatar.group.visible = isThirdPerson;
        if (isThirdPerson) {
          campusArtifacts.playerAvatar.group.position.set(
            finalSx,
            walkFeetY + walkHeightOffset,
            finalSz
          );
          campusArtifacts.playerAvatar.group.rotation.y = playerFacingYaw;
          updatePlayerStudentActor(
            campusArtifacts.playerAvatar,
            dt,
            actualSpeedMs,
            isSprinting,
            walkHeightOffset > 0.05
          );

          const clampedPitch = THREE.MathUtils.clamp(walkPitch, -0.35, 0.72);
          const pivotX = wx + _walkRight.x * 0.42;
          const pivotY = walkFeetY + walkHeightOffset + 1.5;
          const pivotZ = wz + _walkRight.z * 0.42;

          const cosP = Math.cos(clampedPitch);
          const backX = Math.sin(walkYaw) * cosP;
          const backY = -Math.sin(clampedPitch) + 0.14;
          const backZ = Math.cos(walkYaw) * cosP;
          const maxArm = 3.55;

          const [pivSx, pivSz] = worldToSite(pivotX, pivotZ);
          const [desSx, desSz] = worldToSite(
            pivotX + backX * maxArm,
            pivotZ + backZ * maxArm
          );
          const springFrac = resolveCameraSpringArm(
            campusArtifacts.spatial,
            pivSx,
            pivotY,
            pivSz,
            desSx,
            Math.max(walkFeetY + 0.36, pivotY + backY * maxArm),
            desSz
          );
          const desiredArm = Math.max(0.72, maxArm * springFrac);
          currentChaseArm = THREE.MathUtils.damp(
            currentChaseArm,
            desiredArm,
            desiredArm < currentChaseArm ? 22 : 9,
            dt
          );

          camera.position.set(
            pivotX + backX * currentChaseArm,
            Math.max(walkFeetY + 0.36, pivotY + backY * currentChaseArm),
            pivotZ + backZ * currentChaseArm
          );
          _walkPivotWorld.set(pivotX, pivotY, pivotZ);
          applyCameraWallOcclusion(_walkPivotWorld, camera.position, true);
          camera.lookAt(
            pivotX - Math.sin(walkYaw) * 10,
            pivotY + Math.sin(clampedPitch) * 10,
            pivotZ - Math.cos(walkYaw) * 10
          );
          interactRaycaster.far = 7.2;
        } else {
          camera.position.set(wx, walkFeetY + walkHeightOffset + 1.72 + bob, wz);
          camera.rotation.set(walkPitch, walkYaw, 0, 'YXZ');
          interactRaycaster.far = 4.2;
        }
      } else if (navModeRef.current === 'drone') {
        if (vInput && (vInput.lookDx !== 0 || vInput.lookDy !== 0)) {
          droneYaw -= vInput.lookDx * 0.0048;
          dronePitch = THREE.MathUtils.clamp(
            dronePitch - vInput.lookDy * 0.0042,
            -Math.PI / 2.3,
            Math.PI / 4
          );
          vInput.lookDx = 0;
          vInput.lookDy = 0;
        }

        if (pressedKeys.has('KeyQ')) droneYaw += 1.55 * dt;
        if (pressedKeys.has('KeyE')) droneYaw -= 1.55 * dt;

        _walkForward.set(-Math.sin(droneYaw), 0, -Math.cos(droneYaw));
        _walkRight.set(Math.cos(droneYaw), 0, -Math.sin(droneYaw));
        _droneTargetVel.set(0, 0, 0);

        let thrustFwd = 0;
        let thrustStrafe = 0;
        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) {
          _droneTargetVel.add(_walkForward);
          thrustFwd += 1;
        }
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) {
          _droneTargetVel.sub(_walkForward);
          thrustFwd -= 1;
        }
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) {
          _droneTargetVel.add(_walkRight);
          thrustStrafe += 1;
        }
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) {
          _droneTargetVel.sub(_walkRight);
          thrustStrafe -= 1;
        }

        if (vInput) {
          if (Math.abs(vInput.moveY) > 0.08) {
            _droneTargetVel.addScaledVector(_walkForward, vInput.moveY);
            thrustFwd += vInput.moveY;
          }
          if (Math.abs(vInput.moveX) > 0.08) {
            _droneTargetVel.addScaledVector(_walkRight, vInput.moveX);
            thrustStrafe += vInput.moveX;
          }
        }

        const horizLen = Math.hypot(_droneTargetVel.x, _droneTargetVel.z);
        const maxSpeed =
          pressedKeys.has('ShiftLeft') ||
          pressedKeys.has('ShiftRight') ||
          Boolean(vInput?.sprint)
            ? 34
            : 18;
        if (horizLen > 0.001) {
          const scale = Math.min(1, horizLen);
          _droneTargetVel.x = (_droneTargetVel.x / horizLen) * maxSpeed * scale;
          _droneTargetVel.z = (_droneTargetVel.z / horizLen) * maxSpeed * scale;
        }

        if (pressedKeys.has('Space') || (vInput && vInput.vertical > 0.1)) {
          _droneTargetVel.y += 12;
        }
        if (
          pressedKeys.has('KeyC') ||
          pressedKeys.has('ControlLeft') ||
          (vInput && vInput.vertical < -0.1)
        ) {
          _droneTargetVel.y -= 12;
        }

        droneVel.x = THREE.MathUtils.damp(droneVel.x, _droneTargetVel.x, 4.8, dt);
        droneVel.y = THREE.MathUtils.damp(droneVel.y, _droneTargetVel.y, 5.6, dt);
        droneVel.z = THREE.MathUtils.damp(droneVel.z, _droneTargetVel.z, 4.8, dt);
        currentSpeedKmh = droneVel.length() * 3.6;

        camera.position.x = THREE.MathUtils.clamp(
          camera.position.x + droneVel.x * dt,
          -215,
          215
        );
        camera.position.z = THREE.MathUtils.clamp(
          camera.position.z + droneVel.z * dt,
          -200,
          200
        );
        const [dSx, dSz] = worldToSite(camera.position.x, camera.position.z);
        const minGround =
          getWalkGroundHeight(campusArtifacts.spatial, dSx, dSz) + 2.4;
        const hoverFloat = Math.sin(elapsed * 2.1) * 0.015;
        camera.position.y = THREE.MathUtils.clamp(
          camera.position.y + droneVel.y * dt + hoverFloat,
          minGround,
          135
        );

        const targetBank =
          -THREE.MathUtils.clamp(thrustStrafe, -1, 1) * 0.13 +
          (pressedKeys.has('KeyQ') ? 0.09 : pressedKeys.has('KeyE') ? -0.09 : 0);
        const targetForwardTilt = -THREE.MathUtils.clamp(thrustFwd, -1, 1) * 0.075;
        droneBank = THREE.MathUtils.damp(droneBank, targetBank, 6.5, dt);
        droneTiltPitch = THREE.MathUtils.damp(
          droneTiltPitch,
          targetForwardTilt,
          6.5,
          dt
        );
        camera.rotation.set(
          THREE.MathUtils.clamp(
            dronePitch + droneTiltPitch,
            -Math.PI / 2.2,
            Math.PI / 4
          ),
          droneYaw,
          droneBank,
          'YXZ'
        );
      } else if (tourModeRef.current === 'trailer') {
        const sceneSpec = CINEMA_TRAILER_SCENES[trailerSceneIdx];
        if (trailerSceneIdx !== lastEmittedTrailerScene) {
          lastEmittedTrailerScene = trailerSceneIdx;
          onTrailerSceneChangeRef.current?.(trailerSceneIdx);
        }

        const localU = trailerLocalU;
        const splitU = sceneSpec.splitAtU;
        const inSecondBeat = splitU !== undefined && localU >= splitU;
        const beatKey = `${trailerSceneIdx}:${inSecondBeat ? 1 : 0}:${trailerEffectiveXray ? 1 : 0}`;
        const isCutFrame = beatKey !== lastTrailerBeatKey;
        lastTrailerBeatKey = beatKey;
        trailerWalkActorPos = null;

        // Smooth cubic ease helper
        const ease = (u: number) => u * u * (3 - 2 * u);
        const avatar = campusArtifacts.playerAvatar;
        avatar.setDetectiveMode(true);
        const rectElev = campusArtifacts.elevators.find(
          (el) => el.buildingId === 'rectorate'
        );

        // One-shot Story Sound Effects synced to dramatic scene moments
        const triggerStorySfxOnce = (key: string, fn: () => void) => {
          if (!firedStorySfxKeys.has(key)) {
            firedStorySfxKeys.add(key);
            fn();
          }
        };
        if (sceneSpec.storyKind === 'sprint_late') {
          campusAudio.triggerStoryFootstep(true);
        } else if (sceneSpec.storyKind === 'elevator_breakdown') {
          if (localU >= 0.04) triggerStorySfxOnce('s3_ding', () => campusAudio.playStoryElevatorDing());
          if (localU >= 0.42) triggerStorySfxOnce('s3_sparks', () => campusAudio.playStoryElevatorAlertSparks());
          if (localU >= 0.78) triggerStorySfxOnce('s3_done', () => campusAudio.playStoryElevatorDing());
        } else if (sceneSpec.storyKind === 'tech_drone_and_goal') {
          if (localU >= 0.14) triggerStorySfxOnce('s5_drone', () => campusAudio.playStoryDroneLaunch());
          if (localU >= 0.88) triggerStorySfxOnce('s5_goal', () => campusAudio.playStoryGoalCheer());
        } else if (sceneSpec.storyKind === 'award_ceremony_6f') {
          if (localU >= 0.42) triggerStorySfxOnce('s6_award', () => campusAudio.playStoryAwardFanfare());
        } else if (sceneSpec.storyKind === 'drone_fpv_finale') {
          if (localU >= 0.05) triggerStorySfxOnce('s7_drone', () => campusAudio.playStoryDroneLaunch());
        }

        // 1) Drive Scene 1 walk path or Scene 3 elevator mechanics before storyCast choreography
        if (sceneSpec.studentWalkPath && sceneSpec.studentWalkPath.length >= 2) {
          avatar.group.visible = true;
          const pts = sceneSpec.studentWalkPath;
          const segCount = pts.length - 1;
          const scaled = ease(localU) * segCount;
          const segI = Math.min(segCount - 1, Math.floor(scaled));
          const segF = scaled - segI;
          const pA = pts[segI];
          const pB = pts[segI + 1];
          const sx = THREE.MathUtils.lerp(pA[0], pB[0], segF);
          const sz = THREE.MathUtils.lerp(pA[2], pB[2], segF);
          const sy = getWalkGroundHeight(campusArtifacts.spatial, sx, sz, pA[1]);
          const dx = pB[0] - pA[0];
          const dz = pB[2] - pA[2];
          if (dx * dx + dz * dz > 1e-6) {
            const targetYaw = Math.atan2(dx, dz);
            if (isCutFrame) {
              playerFacingYaw = targetYaw;
            } else {
              let diff = targetYaw - playerFacingYaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              playerFacingYaw += diff * Math.min(1, dt * 10);
            }
          }
          avatar.group.position.set(sx, sy, sz);
          avatar.group.rotation.y = playerFacingYaw;
          updatePlayerStudentActor(avatar, dt, 6.4, true, false, localU < 0.72);
          trailerWalkActorPos = [sx, sy, sz];
        } else if (sceneSpec.elevatorRide && rectElev) {
          avatar.group.visible = true;
          if (trailerElevStartIdx !== trailerSceneIdx) {
            trailerElevStartIdx = trailerSceneIdx;
            rectElev.currentFloor = sceneSpec.elevatorRide.fromFloor;
            rectElev.targetFloor = sceneSpec.elevatorRide.toFloor;
            rectElev.moving = true;
            rectElev.doorHoldTimer = 0;
            if (rectElev.doors[0]) rectElev.doors[0].openRatio = 1;
            if (rectElev.doors[3]) rectElev.doors[3].openRatio = 0;
          }

          const fromY = rectElev.floorHeights[0]; // 1F = 0.9
          const stallY = 6.2; // Between 2F & 3F
          const toY = rectElev.floorHeights[3]; // 4F = 11.25
          const inBreakdown = localU >= 0.42 && localU < 0.72;

          if (localU < 0.16) {
            rectElev.cabinY = fromY;
          } else if (localU < 0.42) {
            const p = ease((localU - 0.16) / 0.26);
            rectElev.cabinY = THREE.MathUtils.lerp(fromY, stallY, p);
          } else if (inBreakdown) {
            rectElev.cabinY = stallY + Math.sin(elapsed * 42) * 0.036;
          } else if (localU < 0.84) {
            const p = ease((localU - 0.72) / 0.12);
            rectElev.cabinY = THREE.MathUtils.lerp(stallY, toY, p);
          } else {
            rectElev.cabinY = toY;
          }

          rectElev.cabinGroup.position.y = rectElev.cabinY;
          rectElev.moving = (localU >= 0.16 && localU < 0.42) || (localU >= 0.72 && localU < 0.84);

          if (rectElev.doors[0]) {
            const d0Ratio = localU < 0.14 ? 1 - localU / 0.14 : 0;
            rectElev.doors[0].openRatio = THREE.MathUtils.clamp(d0Ratio, 0, 1);
            rectElev.doors[0].leftLeaf.position.x =
              rectElev.doors[0].closedLeftX - rectElev.doors[0].openRatio * 0.78;
            rectElev.doors[0].rightLeaf.position.x =
              rectElev.doors[0].closedRightX + rectElev.doors[0].openRatio * 0.78;
            rectElev.doors[0].indicatorMat.color.setHex(
              inBreakdown ? 0xef4444 : rectElev.moving ? 0xf59e0b : 0x10b981
            );
          }
          if (rectElev.doors[3]) {
            const d3Ratio = localU >= 0.79 ? THREE.MathUtils.clamp((localU - 0.79) / 0.09, 0, 1) : 0;
            rectElev.doors[3].openRatio = d3Ratio;
            rectElev.doors[3].leftLeaf.position.x =
              rectElev.doors[3].closedLeftX - d3Ratio * 0.78;
            rectElev.doors[3].rightLeaf.position.x =
              rectElev.doors[3].closedRightX + d3Ratio * 0.78;
            rectElev.doors[3].indicatorMat.color.setHex(
              inBreakdown ? 0xef4444 : localU >= 0.84 ? 0x10b981 : 0xf59e0b
            );
          }
        }

        // 2) Update 3D Story Cast & Hero position/pose BEFORE computing dynamic 3P camera
        campusArtifacts.storyCast.updateScene({
          kind: sceneSpec.storyKind,
          localU,
          dt,
          elapsed,
          heroAvatar: avatar,
          rectElevator: rectElev,
        });
        avatar.group.visible = true;

        // Helper: 3rd-Person Over-the-Shoulder Smart Camera Rig bound dynamically to avatar.group.position
        const applyDetectiveOverShoulderCam = (
          hx: number,
          hy: number,
          hz: number,
          yaw: number,
          arm: number,
          rightOffset: number,
          height: number,
          lookDist: number,
          lookYOffset: number,
          useSpring: boolean
        ) => {
          const [hWx, hWz] = siteToWorld(hx, hz);
          const [fWx, fWz] = siteToWorld(hx + Math.sin(yaw), hz + Math.cos(yaw));
          const fwDx = fWx - hWx;
          const fwDz = fWz - hWz;
          const fwLen = Math.max(0.001, Math.hypot(fwDx, fwDz));
          const ux = fwDx / fwLen;
          const uz = fwDz / fwLen;
          // Right shoulder axis = forward x up = (-uz, 0, ux)
          const rx = -uz;
          const rz = ux;

          _storyPivotWorld.set(
            hWx + rx * rightOffset,
            hy + height,
            hWz + rz * rightOffset
          );
          _storyDesWorld.set(
            _storyPivotWorld.x - ux * arm,
            hy + height + 0.14,
            _storyPivotWorld.z - uz * arm
          );

          let safeFrac = 1;
          if (useSpring) {
            const [pivSx, pivSz] = worldToSite(_storyPivotWorld.x, _storyPivotWorld.z);
            const [desSx, desSz] = worldToSite(_storyDesWorld.x, _storyDesWorld.z);
            const springFrac = resolveCameraSpringArm(
              campusArtifacts.spatial,
              pivSx,
              _storyPivotWorld.y,
              pivSz,
              desSx,
              _storyDesWorld.y,
              desSz
            );
            const minFrac = Math.min(1, 0.95 / Math.max(0.95, arm));
            safeFrac = Math.max(minFrac, springFrac);
          }

          _tourPos.lerpVectors(_storyPivotWorld, _storyDesWorld, safeFrac);
          _tourLook.set(
            _storyPivotWorld.x + ux * lookDist,
            hy + lookYOffset,
            _storyPivotWorld.z + uz * lookDist
          );
        };

        let isIndoorOcclusionShot = false;
        let snapImmediate = isCutFrame || trailerSceneLocalElapsed < 0.06;

        if (sceneSpec.storyKind === 'sprint_late') {
          applyDetectiveOverShoulderCam(
            avatar.group.position.x,
            avatar.group.position.y,
            avatar.group.position.z,
            avatar.group.rotation.y,
            1.55,
            0.45,
            1.58,
            5.5,
            1.44,
            localU >= 0.42
          );
          isIndoorOcclusionShot = localU >= 0.42;
        } else if (sceneSpec.storyKind === 'dean_encounter') {
          // Scene 2: Diagonal Over-the-Shoulder "Figure-8" strictly inside 1F open lobby
          const hx = avatar.group.position.x;
          const hy = avatar.group.position.y;
          const hz = avatar.group.position.z;
          const [hWx, hWz] = siteToWorld(hx, hz);
          const hasFocus = campusArtifacts.storyCast.getScene2FocusWorld(_storyMidWorld, localU);
          if (hasFocus) {
            const dx = hWx - _storyMidWorld.x;
            const dz = hWz - _storyMidWorld.z;
            const dLen = Math.max(0.001, Math.hypot(dx, dz));
            const bx = dx / dLen;
            const bz = dz / dLen;
            // Right-shoulder offset relative to facing toward Dean/Vice-Dean (-bx, -bz): right = (bz, -bx)
            const rx = bz;
            const rz = -bx;
            _storyPivotWorld.set(hWx + rx * 0.46, hy + 1.56, hWz + rz * 0.46);
            _storyDesWorld.set(
              _storyPivotWorld.x + bx * 1.42,
              hy + 1.62 + Math.sin(elapsed * 2.1) * 0.015,
              _storyPivotWorld.z + bz * 1.42
            );
            const [pivSx, pivSz] = worldToSite(_storyPivotWorld.x, _storyPivotWorld.z);
            const [desSx, desSz] = worldToSite(_storyDesWorld.x, _storyDesWorld.z);
            const spFrac = resolveCameraSpringArm(
              campusArtifacts.spatial,
              pivSx,
              _storyPivotWorld.y,
              pivSz,
              desSx,
              _storyDesWorld.y,
              desSz
            );
            _tourPos.lerpVectors(_storyPivotWorld, _storyDesWorld, Math.max(0.68, spFrac));
            _tourLook.copy(_storyMidWorld);
          } else {
            applyDetectiveOverShoulderCam(hx, hy, hz, avatar.group.rotation.y, 1.55, 0.45, 1.58, 3.0, 1.48, true);
          }
          isIndoorOcclusionShot = true;
        } else if (sceneSpec.storyKind === 'elevator_breakdown' && rectElev) {
          if (localU < 0.84) {
            const inBreakdown = localU >= 0.42 && localU < 0.72;
            const shakeX = inBreakdown ? Math.sin(elapsed * 37) * 0.018 : 0;
            const shakeY = inBreakdown ? Math.cos(elapsed * 45) * 0.016 : 0;
            const [ewx, ewz] = siteToWorld(
              rectElev.siteX + 0.68 + shakeX,
              rectElev.cabinCenterZ - 0.56
            );
            const [panelWx, panelWz] = siteToWorld(
              rectElev.siteX - 0.72,
              rectElev.cabinCenterZ + 0.42
            );
            const [doorWx, doorWz] = siteToWorld(
              rectElev.siteX,
              rectElev.cabinCenterZ + 0.95
            );
            const lookDoorP = localU >= 0.72 ? ease((localU - 0.72) / 0.12) : 0;
            _tourPos.set(ewx, rectElev.cabinY + 1.56 + shakeY, ewz);
            _tourLook.set(
              THREE.MathUtils.lerp(panelWx, doorWx, lookDoorP),
              rectElev.cabinY + THREE.MathUtils.lerp(1.42, 1.56, lookDoorP),
              THREE.MathUtils.lerp(panelWz, doorWz, lookDoorP)
            );
            _storyPivotWorld.copy(_tourLook);
            snapImmediate = true;
          } else {
            applyDetectiveOverShoulderCam(
              avatar.group.position.x,
              avatar.group.position.y,
              avatar.group.position.z,
              avatar.group.rotation.y,
              1.55,
              0.45,
              1.58,
              5.0,
              1.44,
              true
            );
            isIndoorOcclusionShot = true;
          }
        } else if (sceneSpec.storyKind === 'pc_battle_4f') {
          const inspectEase = localU < 0.46 ? 0 : ease(Math.min(1, (localU - 0.46) / 0.25));
          const arm4f = THREE.MathUtils.lerp(1.55, 1.24, inspectEase);
          applyDetectiveOverShoulderCam(
            avatar.group.position.x,
            avatar.group.position.y,
            avatar.group.position.z,
            avatar.group.rotation.y,
            arm4f,
            0.45,
            1.56,
            3.2,
            THREE.MathUtils.lerp(1.42, 1.15, inspectEase),
            true
          );
          isIndoorOcclusionShot = true;
        } else if (sceneSpec.storyKind === 'tech_drone_and_goal') {
          if (!inSecondBeat) {
            applyDetectiveOverShoulderCam(
              avatar.group.position.x,
              avatar.group.position.y,
              avatar.group.position.z,
              avatar.group.rotation.y,
              1.55,
              0.45,
              1.58,
              5.2,
              1.68,
              true
            );
            isIndoorOcclusionShot = true;
          } else {
            applyDetectiveOverShoulderCam(
              avatar.group.position.x,
              avatar.group.position.y,
              avatar.group.position.z,
              avatar.group.rotation.y,
              1.85,
              0.52,
              1.68,
              5.8,
              1.46,
              false
            );
            isIndoorOcclusionShot = false;
          }
        } else if (sceneSpec.storyKind === 'award_ceremony_6f') {
          if (!inSecondBeat) {
            applyDetectiveOverShoulderCam(
              avatar.group.position.x,
              avatar.group.position.y,
              avatar.group.position.z,
              avatar.group.rotation.y,
              1.65,
              0.52,
              1.62,
              4.6,
              1.48,
              true
            );
            isIndoorOcclusionShot = true;
          } else {
            const beatU = ease(THREE.MathUtils.clamp((localU - (splitU ?? 0.56)) / (1 - (splitU ?? 0.56)), 0, 1));
            const p0 = sceneSpec.secondaryStartPos ?? sceneSpec.startPos;
            const t0 = sceneSpec.secondaryStartTarget ?? sceneSpec.startTarget;
            _tourPos.set(
              THREE.MathUtils.lerp(p0[0], sceneSpec.endPos[0], beatU),
              THREE.MathUtils.lerp(p0[1], sceneSpec.endPos[1], beatU),
              THREE.MathUtils.lerp(p0[2], sceneSpec.endPos[2], beatU)
            );
            _tourLook.set(
              THREE.MathUtils.lerp(t0[0], sceneSpec.endTarget[0], beatU),
              THREE.MathUtils.lerp(t0[1], sceneSpec.endTarget[1], beatU),
              THREE.MathUtils.lerp(t0[2], sceneSpec.endTarget[2], beatU)
            );
            isIndoorOcclusionShot = false;
          }
        } else if (sceneSpec.midPos && sceneSpec.midTarget) {
          const t = ease(localU);
          const omt = 1 - t;
          const w0 = omt * omt;
          const w1 = 2 * omt * t;
          const w2 = t * t;
          _tourPos.set(
            w0 * sceneSpec.startPos[0] + w1 * sceneSpec.midPos[0] + w2 * sceneSpec.endPos[0],
            w0 * sceneSpec.startPos[1] + w1 * sceneSpec.midPos[1] + w2 * sceneSpec.endPos[1],
            w0 * sceneSpec.startPos[2] + w1 * sceneSpec.midPos[2] + w2 * sceneSpec.endPos[2]
          );
          _tourLook.set(
            w0 * sceneSpec.startTarget[0] + w1 * sceneSpec.midTarget[0] + w2 * sceneSpec.endTarget[0],
            w0 * sceneSpec.startTarget[1] + w1 * sceneSpec.midTarget[1] + w2 * sceneSpec.endTarget[1],
            w0 * sceneSpec.startTarget[2] + w1 * sceneSpec.midTarget[2] + w2 * sceneSpec.endTarget[2]
          );
        }

        if (isIndoorOcclusionShot) {
          applyCameraWallOcclusion(_storyPivotWorld, _tourPos, false);
        }

        // Disable OrbitControls during trailer so minDistance=12 never shoves indoor cameras outside walls
        controls.enabled = false;
        if (snapImmediate) {
          camera.position.copy(_tourPos);
          controls.target.copy(_tourLook);
        } else {
          camera.position.lerp(_tourPos, 1 - Math.exp(-11.0 * dt));
          controls.target.lerp(_tourLook, 1 - Math.exp(-12.0 * dt));
          if (isIndoorOcclusionShot) {
            applyCameraWallOcclusion(_storyPivotWorld, camera.position, false);
          }
        }
        camera.up.set(0, 1, 0);
        camera.lookAt(controls.target);

        // Keep HTML fade curtain completely transparent so recorded/viewed 3D frame stays 100% clean
        if (trailerFadeDomRef.current?.current) {
          trailerFadeDomRef.current.current.style.opacity = '0';
        }

        if (trailerElapsed >= TOTAL_TRAILER_SEC && !trailerCompletedEmitted) {
          trailerCompletedEmitted = true;
          onTrailerCompleteRef.current?.();
        }
      } else if (tourModeRef.current === 'vip' || autoTourRef.current) {
        const isVip = tourModeRef.current === 'vip';
        const durSec = isVip ? VIP_TOUR_DURATION_SEC : TOUR_DURATION_SEC;
        const stopsCount = isVip ? VIP_TOUR_STOPS.length : AUTO_TOUR_STOPS.length;
        const pCurve = isVip ? vipPosCurve : tourPosCurve;
        const lCurve = isVip ? vipLookCurve : tourLookCurve;

        tourElapsed = (tourElapsed + dt) % durSec;
        const rawU = tourElapsed / durSec;
        const segFloat = rawU * stopsCount;
        const segIdx = Math.floor(segFloat) % stopsCount;
        const localT = segFloat - Math.floor(segFloat);
        const easedLocal = localT - 0.08 * Math.sin(localT * Math.PI * 2);
        const smoothU = (segIdx + easedLocal) / stopsCount;

        if (segIdx !== lastEmittedStopIdx) {
          lastEmittedStopIdx = segIdx;
          onTourStopChangeRef.current?.(segIdx);
        }

        pCurve.getPointAt((smoothU + 1) % 1, _tourPos);
        lCurve.getPointAt((smoothU + 1) % 1, _tourLook);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _tourPos.x, 3.4, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _tourPos.y, 3.4, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _tourPos.z, 3.4, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _tourLook.x, 3.8, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _tourLook.y, 3.8, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _tourLook.z, 3.8, dt);

        controls.enabled = false;
        camera.up.set(0, 1, 0);
        camera.lookAt(controls.target);
      } else if (introFlyoverRef.current && !flyStateRef.current.active) {
        // Gentle scenic flyover sweeping past Rectorate main facade, dome & entrance arch during intro screen
        const sweepAngle = elapsed * 0.14;
        const arcSx = -78 + Math.sin(sweepAngle) * 38;
        const arcSy = 21.5 + Math.cos(sweepAngle * 0.7) * 3.5;
        const arcSz = 82 + Math.cos(sweepAngle) * 14;
        const arcPos = siteVecToWorld(arcSx, arcSy, arcSz);
        const arcLook = siteVecToWorld(-84, 10.5, 28);
        _tourPos.set(arcPos[0], arcPos[1], arcPos[2]);
        _tourLook.set(arcLook[0], arcLook[1], arcLook[2]);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _tourPos.x, 3.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _tourPos.y, 3.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _tourPos.z, 3.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _tourLook.x, 3.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _tourLook.y, 3.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _tourLook.z, 3.5, dt);
        controls.enabled = true;
        controls.update();
      } else {
        controls.enabled = true;
        controls.minDistance = 12;
        if (flyStateRef.current.active) {
          _targetPos.set(...flyStateRef.current.position);
          _targetLook.set(...flyStateRef.current.target);

          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            _targetPos.x,
            6.0,
            dt
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            _targetPos.y,
            6.0,
            dt
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            _targetPos.z,
            6.0,
            dt
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            _targetLook.x,
            6.0,
            dt
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            _targetLook.y,
            6.0,
            dt
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            _targetLook.z,
            6.0,
            dt
          );

          if (
            camera.position.distanceTo(_targetPos) < 0.35 &&
            controls.target.distanceTo(_targetLook) < 0.25
          ) {
            flyStateRef.current.active = false;
          }
        }
        controls.update();
      }

      // Dynamic wide FOV for indoor close-up trailer scenes & 1P/3P walk
      let desiredFov = 48;
      if (trailerSceneActive) {
        const scFov = CINEMA_TRAILER_SCENES[trailerSceneIdx];
        const inBeat2Fov = scFov.splitAtU !== undefined && trailerLocalU >= scFov.splitAtU;
        const useWideIndoorFov =
          scFov.storyKind === 'sprint_late' ||
          scFov.storyKind === 'dean_encounter' ||
          scFov.storyKind === 'elevator_breakdown' ||
          scFov.storyKind === 'pc_battle_4f' ||
          (scFov.storyKind === 'tech_drone_and_goal' && !inBeat2Fov) ||
          (scFov.storyKind === 'award_ceremony_6f' && !inBeat2Fov);
        desiredFov = useWideIndoorFov ? 62 : scFov.storyKind === 'tech_drone_and_goal' ? 54 : 48;
      } else if (navModeRef.current === 'walk') {
        const insideWalkNow = detectInsideBuildingAndFloor(playerSiteX, playerSiteZ, walkFeetY);
        desiredFov = insideWalkNow ? 60 : walkPerspectiveRef.current === 'first' ? 56 : 48;
      }
      if (Math.abs(camera.fov - desiredFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7.5, dt);
        camera.updateProjectionMatrix();
      }

      if (navModeRef.current !== 'walk' && tourModeRef.current !== 'trailer') {
        campusArtifacts.playerAvatar.setDetectiveMode(false);
        campusArtifacts.playerAvatar.group.visible = false;
        campusArtifacts.storyCast.setActive(false);
      }

      const showBeacons = navModeRef.current === 'walk' && tourModeRef.current !== 'trailer';
      const beaconPulse = 1 + Math.sin(elapsed * 3.5) * 0.1;
      for (let bIdx = 0; bIdx < campusArtifacts.doorBeacons.length; bIdx++) {
        const bcn = campusArtifacts.doorBeacons[bIdx];
        bcn.group.visible = showBeacons;
        if (showBeacons) {
          bcn.ring.scale.setScalar(beaconPulse);
          bcn.beam.rotation.y = elapsed * 1.4;
        }
      }

      skyDomeMesh.position.copy(camera.position);

      // 3. Waving Flags Animation (distance-culled)
      for (const flagEntry of campusArtifacts.flagMeshes) {
        flagEntry.mesh.getWorldPosition(_projVec);
        const flagDistSq = _projVec.distanceToSquared(camera.position);
        if (flagDistSq > 85 * 85) continue;
        if (flagDistSq > 25 * 25 && labelFrameCounter % 3 !== 0) continue;
        const posAttr = flagEntry.mesh.geometry.attributes
          .position as THREE.BufferAttribute;
        const base = flagEntry.basePositions;
        const w = flagEntry.width || 6.0;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const distRatio = Math.max(0, bx / w);
          const waveZ =
            Math.sin(bx * 0.9 - elapsed * 4.5 + by * 0.4) * 0.44 * distRatio;
          const droopY =
            Math.cos(bx * 0.6 - elapsed * 3.0) * 0.08 * distRatio;
          posAttr.setXYZ(i, bx, by + droopY, waveZ);
        }
        posAttr.needsUpdate = true;
      }

      // 4. Fountain Water Ripple, Jets & Ripples (skip beyond 45m)
      if (distFountain <= 45) {
        campusArtifacts.waterMesh.position.y =
          0.73 + Math.sin(elapsed * 2.4) * 0.02;

        for (let i = 0; i < campusArtifacts.fountainJets.length; i++) {
          const jet = campusArtifacts.fountainJets[i];
          const sy = 0.86 + Math.sin(elapsed * 5.2 + i * 1.4) * 0.16;
          jet.scale.set(1, sy, 1);
          jet.position.y = 1.98 + sy * 0.12;
        }

        for (let i = 0; i < campusArtifacts.fountainRipples.length; i++) {
          const ripple = campusArtifacts.fountainRipples[i];
          const phase = (elapsed * 0.72 + i * 0.33) % 1;
          const sc = 1 + phase * 3.8;
          ripple.scale.set(sc, sc, 1);
        }
      }

      // 5. Smart Day/Night & Schedule-Aware Campus Simulation
      const pedSpeedMult =
        bellRushRef.current || isBreakTime ? 1.42 : 1.0;

      for (let sIdx = 0; sIdx < campusArtifacts.seatedStudents.length; sIdx++) {
        campusArtifacts.seatedStudents[sIdx].visible =
          !isNightEmpty && !isTwilightThin;
      }
      for (let icIdx = 0; icIdx < campusArtifacts.indoorCharacters.length; icIdx++) {
        campusArtifacts.indoorCharacters[icIdx].visible = !isNightEmpty;
      }
      const hideGoalMatch =
        trailerSceneActive &&
        CINEMA_TRAILER_SCENES[trailerSceneIdx].storyKind === 'tech_drone_and_goal' &&
        trailerLocalU >= 0.44;
      campusArtifacts.simulation.update(dt, elapsed, playerSx, playerSz, {
        isNight: isNightEmpty,
        isTwilightThin,
        isBreakMode: isBreakTime,
        hideOutdoorFootball: hideGoalMatch,
      });

      // 5B. Interactive Hinged Doors (Proximity + Trailer Entrance Opening + Manual [E] Toggle, 25m range check)
      let closestWalkDoor: DoorPlaqueInfo | null = null;
      let closestWalkDist = 3.2;
      const isWalking = navModeRef.current === 'walk';
      const activeTrailerScene = trailerSceneActive
        ? CINEMA_TRAILER_SCENES[trailerSceneIdx]
        : null;
      const trailerDoorSite =
        activeTrailerScene && (trailerWalkActorPos || activeTrailerScene.openDoorsNear)
          ? (trailerWalkActorPos ?? activeTrailerScene.openDoorsNear!)
          : null;

      for (let dIdx = 0; dIdx < campusArtifacts.interactiveDoors.length; dIdx++) {
        const door = campusArtifacts.interactiveDoors[dIdx];
        if (trailerDoorSite) {
          const td = Math.hypot(door.siteX - trailerDoorSite[0], door.siteZ - trailerDoorSite[2]);
          const wantOpenTr = td < 5.5 && Math.abs(door.siteY - trailerDoorSite[1]) < 2.2;
          const targetAngTr = wantOpenTr ? door.openAngle : door.closedAngle;
          if (Math.abs(door.currentAngle - targetAngTr) > 0.002) {
            door.currentAngle = THREE.MathUtils.damp(door.currentAngle, targetAngTr, 9.0, dt);
            door.hingeGroup.rotation.y = door.currentAngle;
          }
          continue;
        }
        const dxD = door.siteX - playerSx;
        const dzD = door.siteZ - playerSz;
        const distSqD = dxD * dxD + dzD * dzD;
        if (!isWalking || distSqD > 625) {
          if (door.manualState) door.manualState = null;
          if (Math.abs(door.currentAngle - door.closedAngle) > 0.002) {
            door.currentAngle = THREE.MathUtils.damp(
              door.currentAngle,
              door.closedAngle,
              9.0,
              dt
            );
            door.hingeGroup.rotation.y = door.currentAngle;
          }
          continue;
        }
        const dist = Math.sqrt(distSqD);
        if (door.manualState && dist > 8.5) {
          door.manualState = null;
        }
        let wantOpen = false;
        if (Math.abs(door.siteY - walkFeetY) < 1.9) {
          if (door.manualState === 'open') {
            wantOpen = true;
          } else if (door.manualState === 'closed') {
            wantOpen = false;
          } else if (dist < 3.6) {
            wantOpen = true;
          }
          if (dist < closestWalkDist) {
            closestWalkDist = dist;
            closestWalkDoor = door.plaque;
          }
        }
        const targetAng = wantOpen ? door.openAngle : door.closedAngle;
        if (Math.abs(door.currentAngle - targetAng) > 0.002) {
          door.currentAngle = THREE.MathUtils.damp(
            door.currentAngle,
            targetAng,
            9.0,
            dt
          );
          door.hingeGroup.rotation.y = door.currentAngle;
        }
      }

      // 5C. Animate Working Elevators (Doors + Smooth Cabin Travel)
      let nearbyElevatorState: ElevatorHudState | null = null;
      for (let eIdx = 0; eIdx < campusArtifacts.elevators.length; eIdx++) {
        const elev = campusArtifacts.elevators[eIdx];
        if (
          trailerSceneActive &&
          activeTrailerScene?.elevatorRide?.buildingId === elev.buildingId
        ) {
          // Handled inside Scene 3 elevator breakdown choreography
          continue;
        }
        if (elev.doorHoldTimer > 0) {
          elev.doorHoldTimer = Math.max(0, elev.doorHoldTimer - dt);
        }

        const nearElev =
          isWalking && Math.hypot(playerSx - elev.siteX, playerSz - elev.doorSiteZ) < 4.2;
        if (nearElev) {
          nearbyElevatorState = {
            buildingId: elev.buildingId,
            maxFloors: elev.maxFloors,
            currentFloor: elev.currentFloor,
            targetFloor: elev.targetFloor,
            moving: elev.moving,
          };
        }

        let maxDoorOpen = 0;
        for (let sIdx = 0; sIdx < elev.doors.length; sIdx++) {
          const slice = elev.doors[sIdx];
          const nearThisFloorDoor =
            isWalking &&
            Math.hypot(playerSx - elev.siteX, playerSz - elev.doorSiteZ) < 3.4 &&
            Math.abs(walkFeetY - slice.floorY) < 1.6;
          const wantOpen =
            !elev.moving &&
            elev.currentFloor === slice.floor &&
            (elev.doorHoldTimer > 0 || nearThisFloorDoor);

          slice.openRatio = THREE.MathUtils.damp(slice.openRatio, wantOpen ? 1 : 0, 8.5, dt);
          if (slice.openRatio > maxDoorOpen) maxDoorOpen = slice.openRatio;
          slice.leftLeaf.position.x = slice.closedLeftX - slice.openRatio * 0.78;
          slice.rightLeaf.position.x = slice.closedRightX + slice.openRatio * 0.78;
          slice.indicatorMat.color.setHex(
            elev.currentFloor === slice.floor ? 0x10b981 : elev.moving ? 0xf59e0b : 0x38bdf8
          );
        }

        if (elev.moving && maxDoorOpen < 0.08) {
          const destY = elev.floorHeights[elev.targetFloor - 1];
          const diff = destY - elev.cabinY;
          const step = Math.sign(diff) * Math.min(Math.abs(diff), 4.2 * dt);
          elev.cabinY += step;
          elev.cabinGroup.position.y = elev.cabinY;

          // Update displayed floor dynamically as cabin passes each slab
          let nearestF = elev.currentFloor;
          let bestDiff = 999;
          for (let f = 0; f < elev.floorHeights.length; f++) {
            const d = Math.abs(elev.floorHeights[f] - elev.cabinY);
            if (d < bestDiff) {
              bestDiff = d;
              nearestF = f + 1;
            }
          }
          elev.currentFloor = nearestF;

          if (Math.abs(destY - elev.cabinY) < 0.025) {
            elev.cabinY = destY;
            elev.cabinGroup.position.y = destY;
            elev.currentFloor = elev.targetFloor;
            elev.moving = false;
            elev.doorHoldTimer = 4.2;
          }
        }

        const flStr = (Math.min(4, Math.max(1, elev.currentFloor)) + '') as '1' | '2' | '3' | '4';
        const targetDispTex = elev.floorDisplayTextures[flStr];
        if (elev.floorDisplayMat.map !== targetDispTex) {
          elev.floorDisplayMat.map = targetDispTex;
          elev.floorDisplayMat.needsUpdate = true;
        }
      }

      const elevKey = nearbyElevatorState
        ? `${nearbyElevatorState.buildingId}:${nearbyElevatorState.currentFloor}:${nearbyElevatorState.targetFloor}:${nearbyElevatorState.moving}`
        : '';
      if (elevKey !== lastElevatorKey) {
        lastElevatorKey = elevKey;
        onElevatorStateRef.current?.(nearbyElevatorState);
      }

      // 5D. Walk-mode Crosshair Raycast for [E] Interaction Prompt
      if (isWalking && labelFrameCounter % 4 === 0) {
        let nextPrompt: ActiveInteractPrompt | null = null;
        interactRaycaster.setFromCamera(_centerNdc, camera);
        const hits = interactRaycaster.intersectObjects(
          campusArtifacts.interactableMeshes,
          false
        );
        const hit = hits.find((h) => isObjectVisibleInTree(h.object));
        if (hit && hit.object.userData.interactable) {
          const raw = hit.object.userData.interactable as ActiveInteractPrompt;
          if (raw.kind === 'door' && raw.doorId) {
            const dEntry = campusArtifacts.interactiveDoors.find((d) => d.id === raw.doorId);
            const isOpenNow =
              dEntry !== undefined &&
              Math.abs(dEntry.currentAngle - dEntry.closedAngle) > 0.35;
            nextPrompt = {
              ...raw,
              labelRu: isOpenNow ? 'Закрыть дверь' : 'Открыть дверь',
              labelTj: isOpenNow ? 'Пӯшидани дар' : 'Кушодани дар',
            };
          } else {
            nextPrompt = raw;
          }
        } else if (nearbyElevatorState) {
          nextPrompt = {
            id: `elev_prox_${nearbyElevatorState.buildingId}`,
            kind: 'elevator',
            labelRu: `Выбрать этаж (1–${nearbyElevatorState.maxFloors})`,
            labelTj: `Интихоби ошёна (1–${nearbyElevatorState.maxFloors})`,
            subRu: `Лифт · Сейчас ${nearbyElevatorState.currentFloor} эт.`,
            subTj: `Лифт · Ҳозир ошёнаи ${nearbyElevatorState.currentFloor}`,
            buildingId: nearbyElevatorState.buildingId,
            elevatorBuildingId: nearbyElevatorState.buildingId,
          };
        }

        activeInteractTarget = nextPrompt;
        const nextKey = nextPrompt ? `${nextPrompt.id}:${nextPrompt.labelRu}` : '';
        if (nextKey !== lastInteractKey) {
          lastInteractKey = nextKey;
          onInteractPromptRef.current?.(nextPrompt);
        }
      } else if (!isWalking && lastInteractKey !== '') {
        activeInteractTarget = null;
        lastInteractKey = '';
        onInteractPromptRef.current?.(null);
      }

      if (isWalking && !hoverPlaqueActive && labelFrameCounter % 3 === 0) {
        if (closestWalkDoor) {
          const [dwX, dwY, dwZ] = siteVecToWorld(
            closestWalkDoor.siteX,
            closestWalkDoor.siteY,
            closestWalkDoor.siteZ
          );
          _projVec.set(dwX, dwY, dwZ);
          _projVec.project(camera);
          const inFront = _projVec.z >= -1 && _projVec.z <= 1;
          const vw = renderer.domElement.clientWidth;
          const vh = renderer.domElement.clientHeight;
          const sx = ((_projVec.x + 1) * 0.5) * vw;
          const sy = ((-_projVec.y + 1) * 0.5) * vh;
          onDoorHoverRef.current?.(
            inFront
              ? { ...closestWalkDoor, screenX: sx, screenY: sy }
              : closestWalkDoor
          );
        } else {
          onDoorHoverRef.current?.(null);
        }
      }

      for (let pIdx = 0; pIdx < campusArtifacts.pedestrians.length; pIdx++) {
        const ped = campusArtifacts.pedestrians[pIdx];
        const showPed = !isNightEmpty && (!isTwilightThin || pIdx < 2);
        ped.group.visible = showPed;
        if (!showPed) continue;

        const dxCam = ped.currentX - playerSx;
        const dzCam = ped.currentZ - playerSz;
        const nearCam = dxCam * dxCam + dzCam * dzCam <= 625;
        if (!nearCam && (labelFrameCounter + pIdx) % 4 !== 0) {
          continue;
        }
        const stepDt = nearCam ? dt : dt * 4;

        const effSpeed = ped.speed * pedSpeedMult;
        ped.distance = (ped.distance + effSpeed * stepDt) % ped.totalLength;
        let rem = ped.distance;
        let segIdx = 0;
        while (
          segIdx < ped.segLengths.length - 1 &&
          rem > ped.segLengths[segIdx]
        ) {
          rem -= ped.segLengths[segIdx];
          segIdx++;
        }
        const a = ped.waypoints[segIdx];
        const b = ped.waypoints[(segIdx + 1) % ped.waypoints.length];
        const segLen = Math.max(0.01, ped.segLengths[segIdx]);
        const frac = rem / segLen;
        let px = a[0] + (b[0] - a[0]) * frac;
        let pz = a[1] + (b[1] - a[1]) * frac;

        // Gentle steering around the player when in Walk mode within 25m
        if (nearCam && isWalking) {
          const dxP = px - playerSx;
          const dzP = pz - playerSz;
          const distSq = dxP * dxP + dzP * dzP;
          if (distSq > 0.001 && distSq < 5.0) {
            const d = Math.sqrt(distSq);
            const push = (2.25 - d) * 0.65;
            px += (dxP / d) * push;
            pz += (dzP / d) * push;
          }
        }

        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - ped.currentYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ped.currentYaw += diff * Math.min(1, stepDt * 8);

        const pedY = getWalkGroundHeight(campusArtifacts.spatial, px, pz);
        ped.currentX = px;
        ped.currentZ = pz;
        ped.group.position.set(px, pedY, pz);
        ped.group.rotation.y = ped.currentYaw;

        if (nearCam) {
          ped.walkPhase += effSpeed * stepDt * 4.2;
          const swing = Math.sin(ped.walkPhase) * 0.52;
          ped.leftLeg.rotation.x = swing;
          ped.rightLeg.rotation.x = -swing;
          ped.leftArm.rotation.x = -swing * 0.8;
          ped.rightArm.rotation.x = swing * 0.8;
        }
      }

      // 6. Sleek Modern Cars on Tashkent Avenue (lighter traffic at night)
      for (let cIdx = 0; cIdx < campusArtifacts.cars.length; cIdx++) {
        const car = campusArtifacts.cars[cIdx];
        const showCar = !isNightEmpty || cIdx % 3 === 0;
        car.group.visible = showCar;
        if (!showCar) continue;
        car.x += car.direction * car.speed * dt;
        if (car.direction === 1 && car.x > car.maxX) {
          car.x = car.minX;
        } else if (car.direction === -1 && car.x < car.minX) {
          car.x = car.maxX;
        }
        car.group.position.x = car.x;
      }

      // 7. Selection Ring & Active 3D Route Animation (Beads + Directional Chevrons)
      if (selectionRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 3.2) * 0.04;
        selectionRing.scale.set(pulse, 1, pulse);
      }
      if (routeCurve && routeBeads.length > 0) {
        const n = routeBeads.length;
        for (let i = 0; i < n; i++) {
          const u = ((elapsed * 0.14 + i / n) % 1 + 1) % 1;
          routeCurve.getPointAt(u, _beadPos);
          routeBeads[i].position.copy(_beadPos);
        }
        const cn = routeChevrons.length;
        for (let i = 0; i < cn; i++) {
          const u = ((elapsed * 0.1 + i / cn) % 1 + 1) % 1;
          routeCurve.getPointAt(u, _chevronPos);
          routeCurve.getTangentAt(u, _chevronTan);
          routeChevrons[i].position.set(_chevronPos.x, _chevronPos.y + 0.2, _chevronPos.z);
          _chevronLook.copy(_chevronPos).add(_chevronTan);
          routeChevrons[i].lookAt(_chevronLook.x, _chevronPos.y + 0.2, _chevronLook.z);
        }
        if (routeEndBeacon) {
          const endPulse = 1 + Math.sin(elapsed * 4.2) * 0.12;
          routeEndBeacon.scale.set(endPulse, 1, endPulse);
        }
        if (routeStartBeacon) {
          const startPulse = 1 + Math.cos(elapsed * 3.2) * 0.08;
          routeStartBeacon.scale.set(startPulse, 1, startPulse);
        }
      }

      renderer.render(scene, camera);

      if (
        tourModeRef.current === 'trailer' &&
        trailerRecorderDomRef.current?.current?.isRecording()
      ) {
        const totalProg = Math.min(1, trailerElapsed / TOTAL_TRAILER_SEC);
        const curSc = CINEMA_TRAILER_SCENES[trailerSceneIdx];
        const subText =
          langRef.current === 'ru'
            ? curSc.subtitleRu
            : langRef.current === 'en'
              ? curSc.subtitleEn
              : curSc.subtitleTj;
        trailerRecorderDomRef.current.current.drawFrame(renderer.domElement, subText);
        if (labelFrameCounter % 4 === 0) {
          onTrailerRecordProgressRef.current?.(Math.round(totalProg * 100));
        }
      }

      // 8. Throttled Screen-Projected Bilingual Building Labels
      labelFrameCounter++;
      if (layersRef.current.buildingLabels && labelFrameCounter % 3 === 0) {
        const vw = renderer.domElement.clientWidth;
        const vh = renderer.domElement.clientHeight;
        const nextLabels: ProjectedLabel[] = [];
        for (const b of CAMPUS_BUILDINGS) {
          const yOffset = b.stories * 3.6 + 5;
          _projVec.set(b.localPos[0], yOffset, b.localPos[1]);
          _projVec.project(camera);
          const inFront = _projVec.z >= -1 && _projVec.z <= 1;
          const sx = ((_projVec.x + 1) * 0.5) * vw;
          const sy = ((-_projVec.y + 1) * 0.5) * vh;
          const onScreen =
            inFront && sx > 60 && sx < vw - 60 && sy > 60 && sy < vh - 95;
          nextLabels.push({
            id: b.id,
            nameTj: b.nameTj,
            nameRu: b.nameRu,
            code: b.code,
            x: sx,
            y: sy,
            visible: onScreen,
            selected: b.id === selectedIdRef.current,
          });
        }
        setLabels(nextLabels);
      }

      // 9. Throttled Real-Time GPS Telemetry, Live Route Progress & Dynamic Culling
      targetEmitCounter++;
      telemetryEmitCounter++;
      const isWalkModeTelemetry = navModeRef.current === 'walk';
      const [refWPosX, refWPosZ] = isWalkModeTelemetry
        ? siteToWorld(playerSiteX, playerSiteZ)
        : [
            navModeRef.current === 'orbit' && !trailerSceneActive
              ? controls.target.x
              : camera.position.x,
            navModeRef.current === 'orbit' && !trailerSceneActive
              ? controls.target.z
              : camera.position.z,
          ];
      const refWorldX = refWPosX;
      const refWorldZ = refWPosZ;

      if (trailerSceneActive || labelFrameCounter % 4 === 0) {
        const isWalkNow = navModeRef.current === 'walk';
        const cullRefX = refWPosX;
        const cullRefZ = refWPosZ;
        const [cSx, cSz] = isWalkNow
          ? [playerSiteX, playerSiteZ]
          : worldToSite(cullRefX, cullRefZ);

        // Tour / Trailer interior cutaway & X-Ray inspection override
        let inspectBuildingId: string | null = null;
        let inspectFloor: number | null = null;
        let keepFullExterior = false;
        if (tourModeRef.current === 'vip') {
          const vipStop = VIP_TOUR_STOPS[Math.max(0, lastEmittedStopIdx)] ?? VIP_TOUR_STOPS[0];
          inspectBuildingId = vipStop.inspectBuildingId ?? null;
          inspectFloor = vipStop.inspectFloor ?? null;
        } else if (trailerSceneActive) {
          const trScene = CINEMA_TRAILER_SCENES[trailerSceneIdx];
          const inBeat2 =
            trScene.splitAtU !== undefined && trailerLocalU >= trScene.splitAtU;
          inspectBuildingId = inBeat2
            ? (trScene.secondaryInspectBuildingId ?? (trScene.secondaryKeepFullExterior ? null : (trScene.inspectBuildingId ?? null)))
            : (trScene.inspectBuildingId ?? null);
          inspectFloor = inBeat2
            ? (trScene.secondaryInspectFloor ?? (trScene.secondaryKeepFullExterior ? null : (trScene.inspectFloor ?? null)))
            : (trScene.inspectFloor ?? null);
          if (trScene.storyKind === 'elevator_breakdown') {
            if (trailerLocalU < 0.28) {
              inspectFloor = 1;
            } else if (trailerLocalU < 0.42) {
              inspectFloor = 2;
            } else if (trailerLocalU < 0.72) {
              inspectFloor = 3;
            } else {
              inspectFloor = 4;
            }
          }
          keepFullExterior =
            trScene.storyKind === 'sprint_late' && trailerLocalU >= 0.6
              ? false
              : inBeat2 && trScene.secondaryKeepFullExterior !== undefined
                ? Boolean(trScene.secondaryKeepFullExterior)
                : Boolean(trScene.keepFullExterior);
        }

        const effectiveXrayNow = trailerSceneActive ? trailerEffectiveXray : xrayRef.current;
        campusArtifacts.setXrayMode(effectiveXrayNow);

        const nextInspectKey = `${inspectBuildingId ?? ''}:${inspectFloor ?? ''}:${keepFullExterior ? 1 : 0}:${effectiveXrayNow ? 1 : 0}`;
        if (nextInspectKey !== activeInspectKey) {
          activeInspectKey = nextInspectKey;
          if (effectiveXrayNow) {
            campusArtifacts.setFloorCutaway('all', false);
          } else if (inspectFloor && !keepFullExterior) {
            campusArtifacts.setFloorCutaway(inspectFloor as FloorSelection, true);
          } else if (trailerSceneActive) {
            campusArtifacts.setFloorCutaway('all', false);
          } else {
            campusArtifacts.setFloorCutaway(selectedFloorRef.current, cutawayRef.current);
          }
        }

        const insideCulling = isWalkNow
          ? detectInsideBuildingAndFloor(cSx, cSz, walkFeetY)
          : inspectBuildingId
            ? { buildingId: inspectBuildingId, floor: inspectFloor ?? 1 }
            : null;
        const effectiveSelFloor: FloorSelection = effectiveXrayNow
          ? 'all'
          : inspectFloor && !keepFullExterior
            ? (inspectFloor as FloorSelection)
            : trailerSceneActive
              ? 'all'
              : selectedFloorRef.current;
        const effectiveCutaway = effectiveXrayNow
          ? false
          : inspectFloor && !keepFullExterior
            ? true
            : trailerSceneActive
              ? false
              : cutawayRef.current;

        campusArtifacts.updateDynamicCulling(
          cSx,
          cSz,
          insideCulling?.buildingId ?? null,
          insideCulling?.floor ?? null,
          effectiveSelFloor,
          effectiveCutaway,
          effectiveXrayNow,
          isWalkNow || Boolean(inspectBuildingId)
        );
      }

      if (telemetryEmitCounter % 8 === 0) {
        const [tSx, tSz] = isWalkModeTelemetry
          ? [playerSiteX, playerSiteZ]
          : worldToSite(refWorldX, refWorldZ);
        const geo = localToLatLon(refWorldX, refWorldZ);
        _orbitLookDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        const siteHeadingRad =
          Math.atan2(_orbitLookDir.x, -_orbitLookDir.z) + CAMPUS_TILT_RAD;
        const headingDeg =
          ((THREE.MathUtils.radToDeg(siteHeadingRad) % 360) + 360) % 360;
        const zone = detectCampusZone(tSx, tSz);
        const groundH =
          navModeRef.current === 'walk'
            ? walkFeetY
            : getWalkGroundHeight(campusArtifacts.spatial, tSx, tSz);
        const altM =
          navModeRef.current === 'walk'
            ? Math.round((walkFeetY + 1.7) * 10) / 10
            : Math.max(0, Math.round(camera.position.y - groundH));
        const insideBuilding =
          navModeRef.current === 'walk'
            ? detectInsideBuildingAndFloor(tSx, tSz, walkFeetY)
            : null;

        onTelemetryRef.current?.({
          siteX: tSx,
          siteZ: tSz,
          altitudeM: altM,
          headingDeg: Math.round(headingDeg),
          speedKmh: Math.round(currentSpeedKmh),
          zoneRu: zone.zoneRu,
          zoneTj: zone.zoneTj,
          lat: geo.lat,
          lng: geo.lng,
          insideBuildingId: insideBuilding?.buildingId ?? null,
          activeFloor: insideBuilding?.floor ?? null,
        });

        const curRoute = activeRouteRef.current;
        if (curRoute && onRouteProgressRef.current) {
          const destMeta = CAMPUS_BUILDINGS.find((b) => b.id === curRoute.toId);
          const progress = computeLiveRouteProgress(
            curRoute,
            tSx,
            tSz,
            destMeta?.nameRu ?? curRoute.toId,
            destMeta?.nameTj ?? curRoute.toId
          );
          onRouteProgressRef.current(progress);
        }
      }

      if (targetEmitCounter % 15 === 0) {
        const geo = localToLatLon(refWorldX, refWorldZ);
        if (
          Math.abs(geo.lat - lastEmittedLat) > 0.00004 ||
          Math.abs(geo.lng - lastEmittedLng) > 0.00004
        ) {
          lastEmittedLat = geo.lat;
          lastEmittedLng = geo.lng;
          onTargetChangeRef.current(geo);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleWalkKeyDown);
      window.removeEventListener('keyup', handleWalkKeyUp);
      window.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener(
        'webglcontextlost',
        handleContextLost
      );
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        handleContextRestored
      );
      onRegisterCaptureRef.current?.(null);
      clearActiveRouteMeshes();
      wallFadeMat.dispose();
      controls.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      campusArtifacts.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envMap.dispose();
      textureRegistry.disposeAll();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden touch-none bg-black flex items-center justify-center">
      {/* Isolated WebGL mount container (auto-crops cleanly to 9:16 for Stories recording when active) */}
      <div
        ref={mountRef}
        className={`touch-none transition-all duration-300 ${
          storiesAspectMode
            ? 'w-[min(100vw,calc(100dvh*9/16))] h-full border-x border-white/15 shadow-2xl'
            : 'w-full h-full'
        }`}
      />

      {/* Walk Mode HUD Bar (1P First-Person Default + 1P/3P Toggle) */}
      {navigationMode === 'walk' && !photoMode && tourMode !== 'trailer' && (
        <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 max-w-[94vw]">
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 rounded-lg border border-amber-400/35 bg-[rgba(15,23,42,0.92)] px-3 py-1.5 text-xs text-slate-200 shadow-xl">
            <span className="font-semibold text-amber-300 whitespace-nowrap">
              {lang === 'ru' ? 'Прогулка' : lang === 'en' ? 'Walk Mode' : 'Сайругашт'}
            </span>
            <span className="text-slate-300 hidden md:inline whitespace-nowrap">
              {lang === 'ru'
                ? 'WASD · Space прыжок · Shift бег · C вид'
                : lang === 'en'
                  ? 'WASD · Space jump · Shift sprint · C view'
                  : 'WASD · Space ҷаҳиш · Shift давидан · C намуд'}
            </span>
            {onToggleWalkPerspective && (
              <button
                type="button"
                onClick={() => onToggleWalkPerspective()}
                title={
                  lang === 'ru'
                    ? 'Переключить вид 1P / 3P (клавиша C)'
                    : lang === 'en'
                      ? 'Switch 1P / 3P view (Key C)'
                      : 'Тағйири намуди 1P / 3P (тугмаи C)'
                }
                className="rounded px-2 py-0.5 text-[11px] font-semibold bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/35 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
              >
                <span>1P / 3P</span>
                <span className="text-amber-300 font-bold">
                  · {walkPerspective === 'first' ? '1P' : '3P'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onExitWalkMode?.()}
              className="rounded px-2 py-0.5 text-[11px] font-medium bg-white/10 hover:bg-white/20 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {lang === 'ru' ? 'Выйти (Esc)' : lang === 'en' ? 'Exit (Esc)' : 'Баромад (Esc)'}
            </button>
          </div>
        </div>
      )}

      {/* Projected Floating Bilingual Building Labels */}
      {layers.buildingLabels && !photoMode && tourMode !== 'trailer' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {labels.map((lbl) =>
            lbl.visible ? (
              <button
                key={lbl.id}
                type="button"
                onClick={() => onSelectBuilding(lbl.id)}
                style={{
                  transform: `translate3d(${lbl.x.toFixed(1)}px, ${lbl.y.toFixed(1)}px, 0) translate(-50%, -100%)`,
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md border text-left transition-colors shadow-md cursor-pointer ${
                  lbl.selected
                    ? 'bg-[#d99b26] border-amber-200 text-slate-950'
                    : 'bg-[rgba(15,23,42,0.88)] border-white/15 text-slate-100 hover:border-amber-400/70'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight whitespace-nowrap">
                  <span className="font-mono-tabular opacity-75">{lbl.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{lang === 'ru' ? lbl.nameRu : lbl.nameTj}</span>
                </div>
                <div
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    lbl.selected ? 'text-slate-900/85' : 'text-slate-300'
                  }`}
                >
                  {lang === 'ru' ? lbl.nameTj : lbl.nameRu}
                </div>
              </button>
            ) : null
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 text-slate-200 text-sm">
          {lang === 'ru'
            ? 'Контекст WebGL приостановлен. Восстанавливаем 3D-сцену...'
            : lang === 'en'
              ? 'WebGL rendering context paused. Restoring 3D viewport...'
              : 'Контексти WebGL боздошта шуд. Саҳна барқарор мешавад...'}
        </div>
      )}
    </div>
  );
};
