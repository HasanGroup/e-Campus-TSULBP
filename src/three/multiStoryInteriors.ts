import * as THREE from 'three';
import type { ActiveInteractPrompt, DoorPlaqueInfo } from '../types/campus';
import {
  addColliderCenter,
  addFlatFloorZone,
  addRampFloorZone,
} from './campusCollision';
import type { InteriorBuildContext, SharedInteriorKit } from './interiorBuilders';
import {
  createConferenceScreenTexture,
  createDoorPlaqueTexture,
  createElevatorFloorDisplayTexture,
  createElevatorPanelTexture,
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
  manualState?: 'open' | 'closed' | null;
  pairId?: string;
}

export interface ElevatorDoorSlice {
  floor: number;
  floorY: number;
  leftLeaf: THREE.Mesh;
  rightLeaf: THREE.Mesh;
  closedLeftX: number;
  closedRightX: number;
  openRatio: number;
  indicatorMat: THREE.MeshBasicMaterial;
}

export interface ElevatorShaftRuntime {
  buildingId: string;
  siteX: number;
  doorSiteZ: number;
  cabinCenterZ: number;
  maxFloors: number;
  floorHeights: number[];
  cabinGroup: THREE.Group;
  cabinLedMat: THREE.MeshStandardMaterial;
  floorDisplayMat: THREE.MeshBasicMaterial;
  floorDisplayTextures: Record<'1' | '2' | '3' | '4' | 'ERR', THREE.CanvasTexture>;
  sosGlowMat: THREE.MeshBasicMaterial;
  currentFloor: number;
  targetFloor: number;
  cabinY: number;
  moving: boolean;
  doorHoldTimer: number;
  doors: ElevatorDoorSlice[];
}

export interface ModularFloorSlice {
  floor: number;
  group: THREE.Group;
  shellGroup: THREE.Group;
  interiorGroup: THREE.Group;
}

export interface MultiStoryBuildOutput {
  rectorateFloors: ModularFloorSlice[];
  rectorateRoof: THREE.Group;
  building2Floors: ModularFloorSlice[];
  building2Roof: THREE.Group;
  elevators: ElevatorShaftRuntime[];
  interactiveDoors: InteractiveDoorEntry[];
  doorPlaqueMeshes: THREE.Object3D[];
  interactableMeshes: THREE.Object3D[];
  indoorCharacters: THREE.Group[];
  shellMeshesForXray: THREE.Mesh[];
  wallOcclusionMeshes: THREE.Mesh[];
}

export function tagInteractable(
  obj: THREE.Object3D,
  prompt: ActiveInteractPrompt,
  interactableMeshes: THREE.Object3D[]
): void {
  obj.userData.interactable = prompt;
  interactableMeshes.push(obj);
}

// ============================================================================
// PER-FLOOR INSTANCED MESH FURNITURE COLLECTOR (60 FPS BATCHING)
// ============================================================================
export class FloorInstanceBatch {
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
  private laptopBases: THREE.Matrix4[] = [];
  private laptopScreens: THREE.Matrix4[] = [];
  private notebooks: THREE.Matrix4[] = [];
  private extinguishers: THREE.Matrix4[] = [];
  private extinguisherHeads: THREE.Matrix4[] = [];
  private coolerBodies: THREE.Matrix4[] = [];
  private coolerJugs: THREE.Matrix4[] = [];
  private plantPots: THREE.Matrix4[] = [];
  private plantLeaves: THREE.Matrix4[] = [];
  private wallClocks: THREE.Matrix4[] = [];
  private backpacks: THREE.Matrix4[] = [];
  private backpackFlaps: THREE.Matrix4[] = [];
  private pencilCases: THREE.Matrix4[] = [];
  private projectors: THREE.Matrix4[] = [];
  private powerOutlets: THREE.Matrix4[] = [];
  private trashBins: THREE.Matrix4[] = [];
  private wallSconces: THREE.Matrix4[] = [];
  private windowBlinds: THREE.Matrix4[] = [];
  private chalkTrays: THREE.Matrix4[] = [];
  private powerCables: THREE.Matrix4[] = [];

  private dummy = new THREE.Object3D();

  private push(
    arr: THREE.Matrix4[],
    x: number,
    y: number,
    z: number,
    ry = 0,
    sx = 1,
    sy = 1,
    sz = 1,
    rx = 0
  ) {
    this.dummy.position.set(x, y, z);
    this.dummy.rotation.set(rx, ry, 0);
    this.dummy.scale.set(sx, sy, sz);
    this.dummy.updateMatrix();
    arr.push(this.dummy.matrix.clone());
  }

  addDeskSet(
    cx: number,
    floorY: number,
    cz: number,
    yaw = 0,
    withChair = true,
    twoChairs = false,
    sx = 1,
    sz = 1
  ) {
    this.push(this.deskTops, cx, floorY + 0.74, cz, yaw, sx, 1, sz);
    this.push(this.deskFrames, cx, floorY + 0.36, cz, yaw, sx, 1, sz);
    if (!withChair) return;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const offsets = twoChairs ? [-0.46 * sx, 0.46 * sx] : [0];
    for (const ox of offsets) {
      const chZ = 0.62 * sz;
      const csx = cx + ox * cos + chZ * sin;
      const csz = cz - ox * sin + chZ * cos;
      this.push(this.chairSeats, csx, floorY + 0.44, csz, yaw);
      const bx = cx + ox * cos + (chZ + 0.21) * sin;
      const bz = cz - ox * sin + (chZ + 0.21) * cos;
      this.push(this.chairBacks, bx, floorY + 0.67, bz, yaw);
    }
  }

  addChair(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.chairSeats, cx, floorY + 0.44, cz, yaw);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.push(this.chairBacks, cx + 0.21 * sin, floorY + 0.67, cz + 0.21 * cos, yaw);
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
    const cbX = cx + 0.36 * cos - 0.18 * sin;
    const cbZ = cz - 0.36 * sin - 0.18 * cos;
    this.push(this.powerCables, cbX, floorY + 0.56, cbZ, yaw);
  }

  addMonitor(cx: number, y: number, cz: number, yaw = 0, sx = 1, sy = 1) {
    this.push(this.monitors, cx, y, cz, yaw, sx, sy, 1);
  }

  addLaptop(cx: number, deskTopY: number, cz: number, yaw = 0) {
    this.push(this.laptopBases, cx, deskTopY + 0.014, cz, yaw);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.push(
      this.laptopScreens,
      cx - 0.13 * sin,
      deskTopY + 0.13,
      cz - 0.13 * cos,
      yaw,
      1,
      1,
      1,
      -0.32
    );
  }

  addNotebook(cx: number, deskTopY: number, cz: number, yaw = 0) {
    this.push(this.notebooks, cx, deskTopY + 0.012, cz, yaw);
  }

  addExtinguisher(cx: number, floorY: number, cz: number) {
    this.push(this.extinguishers, cx, floorY + 0.3, cz, 0);
    this.push(this.extinguisherHeads, cx, floorY + 0.64, cz, 0);
  }

  addWaterCooler(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.coolerBodies, cx, floorY + 0.48, cz, yaw);
    this.push(this.coolerJugs, cx, floorY + 1.15, cz, yaw);
  }

  addPlantPot(cx: number, floorY: number, cz: number, scale = 1) {
    this.push(this.plantPots, cx, floorY + 0.22 * scale, cz, 0, scale, scale, scale);
    this.push(this.plantLeaves, cx, floorY + 0.62 * scale, cz, 0, scale, scale * 1.15, scale);
  }

  addWallClock(cx: number, wallY: number, cz: number, yaw = 0) {
    this.push(this.wallClocks, cx, wallY, cz, yaw, 1, 1, 1, Math.PI * 0.5);
  }

  addConfSeat(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.confSeats, cx, floorY + 0.45, cz, yaw);
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    this.push(this.confBacks, cx - 0.22 * sin, floorY + 0.74, cz - 0.22 * cos, yaw);
  }

  addBookshelf(cx: number, floorY: number, cz: number, yaw = 0, sx = 1, sy = 1, sz = 1) {
    this.push(this.bookshelves, cx, floorY + 1.05 * sy, cz, yaw, sx, sy, sz);
  }

  addCeilingLed(cx: number, ceilY: number, cz: number, yaw = 0, sx = 1, sz = 1) {
    this.push(this.ceilingLeds, cx, ceilY, cz, yaw, sx, sz, 1, Math.PI * 0.5);
  }

  addAcUnit(cx: number, wallY: number, cz: number, yaw = 0) {
    this.push(this.acUnits, cx, wallY, cz, yaw);
  }

  addBackpack(cx: number, floorY: number, cz: number, yaw = 0) {
    this.push(this.backpacks, cx, floorY + 0.19, cz, yaw);
    this.push(this.backpackFlaps, cx, floorY + 0.34, cz, yaw);
  }

  addPencilCase(cx: number, deskTopY: number, cz: number, yaw = 0) {
    this.push(this.pencilCases, cx, deskTopY + 0.016, cz, yaw);
  }

  addProjector(cx: number, ceilY: number, cz: number, yaw = 0) {
    this.push(this.projectors, cx, ceilY - 0.16, cz, yaw);
  }

  addPowerOutlet(cx: number, wallY: number, cz: number, yaw = 0, withCable = true) {
    this.push(this.powerOutlets, cx, wallY, cz, yaw);
    if (withCable) {
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      this.push(this.powerCables, cx - 0.02 * cos + 0.03 * sin, wallY - 0.21, cz + 0.02 * sin + 0.03 * cos, yaw);
    }
  }

  addTrashBin(cx: number, floorY: number, cz: number) {
    this.push(this.trashBins, cx, floorY + 0.2, cz, 0);
  }

  addWallSconce(cx: number, wallY: number, cz: number, yaw = 0) {
    this.push(this.wallSconces, cx, wallY, cz, yaw);
  }

  addWindowBlind(cx: number, winTopY: number, cz: number, yaw = 0, sx = 1) {
    this.push(this.windowBlinds, cx, winTopY, cz, yaw, sx, 1, 1);
  }

  addChalkTray(cx: number, wbBottomY: number, cz: number, yaw = 0, sx = 1) {
    this.push(this.chalkTrays, cx, wbBottomY, cz, yaw, sx, 1, 1);
  }

  flushToGroup(
    targetGroup: THREE.Group,
    ctx: InteriorBuildContext,
    kit: SharedInteriorKit,
    confFabricMat?: THREE.Material
  ) {
    const emit = (
      matrices: THREE.Matrix4[],
      geoFactory: () => THREE.BufferGeometry,
      mat: THREE.Material
    ) => {
      if (matrices.length === 0) return;
      const geo = ctx.trackGeo(geoFactory());
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      for (let i = 0; i < matrices.length; i++) {
        inst.setMatrixAt(i, matrices[i]);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.castShadow = false;
      inst.receiveShadow = true;
      inst.frustumCulled = true;
      inst.computeBoundingSphere();
      targetGroup.add(inst);
    };

    emit(this.deskTops, () => new THREE.BoxGeometry(1.72, 0.07, 0.72), kit.woodMat);
    emit(this.deskFrames, () => new THREE.BoxGeometry(1.52, 0.7, 0.56), ctx.darkIronMat);
    emit(this.chairSeats, () => new THREE.BoxGeometry(0.46, 0.07, 0.44), kit.chairFabricMat);
    emit(this.chairBacks, () => new THREE.BoxGeometry(0.46, 0.42, 0.06), kit.chairFabricMat);
    emit(this.monitors, () => new THREE.BoxGeometry(0.56, 0.36, 0.05), kit.techScreenMat);
    emit(this.pcTowers, () => new THREE.BoxGeometry(0.2, 0.44, 0.42), ctx.darkIronMat);
    if (confFabricMat) {
      emit(this.confSeats, () => new THREE.BoxGeometry(0.56, 0.1, 0.52), confFabricMat);
      emit(this.confBacks, () => new THREE.BoxGeometry(0.56, 0.54, 0.09), confFabricMat);
    }
    emit(this.bookshelves, () => new THREE.BoxGeometry(2.0, 2.05, 0.46), kit.bookshelfMat);
    emit(this.ceilingLeds, () => new THREE.PlaneGeometry(2.2, 0.85), kit.ceilingLightMat);
    emit(this.acUnits, () => new THREE.BoxGeometry(1.15, 0.32, 0.24), ctx.stoneWhiteMat);
    emit(this.laptopBases, () => new THREE.BoxGeometry(0.36, 0.024, 0.26), ctx.darkIronMat);
    emit(this.laptopScreens, () => new THREE.BoxGeometry(0.35, 0.23, 0.018), kit.techScreenMat);
    emit(this.notebooks, () => new THREE.BoxGeometry(0.28, 0.02, 0.21), kit.propPaperMat);
    emit(this.extinguishers, () => new THREE.CylinderGeometry(0.11, 0.11, 0.58, 10), kit.propRedMat);
    emit(this.extinguisherHeads, () => new THREE.CylinderGeometry(0.04, 0.07, 0.1, 8), ctx.darkIronMat);
    emit(this.coolerBodies, () => new THREE.BoxGeometry(0.38, 0.96, 0.38), ctx.stoneWhiteMat);
    emit(this.coolerJugs, () => new THREE.CylinderGeometry(0.14, 0.15, 0.42, 10), kit.propJugMat);
    emit(this.plantPots, () => new THREE.CylinderGeometry(0.22, 0.16, 0.44, 10), kit.propPotMat);
    emit(this.plantLeaves, () => new THREE.SphereGeometry(0.34, 8, 8), kit.propFoliageMat);
    emit(this.wallClocks, () => new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), ctx.stoneWhiteMat);
    emit(this.backpacks, () => new THREE.BoxGeometry(0.28, 0.36, 0.18), kit.chairFabricMat);
    emit(this.backpackFlaps, () => new THREE.BoxGeometry(0.26, 0.09, 0.19), kit.darkWoodMat);
    emit(this.pencilCases, () => new THREE.BoxGeometry(0.18, 0.025, 0.06), ctx.darkIronMat);
    emit(this.projectors, () => new THREE.BoxGeometry(0.36, 0.14, 0.32), ctx.stoneWhiteMat);
    emit(this.powerOutlets, () => new THREE.BoxGeometry(0.16, 0.1, 0.03), ctx.stoneWhiteMat);
    emit(this.trashBins, () => new THREE.CylinderGeometry(0.16, 0.13, 0.4, 10), ctx.darkIronMat);
    emit(this.wallSconces, () => new THREE.BoxGeometry(0.42, 0.1, 0.12), kit.ceilingLightMat);
    emit(this.windowBlinds, () => new THREE.BoxGeometry(1.9, 0.24, 0.1), ctx.stoneWhiteMat);
    emit(this.chalkTrays, () => new THREE.BoxGeometry(2.8, 0.05, 0.12), ctx.stoneWhiteMat);
    emit(this.powerCables, () => new THREE.CylinderGeometry(0.013, 0.013, 0.44, 6), ctx.darkIronMat);
  }
}

// ============================================================================
// SHARED GEOMETRY & INDOOR CHARACTERS (NO DYNAMIC SHADOWS ON PROPS)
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
  collide = true,
  castShadow = false,
  occlusionMeshes?: THREE.Mesh[]
): THREE.Mesh {
  const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(cx, cy, cz);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  m.frustumCulled = true;
  group.add(m);
  if (collide) {
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + cz, w, d, cy - h * 0.5, cy + h * 0.5);
  }
  if (occlusionMeshes) {
    occlusionMeshes.push(m);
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
  torso.castShadow = false;
  g.add(torso);

  const head = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.135, 10, 10)), skinMat);
  head.position.set(0, seated ? 1.24 : 1.48, 0);
  head.castShadow = false;
  g.add(head);

  const hair = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.142, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, seated ? 1.26 : 1.5, 0);
  hair.castShadow = false;
  g.add(hair);

  if (seated) {
    for (const lx of [-0.1, 0.1]) {
      const thigh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.13, 0.13, 0.38)), pantsMat);
      thigh.position.set(lx, 0.52, 0.14);
      thigh.castShadow = false;
      g.add(thigh);
      const calf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.12, 0.42, 0.13)), pantsMat);
      calf.position.set(lx, 0.24, 0.3);
      calf.castShadow = false;
      g.add(calf);
    }
  } else {
    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.13, 0.76, 0.15)), pantsMat);
      leg.position.set(lx, 0.38, 0);
      leg.castShadow = false;
      g.add(leg);
    }
  }

  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.11, 0.48, 0.11)), coatMat);
    arm.position.set(ax, seated ? 0.82 : 1.06, seated ? 0.08 : 0);
    if (seated) arm.rotation.x = -0.5;
    arm.castShadow = false;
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

  const addBeam = (cy: number, h: number, mat: THREE.Material, col = true) => {
    const w = axis === 'x' ? length : thickness;
    const d = axis === 'x' ? thickness : length;
    const cx = axis === 'x' ? centerSpan : fixedCoord;
    const cz = axis === 'x' ? fixedCoord : centerSpan;
    const m = addIndoorBox(group, ctx, siteX, siteZ, cx, cy, cz, w, h, d, mat, col, true, shellMeshes);
    void m;
  };

  addBeam(floorY + sillH * 0.5, sillH, exteriorMat, true);
  addBeam(floorY + wallH - lintelH * 0.5, lintelH, exteriorMat, false);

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
    addIndoorBox(group, ctx, siteX, siteZ, cx, winMidY, cz, w, winH, d, exteriorMat, false, false, shellMeshes);

    if (i < bays) {
      const pCenter = pos + bayW * 0.5;
      const gw = axis === 'x' ? paneW : 0.08;
      const gd = axis === 'x' ? 0.08 : paneW;
      const gx = axis === 'x' ? pCenter : fixedCoord;
      const gz = axis === 'x' ? fixedCoord : pCenter;
      const pane = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(gw, winH, gd)), ctx.glassCyanMat);
      pane.position.set(gx, winMidY, gz);
      pane.castShadow = false;
      pane.frustumCulled = true;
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
// WALKABLE MULTI-STORY STAIRWELL (GAP-FREE CONTINUOUS RAMPS & LANDINGS)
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
  const zLandingMax = bayMinZ + 2.05;
  const zRunMin = zLandingMax - 0.1;
  const zRunMax = bayMaxZ + 0.15;
  const runLen = zRunMax - zRunMin;
  const halfRise = yMid - yStart;
  const laneW = (bayMaxX - bayMinX) * 0.44;
  const westLaneX = bayMinX + laneW * 0.5 + 0.12;
  const eastLaneX = bayMaxX - laneW * 0.5 - 0.12;

  // Steps on West flight (South -> North, rising yStart -> yMid) — visual only, no castShadow
  const stepCount = 10;
  for (let s = 0; s < stepCount; s++) {
    const t = (s + 0.5) / stepCount;
    const sy = yStart + halfRise * t;
    const sz = zRunMax - runLen * t;
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(laneW, 0.24, runLen / stepCount + 0.08)),
      ctx.stoneWhiteMat
    );
    step.position.set(westLaneX, sy - 0.1, sz);
    step.castShadow = false;
    step.receiveShadow = true;
    step.frustumCulled = true;
    floorGroup.add(step);
  }

  // Mid-landing platform
  const midPlat = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(bayMaxX - bayMinX + 0.2, 0.22, zLandingMax - zLandingMin + 0.2)),
    kit.marbleFloorMat
  );
  midPlat.position.set(midX, yMid - 0.11, (zLandingMin + zLandingMax) * 0.5);
  midPlat.castShadow = false;
  midPlat.receiveShadow = true;
  midPlat.frustumCulled = true;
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
    step.castShadow = false;
    step.receiveShadow = true;
    step.frustumCulled = true;
    floorGroup.add(step);
  }

  // Center handrail divider
  const rail = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.9, runLen)),
    ctx.darkIronMat
  );
  rail.position.set(midX, yMid + 0.35, (zRunMin + zRunMax) * 0.5);
  rail.castShadow = false;
  floorGroup.add(rail);
  addColliderCenter(
    ctx.spatial,
    siteX + midX,
    siteZ + (zRunMin + zRunMax) * 0.5 - 0.15,
    0.2,
    runLen - 0.3,
    yStart,
    yEnd
  );

  // Gap-free walkable inclined ramps & landing aprons
  // 1) Bottom West apron bridging seamlessly onto the lower floor slab
  addFlatFloorZone(
    ctx.spatial,
    siteX + (bayMinX + midX) * 0.5 - 0.2,
    siteZ + bayMaxZ + 0.4,
    midX - bayMinX + 0.8,
    1.1,
    yStart,
    35 + floor
  );
  // 2) West inclined ramp (South -> North, rising yStart -> yMid)
  addRampFloorZone(
    ctx.spatial,
    siteX + bayMinX - 0.35,
    siteX + midX - 0.1,
    siteZ + zRunMin - 0.2,
    siteZ + zRunMax + 0.2,
    yMid,
    yStart,
    'z',
    40 + floor
  );
  // 3) Mid-landing zone
  addFlatFloorZone(
    ctx.spatial,
    siteX + midX,
    siteZ + (zLandingMin + zLandingMax) * 0.5,
    bayMaxX - bayMinX + 0.6,
    zLandingMax - zLandingMin + 0.6,
    yMid,
    43 + floor
  );
  // 4) East inclined ramp (North -> South, rising yMid -> yEnd)
  addRampFloorZone(
    ctx.spatial,
    siteX + midX + 0.1,
    siteX + bayMaxX + 0.35,
    siteZ + zRunMin - 0.2,
    siteZ + zRunMax + 0.2,
    yMid,
    yEnd,
    'z',
    40 + floor
  );
  // 5) Top East apron bridging seamlessly onto the upper floor slab (z = bayMaxZ + 0.4)
  addFlatFloorZone(
    ctx.spatial,
    siteX + (midX + bayMaxX) * 0.5 + 0.1,
    siteZ + bayMaxZ + 0.4,
    bayMaxX - midX + 0.6,
    1.1,
    yEnd,
    36 + floor
  );
}

// ============================================================================
// INTERACTIVE WORKING ELEVATOR SHAFT & MOVING 3D CABIN
// ============================================================================
function buildElevatorShaftSlice(
  floorGroup: THREE.Group,
  ctx: InteriorBuildContext,
  siteX: number,
  siteZ: number,
  buildingId: string,
  floor: number,
  maxFloors: number,
  cx: number,
  floorY: number,
  cz: number,
  wallH: number,
  doorSlices: ElevatorDoorSlice[],
  interactableMeshes: THREE.Object3D[]
) {
  // Shaft housing back & side walls (open inside so cabin rides smoothly)
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx, floorY + wallH * 0.5, cz - 1.12, 2.5, wallH, 0.2, ctx.stoneWhiteMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx - 1.16, floorY + wallH * 0.5, cz - 0.1, 0.2, wallH, 2.1, ctx.stoneWhiteMat, true);
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx + 1.16, floorY + wallH * 0.5, cz - 0.1, 0.2, wallH, 2.1, ctx.stoneWhiteMat, true);

  // Header transom above sliding doorway
  addIndoorBox(floorGroup, ctx, siteX, siteZ, cx, floorY + 2.68, cz + 0.88, 2.15, 0.86, 0.16, ctx.stoneWhiteMat, false);

  // Sliding metallic elevator doors facing South (no static collider; controlled dynamically by elevator state!)
  const doorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.82 })
  );
  const closedLeftX = cx - 0.42;
  const closedRightX = cx + 0.42;
  const leftLeaf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.82, 2.26, 0.08)), doorMat);
  leftLeaf.position.set(closedLeftX, floorY + 1.13, cz + 0.88);
  leftLeaf.castShadow = false;
  leftLeaf.frustumCulled = true;
  floorGroup.add(leftLeaf);

  const rightLeaf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.82, 2.26, 0.08)), doorMat);
  rightLeaf.position.set(closedRightX, floorY + 1.13, cz + 0.88);
  rightLeaf.castShadow = false;
  rightLeaf.frustumCulled = true;
  floorGroup.add(rightLeaf);

  // Glowing floor indicator above lift
  const indicatorMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  const ind = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.06)), indicatorMat);
  ind.position.set(cx, floorY + 2.42, cz + 0.96);
  floorGroup.add(ind);

  // Call button panel outside shaft on left jamb
  const callPanel = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.22, 0.42, 0.08)),
    ctx.darkIronMat
  );
  callPanel.position.set(cx - 1.0, floorY + 1.32, cz + 0.98);
  floorGroup.add(callPanel);

  const callButtonGlow = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.16, 0.03)),
    indicatorMat
  );
  callButtonGlow.position.set(cx - 1.0, floorY + 1.32, cz + 1.03);
  floorGroup.add(callButtonGlow);

  const prompt: ActiveInteractPrompt = {
    id: `elev_call_${buildingId}_f${floor}`,
    kind: 'elevator',
    labelRu: `Выбрать этаж лифта (1–${maxFloors})`,
    labelTj: `Интихоби ошёнаи лифт (1–${maxFloors})`,
    subRu: `${floor} этаж · Нажмите E`,
    subTj: `Ошёнаи ${floor} · E-ро пахш кунед`,
    buildingId,
    floor,
    elevatorBuildingId: buildingId,
  };
  tagInteractable(callPanel, prompt, interactableMeshes);
  tagInteractable(leftLeaf, prompt, interactableMeshes);
  tagInteractable(rightLeaf, prompt, interactableMeshes);

  doorSlices.push({
    floor,
    floorY,
    leftLeaf,
    rightLeaf,
    closedLeftX,
    closedRightX,
    openRatio: floor === 1 ? 1 : 0,
    indicatorMat,
  });
}

interface ElevatorCabinBuildResult {
  cabin: THREE.Group;
  cabinLedMat: THREE.MeshStandardMaterial;
  floorDisplayMat: THREE.MeshBasicMaterial;
  floorDisplayTextures: Record<'1' | '2' | '3' | '4' | 'ERR', THREE.CanvasTexture>;
  sosGlowMat: THREE.MeshBasicMaterial;
}

function createElevatorCabinGroup(
  parentBuildingGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  buildingId: string,
  maxFloors: number,
  cx: number,
  cz: number,
  floor1Y: number,
  interactableMeshes: THREE.Object3D[]
): ElevatorCabinBuildResult {
  const cabin = new THREE.Group();
  cabin.name = `${buildingId}-elevator-cabin`;
  cabin.position.set(cx, floor1Y, cz - 0.12);

  const cabinWallMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.68 })
  );
  const brushedSteelMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 })
  );

  // Floor & ceiling
  const floorDeck = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.04, 0.14, 1.84)), kit.darkWoodMat);
  floorDeck.position.set(0, -0.05, 0);
  floorDeck.receiveShadow = true;
  cabin.add(floorDeck);

  const ceilingDeck = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.04, 0.12, 1.84)), cabinWallMat);
  ceilingDeck.position.set(0, 2.34, 0);
  cabin.add(ceilingDeck);

  const cabinLedMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.95,
      roughness: 0.2,
    })
  );
  const cabinLed = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(1.3, 1.0)), cabinLedMat);
  cabinLed.rotation.x = Math.PI * 0.5;
  cabinLed.position.set(0, 2.26, 0);
  cabin.add(cabinLed);

  // Back + Side cabin walls
  const backW = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.04, 2.32, 0.08)), cabinWallMat);
  backW.position.set(0, 1.16, -0.88);
  cabin.add(backW);

  const mirrorFrame = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.28, 1.18, 0.025)), brushedSteelMat);
  mirrorFrame.position.set(0, 1.4, -0.832);
  cabin.add(mirrorFrame);

  const mirror = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.2, 1.1, 0.03)), ctx.glassCyanMat);
  mirror.position.set(0, 1.4, -0.82);
  cabin.add(mirror);

  for (const sx of [-0.98, 0.98]) {
    const sideW = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.08, 2.32, 1.82)), cabinWallMat);
    sideW.position.set(sx, 1.16, 0);
    cabin.add(sideW);
  }

  // Brushed stainless-steel handrails (поручни) along back and side walls
  const backRail = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 1.72, 8)), brushedSteelMat);
  backRail.rotation.z = Math.PI * 0.5;
  backRail.position.set(0, 0.94, -0.78);
  cabin.add(backRail);

  for (const rx of [-0.88, 0.88]) {
    const sideRail = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1.38, 8)), brushedSteelMat);
    sideRail.rotation.x = Math.PI * 0.5;
    sideRail.position.set(rx, 0.94, -0.1);
    cabin.add(sideRail);
  }

  // Interior Cabin Floor Selector Panel with detailed button texture & glowing red SOS dot
  const panelTex = createElevatorPanelTexture(ctx.registry, ctx.maxAnisotropy);
  const panel = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.62, 0.3)), ctx.darkIronMat);
  panel.position.set(-0.91, 1.25, 0.55);
  cabin.add(panel);

  const panelFace = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.24, 0.54)),
    ctx.trackMat(
      new THREE.MeshStandardMaterial({
        map: panelTex,
        emissiveMap: panelTex,
        emissive: new THREE.Color(0x93c5fd),
        emissiveIntensity: 0.42,
        roughness: 0.3,
      })
    )
  );
  panelFace.rotation.y = Math.PI * 0.5;
  panelFace.position.set(-0.868, 1.25, 0.55);
  cabin.add(panelFace);

  const sosGlowMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  const sosDot = new THREE.Mesh(ctx.trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), sosGlowMat);
  sosDot.position.set(-0.86, 1.07, 0.51);
  cabin.add(sosDot);

  // Live Digital Floor Readout above the West button panel + over doorway transom
  const floorDisplayTextures: Record<'1' | '2' | '3' | '4' | 'ERR', THREE.CanvasTexture> = {
    '1': createElevatorFloorDisplayTexture(ctx.registry, ctx.maxAnisotropy, '1', false),
    '2': createElevatorFloorDisplayTexture(ctx.registry, ctx.maxAnisotropy, '2', false),
    '3': createElevatorFloorDisplayTexture(ctx.registry, ctx.maxAnisotropy, '3', false),
    '4': createElevatorFloorDisplayTexture(ctx.registry, ctx.maxAnisotropy, '4', false),
    ERR: createElevatorFloorDisplayTexture(ctx.registry, ctx.maxAnisotropy, '!', true),
  };
  const floorDisplayMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({ map: floorDisplayTextures['1'] })
  );

  const sideReadoutFrame = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.04, 0.22, 0.32)), ctx.darkIronMat);
  sideReadoutFrame.position.set(-0.92, 1.72, 0.55);
  cabin.add(sideReadoutFrame);

  const sideReadoutFace = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.28, 0.18)), floorDisplayMat);
  sideReadoutFace.rotation.y = Math.PI * 0.5;
  sideReadoutFace.position.set(-0.895, 1.72, 0.55);
  cabin.add(sideReadoutFace);

  const frontReadoutFace = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(0.36, 0.2)), floorDisplayMat);
  frontReadoutFace.rotation.y = Math.PI;
  frontReadoutFace.position.set(0, 2.08, 0.84);
  cabin.add(frontReadoutFace);

  tagInteractable(
    panel,
    {
      id: `elev_cabin_${buildingId}`,
      kind: 'elevator',
      labelRu: `Выбрать этаж (1–${maxFloors})`,
      labelTj: `Интихоби ошёна (1–${maxFloors})`,
      subRu: 'Лифт · Нажмите E',
      subTj: 'Лифт · E-ро пахш кунед',
      buildingId,
      elevatorBuildingId: buildingId,
    },
    interactableMeshes
  );

  parentBuildingGroup.add(cabin);
  return { cabin, cabinLedMat, floorDisplayMat, floorDisplayTextures, sosGlowMat };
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
  doorPlaqueMeshes: THREE.Object3D[],
  interactableMeshes: THREE.Object3D[],
  wallOcclusionMeshes?: THREE.Mesh[]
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
      true,
      false,
      wallOcclusionMeshes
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
      true,
      false,
      wallOcclusionMeshes
    );
  }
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
    false,
    false,
    wallOcclusionMeshes
  );

  // Hinged swinging door leaf (no shadow casting)
  const hingeGroup = new THREE.Group();
  const hingeX = doorX - doorW * 0.5;
  hingeGroup.position.set(hingeX, floorY, wallZ);

  const leafMat = doorInfo.darkDoor ? kit.darkWoodMat : kit.woodMat;
  const leaf = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(doorW - 0.08, doorH - 0.04, 0.07)),
    leafMat
  );
  leaf.position.set((doorW - 0.08) * 0.5, (doorH - 0.04) * 0.5, 0);
  leaf.castShadow = false;
  leaf.frustumCulled = true;
  hingeGroup.add(leaf);

  const glassPane = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.82, 0.09)),
    ctx.glassCyanMat
  );
  glassPane.position.set(doorW * 0.52, 1.48, 0);
  glassPane.castShadow = false;
  hingeGroup.add(glassPane);

  const handle = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.16, 0.04, 0.14)),
    ctx.darkIronMat
  );
  handle.position.set(doorW - 0.24, 1.04, 0);
  handle.castShadow = false;
  hingeGroup.add(handle);

  floorGroup.add(hingeGroup);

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
  plaqueMesh.castShadow = false;
  plaqueMesh.userData.doorPlaque = plaqueData;
  floorGroup.add(plaqueMesh);

  leaf.userData.doorPlaque = plaqueData;
  doorPlaqueMeshes.push(plaqueMesh, leaf);

  tagInteractable(
    leaf,
    {
      id: `interact_${doorInfo.id}`,
      kind: 'door',
      labelRu: 'Открыть / Закрыть дверь',
      labelTj: 'Кушодан / Пӯшидани дар',
      subRu: doorInfo.titleRu,
      subTj: doorInfo.titleTj,
      buildingId: doorInfo.buildingId,
      floor: doorInfo.floor,
      doorId: doorInfo.id,
      roomTitleRu: doorInfo.titleRu,
      roomTitleTj: doorInfo.titleTj,
    },
    interactableMeshes
  );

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
    manualState: null,
  });
}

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
  wb.castShadow = false;
  floorGroup.add(wb);

  const wbYaw = wbNorth ? 0 : Math.PI;
  batch.addChalkTray(cx, floorY + 1.1, wbZ + (wbNorth ? 0.08 : -0.08), wbYaw, 1.0);
  batch.addProjector(cx, floorY + 3.18, cz + (wbNorth ? -0.4 : 0.4), wbYaw);
  batch.addTrashBin(cx - roomW * 0.42, floorY, wbNorth ? wbZ + 0.45 : wbZ - 0.45);
  batch.addPowerOutlet(cx + 0.9, floorY + 0.42, wbZ + (wbNorth ? 0.06 : -0.06), wbYaw);
  const extWinZ = wbNorth ? cz - 3.85 : cz + 3.55;
  batch.addWindowBlind(cx - 2.8, floorY + 2.72, extWinZ, wbYaw, 1.15);
  batch.addWindowBlind(cx + 2.8, floorY + 2.72, extWinZ, wbYaw, 1.15);

  const podZ = wbNorth ? wbZ + 1.25 : wbZ - 1.25;
  batch.addDeskSet(cx + 1.4, floorY, podZ, wbNorth ? Math.PI : 0, true, false);
  batch.addLaptop(cx + 1.4, floorY + 0.78, podZ, wbNorth ? Math.PI : 0);
  addColliderCenter(ctx.spatial, siteX + cx + 1.4, siteZ + podZ, 1.7, 0.75, floorY, floorY + 1.1);

  const cols = roomW >= 14 ? [-4.2, -1.4, 1.4, 4.2] : roomW >= 10 ? [-2.4, 0, 2.4] : [-1.8, 1.8];
  const rowZs = wbNorth ? [cz - 0.6, cz + 1.15] : [cz + 0.6, cz - 1.15];
  const yaw = wbNorth ? 0 : Math.PI;
  let cellIdx = 0;
  for (const rz of rowZs) {
    for (const ox of cols) {
      batch.addDeskSet(cx + ox, floorY, rz, yaw, true, true);
      if (cellIdx % 2 === 0) {
        batch.addLaptop(cx + ox - 0.36, floorY + 0.78, rz, yaw);
        batch.addNotebook(cx + ox + 0.36, floorY + 0.78, rz, yaw);
        batch.addPencilCase(cx + ox + 0.56, floorY + 0.78, rz - 0.08, yaw);
        batch.addBackpack(cx + ox - 0.58, floorY, rz + (wbNorth ? 0.88 : -0.88), yaw);
      } else {
        batch.addNotebook(cx + ox - 0.36, floorY + 0.78, rz, yaw);
        batch.addLaptop(cx + ox + 0.36, floorY + 0.78, rz, yaw);
        batch.addPencilCase(cx + ox - 0.56, floorY + 0.78, rz + 0.08, yaw);
      }
      cellIdx++;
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
  const xs =
    deskCount === 1
      ? [cx]
      : deskCount === 2
        ? [cx - spread * 0.55, cx + spread * 0.55]
        : [cx - spread, cx, cx + spread];
  for (const dx of xs) {
    batch.addComputerWorkstation(dx, floorY, cz - 1.4, 0);
    addColliderCenter(ctx.spatial, siteX + dx, siteZ + cz - 1.4, 1.7, 0.75, floorY, floorY + 1.1);
  }
  batch.addBookshelf(cx - roomW * 0.38, floorY, cz - 2.9, 0);
  if (roomW > 9) {
    batch.addBookshelf(cx + roomW * 0.38, floorY, cz - 2.9, 0);
  }
  batch.addPlantPot(cx - roomW * 0.41, floorY, cz + 2.3, 0.85);
  if (withMeetingTable) {
    batch.addDeskSet(cx, floorY, cz + 1.25, 0, true, true);
    batch.addNotebook(cx - 0.35, floorY + 0.78, cz + 1.25, 0);
    batch.addDeskSet(cx, floorY, cz + 1.95, Math.PI, true, true);
    batch.addNotebook(cx + 0.35, floorY + 0.78, cz + 1.95, Math.PI);
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + cz + 1.6, 1.8, 1.5, floorY, floorY + 1.1);
  }
  batch.addCeilingLed(cx, floorY + 3.16, cz);
}

// ============================================================================
// MAIN EXPORT: BUILD ALL MODULAR UPPER FLOORS, ROOFS, STAIRS, ELEVATORS & DOORS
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
  const interactableMeshes: THREE.Object3D[] = [];
  const indoorCharacters: THREE.Group[] = [];
  const shellMeshesForXray: THREE.Mesh[] = [];
  const wallOcclusionMeshes: THREE.Mesh[] = ctx.extras?.wallOcclusionMeshes ?? [];
  const elevators: ElevatorShaftRuntime[] = [];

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
  // 1. RECTORATE / MAIN BUILDING (-86, 20) — 7 MODULAR FLOORS + ELEVATOR + ROOF
  // =========================================================================
  const rX = -86;
  const rZ = 20;
  const rectorateFloors: ModularFloorSlice[] = [];
  const rectorateRoof = new THREE.Group();
  rectorateRoof.name = 'rectorate-roof-slice';
  rectorateGroup.add(rectorateRoof);

  const rectFloorHeights = [0.9, 4.35, 7.8, 11.25, 14.7, 18.15, 21.6];
  const rectDoorSlices: ElevatorDoorSlice[] = [];
  const rectCabinBuild = createElevatorCabinGroup(
    rectorateGroup,
    ctx,
    kit,
    'rectorate',
    7,
    17.3,
    -7.2,
    0.9,
    interactableMeshes
  );

  // Floor 1 Shell + Interior Split
  const rectF1Group = new THREE.Group();
  rectF1Group.name = 'rectorate-floor-1-extras';
  const rectF1Shell = new THREE.Group();
  const rectF1Interior = new THREE.Group();
  rectF1Group.add(rectF1Shell, rectF1Interior);
  rectorateGroup.add(rectF1Group);

  buildStairFlightAndShaft(rectF1Interior, ctx, kit, rX, rZ, 1, 0.9, 4.35, 18.8, 25.4, -8.5, -1.2);
  buildElevatorShaftSlice(
    rectF1Interior,
    ctx,
    rX,
    rZ,
    'rectorate',
    1,
    7,
    17.3,
    0.9,
    -7.2,
    3.2,
    rectDoorSlices,
    interactableMeshes
  );

  // Detailed Rectorate 1F Security Turnstiles (stainless pedestals + glowing RFID pads + tripod arms)
  const turnstileSteelMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.86 })
  );
  const rfidGreenMat = ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  for (const tx of [18.8, 20.5, 22.2]) {
    addIndoorBox(rectF1Interior, ctx, rX, rZ, tx, 0.9 + 0.48, 5.4, 0.24, 0.96, 1.12, turnstileSteelMat, true);
    const readerPad = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.14, 0.04, 0.16)), rfidGreenMat);
    readerPad.position.set(tx, 0.9 + 0.98, 5.74);
    rectF1Interior.add(readerPad);
    if (tx < 22.0) {
      for (const armAng of [0.35, -0.45]) {
        const arm = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6)), turnstileSteelMat);
        arm.rotation.z = Math.PI * 0.5 + armAng;
        arm.position.set(tx + 0.45, 0.9 + 0.78, 5.4);
        rectF1Interior.add(arm);
      }
    }
  }
  addIndoorBox(rectF1Interior, ctx, rX, rZ, 13.5, 0.9 + 0.55, 7.6, 4.6, 1.1, 0.85, kit.darkWoodMat, true);

  const schedMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.2, 1.9, 0.16)), scheduleStandMat);
  schedMesh.position.set(12.2, 0.9 + 1.4, 2.3);
  schedMesh.castShadow = false;
  rectF1Interior.add(schedMesh);
  addColliderCenter(ctx.spatial, rX + 12.2, rZ + 2.3, 2.2, 0.25, 0.9, 2.8);
  tagInteractable(
    schedMesh,
    {
      id: 'rect_f1_schedule',
      kind: 'schedule',
      labelRu: 'Посмотреть расписание пар',
      labelTj: 'Дидани ҷадвали дарсҳо',
      subRu: 'Электронное табло вестибюля · Нажмите E',
      subTj: 'Таблои электронии вестибюл · E',
      buildingId: 'rectorate',
      floor: 1,
    },
    interactableMeshes
  );

  const f1Rooms: Array<{ doorX: number; num: string; titleRu: string; titleTj: string }> = [
    { doorX: -18.0, num: '101', titleRu: 'Аудитория 101 · Введение в право', titleTj: 'Синфхонаи 101 · Асосҳои ҳуқуқ' },
    { doorX: -6.0, num: '102', titleRu: 'Аудитория 102 · Экономическая теория', titleTj: 'Синфхонаи 102 · Назарияи иқтисодӣ' },
    { doorX: 6.0, num: '103', titleRu: 'Аудитория 103 · История и политика', titleTj: 'Синфхонаи 103 · Таърих ва сиёсат' },
  ];
  for (const r of f1Rooms) {
    addRoomFrontWallWithDoor(
      rectF1Interior,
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
      doorPlaqueMeshes,
      interactableMeshes
    );
  }
  const f1Guard = createIndoorCharacter(ctx, 16.5, 0.9, -0.2, 0, false, 0x1e293b);
  rectF1Interior.add(f1Guard);
  indoorCharacters.push(f1Guard);

  rectorateFloors.push({ floor: 1, group: rectF1Group, shellGroup: rectF1Shell, interiorGroup: rectF1Interior });

  // Upper Floors 2..7 of Main Building
  for (let fl = 2; fl <= 7; fl++) {
    const floorY = rectFloorHeights[fl - 1];
    const wallH = 3.2;
    const midY = floorY + wallH * 0.5;
    const fg = new THREE.Group();
    fg.name = `rectorate-floor-${fl}`;
    const shellGroup = new THREE.Group();
    shellGroup.name = `rectorate-floor-${fl}-shell`;
    const interiorGroup = new THREE.Group();
    interiorGroup.name = `rectorate-floor-${fl}-interior`;
    fg.add(shellGroup, interiorGroup);
    rectorateGroup.add(fg);

    const batch = new FloorInstanceBatch();

    // Floor Slab split cleanly around East Stairwell Void (x: 18.8..25.6, z: -8.6..-1.0)
    const addFloorSlabPart = (cx: number, cz: number, w: number, d: number) => {
      const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.25, d)), kit.marbleFloorMat);
      m.position.set(cx, floorY - 0.125, cz);
      m.receiveShadow = true;
      m.castShadow = false;
      shellGroup.add(m);
      shellMeshesForXray.push(m);
    };
    addFloorSlabPart(-3.5, 0, 44.6, 17.6);
    addFloorSlabPart(22.3, 3.9, 7.0, 9.8);

    addFlatFloorZone(ctx.spatial, rX - 3.5, rZ, 44.6, 17.6, floorY, 20 + fl);
    addFlatFloorZone(ctx.spatial, rX + 22.3, rZ + 3.9, 7.0, 9.8, floorY, 20 + fl);

    const ledge = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(52.8, 0.28, 18.7)), stoneWhiteMat);
    ledge.position.set(0, floorY - 0.14, 0);
    ledge.castShadow = false;
    shellGroup.add(ledge);
    shellMeshesForXray.push(ledge);

    for (let px = -22; px <= 22; px += 8.8) {
      for (const pz of [9.18, -9.18]) {
        const pil = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.76, 3.45, 0.52)), stoneWhiteMat);
        pil.position.set(px, floorY + 1.55, pz);
        pil.castShadow = false;
        shellGroup.add(pil);
      }
    }

    // Glazed Exterior Perimeter Walls (also registered for camera occlusion fading)
    buildGlazedFacadeWall(shellGroup, ctx, rX, rZ, 'x', 8.8, -25.8, 25.8, floorY, wallH, 12, rectUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, rX, rZ, 'x', -8.8, -25.8, 25.8, floorY, wallH, 12, rectUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, rX, rZ, 'z', -25.8, -8.8, 8.8, floorY, wallH, 4, rectSideMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, rX, rZ, 'z', 25.8, -8.8, 8.8, floorY, wallH, 4, rectSideMat, shellMeshesForXray);

    // Interactive Elevator Slice + Stairwell
    buildElevatorShaftSlice(
      interiorGroup,
      ctx,
      rX,
      rZ,
      'rectorate',
      fl,
      7,
      17.3,
      floorY,
      -7.2,
      wallH,
      rectDoorSlices,
      interactableMeshes
    );
    if (fl < 7) {
      buildStairFlightAndShaft(interiorGroup, ctx, kit, rX, rZ, fl, floorY, floorY + 3.45, 18.8, 25.4, -8.5, -1.2);
    } else {
      addIndoorBox(interiorGroup, ctx, rX, rZ, 18.7, floorY + 0.55, -4.8, 0.16, 1.1, 7.4, ctx.darkIronMat, true);
    }

    if (fl !== 6) {
      for (let lx = -21; lx <= 19; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.18, 0.3);
      }
    }

    if (fl === 2) {
      addIndoorBox(interiorGroup, ctx, rX, rZ, -8.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 4.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, -8.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 6.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);

      const f2North = [
        { xs: -25.4, xe: -8.0, dx: -16.5, num: '201', ru: 'Кабинет Ректора', tj: 'Утоқи Ректор', depRu: 'Ректорат ДДҲБСТ', depTj: 'Раёсати ДДҲБСТ' },
        { xs: -8.0, xe: 4.0, dx: -2.0, num: '202', ru: 'Приёмная ректора', tj: 'Қабулгоҳи ректор', depRu: 'Ректорат · 2 этаж', depTj: 'Раёсат · Ошёнаи 2' },
        { xs: 4.0, xe: 15.8, dx: 9.8, num: '203', ru: 'Кабинет проректора', tj: 'Утоқи ноиби ректор', depRu: 'Ректорат · 2 этаж', depTj: 'Раёсат · Ошёнаи 2' },
      ];
      for (const r of f2North) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f2_${r.num}`, buildingId: 'rectorate', floor: 2, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: 'office', faceSouth: true, darkDoor: true,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      const f2South = [
        { xs: -25.4, xe: -8.0, dx: -16.5, num: '204', ru: 'Бухгалтерия', tj: 'Муҳосибот', depRu: 'Финансовый отдел', depTj: 'Шӯъбаи молия' },
        { xs: -8.0, xe: 6.0, dx: -1.0, num: '205', ru: 'Отдел кадров', tj: 'Шӯъбаи кадрҳо', depRu: 'Администрация', depTj: 'Маъмурият' },
        { xs: 6.0, xe: 18.8, dx: 12.4, num: '206', ru: 'Зал Учёного совета', tj: 'Толори Шӯрои олимон', depRu: 'Ректорат · Переговорная', depTj: 'Раёсат · Машваратгоҳ' },
      ];
      for (const r of f2South) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f2_${r.num}`, buildingId: 'rectorate', floor: 2, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: 'office', faceSouth: false, darkDoor: true,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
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
      for (const c of indoorCharacters.slice(-3)) interiorGroup.add(c);
    } else if (fl === 3) {
      addIndoorBox(interiorGroup, ctx, rX, rZ, 0, midY, -4.8, 0.24, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 0, midY, 5.1, 0.24, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, -12.5, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, -10.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);

      const f3North = [
        { xs: -25.4, xe: -12.5, dx: -19.0, num: '301', ru: 'Юридический отдел', tj: 'Шӯъбаи ҳуқуқӣ', depRu: 'Административный блок (50%)', depTj: 'Бахши маъмурӣ (50%)', mode: 'office' as const, dark: true },
        { xs: -12.5, xe: 0.0, dx: -6.2, num: '302', ru: 'Международный отдел', tj: 'Шӯъбаи муносибатҳои байналмилалӣ', depRu: 'Административный блок (50%)', depTj: 'Бахши маъмурӣ (50%)', mode: 'office' as const, dark: true },
        { xs: 0.0, xe: 15.8, dx: 7.8, num: '305', ru: 'Деканат юрфака', tj: 'Деканати факултети ҳуқуқ', depRu: 'Учебный блок (50%)', depTj: 'Бахши таълимӣ (50%)', mode: 'office' as const, dark: false },
      ];
      for (const r of f3North) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f3_${r.num}`, buildingId: 'rectorate', floor: 3, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: r.mode, faceSouth: true, darkDoor: r.dark,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      const f3South = [
        { xs: -25.4, xe: -10.0, dx: -17.5, num: '303', ru: 'Канцелярия и архив', tj: 'Дафтардорӣ ва бойгонӣ', depRu: 'Административный блок', depTj: 'Бахши маъмурӣ', mode: 'office' as const, dark: true },
        { xs: -10.0, xe: 0.0, dx: -5.0, num: '304', ru: 'Учебный отдел', tj: 'Қисми таълимӣ', depRu: 'Административный блок', depTj: 'Бахши маъмурӣ', mode: 'office' as const, dark: true },
        { xs: 0.0, xe: 18.8, dx: 9.4, num: '306', ru: 'Аудитория и кафедра права', tj: 'Синфхона ва кафедраи ҳуқуқ', depRu: 'Учебный блок · 3 этаж', depTj: 'Бахши таълимӣ · Ошёнаи 3', mode: 'lecture' as const, dark: false },
      ];
      for (const r of f3South) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f3_${r.num}`, buildingId: 'rectorate', floor: 3, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj, departmentRu: r.depRu, departmentTj: r.depTj,
          statusMode: r.mode, faceSouth: false, darkDoor: r.dark,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      populateOfficeRoom(batch, ctx, rX, rZ, -19.0, -4.8, 12.0, floorY, 2, true);
      populateOfficeRoom(batch, ctx, rX, rZ, -6.2, -4.8, 11.5, floorY, 2, false);
      populateOfficeRoom(batch, ctx, rX, rZ, -17.7, 5.1, 14.0, floorY, 3, false);
      populateOfficeRoom(batch, ctx, rX, rZ, -5.0, 5.1, 9.0, floorY, 2, false);
      populateOfficeRoom(batch, ctx, rX, rZ, 7.9, -4.8, 14.5, floorY, 3, true);
      populateClassroom(batch, interiorGroup, ctx, kit, rX, rZ, 9.4, 5.1, 17.0, floorY, false);

      const chars = [
        createIndoorCharacter(ctx, -19.0, floorY, -5.5, 0, true, 0x374151),
        createIndoorCharacter(ctx, 7.9, floorY, -5.5, 0, true, 0x991b1b),
        createIndoorCharacter(ctx, 10.8, floorY, 7.5, Math.PI, false, 0x1d4ed8),
      ];
      for (const c of chars) {
        interiorGroup.add(c);
        indoorCharacters.push(c);
      }
    } else if (fl === 6) {
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.0, midY, -5.2, 0.24, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.0, midY, 5.2, 0.24, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.0, floorY + 2.75, 0, 0.24, 0.9, 3.4, kit.plasterWallMat, false, false, wallOcclusionMeshes);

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
      pMesh.castShadow = false;
      pMesh.userData.doorPlaque = hallDoorPlaque;
      interiorGroup.add(pMesh);
      doorPlaqueMeshes.push(pMesh);

      for (const side of [-1, 1]) {
        const hg = new THREE.Group();
        hg.position.set(15.0, floorY, side * 1.6);
        const leaf = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.08, 2.3, 1.5)), kit.darkWoodMat);
        leaf.position.set(0, 1.15, -side * 0.75);
        leaf.castShadow = false;
        leaf.userData.doorPlaque = hallDoorPlaque;
        hg.add(leaf);
        interiorGroup.add(hg);
        doorPlaqueMeshes.push(leaf);
        tagInteractable(
          leaf,
          {
            id: `interact_rect_f6_door_${side}`,
            kind: 'door',
            labelRu: 'Открыть / Закрыть зал',
            labelTj: 'Кушодан / Пӯшидани толор',
            subRu: 'Актовый зал · 6 этаж',
            subTj: 'Толори маҷлисгоҳ · Ошёнаи 6',
            buildingId: 'rectorate',
            floor: 6,
            doorId: `rect_f6_door_${side}`,
          },
          interactableMeshes
        );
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
          pairId: 'rect_f6_pair',
        });
      }

      const stageMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(7.6, 0.56, 16.4)), stageWoodMat);
      stageMesh.position.set(-21.4, floorY + 0.28, 0);
      stageMesh.receiveShadow = true;
      stageMesh.castShadow = false;
      interiorGroup.add(stageMesh);
      addFlatFloorZone(ctx.spatial, rX - 21.4, rZ, 7.6, 16.4, floorY + 0.56, 29);

      for (const sz of [-6.2, 6.2]) {
        addFlatFloorZone(ctx.spatial, rX - 17.2, rZ + sz, 1.0, 2.4, floorY + 0.28, 30);
      }

      const screenMesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.18, 2.55, 8.8)), confScreenMat);
      screenMesh.position.set(-25.4, floorY + 1.95, 0);
      screenMesh.castShadow = false;
      interiorGroup.add(screenMesh);

      for (const sz of [-6.4, 6.4]) {
        addIndoorBox(interiorGroup, ctx, rX, rZ, -23.8, floorY + 0.56 + 0.9, sz, 0.75, 1.8, 0.85, ctx.darkIronMat, true);
      }

      addIndoorBox(interiorGroup, ctx, rX, rZ, -21.8, floorY + 0.56 + 0.42, 0, 1.1, 0.84, 5.4, kit.darkWoodMat, true);
      addIndoorBox(interiorGroup, ctx, rX, rZ, -18.5, floorY + 0.56 + 0.62, 2.4, 0.78, 1.24, 0.85, kit.darkWoodMat, true);
      batch.addLaptop(-18.5, floorY + 0.56 + 1.24, 2.4, -Math.PI * 0.5);
      batch.addLaptop(-21.8, floorY + 0.56 + 0.84, -0.8, -Math.PI * 0.5);
      batch.addNotebook(-21.8, floorY + 0.56 + 0.84, 0.8, -Math.PI * 0.5);
      batch.addPlantPot(-24.2, floorY + 0.56, -7.2, 1.0);
      batch.addPlantPot(-24.2, floorY + 0.56, 7.2, 1.0);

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
    } else {
      addIndoorBox(interiorGroup, ctx, rX, rZ, -8.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 6.0, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 15.8, midY, -4.8, 0.18, wallH, 7.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, -4.0, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, rX, rZ, 18.8, midY, 5.1, 0.18, wallH, 7.0, kit.plasterWallMat, true, false, wallOcclusionMeshes);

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
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f${fl}_${r.num}`, buildingId: 'rectorate', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `Главный корпус · ${fl} этаж`,
          departmentTj: `Бинои асосӣ · Ошёнаи ${fl}`,
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      const southRooms = [
        { xs: -25.4, xe: -4.0, dx: -14.7, num: `${fl}04`, ru: `Семинарская ауд. ${fl}04`, tj: `Синфхонаи семинарии ${fl}04` },
        { xs: -4.0, xe: 18.8, dx: 7.4, num: `${fl}05`, ru: `Лекционный зал ${fl}05`, tj: `Толори лексионии ${fl}05` },
      ];
      for (const r of southRooms) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, rX, rZ, 1.6, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `rect_f${fl}_${r.num}`, buildingId: 'rectorate', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `Главный корпус · ${fl} этаж`,
          departmentTj: `Бинои асосӣ · Ошёнаи ${fl}`,
          statusMode: 'lecture', faceSouth: false,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      populateClassroom(batch, interiorGroup, ctx, kit, rX, rZ, -16.7, -4.8, 16.0, floorY, true);
      populateOfficeRoom(batch, ctx, rX, rZ, 10.9, -4.8, 9.0, floorY, 2, false);
      populateClassroom(batch, interiorGroup, ctx, kit, rX, rZ, -14.7, 5.1, 19.0, floorY, false);
      populateClassroom(batch, interiorGroup, ctx, kit, rX, rZ, 7.4, 5.1, 20.0, floorY, false);

      if (fl === 4) {
        const wb = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(4.0, 1.4, 0.08)), kit.techScreenMat);
        wb.position.set(-1.0, floorY + 1.8, -8.35);
        wb.castShadow = false;
        interiorGroup.add(wb);
        tagInteractable(
          wb,
          {
            id: 'rect_f4_lab_screen',
            kind: 'computer',
            labelRu: 'Информация о IT-лаборатории',
            labelTj: 'Маълумот оид ба IT-лаборатория',
            subRu: 'Компьютерный класс 402 · Нажмите E',
            subTj: 'Синфхонаи компютерии 402 · E',
            buildingId: 'rectorate',
            floor: 4,
          },
          interactableMeshes
        );

        const rack = addIndoorBox(interiorGroup, ctx, rX, rZ, 5.0, floorY + 1.05, -7.8, 0.9, 2.1, 0.85, serverRackMat, true);
        tagInteractable(
          rack,
          {
            id: 'rect_f4_server_rack',
            kind: 'computer',
            labelRu: 'Серверная и сеть e-Campus',
            labelTj: 'Сервер ва шабакаи e-Campus',
            subRu: 'Кабинет 402 · Нажмите E',
            subTj: 'Ҳуҷраи 402 · E',
            buildingId: 'rectorate',
            floor: 4,
          },
          interactableMeshes
        );

        batch.addAcUnit(-6.4, floorY + 2.65, -8.45, 0);
        batch.addProjector(-1.0, floorY + 3.18, -5.2, 0);
        batch.addChalkTray(-1.0, floorY + 1.08, -8.27, 0, 1.1);
        batch.addTrashBin(-7.1, floorY, -7.8);
        batch.addWindowBlind(-3.2, floorY + 2.72, -8.52, 0, 1.1);
        batch.addWindowBlind(2.4, floorY + 2.72, -8.52, 0, 1.1);
        addIndoorBox(interiorGroup, ctx, rX, rZ, -1.0, floorY + 2.85, -4.8, 0.45, 0.22, 0.45, ctx.darkIronMat, false);

        for (const rowZ of [-6.4, -4.4, -2.5]) {
          for (const pcX of [-5.8, -3.2, -0.4, 2.4]) {
            batch.addComputerWorkstation(pcX, floorY, rowZ, 0);
            batch.addNotebook(pcX - 0.34, floorY + 0.78, rowZ + 0.14, 0);
            batch.addPencilCase(pcX + 0.3, floorY + 0.78, rowZ + 0.14, 0);
            batch.addPowerOutlet(pcX, floorY + 0.38, rowZ - 0.28, 0);
            if (pcX === -3.2 || pcX === 2.4) {
              batch.addBackpack(pcX - 0.56, floorY, rowZ + 0.86, 0);
            }
            addColliderCenter(ctx.spatial, rX + pcX, rZ + rowZ, 1.7, 0.75, floorY, floorY + 1.1);
          }
        }
        batch.addCeilingLed(-3.5, floorY + 3.16, -4.8);
        batch.addCeilingLed(1.5, floorY + 3.16, -4.8);

        const chars = [
          createIndoorCharacter(ctx, -3.2, floorY, -5.8, Math.PI, true, 0x1d4ed8),
          createIndoorCharacter(ctx, 2.4, floorY, -3.8, Math.PI, true, 0x0f766e),
          createIndoorCharacter(ctx, 10.9, floorY, -6.2, 0, true, 0x374151),
        ];
        for (const c of chars) {
          interiorGroup.add(c);
          indoorCharacters.push(c);
        }
      } else {
        populateClassroom(batch, interiorGroup, ctx, kit, rX, rZ, -1.0, -4.8, 12.5, floorY, true);
        const chars = [
          createIndoorCharacter(ctx, 10.9, floorY, -6.1, 0, true, 0x7c2d12),
          createIndoorCharacter(ctx, -4.5, floorY, 0.3, -Math.PI * 0.5, false, 0x1d4ed8),
        ];
        for (const c of chars) {
          interiorGroup.add(c);
          indoorCharacters.push(c);
        }
      }
    }

    // Hallway University Props & Directional Signs on every Rectorate upper floor
    batch.addExtinguisher(15.6, floorY, -8.1);
    batch.addWaterCooler(24.9, floorY, 7.6, -Math.PI * 0.5);
    batch.addPlantPot(-24.4, floorY, 0.3, 0.85);
    batch.addTrashBin(16.3, floorY, -8.0);
    batch.addTrashBin(-23.2, floorY, 0.4);
    batch.addWallClock(17.3, floorY + 2.65, -8.35, 0);
    for (const sx of [-18, -8, 2, 12]) {
      batch.addWallSconce(sx, floorY + 2.45, -0.88, 0);
    }

    const signMat =
      fl === 2
        ? kit.hallSignMats.rectorate
        : fl === 3 || fl === 5
          ? kit.hallSignMats.dekanat
          : fl === 4
            ? kit.hallSignMats.lab
            : fl === 6
              ? kit.hallSignMats.hall
              : kit.hallSignMats.kafedra;
    const hSign = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.75, 0.48, 0.06)), signMat);
    hSign.position.set(17.3, floorY + 2.58, -5.7);
    hSign.castShadow = false;
    interiorGroup.add(hSign);

    if (fl === 2 || fl === 3) {
      const hBoard = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(2.2, 1.35, 0.1)), kit.honorBoardMat);
      hBoard.position.set(12.2, floorY + 1.75, -0.82);
      hBoard.castShadow = false;
      interiorGroup.add(hBoard);
    }

    batch.flushToGroup(interiorGroup, ctx, kit, confFabricMat);
    rectorateFloors.push({ floor: fl, group: fg, shellGroup, interiorGroup });
  }

  elevators.push({
    buildingId: 'rectorate',
    siteX: rX + 17.3,
    doorSiteZ: rZ - 7.2 + 0.88,
    cabinCenterZ: rZ - 7.2 - 0.12,
    maxFloors: 7,
    floorHeights: rectFloorHeights,
    cabinGroup: rectCabinBuild.cabin,
    cabinLedMat: rectCabinBuild.cabinLedMat,
    floorDisplayMat: rectCabinBuild.floorDisplayMat,
    floorDisplayTextures: rectCabinBuild.floorDisplayTextures,
    sosGlowMat: rectCabinBuild.sosGlowMat,
    currentFloor: 1,
    targetFloor: 1,
    cabinY: rectFloorHeights[0],
    moving: false,
    doorHoldTimer: 0,
    doors: rectDoorSlices,
  });

  const roofCap = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(52.2, 0.32, 18.2)),
    rectRoofSlabMat
  );
  roofCap.position.set(0, 24.92, 0);
  roofCap.castShadow = true;
  rectorateRoof.add(roofCap);
  shellMeshesForXray.push(roofCap);

  // =========================================================================
  // 2. 2ND ACADEMIC BUILDING (40, -64) — 4 MODULAR FLOORS + ELEVATOR + ROOF
  // =========================================================================
  const b2X = 40;
  const b2Z = -64;
  const building2Floors: ModularFloorSlice[] = [];
  const building2Roof = new THREE.Group();
  building2Roof.name = 'b2-roof-slice';
  neHallGroup.add(building2Roof);

  const b2FloorHeights = [0.85, 4.3, 7.75, 11.2];
  const b2DoorSlices: ElevatorDoorSlice[] = [];
  const b2CabinBuild = createElevatorCabinGroup(
    neHallGroup,
    ctx,
    kit,
    'northeast_main_hall',
    4,
    16.8,
    -5.8,
    0.85,
    interactableMeshes
  );

  const b2F1Group = new THREE.Group();
  b2F1Group.name = 'b2-floor-1-extras';
  const b2F1Shell = new THREE.Group();
  const b2F1Interior = new THREE.Group();
  b2F1Group.add(b2F1Shell, b2F1Interior);
  neHallGroup.add(b2F1Group);

  buildStairFlightAndShaft(b2F1Interior, ctx, kit, b2X, b2Z, 1, 0.85, 4.3, 18.0, 23.8, -7.1, -0.6);
  buildElevatorShaftSlice(
    b2F1Interior,
    ctx,
    b2X,
    b2Z,
    'northeast_main_hall',
    1,
    4,
    16.8,
    0.85,
    -5.8,
    3.2,
    b2DoorSlices,
    interactableMeshes
  );

  for (const r of [
    { doorX: -16.6, num: '101', ru: 'Аудитория 101 · Экономика', tj: 'Синфхонаи 101 · Иқтисодиёт' },
    { doorX: 11.2, num: '102', ru: 'Аудитория 102 · Финансы', tj: 'Синфхонаи 102 · Молия' },
  ]) {
    addRoomFrontWallWithDoor(
      b2F1Interior,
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
      doorPlaqueMeshes,
      interactableMeshes
    );
  }
  const b2Guard = createIndoorCharacter(ctx, -1.6, 0.85, -1.7, 0, false, 0x1e293b);
  b2F1Interior.add(b2Guard);
  indoorCharacters.push(b2Guard);
  building2Floors.push({ floor: 1, group: b2F1Group, shellGroup: b2F1Shell, interiorGroup: b2F1Interior });

  // Upper Floors 2..4 of 2nd Building
  for (let fl = 2; fl <= 4; fl++) {
    const floorY = b2FloorHeights[fl - 1];
    const wallH = 3.2;
    const midY = floorY + wallH * 0.5;
    const fg = new THREE.Group();
    fg.name = `b2-floor-${fl}`;
    const shellGroup = new THREE.Group();
    shellGroup.name = `b2-floor-${fl}-shell`;
    const interiorGroup = new THREE.Group();
    interiorGroup.name = `b2-floor-${fl}-interior`;
    fg.add(shellGroup, interiorGroup);
    neHallGroup.add(fg);

    const batch = new FloorInstanceBatch();

    const addB2Slab = (cx: number, cz: number, w: number, d: number) => {
      const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.24, d)), kit.marbleFloorMat);
      m.position.set(cx, floorY - 0.12, cz);
      m.receiveShadow = true;
      m.castShadow = false;
      shellGroup.add(m);
      shellMeshesForXray.push(m);
    };
    addB2Slab(-3.0, 0, 42.2, 14.6);
    addB2Slab(21.1, 3.4, 6.0, 7.6);

    addFlatFloorZone(ctx.spatial, b2X - 3.0, b2Z, 42.2, 14.6, floorY, 20 + fl);
    addFlatFloorZone(ctx.spatial, b2X + 21.1, b2Z + 3.4, 6.0, 7.6, floorY, 20 + fl);

    const ledge = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(49.2, 0.3, 15.6)), stoneWhiteMat);
    ledge.position.set(0, floorY - 0.15, 0);
    ledge.castShadow = false;
    shellGroup.add(ledge);
    shellMeshesForXray.push(ledge);

    const wingSlice = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(13.5, 3.45, 11)), neUpperMat);
    wingSlice.position.set(17.5, floorY + 1.55, 12.2);
    wingSlice.castShadow = true;
    shellGroup.add(wingSlice);
    shellMeshesForXray.push(wingSlice);

    const rotundaSlice = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(5.8, 5.8, 3.45, 24, 1, false, 0, Math.PI)),
      neUpperMat
    );
    rotundaSlice.position.set(24.2, floorY + 1.55, 0);
    rotundaSlice.castShadow = false;
    shellGroup.add(rotundaSlice);
    shellMeshesForXray.push(rotundaSlice);

    buildGlazedFacadeWall(shellGroup, ctx, b2X, b2Z, 'x', 7.3, -24.1, 24.1, floorY, wallH, 12, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, b2X, b2Z, 'x', -7.3, -24.1, 24.1, floorY, wallH, 12, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, b2X, b2Z, 'z', -24.1, -7.3, 7.3, floorY, wallH, 3, neUpperMat, shellMeshesForXray);
    buildGlazedFacadeWall(shellGroup, ctx, b2X, b2Z, 'z', 24.1, -7.3, 7.3, floorY, wallH, 3, neUpperMat, shellMeshesForXray);

    buildElevatorShaftSlice(
      interiorGroup,
      ctx,
      b2X,
      b2Z,
      'northeast_main_hall',
      fl,
      4,
      16.8,
      floorY,
      -5.8,
      wallH,
      b2DoorSlices,
      interactableMeshes
    );
    if (fl < 4) {
      buildStairFlightAndShaft(interiorGroup, ctx, kit, b2X, b2Z, fl, floorY, floorY + 3.45, 18.0, 23.8, -7.1, -0.6);
    } else {
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 17.9, floorY + 0.55, -3.85, 0.16, 1.1, 6.4, ctx.darkIronMat, true);
    }

    if (fl === 2 || fl === 3) {
      for (let lx = -20; lx <= 16; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.16, 0.3);
      }

      addIndoorBox(interiorGroup, ctx, b2X, b2Z, -6.0, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 6.0, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 15.3, midY, -4.1, 0.18, wallH, 6.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, -2.0, midY, 4.3, 0.18, wallH, 5.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 17.8, midY, 4.3, 0.18, wallH, 5.6, kit.plasterWallMat, true, false, wallOcclusionMeshes);

      const nRooms =
        fl === 2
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
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, b2X, b2Z, -1.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f${fl}_${r.num}`, buildingId: 'northeast_main_hall', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `2-й корпус · ${fl} этаж`,
          departmentTj: `Бинои 2-юм · Ошёнаи ${fl}`,
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      for (const r of [
        { xs: -23.8, xe: -2.0, dx: -12.8, num: `${fl}04`, ru: `Поточная аудитория ${fl}04`, tj: `Толори лексионии ${fl}04` },
        { xs: -2.0, xe: 17.8, dx: 7.8, num: `${fl}05`, ru: `Семинарская ауд. ${fl}05`, tj: `Синфхонаи семинарии ${fl}05` },
      ]) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, b2X, b2Z, 1.5, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f${fl}_${r.num}`, buildingId: 'northeast_main_hall', floor: fl, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: `2-й корпус · ${fl} этаж`,
          departmentTj: `Бинои 2-юм · Ошёнаи ${fl}`,
          statusMode: 'lecture', faceSouth: false,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      populateOfficeRoom(batch, ctx, b2X, b2Z, -15.0, -4.1, 16.0, floorY, 2, true);
      populateClassroom(batch, interiorGroup, ctx, kit, b2X, b2Z, 0.0, -4.1, 10.5, floorY, true);
      populateOfficeRoom(batch, ctx, b2X, b2Z, 10.6, -4.1, 8.2, floorY, 2, false);
      populateClassroom(batch, interiorGroup, ctx, kit, b2X, b2Z, -12.8, 4.3, 18.0, floorY, false);
      populateClassroom(batch, interiorGroup, ctx, kit, b2X, b2Z, 7.8, 4.3, 17.5, floorY, false);

      const chars = [
        createIndoorCharacter(ctx, -15.0, floorY, -5.5, 0, true, 0x0f766e),
        createIndoorCharacter(ctx, 10.6, floorY, -5.5, 0, true, 0x991b1b),
        createIndoorCharacter(ctx, -2.5, floorY, 0.2, Math.PI * 0.5, false, 0x1d4ed8),
      ];
      for (const c of chars) {
        interiorGroup.add(c);
        indoorCharacters.push(c);
      }
    } else {
      // 4TH FLOOR OF 2ND BUILDING: TWO COMPUTER LABS (Лаб. №1 & Лаб. №2) + ЛАБОРАНТСКАЯ + CLEAR ELEVATOR LOBBY
      for (let lx = -20; lx <= 16; lx += 8) {
        batch.addCeilingLed(lx, floorY + 3.16, 4.5);
      }

      addIndoorBox(interiorGroup, ctx, b2X, b2Z, -3.6, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 2.8, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 15.3, midY, -2.5, 0.18, wallH, 9.2, kit.plasterWallMat, true, false, wallOcclusionMeshes);

      const labs = [
        { xs: -23.8, xe: -3.6, dx: -13.5, num: '401 · ЛАБ 1', ru: 'Компьютерный класс №1', tj: 'Синфхонаи компютерии №1', mode: 'lab' as const },
        { xs: -3.6, xe: 2.8, dx: -0.4, num: '402 · ЛАБ', ru: 'Лаборантская (IT-поддержка)', tj: 'Лаборантхона (Дастгирии IT)', mode: 'office' as const },
        { xs: 2.8, xe: 15.3, dx: 9.0, num: '403 · ЛАБ 2', ru: 'Компьютерный класс №2', tj: 'Синфхонаи компютерии №2', mode: 'lab' as const },
      ];
      for (const r of labs) {
        addRoomFrontWallWithDoor(interiorGroup, ctx, kit, b2X, b2Z, 2.0, r.xs, r.xe, r.dx, floorY, wallH, {
          id: `b2_f4_${r.num.slice(0, 3)}`, buildingId: 'northeast_main_hall', floor: 4, roomNumber: r.num,
          titleRu: r.ru, titleTj: r.tj,
          departmentRu: '2-й корпус · 4 этаж (IT-блок)',
          departmentTj: 'Бинои 2-юм · Ошёнаи 4 (IT)',
          statusMode: r.mode, faceSouth: true,
        }, interactiveDoors, doorPlaqueMeshes, interactableMeshes, wallOcclusionMeshes);
      }

      // Lab 1 Furnishing
      const wb1 = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.1, 1.4, 4.2)), kit.techScreenMat);
      wb1.position.set(-23.5, floorY + 1.8, -2.5);
      wb1.castShadow = false;
      interiorGroup.add(wb1);
      tagInteractable(
        wb1,
        {
          id: 'b2_f4_lab1_screen',
          kind: 'computer',
          labelRu: 'Компьютерный класс №1 (2-й корпус)',
          labelTj: 'Синфхонаи компютерии №1 (Бинои 2)',
          subRu: '4 этаж · Аудитория 401 · Нажмите E',
          subTj: 'Ошёнаи 4 · Синфхонаи 401 · E',
          buildingId: 'northeast_main_hall',
          floor: 4,
        },
        interactableMeshes
      );

      addIndoorBox(interiorGroup, ctx, b2X, b2Z, -5.0, floorY + 1.05, -6.4, 0.9, 2.1, 0.85, serverRackMat, true);
      for (const pcX of [-20.5, -17.0, -13.5, -10.0, -6.5]) {
        batch.addComputerWorkstation(pcX, floorY, -5.9, 0);
        batch.addComputerWorkstation(pcX, floorY, -1.6, Math.PI);
        batch.addNotebook(pcX - 0.34, floorY + 0.78, -5.76, 0);
        batch.addPowerOutlet(pcX, floorY + 0.38, -6.18, 0);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 5.9, 1.7, 0.75, floorY, floorY + 1.1);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 1.6, 1.7, 0.75, floorY, floorY + 1.1);
      }
      batch.addAcUnit(-14.0, floorY + 2.65, -7.0, 0);
      batch.addProjector(-13.5, floorY + 3.18, -3.5, Math.PI * 0.5);
      batch.addTrashBin(-22.8, floorY, -6.4);
      batch.addCeilingLed(-18.0, floorY + 3.16, -3.5);
      batch.addCeilingLed(-10.0, floorY + 3.16, -3.5);

      // Lab Assistant Room
      const assistRack = addIndoorBox(interiorGroup, ctx, b2X, b2Z, -2.2, floorY + 1.05, -6.4, 0.95, 2.1, 0.85, serverRackMat, true);
      tagInteractable(
        assistRack,
        {
          id: 'b2_f4_assist_rack',
          kind: 'computer',
          labelRu: 'Лаборантская и серверная узла',
          labelTj: 'Лаборантхона ва сервери марказӣ',
          subRu: '402 · Техподдержка ФТИиБ · Нажмите E',
          subTj: '402 · Дастгирии техникии ФТИваБ · E',
          buildingId: 'northeast_main_hall',
          floor: 4,
        },
        interactableMeshes
      );
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 1.4, floorY + 1.05, -6.4, 0.95, 2.1, 0.85, serverRackMat, true);
      batch.addComputerWorkstation(-0.4, floorY, -2.6, 0);
      batch.addNotebook(-0.74, floorY + 0.78, -2.46, 0);
      batch.addPencilCase(-0.1, floorY + 0.78, -2.46, 0);
      batch.addPowerOutlet(-0.4, floorY + 0.38, -2.88, 0);
      addColliderCenter(ctx.spatial, b2X - 0.4, b2Z - 2.6, 1.7, 0.75, floorY, floorY + 1.1);
      batch.addBookshelf(-0.4, floorY, -6.4, 0);
      batch.addCeilingLed(-0.4, floorY + 3.16, -2.5);

      // Lab 2 Furnishing (+2.8..+15.3)
      const wb2 = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.1, 1.4, 4.2)), kit.techScreenMat);
      wb2.position.set(15.0, floorY + 1.8, -2.5);
      wb2.castShadow = false;
      interiorGroup.add(wb2);
      tagInteractable(
        wb2,
        {
          id: 'b2_f4_lab2_screen',
          kind: 'computer',
          labelRu: 'Компьютерный класс №2 (2-й корпус)',
          labelTj: 'Синфхонаи компютерии №2 (Бинои 2)',
          subRu: '4 этаж · Аудитория 403 · Нажмите E',
          subTj: 'Ошёнаи 4 · Синфхонаи 403 · E',
          buildingId: 'northeast_main_hall',
          floor: 4,
        },
        interactableMeshes
      );
      addIndoorBox(interiorGroup, ctx, b2X, b2Z, 4.0, floorY + 1.05, -6.4, 0.9, 2.1, 0.85, serverRackMat, true);
      for (const pcX of [6.0, 9.2, 12.4]) {
        batch.addComputerWorkstation(pcX, floorY, -5.9, 0);
        batch.addComputerWorkstation(pcX, floorY, -1.6, Math.PI);
        batch.addNotebook(pcX - 0.34, floorY + 0.78, -5.76, 0);
        batch.addPencilCase(pcX + 0.28, floorY + 0.78, -5.76, 0);
        batch.addPowerOutlet(pcX, floorY + 0.38, -6.18, 0);
        if (pcX === 9.2) {
          batch.addBackpack(pcX - 0.56, floorY, -5.04, 0);
        }
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 5.9, 1.7, 0.75, floorY, floorY + 1.1);
        addColliderCenter(ctx.spatial, b2X + pcX, b2Z - 1.6, 1.7, 0.75, floorY, floorY + 1.1);
      }
      batch.addAcUnit(9.2, floorY + 2.65, -7.0, 0);
      batch.addProjector(9.2, floorY + 3.18, -3.5, Math.PI * 0.5);
      batch.addTrashBin(14.5, floorY, -6.4);
      batch.addWindowBlind(7.6, floorY + 2.72, -7.05, 0, 1.1);
      batch.addWindowBlind(11.4, floorY + 2.72, -7.05, 0, 1.1);
      batch.addCeilingLed(6.8, floorY + 3.16, -3.5);
      batch.addCeilingLed(12.4, floorY + 3.16, -3.5);

      const chars = [
        createIndoorCharacter(ctx, -17.0, floorY, -5.2, Math.PI, true, 0x1d4ed8),
        createIndoorCharacter(ctx, -10.0, floorY, -5.2, Math.PI, true, 0x0f766e),
        createIndoorCharacter(ctx, -0.4, floorY, -1.9, Math.PI, true, 0x374151),
        createIndoorCharacter(ctx, 9.2, floorY, -5.2, Math.PI, true, 0x991b1b),
        createIndoorCharacter(ctx, 6.5, floorY, 4.6, Math.PI * 0.5, false, 0x1d4ed8),
      ];
      for (const c of chars) {
        interiorGroup.add(c);
        indoorCharacters.push(c);
      }
    }

    // Hallway University Props & Directional Signs on every 2nd Bldg upper floor
    batch.addExtinguisher(15.2, floorY, -6.5);
    batch.addWaterCooler(23.1, floorY, 6.2, -Math.PI * 0.5);
    batch.addPlantPot(-22.8, floorY, 0.25, 0.85);
    batch.addTrashBin(15.8, floorY, -6.4);
    batch.addWallClock(16.8, floorY + 2.62, -6.85, 0);
    for (const sx of [-16, -6, 4, 12]) {
      batch.addWallSconce(sx, floorY + 2.45, -0.78, 0);
    }

    const b2SignMat =
      fl === 2
        ? kit.hallSignMats.dekanat
        : fl === 3
          ? kit.hallSignMats.kafedra
          : kit.hallSignMats.lab;
    const b2FloorSign = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.65, 0.46, 0.06)), b2SignMat);
    b2FloorSign.position.set(16.8, floorY + 2.55, -4.3);
    b2FloorSign.castShadow = false;
    interiorGroup.add(b2FloorSign);

    batch.flushToGroup(interiorGroup, ctx, kit, confFabricMat);
    building2Floors.push({ floor: fl, group: fg, shellGroup, interiorGroup });
  }

  elevators.push({
    buildingId: 'northeast_main_hall',
    siteX: b2X + 16.8,
    doorSiteZ: b2Z - 5.8 + 0.88,
    cabinCenterZ: b2Z - 5.8 - 0.12,
    maxFloors: 4,
    floorHeights: b2FloorHeights,
    cabinGroup: b2CabinBuild.cabin,
    cabinLedMat: b2CabinBuild.cabinLedMat,
    floorDisplayMat: b2CabinBuild.floorDisplayMat,
    floorDisplayTextures: b2CabinBuild.floorDisplayTextures,
    sosGlowMat: b2CabinBuild.sosGlowMat,
    currentFloor: 1,
    targetFloor: 1,
    cabinY: b2FloorHeights[0],
    moving: false,
    doorHoldTimer: 0,
    doors: b2DoorSlices,
  });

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
    elevators,
    interactiveDoors,
    doorPlaqueMeshes,
    interactableMeshes,
    indoorCharacters,
    shellMeshesForXray,
    wallOcclusionMeshes,
  };
}

// ============================================================================
// 5TH ACADEMIC BUILDING — OPEN 2ND FLOOR + STAIRWELL + ROOF SLICE
// ============================================================================
export function buildFifthBuildingUpperFloor(
  fifthGroup: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material,
  stoneWhiteMat: THREE.Material,
  redRoofMat: THREE.Material,
  signMat: THREE.Material,
  createPitchedRoofGeo: (w: number, d: number, h: number) => THREE.BufferGeometry,
  interactiveDoors: InteractiveDoorEntry[],
  doorPlaqueMeshes: THREE.Object3D[],
  interactableMeshes: THREE.Object3D[],
  indoorCharacters: THREE.Group[],
  shellMeshesForXray: THREE.Mesh[]
): {
  f2Slice: ModularFloorSlice;
  roofGroup: THREE.Group;
} {
  const siteX = 46;
  const siteZ = -94;
  const floor1Y = 0.65;
  const floor2Y = 4.0;
  const wallH = 3.25;
  const midY = floor2Y + wallH * 0.5;

  // Build Stairwell from Floor 1 (y = 0.65) -> Floor 2 (y = 4.00) in East Wing (x: 8.6..13.4, z: -6.9..-0.5)
  const f1StairGroup = new THREE.Group();
  f1StairGroup.name = 'b5-f1-stairs';
  fifthGroup.add(f1StairGroup);
  buildStairFlightAndShaft(f1StairGroup, ctx, kit, siteX, siteZ, 1, floor1Y, floor2Y, 8.6, 13.4, -6.9, -0.5);

  const f2Group = new THREE.Group();
  f2Group.name = 'b5-floor-2';
  const shellGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  f2Group.add(shellGroup, interiorGroup);
  fifthGroup.add(f2Group);

  const batch = new FloorInstanceBatch();

  // Floor 2 slab split around East stairwell opening (x: 8.4..13.6, z: -7.0..-0.3)
  const addB5Slab = (cx: number, cz: number, w: number, d: number) => {
    const m = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, 0.24, d)), kit.marbleFloorMat);
    m.position.set(cx, floor2Y - 0.12, cz);
    m.receiveShadow = true;
    m.castShadow = false;
    shellGroup.add(m);
    shellMeshesForXray.push(m);
  };
  addB5Slab(-2.8, 0, 22.4, 14.6); // x: -14.0 .. +8.4
  addB5Slab(11.1, 3.5, 5.4, 7.6); // SE landing x: +8.4 .. +13.8, z: -0.3 .. +7.3

  addFlatFloorZone(ctx.spatial, siteX - 2.8, siteZ, 22.4, 14.6, floor2Y, 22);
  addFlatFloorZone(ctx.spatial, siteX + 11.1, siteZ + 3.5, 5.4, 7.6, floor2Y, 22);

  // White cornice bands & pilasters
  for (const cy of [4.0, 7.35]) {
    const band = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(29.0, 0.3, 15.8)), stoneWhiteMat);
    band.position.set(0, cy, 0);
    band.castShadow = false;
    shellGroup.add(band);
    shellMeshesForXray.push(band);
  }
  for (const px of [-12.5, -5.0, 5.0, 12.5]) {
    for (const pz of [-7.62, 7.62]) {
      const pil = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.55, 3.45, 0.36)), stoneWhiteMat);
      pil.position.set(px, 5.65, pz);
      pil.castShadow = false;
      shellGroup.add(pil);
    }
  }

  // Glazed Floor 2 Exterior Walls
  buildGlazedFacadeWall(shellGroup, ctx, siteX, siteZ, 'x', 7.3, -13.9, 13.9, floor2Y, wallH, 6, exteriorMat, shellMeshesForXray);
  buildGlazedFacadeWall(shellGroup, ctx, siteX, siteZ, 'x', -7.3, -13.9, 13.9, floor2Y, wallH, 6, exteriorMat, shellMeshesForXray);
  buildGlazedFacadeWall(shellGroup, ctx, siteX, siteZ, 'z', -13.9, -7.3, 7.3, floor2Y, wallH, 3, exteriorMat, shellMeshesForXray);
  buildGlazedFacadeWall(shellGroup, ctx, siteX, siteZ, 'z', 13.9, -7.3, 7.3, floor2Y, wallH, 3, exteriorMat, shellMeshesForXray);

  // Safety railing around Floor 2 stairwell opening
  addIndoorBox(interiorGroup, ctx, siteX, siteZ, 8.5, floor2Y + 0.55, -3.7, 0.16, 1.1, 6.4, ctx.darkIronMat, true);

  // 2nd Floor Classrooms + Interactive Doors + Plaques
  const b5Occ = ctx.extras?.wallOcclusionMeshes;
  addIndoorBox(interiorGroup, ctx, siteX, siteZ, -1.5, midY, -3.0, 0.18, wallH, 8.2, kit.plasterWallMat, true, false, b5Occ);
  addIndoorBox(interiorGroup, ctx, siteX, siteZ, 8.0, midY, -3.0, 0.18, wallH, 8.2, kit.plasterWallMat, true, false, b5Occ);

  for (const r of [
    { xs: -13.7, xe: -1.5, dx: -7.5, num: '201', ru: 'Аудитория 201 · Иностранные языки', tj: 'Синфхонаи 201 · Забонҳои хориҷӣ', mode: 'lecture' as const },
    { xs: -1.5, xe: 8.0, dx: 3.2, num: '202', ru: 'Методический кабинет 202', tj: 'Утоқи методии 202', mode: 'office' as const },
  ]) {
    addRoomFrontWallWithDoor(
      interiorGroup,
      ctx,
      kit,
      siteX,
      siteZ,
      1.2,
      r.xs,
      r.xe,
      r.dx,
      floor2Y,
      wallH,
      {
        id: `b5_f2_${r.num}`,
        buildingId: 'south_stadium_pavilion',
        floor: 2,
        roomNumber: r.num,
        titleRu: r.ru,
        titleTj: r.tj,
        departmentRu: '5-й корпус · 2 этаж',
        departmentTj: 'Бинои 5-ум · Ошёнаи 2',
        statusMode: r.mode,
        faceSouth: true,
      },
      interactiveDoors,
      doorPlaqueMeshes,
      interactableMeshes,
      b5Occ
    );
  }

  populateClassroom(batch, interiorGroup, ctx, kit, siteX, siteZ, -7.5, -3.0, 11.4, floor2Y, true);
  populateOfficeRoom(batch, ctx, siteX, siteZ, 3.2, -3.0, 8.4, floor2Y, 2, true);
  batch.addCeilingLed(-8.5, floor2Y + 3.16, 4.0);
  batch.addCeilingLed(0, floor2Y + 3.16, 4.0);
  batch.addCeilingLed(8.5, floor2Y + 3.16, 4.0);

  const f2Char = createIndoorCharacter(ctx, 3.2, floor2Y, -4.4, 0, true, 0x1d4ed8);
  interiorGroup.add(f2Char);
  indoorCharacters.push(f2Char);

  batch.addExtinguisher(7.8, floor2Y, -6.4);
  batch.addWaterCooler(12.9, floor2Y, 6.4, -Math.PI * 0.5);
  batch.addPlantPot(-12.6, floor2Y, 1.3, 0.85);
  batch.addWallClock(3.2, floor2Y + 2.6, 1.35, 0);

  const b5FloorSign = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.65, 0.46, 0.06)), kit.hallSignMats.kafedra);
  b5FloorSign.position.set(5.5, floor2Y + 2.5, 1.35);
  interiorGroup.add(b5FloorSign);

  batch.flushToGroup(interiorGroup, ctx, kit);

  // Roof Slice
  const roofGroup = new THREE.Group();
  roofGroup.name = 'b5-roof-slice';
  fifthGroup.add(roofGroup);

  const fifthAcSign = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(8.8, 1.15, 0.24)), signMat);
  fifthAcSign.position.set(0, 4.55, 7.75);
  fifthAcSign.castShadow = false;
  roofGroup.add(fifthAcSign);

  const fifthAcRoof = new THREE.Mesh(ctx.trackGeo(createPitchedRoofGeo(29.8, 16.6, 3.2)), redRoofMat);
  fifthAcRoof.position.set(0, 7.5, 0);
  fifthAcRoof.castShadow = true;
  roofGroup.add(fifthAcRoof);
  shellMeshesForXray.push(fifthAcRoof);

  return {
    f2Slice: { floor: 2, group: f2Group, shellGroup, interiorGroup },
    roofGroup,
  };
}
