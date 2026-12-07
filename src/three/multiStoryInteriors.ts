import * as THREE from 'three';
import type { DoorPlaqueInfo } from '../types/campus';
import {
  addColliderCenter,
  addFlatFloorZone,
  addRampFloorZone,
} from './campusCollision';
import type { InteriorBuildContext, SharedInteriorKit } from './interiorBuilders';
import {
  createConferenceScreenTexture,
  createDoorPlaqueTexture,
  createScheduleStandTexture,
  createServerRackTexture,
} from './textures';

export interface InteractiveDoorEntry {
  id: string;
  buildingId: string;
  floor: number;
  hingeGroup: THREE.Group;
  closedAngle: number;
  openAngle: number;
  currentAngle: number;
  siteX: number;
  siteY: number;
  siteZ: number;
  plaque: DoorPlaqueInfo;
}

export interface MultiStoryBuildOutput {
  rectorateFloors: Array<{ floor: number; group: THREE.Group }>;
  rectorateRoof: THREE.Group;
  building2Floors: Array<{ floor: number; group: THREE.Group }>;
  building2Roof: THREE.Group;
  interactiveDoors: InteractiveDoorEntry[];
  doorPlaqueMeshes: THREE.Object3D[];
  indoorCharacters: THREE.Group[];
  shellMeshesForXray: THREE.Mesh[];
}

// ============================================================================
// PER-FLOOR INSTANCED MESH FURNITURE COLLECTOR (60 FPS BATCHING)
// ============================================================================
class FloorInstanceBatch {
  private deskTops: THREE.Matrix4[] = [];
  private deskFrames: THREE.Matrix4[] = [];
  private chairSeats: THREE.Matrix4[] = [];
  private chairBacks: THREE.Matrix4[] = [];
  private monitors: THREE.Matrix4[] = [];
  private pcTowers: THREE.Matrix4[] = [];
  private confSeats: THREE.Matrix4[] = [];
  private confBacks: THREE.Matrix4[] = [];
  private bookshelves: THREE.Matrix4[] = [];
  private ceilingLeds: THREE.Matrix4[] = [];
  private acUnits: THREE.Matrix4[] = [];

  private dummy = new THREE.Object3D();

  private push(arr: THREE.Matrix4[], x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, 0);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    arr.push(this.dummy.matrix.clone());
  }

  addDeskSet(cx: number, floorY: number, cz: number, yaw = 0, withChair = true, twoChairs = false) {
    this.push(this.deskTops, cx, floorY + 0.74, cz, yaw);
    this.push(this.deskFrames, cx, floorY + 0.36, cz, yaw);
    if (!withChair) return;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const offsets = twoChairs ? [-0.46, 0.46] : [0];
    for (const ox of offsets) {
      const chZ = 0.62;
      const sx = cx + ox * cos + chZ * sin;
      const sz = cz - ox * sin + chZ * cos;
      this.push(this.chairSeats, sx, floorY + 0.44, sz, yaw);
      const bx = cx + ox * cos + (chZ + 0.21) * sin;
      const bz = cz - ox * sin + (chZ + 0.21) * cos;
      this.push(this.chairBacks, bx, floorY + 0.67, bz, yaw);
    }
  }

  addComputerWorkstation(cx: number, floorY: number, cz: number, yaw = 0) {
    this.addDeskSet(cx, floorY, cz, yaw, true, false);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const mx = cx - 0.15 * sin;
    const mz = cz - 0.15 * cos;
    this.push(this.monitors, mx, floorY + 0.99, mz, yaw);
    const tx = cx + 0.56 * cos - 0.08 * sin;
    const tz = cz - 0.56 * sin - 0.08 * cos;
    this.push(this.pcTowers, tx, floorY + 0.98, tz, yaw);
  }

  addConfSeat(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.confSeats, cx, floorY + 0.45, cz, yaw);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.push(this.confBacks, cx - 0.22 * sin, floorY + 0.74, cz - 0.22 * cos, yaw);
  }

  addBookshelf(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.bookshelves, cx, floorY + 1.05, cz, yaw);
  }

  addCeilingLed(cx: number, ceilY: number, cz: number, yaw = 0) {
    this.push(this.ceilingLeds, cx, ceilY, cz, yaw, 1, 1, 1, Math.PI * 0.5);
  }

  addAcUnit(cx: number, wallY: number, cz: number, yaw = 0) {
    this.push(this.acUnits, cx, wallY, cz, yaw);
  }

  flushToGroup(
    targetGroup: THREE.Group,
    ctx: InteriorBuildContext,
    kit: SharedInteriorKit,
    confFabricMat: THREE.Material
  ) {
    const emit = (
      matrices: THREE.Matrix4[],
      geoFactory: () => THREE.BufferGeometry,
      mat: THREE.Material,
      cast = false
    ) => {
      if (matrices.length === 0) return;
      const geo = ctx.trackGeo(geoFactory());
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = cast;
      inst.receiveShadow = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    };

    emit(this.deskTops, () => new THREE.BoxGeometry(1.72, 0.07, 0.72), kit.woodMat);
    emit(this.deskFrames, () => new THREE.BoxGeometry(1.52, 0.7, 0.56), ctx.darkIronMat);
    emit(this.chairSeats, () => new THREE.BoxGeometry(0.46, 0.07, 0.44), kit.chairFabricMat);
    emit(this.chairBacks, () => new THREE.BoxGeometry(0.46, 0.42, 0.06), kit.chairFabricMat);
    emit(this.monitors, () => new THREE.BoxGeometry(0.56, 0.36, 0.05), kit.techScreenMat);
    emit(this.pcTowers, () => new THREE.BoxGeometry(0.2, 0.44, 0.42), ctx.darkIronMat);
    emit(this.confSeats, () => new THREE.BoxGeometry(0.56, 0.1, 0.52), confFabricMat);
    emit(this.confBacks, () => new THREE.BoxGeometry(0.56, 0.54, 0.09), confFabricMat);
    emit(this.bookshelves, () => new THREE.BoxGeometry(2.0, 2.05, 0.46), kit.bookshelfMat);
    emit(this.ceilingLeds, () => new THREE.PlaneGeometry(2.2, 0.85), kit.ceilingLightMat);
    emit(this.acUnits, () => new THREE.BoxGeometry(1.15, 0.32, 0.24), ctx.stoneWhiteMat);
  }
}

// ============================================================================
// SHARED GEOMETRY & INDOOR CHARACTERS
// ============================================================================
function addIndoorBox(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  siteX: number,
  siteZ: number,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  collide = true
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(cx, cy, cz);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  if (collide) {
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + cz, w, d, cy - h * 0.5, cy + h * 0.5);
  }
  return m;
}

function createIndoorCharacter(
  ctx: InteriorBuildContext,
  x: number,
  y: number,
  z: number,
  yaw: number,
  seated: boolean,
  jacketHex: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const skinMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0xf0c29c, roughness: 0.72 }));
  const hairMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.88 }));
  const coatMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.74 }));
  const pantsMat = ctx.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84 }));

  const torso = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.4, 0.54, 0.22)), coatMat);
  torso.position.set(0, seated ? 0.82 : 1.06, 0);
  g.add(torso);

  const head = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.135, 10, 10)), skinMat);
  head.position.set(0, seated ? 1.24 : 1.48, 0);
  g.add(head);

  const hair = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.142, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, seated ? 1.26 : 1.5, 0);
  g.add(hair);

  if (seated) {
    for (const lx of [-0.1, 0.1]) {
      const thigh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.13, 0.13, 0.38)), pantsMat);
      thigh.position.set(lx, 0.52, 0.14);
      g.add(thigh);
      const calf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.12, 0.42, 0.13)), pantsMat);
      calf.position.set(lx, 0.24, 0.3);
      g.add(calf);
    }
  } else {
    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.13, 0.76, 0.15)), pantsMat);
      leg.position.set(lx, 0.38, 0);
      g.add(leg);
    }
  }

  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.11, 0.48, 0.11)), coatMat);
    arm.position.set(ax, seated ? 0.82 : 1.06, seated ? 0.08 : 0);
    if (seated) arm.rotation.x = -0.5;
    g.add(arm);
  }

  return g;
}

// ============================================================================
// GLAZED EXTERIOR WALL SEGMENT BUILDER (VISIBLE IN & OUT, MODULAR BY FLOOR)
// ============================================================================
function buildGlazedFacadeWall(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  siteX: number,
  siteZ: number,
  axis: 'x' | 'z',
  fixedCoord: number,
  spanMin: number,
  spanMax: number,
  floorY: number,
  wallH: number,
  bays: number,
  exteriorMat: THREE.Material,
  shellMeshes: THREE.Mesh[]
) {
  const length = spanMax - spanMin;
  const centerSpan = (spanMin + spanMax) * 0.5;
  const sillH = 0.96;
  const lintelH = 0.64;
  const winH = wallH - sillH - lintelH;
  const thickness = 0.36;

  // Sill & Lintel continuous beams
  const addBeam = (cy: number, h: number, mat: THREE.Material, col = true) => {
    const w = axis === 'x' ? length : thickness;
    const d = axis === 'x' ? thickness : length;
    const cx = axis === 'x' ? centerSpan : fixedCoord;
    const cz = axis === 'x' ? fixedCoord : centerSpan;
    const m = addIndoorBox(group, ctx, siteX, siteZ, cx, cy, cz, w, h, d, mat, col);
    shellMeshes.push(m);
  };

  addBeam(floorY + sillH * 0.5, sillH, exteriorMat, true);
  addBeam(floorY + wallH - lintelH * 0.5, lintelH, exteriorMat, false);

  // Window mullions & transparent glazed window panes
  const bayW = length / bays;
  const pierW = Math.min(0.85, bayW * 0.28);
  const paneW = bayW - pierW;
  const winMidY = floorY + sillH + winH * 0.5;

  for (let i = 0; i <= bays; i++) {
    const pos = spanMin + i * bayW;
    const pw = i === 0 || i === bays ? pierW * 0.65 : pierW;
    const w = axis === 'x' ? pw : thickness;
    const d = axis === 'x' ? thickness : pw;
    const cx = axis === 'x' ? pos : fixedCoord;
    const cz = axis === 'x' ? fixedCoord : pos;
    const pier = addIndoorBox(group, ctx, siteX, siteZ, cx, winMidY, cz, w, winH, d, exteriorMat, false);
    shellMeshes.push(pier);

    if (i < bays) {
      const pCenter = pos + bayW * 0.5;
      const gw = axis === 'x' ? paneW : 0.08;
      const gd = axis === 'x' ? 0.08 : paneW;
      const gx = axis === 'x' ? pCenter : fixedCoord;
      const gz = axis === 'x' ? fixedCoord : pCenter;
      const pane = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(gw, winH, gd)), ctx.glassCyanMat);
      pane.position.set(gx, winMidY, gz);
      group.add(pane);
    }
  }

  // Full-height window zone collider so player stays indoors cleanly
  const colW = axis === 'x' ? length : thickness;
  const colD = axis === 'x' ? thickness : length;
  const colX = axis === 'x' ? centerSpan : fixedCoord;
  const colZ = axis === 'x' ? fixedCoord : centerSpan;
  addColliderCenter(ctx.spatial, siteX + colX, siteZ + colZ, colW, colD, floorY, floorY + wallH);
}

// ============================================================================
// WALKABLE MULTI-STORY STAIRWELL + ELEVATOR LOBBY CORE
// ============================================================================
function buildStairFlightAndShaft(
  floorGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteX: number,
  siteZ: number,
  floor: number,
  yStart: number,
  yEnd: number,
  bayMinX: number,
  bayMaxX: number,
  bayMinZ: number,
  bayMaxZ: number
) {
  const yMid = (yStart + yEnd) * 0.5;
  const midX = (bayMinX + bayMaxX) * 0.5;
  const zLandingMin = bayMinZ;
  const zLandingMax = bayMinZ + 2.0;
  const zRunMin = zLandingMax;
  const zRunMax = bayMaxZ - 0.5;
  const runLen = zRunMax - zRunMin;
  const halfRise = yMid - yStart;
  const laneW = (bayMaxX - bayMinX) * 0.44;
  const westLaneX = bayMinX + laneW * 0.5 + 0.12;
  const eastLaneX = bayMaxX - laneW * 0.5 - 0.12;

  // Steps on West flight (South -> North, rising yStart -> yMid)
  const stepCount = 9;
  for (let s = 0; s < stepCount; s++) {
    const t = (s + 0.5) / stepCount;
    const sy = yStart + halfRise * t;
    const sz = zRunMax - runLen * t;
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(laneW, 0.24, runLen / stepCount + 0.08)),
      ctx.stoneWhiteMat
    );
    step.position.set(westLaneX, sy - 0.1, sz);
    step.receiveShadow = true;
    floorGroup.add(step);
  }

  // Mid-landing platform
  const midPlat = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(bayMaxX - bayMinX - 0.1, 0.22, zLandingMax - zLandingMin)),
    kit.marbleFloorMat
  );
  midPlat.position.set(midX, yMid - 0.11, (zLandingMin + zLandingMax) * 0.5);
  midPlat.receiveShadow = true;
  floorGroup.add(midPlat);

  // Steps on East flight (North -> South, rising yMid -> yEnd)
  for (let s = 0; s < stepCount; s++) {
    const t = (s + 0.5) / stepCount;
    const sy = yMid + halfRise * t;
    const sz = zRunMin + runLen * t;
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(laneW, 0.24, runLen / stepCount + 0.08)),
      ctx.stoneWhiteMat
    );
    step.position.set(eastLaneX, sy - 0.1, sz);
    step.receiveShadow = true;
    floorGroup.add(step);
  }

  // Center handrail divider
  const rail = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.9, runLen)),
    ctx.darkIronMat
  );
  rail.position.set(midX, yMid + 0.35, (zRunMin + zRunMax) * 0.5);
  floorGroup.add(rail);
  addColliderCenter(ctx.spatial, siteX + midX, siteZ + (zRunMin + zRunMax) * 0.5, 0.22, runLen, yStart, yEnd);

  // Walkable ramps & mid-landing zones (priority = 40 + floor)
  addRampFloorZone(
    ctx.spatial,
    siteX + bayMinX,
    siteX + midX - 0.15,
    siteZ + zRunMin,
    siteZ + zRunMax,
    yMid,
    yStart,
    'z',
    40 + floor
  );
  addFlatFloorZone(
    ctx.spatial,
    siteX + midX,
    siteZ + (zLandingMin + zLandingMax) * 0.5,
    bayMaxX - bayMinX,
    zLandingMax - zLandingMin + 0.3,
    yMid,
    42 + floor
  );
  addRampFloorZone(
    ctx.spatial,
    siteX + midX + 0.15,
    siteX + bayMaxX,
    siteZ + zRunMin,
    siteZ + zRunMax,
    yMid,
    yEnd,
    'z',
    40 + floor
  );
}

function buildElevatorFront(
  floorGroup: THREE.Group,
  ctx: InteriorBuildContext,
  siteX: number,
  siteZ: number,
  cx: number,
  floorY: number,
  cz: number,
  wallH: number
) {
  // Elevator shaft housing back & side walls
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx, floorY + wallH * 0.5, cz - 1.1, 2.5, wallH, 0.22, ctx.stoneWhiteMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx - 1.15, floorY + wallH * 0.5, cz - 0.1, 0.22, wallH, 2.1, ctx.stoneWhiteMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx + 1.15, floorY + wallH * 0.5, cz - 0.1, 0.22, wallH, 2.1, ctx.stoneWhiteMat, true);

  // Metallic brushed elevator doors facing South
  const doorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 })
  );
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx - 0.42, floorY + 1.12, cz + 0.88, 0.8, 2.24, 0.08, doorMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx + 0.42, floorY + 1.12, cz + 0.88, 0.8, 2.24, 0.08, doorMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx, floorY + 2.65, cz + 0.88, 2.1, 0.85, 0.14, ctx.stoneWhiteMat, false);

  // Glowing floor indicator above lift
  const ind = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.06)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  ind.position.set(cx, floorY + 2.42, cz + 0.96);
  floorGroup.add(ind);
}

// ============================================================================
// PARTITION WALL WITH DOORWAY + INTERACTIVE DOOR + DOOR PLAQUE
// ============================================================================
function addRoomFrontWallWithDoor(
  floorGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteX: number,
  siteZ: number,
  wallZ: number,
  xStart: number,
  xEnd: number,
  doorX: number,
  floorY: number,
  wallH: number,
  doorInfo: {
    id: string;
    buildingId: string;
    floor: number;
    roomNumber: string;
    titleRu: string;
    titleTj: string;
    departmentRu: string;
    departmentTj: string;
    statusMode: 'lecture' | 'office' | 'lab' | 'hall';
    faceSouth: boolean;
    darkDoor?: boolean;
  },
  interactiveDoors: InteractiveDoorEntry[],
  doorPlaqueMeshes: THREE.Object3D[]
) {
  const doorW = 1.45;
  const doorH = 2.25;
  const midY = floorY + wallH * 0.5;
  const leftW = doorX - doorW * 0.5 - xStart;
  const rightW = xEnd - (doorX + doorW * 0.5);

  if (leftW > 0.15) {
    addIndoorBox(
      floorGroup,
      ctx,
      siteX,
      siteZ,
      xStart + leftW * 0.5,
      midY,
      wallZ,
      leftW,
      wallH,
      0.18,
      kit.plasterWallMat,
      true
    );
  }
  if (rightW > 0.15) {
    addIndoorBox(
      floorGroup,
      ctx,
      siteX,
      siteZ,
      xEnd - rightW * 0.5,
      midY,
      wallZ,
      rightW,
      wallH,
      0.18,
      kit.plasterWallMat,
      true
    );
  }
  // Transom above door (no collider)
  addIndoorBox(
    floorGroup,
    ctx,
    siteX,
    siteZ,
    doorX,
    floorY + doorH + (wallH - doorH) * 0.5,
    wallZ,
    doorW + 0.1,
    wallH - doorH,
    0.18,
    kit.plasterWallMat,
    false
  );

  // Hinged swinging door leaf
  const hingeGroup = new THREE.Group();
  const hingeX = doorX - doorW * 0.5;
  hingeGroup.position.set(hingeX, floorY, wallZ);

  const leafMat = doorInfo.darkDoor ? kit.darkWoodMat : kit.woodMat;
  const leaf = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW - 0.08, doorH - 0.04, 0.07)),
    leafMat
  );
  leaf.position.set((doorW - 0.08) * 0.5, (doorH - 0.04) * 0.5, 0);
  leaf.castShadow = true;
  hingeGroup.add(leaf);

  const glassPane = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.82, 0.09)),
    ctx.glassCyanMat
  );
  glassPane.position.set(doorW * 0.52, 1.48, 0);
  hingeGroup.add(glassPane);

  const handle = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.16, 0.04, 0.14)),
    ctx.darkIronMat
  );
  handle.position.set(doorW - 0.24, 1.04, 0);
  hingeGroup.add(handle);

  floorGroup.add(hingeGroup);

  // Door Plaque next to door facing corridor
  const corridorDir = doorInfo.faceSouth ? 1 : -1;
  const plaqueX = doorX + doorW * 0.5 + 0.36;
  const plaqueY = floorY + 1.56;
  const plaqueZ = wallZ + corridorDir * 0.11;

  const plaqueData: DoorPlaqueInfo = {
    id: doorInfo.id,
    buildingId: doorInfo.buildingId,
    floor: doorInfo.floor,
    roomNumber: doorInfo.roomNumber,
    titleRu: doorInfo.titleRu,
    titleTj: doorInfo.titleTj,
    departmentRu: doorInfo.departmentRu,
    departmentTj: doorInfo.departmentTj,
    statusMode: doorInfo.statusMode,
    siteX: siteX + doorX,
    siteY: plaqueY,
    siteZ: siteZ + wallZ,
  };

  const plaqueMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: createDoorPlaqueTexture(
        ctx.registry,
        ctx.maxAnisotropy,
        doorInfo.roomNumber,
        doorInfo.titleRu
      ),
      roughness: 0.32,
      metalness: 0.25,
    })
  );
  const plaqueMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.56, 0.22, 0.03)),
    plaqueMat
  );
  plaqueMesh.position.set(plaqueX, plaqueY, plaqueZ);
  if (!doorInfo.faceSouth) plaqueMesh.rotation.y = Math.PI;
  plaqueMesh.userData.doorPlaque = plaqueData;
  floorGroup.add(plaqueMesh);

  leaf.userData.doorPlaque = plaqueData;
  doorPlaqueMeshes.push(plaqueMesh, leaf);

  const openAngle = doorInfo.faceSouth ? -1.42 : 1.42;
  interactiveDoors.push({
    id: doorInfo.id,
    buildingId: doorInfo.buildingId,
    floor: doorInfo.floor,
    hingeGroup,
    closedAngle: 0,
    openAngle,
    currentAngle: 0,
    siteX: siteX + doorX,
    siteY: floorY,
    siteZ: siteZ + wallZ,
    plaque: plaqueData,
  });
}

// Helper to furnish standard classrooms / department rooms / offices inside a floor batch
function populateClassroom(
  batch: FloorInstanceBatch,
  floorGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteX: number,
  siteZ: number,
  cx: number,
  cz: number,
  roomW: number,
  floorY: number,
  wbNorth: boolean
) {
  const wbZ = wbNorth ? cz - 3.35 : cz + 3.35;
  const wb = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(Math.min(4.2, roomW * 0.45), 1.38, 0.08)),
    kit.whiteboardMat
  );
  wb.position.set(cx, floorY + 1.82, wbZ);
  if (!wbNorth) wb.rotation.y = Math.PI;
  floorGroup.add(wb);

  // Teacher podium
  const podZ = wbNorth ? wbZ + 1.25 : wbZ - 1.25;
  batch.addDeskSet(cx + 1.4, floorY, podZ, wbNorth ? Math.PI : 0, true, false);
  addColliderCenter(ctx.spatial, siteX + cx + 1.4, siteZ + podZ, 1.7, 0.75, floorY, floorY + 1.1);

  const cols = roomW >= 14 ? [-4.2, -1.4, 1.4, 4.2] : roomW >= 10 ? [-2.4, 0, 2.4] : [-1.8, 1.8];
  const rowZs = wbNorth ? [cz - 0.6, cz + 1.15] : [cz + 0.6, cz - 1.15];
  const yaw = wbNorth ? 0 : Math.PI;
  for (const rz of rowZs) {
    for (const ox of cols) {
      batch.addDeskSet(cx + ox, floorY, rz, yaw, true, true);
      addColliderCenter(ctx.spatial, siteX + cx + ox, siteZ + rz, 1.72, 0.72, floorY, floorY + 1.0);
    }
  }
  batch.addCeilingLed(cx - roomW * 0.2, floorY + 3.16, cz);
  batch.addCeilingLed(cx + roomW * 0.2, floorY + 3.16, cz);
}

function populateOfficeRoom(
  batch: FloorInstanceBatch,
  ctx: InteriorBuildContext,
  siteX: number,
  siteZ: number,
  cx: number,
  cz: number,
  roomW: number,
  floorY: number,
  deskCount = 2,
  withMeetingTable = false
) {
  const spread = Math.min(roomW * 0.3, 3.8);
  const xs = deskCount === 1 ? [cx] : deskCount === 2 ? [cx - spread * 0.55, cx + spread * 0.55] : [cx - spread, cx, cx + spread];
  for (const dx of xs) {
    batch.addComputerWorkstation(dx, floorY, cz - 1.4, 0);
    addColliderCenter(ctx.spatial, siteX + dx, siteZ + cz - 1.4, 1.7, 0.75, floorY, floorY + 1.1);
  }
  batch.addBookshelf(cx - roomW * 0.38, floorY, cz - 2.9, 0);
  if (roomW > 9) {
    batch.addBookshelf(cx + roomW * 0.38, floorY, cz - 2.9, 0);
  }
  if (withMeetingTable) {
    batch.addDeskSet(cx, floorY, cz + 1.25, 0, true, true);
    batch.addDeskSet(cx, floorY, cz + 1.95, Math.PI, true, true);
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + cz + 1.6, 1.8, 1.5, floorY, floorY + 1.1);
  }
  batch.addCeilingLed(cx, floorY + 3.16, cz);
}

// ============================================================================
// MAIN EXPORT: BUILD ALL MODULAR UPPER FLOORS, ROOFS, STAIRS, DOORS & CHARS
// ============================================================================
export function buildMultiStoryCampusInteriors(
  rectorateGroup: THREE.Group,
  neHallGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  rectUpperMat: THREE.Material,
  rectSideMat: THREE.Material,
  rectRoofSlabMat: THREE.Material,
  neUpperMat: THREE.Material,
  stoneWhiteMat: THREE.Material,
  createPitchedRoofGeo: (w: number, d: number, h: number) => THREE.BufferGeometry
): MultiStoryBuildOutput {
  const interactiveDoors: InteractiveDoorEntry[] = [];
  const doorPlaqueMeshes: THREE.Object3D[] = [];
  const indoorCharacters: THREE.Group[] = [];
  const shellMeshesForXray: THREE.Mesh[] = [];

  const confFabricMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.82, metalness: 0.03 })
  );
  const stageWoodMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.56, metalness: 0.05 })
  );
  const confScreenMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: createConferenceScreenTexture(ctx.registry, ctx.maxAnisotropy),
      emissiveMap: createConferenceScreenTexture(ctx.registry, ctx.maxAnisotropy),
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  const scheduleStandMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: createScheduleStandTexture(ctx.registry, ctx.maxAnisotropy),
      emissiveMap: createScheduleStandTexture(ctx.registry, ctx.maxAnisotropy),
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  const serverRackMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: createServerRackTexture(ctx.registry, ctx.maxAnisotropy),
      emissiveMap: createServerRackTexture(ctx.registry, ctx.maxAnisotropy),
      emissive: new THREE.Color(0x22c55e),
      emissiveIntensity: 0.35,
      roughness: 0.32,
      metalness: 0.45,
    })
  );
  ctx.nightEmissiveMaterials.push(confScreenMat, scheduleStandMat, serverRackMat);

  // =========================================================================
  // 1. RECTORATE / MAIN BUILDING (-86, 20) — 7 MODULAR FLOORS + ROOF
  // =========================================================================
  const rX = -86;
  const rZ = 20;
  const rectorateFloors: Array<{ floor: number; group: THREE.Group }> = [];
  const rectorateRoof = new THREE.Group();
  rectorateRoof.name = 'rectorate-roof-slice';
  rectorateGroup.add(rectorateRoof);

  // Floor 1 Upgrade Group (Floor 1 base is already directly inside rectorateGroup, so wrap Floor 1 extras & staircase)
  const rectF1Extras = new THREE.Group();
  rectF1Extras.name = 'rectorate-floor-1-extras';
  rectorateGroup.add(rectF1Extras);
  // Floor 1 -> Floor 2 Staircase + Turnstiles + Cloakroom + Schedule Stand + Door Plaques
  buildStairFlightAndShaft(rectF1Extras, ctx, kit, rX, rZ, 1, 0.9, 4.35, 19.2, 25.4, -8.5, -1.2);
  buildElevatorFront(rectF1Extras, ctx, rX, rZ, 17.3, 0.9, -7.2, 3.2);

  // Security turnstiles near main lobby
  for (const tx of [18.8, 20.5, 22.2]) {
    addIndoorBox(rectF1Extras, ctx, rX, rZ, tx, 0.9 + 0.5, 5.4, 0.22, 1.0, 1.15, ctx.darkIronMat, true);
  }
  // Cloakroom (Гардероб) counter on South-East wall
  addIndoorBox(rectF1Extras, ctx, rX, rZ, 13.5, 0.9 + 0.55, 7.6, 4.6, 1.1, 0.85, kit.darkWoodMat, true);
  // Schedule Stand (Стенд расписания)
  const schedMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.2, 1.9, 0.16)), scheduleStandMat);
  schedMesh.position.set(12.2, 0.9 + 1.4, 2.3);
  rectF1Extras.add(schedMesh);
  addColliderCenter(ctx.spatial, rX + 12.2, rZ + 2.3, 2.2, 0.25, 0.9, 2.8);

  // Floor 1 Room Plaques & Swinging Doors on the 3 ground-floor classrooms (x: -18, -6, +6 at z = +2.0)
  const f1Rooms: Array<{ doorX: number; num: string; titleRu: string; titleTj: string }> = [
    { doorX: -18.0, num: '101', titleRu: 'Аудитория 101 · Введение в право', titleTj: 'Синфхонаи 101 · Асосҳои ҳуқуқ' },
    { doorX: -6.0, num: '102', titleRu: 'Аудитория 102 · Экономическая теория', titleTj: 'Синфхонаи 102 · Назарияи иқтисодӣ' },
    { doorX: 6.0, num: '103', titleRu: 'Аудитория 103 · История и политика', titleTj: 'Синфхонаи 103 · Таърих ва сиёсат' },
  ];
  for (const r of f1Rooms) {
    addRoomFrontWallWithDoor(
      rectF1Extras,
      ctx,
      kit,
      rX,
      rZ,
      2.0,
      r.doorX - 1.35,
      r.doorX + 1.35,
      r.doorX,
      0.9,
      3.2,
      {
        id: `rect_f1_${r.num}`,
        buildingId: 'rectorate',
        floor: 1,
        roomNumber: r.num,
        titleRu: r.titleRu,
        titleTj: r.titleTj,
        departmentRu: 'Главный корпус · 1 этаж',
        departmentTj: 'Бинои асосӣ · Ошёнаи 1',
        statusMode: 'lecture',
        faceSouth: true,
      },
      interactiveDoors,
      doorPlaqueMeshes
    );
  }
  const f1Guard = createIndoorCharacter(ctx, 16.5, 0.9, -0.2, 0, false, 0x1e293b);
  rectF1Extras.add(f1Guard);
  indoorCharacters.push(f1Guard);

  // Note: Floor 1 slice wraps Floor 1 extras; hide/show is handled with Floors 2..7
  rectorateFloors.push({ floor: 1, group: rectF1Extras });

  // Build Upper Floors 2..7 of Main Building (Rectorate)
  for (let fl = 2; fl <= 7; fl++) {
    const floorY = 4.35 + (fl - 2) * 3.45;
    const wallH = 3.2;
    const midY = floorY + wallH * 0.5;
    const fg = new THREE.Group();
    fg.name = `rectorate-floor-${fl}`;
    rectorateGroup.add(fg);

    const batch = new FloorInstanceBatch();

    // Floor Slab split around East Stairwell Void (x: 19.0..25.6, z: -8.6..-1.0)
    const addFloorSlabPart = (cx: number, cz: number, w: number, d: number) => {
      const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.25, d)), kit.marbleFloorMat);
      m.position.set(cx, floorY - 0.125, cz);
      m.receiveShadow = true;
      fg.add(m);
      shellMeshesForXray.push(m);
    };
    addFloorSlabPart(-3.5, 0, 44.6, 17.6); // West & Central main slab (-25.8 .. +18.8)
    addFloorSlabPart(22.3, 3.9, 7.0, 9.8); // South-East landing & hall (+18.8 .. +25.8, z: -1.0 .. +8.8)

    // Walkable Floor Zones matching slab (priority = 20 + fl)
    addFlatFloorZone(ctx.spatial, rX - 3.5, rZ, 44.4, 17.4, floorY, 20 + fl);
    addFlatFloorZone(ctx.spatial, rX + 22.3, rZ + 3.9, 6.8, 9.6, floorY, 20 + fl);

    // Cornice ledge + vertical pilasters around this floor slice
    const ledge = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(52.8, 0.28, 18.7)),
      stoneWhiteMat
    );
    ledge.position.set(0, floorY - 0.14, 0);
    fg.add(ledge);
    shellMeshesForXray.push(ledge);

    for (let px = -22; px <= 22; px += 8.8) {
      for (const pz of [9.18, -9.18]) {
        const pil = new THREE.Mesh(
          ctx.trackGeo(new THREE.BoxGeometry(0.76, 3.45, 0.52)),
          stoneWhiteMat
        );
        pil.position.set(px, floorY + 1.55, pz);
        fg.add(pil);
      }
    }

    // Glazed Exterior Perimeter Walls
    buildGlazedFacadeWall(fg, ctx, rX, rZ, 'x', 8.8, -25.8, 25.8, floorY, wallH, 12, rectUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, rX, rZ, 'x', -8.8, -25.8, 25.8, floorY, wallH, 12, rectUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, rX, rZ, 'z', -25.8, -8.8, 8.8, floorY, wallH, 4, rectSideMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, rX, rZ, 'z', 25.8, -8.8, 8.8, floorY, wallH, 4, rectSideMat, shellMeshesForXray);

    // Elevator + Stairwell Core (Floors 2..6 climb upward; Floor 7 terminates cleanly with railing)
    buildElevatorFront(fg, ctx, rX, rZ, 17.3, floorY, -7.2, wallH);
    if (fl < 7) {
      buildStairFlightAndShaft(fg, ctx, kit, rX, rZ, fl, floorY, floorY + 3.45, 19.2, 25.4, -8.5, -1.2);
    } else {
      // Safety balustrade around top stairwell opening on Floor 7
      addIndoorBox(fg, ctx, rX, rZ, 19.0, floorY + 0.55, -4.8, 0.16, 1.1, 7.2, ctx.darkIronMat, true);
    }

    // Central Corridor LED Lighting (all standard floors)
    if (fl !== 6) {
      for (let lx = -21; lx <= 19; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.18, 0.3);
      }
    }

    // FLOOR-SPECIFIC INTERIOR ARCHITECTURE & ROOMS
    if (fl === 2) {
      // 2ND FLOOR: RECTORATE & ADMINISTRATION (Dark Wood Doors, Reception, Vice-Rectors, Accounting, HR)
      // Cross dividers
      addIndoorBox(fg, ctx, rX, rZ, -8.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 4.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, -8.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 6.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);

      const f2North = [
        { xs: -25.4, xe: -8.0, dx: -16.5, num: '201', ru: 'Кабинет Ректора', tj: 'Утоқи Ректор', depRu: 'Ректорат ДДҲБСТ', depTj: 'Раёсати ДДҲБСТ' },
        { xs: -8.0, xe: 4.0, dx: -2.0, num: '202', ru: 'Приёмная ректора', tj: 'Қабулгоҳи ректор', depRu: 'Ректорат · 2 этаж', depTj: 'Раёсат · Ошёнаи 2' },
        { xs: 4.0, xe: 15.8, dx: 9.8, num: '203', ru: 'Кабинет проректора', tj: 'Утоқи ноиби ректор', depRu: 'Ректорат · 2 этаж', depTj: 'Раёсат · Ошёнаи 2' },
      ];
      for (const r of f2North) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f2_${r.num}`, buildingId: 'rectorate', floor: 2, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: 'office', faceSouth: true, darkDoor: true,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      const f2South = [
        { xs: -25.4, xe: -8.0, dx: -16.5, num: '204', ru: 'Бухгалтерия', tj: 'Муҳосибот', depRu: 'Финансовый отдел', depTj: 'Шӯъбаи молия' },
        { xs: -8.0, xe: 6.0, dx: -1.0, num: '205', ru: 'Отдел кадров', tj: 'Шӯъбаи кадрҳо', depRu: 'Администрация', depTj: 'Маъмурият' },
        { xs: 6.0, xe: 18.8, dx: 12.4, num: '206', ru: 'Зал Учёного совета', tj: 'Толори Шӯрои олимон', depRu: 'Ректорат · Переговорная', depTj: 'Раёсат · Машваратгоҳ' },
      ];
      for (const r of f2South) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f2_${r.num}`, buildingId: 'rectorate', floor: 2, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: 'office', faceSouth: false, darkDoor: true,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      populateOfficeRoom(batch, ctx, rX, rZ, -16.7, -4.8, 16.0, floorY, 1, true);
      populateOfficeRoom(batch, ctx, rX, rZ, -2.0, -4.8, 11.0, floorY, 2, false);
      populateOfficeRoom(batch, ctx, rX, rZ, 9.9, -4.8, 11.0, floorY, 2, true);
      populateOfficeRoom(batch, ctx, rX, rZ, -16.7, 5.1, 16.0, floorY, 3, false);
      populateOfficeRoom(batch, ctx, rX, rZ, -1.0, 5.1, 13.0, floorY, 2, true);
      populateOfficeRoom(batch, ctx, rX, rZ, 12.4, 5.1, 12.0, floorY, 1, true);

      indoorCharacters.push(
        createIndoorCharacter(ctx, -16.7, floorY, -5.4, 0, true, 0x1e293b),
        createIndoorCharacter(ctx, -2.0, floorY, -5.4, 0, true, 0x0f766e),
        createIndoorCharacter(ctx, 8.2, floorY, 0.3, Math.PI * 0.5, false, 0x1d4ed8)
      );
    } else if (fl === 3) {
      // 3RD FLOOR: HYBRID 50% ADMIN (WEST) / 50% ACADEMIC (EAST)
      // Central Partition Archway at x = 0 dividing West Admin from East Academic
      addIndoorBox(fg, ctx, rX, rZ, 0, midY, -4.8, 0.24, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 0, midY, 5.1, 0.24, wallH, 7.0, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, -12.5, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, -10.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);

      const f3North = [
        { xs: -25.4, xe: -12.5, dx: -19.0, num: '301', ru: 'Юридический отдел', tj: 'Шӯъбаи ҳуқуқӣ', depRu: 'Административный блок (50%)', depTj: 'Бахши маъмурӣ (50%)', mode: 'office' as const, dark: true },
        { xs: -12.5, xe: 0.0, dx: -6.2, num: '302', ru: 'Международный отдел', tj: 'Шӯъбаи муносибатҳои байналмилалӣ', depRu: 'Административный блок (50%)', depTj: 'Бахши маъмурӣ (50%)', mode: 'office' as const, dark: true },
        { xs: 0.0, xe: 15.8, dx: 7.8, num: '305', ru: 'Деканат юрфака', tj: 'Деканати факултети ҳуқуқ', depRu: 'Учебный блок (50%)', depTj: 'Бахши таълимӣ (50%)', mode: 'office' as const, dark: false },
      ];
      for (const r of f3North) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f3_${r.num}`, buildingId: 'rectorate', floor: 3, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: r.mode, faceSouth: true, darkDoor: r.dark,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      const f3South = [
        { xs: -25.4, xe: -10.0, dx: -17.5, num: '303', ru: 'Канцелярия и архив', tj: 'Дафтардорӣ ва бойгонӣ', depRu: 'Административный блок', depTj: 'Бахши маъмурӣ', mode: 'office' as const, dark: true },
        { xs: -10.0, xe: 0.0, dx: -5.0, num: '304', ru: 'Учебный отдел', tj: 'Қисми таълимӣ', depRu: 'Административный блок', depTj: 'Бахши маъмурӣ', mode: 'office' as const, dark: true },
        { xs: 0.0, xe: 18.8, dx: 9.4, num: '306', ru: 'Аудитория и кафедра права', tj: 'Синфхона ва кафедраи ҳуқуқ', depRu: 'Учебный блок · 3 этаж', depTj: 'Бахши таълимӣ · Ошёнаи 3', mode: 'lecture' as const, dark: false },
      ];
      for (const r of f3South) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f3_${r.num}`, buildingId: 'rectorate', floor: 3, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: r.mode, faceSouth: false, darkDoor: r.dark,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      populateOfficeRoom(batch, ctx, rX, rZ, -19.0, -4.8, 12.0, floorY, 2, true);
      populateOfficeRoom(batch, ctx, rX, rZ, -6.2, -4.8, 11.5, floorY, 2, false);
      populateOfficeRoom(batch, ctx, rX, rZ, -17.7, 5.1, 14.0, floorY, 3, false);
      populateOfficeRoom(batch, ctx, rX, rZ, -5.0, 5.1, 9.0, floorY, 2, false);
      // East 50% Academic side: Dean office + classroom
      populateOfficeRoom(batch, ctx, rX, rZ, 7.9, -4.8, 14.5, floorY, 3, true);
      populateClassroom(batch, fg, ctx, kit, rX, rZ, 9.4, 5.1, 17.0, floorY, false);

      indoorCharacters.push(
        createIndoorCharacter(ctx, -19.0, floorY, -5.5, 0, true, 0x374151),
        createIndoorCharacter(ctx, 7.9, floorY, -5.5, 0, true, 0x991b1b),
        createIndoorCharacter(ctx, 10.8, floorY, 7.5, Math.PI, false, 0x1d4ed8)
      );
    } else if (fl === 6) {
      // 6TH FLOOR: GRAND ASSEMBLY / CONFERENCE HALL (АКТОВЫЙ ЗАЛ)
      // East Vestibule separating stairwell (x: +15.0..+25.4) from Main Hall (x: -25.4..+15.0)
      addIndoorBox(fg, ctx, rX, rZ, 15.0, midY, -5.2, 0.24, wallH, 7.0, kit.plasterWallMat, true);
      addIndoorBox(fg, ctx, rX, rZ, 15.0, midY, 5.2, 0.24, wallH, 7.0, kit.plasterWallMat, true);
      addIndoorBox(fg, ctx, rX, rZ, 15.0, floorY + 2.75, 0, 0.24, 0.9, 3.4, kit.plasterWallMat, false);

      // Assembly Hall Double Swinging Entrance Doors at x = +15.0, z = 0
      const hallDoorPlaque: DoorPlaqueInfo = {
        id: 'rect_f6_hall',
        buildingId: 'rectorate',
        floor: 6,
        roomNumber: '601 · ЗАЛ',
        titleRu: 'Актовый зал (Конференц-зал)',
        titleTj: 'Толори маҷлисгоҳ (Актовый зал)',
        departmentRu: 'Главный корпус · 6 этаж',
        departmentTj: 'Бинои асосӣ · Ошёнаи 6',
        statusMode: 'hall',
        siteX: rX + 15.0,
        siteY: floorY + 1.6,
        siteZ: rZ,
      };
      const plaqueMat = ctx.trackMat(
        new THREE.MeshStandardMaterial({
          map: createDoorPlaqueTexture(ctx.registry, ctx.maxAnisotropy, '601 · ЗАЛ', 'Актовый зал ДДҲБСТ'),
          roughness: 0.3,
        })
      );
      const pMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.04, 0.26, 0.72)), plaqueMat);
      pMesh.position.set(15.14, floorY + 1.62, 2.2);
      pMesh.userData.doorPlaque = hallDoorPlaque;
      fg.add(pMesh);
      doorPlaqueMeshes.push(pMesh);

      for (const side of [-1, 1]) {
        const hg = new THREE.Group();
        hg.position.set(15.0, floorY, side * 1.6);
        const leaf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.08, 2.3, 1.5)), kit.darkWoodMat);
        leaf.position.set(0, 1.15, -side * 0.75);
        leaf.userData.doorPlaque = hallDoorPlaque;
        hg.add(leaf);
        fg.add(hg);
        doorPlaqueMeshes.push(leaf);
        interactiveDoors.push({
          id: `rect_f6_door_${side}`,
          buildingId: 'rectorate',
          floor: 6,
          hingeGroup: hg,
          closedAngle: 0,
          openAngle: side * 1.35,
          currentAngle: 0,
          siteX: rX + 15.0,
          siteY: floorY,
          siteZ: rZ + side * 1.6,
          plaque: hallDoorPlaque,
        });
      }

      // West Raised Wooden Stage (x: -25.2 .. -17.6, z: -8.2 .. +8.2)
      const stageMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(7.6, 0.56, 16.4)), stageWoodMat);
      stageMesh.position.set(-21.4, floorY + 0.28, 0);
      stageMesh.receiveShadow = true;
      fg.add(stageMesh);
      addFlatFloorZone(ctx.spatial, rX - 21.4, rZ, 7.6, 16.4, floorY + 0.56, 29);

      // Stage Steps at North & South corners
      for (const sz of [-6.2, 6.2]) {
        addFlatFloorZone(ctx.spatial, rX - 17.2, rZ + sz, 1.0, 2.4, floorY + 0.28, 30);
      }

      // Huge Presentation Screen on West Wall
      const screenMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.18, 2.55, 8.8)), confScreenMat);
      screenMesh.position.set(-25.4, floorY + 1.95, 0);
      fg.add(screenMesh);

      // Flanking Acoustic Speaker Stacks
      for (const sz of [-6.4, 6.4]) {
        addIndoorBox(fg, ctx, rX, rZ, -23.8, floorY + 0.56 + 0.9, sz, 0.75, 1.8, 0.85, ctx.darkIronMat, true);
      }

      // Presidium Long Table + Speaker Lectern / Podium (Трибуна)
      addIndoorBox(fg, ctx, rX, rZ, -21.8, floorY + 0.56 + 0.42, 0, 1.1, 0.84, 5.4, kit.darkWoodMat, true);
      addIndoorBox(fg, ctx, rX, rZ, -18.5, floorY + 0.56 + 0.62, 2.4, 0.78, 1.24, 0.85, kit.darkWoodMat, true);

      // Tiered Conference Auditorium Chairs (10 rows x 2 wings of 5 seats with center aisle z = 0)
      for (let r = 0; r < 10; r++) {
        const seatX = -14.2 + r * 2.7;
        for (const zGroup of [-1, 1]) {
          for (let c = 0; c < 6; c++) {
            const seatZ = zGroup * (1.6 + c * 1.02);
            batch.addConfSeat(seatX, floorY, seatZ, -Math.PI * 0.5);
          }
          addColliderCenter(ctx.spatial, rX + seatX, rZ + zGroup * 4.2, 0.7, 5.6, floorY, floorY + 1.0);
        }
      }
      for (let lx = -20; lx <= 12; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.18, -4.0);
        batch.addCeilingLed(lx, floorY + 3.18, 4.0);
      }

      // Speaker behind Lectern + Presidium + Audience Members
      indoorCharacters.push(
        createIndoorCharacter(ctx, -19.1, floorY + 0.56, 2.4, Math.PI * 0.5, false, 0x1e293b),
        createIndoorCharacter(ctx, -22.6, floorY + 0.56, -0.8, Math.PI * 0.5, true, 0x991b1b),
        createIndoorCharacter(ctx, -22.6, floorY + 0.56, 0.8, Math.PI * 0.5, true, 0x1d4ed8),
        createIndoorCharacter(ctx, -11.5, floorY, -2.6, -Math.PI * 0.5, true, 0x0f766e),
        createIndoorCharacter(ctx, -8.8, floorY, 3.6, -Math.PI * 0.5, true, 0x374151),
        createIndoorCharacter(ctx, -6.1, floorY, -4.6, -Math.PI * 0.5, true, 0x7c2d12)
      );
    } else {
      // FLOORS 4, 5, 7: ACADEMIC FLOORS (with 4th-Floor Dedicated Computer Lab!)
      addIndoorBox(fg, ctx, rX, rZ, -8.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 6.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, -4.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);
      addIndoorBox(fg, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat);

      const nRoom2Title =
        fl === 4
          ? { ru: 'Компьютерный класс ДДҲБСТ', tj: 'Синфхонаи компютерии ДДҲБСТ', mode: 'lab' as const }
          : fl === 5
            ? { ru: 'Аудитория менеджмента', tj: 'Синфхонаи менеҷмент', mode: 'lecture' as const }
            : { ru: 'Аудитория политологии', tj: 'Синфхонаи сиёсатшиносӣ', mode: 'lecture' as const };

      const northRooms = [
        { xs: -25.4, xe: -8.0, dx: -16.7, num: `${fl}01`, ru: `Лекционная ауд. ${fl}01`, tj: `Толори лексионии ${fl}01`, mode: 'lecture' as const },
        { xs: -8.0, xe: 6.0, dx: -1.0, num: `${fl}02`, ru: nRoom2Title.ru, tj: nRoom2Title.tj, mode: nRoom2Title.mode },
        { xs: 6.0, xe: 15.8, dx: 10.9, num: `${fl}03`, ru: fl === 4 ? 'Кафедра IT и права' : fl === 5 ? 'Деканат бизнеса' : 'Кафедра магистратуры', tj: fl === 4 ? 'Кафедраи IT ва ҳуқуқ' : fl === 5 ? 'Деканати бизнес' : 'Кафедраи магистратура', mode: 'office' as const },
      ];
      for (const r of northRooms) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f${fl}_${r.num}`, buildingId: 'rectorate', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `Главный корпус · ${fl} этаж`,
          departmentTj: `Бинои асосӣ · Ошёнаи ${fl}`,
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      const southRooms = [
        { xs: -25.4, xe: -4.0, dx: -14.7, num: `${fl}04`, ru: `Семинарская ауд. ${fl}04`, tj: `Синфхонаи семинарии ${fl}04` },
        { xs: -4.0, xe: 18.8, dx: 7.4, num: `${fl}05`, ru: `Лекционный зал ${fl}05`, tj: `Толори лексионии ${fl}05` },
      ];
      for (const r of southRooms) {
        addRoomFrontWallWithDoor(fg, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f${fl}_${r.num}`, buildingId: 'rectorate', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `Главный корпус · ${fl} этаж`,
          departmentTj: `Бинои асосӣ · Ошёнаи ${fl}`,
          statusMode: 'lecture', faceSouth: false,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      populateClassroom(batch, fg, ctx, kit, rX, rZ, -16.7, -4.8, 16.0, floorY, true);
      populateOfficeRoom(batch, ctx, rX, rZ, 10.9, -4.8, 9.0, floorY, 2, false);
      populateClassroom(batch, fg, ctx, kit, rX, rZ, -14.7, 5.1, 19.0, floorY, false);
      populateClassroom(batch, fg, ctx, kit, rX, rZ, 7.4, 5.1, 20.0, floorY, false);

      if (fl === 4) {
        // 4TH FLOOR COMPUTER LAB (Компьютерный класс, x: -8.0..+6.0, z: -8.6..-1.0)
        const wb = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(4.0, 1.4, 0.08)), kit.techScreenMat);
        wb.position.set(-1.0, floorY + 1.8, -8.35);
        fg.add(wb);
        // Server Cabinet + Wall AC + Ceiling Projector
        addIndoorBox(fg, ctx, rX, rZ, 5.0, floorY + 1.05, -7.8, 0.9, 2.1, 0.85, serverRackMat, true);
        batch.addAcUnit(-6.4, floorY + 2.65, -8.45, 0);
        addIndoorBox(fg, ctx, rX, rZ, -1.0, floorY + 2.85, -4.8, 0.45, 0.22, 0.45, ctx.darkIronMat, false);

        for (const rowZ of [-6.4, -4.4, -2.5]) {
          for (const pcX of [-5.8, -3.2, -0.4, 2.4]) {
            batch.addComputerWorkstation(pcX, floorY, rowZ, 0);
            addColliderCenter(ctx.spatial, rX + pcX, rZ + rowZ, 1.7, 0.75, floorY, floorY + 1.1);
          }
        }
        batch.addCeilingLed(-3.5, floorY + 3.16, -4.8);
        batch.addCeilingLed(1.5, floorY + 3.16, -4.8);

        indoorCharacters.push(
          createIndoorCharacter(ctx, -3.2, floorY, -5.8, Math.PI, true, 0x1d4ed8),
          createIndoorCharacter(ctx, 2.4, floorY, -3.8, Math.PI, true, 0x0f766e),
          createIndoorCharacter(ctx, 10.9, floorY, -6.2, 0, true, 0x374151)
        );
      } else {
        populateClassroom(batch, fg, ctx, kit, rX, rZ, -1.0, -4.8, 12.5, floorY, true);
        indoorCharacters.push(
          createIndoorCharacter(ctx, 10.9, floorY, -6.1, 0, true, 0x7c2d12),
          createIndoorCharacter(ctx, -4.5, floorY, 0.3, -Math.PI * 0.5, false, 0x1d4ed8)
        );
      }
    }

    batch.flushToGroup(fg, ctx, kit, confFabricMat);
    rectorateFloors.push({ floor: fl, group: fg });
  }

  // Main Building Roof Slice (Roof Slab + Parapet + Sign + Flag will be moved into rectorateRoof by campusBuilders)
  const roofCap = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(52.2, 0.32, 18.2)),
    rectRoofSlabMat
  );
  roofCap.position.set(0, 24.92, 0);
  roofCap.castShadow = true;
  rectorateRoof.add(roofCap);
  shellMeshesForXray.push(roofCap);

  // =========================================================================
  // 2. 2ND ACADEMIC BUILDING (40, -64) — 4 MODULAR FLOORS + IT 4TH FLOOR + ROOF
  // =========================================================================
  const b2X = 40;
  const b2Z = -64;
  const building2Floors: Array<{ floor: number; group: THREE.Group }> = [];
  const building2Roof = new THREE.Group();
  building2Roof.name = 'b2-roof-slice';
  neHallGroup.add(building2Roof);

  // Floor 1 Extras: Real walkable stairwell (x: 18.2..23.8, z: -7.1..-0.6), Elevator, Door Plaques
  const b2F1Extras = new THREE.Group();
  b2F1Extras.name = 'b2-floor-1-extras';
  neHallGroup.add(b2F1Extras);
  buildStairFlightAndShaft(b2F1Extras, ctx, kit, b2X, b2Z, 1, 0.85, 4.3, 18.2, 23.8, -7.1, -0.6);
  buildElevatorFront(b2F1Extras, ctx, b2X, b2Z, 16.8, 0.85, -5.8, 3.2);

  for (const r of [
    { doorX: -16.6, num: '101', ru: 'Аудитория 101 · Экономика', tj: 'Синфхонаи 101 · Иқтисодиёт' },
    { doorX: 11.2, num: '102', ru: 'Аудитория 102 · Финансы', tj: 'Синфхонаи 102 · Молия' },
  ]) {
    addRoomFrontWallWithDoor(
      b2F1Extras,
      ctx,
      kit,
      b2X,
      b2Z,
      1.8,
      r.doorX - 1.4,
      r.doorX + 1.4,
      r.doorX,
      0.85,
      3.2,
      {
        id: `b2_f1_${r.num}`,
        buildingId: 'northeast_main_hall',
        floor: 1,
        roomNumber: r.num,
        titleRu: r.ru,
        titleTj: r.tj,
        departmentRu: '2-й корпус · 1 этаж',
        departmentTj: 'Бинои 2-юм · Ошёнаи 1',
        statusMode: 'lecture',
        faceSouth: true,
      },
      interactiveDoors,
      doorPlaqueMeshes
    );
  }
  const b2Guard = createIndoorCharacter(ctx, -1.6, 0.85, -1.7, 0, false, 0x1e293b);
  b2F1Extras.add(b2Guard);
  indoorCharacters.push(b2Guard);
  building2Floors.push({ floor: 1, group: b2F1Extras });

  // Upper Floors 2..4 of 2nd Building
  for (let fl = 2; fl <= 4; fl++) {
    const floorY = 4.3 + (fl - 2) * 3.45;
    const wallH = 3.2;
    const midY = floorY + wallH * 0.5;
    const fg = new THREE.Group();
    fg.name = `b2-floor-${fl}`;
    neHallGroup.add(fg);

    const batch = new FloorInstanceBatch();

    // Floor Slab split around East Stairwell Void (x: 18.0..24.1, z: -7.2..-0.4)
    const addB2Slab = (cx: number, cz: number, w: number, d: number) => {
      const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.24, d)), kit.marbleFloorMat);
      m.position.set(cx, floorY - 0.12, cz);
      m.receiveShadow = true;
      fg.add(m);
      shellMeshesForXray.push(m);
    };
    addB2Slab(-3.0, 0, 42.2, 14.6); // Main block (-24.1 .. +18.1)
    addB2Slab(21.1, 3.4, 6.0, 7.6);  // South-East landing (+18.1 .. +24.1, z: -0.4 .. +7.2)

    addFlatFloorZone(ctx.spatial, b2X - 3.0, b2Z, 42.0, 14.4, floorY, 20 + fl);
    addFlatFloorZone(ctx.spatial, b2X + 21.1, b2Z + 3.4, 5.8, 7.4, floorY, 20 + fl);

    // Cornice ledge + sliced Front-Right Wing & East Rotunda exterior volumes for clean cutaway
    const ledge = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(49.2, 0.3, 15.6)), stoneWhiteMat);
    ledge.position.set(0, floorY - 0.15, 0);
    fg.add(ledge);
    shellMeshesForXray.push(ledge);

    const wingSlice = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(13.5, 3.45, 11)), neUpperMat);
    wingSlice.position.set(17.5, floorY + 1.55, 12.2);
    wingSlice.castShadow = true;
    fg.add(wingSlice);
    shellMeshesForXray.push(wingSlice);

    const rotundaSlice = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 3.45, 24, 1, false, 0, Math.PI)),
      neUpperMat
    );
    rotundaSlice.position.set(24.2, floorY + 1.55, 0);
    fg.add(rotundaSlice);
    shellMeshesForXray.push(rotundaSlice);

    // Glazed Main Block Facade Walls
    buildGlazedFacadeWall(fg, ctx, b2X, b2Z, 'x', 7.3, -24.1, 24.1, floorY, wallH, 12, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, b2X, b2Z, 'x', -7.3, -24.1, 24.1, floorY, wallH, 12, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, b2X, b2Z, 'z', -24.1, -7.3, 7.3, floorY, wallH, 3, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(fg, ctx, b2X, b2Z, 'z', 24.1, -7.3, 7.3, floorY, wallH, 3, neUpperMat, shellMeshesForXray);

    buildElevatorFront(fg, ctx, b2X, b2Z, 16.8, floorY, -5.8, wallH);
    if (fl < 4) {
      buildStairFlightAndShaft(fg, ctx, kit, b2X, b2Z, fl, floorY, floorY + 3.45, 18.2, 23.8, -7.1, -0.6);
    } else {
      addIndoorBox(fg, ctx, b2X, b2Z, 18.0, floorY + 0.55, -3.85, 0.16, 1.1, 6.3, ctx.darkIronMat, true);
    }

    if (fl === 2 || fl === 3) {
      for (let lx = -20; lx <= 16; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.16, 0.3);
      }

      addIndoorBox(fg, ctx, b2X, b2Z, -6.0, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, 6.0, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, 15.3, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, -2.0, midY, 4.3, 0.18, wallH, 5.6, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, 17.8, midY, 4.3, 0.18, wallH, 5.6, kit.plasterWallMat);

      const nRooms = fl === 2
        ? [
            { xs: -23.8, xe: -6.0, dx: -15.0, num: '201', ru: 'Деканат ФТИиБ', tj: 'Деканати ФТИваБ', mode: 'office' as const },
            { xs: -6.0, xe: 6.0, dx: 0.0, num: '202', ru: 'Аудитория бухучёта 202', tj: 'Синфхонаи баҳисобгирӣ 202', mode: 'lecture' as const },
            { xs: 6.0, xe: 15.3, dx: 10.6, num: '203', ru: 'Кафедра финансов', tj: 'Кафедраи молия', mode: 'office' as const },
          ]
        : [
            { xs: -23.8, xe: -6.0, dx: -15.0, num: '312', ru: 'Кафедра таджикского языка', tj: 'Кафедраи забони тоҷикӣ', mode: 'office' as const },
            { xs: -6.0, xe: 6.0, dx: 0.0, num: '302', ru: 'Лекционная ауд. 302', tj: 'Толори лексионии 302', mode: 'lecture' as const },
            { xs: 6.0, xe: 15.3, dx: 10.6, num: '303', ru: 'Кафедра политологии', tj: 'Кафедраи сиёсатшиносӣ', mode: 'office' as const },
          ];

      for (const r of nRooms) {
        addRoomFrontWallWithDoor(fg, ctx, kit, b2X, b2Z, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f${fl}_${r.num}`, buildingId: 'northeast_main_hall', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `2-й корпус · ${fl} этаж`,
          departmentTj: `Бинои 2-юм · Ошёнаи ${fl}`,
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      for (const r of [
        { xs: -23.8, xe: -2.0, dx: -12.8, num: `${fl}04`, ru: `Поточная аудитория ${fl}04`, tj: `Толори лексионии ${fl}04` },
        { xs: -2.0, xe: 17.8, dx: 7.8, num: `${fl}05`, ru: `Семинарская ауд. ${fl}05`, tj: `Синфхонаи семинарии ${fl}05` },
      ]) {
        addRoomFrontWallWithDoor(fg, ctx, kit, b2X, b2Z, 1.5, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f${fl}_${r.num}`, buildingId: 'northeast_main_hall', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `2-й корпус · ${fl} этаж`,
          departmentTj: `Бинои 2-юм · Ошёнаи ${fl}`,
          statusMode: 'lecture', faceSouth: false,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      populateOfficeRoom(batch, ctx, b2X, b2Z, -15.0, -4.1, 16.0, floorY, 2, true);
      populateClassroom(batch, fg, ctx, kit, b2X, b2Z, 0.0, -4.1, 10.5, floorY, true);
      populateOfficeRoom(batch, ctx, b2X, b2Z, 10.6, -4.1, 8.2, floorY, 2, false);
      populateClassroom(batch, fg, ctx, kit, b2X, b2Z, -12.8, 4.3, 18.0, floorY, false);
      populateClassroom(batch, fg, ctx, kit, b2X, b2Z, 7.8, 4.3, 17.5, floorY, false);

      indoorCharacters.push(
        createIndoorCharacter(ctx, -15.0, floorY, -5.5, 0, true, 0x0f766e),
        createIndoorCharacter(ctx, 10.6, floorY, -5.5, 0, true, 0x991b1b),
        createIndoorCharacter(ctx, -2.5, floorY, 0.2, Math.PI * 0.5, false, 0x1d4ed8)
      );
    } else {
      // 4TH FLOOR OF 2ND BUILDING: TWO COMPUTER LABS (Лаб. №1 & Лаб. №2) + ЛАБОРАНТСКАЯ BETWEEN THEM
      // Bright South Gallery Corridor (z: +2.0 .. +7.1)
      for (let lx = -20; lx <= 16; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.16, 4.5);
      }

      // Dividing walls between Lab 1 (-23.8..-3.6), Lab Assistant (-3.6..+2.8), Lab 2 (+2.8..+17.6)
      addIndoorBox(fg, ctx, b2X, b2Z, -3.6, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, 2.8, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat);
      addIndoorBox(fg, ctx, b2X, b2Z, 17.6, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat);

      const labs = [
        { xs: -23.8, xe: -3.6, dx: -13.5, num: '401 · ЛАБ 1', ru: 'Компьютерный класс №1', tj: 'Синфхонаи компютерии №1', mode: 'lab' as const },
        { xs: -3.6, xe: 2.8, dx: -0.4, num: '402 · ЛАБ', ru: 'Лаборантская (IT-поддержка)', tj: 'Лаборантхона (Дастгирии IT)', mode: 'office' as const },
        { xs: 2.8, xe: 17.6, dx: 10.2, num: '403 · ЛАБ 2', ru: 'Компьютерный класс №2', tj: 'Синфхонаи компютерии №2', mode: 'lab' as const },
      ];
      for (const r of labs) {
        addRoomFrontWallWithDoor(fg, ctx, kit, b2X, b2Z, 2.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f4_${r.num.slice(0, 3)}`, buildingId: 'northeast_main_hall', floor: 4, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: '2-й корпус · 4 этаж (IT-блок)',
          departmentTj: 'Бинои 2-юм · Ошёнаи 4 (IT)',
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes);
      }

      // Lab 1 Furnishing (-23.8..-3.6, z: -7.1..+2.0)
      const wb1 = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.1, 1.4, 4.2)), kit.techScreenMat);
      wb1.position.set(-23.5, floorY + 1.8, -2.5);
      fg.add(wb1);
      addIndoorBox(fg, ctx, b2X, b2Z, -5.0, floorY + 1.05, -6.4, 0.9, 2.1, 0.85, serverRackMat, true);
      for (const pcX of [-20.5, -17.0, -13.5, -10.0, -6.5]) {
        batch.addComputerWorkstation(pcX, floorY, -5.9, 0);
        batch.addComputerWorkstation(pcX, floorY, -1.6, Math.PI);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 5.9, 1.7, 0.75, floorY, floorY + 1.1);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 1.6, 1.7, 0.75, floorY, floorY + 1.1);
      }
      batch.addAcUnit(-14.0, floorY + 2.65, -7.0, 0);
      batch.addCeilingLed(-18.0, floorY + 3.16, -3.5);
      batch.addCeilingLed(-10.0, floorY + 3.16, -3.5);

      // Lab Assistant Room (-3.6..+2.8, z: -7.1..+2.0)
      addIndoorBox(fg, ctx, b2X, b2Z, -2.2, floorY + 1.05, -6.4, 0.95, 2.1, 0.85, serverRackMat, true);
      addIndoorBox(fg, ctx, b2X, b2Z, 1.4, floorY + 1.05, -6.4, 0.95, 2.1, 0.85, serverRackMat, true);
      batch.addComputerWorkstation(-0.4, floorY, -2.6, 0);
      addColliderCenter(ctx.spatial, b2X - 0.4, b2Z - 2.6, 1.7, 0.75, floorY, floorY + 1.1);
      batch.addBookshelf(-0.4, floorY, -6.4, 0);
      batch.addCeilingLed(-0.4, floorY + 3.16, -2.5);

      // Lab 2 Furnishing (+2.8..+17.6, z: -7.1..+2.0)
      const wb2 = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.1, 1.4, 4.2)), kit.techScreenMat);
      wb2.position.set(17.3, floorY + 1.8, -2.5);
      fg.add(wb2);
      addIndoorBox(fg, ctx, b2X, b2Z, 4.2, floorY + 1.05, -6.4, 0.9, 2.1, 0.85, serverRackMat, true);
      for (const pcX of [6.5, 10.0, 13.5]) {
        batch.addComputerWorkstation(pcX, floorY, -5.9, 0);
        batch.addComputerWorkstation(pcX, floorY, -1.6, Math.PI);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 5.9, 1.7, 0.75, floorY, floorY + 1.1);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 1.6, 1.7, 0.75, floorY, floorY + 1.1);
      }
      batch.addAcUnit(10.0, floorY + 2.65, -7.0, 0);
      batch.addCeilingLed(7.5, floorY + 3.16, -3.5);
      batch.addCeilingLed(13.5, floorY + 3.16, -3.5);

      indoorCharacters.push(
        createIndoorCharacter(ctx, -17.0, floorY, -5.2, Math.PI, true, 0x1d4ed8),
        createIndoorCharacter(ctx, -10.0, floorY, -5.2, Math.PI, true, 0x0f766e),
        createIndoorCharacter(ctx, -0.4, floorY, -1.9, Math.PI, true, 0x374151),
        createIndoorCharacter(ctx, 10.0, floorY, -5.2, Math.PI, true, 0x991b1b),
        createIndoorCharacter(ctx, 6.5, floorY, 4.6, Math.PI * 0.5, false, 0x1d4ed8)
      );
    }

    batch.flushToGroup(fg, ctx, kit, confFabricMat);
    building2Floors.push({ floor: fl, group: fg });
  }

  // 2nd Building Roof Slice (pitched roof + wing roof + rotunda cap)
  const neMainRoof = new THREE.Mesh(
    ctx.trackGeo(createPitchedRoofGeo(49.8, 16.2, 3.2)),
    rectRoofSlabMat
  );
  neMainRoof.position.set(0, 14.55, 0);
  neMainRoof.castShadow = true;
  building2Roof.add(neMainRoof);
  shellMeshesForXray.push(neMainRoof);

  const wingRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(13.9, 0.35, 11.4)),
    rectRoofSlabMat
  );
  wingRoof.position.set(17.5, 13.95, 12.2);
  building2Roof.add(wingRoof);

  const rotRoof = new THREE.Mesh(
    ctx.trackGeo(new THREE.CylinderGeometry(6.0, 6.0, 0.35, 24, 1, false, 0, Math.PI)),
    rectRoofSlabMat
  );
  rotRoof.position.set(24.2, 13.75, 0);
  building2Roof.add(rotRoof);

  return {
    rectorateFloors,
    rectorateRoof,
    building2Floors,
    building2Roof,
    interactiveDoors,
    doorPlaqueMeshes,
    indoorCharacters,
    shellMeshesForXray,
  };
}
