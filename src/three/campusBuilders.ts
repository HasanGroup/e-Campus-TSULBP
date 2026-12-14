import * as THREE from 'three';
import { CAMPUS_TILT_RAD, siteToWorld } from '../data/campusData';
import type { FloorSelection } from '../types/campus';
import {
  type CampusSpatialMap,
  addColliderCenter,
  addFlatFloorZone,
  addRampFloorZone,
  addWallSegmentCollider,
  createSpatialMap,
} from './campusCollision';
import {
  type InteriorExtrasAccumulator,
  buildFifthBuildingGroundFloor,
  buildLibraryHallGroundFloor,
  buildMainBuildingGroundFloor,
  buildSecondBuildingGroundFloor,
  buildSportsHallGroundFloor,
  buildTechnoparkBuilding,
  createSharedInteriorKit,
} from './interiorBuilders';
import {
  type ElevatorShaftRuntime,
  type InteractiveDoorEntry,
  buildFifthBuildingUpperFloor,
  buildMultiStoryCampusInteriors,
} from './multiStoryInteriors';
import {
  buildSpatialHash,
} from './campusCollision';
import {
  type CampusSimulationRuntime,
  buildCampusSimulation,
} from './campusSimulation';
import {
  type DoorBeaconActor,
  type PlayerStudentActor,
  buildDoorEntryBeacons,
  buildMarshrutkaVehicles,
  buildPlayerStudentActor,
} from './gtaActors';
import {
  type CampusStoryCastRuntime,
  buildCampusStoryCast,
} from './storyCast';
import {
  TextureRegistry,
  createArchitecturalBaseTexture,
  createAsphaltPbrTextures,
  createAvenueAsphaltPbrTextures,
  createBlueBannerTexture,
  createBuildingSignTexture,
  createCrosswalkTexture,
  createEmblemCrestTexture,
  createFacadeTextures,
  createGateOrnamentTexture,
  createGoalNetTexture,
  createNoticeboardTexture,
  createPavingTilePbrTextures,
  createPoolMosaicTexture,
  createPortalPlaqueTexture,
  createRectorateSignTexture,
  createRoofTileTexture,
  createRunningTrackRibbonTexture,
  createStadiumPitchTexture,
  createStuccoWallPbrTextures,
  createTajikistanFlagTexture,
  createTurfPbrTextures,
  createUniversityFlagTexture,
} from './textures';

export interface PedestrianActor {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  waypoints: Array<[number, number]>;
  segLengths: number[];
  totalLength: number;
  distance: number;
  speed: number;
  walkPhase: number;
  currentX: number;
  currentZ: number;
  currentYaw: number;
}

export interface DrivingCarActor {
  group: THREE.Group;
  laneZ: number;
  direction: 1 | -1;
  x: number;
  speed: number;
  minX: number;
  maxX: number;
}

export interface CampusBuildArtifacts {
  campusRoot: THREE.Group;
  campusSiteGroup: THREE.Group;
  spatial: CampusSpatialMap;
  buildingGroups: Record<string, THREE.Group>;
  clickableMeshes: THREE.Object3D[];
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  glassReflectiveMaterials: THREE.MeshPhysicalMaterial[];
  lampHeadMaterial: THREE.MeshStandardMaterial;
  stadiumFloodMaterial: THREE.MeshStandardMaterial;
  fountainLedMaterial: THREE.MeshStandardMaterial;
  flagMeshes: Array<{ mesh: THREE.Mesh; basePositions: Float32Array; width: number }>;
  waterMesh: THREE.Mesh;
  fountainJets: THREE.Mesh[];
  fountainRipples: THREE.Mesh[];
  pedestrians: PedestrianActor[];
  seatedStudents: THREE.Group[];
  cars: DrivingCarActor[];
  interactiveDoors: InteractiveDoorEntry[];
  doorPlaqueMeshes: THREE.Object3D[];
  interactableMeshes: THREE.Object3D[];
  elevators: ElevatorShaftRuntime[];
  indoorCharacters: THREE.Group[];
  wallOcclusionMeshes: THREE.Mesh[];
  playerAvatar: PlayerStudentActor;
  storyCast: CampusStoryCastRuntime;
  doorBeacons: DoorBeaconActor[];
  simulation: CampusSimulationRuntime;
  xrayGroup: THREE.Group;
  setXrayMode: (enabled: boolean) => void;
  setFloorCutaway: (selectedFloor: FloorSelection, cutawayEnabled: boolean) => void;
  updateDynamicCulling: (
    playerSx: number,
    playerSz: number,
    insideBuildingId: string | null,
    activeFloor: number | null,
    selectedFloor: FloorSelection,
    cutawayEnabled: boolean,
    xrayEnabled: boolean,
    isWalkMode?: boolean
  ) => void;
  dispose: () => void;
}

function registerClickable(
  group: THREE.Group,
  buildingId: string,
  clickableMeshes: THREE.Object3D[]
): void {
  group.userData.buildingId = buildingId;
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.buildingId = buildingId;
      child.castShadow = child.castShadow ?? true;
      child.receiveShadow = true;
      child.frustumCulled = true;
      clickableMeshes.push(child);
    }
  });
}

function createPitchedRoofGeometry(
  width: number,
  depth: number,
  height: number
): THREE.BufferGeometry {
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ridgeHalf = Math.max(0.5, hw - hd * 0.72);

  const vertices = new Float32Array([
    -hw, 0, hd,
    hw, 0, hd,
    ridgeHalf, height, 0,
    -hw, 0, hd,
    ridgeHalf, height, 0,
    -ridgeHalf, height, 0,

    hw, 0, -hd,
    -hw, 0, -hd,
    -ridgeHalf, height, 0,
    hw, 0, -hd,
    -ridgeHalf, height, 0,
    ridgeHalf, height, 0,

    hw, 0, hd,
    hw, 0, -hd,
    ridgeHalf, height, 0,

    -hw, 0, -hd,
    -hw, 0, hd,
    -ridgeHalf, height, 0,
  ]);

  const uvs = new Float32Array((vertices.length / 3) * 2);
  for (let i = 0, u = 0; i < vertices.length; i += 3, u += 2) {
    uvs[u] = (vertices[i] + hw) / 7;
    uvs[u + 1] = (vertices[i + 2] + hd) / 7;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeVertexNormals();
  return geom;
}

function createArchSpanGeometry(
  spanWidth: number,
  totalHeight: number,
  archRadius: number,
  archSpringY: number,
  depth: number
): THREE.BufferGeometry {
  const hw = spanWidth * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-archRadius, 0);
  shape.lineTo(-archRadius, archSpringY);
  shape.absarc(0, archSpringY, archRadius, Math.PI, 0, true);
  shape.lineTo(archRadius, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, totalHeight);
  shape.lineTo(-hw, totalHeight);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Generates a continuous, zero-overlap UV-mapped oval/stadium running track ribbon
 * centered at (0, 0, 0) oriented along the Z axis (straightHalf along ±Z).
 * V=0 maps to rInner, V=1 maps to rOuter so radial lane stripes curve cleanly.
 */
function createOvalTrackRibbonGeometry(
  straightHalf: number,
  rInner: number,
  rOuter: number,
  curveSegments = 28
): THREE.BufferGeometry {
  interface LoopSample {
    cx: number;
    cz: number;
    nx: number;
    nz: number;
    u: number;
  }

  const samples: LoopSample[] = [];
  const straightSegs = 8;

  // 1. East straight (z: +straightHalf -> -straightHalf)
  for (let i = 0; i < straightSegs; i++) {
    const t = i / straightSegs;
    samples.push({
      cx: 0,
      cz: straightHalf - t * (2 * straightHalf),
      nx: 1,
      nz: 0,
      u: t,
    });
  }
  // 2. North semicircle (angle: 0 -> PI around center (0, -straightHalf))
  for (let i = 0; i < curveSegments; i++) {
    const ang = (i / curveSegments) * Math.PI;
    samples.push({
      cx: 0,
      cz: -straightHalf,
      nx: Math.cos(ang),
      nz: -Math.sin(ang),
      u: 1 + i / curveSegments,
    });
  }
  // 3. West straight (z: -straightHalf -> +straightHalf)
  for (let i = 0; i < straightSegs; i++) {
    const t = i / straightSegs;
    samples.push({
      cx: 0,
      cz: -straightHalf + t * (2 * straightHalf),
      nx: -1,
      nz: 0,
      u: 2 + t,
    });
  }
  // 4. South semicircle (angle: PI -> 2*PI around center (0, +straightHalf))
  for (let i = 0; i <= curveSegments; i++) {
    const ang = Math.PI + (i / curveSegments) * Math.PI;
    samples.push({
      cx: 0,
      cz: straightHalf,
      nx: Math.cos(ang),
      nz: -Math.sin(ang),
      u: 3 + i / curveSegments,
    });
  }

  const count = samples.length;
  const positions = new Float32Array(count * 2 * 3);
  const normals = new Float32Array(count * 2 * 3);
  const uvs = new Float32Array(count * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i < count; i++) {
    const s = samples[i];
    const vIdx = i * 2;

    // Inner vertex (v = 0)
    positions[vIdx * 3 + 0] = s.cx + s.nx * rInner;
    positions[vIdx * 3 + 1] = 0;
    positions[vIdx * 3 + 2] = s.cz + s.nz * rInner;
    normals[vIdx * 3 + 0] = 0;
    normals[vIdx * 3 + 1] = 1;
    normals[vIdx * 3 + 2] = 0;
    uvs[vIdx * 2 + 0] = s.u;
    uvs[vIdx * 2 + 1] = 0;

    // Outer vertex (v = 1)
    const oIdx = vIdx + 1;
    positions[oIdx * 3 + 0] = s.cx + s.nx * rOuter;
    positions[oIdx * 3 + 1] = 0;
    positions[oIdx * 3 + 2] = s.cz + s.nz * rOuter;
    normals[oIdx * 3 + 0] = 0;
    normals[oIdx * 3 + 1] = 1;
    normals[oIdx * 3 + 2] = 0;
    uvs[oIdx * 2 + 0] = s.u;
    uvs[oIdx * 2 + 1] = 1;

    if (i < count - 1) {
      const a = vIdx;
      const b = vIdx + 1;
      const c = vIdx + 2;
      const d = vIdx + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createSmoothMountainRidge(
  width: number,
  depth: number,
  maxHeight: number,
  seedOffset: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 110, 22);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const nz = z / (depth * 0.5);

    // Smooth bell envelope along Z so front & back taper gently into flat terrain
    const zEnv = Math.pow(Math.max(0, 1 - nz * nz), 1.45);
    // Gentle edge taper along X
    const xEnv = Math.pow(Math.max(0, 1 - Math.pow(nx * 0.92, 4)), 1.2);

    // Smooth rolling multi-octave sine ridge waves (no sharp cones)
    const wave1 = 0.5 + 0.5 * Math.sin(x * 0.0085 + seedOffset);
    const wave2 = 0.5 + 0.5 * Math.cos(x * 0.017 - seedOffset * 1.7 + z * 0.012);
    const wave3 = 0.5 + 0.5 * Math.sin(x * 0.031 + z * 0.02 + seedOffset * 0.5);
    const ridgeH =
      maxHeight * zEnv * xEnv * (0.48 * wave1 + 0.34 * wave2 + 0.18 * wave3);
    pos.setY(i, ridgeH);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildCampusArchitecture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): CampusBuildArtifacts {
  const campusRoot = new THREE.Group();
  campusRoot.name = 'tsulbp-campus-root';

  const campusSiteGroup = new THREE.Group();
  campusSiteGroup.name = 'tsulbp-blueprint-site';
  campusSiteGroup.rotation.y = CAMPUS_TILT_RAD;
  campusRoot.add(campusSiteGroup);

  const spatial = createSpatialMap();
  const buildingGroups: Record<string, THREE.Group> = {};
  const clickableMeshes: THREE.Object3D[] = [];
  const nightEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const glassReflectiveMaterials: THREE.MeshPhysicalMaterial[] = [];
  const flagMeshes: Array<{
    mesh: THREE.Mesh;
    basePositions: Float32Array;
    width: number;
  }> = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // =========================================================================
  // SHARED PBR ARCHITECTURAL MATERIALS
  // =========================================================================
  const stoneWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f3ef,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const travertinePlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const concreteWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.88,
      metalness: 0.06,
    })
  );
  const redRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRoofTileTexture(registry, maxAnisotropy, '#9e2a22'),
      roughness: 0.38,
      metalness: 0.34,
    })
  );
  const brownRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRoofTileTexture(registry, maxAnisotropy, '#7c4a2d'),
      roughness: 0.42,
      metalness: 0.28,
    })
  );
  const redPlinthMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d2d26,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const stuccoBeigePbr = createStuccoWallPbrTextures(registry, maxAnisotropy, '#e8ce8e');
  const travertineBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stuccoBeigePbr.map,
      roughnessMap: stuccoBeigePbr.roughnessMap,
      bumpMap: stuccoBeigePbr.bumpMap,
      bumpScale: 0.018,
      roughness: 1.0,
      metalness: 0.03,
    })
  );
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.32,
      metalness: 0.84,
    })
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  const glassCyanMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x528db5,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.96,
      envMapIntensity: 1.45,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.02,
      transparent: true,
      opacity: isSoftwareGl ? 0.44 : 0.5,
      depthWrite: false,
    })
  );
  glassReflectiveMaterials.push(glassCyanMat);

  const pavingMainPbr = createPavingTilePbrTextures(registry, maxAnisotropy, 34, 28);
  const bruschatkaMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pavingMainPbr.map,
      roughnessMap: pavingMainPbr.roughnessMap,
      bumpMap: pavingMainPbr.bumpMap,
      bumpScale: 0.022,
      roughness: 1.0,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const pavingWalkPbr = createPavingTilePbrTextures(registry, maxAnisotropy, 10, 10);
  const bruschatkaWalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: pavingWalkPbr.map,
      roughnessMap: pavingWalkPbr.roughnessMap,
      bumpMap: pavingWalkPbr.bumpMap,
      bumpScale: 0.02,
      roughness: 1.0,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const asphaltPbr = createAsphaltPbrTextures(registry, maxAnisotropy);
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphaltPbr.map,
      roughnessMap: asphaltPbr.roughnessMap,
      bumpMap: asphaltPbr.bumpMap,
      bumpScale: 0.02,
      roughness: 1.0,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const avenueAsphaltPbr = createAvenueAsphaltPbrTextures(registry, maxAnisotropy, 18, 1);
  const avenueAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: avenueAsphaltPbr.map,
      roughnessMap: avenueAsphaltPbr.roughnessMap,
      bumpMap: avenueAsphaltPbr.bumpMap,
      bumpScale: 0.018,
      roughness: 1.0,
      metalness: 0.03,
    })
  );
  const turfPbr = createTurfPbrTextures(registry, maxAnisotropy);
  const turfGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: turfPbr.map,
      roughnessMap: turfPbr.roughnessMap,
      bumpMap: turfPbr.bumpMap,
      bumpScale: 0.025,
      roughness: 1.0,
      metalness: 0.0,
    })
  );
  const rectRoofSlabMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xded0a8,
      roughness: 0.84,
      metalness: 0.04,
    })
  );

  const interiorExtras: InteriorExtrasAccumulator = {
    interactiveDoors: [],
    doorPlaqueMeshes: [],
    interactableMeshes: [],
    interiorGroupsByBuilding: {},
    wallOcclusionMeshes: [],
  };

  const interiorCtx = {
    registry,
    maxAnisotropy,
    spatial,
    trackGeo,
    trackMat,
    stoneWhiteMat,
    travertinePlinthMat,
    glassCyanMat,
    darkIronMat,
    nightEmissiveMaterials,
    extras: interiorExtras,
  };
  const interiorKit = createSharedInteriorKit(interiorCtx);

  // =========================================================================
  // 0. KHUJAND 17TH MICRODISTRICT SURROUNDING GROUND, AVENUES & APARTMENT BLOCKS
  // =========================================================================
  const districtGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createArchitecturalBaseTexture(registry, maxAnisotropy),
      color: 0xd4cfc4,
      roughness: 0.95,
      metalness: 0.01,
    })
  );
  // Surrounding ground plane split around the sunken stadium bowl (x: -24..28, z: -34..14)
  const addDistrictGroundSlab = (
    cx: number,
    cz: number,
    w: number,
    d: number
  ) => {
    const slab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 2.0, d)),
      districtGroundMat
    );
    slab.position.set(cx, -1.0, cz);
    slab.receiveShadow = true;
    campusSiteGroup.add(slab);
  };
  addDistrictGroundSlab(-412, 0, 776, 1500); // West of stadium
  addDistrictGroundSlab(414, 0, 772, 1500); // East of stadium
  addDistrictGroundSlab(2, -392, 52, 716); // North of stadium
  addDistrictGroundSlab(2, 382, 52, 736); // South of stadium

  // Wide Perimeter Asphalt Avenues & Sidewalks
  // 1) Tashkent Avenue (South, z = 117.5, width = 16m -> z: 109.5..125.5)
  const tashkentRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(440, 0.08, 16)),
    avenueAsphaltMat
  );
  tashkentRoad.position.set(0, 0.04, 117.5);
  tashkentRoad.receiveShadow = true;
  campusSiteGroup.add(tashkentRoad);

  // Sidewalks bordering Tashkent Avenue (z = 106.5 north sidewalk, z = 128.5 south sidewalk)
  for (const sz of [106.5, 128.5]) {
    const sw = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(440, 0.16, 6.0)),
      travertinePlinthMat
    );
    sw.position.set(0, 0.08, sz);
    sw.receiveShadow = true;
    campusSiteGroup.add(sw);
  }
  addFlatFloorZone(spatial, 0, 106.5, 440, 6.0, 0.16, 4);
  addFlatFloorZone(spatial, 0, 128.5, 440, 6.0, 0.16, 4);

  // 2) Eastern Avenue (x = 148), Western Avenue (x = -152), Northern Street (z = -124)
  const eastRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(320, 0.08, 13)),
    avenueAsphaltMat
  );
  eastRoad.rotation.y = Math.PI * 0.5;
  eastRoad.position.set(148, 0.04, 0);
  eastRoad.receiveShadow = true;
  campusSiteGroup.add(eastRoad);

  const westRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(320, 0.08, 13)),
    avenueAsphaltMat
  );
  westRoad.rotation.y = Math.PI * 0.5;
  westRoad.position.set(-152, 0.04, 0);
  westRoad.receiveShadow = true;
  campusSiteGroup.add(westRoad);

  const northRoad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(380, 0.08, 12)),
    avenueAsphaltMat
  );
  northRoad.position.set(0, 0.04, -124);
  northRoad.receiveShadow = true;
  campusSiteGroup.add(northRoad);

  // Clean 5-Story Stylized Khujand 17th Microdistrict Apartment Blocks Outside Avenues
  const aptPalettes = ['#e8decb', '#dde5e0', '#e7d4c0', '#d8dee6'];
  const aptRoofMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 })
  );
  const aptSpecs: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    rot?: number;
    palIdx: number;
  }> = [
    // South side across Tashkent Avenue
    { x: -118, z: 156, w: 46, d: 14, palIdx: 0 },
    { x: -46, z: 158, w: 48, d: 14, palIdx: 1 },
    { x: 28, z: 156, w: 46, d: 14, palIdx: 2 },
    { x: 102, z: 160, w: 44, d: 14, palIdx: 3 },
    // West side across Western Avenue
    { x: -186, z: 62, w: 14, d: 44, palIdx: 1 },
    { x: -186, z: -8, w: 14, d: 46, palIdx: 0 },
    { x: -186, z: -78, w: 14, d: 44, palIdx: 2 },
    // North side across Northern Street
    { x: -96, z: -156, w: 46, d: 14, palIdx: 3 },
    { x: -24, z: -158, w: 48, d: 14, palIdx: 0 },
    { x: 52, z: -156, w: 46, d: 14, palIdx: 1 },
    { x: 118, z: -158, w: 38, d: 14, palIdx: 2 },
    // East side across Eastern Avenue
    { x: 184, z: -74, w: 14, d: 44, palIdx: 0 },
    { x: 184, z: -4, w: 14, d: 46, palIdx: 3 },
    { x: 184, z: 60, w: 14, d: 40, palIdx: 1 },
  ];

  const aptMats = aptPalettes.map((hex, idx) => {
    const tex = createFacadeTextures(registry, maxAnisotropy, {
      wallHex: hex,
      corniceHex: '#f1f5f9',
      plinthHex: '#94a3b8',
      windowHex: '#335c81',
      stories: 5,
      bays: 10,
      pilasters: false,
      seed: 700 + idx,
    });
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: tex.map,
        roughnessMap: tex.roughnessMap,
        metalnessMap: tex.metalnessMap,
        emissiveMap: tex.emissiveMap,
        emissive: new THREE.Color(0xffd27a),
        emissiveIntensity: 0,
        roughness: 1.0,
        metalness: 1.0,
        envMapIntensity: 0.9,
      })
    );
    nightEmissiveMaterials.push(mat);
    return mat;
  });

  for (const apt of aptSpecs) {
    const h = 15.6; // Clean 5-story residential height
    const block = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(apt.w, h, apt.d)),
      [
        aptMats[apt.palIdx],
        aptMats[apt.palIdx],
        aptRoofMat,
        travertinePlinthMat,
        aptMats[apt.palIdx],
        aptMats[apt.palIdx],
      ]
    );
    block.position.set(apt.x, h * 0.5, apt.z);
    if (apt.rot) block.rotation.y = apt.rot;
    block.castShadow = false;
    block.receiveShadow = true;
    campusSiteGroup.add(block);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(apt.w + 0.6, 0.45, apt.d + 0.6)),
      stoneWhiteMat
    );
    trim.position.set(apt.x, h + 0.22, apt.z);
    campusSiteGroup.add(trim);
  }

  // =========================================================================
  // 0B. CAMPUS INTERLOCKING PAVED FLOOR (БРУСЧАТКА) + GREEN LAWN ZONES
  // =========================================================================
  const addPavedSlab = (cx: number, cz: number, w: number, d: number) => {
    const slab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.08, d)),
      bruschatkaMainMat
    );
    slab.position.set(cx, 0.04, cz);
    slab.receiveShadow = true;
    campusSiteGroup.add(slab);
  };
  // Four slabs framing the sunken stadium bowl (x: -24..28, z: -34..14)
  addPavedSlab(-80.5, -2, 113, 216);
  addPavedSlab(82.5, -2, 109, 216);
  addPavedSlab(2, -72, 52, 76);
  addPavedSlab(2, 60, 52, 92);

  // Helper: Curbed Green Lawn Block
  const addLawnBlock = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    options?: {
      crossPath?: boolean;
      elevation?: number;
      rotY?: number;
      baseY?: number;
    }
  ) => {
    const elev = options?.elevation ?? 0.34;
    const baseY = options?.baseY ?? 0.04;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    if (options?.rotY) grp.rotation.y = options.rotY;

    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.7, elev, d + 0.7)),
      travertinePlinthMat
    );
    curb.position.y = elev * 0.5 + baseY;
    curb.receiveShadow = true;
    grp.add(curb);

    const turf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, elev + 0.05, d)),
      turfGreenMat
    );
    turf.position.y = (elev + 0.05) * 0.5 + baseY;
    turf.receiveShadow = true;
    grp.add(turf);

    if (options?.crossPath) {
      const pathW = 1.9;
      const hPath = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.72, 0.06, pathW)),
        bruschatkaWalkMat
      );
      hPath.position.y = elev + baseY + 0.04;
      hPath.receiveShadow = true;
      grp.add(hPath);

      const vPath = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pathW, 0.06, d + 0.72)),
        bruschatkaWalkMat
      );
      vPath.position.y = elev + baseY + 0.04;
      vPath.receiveShadow = true;
      grp.add(vPath);
    } else if (!options?.rotY) {
      addFlatFloorZone(spatial, cx, cz, w, d, baseY + elev + 0.04, 5);
    }

    campusSiteGroup.add(grp);
  };

  const addPolygonLawn = (
    points: Array<[number, number]>,
    elev = 0.34
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], -points[0][1]);
    for (let i = 1; i < points.length; i++) {
      shape.lineTo(points[i][0], -points[i][1]);
    }
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: elev,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.15,
        bevelSegments: 1,
      })
    );
    geo.rotateX(-Math.PI * 0.5);
    const mesh = new THREE.Mesh(geo, turfGreenMat);
    mesh.position.y = 0.05;
    mesh.receiveShadow = true;
    campusSiteGroup.add(mesh);
  };

  // Diagonal walkway framing between left gardens
  const diagWalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.1, 40)),
    bruschatkaWalkMat
  );
  diagWalk.position.set(-70, 0.09, 68);
  diagWalk.rotation.y = -0.44;
  campusSiteGroup.add(diagWalk);

  // Bottom Gate Lawn Strips
  addLawnBlock(-105, 103, 32, 4.6, { elevation: 0.22 });
  addLawnBlock(-48, 103, 28, 4.6, { elevation: 0.22 });
  addLawnBlock(-105, 91, 32, 5.2, { elevation: 0.24 });
  addLawnBlock(-48, 91, 28, 5.2, { elevation: 0.24 });
  addLawnBlock(-132, 101, 7, 6.5, { elevation: 0.24 });

  // Left Zone Garden Blocks behind Main Gate
  addLawnBlock(-96, 68, 28, 24, { crossPath: true, elevation: 0.32 });
  addPolygonLawn(
    [
      [-76, 80],
      [-65, 56],
      [-76, 56],
    ],
    0.26
  );
  addLawnBlock(-50, 66, 22, 28, { elevation: 0.32 });
  addLawnBlock(-44, 30, 12, 8.5, { elevation: 0.28 });

  // Vertical Lawn Strip Separating Auxiliary Red Roofs from Stadium
  addLawnBlock(-31, -12, 5.5, 30, { elevation: 0.34 });

  // Top-Left Open Green Lawn Blocks
  addLawnBlock(-78, -88, 38, 24, { elevation: 0.34 });
  addLawnBlock(-32, -88, 42, 24, { elevation: 0.34 });
  addPolygonLawn(
    [
      [-100, -40],
      [-74, -40],
      [-70, -70],
      [-92, -70],
    ],
    0.32
  );
  addLawnBlock(-38, -44, 26, 9, { elevation: 0.32 });
  addLawnBlock(-10, -44, 15, 9, { elevation: 0.32 });

  // Center Zone: Four Park Quadrants Flanking Wide Promenade
  addLawnBlock(-26, 70, 5.5, 28, { elevation: 0.32 });
  addLawnBlock(-9, 70, 22, 28, { crossPath: true, elevation: 0.32 });
  addLawnBlock(34, 70, 28, 28, { crossPath: true, elevation: 0.32 });
  addLawnBlock(-10, 34, 24, 12.5, { elevation: 0.32 });
  addLawnBlock(32, 34, 22, 12.5, { elevation: 0.32 });

  // Right Zone: Dense Tree Bed beside Library & Large Eastern Lawns
  addLawnBlock(31, -12, 5.2, 28, { elevation: 0.34, baseY: 0.55 });
  // Split lawn beds flanking Building 2's wide paved entrance promenade (x: 34..46 clear!)
  addLawnBlock(24.5, -49, 17, 10.5, { elevation: 0.34 });
  addLawnBlock(53.5, -49, 14, 10.5, { elevation: 0.34 });
  addLawnBlock(79, -92, 11, 16, { elevation: 0.3 });
  addLawnBlock(95, -92, 11, 16, { elevation: 0.3 });
  addLawnBlock(88, -62, 30, 26, { elevation: 0.32 });
  addLawnBlock(90, -24, 34, 18, { elevation: 0.32 });
  addLawnBlock(90, 2, 34, 18, { elevation: 0.32 });
  addLawnBlock(92, 62, 42, 56, { elevation: 0.32 });
  addLawnBlock(125, -4, 11, 198, { elevation: 0.32 });

  // Right-side elevated paved plaza (брусчатка) cleanly east of stadium rim (x: 28..68)
  const eastPlaza = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(40, 0.55, 62)),
    bruschatkaWalkMat
  );
  eastPlaza.position.set(48, 0.28, -2);
  eastPlaza.receiveShadow = true;
  campusSiteGroup.add(eastPlaza);
  addFlatFloorZone(spatial, 48, -2, 40, 62, 0.55, 10);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20, 0.18, 0.8 + s * 0.5)),
      travertinePlinthMat
    );
    step.position.set(57, 0.1 + (2 - s) * 0.15, 29.4 + s * 0.5);
    campusSiteGroup.add(step);
  }
  addRampFloorZone(spatial, 47, 67, 29.0, 31.2, 0.55, 0.08, 'z', 14);

  // =========================================================================
  // 1. MAIN RECTORATE BUILDING — STRICTLY 7 STORIES + ENTERABLE GROUND FLOOR
  // =========================================================================
  const rectorateGroup = new THREE.Group();
  rectorateGroup.position.set(-86, 0, 20);

  // Ground-floor facade texture (1 story) + Upper 6-story facade texture (6 stories) = 7 stories total
  const rectGroundTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#ead092',
    corniceHex: '#f8fafc',
    plinthHex: undefined,
    windowHex: '#255585',
    stories: 1,
    bays: 12,
    pilasters: true,
    seed: 100,
  });
  const rectUpperTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#ead092',
    corniceHex: '#f8fafc',
    plinthHex: undefined,
    windowHex: '#255585',
    stories: 6,
    bays: 12,
    pilasters: true,
    seed: 101,
  });
  const rectSideTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#ead092',
    corniceHex: '#f8fafc',
    plinthHex: undefined,
    windowHex: '#255585',
    stories: 6,
    bays: 4,
    pilasters: false,
    seed: 102,
  });

  const rectGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rectGroundTex.map,
      roughnessMap: rectGroundTex.roughnessMap,
      metalnessMap: rectGroundTex.metalnessMap,
      emissiveMap: rectGroundTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.15,
    })
  );
  const rectUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rectUpperTex.map,
      roughnessMap: rectUpperTex.roughnessMap,
      metalnessMap: rectUpperTex.metalnessMap,
      emissiveMap: rectUpperTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.15,
    })
  );
  const rectSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rectSideTex.map,
      roughnessMap: rectSideTex.roughnessMap,
      metalnessMap: rectSideTex.metalnessMap,
      emissiveMap: rectSideTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.1,
    })
  );
  nightEmissiveMaterials.push(rectGroundMat, rectUpperMat, rectSideMat);

  // Raised stone/marble plinth (0.9m tall)
  const rectBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(54.5, 0.9, 20.5)),
    travertinePlinthMat
  );
  rectBase.position.set(0, 0.45, 0);
  rectBase.receiveShadow = true;
  rectorateGroup.add(rectBase);

  // Plinth apron colliders on non-stair sides so player approaches via portico stairs
  addColliderCenter(spatial, -86 - 2, 20 + 9.6, 40, 1.4, 0, 2);
  addColliderCenter(spatial, -86, 20 - 9.6, 54, 1.4, 0, 2);
  addColliderCenter(spatial, -86 - 26.6, 20, 1.4, 20, 0, 2);

  // Enterable Ground Floor (Floor 1: y = 0.90..4.10)
  buildMainBuildingGroundFloor(
    rectorateGroup,
    interiorCtx,
    interiorKit,
    rectGroundMat,
    rectSideMat
  );

  // Ground-floor cornice ledge & Ground-floor pilasters (upper floors sliced per-floor)
  const rectF1Ledge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(52.8, 0.32, 18.7)),
    stoneWhiteMat
  );
  rectF1Ledge.position.set(0, 4.1, 0);
  rectorateGroup.add(rectF1Ledge);

  for (let px = -22; px <= 22; px += 8.8) {
    for (const pz of [9.18, -9.18]) {
      const pilaster = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 3.2, 0.52)),
        stoneWhiteMat
      );
      pilaster.position.set(px, 0.9 + 1.6, pz);
      rectorateGroup.add(pilaster);
    }
  }

  // Grand Central Eastern-Classical Arched Entrance Portal (x = 0, z = +9.2, leaving right entrance x = +20.5 clear)
  const portalArchMesh = new THREE.Mesh(
    trackGeo(createArchSpanGeometry(11.4, 7.6, 3.25, 3.55, 1.75)),
    stoneWhiteMat
  );
  portalArchMesh.position.set(0, 0.9, 9.85);
  portalArchMesh.castShadow = true;
  rectorateGroup.add(portalArchMesh);

  // Ornamental inner archivolt & gold keystone highlighting the eastern-classical entrance arch
  const portalArchKeystone = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 1.05, 1.92)),
    goldAccentMat
  );
  portalArchKeystone.position.set(0, 7.75, 9.95);
  rectorateGroup.add(portalArchKeystone);

  const portalBackingDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.6, 6.7, 0.35)),
    interiorKit.darkWoodMat
  );
  portalBackingDoor.position.set(0, 4.25, 9.22);
  rectorateGroup.add(portalBackingDoor);

  const portalTransomGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 2.2, 0.42)),
    glassCyanMat
  );
  portalTransomGlass.position.set(0, 5.65, 9.26);
  rectorateGroup.add(portalTransomGlass);

  const portalPlaqueMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createPortalPlaqueTexture(registry, maxAnisotropy),
      roughness: 0.38,
      metalness: 0.14,
    })
  );
  const portalEntablature = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 1.35, 2.2)),
    [
      stoneWhiteMat,
      stoneWhiteMat,
      stoneWhiteMat,
      stoneWhiteMat,
      portalPlaqueMat,
      stoneWhiteMat,
    ]
  );
  portalEntablature.position.set(0, 9.15, 9.95);
  portalEntablature.castShadow = false;
  rectorateGroup.add(portalEntablature);

  const portalPediment = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.8, 0.48, 2.55)),
    stoneWhiteMat
  );
  portalPediment.position.set(0, 10.02, 10.0);
  rectorateGroup.add(portalPediment);

  const crestMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createEmblemCrestTexture(registry, maxAnisotropy),
      roughness: 0.32,
      metalness: 0.35,
    })
  );
  const crestMedallion = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 24)),
    crestMat
  );
  crestMedallion.rotation.x = Math.PI * 0.5;
  crestMedallion.position.set(0, 7.6, 10.76);
  rectorateGroup.add(crestMedallion);

  for (const colX of [-5.2, -3.95, 3.95, 5.2]) {
    const colBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.95)),
      travertinePlinthMat
    );
    colBase.position.set(colX, 1.22, 10.78);
    rectorateGroup.add(colBase);

    const colShaft = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 6.45, 14)),
      stoneWhiteMat
    );
    colShaft.position.set(colX, 4.75, 10.78);
    colShaft.castShadow = false;
    rectorateGroup.add(colShaft);

    const colCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.3, 0.48, 12)),
      goldAccentMat
    );
    colCap.position.set(colX, 8.2, 10.78);
    rectorateGroup.add(colCap);
  }

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.6, 0.22, 0.72 + s * 0.45)),
      travertinePlinthMat
    );
    step.position.set(0, 0.11 + (3 - s) * 0.2, 10.8 + s * 0.45);
    rectorateGroup.add(step);
  }
  addColliderCenter(spatial, -86, 20 + 10.4, 12.0, 2.5, 0, 9.5);

  // Classical vertical corner pilasters on Rectorate
  for (const cx of [-25.9, 25.9]) {
    for (const cz of [-9.12, 9.12]) {
      const cPil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 24.4, 0.65)),
        stoneWhiteMat
      );
      cPil.position.set(cx, 13.0, cz);
      rectorateGroup.add(cPil);
    }
  }

  // Rooftop parapet + red Tajik signage board + blue facade banner + Classical Dome & Turret Cupola
  const rectRoofAttachments = new THREE.Group();
  const parapet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50.5, 2.2, 1.1)),
    stoneWhiteMat
  );
  parapet.position.set(0, 25.9, 8.2);
  parapet.castShadow = true;
  rectRoofAttachments.add(parapet);

  const backParapet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50.5, 1.1, 0.7)),
    stoneWhiteMat
  );
  backParapet.position.set(0, 25.35, -8.4);
  rectRoofAttachments.add(backParapet);

  // Central Architectural Dome + Ornamental Lantern Turret (купол и башенка)
  const domePlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.6, 0.7, 10.4)),
    stoneWhiteMat
  );
  domePlinth.position.set(0, 25.4, 0.2);
  rectRoofAttachments.add(domePlinth);

  const domeDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.35, 4.65, 2.2, 16)),
    travertineBeigeMat
  );
  domeDrum.position.set(0, 26.8, 0.2);
  domeDrum.castShadow = true;
  rectRoofAttachments.add(domeDrum);

  const domeCornice = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(4.7, 4.45, 0.35, 16)),
    stoneWhiteMat
  );
  domeCornice.position.set(0, 27.95, 0.2);
  rectRoofAttachments.add(domeCornice);

  for (let a = 0; a < 12; a++) {
    const ang = (a / 12) * Math.PI * 2;
    const pil = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 1.85, 0.36)),
      stoneWhiteMat
    );
    pil.position.set(Math.cos(ang) * 4.45, 26.8, 0.2 + Math.sin(ang) * 4.45);
    pil.rotation.y = -ang;
    rectRoofAttachments.add(pil);
  }

  const domeShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a648,
      roughness: 0.34,
      metalness: 0.42,
    })
  );
  const mainDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(4.25, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    domeShellMat
  );
  mainDome.scale.set(1, 0.92, 1);
  mainDome.position.set(0, 28.05, 0.2);
  mainDome.castShadow = true;
  rectRoofAttachments.add(mainDome);

  // Ornamental Turret / Lantern Cupola on top of Dome
  const turretDrum = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 1.32, 1.85, 8)),
    stoneWhiteMat
  );
  turretDrum.position.set(0, 32.35, 0.2);
  turretDrum.castShadow = true;
  rectRoofAttachments.add(turretDrum);

  const turretCap = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.38, 1.65, 8)),
    domeShellMat
  );
  turretCap.position.set(0, 34.05, 0.2);
  turretCap.castShadow = true;
  rectRoofAttachments.add(turretCap);

  const turretSpire = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.05, 0.11, 1.4, 8)),
    goldAccentMat
  );
  turretSpire.position.set(0, 35.4, 0.2);
  rectRoofAttachments.add(turretSpire);

  const turretFinial = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
    goldAccentMat
  );
  turretFinial.position.set(0, 36.15, 0.2);
  rectRoofAttachments.add(turretFinial);

  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRectorateSignTexture(registry, maxAnisotropy),
      roughness: 0.45,
      metalness: 0.05,
    })
  );
  const signMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(46, 1.85)),
    signMat
  );
  signMesh.position.set(0, 25.95, 8.78);
  rectRoofAttachments.add(signMesh);

  // Blue vertical facade banner
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBlueBannerTexture(registry, maxAnisotropy),
      roughness: 0.38,
      metalness: 0.1,
    })
  );
  const bannerMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 9.6, 0.32)),
    bannerMat
  );
  bannerMesh.position.set(19.5, 18.2, 9.28);
  rectRoofAttachments.add(bannerMesh);

  // Semicircular front-right columned canopy + wide stepped entrance approach
  const canopyDeck = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        5.8,
        5.8,
        0.72,
        24,
        1,
        false,
        -Math.PI * 0.5,
        Math.PI
      )
    ),
    stoneWhiteMat
  );
  canopyDeck.rotation.y = Math.PI * 0.5;
  canopyDeck.position.set(20.5, 4.65, 9.2);
  canopyDeck.castShadow = false;
  rectorateGroup.add(canopyDeck);

  for (const colX of [16.4, 24.6]) {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.3, 0.36, 4.3, 12)),
      stoneWhiteMat
    );
    pillar.position.set(colX, 2.35, 12.6);
    pillar.castShadow = false;
    rectorateGroup.add(pillar);
    addColliderCenter(spatial, -86 + colX, 20 + 12.6, 0.72, 0.72, 0, 5);
  }

  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.4, 0.24, 0.9 + s * 0.62)),
      travertinePlinthMat
    );
    step.position.set(20.5, 0.12 + (4 - s) * 0.18, 12.4 + s * 0.62);
    rectorateGroup.add(step);
  }

  const tajikFlagTex = createTajikistanFlagTexture(registry, maxAnisotropy);
  const univFlagTex = createUniversityFlagTexture(registry, maxAnisotropy);

  // Rooftop & Plaza Flagpoles (Tajikistan State Flag + TSULBP University Flag)
  const createFlagAssembly = (
    parent: THREE.Group,
    px: number,
    baseY: number,
    pz: number,
    poleH: number,
    flagW: number,
    flagH: number,
    kind: 'tajikistan' | 'university' = 'tajikistan'
  ) => {
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.14, poleH, 10)),
      stoneWhiteMat
    );
    pole.position.set(px, baseY + poleH * 0.5, pz);
    parent.add(pole);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 12, 12)),
      goldAccentMat
    );
    finial.position.set(px, baseY + poleH + 0.18, pz);
    parent.add(finial);

    const fGeo = trackGeo(new THREE.PlaneGeometry(flagW, flagH, 18, 8));
    fGeo.translate(flagW * 0.5, 0, 0);
    const basePos = Float32Array.from(fGeo.attributes.position.array as Float32Array);
    const fMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: kind === 'university' ? univFlagTex : tajikFlagTex,
        roughness: 0.58,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    );
    const fMesh = new THREE.Mesh(fGeo, fMat);
    fMesh.position.set(px + 0.05, baseY + poleH - flagH * 0.52, pz);
    fMesh.castShadow = false;
    parent.add(fMesh);
    flagMeshes.push({ mesh: fMesh, basePositions: basePos, width: flagW });
  };

  createFlagAssembly(rectRoofAttachments, -12.5, 25.3, 8.2, 9.6, 5.8, 2.9, 'tajikistan');
  createFlagAssembly(rectRoofAttachments, 12.5, 25.3, 8.2, 9.6, 5.8, 2.9, 'university');
  rectorateGroup.add(rectRoofAttachments);

  campusSiteGroup.add(rectorateGroup);
  buildingGroups.rectorate = rectorateGroup;

  // Noticeboard / Honor Stand right of Main Building courtyard
  const noticeGroup = new THREE.Group();
  noticeGroup.position.set(-42, 0, 18);
  const nbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createNoticeboardTexture(registry, maxAnisotropy),
      roughness: 0.5,
    })
  );
  for (const px of [-3.6, 3.6]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 3.2, 0.32)),
      travertineBeigeMat
    );
    post.position.set(px, 1.6, 0);
    noticeGroup.add(post);
  }
  const board = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.0, 2.6, 0.25)),
    [
      travertineBeigeMat,
      travertineBeigeMat,
      travertineBeigeMat,
      travertineBeigeMat,
      nbMat,
      nbMat,
    ]
  );
  board.position.set(0, 2.0, 0);
  board.castShadow = false;
  noticeGroup.add(board);
  campusSiteGroup.add(noticeGroup);
  addColliderCenter(spatial, -42, 18, 7.4, 0.8, 0, 4);

  // =========================================================================
  // 2. MONUMENTAL MAIN GATE + 3-BASIN BLUE REFLECTING POOL & FOUNTAIN
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-76, 0, 98);

  const poolRelX = -18;
  const poolRelZ = -54;
  const poolOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34.5, 0.72, 8.8)),
    stoneWhiteMat
  );
  poolOuter.position.set(poolRelX, 0.36, poolRelZ);
  poolOuter.castShadow = false;
  gateGroup.add(poolOuter);
  addColliderCenter(spatial, -76 + poolRelX, 98 + poolRelZ, 34.5, 8.8, 0, 2);

  const poolMosaicMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createPoolMosaicTexture(registry, maxAnisotropy),
      roughness: 0.24,
      metalness: 0.1,
    })
  );
  const poolFloor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(32.5, 7.0)),
    poolMosaicMat
  );
  poolFloor.rotation.x = -Math.PI * 0.5;
  poolFloor.position.set(poolRelX, 0.64, poolRelZ);
  gateGroup.add(poolFloor);

  const waterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      reflectivity: 0.95,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
    })
  );
  const waterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(32.2, 6.8, 32, 10)),
    waterMat
  );
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.set(poolRelX, 0.72, poolRelZ);
  waterMesh.renderOrder = 2;
  gateGroup.add(waterMesh);

  for (const bx of [poolRelX - 5.6, poolRelX + 5.6]) {
    const divider = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.78, 8.8)),
      stoneWhiteMat
    );
    divider.position.set(bx, 0.39, poolRelZ);
    gateGroup.add(divider);
  }

  const fountainJets: THREE.Mesh[] = [];
  const fountainRipples: THREE.Mesh[] = [];
  const jetMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0xbae6fd),
      emissiveIntensity: 0.35,
      roughness: 0.1,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const rippleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const fountainLedMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );

  for (const jx of [poolRelX - 11.2, poolRelX, poolRelX + 11.2]) {
    const ledRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.42, 0.68, 20)),
      fountainLedMaterial
    );
    ledRing.rotation.x = -Math.PI * 0.5;
    ledRing.position.set(jx, 0.67, poolRelZ);
    gateGroup.add(ledRing);

    const nozzle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.42, 0.85, 12)),
      stoneWhiteMat
    );
    nozzle.position.set(jx, 0.92, poolRelZ);
    gateGroup.add(nozzle);

    const jet = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.28, 2.2, 10)),
      jetMat
    );
    jet.position.set(jx, 2.1, poolRelZ);
    jet.renderOrder = 3;
    gateGroup.add(jet);
    fountainJets.push(jet);

    const ripple = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.45, 0.65, 24)),
      rippleMat
    );
    ripple.rotation.x = -Math.PI * 0.5;
    ripple.position.set(jx, 0.75, poolRelZ);
    ripple.renderOrder = 3;
    gateGroup.add(ripple);
    fountainRipples.push(ripple);
  }

  // Monumental Yellow/Ochre Triple-Arched Portal (raised marble plinth + stepped approach)
  const gatePortalPbr = createStuccoWallPbrTextures(registry, maxAnisotropy, '#dca02e');
  const gatePortalMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: gatePortalPbr.map,
      roughnessMap: gatePortalPbr.roughnessMap,
      bumpMap: gatePortalPbr.bumpMap,
      bumpScale: 0.02,
      roughness: 1.0,
      metalness: 0.06,
    })
  );
  const gateFriezeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createGateOrnamentTexture(registry, maxAnisotropy),
      roughness: 0.48,
      metalness: 0.1,
    })
  );

  const centerArchGeo = trackGeo(createArchSpanGeometry(9.6, 4.0, 4.1, 0.2, 2.1));
  const centerArchMesh = new THREE.Mesh(centerArchGeo, gatePortalMat);
  centerArchMesh.position.set(0, 4.2, 0);
  centerArchMesh.castShadow = true;
  gateGroup.add(centerArchMesh);

  for (const sideX of [-8.8, 8.8]) {
    const sideArchGeo = trackGeo(createArchSpanGeometry(4.8, 3.5, 2.0, 0.2, 1.9));
    const sideArchMesh = new THREE.Mesh(sideArchGeo, gatePortalMat);
    sideArchMesh.position.set(sideX, 4.2, 0);
    sideArchMesh.castShadow = true;
    gateGroup.add(sideArchMesh);
  }

  for (const px of [-12.0, -5.4, 5.4, 12.0]) {
    const pierPlinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.5, 1.0, 2.8)),
      travertinePlinthMat
    );
    pierPlinth.position.set(px, 0.5, 0);
    gateGroup.add(pierPlinth);

    const pier = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.1, 8.0, 2.4)),
      gatePortalMat
    );
    pier.position.set(px, 4.0, 0);
    pier.castShadow = true;
    gateGroup.add(pier);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.65, 0.55, 2.95)),
      stoneWhiteMat
    );
    cap.position.set(px, 8.25, 0);
    gateGroup.add(cap);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.45, 12, 12)),
      goldAccentMat
    );
    finial.position.set(px, 8.95, 0);
    gateGroup.add(finial);

    addColliderCenter(spatial, -76 + px, 98, 2.5, 2.8, 0, 9);
  }

  // Colliders for flanking iron-barred side gate bays (leaving center 8.2m arch open!)
  addColliderCenter(spatial, -76 - 8.7, 98, 5.4, 1.2, 0, 5);
  addColliderCenter(spatial, -76 + 8.7, 98, 5.4, 1.2, 0, 5);

  const friezeBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(27.2, 2.4, 2.5)),
    [
      gatePortalMat,
      gatePortalMat,
      stoneWhiteMat,
      gatePortalMat,
      gateFriezeMat,
      gateFriezeMat,
    ]
  );
  friezeBeam.position.set(0, 8.6, 0);
  friezeBeam.castShadow = true;
  gateGroup.add(friezeBeam);

  const centerCrown = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.0, 1.4, 2.2)),
    stoneWhiteMat
  );
  centerCrown.position.set(0, 10.45, 0);
  gateGroup.add(centerCrown);

  // Batch gate wrought-iron bars and wing posts via InstancedMesh (zero castShadow)
  const gateBarCoords: number[] = [];
  for (let gx = -10.2; gx <= 10.2; gx += 0.85) {
    if (Math.abs(gx) < 4.1) continue;
    gateBarCoords.push(gx);
  }
  const gateBarGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 4.0, 6));
  const gateBarInst = new THREE.InstancedMesh(gateBarGeo, darkIronMat, gateBarCoords.length);
  const instDummy = new THREE.Object3D();
  gateBarCoords.forEach((gx, idx) => {
    instDummy.position.set(gx, 2.0, 0);
    instDummy.rotation.set(0, 0, 0);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    gateBarInst.setMatrixAt(idx, instDummy.matrix);
  });
  gateBarInst.instanceMatrix.needsUpdate = true;
  gateBarInst.castShadow = false;
  gateBarInst.computeBoundingSphere();
  gateGroup.add(gateBarInst);

  const gateWingPostXs: number[] = [];
  for (const [startX, endX] of [
    [-50, -13.2],
    [13.2, 44],
  ]) {
    const len = endX - startX;
    const mid = (startX + endX) * 0.5;
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.9, 0.55)),
      gatePortalMat
    );
    base.position.set(mid, 0.45, 0);
    base.castShadow = false;
    gateGroup.add(base);

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.12, 0.12)),
      darkIronMat
    );
    rail.position.set(mid, 2.55, 0);
    gateGroup.add(rail);

    const count = Math.round(len / 5.5);
    for (let i = 0; i <= count; i++) {
      gateWingPostXs.push(startX + (i / count) * len);
    }
    addColliderCenter(spatial, -76 + mid, 98, len, 0.8, 0, 4);
  }
  const gateWingPostGeo = trackGeo(new THREE.BoxGeometry(0.65, 2.9, 0.65));
  const gateWingPostInst = new THREE.InstancedMesh(
    gateWingPostGeo,
    gatePortalMat,
    gateWingPostXs.length
  );
  gateWingPostXs.forEach((px, idx) => {
    instDummy.position.set(px, 1.45, 0);
    instDummy.rotation.set(0, 0, 0);
    instDummy.scale.setScalar(1);
    instDummy.updateMatrix();
    gateWingPostInst.setMatrixAt(idx, instDummy.matrix);
  });
  gateWingPostInst.instanceMatrix.needsUpdate = true;
  gateWingPostInst.castShadow = false;
  gateWingPostInst.computeBoundingSphere();
  gateGroup.add(gateWingPostInst);

  createFlagAssembly(gateGroup, -15.5, 0, 3.2, 8.6, 4.2, 2.1, 'tajikistan');
  createFlagAssembly(gateGroup, 15.5, 0, 3.2, 8.6, 4.2, 2.1, 'university');

  // Zebra crosswalks + crisp white stop lines on Tashkent Avenue (at Main Gate & Promenade)
  const crosswalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createCrosswalkTexture(registry, maxAnisotropy),
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const stopBarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78, metalness: 0.02 })
  );
  const stopBarGeo = trackGeo(new THREE.PlaneGeometry(0.42, 7.2));
  stopBarGeo.rotateX(-Math.PI * 0.5);
  for (const cx of [0, 87]) {
    const cw = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 14.5)), crosswalkMat);
    cw.rotation.x = -Math.PI * 0.5;
    cw.position.set(cx, 0.1, 19.5);
    gateGroup.add(cw);

    const stopSouthLane = new THREE.Mesh(stopBarGeo, stopBarMat);
    stopSouthLane.position.set(cx - 7.8, 0.105, 23.1);
    gateGroup.add(stopSouthLane);

    const stopNorthLane = new THREE.Mesh(stopBarGeo, stopBarMat);
    stopNorthLane.position.set(cx + 7.8, 0.105, 15.9);
    gateGroup.add(stopNorthLane);
  }

  registerClickable(gateGroup, 'main_gate', clickableMeshes);
  campusSiteGroup.add(gateGroup);
  buildingGroups.main_gate = gateGroup;

  // =========================================================================
  // 3. PERIMETER WALLS & WROUGHT-IRON FENCING (WITH SOLID COLLIDERS)
  // =========================================================================
  const fenceGroup = new THREE.Group();
  fenceGroup.name = 'campus-perimeter-walls';

  const addSolidWallSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    wallH = 4.6
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const angle = -Math.atan2(dz, dx);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;

    const wall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len + 0.5, wallH, 0.65)),
      concreteWallMat
    );
    wall.position.set(cx, wallH * 0.5, cz);
    wall.rotation.y = angle;
    wall.castShadow = false;
    wall.receiveShadow = true;
    fenceGroup.add(wall);

    const coping = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len + 0.7, 0.35, 0.85)),
      travertinePlinthMat
    );
    coping.position.set(cx, wallH + 0.17, cz);
    coping.rotation.y = angle;
    fenceGroup.add(coping);

    addWallSegmentCollider(spatial, x1, z1, x2, z2, 0.9, wallH + 0.4);
  };

  const fenceBarPositions: Array<[number, number]> = [];
  const fencePierPositions: Array<[number, number]> = [];

  const addIronFenceSegment = (
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    pierSpacing = 6.5
  ) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const angle = -Math.atan2(dz, dx);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;

    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.65, 0.45)),
      travertinePlinthMat
    );
    curb.position.set(cx, 0.32, cz);
    curb.rotation.y = angle;
    fenceGroup.add(curb);

    for (const ry of [1.2, 2.5]) {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(len, 0.1, 0.1)),
        darkIronMat
      );
      rail.position.set(cx, ry, cz);
      rail.rotation.y = angle;
      fenceGroup.add(rail);
    }

    const barCount = Math.floor(len / 1.1);
    for (let b = 1; b < barCount; b++) {
      const t = b / barCount;
      fenceBarPositions.push([x1 + dx * t, z1 + dz * t]);
    }

    const piers = Math.max(1, Math.round(len / pierSpacing));
    for (let i = 0; i <= piers; i++) {
      const t = i / piers;
      fencePierPositions.push([x1 + dx * t, z1 + dz * t]);
    }

    addWallSegmentCollider(spatial, x1, z1, x2, z2, 0.75, 3.0);
  };

  addSolidWallSegment(-132, 100, -124, 16);
  addSolidWallSegment(-124, 16, -106, 16);
  addSolidWallSegment(-106, 16, -104, -108);
  addSolidWallSegment(-104, -108, 106, -108);

  // Dark wrought-iron fence along bottom-center-right (with open central promenade at x: 4..18)
  addIronFenceSegment(-32, 98, 4, 98);
  addIronFenceSegment(18, 98, 52, 98);
  addIronFenceSegment(52, 98, 52, 34);

  if (fenceBarPositions.length > 0) {
    const fBarGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 5));
    const fBarInst = new THREE.InstancedMesh(fBarGeo, darkIronMat, fenceBarPositions.length);
    fenceBarPositions.forEach(([bx, bz], idx) => {
      instDummy.position.set(bx, 1.55, bz);
      instDummy.rotation.set(0, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      fBarInst.setMatrixAt(idx, instDummy.matrix);
    });
    fBarInst.instanceMatrix.needsUpdate = true;
    fBarInst.castShadow = false;
    fBarInst.computeBoundingSphere();
    fenceGroup.add(fBarInst);
  }
  if (fencePierPositions.length > 0) {
    const fPierGeo = trackGeo(new THREE.BoxGeometry(0.45, 2.8, 0.45));
    const fPierInst = new THREE.InstancedMesh(fPierGeo, darkIronMat, fencePierPositions.length);
    fencePierPositions.forEach(([px, pz], idx) => {
      instDummy.position.set(px, 1.4, pz);
      instDummy.rotation.set(0, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      fPierInst.setMatrixAt(idx, instDummy.matrix);
    });
    fPierInst.instanceMatrix.needsUpdate = true;
    fPierInst.castShadow = false;
    fPierInst.computeBoundingSphere();
    fenceGroup.add(fPierInst);
  }

  campusSiteGroup.add(fenceGroup);

  // =========================================================================
  // 4. SUNKEN CENTRAL FOOTBALL STADIUM (Precision Pitch, 3D Goals w/ Nets,
  //    Continuous Oval Running Track, Bleachers, Safety Railings & Floodlights)
  // =========================================================================
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.set(2, 0, -10);

  // Recessed bowl floor at y = -1.52 (52m x 48m matching exact ground cutout)
  const bowlFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(52, 0.3, 48)),
    turfGreenMat
  );
  bowlFloor.position.set(0, -1.67, 0);
  bowlFloor.receiveShadow = true;
  stadiumGroup.add(bowlFloor);
  addFlatFloorZone(spatial, 2, -10, 48, 44, -1.52, 12);

  // Sloped green turf embankments along North, South-West, and corner slopes
  const slopeAngle = Math.atan2(1.74, 3.6);
  const slopeLen = Math.hypot(1.74, 3.6);
  const addEmbankmentSlope = (
    lx: number,
    lz: number,
    w: number,
    rotY: number
  ) => {
    const slope = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, 0.28, slopeLen)),
      turfGreenMat
    );
    slope.position.set(lx, -0.68, lz);
    slope.rotation.y = rotY;
    slope.rotation.x = slopeAngle;
    slope.receiveShadow = true;
    stadiumGroup.add(slope);
  };
  addEmbankmentSlope(0, -22.2, 51.6, 0);
  addEmbankmentSlope(-10.5, 22.2, 30.6, Math.PI); // West half of south bank (x: -25.8..+4.8)
  addEmbankmentSlope(20.6, 22.2, 10.4, Math.PI); // East stub of south bank (x: +15.4..+25.8)

  // Concrete 4-tier Spectator Bleachers on West & East sides of the stadium bowl
  const bleacherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  for (const side of [-1, 1]) {
    for (let tier = 0; tier < 4; tier++) {
      const stepW = 1.65;
      const stepH = 0.42;
      const stepX = side * (16.4 + tier * 1.55);
      const stepY = -1.52 + (tier + 0.5) * stepH;
      const bleacher = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(stepW, stepH, 34)),
        tier % 2 === 0 ? bleacherMat : travertinePlinthMat
      );
      bleacher.position.set(stepX, stepY, 0);
      bleacher.castShadow = false;
      bleacher.receiveShadow = true;
      stadiumGroup.add(bleacher);
    }
    // Turf backing behind bleachers up to the outer rim
    const backPad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 1.68, 44)),
      turfGreenMat
    );
    backPad.position.set(side * 23.6, -0.68, 0);
    backPad.receiveShadow = true;
    stadiumGroup.add(backPad);
  }

  // Concrete rim curb framing the stadium bowl at campus ground level (gap x: 4.0..14.0 for south stairs)
  const stadiumRimSegments: Array<[number, number, number, number]> = [
    [0, -24.0, 52.0, 0.75], // North rim
    [-11.0, 24.0, 30.0, 0.75], // South-west rim (-26..+4)
    [20.0, 24.0, 12.0, 0.75], // South-east rim (+14..+26)
    [-25.8, 0, 0.75, 48.6], // West rim
    [25.8, 0, 0.75, 48.6], // East rim
  ];
  const stadiumRailPosts: Array<[number, number]> = [];
  const railH = 0.96;
  for (const [cx, cz, cw, cd] of stadiumRimSegments) {
    const rim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw, 0.42, cd)),
      travertinePlinthMat
    );
    rim.position.set(cx, 0.14, cz);
    rim.receiveShadow = true;
    stadiumGroup.add(rim);

    // Perimeter Safety Railing atop concrete rim
    const topRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw > cd ? cw : 0.08, 0.08, cd > cw ? cd : 0.08)),
      darkIronMat
    );
    topRail.position.set(cx, 0.35 + railH, cz);
    stadiumGroup.add(topRail);

    const midRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw > cd ? cw : 0.06, 0.05, cd > cw ? cd : 0.06)),
      darkIronMat
    );
    midRail.position.set(cx, 0.35 + railH * 0.52, cz);
    stadiumGroup.add(midRail);

    const span = Math.max(cw, cd);
    const postCount = Math.max(2, Math.round(span / 3.4));
    for (let p = 0; p <= postCount; p++) {
      const t = p / postCount - 0.5;
      const px = cw > cd ? cx + t * (cw - 0.3) : cx;
      const pz = cd > cw ? cz + t * (cd - 0.3) : cz;
      stadiumRailPosts.push([px, pz]);
    }
  }
  if (stadiumRailPosts.length > 0) {
    const stPostGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.055, railH, 6));
    const stPostInst = new THREE.InstancedMesh(stPostGeo, darkIronMat, stadiumRailPosts.length);
    stadiumRailPosts.forEach(([px, pz], idx) => {
      instDummy.position.set(px, 0.35 + railH * 0.5, pz);
      instDummy.rotation.set(0, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      stPostInst.setMatrixAt(idx, instDummy.matrix);
    });
    stPostInst.instanceMatrix.needsUpdate = true;
    stPostInst.castShadow = false;
    stPostInst.computeBoundingSphere();
    stadiumGroup.add(stPostInst);
  }

  // Colliders along stadium rim & bleachers (leaving south staircase x: 5.5..16.5 open!)
  addColliderCenter(spatial, 2, -34.0, 52.0, 1.4, -2, 2);
  addColliderCenter(spatial, -23.8, -10, 1.4, 48.6, -2, 2);
  addColliderCenter(spatial, 27.8, -10, 1.4, 48.6, -2, 2);
  addColliderCenter(spatial, -9.0, 14.0, 29.8, 1.4, -2, 2);
  addColliderCenter(spatial, 22.0, 14.0, 11.6, 1.4, -2, 2);
  // Bleacher side colliders inside bowl
  addColliderCenter(spatial, 2 - 20.5, -10, 7.2, 34, -2, 1.5);
  addColliderCenter(spatial, 2 + 20.5, -10, 7.2, 34, -2, 1.5);

  // Unobstructed South Pedestrian Staircase (world x = 11 -> stadium local x = 9, aligned with Promenade)
  const stairSteps = 8;
  for (let s = 0; s < stairSteps; s++) {
    const t = s / (stairSteps - 1);
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6, 0.24, 0.72)),
      stoneWhiteMat
    );
    step.position.set(9, -1.4 + t * 1.48, 20.2 + t * 3.8);
    step.receiveShadow = true;
    stadiumGroup.add(step);
  }
  for (const sideX of [4.1, 13.9]) {
    const cheek = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 1.1, 4.4)),
      travertinePlinthMat
    );
    cheek.position.set(sideX, -0.5, 22.1);
    stadiumGroup.add(cheek);
    addColliderCenter(spatial, 2 + sideX, -10 + 22.1, 0.6, 4.4, -2, 2);
  }
  addRampFloorZone(spatial, 6.2, 15.8, 9.8, 14.4, -1.52, 0.22, 'z', 26);

  // Continuous Smooth Oval Running Track (5 Lanes, Zero Overlapping Corners / Zero Z-Fighting)
  const trackStraightHalf = 5.6;
  const trackRInner = 11.6;
  const trackROuter = 14.8;

  // Inner green oval turf pad filling the D-ends behind both goals
  const innerOvalShape = new THREE.Shape();
  innerOvalShape.moveTo(-trackRInner, -trackStraightHalf);
  innerOvalShape.lineTo(-trackRInner, trackStraightHalf);
  innerOvalShape.absarc(0, trackStraightHalf, trackRInner, Math.PI, 2 * Math.PI, false);
  innerOvalShape.lineTo(trackRInner, -trackStraightHalf);
  innerOvalShape.absarc(0, -trackStraightHalf, trackRInner, 0, Math.PI, false);

  const innerOvalGeo = trackGeo(new THREE.ShapeGeometry(innerOvalShape, 28));
  innerOvalGeo.rotateX(-Math.PI * 0.5);
  const innerOvalMesh = new THREE.Mesh(innerOvalGeo, turfGreenMat);
  innerOvalMesh.position.set(0, -1.5, 0);
  innerOvalMesh.receiveShadow = true;
  stadiumGroup.add(innerOvalMesh);

  const ribbonTrackGeo = trackGeo(
    createOvalTrackRibbonGeometry(trackStraightHalf, trackRInner, trackROuter, 28)
  );
  const runningTrackMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRunningTrackRibbonTexture(registry, maxAnisotropy),
      roughness: 0.84,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const trackMesh = new THREE.Mesh(ribbonTrackGeo, runningTrackMat);
  trackMesh.position.set(0, -1.485, 0);
  trackMesh.receiveShadow = true;
  stadiumGroup.add(trackMesh);

  // Crisp inner & outer track curb rings
  for (const [rIn, rOut] of [
    [trackRInner - 0.18, trackRInner],
    [trackROuter, trackROuter + 0.2],
  ]) {
    const curbGeo = trackGeo(createOvalTrackRibbonGeometry(trackStraightHalf, rIn, rOut, 28));
    const curbMesh = new THREE.Mesh(curbGeo, stoneWhiteMat);
    curbMesh.position.set(0, -1.47, 0);
    stadiumGroup.add(curbMesh);
  }

  // Regulation Emerald Football Pitch with Corner Arcs, Penalty Boxes & Center Circle
  const pitchMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createStadiumPitchTexture(registry, maxAnisotropy),
      roughness: 0.9,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const pitchMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(16.4, 26.4)),
    pitchMat
  );
  pitchMesh.rotation.x = -Math.PI * 0.5;
  pitchMesh.position.set(0, -1.46, 0);
  pitchMesh.receiveShadow = true;
  stadiumGroup.add(pitchMesh);

  // 3D Football Goals with Realistic Nets at Both Ends (z = ±12.15 goal lines)
  const goalNetMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createGoalNetTexture(registry, maxAnisotropy),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.7,
    })
  );
  for (const dir of [-1, 1]) {
    const goalZ = dir * 12.12;
    const goalGroup = new THREE.Group();
    goalGroup.position.set(0, -1.46, goalZ);
    if (dir === -1) goalGroup.rotation.y = Math.PI; // Opens toward pitch center

    const gW = 4.2;
    const gH = 1.85;
    const gD = 1.25;

    // Front posts & crossbar
    const crossbar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, gW + 0.12, 8)),
      stoneWhiteMat
    );
    crossbar.rotation.z = Math.PI * 0.5;
    crossbar.position.set(0, gH, 0);
    goalGroup.add(crossbar);

    for (const gx of [-gW * 0.5, gW * 0.5]) {
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.06, 0.06, gH, 8)),
        stoneWhiteMat
      );
      post.position.set(gx, gH * 0.5, 0);
      goalGroup.add(post);

      // Base ground bar & top support bar extending backward (+Z in goal local)
      const baseSide = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.06, 0.06, gD)),
        stoneWhiteMat
      );
      baseSide.position.set(gx, 0.03, gD * 0.5);
      goalGroup.add(baseSide);

      const topSide = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.05, 0.05, gD * 0.72)),
        stoneWhiteMat
      );
      topSide.position.set(gx, gH, gD * 0.36);
      goalGroup.add(topSide);

      const backDrop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, gH * 1.05, 6)),
        stoneWhiteMat
      );
      backDrop.position.set(gx, gH * 0.5, gD * 0.86);
      backDrop.rotation.x = -0.22;
      goalGroup.add(backDrop);
    }

    const backGroundBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gW, 0.06, 0.06)),
      stoneWhiteMat
    );
    backGroundBar.position.set(0, 0.03, gD);
    goalGroup.add(backGroundBar);

    // Net panels (back, top, left, right)
    const backNet = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(gW, gH)),
      goalNetMat
    );
    backNet.position.set(0, gH * 0.5, gD * 0.86);
    backNet.rotation.x = -0.22;
    goalGroup.add(backNet);

    const topNet = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(gW, gD * 0.75)),
      goalNetMat
    );
    topNet.rotation.x = Math.PI * 0.5;
    topNet.position.set(0, gH, gD * 0.36);
    goalGroup.add(topNet);

    for (const gx of [-gW * 0.5, gW * 0.5]) {
      const sideNet = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(gD * 0.9, gH)),
        goalNetMat
      );
      sideNet.rotation.y = Math.PI * 0.5;
      sideNet.position.set(gx, gH * 0.5, gD * 0.45);
      goalGroup.add(sideNet);
    }

    stadiumGroup.add(goalGroup);
  }

  // 4 Corner Stadium Floodlight Masts with LED Lamp Banks
  const stadiumFloodMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: new THREE.Color(0xe0f2fe),
      emissiveIntensity: 0.15,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  for (const [fx, fz] of [
    [-24.4, -22.2],
    [24.4, -22.2],
    [-24.4, 22.2],
    [24.4, 22.2],
  ]) {
    const mastGroup = new THREE.Group();
    mastGroup.position.set(fx, 0.2, fz);
    mastGroup.lookAt(0, 0.2, 0);

    const mast = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.16, 0.3, 15.2, 10)),
      darkIronMat
    );
    mast.position.y = 7.6;
    mast.castShadow = false;
    mastGroup.add(mast);

    const headRack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 1.35, 0.35)),
      darkIronMat
    );
    headRack.position.set(0, 15.1, 0.2);
    headRack.rotation.x = 0.42;
    mastGroup.add(headRack);

    const lampBank = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.35, 1.1)),
      stadiumFloodMaterial
    );
    lampBank.position.set(0, 15.0, 0.4);
    lampBank.rotation.x = 0.42;
    mastGroup.add(lampBank);

    stadiumGroup.add(mastGroup);
  }

  registerClickable(stadiumGroup, 'stadium', clickableMeshes);
  campusSiteGroup.add(stadiumGroup);
  buildingGroups.stadium = stadiumGroup;

  // =========================================================================
  // 5. CENTRAL PARK PROMENADE & SECONDARY ARCHWAY (green_square)
  // =========================================================================
  const squareGroup = new THREE.Group();
  squareGroup.position.set(11, 0, 66);

  const promenadeMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14, 0.24, 72)),
    bruschatkaWalkMat
  );
  promenadeMesh.position.set(0, 0.12, -4);
  promenadeMesh.receiveShadow = true;
  squareGroup.add(promenadeMesh);
  addFlatFloorZone(spatial, 11, 62, 14, 72, 0.24, 8);

  for (const ax of [-5.2, 5.2]) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.1, 4.8, 1.4)),
      gatePortalMat
    );
    col.position.set(ax, 2.4, -16);
    col.castShadow = true;
    squareGroup.add(col);
    addColliderCenter(spatial, 11 + ax, 66 - 16, 1.2, 1.5, 0, 5);
  }
  const archSpan = new THREE.Mesh(
    trackGeo(createArchSpanGeometry(11.6, 2.0, 4.1, 0.1, 1.5)),
    gatePortalMat
  );
  archSpan.position.set(0, 4.2, -16);
  archSpan.castShadow = true;
  squareGroup.add(archSpan);

  const archRoofCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.2, 0.35, 2.0)),
    darkIronMat
  );
  archRoofCap.position.set(0, 6.4, -16);
  squareGroup.add(archRoofCap);

  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(13.5, 0.2, 0.8 + s * 0.5)),
      travertinePlinthMat
    );
    step.position.set(0, 0.1 + (3 - s) * 0.14, 31 + s * 0.5);
    squareGroup.add(step);
  }

  registerClickable(squareGroup, 'green_square', clickableMeshes);
  campusSiteGroup.add(squareGroup);
  buildingGroups.green_square = squareGroup;

  // =========================================================================
  // 6. SCIENTIFIC LIBRARY (2 Stories, right of stadium at (44, -12))
  // =========================================================================
  const libraryHallGroup = new THREE.Group();
  libraryHallGroup.position.set(44, 0, -12);

  const libFacadeTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e6c982',
    corniceHex: '#f8fafc',
    plinthHex: '#8d2d26',
    windowHex: '#255585',
    stories: 1,
    bays: 8,
    pilasters: true,
    seed: 204,
  });
  const libFacadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: libFacadeTex.map,
      roughnessMap: libFacadeTex.roughnessMap,
      metalnessMap: libFacadeTex.metalnessMap,
      emissiveMap: libFacadeTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.1,
    })
  );
  nightEmissiveMaterials.push(libFacadeMat);

  const libPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.0, 0.9, 28.8)),
    redPlinthMat
  );
  libPlinth.position.set(0, 0.45, -1.5);
  libraryHallGroup.add(libPlinth);

  // Enterable Ground Floor Reading Hall (Floor 1: y = 0.90..4.80)
  buildLibraryHallGroundFloor(libraryHallGroup, interiorCtx, interiorKit, libFacadeMat);

  // Upper 2nd Story (Floor 2: y = 4.80..8.60)
  const libUpperBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.2, 3.8, 28)),
    [libFacadeMat, libFacadeMat, travertinePlinthMat, redPlinthMat, libFacadeMat, libFacadeMat]
  );
  libUpperBody.position.set(0, 4.8 + 1.9, -1.5);
  libUpperBody.castShadow = true;
  libraryHallGroup.add(libUpperBody);

  for (const cy of [4.8, 8.65]) {
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.2, 0.34, 28.8)),
      stoneWhiteMat
    );
    ledge.position.set(0, cy, -1.5);
    libraryHallGroup.add(ledge);
  }
  for (let pz = -13; pz <= 10; pz += 5.75) {
    for (const px of [-5.75, 5.75]) {
      const pil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.4, 7.7, 0.6)),
        stoneWhiteMat
      );
      pil.position.set(px, 4.75, pz);
      libraryHallGroup.add(pil);
    }
  }

  // Semicircular southern reading rotunda with reflective glass & white columns (2 stories)
  const southBay = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        5.5,
        5.5,
        7.7,
        24,
        1,
        false,
        -Math.PI * 0.5,
        Math.PI
      )
    ),
    glassCyanMat
  );
  southBay.position.set(0, 4.75, 12.5);
  southBay.castShadow = false;
  libraryHallGroup.add(southBay);
  addColliderCenter(spatial, 44, -12 + 15.2, 9.5, 4.8, 0.9, 9);

  for (let i = 0; i <= 4; i++) {
    const ang = (i / 4) * Math.PI - Math.PI * 0.5;
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 7.8, 10)),
      stoneWhiteMat
    );
    col.position.set(Math.sin(ang) * 5.85, 4.75, 12.5 + Math.cos(ang) * 5.85);
    libraryHallGroup.add(col);
  }

  const bayCornice = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        6.1,
        6.1,
        0.45,
        24,
        1,
        false,
        -Math.PI * 0.5,
        Math.PI
      )
    ),
    stoneWhiteMat
  );
  bayCornice.position.set(0, 8.65, 12.5);
  libraryHallGroup.add(bayCornice);

  // Library Signage on East Entrance Fascia
  const libSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        'БИБЛИОТЕКА · КИТОБХОНА',
        'НАУЧНАЯ БИБЛИОТЕКА ДДҲБСТ',
        '#7f1d1d',
        '#fef3c7',
        '#fbbf24'
      ),
      roughness: 0.42,
    })
  );
  const libSignEast = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 1.15, 7.6)),
    libSignMat
  );
  libSignEast.position.set(5.95, 5.2, 7.5);
  libraryHallGroup.add(libSignEast);

  // Standing-seam red metal pitched roof + conical rotunda cap
  const libRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(29.4, 12.8, 3.4)),
    redRoofMat
  );
  libRoof.rotation.y = Math.PI * 0.5;
  libRoof.position.set(0, 8.82, -1.5);
  libRoof.castShadow = true;
  libraryHallGroup.add(libRoof);

  const bayConeRoof = new THREE.Mesh(
    trackGeo(
      new THREE.ConeGeometry(
        6.2,
        3.4,
        24,
        1,
        false,
        -Math.PI * 0.5,
        Math.PI
      )
    ),
    redRoofMat
  );
  bayConeRoof.position.set(0, 10.52, 12.5);
  bayConeRoof.castShadow = true;
  libraryHallGroup.add(bayConeRoof);

  registerClickable(libraryHallGroup, 'building_5_new', clickableMeshes);
  campusSiteGroup.add(libraryHallGroup);
  buildingGroups.building_5_new = libraryHallGroup;

  // =========================================================================
  // 7. TECHNOPARK — 1 STORY PANORAMIC GLASS HUB + COMPUTER LABS (46, 19)
  // =========================================================================
  const techSlateRoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRoofTileTexture(registry, maxAnisotropy, '#1e3a5f'),
      roughness: 0.36,
      metalness: 0.42,
    })
  );
  const technoparkGroup = new THREE.Group();
  technoparkGroup.position.set(46, 0, 19);
  buildTechnoparkBuilding(technoparkGroup, interiorCtx, interiorKit, techSlateRoofMat);
  registerClickable(technoparkGroup, 'east_rotunda_hall', clickableMeshes);
  campusSiteGroup.add(technoparkGroup);
  buildingGroups.east_rotunda_hall = technoparkGroup;

  // =========================================================================
  // 8. SINGLE-STORY WEST ANNEX + 2 AUXILIARY 1-STORY PAVILIONS
  // =========================================================================
  const singleStoryTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e6c982',
    corniceHex: '#f8fafc',
    plinthHex: '#8d2d26',
    windowHex: '#255585',
    stories: 1,
    bays: 6,
    pilasters: true,
    seed: 212,
  });
  const singleStoryMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: singleStoryTex.map,
      roughnessMap: singleStoryTex.roughnessMap,
      metalnessMap: singleStoryTex.metalnessMap,
      emissiveMap: singleStoryTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.1,
    })
  );
  nightEmissiveMaterials.push(singleStoryMat);

  // West Single-Story Academic Annex (sports_hall id)
  const rearHallGroup = new THREE.Group();
  rearHallGroup.position.set(-82, 0, -18);

  const rearPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(35, 0.65, 13.4)),
    redPlinthMat
  );
  rearPlinth.position.set(0, 0.32, 0);
  rearHallGroup.add(rearPlinth);

  const rearBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34, 4.6, 12.5)),
    [
      singleStoryMat,
      singleStoryMat,
      travertinePlinthMat,
      redPlinthMat,
      singleStoryMat,
      singleStoryMat,
    ]
  );
  rearBody.position.set(0, 0.65 + 2.3, 0);
  rearBody.castShadow = true;
  rearHallGroup.add(rearBody);
  addColliderCenter(spatial, -82, -18, 35, 13.4, 0, 8);

  const rearDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.2, 2.8, 0.25)),
    interiorKit.darkWoodMat
  );
  rearDoor.position.set(0, 2.05, 6.28);
  rearHallGroup.add(rearDoor);

  const rearWing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.5, 4.0, 5.2)),
    travertineBeigeMat
  );
  rearWing.position.set(-18.5, 2.0, 2.2);
  rearWing.castShadow = true;
  rearHallGroup.add(rearWing);
  addColliderCenter(spatial, -100.5, -15.8, 5.6, 5.4, 0, 6);

  const rearCornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34.8, 0.32, 13.3)),
    stoneWhiteMat
  );
  rearCornice.position.set(0, 5.4, 0);
  rearHallGroup.add(rearCornice);

  const rearRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(35.6, 14.0, 3.2)),
    redRoofMat
  );
  rearRoof.position.set(0, 5.56, 0);
  rearRoof.castShadow = true;
  rearHallGroup.add(rearRoof);

  // Background single-story utility/academic structure north of Main Building (unlabeled, non-interactive)
  campusSiteGroup.add(rearHallGroup);

  // Two smaller 1-story auxiliary / utility structures (clean doors, windows, roof trim)
  const auxGroup = new THREE.Group();
  for (const [ax, az, bw, bd] of [
    [-52, -18, 7.2, 12.5],
    [-42, -17, 7.2, 15.5],
  ]) {
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, 4.0, bd)),
      [
        singleStoryMat,
        singleStoryMat,
        travertinePlinthMat,
        redPlinthMat,
        singleStoryMat,
        singleStoryMat,
      ]
    );
    body.position.set(ax, 2.0, az);
    body.castShadow = true;
    body.receiveShadow = true;
    auxGroup.add(body);
    addColliderCenter(spatial, ax, az, bw + 0.4, bd + 0.4, 0, 6);

    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.8, 2.5, 0.2)),
      interiorKit.darkWoodMat
    );
    door.position.set(ax, 1.25, az + bd * 0.5 + 0.05);
    auxGroup.add(door);

    const eaves = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw + 0.6, 0.25, bd + 0.6)),
      stoneWhiteMat
    );
    eaves.position.set(ax, 4.12, az);
    auxGroup.add(eaves);

    const roof = new THREE.Mesh(
      trackGeo(createPitchedRoofGeometry(bd + 1.0, bw + 1.0, 2.0)),
      redRoofMat
    );
    roof.rotation.y = Math.PI * 0.5;
    roof.position.set(ax, 4.24, az);
    roof.castShadow = true;
    auxGroup.add(roof);
  }
  campusSiteGroup.add(auxGroup);

  // =========================================================================
  // 9. L-SHAPED BROWN-ROOFED BUILDING (Strictly 1 Story, Clean Doors & Windows)
  // =========================================================================
  const lBldgGroup = new THREE.Group();
  lBldgGroup.position.set(-36, 0, -58);

  const lMainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(30, 4.6, 8.8)),
    travertineBeigeMat
  );
  lMainBody.position.set(0, 2.3, 1.5);
  lMainBody.castShadow = true;
  lMainBody.receiveShadow = true;
  lBldgGroup.add(lMainBody);
  addColliderCenter(spatial, -36, -56.5, 30.4, 9.2, 0, 6);

  const lWingBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.2, 4.6, 11.5)),
    travertineBeigeMat
  );
  lWingBody.position.set(10.4, 2.3, -7.2);
  lWingBody.castShadow = true;
  lWingBody.receiveShadow = true;
  lBldgGroup.add(lWingBody);
  addColliderCenter(spatial, -25.6, -65.2, 9.6, 11.8, 0, 6);

  const lMainRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(31.2, 0.55, 9.8)),
    brownRoofMat
  );
  lMainRoof.position.set(0, 4.88, 1.5);
  lMainRoof.castShadow = true;
  lBldgGroup.add(lMainRoof);

  const lWingRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.2, 0.55, 12.2)),
    brownRoofMat
  );
  lWingRoof.position.set(10.4, 4.88, -7.2);
  lWingRoof.castShadow = true;
  lBldgGroup.add(lWingRoof);

  for (let gx = -11.5; gx <= 11.5; gx += 5.75) {
    const winBay = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 2.9, 0.3)),
      glassCyanMat
    );
    winBay.position.set(gx, 2.45, 5.95);
    lBldgGroup.add(winBay);
  }
  const lDoor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 2.8, 0.25)),
    interiorKit.darkWoodMat
  );
  lDoor.position.set(0, 1.4, 5.98);
  lBldgGroup.add(lDoor);
  campusSiteGroup.add(lBldgGroup);

  // =========================================================================
  // 10. 2ND ACADEMIC BUILDING (Top-Right) — STRICTLY 4 STORIES + ENTERABLE
  // =========================================================================
  const neHallGroup = new THREE.Group();
  neHallGroup.position.set(40, 0, -64);

  const neGroundTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e5c678',
    corniceHex: '#f8fafc',
    plinthHex: undefined,
    windowHex: '#255585',
    stories: 1,
    bays: 14,
    pilasters: true,
    seed: 300,
  });
  const neUpperTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e5c678',
    corniceHex: '#f8fafc',
    plinthHex: undefined,
    windowHex: '#255585',
    stories: 3,
    bays: 14,
    pilasters: true,
    seed: 301,
  });
  const neGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: neGroundTex.map,
      roughnessMap: neGroundTex.roughnessMap,
      metalnessMap: neGroundTex.metalnessMap,
      emissiveMap: neGroundTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.15,
    })
  );
  const neUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: neUpperTex.map,
      roughnessMap: neUpperTex.roughnessMap,
      metalnessMap: neUpperTex.metalnessMap,
      emissiveMap: neUpperTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 1.15,
    })
  );
  nightEmissiveMaterials.push(neGroundMat, neUpperMat);

  const nePlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50, 0.85, 16.5)),
    travertinePlinthMat
  );
  nePlinth.position.set(0, 0.42, 0);
  neHallGroup.add(nePlinth);

  // Enterable Ground Floor (Floor 1: y = 0.85..4.05)
  buildSecondBuildingGroundFloor(neHallGroup, interiorCtx, interiorKit, neGroundMat);

  // Wide marble stairs & courtyard walkway up to front center recessed portico
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.2, 0.17, 0.72 + s * 0.5)),
      stoneWhiteMat
    );
    step.position.set(0, 0.09 + (4 - s) * 0.155, 8.6 + s * 0.52);
    step.receiveShadow = true;
    neHallGroup.add(step);
  }
  const nePorticoWalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.5, 0.08, 12.0)),
    bruschatkaWalkMat
  );
  nePorticoWalk.position.set(0, 0.04, 16.5);
  nePorticoWalk.receiveShadow = true;
  neHallGroup.add(nePorticoWalk);

  const nePorticoCanopy = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.4, 0.52, 3.8)),
    stoneWhiteMat
  );
  nePorticoCanopy.position.set(0, 4.25, 8.9);
  nePorticoCanopy.castShadow = true;
  neHallGroup.add(nePorticoCanopy);

  const neSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        '2-Й КОРПУС · БИНОИ 2-ЮМ',
        'ФАКУЛЬТЕТЫ И АУДИТОРИИ',
        '#1e293b',
        '#f8fafc',
        '#f59e0b'
      ),
      emissiveMap: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        '2-Й КОРПУС · БИНОИ 2-ЮМ',
        'ФАКУЛЬТЕТЫ И АУДИТОРИИ',
        '#1e293b',
        '#f8fafc',
        '#f59e0b'
      ),
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.2,
      roughness: 0.4,
    })
  );
  nightEmissiveMaterials.push(neSignMat);
  const nePorticoSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 0.95, 0.2)),
    neSignMat
  );
  nePorticoSign.position.set(0, 4.78, 10.75);
  neHallGroup.add(nePorticoSign);

  for (const px of [-3.5, 3.5]) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.25, 0.3, 3.85, 12)),
      stoneWhiteMat
    );
    col.position.set(px, 2.35, 10.0);
    col.castShadow = false;
    neHallGroup.add(col);
    addColliderCenter(spatial, 40 + px, -64 + 10.0, 0.65, 0.65, 0, 5);
  }

  // Ground-floor cornice ledge + Ground-floor slices of Front-Right Wing & East Rotunda (Upper floors built modularly)
  const neF1Ledge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(49.2, 0.3, 15.6)),
    stoneWhiteMat
  );
  neF1Ledge.position.set(0, 4.05, 0);
  neHallGroup.add(neF1Ledge);

  const neFrontWingF1 = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.5, 4.05, 11)),
    neUpperMat
  );
  neFrontWingF1.position.set(17.5, 2.025, 12.2);
  neFrontWingF1.castShadow = true;
  neHallGroup.add(neFrontWingF1);
  addColliderCenter(spatial, 57.5, -51.8, 13.7, 11.2, 0, 15);

  const neEastRotundaF1 = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(5.8, 5.8, 4.05, 24, 1, false, 0, Math.PI)
    ),
    neUpperMat
  );
  neEastRotundaF1.position.set(24.2, 2.025, 0);
  neEastRotundaF1.castShadow = true;
  neHallGroup.add(neEastRotundaF1);
  addColliderCenter(spatial, 66.5, -64, 5.6, 11.4, 0, 14);

  // West step-down 1-story side annex
  const neWestAnnex = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.5, 4.6, 8.5)),
    singleStoryMat
  );
  neWestAnnex.position.set(-27.2, 2.3, 2);
  neHallGroup.add(neWestAnnex);
  addColliderCenter(spatial, 12.8, -62, 6.7, 8.7, 0, 6);

  // Build Modular Multi-Story Upper Floors, Stairs, Glazed Walls, Instanced Furniture & Doors for Rectorate (1..7) and 2nd Building (1..4)
  const multiStory = buildMultiStoryCampusInteriors(
    rectorateGroup,
    neHallGroup,
    interiorCtx,
    interiorKit,
    rectUpperMat,
    rectSideMat,
    rectRoofSlabMat,
    neUpperMat,
    stoneWhiteMat,
    createPitchedRoofGeometry
  );
  multiStory.rectorateRoof.add(rectRoofAttachments);
  registerClickable(rectorateGroup, 'rectorate', clickableMeshes);
  registerClickable(neHallGroup, 'northeast_main_hall', clickableMeshes);
  campusSiteGroup.add(neHallGroup);
  buildingGroups.northeast_main_hall = neHallGroup;

  const allInteractiveDoors: InteractiveDoorEntry[] = [
    ...interiorExtras.interactiveDoors,
    ...multiStory.interactiveDoors,
  ];
  const allDoorPlaqueMeshes: THREE.Object3D[] = [
    ...interiorExtras.doorPlaqueMeshes,
    ...multiStory.doorPlaqueMeshes,
  ];
  const allInteractableMeshes: THREE.Object3D[] = [
    ...interiorExtras.interactableMeshes,
    ...multiStory.interactableMeshes,
  ];

  // =========================================================================
  // 11. 5TH ACADEMIC BUILDING (2 Stories, 46, -94) & TWIN SPORTS HALL (2 Stories, 19, -94)
  // =========================================================================
  const fifthAcademicGroup = new THREE.Group();
  fifthAcademicGroup.position.set(46, 0, -94);

  const fifthAcPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(29.4, 0.65, 16.2)),
    redPlinthMat
  );
  fifthAcPlinth.position.set(0, 0.32, 0);
  fifthAcademicGroup.add(fifthAcPlinth);

  // Enterable Ground Floor (Floor 1: y = 0.65..4.00)
  buildFifthBuildingGroundFloor(fifthAcademicGroup, interiorCtx, interiorKit, singleStoryMat);

  // Stepped South Entrance Approach
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.4, 0.18, 0.8 + s * 0.5)),
      stoneWhiteMat
    );
    step.position.set(0, 0.12 + (2 - s) * 0.17, 8.2 + s * 0.5);
    fifthAcademicGroup.add(step);
  }

  const fifthAcSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        '5-Й КОРПУС · БИНОИ 5-УМ',
        'УЧЕБНЫЕ АУДИТОРИИ И КАФЕДРЫ',
        '#7f1d1d',
        '#ffffff',
        '#fde047'
      ),
      roughness: 0.42,
    })
  );

  // Open Walkable Floor 2 + Stairwell + Modular Roof
  const fifthUpper = buildFifthBuildingUpperFloor(
    fifthAcademicGroup,
    interiorCtx,
    interiorKit,
    singleStoryMat,
    stoneWhiteMat,
    redRoofMat,
    fifthAcSignMat,
    createPitchedRoofGeometry,
    allInteractiveDoors,
    allDoorPlaqueMeshes,
    allInteractableMeshes,
    multiStory.indoorCharacters,
    multiStory.shellMeshesForXray
  );

  registerClickable(fifthAcademicGroup, 'south_stadium_pavilion', clickableMeshes);
  campusSiteGroup.add(fifthAcademicGroup);
  buildingGroups.south_stadium_pavilion = fifthAcademicGroup;

  // Matching 2-Story Twin Sports Hall / Gymnasium right next to 5th Academic Building at (19, 0, -94)
  const sportsGymGroup = new THREE.Group();
  sportsGymGroup.position.set(19, 0, -94);

  const gymPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(23.2, 0.65, 16.8)),
    redPlinthMat
  );
  gymPlinth.position.set(0, 0.32, 0);
  sportsGymGroup.add(gymPlinth);

  // Enterable Ground Floor Indoor Basketball & Volleyball Court (Floor 1: y = 0.65..4.85)
  buildSportsHallGroundFloor(sportsGymGroup, interiorCtx, interiorKit, singleStoryMat);

  // Stepped South Entrance Approach
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.0, 0.18, 0.8 + s * 0.5)),
      stoneWhiteMat
    );
    step.position.set(0, 0.12 + (2 - s) * 0.17, 8.6 + s * 0.5);
    sportsGymGroup.add(step);
  }

  // Matching 2nd Story Twin Upper Volume (Floor 2: y = 4.85..8.15)
  const gymUpper = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.0, 3.3, 15.6)),
    [
      singleStoryMat,
      singleStoryMat,
      travertinePlinthMat,
      redPlinthMat,
      singleStoryMat,
      singleStoryMat,
    ]
  );
  gymUpper.position.set(0, 4.85 + 1.65, 0);
  gymUpper.castShadow = true;
  sportsGymGroup.add(gymUpper);

  for (const cy of [4.85, 8.2]) {
    const band = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(22.8, 0.32, 16.4)),
      stoneWhiteMat
    );
    band.position.set(0, cy, 0);
    sportsGymGroup.add(band);
  }

  for (const px of [-9.8, -3.5, 3.5, 9.8]) {
    for (const pz of [-7.9, 7.9]) {
      const pil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.52, 7.55, 0.36)),
        stoneWhiteMat
      );
      pil.position.set(px, 4.4, pz);
      sportsGymGroup.add(pil);
    }
  }

  const gymSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        'СПОРТЗАЛ · ТОЛОРИ ВАРЗИШӢ',
        'БАСКЕТБОЛ · ВОЛЕЙБОЛ · ДДҲБСТ',
        '#7f1d1d',
        '#ffffff',
        '#fde047'
      ),
      roughness: 0.42,
    })
  );
  const gymSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 1.12, 0.24)),
    gymSignMat
  );
  gymSign.position.set(0, 5.1, 8.02);
  sportsGymGroup.add(gymSign);

  const gymRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(23.6, 17.0, 3.2)),
    redRoofMat
  );
  gymRoof.position.set(0, 8.36, 0);
  gymRoof.castShadow = true;
  sportsGymGroup.add(gymRoof);

  registerClickable(sportsGymGroup, 'sports_gym', clickableMeshes);
  campusSiteGroup.add(sportsGymGroup);
  buildingGroups.sports_gym = sportsGymGroup;

  // =========================================================================
  // 12. SMOOTH MULTI-LAYERED MOGOLTAU ROLLING MOUNTAIN HORIZON
  // =========================================================================
  const mountainGroup = new THREE.Group();
  mountainGroup.name = 'mogoltau-rolling-hills';

  const mountainLayers = [
    { z: -480, w: 1350, d: 220, h: 64, col: 0x7a8a7e, seed: 1.2 },
    { z: -590, w: 1550, d: 260, h: 108, col: 0x6c7c8e, seed: 3.7 },
    { z: -720, w: 1750, d: 300, h: 148, col: 0x8295ab, seed: 6.1 },
  ];
  for (const layer of mountainLayers) {
    const rGeo = trackGeo(
      createSmoothMountainRidge(layer.w, layer.d, layer.h, layer.seed)
    );
    const rMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: layer.col,
        roughness: 0.96,
        metalness: 0.01,
      })
    );
    const rMesh = new THREE.Mesh(rGeo, rMat);
    rMesh.position.set(0, -0.5, layer.z);
    mountainGroup.add(rMesh);
  }
  campusRoot.add(mountainGroup);

  // =========================================================================
  // 13. UPGRADED LAYERED VEGETATION (Cypresses, Pines, Leafy Shade Trees & Hedges)
  // =========================================================================
  interface TreeSpec {
    x: number;
    y: number;
    z: number;
    scale: number;
    kind: 'cypress' | 'pine' | 'deciduous';
  }
  const treeList: TreeSpec[] = [];

  for (const qx of [-106, -101, -99, -92, -89, -85]) {
    for (const qz of [59, 63, 72, 76]) {
      treeList.push({ x: qx, y: 0.36, z: qz, scale: 0.78, kind: 'cypress' });
    }
  }
  for (let gx = -58; gx <= -42; gx += 5.2) {
    for (let gz = 55; gz <= 77; gz += 5.4) {
      treeList.push({
        x: gx,
        y: 0.36,
        z: gz,
        scale: 0.86,
        kind: Math.abs(Math.round(gx + gz)) % 3 === 0 ? 'deciduous' : 'pine',
      });
    }
  }
  for (let cx = -109; cx <= -79; cx += 4.2) {
    treeList.push({ x: cx, y: 0.1, z: 36.5, scale: 0.92, kind: 'cypress' });
  }
  for (let cz = -24; cz <= 0; cz += 4.6) {
    treeList.push({ x: -31, y: 0.38, z: cz, scale: 0.95, kind: 'cypress' });
  }
  for (let cx = -49; cx <= -27; cx += 3.6) {
    for (const cz of [-46.5, -41.5]) {
      treeList.push({ x: cx, y: 0.36, z: cz, scale: 0.82, kind: 'cypress' });
    }
  }
  for (let cx = -16; cx <= -4; cx += 3.8) {
    for (const cz of [-46.5, -41.5]) {
      treeList.push({ x: cx, y: 0.36, z: cz, scale: 0.82, kind: 'cypress' });
    }
  }
  for (const baseX of [-9, 34]) {
    const spreadX = baseX < 10 ? 4.4 : 5.6;
    for (const ix of [-1.5, -0.5, 0.5, 1.5]) {
      for (const iz of [-1.5, -0.5, 0.5, 1.5]) {
        const tx = baseX + ix * spreadX;
        const tz = 70 + iz * 5.8;
        treeList.push({
          x: tx,
          y: 0.36,
          z: tz,
          scale: 0.88,
          kind: Math.abs(ix + iz) % 2 === 0 ? 'pine' : 'deciduous',
        });
      }
    }
  }
  for (let tx = -19; tx <= -1; tx += 4.5) {
    for (const tz of [30.5, 37.5]) {
      treeList.push({ x: tx, y: 0.36, z: tz, scale: 0.98, kind: 'cypress' });
    }
  }
  for (let tx = 24; tx <= 40; tx += 4.5) {
    for (const tz of [30.5, 37.5]) {
      treeList.push({ x: tx, y: 0.36, z: tz, scale: 0.98, kind: 'cypress' });
    }
  }
  // Conifer bed between sunken stadium east rim and Library (on east plaza)
  for (const tx of [29.4, 31.6, 33.6]) {
    for (let tz = -23; tz <= -1; tz += 4.4) {
      treeList.push({ x: tx, y: 0.88, z: tz, scale: 0.96, kind: 'cypress' });
    }
  }
  for (let tx = 18; tx <= 58; tx += 3.8) {
    if (tx > 33.2 && tx < 46.8) continue; // Keep Building 2 front entrance walkway 100% open
    for (const tz of [-52.5, -49.0, -45.5]) {
      treeList.push({ x: tx, y: 0.38, z: tz, scale: 0.9, kind: 'pine' });
    }
  }
  // Leafy boulevard trees along Tashkent Avenue south sidewalk
  for (let tx = -125; tx <= 125; tx += 25) {
    treeList.push({ x: tx, y: 0.16, z: 129, scale: 1.05, kind: 'deciduous' });
  }

  for (const t of treeList) {
    spatial.treeColliders.push({ x: t.x, z: t.z, r: 0.44 * t.scale });
  }

  const cypresses = treeList.filter((t) => t.kind === 'cypress');
  const pines = treeList.filter((t) => t.kind === 'pine');
  const deciduous = treeList.filter((t) => t.kind === 'deciduous');

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.13, 0.28, 2.2, 8));
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const allTrees = [...cypresses, ...pines, ...deciduous];
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, allTrees.length);
  trunkInst.castShadow = false;
  for (let i = 0; i < allTrees.length; i++) {
    const t = allTrees[i];
    dummy.position.set(t.x, t.y + 1.05 * t.scale, t.z);
    dummy.scale.setScalar(t.scale);
    dummy.rotation.set(0, (i * 1.13) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  campusSiteGroup.add(trunkInst);

  // 1. Cypresses: 4 overlapping organic spire tiers
  if (cypresses.length > 0) {
    const cy1Geo = trackGeo(new THREE.ConeGeometry(1.38, 2.8, 10));
    const cy2Geo = trackGeo(new THREE.ConeGeometry(1.16, 2.7, 10));
    const cy3Geo = trackGeo(new THREE.ConeGeometry(0.88, 2.4, 10));
    const cy4Geo = trackGeo(new THREE.ConeGeometry(0.52, 1.9, 10));
    const cy1 = new THREE.InstancedMesh(cy1Geo, foliageMat, cypresses.length);
    const cy2 = new THREE.InstancedMesh(cy2Geo, foliageMat, cypresses.length);
    const cy3 = new THREE.InstancedMesh(cy3Geo, foliageMat, cypresses.length);
    const cy4 = new THREE.InstancedMesh(cy4Geo, foliageMat, cypresses.length);
    cy1.castShadow = false;
    cy2.castShadow = false;
    cy1.receiveShadow = true;
    const palette = [0x265c36, 0x2d6a3e, 0x1f4f2d];
    for (let i = 0; i < cypresses.length; i++) {
      const t = cypresses[i];
      const jitter = 0.92 + ((i * 37) % 16) * 0.01;
      dummy.rotation.set(0, (i * 0.9) % (Math.PI * 2), 0);
      dummy.scale.setScalar(t.scale * jitter);
      dummy.position.set(t.x, t.y + 2.4 * t.scale, t.z);
      dummy.updateMatrix();
      cy1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x + 0.08, t.y + 3.6 * t.scale, t.z - 0.05);
      dummy.updateMatrix();
      cy2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x - 0.06, t.y + 4.8 * t.scale, t.z + 0.06);
      dummy.updateMatrix();
      cy3.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.9 * t.scale, t.z);
      dummy.updateMatrix();
      cy4.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      cy1.setColorAt(i, color);
      cy2.setColorAt(i, color.clone().offsetHSL(0, 0, 0.025));
      cy3.setColorAt(i, color.clone().offsetHSL(0, 0, 0.05));
      cy4.setColorAt(i, color.clone().offsetHSL(0, 0, 0.075));
    }
    [cy1, cy2, cy3, cy4].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(cy1, cy2, cy3, cy4);
  }

  // 2. Pines: 4 layered natural bough cones
  if (pines.length > 0) {
    const p1Geo = trackGeo(new THREE.ConeGeometry(2.0, 2.1, 10));
    const p2Geo = trackGeo(new THREE.ConeGeometry(1.65, 2.0, 10));
    const p3Geo = trackGeo(new THREE.ConeGeometry(1.25, 1.9, 10));
    const p4Geo = trackGeo(new THREE.ConeGeometry(0.8, 1.6, 10));
    const p1 = new THREE.InstancedMesh(p1Geo, foliageMat, pines.length);
    const p2 = new THREE.InstancedMesh(p2Geo, foliageMat, pines.length);
    const p3 = new THREE.InstancedMesh(p3Geo, foliageMat, pines.length);
    const p4 = new THREE.InstancedMesh(p4Geo, foliageMat, pines.length);
    p1.castShadow = false;
    p2.castShadow = false;
    const palette = [0x327242, 0x3b804b, 0x2b6339];
    for (let i = 0; i < pines.length; i++) {
      const t = pines[i];
      const jitter = 0.92 + ((i * 29) % 16) * 0.01;
      dummy.rotation.set(0, (i * 1.3) % (Math.PI * 2), 0);
      dummy.scale.setScalar(t.scale * jitter);

      dummy.position.set(t.x, t.y + 2.4 * t.scale, t.z);
      dummy.updateMatrix();
      p1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 3.4 * t.scale, t.z);
      dummy.updateMatrix();
      p2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.4 * t.scale, t.z);
      dummy.updateMatrix();
      p3.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.3 * t.scale, t.z);
      dummy.updateMatrix();
      p4.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      p1.setColorAt(i, color);
      p2.setColorAt(i, color.clone().offsetHSL(0, 0, 0.03));
      p3.setColorAt(i, color.clone().offsetHSL(0, 0, 0.055));
      p4.setColorAt(i, color.clone().offsetHSL(0, 0, 0.08));
    }
    [p1, p2, p3, p4].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(p1, p2, p3, p4);
  }

  // 3. Leafy Shade Trees: 4-lobe sculpted canopy clusters
  if (deciduous.length > 0) {
    const d1Geo = trackGeo(new THREE.IcosahedronGeometry(1.65, 1));
    const d2Geo = trackGeo(new THREE.IcosahedronGeometry(1.28, 1));
    const d3Geo = trackGeo(new THREE.IcosahedronGeometry(1.18, 1));
    const d1 = new THREE.InstancedMesh(d1Geo, foliageMat, deciduous.length);
    const d2 = new THREE.InstancedMesh(d2Geo, foliageMat, deciduous.length);
    const d3 = new THREE.InstancedMesh(d3Geo, foliageMat, deciduous.length);
    d1.castShadow = false;
    d2.castShadow = false;
    d1.receiveShadow = true;
    const palette = [0x4b8f48, 0x5ea352, 0x3f7f42];
    for (let i = 0; i < deciduous.length; i++) {
      const t = deciduous[i];
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.set(t.scale, t.scale * 0.9, t.scale);
      dummy.position.set(t.x, t.y + 3.9 * t.scale, t.z);
      dummy.updateMatrix();
      d1.setMatrixAt(i, dummy.matrix);

      dummy.scale.setScalar(t.scale);
      dummy.position.set(t.x + 0.85 * t.scale, t.y + 3.3 * t.scale, t.z - 0.55 * t.scale);
      dummy.updateMatrix();
      d2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x - 0.8 * t.scale, t.y + 3.5 * t.scale, t.z + 0.6 * t.scale);
      dummy.updateMatrix();
      d3.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      d1.setColorAt(i, color);
      d2.setColorAt(i, color.clone().offsetHSL(0.02, 0, 0.045));
      d3.setColorAt(i, color.clone().offsetHSL(-0.02, 0, 0.07));
    }
    [d1, d2, d3].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(d1, d2, d3);
  }

  // Trimmed Boxwood Hedges
  const hedgePositions: Array<[number, number, number, number]> = [
    [2.6, 70, 0.85, 26],
    [19.4, 70, 0.85, 26],
    [2.6, 34, 0.85, 11],
    [19.4, 34, 0.85, 11],
    [-94, 49.2, 34, 0.8],
    [-94, 38.8, 34, 0.8],
  ];
  const hedgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d6a3e, roughness: 0.9 })
  );
  for (const [hx, hz, hw, hd] of hedgePositions) {
    const hMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(hw, 0.72, hd)),
      hedgeMat
    );
    hMesh.position.set(hx, 0.44, hz);
    hMesh.castShadow = false;
    hMesh.receiveShadow = true;
    campusSiteGroup.add(hMesh);
    addColliderCenter(spatial, hx, hz, hw + 0.1, hd + 0.1, 0, 1.4);
  }

  // =========================================================================
  // 14. PROPS: CLASSIC LAMPPOSTS, WOODEN BENCHES, TRASH BINS, FLOWERBEDS
  // =========================================================================
  const lampList: Array<[number, number]> = [
    [4.4, 90],
    [17.6, 90],
    [4.4, 72],
    [17.6, 72],
    [4.4, 54],
    [17.6, 54],
    [4.4, 36],
    [17.6, 36],
    [-112, 49],
    [-94, 49],
    [-76, 49],
    [-58, 49],
    [-115, 108],
    [-95, 108],
    [-57, 108],
    [-35, 108],
    [-5, 108],
    [28, 108],
    [55, 108],
    [95, 108],
    [130, 108],
    [60, 18],
    [60, -8],
    [18, -42],
    [42, -42],
  ];

  const lampCount = lampList.length;
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.16, 5.6, 8));
  const lampHeadGeo = trackGeo(new THREE.SphereGeometry(0.38, 10, 10));
  const lampHeadMaterial = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: new THREE.Color(0xffb74d),
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.1,
    })
  );
  const poleInst = new THREE.InstancedMesh(poleGeo, darkIronMat, lampCount);
  const headInst = new THREE.InstancedMesh(lampHeadGeo, lampHeadMaterial, lampCount);
  for (let i = 0; i < lampCount; i++) {
    const [lx, lz] = lampList[i];
    dummy.position.set(lx, 2.8, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.75, lz);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
    spatial.treeColliders.push({ x: lx, z: lz, r: 0.24 });
  }
  poleInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  headInst.computeBoundingSphere();
  campusSiteGroup.add(poleInst, headInst);

  // Wooden Benches + Trash Bins (Expanded along Forecourt, Promenade, East Plaza & Avenue)
  const benchList: Array<{ x: number; z: number; rot: number }> = [
    { x: 5.5, z: 82, rot: Math.PI * 0.5 },
    { x: 16.5, z: 82, rot: -Math.PI * 0.5 },
    { x: 5.5, z: 66, rot: Math.PI * 0.5 },
    { x: 16.5, z: 66, rot: -Math.PI * 0.5 },
    { x: 5.5, z: 38, rot: Math.PI * 0.5 },
    { x: 16.5, z: 38, rot: -Math.PI * 0.5 },
    { x: -102, z: 50.8, rot: 0 },
    { x: -86, z: 50.8, rot: 0 },
    { x: -70, z: 50.8, rot: 0 },
    { x: 24, z: -41, rot: 0 },
    { x: 40, z: -41, rot: 0 },
    { x: 56, z: 4, rot: -Math.PI * 0.5 },
    { x: 56, z: 24, rot: -Math.PI * 0.5 },
    { x: -64, z: 105.5, rot: 0 },
    { x: 24, z: 105.5, rot: 0 },
  ];
  const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.14, 0.7));
  const benchBackGeo = trackGeo(new THREE.BoxGeometry(2.4, 0.48, 0.12));
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.42, 0.52));
  const benchWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.78 })
  );
  const bSeats = new THREE.InstancedMesh(benchSeatGeo, benchWoodMat, benchList.length);
  const bBacks = new THREE.InstancedMesh(benchBackGeo, benchWoodMat, benchList.length);
  const bLegs = new THREE.InstancedMesh(benchLegGeo, darkIronMat, benchList.length);
  const binGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.75, 10));
  const bins = new THREE.InstancedMesh(binGeo, darkIronMat, benchList.length);

  for (let i = 0; i < benchList.length; i++) {
    const b = benchList[i];
    dummy.rotation.set(0, b.rot, 0);
    dummy.scale.setScalar(1);

    dummy.position.set(b.x, 0.52, b.z);
    dummy.updateMatrix();
    bSeats.setMatrixAt(i, dummy.matrix);

    dummy.position.set(
      b.x - Math.sin(b.rot) * 0.28,
      0.82,
      b.z - Math.cos(b.rot) * 0.28
    );
    dummy.updateMatrix();
    bBacks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x, 0.28, b.z);
    dummy.updateMatrix();
    bLegs.setMatrixAt(i, dummy.matrix);

    dummy.position.set(
      b.x + Math.cos(b.rot) * 1.6,
      0.45,
      b.z - Math.sin(b.rot) * 1.6
    );
    dummy.updateMatrix();
    bins.setMatrixAt(i, dummy.matrix);

    addColliderCenter(
      spatial,
      b.x,
      b.z,
      Math.abs(Math.cos(b.rot)) > 0.5 ? 2.4 : 0.8,
      Math.abs(Math.cos(b.rot)) > 0.5 ? 0.8 : 2.4,
      0,
      1.2
    );
  }
  [bSeats, bBacks, bLegs, bins].forEach((m) => {
    m.castShadow = false;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  });
  campusSiteGroup.add(bSeats, bBacks, bLegs, bins);

  // Additional standalone outdoor trash bins near Rectorate portal steps & Student Gazebo
  const extraBinCoords: Array<[number, number]> = [
    [-61.5, 34.5],
    [-70.5, 34.5],
    [-30.0, 46.8],
    [40.0, -52.5],
  ];
  const extraBins = new THREE.InstancedMesh(binGeo, darkIronMat, extraBinCoords.length);
  extraBinCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.45, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    extraBins.setMatrixAt(i, dummy.matrix);
  });
  extraBins.castShadow = false;
  extraBins.instanceMatrix.needsUpdate = true;
  extraBins.computeBoundingSphere();
  campusSiteGroup.add(extraBins);

  // Crisp stone road & walkway curbs (бордюры) along Tashkent Avenue north edge & Promenade
  const curbSpecs: Array<[number, number, number, number]> = [
    [-128, 109.6, 86, 0.28],
    [-10, 109.6, 108, 0.28],
    [96, 109.6, 76, 0.28],
    [3.6, 62, 0.24, 72],
    [18.4, 62, 0.24, 72],
  ];
  for (const [cx, cz, cw, cd] of curbSpecs) {
    const curbMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(cw, 0.2, cd)),
      stoneWhiteMat
    );
    curbMesh.position.set(cx, 0.14, cz);
    curbMesh.castShadow = false;
    curbMesh.receiveShadow = true;
    campusSiteGroup.add(curbMesh);
  }

  // Student Rest Gazebo (Беседка) in Inner Courtyard Plaza (-33, 0, 50)
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(-33, 0, 50);
  const gazBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.45, 3.65, 0.28, 8)),
    travertinePlinthMat
  );
  gazBase.position.y = 0.14;
  gazBase.receiveShadow = true;
  gazeboGroup.add(gazBase);

  const gazDeck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.15, 3.15, 0.08, 8)),
    bruschatkaWalkMat
  );
  gazDeck.position.y = 0.3;
  gazDeck.receiveShadow = true;
  gazeboGroup.add(gazDeck);

  const gazBenchRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.35, 2.35, 0.42, 8, 1, true)),
    benchWoodMat
  );
  gazBenchRing.position.y = 0.56;
  gazeboGroup.add(gazBenchRing);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const gx = Math.cos(ang) * 2.85;
    const gz = Math.sin(ang) * 2.85;
    const gPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.05, 8)),
      stoneWhiteMat
    );
    gPost.position.set(gx, 1.82, gz);
    gPost.castShadow = false;
    gazeboGroup.add(gPost);
  }
  const gazEave = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(3.4, 3.4, 0.24, 8)),
    stoneWhiteMat
  );
  gazEave.position.y = 3.42;
  gazeboGroup.add(gazEave);

  const gazRoof = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(3.95, 1.75, 8)),
    redRoofMat
  );
  gazRoof.position.y = 4.42;
  gazRoof.castShadow = false;
  gazeboGroup.add(gazRoof);

  const gazFinial = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 10, 10)),
    goldAccentMat
  );
  gazFinial.position.y = 5.38;
  gazeboGroup.add(gazFinial);
  campusSiteGroup.add(gazeboGroup);
  addColliderCenter(spatial, -33, 50, 6.2, 6.2, 0, 4.5);

  // Layered Stone-Curbed Flowerbeds (Клумбы)
  const steleSiteCenter: [number, number] = [162, 117.5];
  const flowerList: Array<[number, number, number, number]> = [
    [-89, 92, 0.08, 1.15],
    [-63, 92, 0.08, 1.15],
    [3.8, 92, 0.08, 1.0],
    [18.2, 92, 0.08, 1.0],
    [-62, 36, 0.08, 1.0],
    [-28, 50, 0.08, 0.92],
    [-38, 50, 0.08, 0.92],
    [32, 102, 0.08, 1.0],
    [46, 102, 0.08, 1.0],
    [-76, 36, 0.08, 1.05],
    [-108, 36, 0.08, 1.0],
    [54, 14, 0.08, 0.95],
    [54, -10, 0.08, 0.95],
  ];
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    flowerList.push([
      steleSiteCenter[0] + Math.cos(ang) * 8.4,
      steleSiteCenter[1] + Math.sin(ang) * 8.4,
      0.46,
      1.15,
    ]);
  }
  const planterGeo = trackGeo(new THREE.CylinderGeometry(1.3, 1.4, 0.4, 12));
  const bloomGeo = trackGeo(new THREE.CylinderGeometry(1.12, 1.12, 0.28, 12));
  const shrubCapGeo = trackGeo(new THREE.SphereGeometry(0.75, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const bloomMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );
  const planterInst = new THREE.InstancedMesh(
    planterGeo,
    travertinePlinthMat,
    flowerList.length
  );
  const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, flowerList.length);
  const shrubCapInst = new THREE.InstancedMesh(shrubCapGeo, hedgeMat, flowerList.length);
  const bloomPalette = [0xe11d48, 0xf59e0b, 0xdb2777, 0xf97316];
  for (let i = 0; i < flowerList.length; i++) {
    const [fx, fz, fy, fs] = flowerList[i];
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(fs, 1, fs);
    dummy.position.set(fx, fy + 0.2, fz);
    dummy.updateMatrix();
    planterInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(fx, fy + 0.45, fz);
    dummy.updateMatrix();
    bloomInst.setMatrixAt(i, dummy.matrix);

    dummy.scale.set(fs * 0.9, 0.65, fs * 0.9);
    dummy.position.set(fx, fy + 0.52, fz);
    dummy.updateMatrix();
    shrubCapInst.setMatrixAt(i, dummy.matrix);

    color.setHex(bloomPalette[i % bloomPalette.length]);
    bloomInst.setColorAt(i, color);
    spatial.treeColliders.push({ x: fx, z: fz, r: 1.4 * fs });
  }
  [planterInst, bloomInst, shrubCapInst].forEach((m) => {
    m.castShadow = false;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  });
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  campusSiteGroup.add(planterInst, bloomInst, shrubCapInst);

  // Authentic Exterior TSULBP Architectural Details: Instanced Facade AC Units & Rainwater Downspouts
  const extAcSpecs: Array<{ x: number; y: number; z: number; yaw: number }> = [];
  // Rectorate (-86, 20): south & north facades under upper window bays (floors 2..6)
  for (let fl = 2; fl <= 6; fl++) {
    const ay = 0.9 + (fl - 1) * 3.45 + 0.55;
    for (const ax of [-20.5, -13.5, 13.5, 20.5]) {
      extAcSpecs.push({ x: -86 + ax, y: ay, z: 20 + 9.25, yaw: 0 });
      extAcSpecs.push({ x: -86 + ax, y: ay, z: 20 - 9.25, yaw: Math.PI });
    }
  }
  // 2nd Building (40, -64): south & north facades (floors 2..4)
  for (let fl = 2; fl <= 4; fl++) {
    const ay = 0.85 + (fl - 1) * 3.45 + 0.52;
    for (const ax of [-19, -11, 11, 19]) {
      extAcSpecs.push({ x: 40 + ax, y: ay, z: -64 + 7.55, yaw: 0 });
      extAcSpecs.push({ x: 40 + ax, y: ay, z: -64 - 7.55, yaw: Math.PI });
    }
  }
  // Library (44, -12), 5th Building (46, -94), Sports Hall (19, -94)
  for (const az of [-8, 0, 8]) {
    extAcSpecs.push({ x: 44 + 5.85, y: 5.5, z: -12 + az, yaw: Math.PI * 0.5 });
    extAcSpecs.push({ x: 44 - 5.85, y: 5.5, z: -12 + az, yaw: -Math.PI * 0.5 });
  }
  for (const ax of [-9.5, -3.5, 3.5, 9.5]) {
    extAcSpecs.push({ x: 46 + ax, y: 4.55, z: -94 + 7.55, yaw: 0 });
    extAcSpecs.push({ x: 46 + ax, y: 4.55, z: -94 - 7.55, yaw: Math.PI });
  }
  for (const ax of [-7.5, 7.5]) {
    extAcSpecs.push({ x: 19 + ax, y: 5.4, z: -94 + 7.95, yaw: 0 });
    extAcSpecs.push({ x: 19 + ax, y: 5.4, z: -94 - 7.95, yaw: Math.PI });
  }

  const extAcBodyGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.56, 0.32));
  const extAcFanGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 10));
  extAcFanGeo.rotateX(Math.PI * 0.5);
  const extAcBodyInst = new THREE.InstancedMesh(extAcBodyGeo, stoneWhiteMat, extAcSpecs.length);
  const extAcFanInst = new THREE.InstancedMesh(extAcFanGeo, darkIronMat, extAcSpecs.length);
  extAcSpecs.forEach((ac, idx) => {
    dummy.rotation.set(0, ac.yaw, 0);
    dummy.scale.setScalar(1);
    dummy.position.set(ac.x, ac.y, ac.z);
    dummy.updateMatrix();
    extAcBodyInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(
      ac.x + Math.sin(ac.yaw) * 0.17 - Math.cos(ac.yaw) * 0.14,
      ac.y,
      ac.z + Math.cos(ac.yaw) * 0.17 + Math.sin(ac.yaw) * 0.14
    );
    dummy.updateMatrix();
    extAcFanInst.setMatrixAt(idx, dummy.matrix);
  });
  [extAcBodyInst, extAcFanInst].forEach((m) => {
    m.castShadow = false;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  });
  campusSiteGroup.add(extAcBodyInst, extAcFanInst);

  // Exterior Galvanized Rainwater Downspouts (Водосточные трубы)
  const downspoutSpecs: Array<{ x: number; z: number; h: number }> = [
    // Rectorate corners & facade bays
    { x: -86 - 25.6, z: 20 + 9.2, h: 24.4 },
    { x: -86 + 25.6, z: 20 + 9.2, h: 24.4 },
    { x: -86 - 25.6, z: 20 - 9.2, h: 24.4 },
    { x: -86 + 25.6, z: 20 - 9.2, h: 24.4 },
    { x: -86 - 9.0, z: 20 + 9.2, h: 24.4 },
    { x: -86 + 9.0, z: 20 + 9.2, h: 24.4 },
    // 2nd Building
    { x: 40 - 24.3, z: -64 + 7.5, h: 14.0 },
    { x: 40 + 24.3, z: -64 + 7.5, h: 14.0 },
    { x: 40 - 24.3, z: -64 - 7.5, h: 14.0 },
    { x: 40 + 24.3, z: -64 - 7.5, h: 14.0 },
    // Library
    { x: 44 - 5.75, z: -12 - 15.2, h: 8.6 },
    { x: 44 + 5.75, z: -12 - 15.2, h: 8.6 },
    { x: 44 - 5.75, z: -12 + 10.5, h: 8.6 },
    { x: 44 + 5.75, z: -12 + 10.5, h: 8.6 },
    // 5th Building & Sports Hall
    { x: 46 - 14.1, z: -94 + 7.45, h: 7.4 },
    { x: 46 + 14.1, z: -94 + 7.45, h: 7.4 },
    { x: 19 - 11.1, z: -94 + 7.85, h: 8.2 },
    { x: 19 + 11.1, z: -94 + 7.85, h: 8.2 },
  ];
  const downspoutGeo = trackGeo(new THREE.CylinderGeometry(0.09, 0.09, 1, 8));
  const downspoutMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.42, metalness: 0.55 })
  );
  const downspoutInst = new THREE.InstancedMesh(
    downspoutGeo,
    downspoutMat,
    downspoutSpecs.length
  );
  downspoutSpecs.forEach((ds, idx) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, ds.h, 1);
    dummy.position.set(ds.x, ds.h * 0.5 + 0.4, ds.z);
    dummy.updateMatrix();
    downspoutInst.setMatrixAt(idx, dummy.matrix);
  });
  downspoutInst.castShadow = false;
  downspoutInst.instanceMatrix.needsUpdate = true;
  downspoutInst.computeBoundingSphere();
  campusSiteGroup.add(downspoutInst);

  // =========================================================================
  // 15. ARTICULATED STYLIZED STUDENT PEDESTRIANS (Backpacks + Arm/Leg Swing)
  // =========================================================================
  const pedSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf0c29c, roughness: 0.72 })
  );
  const pedHairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1f1b18, roughness: 0.88 })
  );
  const pedPantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 })
  );
  const pedShoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
  );
  const pedPackMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
  );
  const jacketMats = [0x1d4ed8, 0x991b1b, 0x0f766e, 0x374151, 0x7c2d12].map(
    (hex) =>
      trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 }))
  );

  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.24));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.14, 10, 10));
  const hairGeo = trackGeo(
    new THREE.SphereGeometry(0.148, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)
  );
  const packGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.4, 0.16));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.68, 0.16));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.1, 0.24));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.52, 0.12));

  const buildPedestrian = (
    waypoints: Array<[number, number]>,
    speed: number,
    startDist: number,
    jacketIdx: number
  ): PedestrianActor => {
    const group = new THREE.Group();
    const jacketMat = jacketMats[jacketIdx % jacketMats.length];

    const torso = new THREE.Mesh(torsoGeo, jacketMat);
    torso.position.y = 1.06;
    torso.castShadow = false;
    group.add(torso);

    const backpack = new THREE.Mesh(packGeo, pedPackMat);
    backpack.position.set(0, 1.08, -0.19);
    backpack.castShadow = false;
    group.add(backpack);

    const head = new THREE.Mesh(headGeo, pedSkinMat);
    head.position.y = 1.5;
    head.castShadow = false;
    group.add(head);

    const hair = new THREE.Mesh(hairGeo, pedHairMat);
    hair.position.y = 1.52;
    group.add(hair);

    const createLeg = (lx: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.78, 0);
      const legMesh = new THREE.Mesh(legGeo, pedPantsMat);
      legMesh.position.y = -0.34;
      legMesh.castShadow = false;
      pivot.add(legMesh);

      const shoeMesh = new THREE.Mesh(shoeGeo, pedShoeMat);
      shoeMesh.position.set(0, -0.73, 0.04);
      pivot.add(shoeMesh);
      return pivot;
    };

    const leftLeg = createLeg(-0.11);
    const rightLeg = createLeg(0.11);
    group.add(leftLeg, rightLeg);

    const createArm = (ax: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(ax, 1.32, 0);
      const armMesh = new THREE.Mesh(armGeo, jacketMat);
      armMesh.position.y = -0.25;
      armMesh.castShadow = false;
      pivot.add(armMesh);
      return pivot;
    };

    const leftArm = createArm(-0.28);
    const rightArm = createArm(0.28);
    group.add(leftArm, rightArm);

    const segLengths: number[] = [];
    let totalLength = 0;
    for (let i = 0; i < waypoints.length; i++) {
      const a = waypoints[i];
      const b = waypoints[(i + 1) % waypoints.length];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segLengths.push(d);
      totalLength += d;
    }

    campusSiteGroup.add(group);
    return {
      group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      waypoints,
      segLengths,
      totalLength,
      distance: startDist % totalLength,
      speed,
      walkPhase: startDist * 1.3,
      currentX: waypoints[0][0],
      currentZ: waypoints[0][1],
      currentYaw: 0,
    };
  };

  const pedestrians: PedestrianActor[] = [
    // Central Promenade loop (walkers strolling up & down)
    buildPedestrian(
      [
        [8.5, 92],
        [8.5, 22],
        [13.5, 22],
        [13.5, 92],
      ],
      1.65,
      10,
      0
    ),
    buildPedestrian(
      [
        [13.5, 24],
        [13.5, 90],
        [8.5, 90],
        [8.5, 24],
      ],
      1.5,
      45,
      1
    ),
    // Main Gate & Fountain Plaza loop
    buildPedestrian(
      [
        [-76, 98],
        [-70, 52],
        [-62, 36],
        [-70, 52],
      ],
      1.55,
      5,
      2
    ),
    buildPedestrian(
      [
        [-110, 35],
        [-62, 35],
        [-62, 52],
        [-110, 52],
      ],
      1.45,
      25,
      3
    ),
    // Tashkent Avenue North Sidewalk loop (outside campus gate & fence)
    buildPedestrian(
      [
        [-125, 106.5],
        [55, 106.5],
        [55, 108.0],
        [-125, 108.0],
      ],
      1.7,
      0,
      4
    ),
    buildPedestrian(
      [
        [110, 106.5],
        [-80, 106.5],
        [-80, 108.0],
        [110, 108.0],
      ],
      1.6,
      65,
      0
    ),
    // Tashkent Avenue South Sidewalk loop
    buildPedestrian(
      [
        [-120, 128.5],
        [110, 128.5],
        [110, 129.8],
        [-120, 129.8],
      ],
      1.65,
      40,
      2
    ),
    // East Plaza & 2nd Building courtyard loop
    buildPedestrian(
      [
        [56, 26],
        [56, -40],
        [18, -40],
        [56, -40],
      ],
      1.55,
      15,
      1
    ),
    buildPedestrian(
      [
        [12, -41],
        [52, -41],
        [52, -52],
        [12, -52],
      ],
      1.48,
      32,
      4
    ),
    // North-west courtyard walk
    buildPedestrian(
      [
        [-58, -32],
        [-18, -32],
        [-18, -36],
        [-58, -36],
      ],
      1.42,
      18,
      3
    ),
    // Entering / Exiting Main Building (Rectorate)
    buildPedestrian(
      [
        [-44, 48],
        [-65.5, 36],
        [-75, 29],
        [-65.5, 36],
      ],
      1.38,
      4,
      1
    ),
    // Entering / Exiting 2nd Academic Building (K2)
    buildPedestrian(
      [
        [24, -40],
        [40, -50],
        [40, -61],
        [40, -50],
      ],
      1.42,
      9,
      2
    ),
    // Entering / Exiting Library & Technopark
    buildPedestrian(
      [
        [56, 26],
        [55, -4.5],
        [48, -6],
        [55, -4.5],
      ],
      1.4,
      14,
      0
    ),
  ];

  // Seated Students on Campus Benches (hidden at night)
  const seatedStudents: THREE.Group[] = [];
  const seatedSpecs: Array<{ x: number; z: number; rot: number; jacketIdx: number }> = [
    { x: 5.5, z: 81.4, rot: Math.PI * 0.5, jacketIdx: 0 },
    { x: 16.5, z: 66.5, rot: -Math.PI * 0.5, jacketIdx: 2 },
    { x: 5.5, z: 37.6, rot: Math.PI * 0.5, jacketIdx: 4 },
    { x: -101.6, z: 50.8, rot: 0, jacketIdx: 1 },
    { x: 24.4, z: -41, rot: 0, jacketIdx: 3 },
    { x: 39.6, z: -41, rot: 0, jacketIdx: 0 },
  ];
  for (const sp of seatedSpecs) {
    const sg = new THREE.Group();
    sg.position.set(sp.x, 0.58, sp.z);
    sg.rotation.y = sp.rot;
    const jMat = jacketMats[sp.jacketIdx % jacketMats.length];

    const torso = new THREE.Mesh(torsoGeo, jMat);
    torso.position.set(0, 0.28, -0.05);
    sg.add(torso);

    const head = new THREE.Mesh(headGeo, pedSkinMat);
    head.position.set(0, 0.71, -0.04);
    sg.add(head);

    const hair = new THREE.Mesh(hairGeo, pedHairMat);
    hair.position.set(0, 0.73, -0.04);
    sg.add(hair);

    for (const lx of [-0.11, 0.11]) {
      const thigh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.4)),
        pedPantsMat
      );
      thigh.position.set(lx, 0.04, 0.14);
      sg.add(thigh);

      const calf = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.13, 0.42, 0.14)),
        pedPantsMat
      );
      calf.position.set(lx, -0.18, 0.3);
      sg.add(calf);
    }

    campusSiteGroup.add(sg);
    seatedStudents.push(sg);
  }

  // Outdoor Conversational Student Clusters near Rectorate Forecourt & Promenade Gazebo
  const chatClusters: Array<Array<{ x: number; z: number; yaw: number; jacketIdx: number }>> = [
    [
      { x: -79.2, z: 42.0, yaw: 0.75, jacketIdx: 0 },
      { x: -77.6, z: 42.3, yaw: -1.1, jacketIdx: 2 },
      { x: -78.4, z: 43.4, yaw: Math.PI * 0.95, jacketIdx: 1 },
    ],
    [
      { x: -28.8, z: 46.2, yaw: 0.55, jacketIdx: 4 },
      { x: -27.2, z: 46.4, yaw: -1.05, jacketIdx: 3 },
      { x: -28.0, z: 47.6, yaw: Math.PI * 0.92, jacketIdx: 0 },
    ],
  ];
  for (const cluster of chatClusters) {
    for (const sp of cluster) {
      const cg = new THREE.Group();
      cg.position.set(sp.x, 0.08, sp.z);
      cg.rotation.y = sp.yaw;
      const jMat = jacketMats[sp.jacketIdx % jacketMats.length];

      const torso = new THREE.Mesh(torsoGeo, jMat);
      torso.position.y = 1.06;
      torso.castShadow = false;
      cg.add(torso);

      const pack = new THREE.Mesh(packGeo, pedPackMat);
      pack.position.set(0, 1.08, -0.19);
      pack.castShadow = false;
      cg.add(pack);

      const head = new THREE.Mesh(headGeo, pedSkinMat);
      head.position.y = 1.5;
      cg.add(head);

      const hair = new THREE.Mesh(hairGeo, pedHairMat);
      hair.position.y = 1.52;
      cg.add(hair);

      for (const lx of [-0.11, 0.11]) {
        const leg = new THREE.Mesh(legGeo, pedPantsMat);
        leg.position.set(lx, 0.44, 0);
        cg.add(leg);
        const shoe = new THREE.Mesh(shoeGeo, pedShoeMat);
        shoe.position.set(lx, 0.05, 0.04);
        cg.add(shoe);
        const arm = new THREE.Mesh(armGeo, jMat);
        arm.position.set(lx * 2.5, 1.06, 0.05);
        arm.rotation.x = -0.25;
        cg.add(arm);
      }

      campusSiteGroup.add(cg);
      seatedStudents.push(cg);
    }
  }

  // =========================================================================
  // 16. SOUTHEAST ROUNDABOUT & MONUMENTAL STELE + SLEEK MODERN DRIVING CARS
  // =========================================================================
  const roundaboutGroup = new THREE.Group();
  roundaboutGroup.position.set(steleSiteCenter[0], 0, steleSiteCenter[1]);

  const roadRingGeo = trackGeo(new THREE.RingGeometry(12.2, 23.8, 48));
  roadRingGeo.rotateX(-Math.PI * 0.5);
  const roadRingMesh = new THREE.Mesh(roadRingGeo, asphaltMat);
  roadRingMesh.position.y = 0.08;
  roadRingMesh.receiveShadow = true;
  roundaboutGroup.add(roadRingMesh);

  const islandCurb = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(12.4, 12.6, 0.45, 40)),
    stoneWhiteMat
  );
  islandCurb.position.y = 0.22;
  roundaboutGroup.add(islandCurb);

  const islandTurf = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(11.6, 11.6, 0.48, 40)),
    turfGreenMat
  );
  islandTurf.position.y = 0.24;
  roundaboutGroup.add(islandTurf);

  for (let tier = 0; tier < 3; tier++) {
    const r = 6.2 - tier * 1.4;
    const step = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r + 0.25, 0.75, 8)),
      travertinePlinthMat
    );
    step.position.y = 0.48 + tier * 0.72 + 0.375;
    step.castShadow = true;
    roundaboutGroup.add(step);
  }

  const steleShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 1.85, 15.5, 6)),
    stoneWhiteMat
  );
  steleShaft.position.y = 10.4;
  steleShaft.castShadow = true;
  roundaboutGroup.add(steleShaft);

  const steleCrown = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(1.45, 0)),
    goldAccentMat
  );
  steleCrown.position.y = 19.6;
  steleCrown.castShadow = true;
  roundaboutGroup.add(steleCrown);

  campusSiteGroup.add(roundaboutGroup);

  // Sleek Multi-Part Modern Cars Driving Along Tashkent Avenue Outside Gate
  const carProfile = new THREE.Shape();
  carProfile.moveTo(-2.25, 0.26);
  carProfile.lineTo(2.2, 0.26);
  carProfile.lineTo(2.22, 0.62);
  carProfile.lineTo(1.25, 0.78);
  carProfile.lineTo(0.45, 1.28);
  carProfile.lineTo(-1.05, 1.28);
  carProfile.lineTo(-1.85, 0.84);
  carProfile.lineTo(-2.25, 0.72);
  carProfile.closePath();

  const carBodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(carProfile, {
      depth: 1.72,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  carBodyGeo.translate(0, 0, -0.86);

  const carCabinGlassGeo = trackGeo(new THREE.BoxGeometry(2.15, 0.46, 1.56));
  const carWheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16));
  carWheelGeo.rotateX(Math.PI * 0.5);
  const carRimGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10));
  carRimGeo.rotateX(Math.PI * 0.5);
  const carLightGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.36));

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  );
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.9,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfffbeb),
      emissiveIntensity: 1.4,
    })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: new THREE.Color(0xef4444),
      emissiveIntensity: 1.2,
    })
  );
  const carPaintPalette = [0xf8fafc, 0x1e293b, 0x64748b, 0x991b1b, 0x0f172a, 0x1d4ed8];
  const carPaintMats = carPaintPalette.map((hex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.18,
        metalness: 0.72,
      })
    )
  );

  const createSleekCar = (
    x: number,
    laneZ: number,
    direction: 1 | -1,
    speed: number,
    paintIdx: number
  ): DrivingCarActor => {
    const carGroup = new THREE.Group();
    carGroup.position.set(x, 0.08, laneZ);
    carGroup.rotation.y = direction === 1 ? 0 : Math.PI;

    const body = new THREE.Mesh(carBodyGeo, carPaintMats[paintIdx % carPaintMats.length]);
    body.castShadow = false;
    carGroup.add(body);

    const glass = new THREE.Mesh(carCabinGlassGeo, glassCyanMat);
    glass.position.set(-0.22, 1.02, 0);
    carGroup.add(glass);

    for (const [wx, wz] of [
      [-1.38, -0.84],
      [-1.38, 0.84],
      [1.38, -0.84],
      [1.38, 0.84],
    ]) {
      const tire = new THREE.Mesh(carWheelGeo, tireMat);
      tire.position.set(wx, 0.32, wz);
      carGroup.add(tire);

      const rim = new THREE.Mesh(carRimGeo, rimMat);
      rim.position.set(wx, 0.32, wz);
      carGroup.add(rim);
    }

    for (const lz of [-0.58, 0.58]) {
      const hl = new THREE.Mesh(carLightGeo, headlightMat);
      hl.position.set(2.24, 0.54, lz);
      carGroup.add(hl);

      const tl = new THREE.Mesh(carLightGeo, taillightMat);
      tl.position.set(-2.26, 0.56, lz);
      carGroup.add(tl);
    }

    campusSiteGroup.add(carGroup);
    return {
      group: carGroup,
      laneZ,
      direction,
      x,
      speed,
      minX: -195,
      maxX: 135,
    };
  };

  const cars: DrivingCarActor[] = [
    createSleekCar(-160, 121.2, 1, 14.5, 0),
    createSleekCar(-75, 121.2, 1, 13.8, 2),
    createSleekCar(25, 121.2, 1, 15.2, 5),
    createSleekCar(105, 121.2, 1, 14.2, 1),
    createSleekCar(115, 113.8, -1, 15.0, 3),
    createSleekCar(35, 113.8, -1, 13.6, 4),
    createSleekCar(-48, 113.8, -1, 14.8, 0),
    createSleekCar(-135, 113.8, -1, 14.1, 2),
    ...buildMarshrutkaVehicles(campusSiteGroup, trackGeo, trackMat),
  ];

  // Dedicated Tashkent Avenue Campus Parking Zone (east of main promenade fence, x: 64..108, z: 92..104)
  const parkingLot = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(44, 0.1, 12.5)),
    asphaltMat
  );
  parkingLot.position.set(86, 0.05, 98.2);
  parkingLot.receiveShadow = true;
  campusSiteGroup.add(parkingLot);

  const bayLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
  );
  for (let bx = 66.5; bx <= 105.5; bx += 5.5) {
    const line = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.03, 5.4)),
      bayLineMat
    );
    line.position.set(bx, 0.11, 97.6);
    campusSiteGroup.add(line);
  }
  const parkedPositions: Array<[number, number]> = [
    [69.25, 0],
    [74.75, 1],
    [85.75, 5],
    [91.25, 2],
    [102.25, 4],
  ];
  for (const [px, pIdx] of parkedPositions) {
    const parked = createSleekCar(px, 97.5, 1, 0, pIdx);
    parked.group.rotation.y = Math.PI * 0.5;
    addColliderCenter(spatial, px, 97.5, 2.2, 4.6, 0, 1.8);
  }

  // Campus Security Guard Booth (КПП), Barrier Arm & Parking Sign at Service/Parking Entrance (x=61, z=99)
  const kppGroup = new THREE.Group();
  kppGroup.position.set(61.0, 0.08, 99.0);

  const kppBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.2, 2.4)), travertinePlinthMat);
  kppBase.position.y = 0.1;
  kppGroup.add(kppBase);

  const kppWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.45, 2.0)), stoneWhiteMat);
  kppWall.position.y = 1.42;
  kppWall.castShadow = false;
  kppGroup.add(kppWall);

  const kppGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.46, 1.05, 1.45)), glassCyanMat);
  kppGlass.position.y = 1.75;
  kppGroup.add(kppGlass);

  const kppRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.24, 2.6)), redRoofMat);
  kppRoof.position.y = 2.74;
  kppRoof.castShadow = false;
  kppGroup.add(kppRoof);

  // Guard figure standing beside КПП
  const kppGuard = new THREE.Group();
  kppGuard.position.set(1.65, 0, 0.5);
  const gTorso = new THREE.Mesh(torsoGeo, jacketMats[3]);
  gTorso.position.y = 1.06;
  kppGuard.add(gTorso);
  const gHead = new THREE.Mesh(headGeo, pedSkinMat);
  gHead.position.y = 1.5;
  kppGuard.add(gHead);
  const gCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.16, 0.09, 10)), darkIronMat);
  gCap.position.y = 1.62;
  kppGuard.add(gCap);
  for (const lx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(legGeo, pedPantsMat);
    leg.position.set(lx, 0.44, 0);
    kppGuard.add(leg);
  }
  kppGroup.add(kppGuard);

  // Barrier Boom Pedestal + Red-White Striped Boom Arm
  const barrierPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 1.02, 0.36)), goldAccentMat);
  barrierPost.position.set(2.2, 0.51, -1.3);
  kppGroup.add(barrierPost);

  const boomRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }));
  const boomArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.1, 0.08)), boomRedMat);
  boomArm.position.set(4.1, 0.9, -1.3);
  boomArm.rotation.z = 0.04;
  kppGroup.add(boomArm);

  const parkSignMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        registry,
        maxAnisotropy,
        'КПП · ПАРКОВКА',
        'ДДҲБСТ · СЛУЖЕБНЫЙ ВЪЕЗД',
        '#0f172a',
        '#f8fafc',
        '#f59e0b'
      ),
      roughness: 0.38,
    })
  );
  const parkSign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.52, 0.1)), parkSignMat);
  parkSign.position.set(0, 3.12, 1.05);
  kppGroup.add(parkSign);

  campusSiteGroup.add(kppGroup);
  addColliderCenter(spatial, 61.0, 99.0, 2.8, 2.4, 0, 3.0);

  // =========================================================================
  // 17. HOLOGRAPHIC X-RAY / BLUEPRINT CAD SCAN OVERLAY (Multi-Story Cutaway)
  // =========================================================================
  const xrayGroup = new THREE.Group();
  xrayGroup.name = 'tsulbp-holographic-xray';
  xrayGroup.visible = false;
  campusSiteGroup.add(xrayGroup);

  const holoWireMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    })
  );
  const holoFloorPlateMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const holoFloorEdgeMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.8,
    })
  );
  const holoShellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.38,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Build wireframe edges & floor-level cutaway grid slabs for each campus building
  const xrayFloorSpecs: Array<{
    buildingId: string;
    sx: number;
    sz: number;
    w: number;
    d: number;
    baseY: number;
    storyH: number;
    stories: number;
  }> = [
    {
      buildingId: 'rectorate',
      sx: -86,
      sz: 20,
      w: 38.5,
      d: 18.0,
      baseY: 0.95,
      storyH: 3.45,
      stories: 7,
    },
    {
      buildingId: 'northeast_main_hall',
      sx: 40,
      sz: -64,
      w: 49.0,
      d: 15.2,
      baseY: 0.85,
      storyH: 3.3,
      stories: 4,
    },
    {
      buildingId: 'building_5_new',
      sx: 44,
      sz: -13.5,
      w: 11.4,
      d: 28.0,
      baseY: 0.9,
      storyH: 3.85,
      stories: 2,
    },
    {
      buildingId: 'east_rotunda_hall',
      sx: 46,
      sz: 19,
      w: 14.5,
      d: 14.5,
      baseY: 0.6,
      storyH: 4.1,
      stories: 1,
    },
    {
      buildingId: 'south_stadium_pavilion',
      sx: 46,
      sz: -84,
      w: 22.0,
      d: 12.2,
      baseY: 0.9,
      storyH: 3.85,
      stories: 2,
    },
    {
      buildingId: 'sports_gym',
      sx: 19,
      sz: -84,
      w: 22.0,
      d: 12.2,
      baseY: 0.9,
      storyH: 3.85,
      stories: 2,
    },
  ];

  for (const spec of xrayFloorSpecs) {
    for (let fl = 0; fl < spec.stories; fl++) {
      const fy = spec.baseY + fl * spec.storyH + 0.08;
      const plateGeo = trackGeo(new THREE.PlaneGeometry(spec.w, spec.d));
      plateGeo.rotateX(-Math.PI * 0.5);
      const plate = new THREE.Mesh(plateGeo, holoFloorPlateMat);
      plate.position.set(spec.sx, fy, spec.sz);
      xrayGroup.add(plate);

      const edgeGeo = trackGeo(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(spec.w, 0.06, spec.d))
      );
      const edgeLines = new THREE.LineSegments(edgeGeo, holoFloorEdgeMat);
      edgeLines.position.set(spec.sx, fy, spec.sz);
      xrayGroup.add(edgeLines);
    }

    const group = buildingGroups[spec.buildingId];
    if (group) {
      group.updateMatrixWorld(true);
      const edgesBuilt: THREE.LineSegments[] = [];
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh && !(child as THREE.InstancedMesh).isInstancedMesh) {
          const mesh = child as THREE.Mesh;
          const geom = mesh.geometry;
          if (!geom) return;
          geom.computeBoundingBox();
          const bb = geom.boundingBox;
          if (!bb) return;
          const sizeX = bb.max.x - bb.min.x;
          const sizeY = bb.max.y - bb.min.y;
          const sizeZ = bb.max.z - bb.min.z;
          if (Math.max(sizeX, sizeY, sizeZ) < 2.4) return;
          const eGeo = trackGeo(new THREE.EdgesGeometry(geom, 24));
          const lines = new THREE.LineSegments(eGeo, holoWireMat);
          lines.position.copy(mesh.position);
          lines.rotation.copy(mesh.rotation);
          lines.scale.copy(mesh.scale);
          edgesBuilt.push(lines);
        }
      });
      if (edgesBuilt.length > 0) {
        const subGroup = new THREE.Group();
        subGroup.position.copy(group.position);
        subGroup.rotation.copy(group.rotation);
        subGroup.scale.copy(group.scale);
        for (const ln of edgesBuilt) subGroup.add(ln);
        xrayGroup.add(subGroup);
      }
    }
  }

  // Track original materials of large building shells for clean X-Ray toggle
  const originalShellMats = new Map<
    THREE.Mesh,
    THREE.Material | THREE.Material[]
  >();
  const xrayBuildingIds = [
    'rectorate',
    'northeast_main_hall',
    'building_5_new',
    'east_rotunda_hall',
    'south_stadium_pavilion',
    'sports_gym',
  ];
  for (const bId of xrayBuildingIds) {
    const grp = buildingGroups[bId];
    if (!grp) continue;
    grp.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !(child as THREE.InstancedMesh).isInstancedMesh) {
        const mesh = child as THREE.Mesh;
        const geom = mesh.geometry;
        if (!geom) return;
        geom.computeBoundingBox();
        const bb = geom.boundingBox;
        if (!bb) return;
        const maxDim = Math.max(
          bb.max.x - bb.min.x,
          bb.max.y - bb.min.y,
          bb.max.z - bb.min.z
        );
        // Swap building exterior walls, slabs, and roofs (>= 2.8m) while keeping furniture solid
        if (maxDim >= 2.8) {
          originalShellMats.set(mesh, mesh.material);
        }
      }
    });
  }

  let currentXray = false;
  const setXrayMode = (enabled: boolean) => {
    if (currentXray === enabled) return;
    currentXray = enabled;
    xrayGroup.visible = enabled;
    originalShellMats.forEach((origMat, mesh) => {
      mesh.material = enabled ? holoShellMat : origMat;
    });
  };

  const setFloorCutaway = (selectedFloor: FloorSelection, cutawayEnabled: boolean) => {
    const showAllFull = selectedFloor === 'roof' || (selectedFloor === 'all' && !cutawayEnabled);
    if (showAllFull) {
      for (const f of multiStory.rectorateFloors) f.group.visible = true;
      for (const f of multiStory.building2Floors) f.group.visible = true;
      fifthUpper.f2Slice.group.visible = true;
      multiStory.rectorateRoof.visible = true;
      multiStory.building2Roof.visible = true;
      fifthUpper.roofGroup.visible = true;
      return;
    }

    if (selectedFloor === 'all' && cutawayEnabled) {
      for (const f of multiStory.rectorateFloors) f.group.visible = true;
      for (const f of multiStory.building2Floors) f.group.visible = true;
      fifthUpper.f2Slice.group.visible = true;
      multiStory.rectorateRoof.visible = false;
      multiStory.building2Roof.visible = false;
      fifthUpper.roofGroup.visible = false;
      return;
    }

    const maxF = typeof selectedFloor === 'number' ? selectedFloor : 7;
    for (const f of multiStory.rectorateFloors) {
      f.group.visible = f.floor <= maxF;
    }
    multiStory.rectorateRoof.visible = !cutawayEnabled && maxF >= 7;

    for (const f of multiStory.building2Floors) {
      f.group.visible = f.floor <= Math.min(4, maxF);
    }
    multiStory.building2Roof.visible = !cutawayEnabled && maxF >= 4;

    fifthUpper.f2Slice.group.visible = maxF >= 2;
    fifthUpper.roofGroup.visible = !cutawayEnabled && maxF >= 2;
  };

  const distToRect = (sx: number, sz: number, cx: number, cz: number, hw: number, hd: number) =>
    Math.hypot(Math.max(0, Math.abs(sx - cx) - hw), Math.max(0, Math.abs(sz - cz) - hd));

  const updateDynamicCulling = (
    playerSx: number,
    playerSz: number,
    insideBuildingId: string | null,
    activeFloor: number | null,
    selectedFloor: FloorSelection,
    cutawayEnabled: boolean,
    xrayEnabled: boolean,
    isWalkMode = true
  ) => {
    const isCutawayInspect = cutawayEnabled || (selectedFloor !== 'all' && selectedFloor !== 'roof');
    const maxSelF = typeof selectedFloor === 'number' ? selectedFloor : 7;

    if (xrayEnabled || isCutawayInspect) {
      const rectGround = interiorExtras.interiorGroupsByBuilding.rectorate_ground;
      if (rectGround) rectGround.visible = true;
      for (const f of multiStory.rectorateFloors) {
        f.interiorGroup.visible = xrayEnabled ? true : f.floor <= maxSelF;
      }
      const b2Ground = interiorExtras.interiorGroupsByBuilding.northeast_main_hall_ground;
      if (b2Ground) b2Ground.visible = true;
      for (const f of multiStory.building2Floors) {
        f.interiorGroup.visible = xrayEnabled ? true : f.floor <= Math.min(4, maxSelF);
      }
      const b5Ground = interiorExtras.interiorGroupsByBuilding.south_stadium_pavilion_ground;
      if (b5Ground) b5Ground.visible = true;
      fifthUpper.f2Slice.interiorGroup.visible = xrayEnabled || maxSelF >= 2;
      for (const id of ['building_5_new', 'east_rotunda_hall', 'sports_gym']) {
        const grp = interiorExtras.interiorGroupsByBuilding[id];
        if (grp) grp.visible = true;
      }
      return;
    }

    // Outside Walk mode (Orbit / Drone), keep ALL building interiors hidden for maximum FPS
    if (!isWalkMode) {
      const rectGround = interiorExtras.interiorGroupsByBuilding.rectorate_ground;
      if (rectGround) rectGround.visible = false;
      for (const f of multiStory.rectorateFloors) f.interiorGroup.visible = false;
      const b2Ground = interiorExtras.interiorGroupsByBuilding.northeast_main_hall_ground;
      if (b2Ground) b2Ground.visible = false;
      for (const f of multiStory.building2Floors) f.interiorGroup.visible = false;
      const b5Ground = interiorExtras.interiorGroupsByBuilding.south_stadium_pavilion_ground;
      if (b5Ground) b5Ground.visible = false;
      fifthUpper.f2Slice.interiorGroup.visible = false;
      for (const id of ['building_5_new', 'east_rotunda_hall', 'sports_gym']) {
        const grp = interiorExtras.interiorGroupsByBuilding[id];
        if (grp) grp.visible = false;
      }
      return;
    }

    // Walk mode aggressive culling: show ONLY the active floor inside the player's current building
    // (or ground lobby within 7m of entrance doors; adjacent floor only within 5.5m of stairwell/lift)
    const rectDoorProx =
      Math.hypot(playerSx - -65.5, playerSz - 32.0) <= 7.0 ||
      Math.hypot(playerSx - -86.0, playerSz - 30.0) <= 7.0;
    const rectCurF = insideBuildingId === 'rectorate' ? (activeFloor ?? 1) : 0;
    const rectNearStairs =
      insideBuildingId === 'rectorate' &&
      (Math.hypot(playerSx - -70.5, playerSz - 24.5) <= 5.5 ||
        Math.hypot(playerSx - -76.0, playerSz - 14.5) <= 5.5);

    const rectGround = interiorExtras.interiorGroupsByBuilding.rectorate_ground;
    if (rectGround) {
      rectGround.visible = rectCurF === 1 || (rectCurF === 2 && rectNearStairs) || (!insideBuildingId && rectDoorProx);
    }
    for (const f of multiStory.rectorateFloors) {
      if (insideBuildingId === 'rectorate') {
        f.interiorGroup.visible =
          f.floor === rectCurF || (rectNearStairs && Math.abs(f.floor - rectCurF) === 1);
      } else {
        f.interiorGroup.visible = f.floor === 1 && rectDoorProx;
      }
    }

    const b2DoorProx = Math.hypot(playerSx - 40.0, playerSz - -55.0) <= 7.0;
    const b2CurF = insideBuildingId === 'northeast_main_hall' ? (activeFloor ?? 1) : 0;
    const b2NearStairs =
      insideBuildingId === 'northeast_main_hall' &&
      (Math.hypot(playerSx - 60.5, playerSz - -67.8) <= 5.5 ||
        Math.hypot(playerSx - 56.8, playerSz - -69.8) <= 5.5);

    const b2Ground = interiorExtras.interiorGroupsByBuilding.northeast_main_hall_ground;
    if (b2Ground) {
      b2Ground.visible = b2CurF === 1 || (b2CurF === 2 && b2NearStairs) || (!insideBuildingId && b2DoorProx);
    }
    for (const f of multiStory.building2Floors) {
      if (insideBuildingId === 'northeast_main_hall') {
        f.interiorGroup.visible =
          f.floor === b2CurF || (b2NearStairs && Math.abs(f.floor - b2CurF) === 1);
      } else {
        f.interiorGroup.visible = f.floor === 1 && b2DoorProx;
      }
    }

    const b5DoorProx = Math.hypot(playerSx - 46.0, playerSz - -86.0) <= 7.0;
    const b5CurF = insideBuildingId === 'south_stadium_pavilion' ? (activeFloor ?? 1) : 0;
    const b5NearStairs =
      insideBuildingId === 'south_stadium_pavilion' &&
      Math.hypot(playerSx - 57.0, playerSz - -97.5) <= 5.5;
    const b5Ground = interiorExtras.interiorGroupsByBuilding.south_stadium_pavilion_ground;
    if (b5Ground) {
      b5Ground.visible = b5CurF === 1 || b5NearStairs || (!insideBuildingId && b5DoorProx);
    }
    fifthUpper.f2Slice.interiorGroup.visible = b5CurF === 2 || b5NearStairs;

    const singleDoors: Array<[string, number, number]> = [
      ['building_5_new', 49.4, -4.5],
      ['east_rotunda_hall', 46.0, 24.5],
      ['sports_gym', 19.0, -86.0],
    ];
    for (const [id, dx, dz] of singleDoors) {
      const grp = interiorExtras.interiorGroupsByBuilding[id];
      if (grp) {
        grp.visible = insideBuildingId === id || (!insideBuildingId && Math.hypot(playerSx - dx, playerSz - dz) <= 7.0);
      }
    }
    void distToRect;
  };

  const simulation = buildCampusSimulation({
    campusSiteGroup,
    rectorateFloors: multiStory.rectorateFloors,
    building2Floors: multiStory.building2Floors,
    fifthF2Group: fifthUpper.f2Slice.interiorGroup,
    interiorGroupsByBuilding: interiorExtras.interiorGroupsByBuilding,
    trackGeo,
    trackMat,
  });

  const playerAvatar = buildPlayerStudentActor(
    campusSiteGroup,
    trackGeo,
    trackMat
  );
  const rectElevRuntime = multiStory.elevators.find(
    (e) => e.buildingId === 'rectorate'
  );
  const storyCast = buildCampusStoryCast(
    campusSiteGroup,
    playerAvatar,
    rectElevRuntime,
    trackGeo,
    trackMat
  );
  const doorBeacons = buildDoorEntryBeacons(
    campusSiteGroup,
    trackGeo,
    trackMat
  );

  // Pre-build 5m Spatial Hash Collision Grid & enforce Frustum Culling across all scene meshes
  buildSpatialHash(spatial);
  campusRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.InstancedMesh).isInstancedMesh) {
      obj.frustumCulled = true;
    }
  });

  void siteToWorld;

  return {
    campusRoot,
    campusSiteGroup,
    spatial,
    buildingGroups,
    clickableMeshes,
    nightEmissiveMaterials,
    glassReflectiveMaterials,
    lampHeadMaterial,
    stadiumFloodMaterial,
    fountainLedMaterial,
    flagMeshes,
    waterMesh,
    fountainJets,
    fountainRipples,
    pedestrians,
    seatedStudents,
    cars,
    interactiveDoors: allInteractiveDoors,
    doorPlaqueMeshes: allDoorPlaqueMeshes,
    interactableMeshes: allInteractableMeshes,
    elevators: multiStory.elevators,
    indoorCharacters: multiStory.indoorCharacters,
    wallOcclusionMeshes: interiorExtras.wallOcclusionMeshes,
    playerAvatar,
    storyCast,
    doorBeacons,
    simulation,
    xrayGroup,
    setXrayMode,
    setFloorCutaway,
    updateDynamicCulling,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
