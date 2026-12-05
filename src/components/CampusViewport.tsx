import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  CAMPUS_BUILDINGS,
  CAMPUS_TILT_RAD,
  localToLatLon,
  siteVecToWorld,
} from '../data/campusData';
import {
  buildCampusArchitecture,
  buildOsmContextGroup,
  type CampusBuildArtifacts,
} from '../three/campusBuilders';
import {
  TextureRegistry,
  createArchitecturalBaseTexture,
  loadAlignedSatelliteOverlay,
} from '../three/textures';
import type {
  LayerVisibility,
  LightingMode,
  NavigationMode,
  OsmDataset,
  ProjectedLabel,
} from '../types/campus';

interface CampusViewportProps {
  lightingMode: LightingMode;
  navigationMode: NavigationMode;
  layers: LayerVisibility;
  selectedBuildingId: string | null;
  cameraCommand: {
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null;
  osmData: OsmDataset;
  onSelectBuilding: (id: string | null) => void;
  onCameraTargetChange: (coords: { lat: number; lng: number }) => void;
  onExitWalkMode?: () => void;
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
const _sunFromVec = new THREE.Vector3();
const _sunToVec = new THREE.Vector3();
const _sunDirNorm = new THREE.Vector3();
const _rimColor = new THREE.Color();
const _walkForward = new THREE.Vector3();
const _walkRight = new THREE.Vector3();
const _walkMove = new THREE.Vector3();
const _orbitLookDir = new THREE.Vector3();
const _walkerDummy = new THREE.Object3D();

const OVERVIEW_POS = siteVecToWorld(2, 136, 208);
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

const LIGHTING_PRESETS: Record<LightingMode, LightingPresetSpec> = {
  day: {
    skyHex: 0xc2d8ee,
    skyTopHex: 0x5c94d4,
    sunHex: 0xffe4b5,
    sunIntensity: 2.55,
    sunPos: [-125, 115, 155],
    hemiSkyHex: 0x93c5fd,
    hemiGroundHex: 0x8a7558,
    hemiIntensity: 0.96,
    rimHex: 0x93c5fd,
    rimIntensity: 0.4,
    envIntensity: 1.0,
    windowEmissive: 0.0,
    lampEmissive: 0.08,
    plazaGlow: 0,
    fogDensity: 0.00072,
    exposure: 1.06,
    bloomStrength: 0.16,
    bloomThreshold: 0.92,
    sunGlow: 0.32,
  },
  sunset: {
    skyHex: 0xd98a6c,
    skyTopHex: 0x3b4d7b,
    sunHex: 0xff9a52,
    sunIntensity: 2.15,
    sunPos: [-190, 58, 120],
    hemiSkyHex: 0xfdba74,
    hemiGroundHex: 0x3f2e3e,
    hemiIntensity: 0.8,
    rimHex: 0xfb923c,
    rimIntensity: 0.5,
    envIntensity: 0.68,
    windowEmissive: 0.65,
    lampEmissive: 1.65,
    plazaGlow: 85,
    fogDensity: 0.00105,
    exposure: 1.05,
    bloomStrength: 0.28,
    bloomThreshold: 0.84,
    sunGlow: 0.55,
  },
  night: {
    skyHex: 0x0b1528,
    skyTopHex: 0x040814,
    sunHex: 0x8bb4e8,
    sunIntensity: 0.58,
    sunPos: [-90, 145, -110],
    hemiSkyHex: 0x1e3a5f,
    hemiGroundHex: 0x0f172a,
    hemiIntensity: 0.55,
    rimHex: 0x60a5fa,
    rimIntensity: 0.28,
    envIntensity: 0.24,
    windowEmissive: 1.45,
    lampEmissive: 2.8,
    plazaGlow: 240,
    fogDensity: 0.00125,
    exposure: 1.02,
    bloomStrength: 0.42,
    bloomThreshold: 0.76,
    sunGlow: 0.06,
  },
};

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

function copySnapshot(
  dst: LightingStateSnapshot,
  src: LightingStateSnapshot
): void {
  dst.skyColor.copy(src.skyColor);
  dst.skyTopColor.copy(src.skyTopColor);
  dst.sunColor.copy(src.sunColor);
  dst.sunIntensity = src.sunIntensity;
  dst.sunPos.copy(src.sunPos);
  dst.hemiSky.copy(src.hemiSky);
  dst.hemiGround.copy(src.hemiGround);
  dst.hemiIntensity = src.hemiIntensity;
  dst.rimColor.copy(src.rimColor);
  dst.rimIntensity = src.rimIntensity;
  dst.envIntensity = src.envIntensity;
  dst.windowEmissive = src.windowEmissive;
  dst.lampEmissive = src.lampEmissive;
  dst.plazaGlow = src.plazaGlow;
  dst.fogDensity = src.fogDensity;
  dst.exposure = src.exposure;
  dst.bloomStrength = src.bloomStrength;
  dst.bloomThreshold = src.bloomThreshold;
  dst.sunGlow = src.sunGlow;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
  lightingMode,
  navigationMode,
  layers,
  selectedBuildingId,
  cameraCommand,
  osmData,
  onSelectBuilding,
  onCameraTargetChange,
  onExitWalkMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [contextLost, setContextLost] = useState(false);

  // Mutable refs so React UI updates never re-initialize the WebGL canvas
  const lightingRef = useRef<LightingMode>(lightingMode);
  const navModeRef = useRef<NavigationMode>(navigationMode);
  const layersRef = useRef<LayerVisibility>(layers);
  const selectedIdRef = useRef<string | null>(selectedBuildingId);
  const onSelectRef = useRef(onSelectBuilding);
  const onTargetChangeRef = useRef(onCameraTargetChange);
  const onExitWalkRef = useRef(onExitWalkMode);

  lightingRef.current = lightingMode;
  navModeRef.current = navigationMode;
  layersRef.current = layers;
  selectedIdRef.current = selectedBuildingId;
  onSelectRef.current = onSelectBuilding;
  onTargetChangeRef.current = onCameraTargetChange;
  onExitWalkRef.current = onExitWalkMode;

  const flyStateRef = useRef<{
    active: boolean;
    position: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    position: OVERVIEW_POS,
    target: OVERVIEW_TARGET,
  });

  const osmLayerUpdaterRef = useRef<((data: OsmDataset) => void) | null>(null);
  const visibilitySyncRef = useRef<(() => void) | null>(null);
  const walkModeSyncRef = useRef<((mode: NavigationMode) => void) | null>(null);

  useEffect(() => {
    if (!cameraCommand) return;
    flyStateRef.current = {
      active: true,
      position: cameraCommand.position,
      target: cameraCommand.target,
    };
  }, [cameraCommand]);

  useEffect(() => {
    osmLayerUpdaterRef.current?.(osmData);
  }, [osmData]);

  useEffect(() => {
    visibilitySyncRef.current?.();
  }, [layers, selectedBuildingId]);

  useEffect(() => {
    walkModeSyncRef.current?.(navigationMode);
  }, [navigationMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const initialPreset = LIGHTING_PRESETS[lightingRef.current];
    scene.background = new THREE.Color(initialPreset.skyHex);
    scene.fog = new THREE.FogExp2(
      initialPreset.skyHex,
      initialPreset.fogDensity
    );

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.4, 2000);
    camera.position.set(...OVERVIEW_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialPreset.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
    scene.environmentIntensity = initialPreset.envIntensity;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textureRegistry = new TextureRegistry();

    // Procedural Atmospheric Sky Dome
    const skyUniforms = {
      uTopColor: { value: new THREE.Color(initialPreset.skyTopHex) },
      uHorizonColor: { value: new THREE.Color(initialPreset.skyHex) },
      uSunColor: { value: new THREE.Color(initialPreset.sunHex) },
      uSunDir: {
        value: new THREE.Vector3(...initialPreset.sunPos).normalize(),
      },
      uSunGlow: { value: initialPreset.sunGlow },
    };
    const skyDomeGeo = new THREE.SphereGeometry(950, 32, 16);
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

    // Lighting Rig (Golden-hour warm key + hemisphere + cool rim)
    const hemiLight = new THREE.HemisphereLight(
      initialPreset.hemiSkyHex,
      initialPreset.hemiGroundHex,
      initialPreset.hemiIntensity
    );
    hemiLight.position.set(0, 120, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(
      initialPreset.sunHex,
      initialPreset.sunIntensity
    );
    sunLight.position.set(...initialPreset.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 15;
    sunLight.shadow.camera.far = 620;
    sunLight.shadow.camera.left = -220;
    sunLight.shadow.camera.right = 220;
    sunLight.shadow.camera.top = 220;
    sunLight.shadow.camera.bottom = -220;
    sunLight.shadow.radius = 2.6;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(
      initialPreset.rimHex,
      initialPreset.rimIntensity
    );
    rimLight.position.set(-140, 80, -180);
    scene.add(rimLight);

    // Nighttime plaza & stele accent point lights (site-aligned coordinates)
    const rectorateNightLight = new THREE.PointLight(0xffb74d, 0, 105, 1.6);
    rectorateNightLight.position.set(...siteVecToWorld(-74, 18, 48));
    scene.add(rectorateNightLight);

    const b5NightLight = new THREE.PointLight(0xffcf70, 0, 105, 1.6);
    b5NightLight.position.set(...siteVecToWorld(42, 18, -74));
    scene.add(b5NightLight);

    const steleNightLight = new THREE.PointLight(0xffd27d, 0, 85, 1.6);
    steleNightLight.position.set(...siteVecToWorld(162, 14, 104));
    scene.add(steleNightLight);

    // Ground Terrain Base Plane (Architectural Base)
    const baseTerrainGeo = new THREE.PlaneGeometry(1400, 1400);
    const baseTerrainMat = new THREE.MeshStandardMaterial({
      map: createArchitecturalBaseTexture(textureRegistry, maxAnisotropy),
      roughness: 0.94,
      metalness: 0.02,
    });
    const baseTerrainMesh = new THREE.Mesh(baseTerrainGeo, baseTerrainMat);
    baseTerrainMesh.rotation.x = -Math.PI * 0.5;
    baseTerrainMesh.position.y = 0;
    baseTerrainMesh.receiveShadow = true;
    scene.add(baseTerrainMesh);

    // Satellite Tile Ground Overlay Mesh (async ESRI World Imagery alignment)
    let satOverlayMesh: THREE.Mesh | null = null;
    let satOverlayGeo: THREE.PlaneGeometry | null = null;
    let satOverlayMat: THREE.MeshStandardMaterial | null = null;
    let disposed = false;

    loadAlignedSatelliteOverlay(textureRegistry, maxAnisotropy).then(
      (overlay) => {
        if (disposed) return;
        satOverlayGeo = new THREE.PlaneGeometry(
          overlay.widthMeters,
          overlay.depthMeters
        );
        satOverlayMat = new THREE.MeshStandardMaterial({
          map: overlay.texture,
          roughness: 0.95,
          metalness: 0.02,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        satOverlayMesh = new THREE.Mesh(satOverlayGeo, satOverlayMat);
        satOverlayMesh.rotation.x = -Math.PI * 0.5;
        satOverlayMesh.position.set(overlay.centerX, 0.03, overlay.centerZ);
        satOverlayMesh.receiveShadow = true;
        satOverlayMesh.visible = layersRef.current.satelliteGround;
        scene.add(satOverlayMesh);
      }
    );

    // Hero Campus Architectural Reconstruction
    const campusArtifacts: CampusBuildArtifacts = buildCampusArchitecture(
      textureRegistry,
      maxAnisotropy,
      isSoftwareGl
    );
    scene.add(campusArtifacts.campusRoot);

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

    // Surrounding OSM Context Group
    let currentOsmContext: ReturnType<typeof buildOsmContextGroup> | null = null;
    const rebuildOsmContext = (dataset: OsmDataset) => {
      if (currentOsmContext) {
        scene.remove(currentOsmContext.group);
        currentOsmContext.dispose();
      }
      currentOsmContext = buildOsmContextGroup(
        dataset,
        textureRegistry,
        maxAnisotropy
      );
      currentOsmContext.group.visible = layersRef.current.osmContext;
      scene.add(currentOsmContext.group);
    };
    osmLayerUpdaterRef.current = rebuildOsmContext;
    rebuildOsmContext(osmData);

    const syncVisibilityAndSelection = () => {
      if (satOverlayMesh) {
        satOverlayMesh.visible = layersRef.current.satelliteGround;
      }
      if (currentOsmContext) {
        currentOsmContext.group.visible = layersRef.current.osmContext;
      }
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

    // Post-processing Composer with Subtle Bloom on GPU (bypassed on software WebGL)
    let composer: EffectComposer | null = null;
    let renderPass: RenderPass | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        initialPreset.bloomStrength,
        0.35,
        initialPreset.bloomThreshold
      );
      outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    }

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.04;
    controls.minDistance = 14;
    controls.maxDistance = 460;
    controls.update();

    controls.addEventListener('start', () => {
      flyStateRef.current.active = false;
    });

    // First-Person Walk Mode State
    const pressedKeys = new Set<string>();
    let walkYaw = CAMPUS_TILT_RAD;
    let walkPitch = -0.04;
    let isDraggingLook = false;
    let prevPointerX = 0;
    let prevPointerY = 0;

    const syncWalkMode = (mode: NavigationMode) => {
      if (mode === 'walk') {
        flyStateRef.current.active = false;
        controls.enabled = false;
        const startPos = siteVecToWorld(11, 1.75, 86);
        camera.position.set(startPos[0], startPos[1], startPos[2]);
        walkYaw = CAMPUS_TILT_RAD;
        walkPitch = -0.04;
        camera.rotation.order = 'YXZ';
        camera.rotation.set(walkPitch, walkYaw, 0);
      } else {
        pressedKeys.clear();
        isDraggingLook = false;
        _orbitLookDir.set(0, 0, -1).applyEuler(camera.rotation);
        const lookDist = 22;
        controls.target.set(
          camera.position.x + _orbitLookDir.x * lookDist,
          Math.max(1.5, camera.position.y + _orbitLookDir.y * lookDist),
          camera.position.z + _orbitLookDir.z * lookDist
        );
        controls.enabled = true;
        controls.update();
      }
    };
    walkModeSyncRef.current = syncWalkMode;
    if (navModeRef.current === 'walk') {
      syncWalkMode('walk');
    }

    const handleWalkKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (navModeRef.current !== 'walk') return;
      if (e.key === 'Escape') {
        onExitWalkRef.current?.();
        return;
      }
      pressedKeys.add(e.code);
    };

    const handleWalkKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    window.addEventListener('keydown', handleWalkKeyDown);
    window.addEventListener('keyup', handleWalkKeyUp);

    // Pointer click raycasting & Walk Mode drag-look
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      prevPointerX = e.clientX;
      prevPointerY = e.clientY;
      if (navModeRef.current === 'walk') {
        isDraggingLook = true;
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      isDraggingLook = false;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) {
        if (navModeRef.current === 'walk') {
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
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

    const handlePointerMove = (e: PointerEvent) => {
      if (navModeRef.current === 'walk' && isDraggingLook) {
        const dx = e.clientX - prevPointerX;
        const dy = e.clientY - prevPointerY;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        walkYaw -= dx * 0.0038;
        walkPitch = THREE.MathUtils.clamp(
          walkPitch - dy * 0.0032,
          -Math.PI / 2.6,
          Math.PI / 2.6
        );
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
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

    // Handle Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
      bloomPass?.resolution.set(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop with Software-WebGL pacing
    let frameId = 0;
    let lastTime = performance.now();
    let labelFrameCounter = 0;
    let targetEmitCounter = 0;
    let lastEmittedLat = 0;
    let lastEmittedLng = 0;

    // Cross-fade lighting state (1.15s smooth ease-in-out cubic transition)
    const CROSSFADE_DURATION = 1.15;
    let activeLightingMode: LightingMode = lightingRef.current;
    let crossfadeElapsed = CROSSFADE_DURATION;
    const fromLighting = createSnapshotFromPreset(initialPreset);
    const currentLighting = createSnapshotFromPreset(initialPreset);
    const toLighting = createSnapshotFromPreset(initialPreset);

    const cosTilt = Math.cos(CAMPUS_TILT_RAD);
    const sinTilt = Math.sin(CAMPUS_TILT_RAD);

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
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const elapsed = now * 0.001;

      // 1. Detect lighting mode change and start smooth cross-fade from live state
      if (lightingRef.current !== activeLightingMode) {
        activeLightingMode = lightingRef.current;
        copySnapshot(fromLighting, currentLighting);
        const nextSpec = LIGHTING_PRESETS[activeLightingMode];
        toLighting.skyColor.setHex(nextSpec.skyHex);
        toLighting.skyTopColor.setHex(nextSpec.skyTopHex);
        toLighting.sunColor.setHex(nextSpec.sunHex);
        toLighting.sunIntensity = nextSpec.sunIntensity;
        toLighting.sunPos.set(...nextSpec.sunPos);
        toLighting.hemiSky.setHex(nextSpec.hemiSkyHex);
        toLighting.hemiGround.setHex(nextSpec.hemiGroundHex);
        toLighting.hemiIntensity = nextSpec.hemiIntensity;
        toLighting.rimColor.setHex(nextSpec.rimHex);
        toLighting.rimIntensity = nextSpec.rimIntensity;
        toLighting.envIntensity = nextSpec.envIntensity;
        toLighting.windowEmissive = nextSpec.windowEmissive;
        toLighting.lampEmissive = nextSpec.lampEmissive;
        toLighting.plazaGlow = nextSpec.plazaGlow;
        toLighting.fogDensity = nextSpec.fogDensity;
        toLighting.exposure = nextSpec.exposure;
        toLighting.bloomStrength = nextSpec.bloomStrength;
        toLighting.bloomThreshold = nextSpec.bloomThreshold;
        toLighting.sunGlow = nextSpec.sunGlow;
        crossfadeElapsed = 0;
      }

      if (crossfadeElapsed < CROSSFADE_DURATION) {
        crossfadeElapsed = Math.min(CROSSFADE_DURATION, crossfadeElapsed + dt);
        const rawT = crossfadeElapsed / CROSSFADE_DURATION;
        const t = easeInOutCubic(rawT);

        _skyColor.copy(fromLighting.skyColor).lerp(toLighting.skyColor, t);
        _skyTopColor
          .copy(fromLighting.skyTopColor)
          .lerp(toLighting.skyTopColor, t);
        _sunColor.copy(fromLighting.sunColor).lerp(toLighting.sunColor, t);
        _hemiSky.copy(fromLighting.hemiSky).lerp(toLighting.hemiSky, t);
        _hemiGround
          .copy(fromLighting.hemiGround)
          .lerp(toLighting.hemiGround, t);
        _rimColor.copy(fromLighting.rimColor).lerp(toLighting.rimColor, t);

        currentLighting.skyColor.copy(_skyColor);
        currentLighting.skyTopColor.copy(_skyTopColor);
        currentLighting.sunColor.copy(_sunColor);
        currentLighting.hemiSky.copy(_hemiSky);
        currentLighting.hemiGround.copy(_hemiGround);
        currentLighting.rimColor.copy(_rimColor);

        _sunFromVec.copy(fromLighting.sunPos);
        _sunToVec.copy(toLighting.sunPos);
        currentLighting.sunPos.lerpVectors(_sunFromVec, _sunToVec, t);
        currentLighting.sunPos.y += Math.sin(rawT * Math.PI) * 34;

        currentLighting.sunIntensity = THREE.MathUtils.lerp(
          fromLighting.sunIntensity,
          toLighting.sunIntensity,
          t
        );
        currentLighting.hemiIntensity = THREE.MathUtils.lerp(
          fromLighting.hemiIntensity,
          toLighting.hemiIntensity,
          t
        );
        currentLighting.rimIntensity = THREE.MathUtils.lerp(
          fromLighting.rimIntensity,
          toLighting.rimIntensity,
          t
        );
        currentLighting.envIntensity = THREE.MathUtils.lerp(
          fromLighting.envIntensity,
          toLighting.envIntensity,
          t
        );
        currentLighting.windowEmissive = THREE.MathUtils.lerp(
          fromLighting.windowEmissive,
          toLighting.windowEmissive,
          t
        );
        currentLighting.lampEmissive = THREE.MathUtils.lerp(
          fromLighting.lampEmissive,
          toLighting.lampEmissive,
          t
        );
        currentLighting.plazaGlow = THREE.MathUtils.lerp(
          fromLighting.plazaGlow,
          toLighting.plazaGlow,
          t
        );
        currentLighting.fogDensity = THREE.MathUtils.lerp(
          fromLighting.fogDensity,
          toLighting.fogDensity,
          t
        );
        currentLighting.exposure = THREE.MathUtils.lerp(
          fromLighting.exposure,
          toLighting.exposure,
          t
        );
        currentLighting.bloomStrength = THREE.MathUtils.lerp(
          fromLighting.bloomStrength,
          toLighting.bloomStrength,
          t
        );
        currentLighting.bloomThreshold = THREE.MathUtils.lerp(
          fromLighting.bloomThreshold,
          toLighting.bloomThreshold,
          t
        );
        currentLighting.sunGlow = THREE.MathUtils.lerp(
          fromLighting.sunGlow,
          toLighting.sunGlow,
          t
        );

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

        if (bloomPass) {
          bloomPass.strength = currentLighting.bloomStrength;
          bloomPass.threshold = currentLighting.bloomThreshold;
        }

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
        campusArtifacts.lampHeadMaterial.emissiveIntensity =
          currentLighting.lampEmissive;

        rectorateNightLight.intensity = currentLighting.plazaGlow;
        b5NightLight.intensity = currentLighting.plazaGlow;
        steleNightLight.intensity = currentLighting.plazaGlow * 0.75;
      }

      // 2. Camera Navigation: First-Person Walk Mode OR Damped Orbit Fly-To
      if (navModeRef.current === 'walk') {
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

        const isMoving = _walkMove.lengthSq() > 0.001;
        if (isMoving) {
          const speed =
            pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight')
              ? 22
              : 11;
          _walkMove.normalize().multiplyScalar(speed * dt);
          const nx = camera.position.x + _walkMove.x;
          const nz = camera.position.z + _walkMove.z;

          // Clamp inside site-local campus perimeter
          const sx = THREE.MathUtils.clamp(
            nx * cosTilt - nz * sinTilt,
            -136,
            175
          );
          const sz = THREE.MathUtils.clamp(
            nx * sinTilt + nz * cosTilt,
            -110,
            124
          );
          camera.position.x = sx * cosTilt + sz * sinTilt;
          camera.position.z = -sx * sinTilt + sz * cosTilt;
        }

        camera.position.y =
          1.75 + (isMoving ? Math.sin(elapsed * 9.5) * 0.065 : 0);
        camera.rotation.set(walkPitch, walkYaw, 0, 'YXZ');
      } else {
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

      // Keep sky dome centered on camera
      skyDomeMesh.position.copy(camera.position);

      // 3. Waving Flags Animation (Rectorate + Ceremonial Main Gate Flags)
      for (const flagEntry of campusArtifacts.flagMeshes) {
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

      // 4. 3-Basin Reflecting Pool Water Ripple, Fountain Jets & Ripple Rings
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

      // 5. Animated Student & Faculty Walkers Along Pathways (Zero GC)
      const walkers = campusArtifacts.walkers;
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        const cycle = (elapsed * w.speed + w.phase) % 2;
        const forward = cycle <= 1;
        const prog = forward ? cycle : 2 - cycle;
        const wx = THREE.MathUtils.lerp(w.startX, w.endX, prog);
        const wz = THREE.MathUtils.lerp(w.startZ, w.endZ, prog);
        const dx = forward ? w.endX - w.startX : w.startX - w.endX;
        const dz = forward ? w.endZ - w.startZ : w.startZ - w.endZ;
        const yaw = Math.atan2(dx, dz);
        const bob = Math.abs(Math.sin(elapsed * 7.5 + i)) * 0.08;

        _walkerDummy.position.set(wx, 0.72 + bob, wz);
        _walkerDummy.rotation.set(0, yaw, 0);
        _walkerDummy.scale.setScalar(1);
        _walkerDummy.updateMatrix();
        campusArtifacts.walkerBodies.setMatrixAt(i, _walkerDummy.matrix);

        _walkerDummy.position.set(wx, 1.62 + bob, wz);
        _walkerDummy.updateMatrix();
        campusArtifacts.walkerHeads.setMatrixAt(i, _walkerDummy.matrix);
      }
      campusArtifacts.walkerBodies.instanceMatrix.needsUpdate = true;
      campusArtifacts.walkerHeads.instanceMatrix.needsUpdate = true;

      // 6. Selection Ring Subtle Pulse
      if (selectionRing.visible) {
        const pulse = 1 + Math.sin(elapsed * 3.2) * 0.04;
        selectionRing.scale.set(pulse, 1, pulse);
      }

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      // 7. Throttled Screen-Projected Bilingual Building Labels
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

      // 8. Throttled Mini-Map Sync
      targetEmitCounter++;
      if (targetEmitCounter % 15 === 0) {
        const refX =
          navModeRef.current === 'walk'
            ? camera.position.x
            : controls.target.x;
        const refZ =
          navModeRef.current === 'walk'
            ? camera.position.z
            : controls.target.z;
        const geo = localToLatLon(refX, refZ);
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
      controls.dispose();
      bloomPass?.dispose();
      composer?.dispose();
      skyDomeGeo.dispose();
      skyDomeMat.dispose();
      campusArtifacts.dispose();
      if (currentOsmContext) currentOsmContext.dispose();
      baseTerrainGeo.dispose();
      baseTerrainMat.dispose();
      if (satOverlayGeo) satOverlayGeo.dispose();
      if (satOverlayMat) satOverlayMat.dispose();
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
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* First-Person Walk Mode HUD Bar */}
      {navigationMode === 'walk' && (
        <div className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-20">
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-amber-400/35 bg-[rgba(15,23,42,0.92)] px-3.5 py-1.5 text-xs text-slate-200 shadow-xl">
            <span className="font-semibold text-amber-300">Walk Mode</span>
            <span className="text-slate-400 hidden sm:inline">
              WASD / Arrows to walk · Shift to sprint · Drag to look
            </span>
            <button
              type="button"
              onClick={() => onExitWalkMode?.()}
              className="rounded px-2 py-0.5 text-[11px] font-medium bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              Exit (Esc)
            </button>
          </div>
        </div>
      )}

      {/* Projected Floating Bilingual Building Labels */}
      {layers.buildingLabels && (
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
                  <span>{lbl.nameTj}</span>
                </div>
                <div
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    lbl.selected ? 'text-slate-900/85' : 'text-slate-300'
                  }`}
                >
                  {lbl.nameRu}
                </div>
              </button>
            ) : null
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 text-slate-200 text-sm">
          WebGL rendering context paused. Restoring 3D viewport...
        </div>
      )}
    </div>
  );
};
