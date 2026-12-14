import * as THREE from 'three';
import type { ActiveInteractPrompt, DoorPlaqueInfo } from '../types/campus';
import {
  type CampusSpatialMap,
  addColliderCenter,
  addFlatFloorZone,
  addRampFloorZone,
} from './campusCollision';
import {
  FloorInstanceBatch,
  type InteractiveDoorEntry,
  tagInteractable,
} from './multiStoryInteriors';
import {
  TextureRegistry,
  createBookshelfTexture,
  createBuildingSignTexture,
  createGoalNetTexture,
  createHonorBoardTexture,
  createInteriorWayfindingSignTexture,
  createKioskScreenTexture,
  createMarbleFloorPbrTextures,
  createNoticeboardTexture,
  createProjectExpoTexture,
  createSportsCourtTexture,
  createTechScreenTexture,
  createWoodFloorPbrTextures,
  createWhiteboardTexture,
} from './textures';

export interface InteriorExtrasAccumulator {
  interactiveDoors: InteractiveDoorEntry[];
  doorPlaqueMeshes: THREE.Object3D[];
  interactableMeshes: THREE.Object3D[];
  interiorGroupsByBuilding: Record<string, THREE.Group>;
  wallOcclusionMeshes: THREE.Mesh[];
}

export interface InteriorBuildContext {
  registry: TextureRegistry;
  maxAnisotropy: number;
  spatial: CampusSpatialMap;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  stoneWhiteMat: THREE.MeshStandardMaterial;
  travertinePlinthMat: THREE.MeshStandardMaterial;
  glassCyanMat: THREE.MeshPhysicalMaterial;
  darkIronMat: THREE.MeshStandardMaterial;
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  extras?: InteriorExtrasAccumulator;
}

export interface SharedInteriorKit {
  marbleFloorMat: THREE.MeshStandardMaterial;
  oakFloorMat: THREE.MeshStandardMaterial;
  mapleCourtMat: THREE.MeshStandardMaterial;
  plasterWallMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  darkWoodMat: THREE.MeshStandardMaterial;
  chairFabricMat: THREE.MeshStandardMaterial;
  bookshelfMat: THREE.MeshStandardMaterial;
  whiteboardMat: THREE.MeshStandardMaterial;
  noticeboardMat: THREE.MeshStandardMaterial;
  techScreenMat: THREE.MeshStandardMaterial;
  sportsCourtMat: THREE.MeshStandardMaterial;
  ceilingLightMat: THREE.MeshStandardMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
  propRedMat: THREE.MeshStandardMaterial;
  propJugMat: THREE.MeshStandardMaterial;
  propPotMat: THREE.MeshStandardMaterial;
  propFoliageMat: THREE.MeshStandardMaterial;
  propPaperMat: THREE.MeshStandardMaterial;
  honorBoardMat: THREE.MeshStandardMaterial;
  hallSignMats: {
    rectorate: THREE.MeshStandardMaterial;
    dekanat: THREE.MeshStandardMaterial;
    kafedra: THREE.MeshStandardMaterial;
    hall: THREE.MeshStandardMaterial;
    lab: THREE.MeshStandardMaterial;
  };
  ereceptionScreenMat: THREE.MeshStandardMaterial;
  cafeteriaScreenMat: THREE.MeshStandardMaterial;
  projectExpoMats: {
    mars: THREE.MeshStandardMaterial;
    vtortj: THREE.MeshStandardMaterial;
    vatan360: THREE.MeshStandardMaterial;
  };
}

export function createSharedInteriorKit(
  ctx: InteriorBuildContext
): SharedInteriorKit {
  const { registry, maxAnisotropy, trackMat, nightEmissiveMaterials } = ctx;

  const marblePbr = createMarbleFloorPbrTextures(registry, maxAnisotropy, 10, 4);
  const marbleFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: marblePbr.map,
      roughnessMap: marblePbr.roughnessMap,
      bumpMap: marblePbr.bumpMap,
      bumpScale: 0.012,
      roughness: 1.0,
      metalness: 0.08,
      envMapIntensity: 1.15,
    })
  );
  const oakPbr = createWoodFloorPbrTextures(registry, maxAnisotropy, '#b37b46', 6, 4);
  const oakFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oakPbr.map,
      roughnessMap: oakPbr.roughnessMap,
      bumpMap: oakPbr.bumpMap,
      bumpScale: 0.016,
      roughness: 1.0,
      metalness: 0.04,
    })
  );
  const maplePbr = createWoodFloorPbrTextures(registry, maxAnisotropy, '#d69f61', 4, 9);
  const mapleCourtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: maplePbr.map,
      roughnessMap: maplePbr.roughnessMap,
      bumpMap: maplePbr.bumpMap,
      bumpScale: 0.014,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 0.95,
    })
  );
  const plasterWallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf6f2e8,
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9a6437,
      roughness: 0.62,
      metalness: 0.05,
    })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.68,
      metalness: 0.05,
    })
  );
  const chairFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const bookshelfMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBookshelfTexture(registry, maxAnisotropy),
      roughness: 0.7,
      metalness: 0.03,
    })
  );
  const whiteboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createWhiteboardTexture(registry, maxAnisotropy),
      roughness: 0.28,
      metalness: 0.05,
    })
  );
  const noticeboardMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createNoticeboardTexture(registry, maxAnisotropy),
      roughness: 0.48,
      metalness: 0.04,
    })
  );
  const techScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createTechScreenTexture(registry, maxAnisotropy),
      emissiveMap: createTechScreenTexture(registry, maxAnisotropy),
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.12,
    })
  );
  const sportsCourtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createSportsCourtTexture(registry, maxAnisotropy),
      roughness: 0.34,
      metalness: 0.05,
    })
  );
  const ceilingLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  const lampShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  const propRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 })
  );
  const propJugMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78,
    })
  );
  const propPotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.04 })
  );
  const propFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84, metalness: 0.02 })
  );
  const propPaperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88, metalness: 0.01 })
  );
  const honorBoardMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createHonorBoardTexture(registry, maxAnisotropy),
      roughness: 0.42,
      metalness: 0.08,
    })
  );
  const makeHallSignMat = (ru: string, tj: string, hex: string) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: createInteriorWayfindingSignTexture(registry, maxAnisotropy, ru, tj, hex),
        roughness: 0.34,
        metalness: 0.14,
      })
    );
  const hallSignMats = {
    rectorate: makeHallSignMat('← Ректорат · Лифт', '← Раёсат · Лифт', '#eab308'),
    dekanat: makeHallSignMat('Деканат →', 'Деканат →', '#0284c7'),
    kafedra: makeHallSignMat('← Кафедра', '← Кафедра', '#16a34a'),
    hall: makeHallSignMat('Актовый зал · 601', 'Толори маҷлисгоҳ', '#9333ea'),
    lab: makeHallSignMat('Компьютерный класс', 'Синфхонаи компютерӣ', '#0ea5e9'),
  };

  const makeScreenMat = (tex: THREE.CanvasTexture, emissiveHex: number) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(emissiveHex),
        emissiveIntensity: 0.62,
        roughness: 0.24,
        metalness: 0.1,
      })
    );

  const ereceptionScreenMat = makeScreenMat(
    createKioskScreenTexture(
      registry,
      maxAnisotropy,
      'ЭЛЕКТРОННАЯ ПРИЁМНАЯ',
      'ОТЗЫВЫ · АЛЛЕЯ СЛАВЫ · ИДЕИ',
      '#38bdf8'
    ),
    0x38bdf8
  );

  const cafeteriaScreenMat = makeScreenMat(
    createKioskScreenTexture(
      registry,
      maxAnisotropy,
      'МЕНЮ СТОЛОВОЙ ДДҲБСТ',
      'ОШ · САМБӮСА · КОМБО СТУДЕНТ',
      '#f59e0b'
    ),
    0xf59e0b
  );

  const projectExpoMats = {
    mars: makeScreenMat(
      createProjectExpoTexture(
        registry,
        maxAnisotropy,
        'MARS MISSION SIM',
        '3D ROVER & PHYSICS ENGINE',
        '#f97316'
      ),
      0xf97316
    ),
    vtortj: makeScreenMat(
      createProjectExpoTexture(
        registry,
        maxAnisotropy,
        'VTORTJ ECO-HUB',
        'SMART RECYCLING IN SUGHD',
        '#10b981'
      ),
      0x10b981
    ),
    vatan360: makeScreenMat(
      createProjectExpoTexture(
        registry,
        maxAnisotropy,
        'ВАТАН 360° VR',
        'HERITAGE TOURS OF TAJIKISTAN',
        '#38bdf8'
      ),
      0x38bdf8
    ),
  };

  nightEmissiveMaterials.push(
    ceilingLightMat,
    lampShadeMat,
    techScreenMat,
    ereceptionScreenMat,
    cafeteriaScreenMat,
    projectExpoMats.mars,
    projectExpoMats.vtortj,
    projectExpoMats.vatan360
  );

  return {
    marbleFloorMat,
    oakFloorMat,
    mapleCourtMat,
    plasterWallMat,
    woodMat,
    darkWoodMat,
    chairFabricMat,
    bookshelfMat,
    whiteboardMat,
    noticeboardMat,
    techScreenMat,
    sportsCourtMat,
    ceilingLightMat,
    lampShadeMat,
    propRedMat,
    propJugMat,
    propPotMat,
    propFoliageMat,
    propPaperMat,
    honorBoardMat,
    hallSignMats,
    ereceptionScreenMat,
    cafeteriaScreenMat,
    projectExpoMats,
  };
}

function getOrCreateDetailGroup(
  parentGroup: THREE.Group,
  ctx: InteriorBuildContext,
  buildingId: string
): THREE.Group {
  const detail = new THREE.Group();
  detail.name = `${buildingId}-interior-detail`;
  parentGroup.add(detail);
  if (ctx.extras) {
    ctx.extras.interiorGroupsByBuilding[buildingId] = detail;
  }
  return detail;
}

function addBoxWall(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  siteOffsetX: number,
  siteOffsetZ: number,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  registerCollider = true,
  castShadow = true,
  occludeCamera = false
): THREE.Mesh {
  const mesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  group.add(mesh);

  if (occludeCamera && ctx.extras) {
    ctx.extras.wallOcclusionMeshes.push(mesh);
  }

  if (registerCollider) {
    addColliderCenter(
      ctx.spatial,
      siteOffsetX + cx,
      siteOffsetZ + cz,
      w,
      d,
      cy - h * 0.5,
      cy + h * 0.5
    );
  }
  return mesh;
}

function addInteractiveEntranceDoubleDoors(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  buildingId: string,
  siteOffsetX: number,
  siteOffsetZ: number,
  doorCenterX: number,
  floorY: number,
  doorZ: number,
  halfSpan: number,
  doorHeight: number,
  rotOffsetY: number,
  titleRu: string,
  titleTj: string
): void {
  const leafW = halfSpan - 0.12;
  const doorPivotGroup = new THREE.Group();
  doorPivotGroup.position.set(doorCenterX, floorY, doorZ);
  doorPivotGroup.rotation.y = rotOffsetY;

  const pairId = `${buildingId}_entrance_pair`;

  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * halfSpan, 0, 0);

    const frame = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(leafW, doorHeight, 0.1)),
      kit.darkWoodMat
    );
    frame.position.set(-side * leafW * 0.5, doorHeight * 0.5, 0);
    frame.castShadow = false;
    frame.frustumCulled = true;
    hinge.add(frame);

    const glassInset = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(leafW * 0.72, doorHeight * 0.68, 0.12)),
      ctx.glassCyanMat
    );
    glassInset.position.set(-side * leafW * 0.5, doorHeight * 0.54, 0);
    glassInset.castShadow = false;
    hinge.add(glassInset);

    const handle = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.55, 0.16)),
      ctx.darkIronMat
    );
    handle.position.set(-side * (leafW - 0.2), doorHeight * 0.45, 0);
    handle.castShadow = false;
    hinge.add(handle);

    doorPivotGroup.add(hinge);

    if (ctx.extras) {
      const doorId = `${buildingId}_main_door_${side > 0 ? 'r' : 'l'}`;
      const plaque: DoorPlaqueInfo = {
        id: doorId,
        buildingId,
        floor: 1,
        roomNumber: 'ВХОД',
        titleRu,
        titleTj,
        departmentRu: 'Главный вход в корпус',
        departmentTj: 'Даромадгоҳи асосии бино',
        statusMode: 'hall',
        siteX: siteOffsetX + doorCenterX,
        siteY: floorY + 1.5,
        siteZ: siteOffsetZ + doorZ,
      };
      frame.userData.doorPlaque = plaque;
      ctx.extras.doorPlaqueMeshes.push(frame);

      const prompt: ActiveInteractPrompt = {
        id: `interact_${doorId}`,
        kind: 'door',
        labelRu: 'Открыть / Закрыть вход',
        labelTj: 'Кушодан / Пӯшидани даромад',
        subRu: titleRu,
        subTj: titleTj,
        buildingId,
        floor: 1,
        doorId,
        roomTitleRu: titleRu,
        roomTitleTj: titleTj,
      };
      tagInteractable(frame, prompt, ctx.extras.interactableMeshes);
      tagInteractable(glassInset, prompt, ctx.extras.interactableMeshes);

      ctx.extras.interactiveDoors.push({
        id: doorId,
        buildingId,
        floor: 1,
        hingeGroup: hinge,
        closedAngle: 0,
        openAngle: side * 1.32,
        currentAngle: 0,
        siteX: siteOffsetX + doorCenterX,
        siteY: floorY,
        siteZ: siteOffsetZ + doorZ,
        plaque,
        manualState: null,
        pairId,
      });
    } else {
      hinge.rotation.y = side * 1.25;
    }
  }

  group.add(doorPivotGroup);
}

function addFurnishedClassroom(
  batch: FloorInstanceBatch,
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteOffsetX: number,
  siteOffsetZ: number,
  roomCx: number,
  roomCz: number,
  roomW: number,
  roomD: number,
  floorY: number,
  whiteboardFacingSouth = true
): void {
  const wbZ = whiteboardFacingSouth ? roomCz - roomD * 0.44 : roomCz + roomD * 0.44;
  const wb = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(Math.min(4.8, roomW * 0.52), 1.5, 0.08)),
    kit.whiteboardMat
  );
  wb.position.set(roomCx, floorY + 1.85, wbZ);
  if (!whiteboardFacingSouth) wb.rotation.y = Math.PI;
  wb.castShadow = false;
  wb.frustumCulled = true;
  group.add(wb);

  const wbYaw = whiteboardFacingSouth ? 0 : Math.PI;
  batch.addChalkTray(roomCx, floorY + 1.08, wbZ + (whiteboardFacingSouth ? 0.08 : -0.08), wbYaw, 1.05);
  batch.addProjector(roomCx, floorY + 3.16, roomCz + (whiteboardFacingSouth ? -0.4 : 0.4), wbYaw);
  batch.addTrashBin(roomCx - roomW * 0.42, floorY, wbZ + (whiteboardFacingSouth ? 0.45 : -0.45));
  batch.addPowerOutlet(roomCx + 0.9, floorY + 0.42, wbZ + (whiteboardFacingSouth ? 0.06 : -0.06), wbYaw);

  const podiumZ = whiteboardFacingSouth ? wbZ + 1.35 : wbZ - 1.35;
  batch.addDeskSet(roomCx + 1.2, floorY, podiumZ, whiteboardFacingSouth ? Math.PI : 0, true, false);
  addColliderCenter(
    ctx.spatial,
    siteOffsetX + roomCx + 1.2,
    siteOffsetZ + podiumZ,
    1.7,
    0.8,
    floorY,
    floorY + 1.2
  );

  const rowCols = roomW >= 11 ? [-3.4, 0, 3.4] : [-2.2, 2.2];
  const rowZs = whiteboardFacingSouth
    ? [roomCz - 0.5, roomCz + 1.45]
    : [roomCz + 0.5, roomCz - 1.45];
  const yaw = whiteboardFacingSouth ? 0 : Math.PI;

  batch.addLaptop(roomCx + 1.2, floorY + 0.78, podiumZ, whiteboardFacingSouth ? Math.PI : 0);

  let idx = 0;
  for (const dz of rowZs) {
    for (const ox of rowCols) {
      const dx = roomCx + ox;
      batch.addDeskSet(dx, floorY, dz, yaw, true, true, 1.15, 1.0);
      if (idx % 2 === 0) {
        batch.addLaptop(dx - 0.38, floorY + 0.78, dz, yaw);
        batch.addNotebook(dx + 0.36, floorY + 0.78, dz, yaw);
        batch.addPencilCase(dx + 0.56, floorY + 0.78, dz - 0.08, yaw);
        batch.addBackpack(dx - 0.58, floorY, dz + (whiteboardFacingSouth ? 0.88 : -0.88), yaw);
      } else {
        batch.addNotebook(dx - 0.36, floorY + 0.78, dz, yaw);
        batch.addLaptop(dx + 0.38, floorY + 0.78, dz, yaw);
        batch.addPencilCase(dx - 0.56, floorY + 0.78, dz + 0.08, yaw);
      }
      idx++;
      addColliderCenter(
        ctx.spatial,
        siteOffsetX + dx,
        siteOffsetZ + dz,
        2.05,
        0.72,
        floorY,
        floorY + 1.0
      );
    }
  }
}

function addReceptionDesk(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteOffsetX: number,
  siteOffsetZ: number,
  deskX: number,
  deskZ: number,
  floorY: number
): void {
  const counter = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 1.08, 1.15)),
    kit.darkWoodMat
  );
  counter.position.set(deskX, floorY + 0.54, deskZ);
  counter.castShadow = false;
  counter.receiveShadow = true;
  group.add(counter);

  const counterTop = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.0, 0.1, 1.3)),
    ctx.stoneWhiteMat
  );
  counterTop.position.set(deskX, floorY + 1.1, deskZ);
  counterTop.castShadow = false;
  group.add(counterTop);

  const monitor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.06)),
    ctx.darkIronMat
  );
  monitor.position.set(deskX, floorY + 1.38, deskZ - 0.18);
  monitor.castShadow = false;
  group.add(monitor);

  addColliderCenter(
    ctx.spatial,
    siteOffsetX + deskX,
    siteOffsetZ + deskZ,
    4.0,
    1.3,
    floorY,
    floorY + 1.6
  );
}

function addInteractiveLobbyKiosk(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  screenMat: THREE.Material,
  siteOffsetX: number,
  siteOffsetZ: number,
  kx: number,
  kz: number,
  floorY: number,
  rotY: number,
  prompt: ActiveInteractPrompt
): void {
  const kioskGroup = new THREE.Group();
  kioskGroup.position.set(kx, floorY, kz);
  kioskGroup.rotation.y = rotY;

  const base = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.48)),
    ctx.darkIronMat
  );
  base.position.set(0, 0.05, 0);
  base.castShadow = false;
  kioskGroup.add(base);

  const stand = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.42, 1.08, 0.24)),
    ctx.darkIronMat
  );
  stand.position.set(0, 0.62, -0.04);
  stand.castShadow = false;
  kioskGroup.add(stand);

  const bezel = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.66, 0.72, 0.08)),
    ctx.darkIronMat
  );
  bezel.position.set(0, 1.32, 0.04);
  bezel.rotation.x = -0.28;
  bezel.castShadow = false;
  kioskGroup.add(bezel);

  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.58, 0.62)),
    screenMat
  );
  screen.position.set(0, 1.33, 0.085);
  screen.rotation.x = -0.28;
  kioskGroup.add(screen);

  group.add(kioskGroup);

  addColliderCenter(
    ctx.spatial,
    siteOffsetX + kx,
    siteOffsetZ + kz,
    0.72,
    0.58,
    floorY,
    floorY + 1.8
  );

  if (ctx.extras) {
    tagInteractable(bezel, prompt, ctx.extras.interactableMeshes);
    tagInteractable(screen, prompt, ctx.extras.interactableMeshes);
  }
}

/**
 * 1. MAIN ACADEMIC BUILDING (7 Stories) — Enterable Ground Floor + Interactive Double Doors
 */
export function buildMainBuildingGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material,
  sideMat: THREE.Material
): void {
  const siteX = -86;
  const siteZ = 20;
  const floorY = 0.9;
  const wallH = 3.2;
  const midY = floorY + wallH * 0.5;

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 51.2, 17.2, floorY, 20);
  addFlatFloorZone(ctx.spatial, siteX + 20.5, siteZ + 10.6, 10.6, 3.2, floorY, 22);
  addRampFloorZone(
    ctx.spatial,
    siteX + 14.8,
    siteX + 26.2,
    siteZ + 12.0,
    siteZ + 16.0,
    floorY,
    0.08,
    'z',
    25
  );

  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(51.4, 17.4)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Ceiling slab split cleanly around East Stairwell opening (x: 18.8..25.6, z: -8.6..-1.0)
  const ceilingMain = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(44.6, 0.3, 17.6)),
    kit.plasterWallMat
  );
  ceilingMain.position.set(-3.5, floorY + wallH, 0);
  ceilingMain.castShadow = false;
  group.add(ceilingMain);

  const ceilingSe = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(7.0, 0.3, 9.8)),
    kit.plasterWallMat
  );
  ceilingSe.position.set(22.3, floorY + wallH, 3.9);
  ceilingSe.castShadow = false;
  group.add(ceilingSe);

  // Exterior shell walls (open doorway gap x: +18.3 .. +22.7) — occludeCamera = true for automatic 3P wall fade
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -8.8, 52.0, wallH, 0.45, exteriorMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, -25.8, midY, 0, 0.45, wallH, 18.0, sideMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, 25.8, midY, 0, 0.45, wallH, 18.0, sideMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, -3.85, midY, 8.8, 44.3, wallH, 0.45, exteriorMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, 24.35, midY, 8.8, 3.3, wallH, 0.45, exteriorMat, true, true, true);
  addBoxWall(
    group,
    ctx,
    siteX,
    siteZ,
    20.5,
    floorY + 2.95,
    8.8,
    4.6,
    0.55,
    0.45,
    ctx.stoneWhiteMat,
    false
  );

  const detailGroup = getOrCreateDetailGroup(group, ctx, 'rectorate_ground');
  const batch = new FloorInstanceBatch();

  for (let lx = -20; lx <= 22; lx += 8.4) {
    batch.addCeilingLed(lx, floorY + wallH - 0.16, 4.5, 0, 1.15, 1.25);
  }
  for (const cx of [-18, -5, 6]) {
    batch.addCeilingLed(cx, floorY + wallH - 0.16, -3.5, 0, 1.1, 1.3);
  }

  const northLiner = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(51.2, wallH)),
    kit.plasterWallMat
  );
  northLiner.position.set(0, midY, -8.56);
  detailGroup.add(northLiner);

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'rectorate',
    siteX,
    siteZ,
    20.5,
    floorY,
    8.8,
    2.0,
    2.55,
    0,
    'Главный вход · Ректорат',
    'Даромадгоҳи асосӣ · Раёсат'
  );

  for (const lx of [15.5, 22.8]) {
    const col = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.28, 0.32, wallH, 12)),
      ctx.stoneWhiteMat
    );
    col.position.set(lx, midY, 3.2);
    col.castShadow = false;
    detailGroup.add(col);
    addColliderCenter(ctx.spatial, siteX + lx, siteZ + 3.2, 0.65, 0.65, floorY, floorY + wallH);
  }
  const lobbyBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.12, 1.8, 3.8)),
    kit.noticeboardMat
  );
  lobbyBoard.position.set(25.45, floorY + 1.75, 1.5);
  lobbyBoard.castShadow = false;
  detailGroup.add(lobbyBoard);

  addReceptionDesk(detailGroup, ctx, kit, siteX, siteZ, 16.5, -1.5, floorY);

  addBoxWall(detailGroup, ctx, siteX, siteZ, -22.5, midY, 2.0, 6.2, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, -12.0, midY, 2.0, 9.4, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 0.0, midY, 2.0, 9.4, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 10.0, midY, 2.0, 5.2, wallH, 0.24, kit.plasterWallMat, true, false, true);

  addBoxWall(detailGroup, ctx, siteX, siteZ, -12.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 0.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 12.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat, true, false, true);

  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, -18.8, -3.3, 12.8, 10.2, floorY, true);
  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, -6.0, -3.3, 11.4, 10.2, floorY, true);
  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, 6.0, -3.3, 11.4, 10.2, floorY, true);

  // Honor Board, directional sign, extinguisher, water cooler, potted plants, trash bins, sconces, wall clock in Rectorate F1 Lobby
  const honorBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(2.6, 1.5, 0.1)),
    kit.honorBoardMat
  );
  honorBoard.position.set(16.5, floorY + 1.8, -8.46);
  honorBoard.castShadow = false;
  detailGroup.add(honorBoard);

  const f1DirSign = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.7, 0.52, 0.06)),
    kit.hallSignMats.rectorate
  );
  f1DirSign.position.set(17.3, floorY + 2.55, -5.8);
  f1DirSign.castShadow = false;
  detailGroup.add(f1DirSign);

  batch.addExtinguisher(15.3, floorY, -8.1);
  batch.addWaterCooler(24.9, floorY, 6.8, -Math.PI * 0.5);
  batch.addPlantPot(16.2, floorY, 7.6);
  batch.addPlantPot(24.8, floorY, 7.6);
  batch.addPlantPot(-24.4, floorY, 5.2);
  batch.addTrashBin(15.9, floorY, 7.8);
  batch.addTrashBin(24.8, floorY, 5.8);
  batch.addWallClock(19.6, floorY + 2.65, -8.48, 0);
  for (const sx of [-16, -6, 4, 14]) {
    batch.addWallSconce(sx, floorY + 2.45, 2.14, 0);
  }

  // Interactive E-Reception & Student Wall Kiosk + Cafeteria Menu Terminal
  addInteractiveLobbyKiosk(
    detailGroup,
    ctx,
    kit.ereceptionScreenMat,
    siteX,
    siteZ,
    13.8,
    3.6,
    floorY,
    0,
    {
      id: 'rect_ereception_kiosk',
      kind: 'ereception',
      labelRu: 'Электронная приёмная и Аллея славы',
      labelTj: 'Қабулгоҳи электронӣ ва Лавҳаи шараф',
      subRu: 'Отзывы студентов и обращения · Нажмите E',
      subTj: 'Фикру мулоҳиза ва дастовардҳо · E',
      buildingId: 'rectorate',
      floor: 1,
    }
  );
  addInteractiveLobbyKiosk(
    detailGroup,
    ctx,
    kit.cafeteriaScreenMat,
    siteX,
    siteZ,
    24.4,
    4.4,
    floorY,
    -Math.PI * 0.5,
    {
      id: 'rect_cafeteria_kiosk',
      kind: 'cafeteria',
      labelRu: 'Терминал меню столовой ДДҲБСТ',
      labelTj: 'Терминали менюи ошхонаи ДДҲБСТ',
      subRu: 'Блюда, цены и график работы · Нажмите E',
      subTj: 'Таомҳо, нарх ва реҷаи кор · E',
      buildingId: 'rectorate',
      floor: 1,
    }
  );

  batch.flushToGroup(detailGroup, ctx, kit);
}

/**
 * 2. 2ND ACADEMIC BUILDING (4 Stories) — Recessed Walkable Portico + Ground Floor
 */
export function buildSecondBuildingGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material
): void {
  const siteX = 40;
  const siteZ = -64;
  const floorY = 0.85;
  const wallH = 3.2;
  const midY = floorY + wallH * 0.5;

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 47.6, 14.6, floorY, 20);
  addFlatFloorZone(ctx.spatial, siteX, siteZ + 8.35, 9.2, 2.7, floorY, 22);
  addRampFloorZone(
    ctx.spatial,
    siteX - 4.6,
    siteX + 4.6,
    siteZ + 9.5,
    siteZ + 12.6,
    floorY,
    0.08,
    'z',
    25
  );

  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(47.8, 14.4)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const porticoFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(5.0, 2.2)),
    kit.marbleFloorMat
  );
  porticoFloor.rotation.x = -Math.PI * 0.5;
  porticoFloor.position.set(0, floorY + 0.025, 7.1);
  porticoFloor.receiveShadow = true;
  group.add(porticoFloor);

  // Ceiling slab split cleanly around East Stairwell opening (x: 18.0..24.1, z: -7.2..-0.4)
  const ceilingMain = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(42.2, 0.3, 14.6)),
    kit.plasterWallMat
  );
  ceilingMain.position.set(-3.0, floorY + wallH, 0);
  ceilingMain.castShadow = false;
  group.add(ceilingMain);
  const ceilingSe = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(6.0, 0.3, 7.6)),
    kit.plasterWallMat
  );
  ceilingSe.position.set(21.1, floorY + wallH, 3.4);
  ceilingSe.castShadow = false;
  group.add(ceilingSe);

  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.3, 48.5, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -13.25, midY, 7.3, 21.7, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 13.25, midY, 7.3, 21.7, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -2.45, midY, 6.65, 0.36, wallH, 1.5, ctx.stoneWhiteMat);
  addBoxWall(group, ctx, siteX, siteZ, 2.45, midY, 6.65, 0.36, wallH, 1.5, ctx.stoneWhiteMat);
  addBoxWall(group, ctx, siteX, siteZ, 0, floorY + 2.95, 6.15, 4.9, 0.52, 0.35, ctx.stoneWhiteMat, false);

  const transomGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.58, 0.12)),
    ctx.glassCyanMat
  );
  transomGlass.position.set(0, floorY + 2.45, 6.15);
  group.add(transomGlass);

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'northeast_main_hall',
    siteX,
    siteZ,
    0,
    floorY,
    6.15,
    2.0,
    2.45,
    0,
    'Вход во 2-й корпус',
    'Даромадгоҳи Бинои 2-юм'
  );

  const detailGroup = getOrCreateDetailGroup(group, ctx, 'northeast_main_hall_ground');
  const batch = new FloorInstanceBatch();

  for (let lx = -18; lx <= 18; lx += 9) {
    batch.addCeilingLed(lx, floorY + wallH - 0.16, 3.6, 0, 1.1, 1.15);
  }
  batch.addCeilingLed(0, floorY + wallH - 0.16, 6.7, 0, 1.4, 1.0);

  for (const cx of [-4.6, 4.6]) {
    const col = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.26, 0.3, wallH, 12)),
      ctx.stoneWhiteMat
    );
    col.position.set(cx, midY, 3.1);
    col.castShadow = false;
    detailGroup.add(col);
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + 3.1, 0.6, 0.6, floorY, floorY + wallH);
  }

  const noticeBoardNorth = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.2, 1.75, 0.14)),
    kit.noticeboardMat
  );
  noticeBoardNorth.position.set(4.5, floorY + 1.75, -6.96);
  noticeBoardNorth.castShadow = false;
  detailGroup.add(noticeBoardNorth);

  const noticeBoardCorridor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.4, 1.65, 0.14)),
    kit.noticeboardMat
  );
  noticeBoardCorridor.position.set(-10.8, floorY + 1.72, 1.98);
  noticeBoardCorridor.castShadow = false;
  detailGroup.add(noticeBoardCorridor);

  addReceptionDesk(detailGroup, ctx, kit, siteX, siteZ, -1.6, -2.8, floorY);

  addBoxWall(detailGroup, ctx, siteX, siteZ, -20.8, midY, 1.8, 5.6, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, -11.4, midY, 1.8, 7.6, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, -7.8, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 8.2, midY, 1.8, 3.0, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 15.2, midY, 1.8, 5.0, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 6.8, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 17.5, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat, true, false, true);

  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, -15.6, -2.7, 14.5, 8.6, floorY, true);
  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, 12.1, -2.7, 10.0, 8.6, floorY, true);

  const b2Honor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(2.4, 1.4, 0.1)),
    kit.honorBoardMat
  );
  b2Honor.position.set(-4.6, floorY + 1.75, -6.96);
  detailGroup.add(b2Honor);

  const b2Sign = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.6, 0.48, 0.06)),
    kit.hallSignMats.dekanat
  );
  b2Sign.position.set(16.8, floorY + 2.55, -4.4);
  detailGroup.add(b2Sign);

  batch.addExtinguisher(15.1, floorY, -6.6);
  batch.addWaterCooler(22.9, floorY, 5.8, -Math.PI * 0.5);
  batch.addPlantPot(-3.8, floorY, 5.8);
  batch.addPlantPot(3.8, floorY, 5.8);
  batch.addTrashBin(15.7, floorY, -6.5);
  batch.addWallClock(-1.6, floorY + 2.6, -6.98, 0);
  for (const sx of [-14, -4, 6, 14]) {
    batch.addWallSconce(sx, floorY + 2.45, 1.94, 0);
  }

  addInteractiveLobbyKiosk(
    detailGroup,
    ctx,
    kit.ereceptionScreenMat,
    siteX,
    siteZ,
    3.2,
    2.2,
    floorY,
    0,
    {
      id: 'b2_ereception_kiosk',
      kind: 'ereception',
      labelRu: 'Электронная приёмная и Аллея славы',
      labelTj: 'Қабулгоҳи электронӣ ва Лавҳаи шараф',
      subRu: 'Стена отзывов и идеи студентов · Нажмите E',
      subTj: 'Девори фикрҳо ва пешниҳодҳо · E',
      buildingId: 'northeast_main_hall',
      floor: 1,
    }
  );
  addInteractiveLobbyKiosk(
    detailGroup,
    ctx,
    kit.cafeteriaScreenMat,
    siteX,
    siteZ,
    -3.6,
    3.8,
    floorY,
    Math.PI * 0.5,
    {
      id: 'b2_cafeteria_kiosk',
      kind: 'cafeteria',
      labelRu: 'Меню студенческой столовой',
      labelTj: 'Менюи ошхонаи донишҷӯён',
      subRu: 'Горячие блюда, самбуса и комбо · Нажмите E',
      subTj: 'Хӯрокҳои гарм ва комбо · E',
      buildingId: 'northeast_main_hall',
      floor: 1,
    }
  );

  batch.flushToGroup(detailGroup, ctx, kit);
}

/**
 * 3. SCIENTIFIC LIBRARY (44, -12) — Enterable Reading Hall w/ Instanced Bookshelves & Lamps
 */
export function buildLibraryHallGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material
): void {
  const siteX = 44;
  const siteZ = -12;
  const floorY = 0.9;
  const wallH = 3.9;

  addFlatFloorZone(ctx.spatial, siteX, siteZ - 1.5, 10.4, 27.2, floorY, 20);
  addFlatFloorZone(ctx.spatial, siteX, siteZ + 12.5, 9.0, 7.6, floorY, 20);
  addRampFloorZone(
    ctx.spatial,
    siteX + 5.6,
    siteX + 8.4,
    siteZ + 5.2,
    siteZ + 9.8,
    floorY,
    0.55,
    'x',
    25
  );

  const hallFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(10.6, 27.2)),
    kit.oakFloorMat
  );
  hallFloor.rotation.x = -Math.PI * 0.5;
  hallFloor.position.set(0, floorY + 0.02, -1.5);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  const rotFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(5.3, 24, 0, Math.PI)),
    kit.marbleFloorMat
  );
  rotFloor.rotation.x = -Math.PI * 0.5;
  rotFloor.position.set(0, floorY + 0.025, 12.5);
  group.add(rotFloor);

  const ceilingSlab = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.8, 0.28, 27.6)),
    kit.plasterWallMat
  );
  ceilingSlab.position.set(0, floorY + wallH, -1.5);
  ceilingSlab.castShadow = false;
  group.add(ceilingSlab);

  const midY = floorY + wallH * 0.5;
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -15.3, 11.2, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -5.4, midY, -1.5, 0.45, wallH, 28.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 5.4, midY, -5.0, 0.45, wallH, 21.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 5.4, midY, 11.0, 0.45, wallH, 3.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 5.4, floorY + 3.4, 7.5, 0.45, 0.9, 4.2, ctx.stoneWhiteMat, false);

  for (const wz of [-11, -5, 1]) {
    for (const wx of [-5.52, 5.52]) {
      const win = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(0.12, 2.7, 3.6)),
        ctx.glassCyanMat
      );
      win.position.set(wx, floorY + 2.2, wz);
      group.add(win);
    }
  }

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'building_5_new',
    siteX,
    siteZ,
    5.4,
    floorY,
    7.5,
    1.85,
    2.75,
    Math.PI * 0.5,
    'Вход в Научную библиотеку',
    'Даромадгоҳи Китобхонаи илмӣ'
  );

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.85 + s * 0.4, 0.18, 5.4)),
      ctx.travertinePlinthMat
    );
    step.position.set(5.9 + s * 0.45, 0.52 + (2 - s) * 0.14, 7.5);
    step.castShadow = false;
    group.add(step);
  }

  const detailGroup = getOrCreateDetailGroup(group, ctx, 'building_5_new');
  const batch = new FloorInstanceBatch();

  for (let lz = -11; lz <= 9; lz += 5) {
    batch.addCeilingLed(0, floorY + wallH - 0.16, lz, 0, 1.4, 1.3);
  }

  // Instanced Bookshelves along West wall + North wall
  for (const bz of [-12.2, -8.4, -4.6, -0.8, 3.0]) {
    batch.addBookshelf(-4.35, floorY, bz, Math.PI * 0.5, 1.4, 1.15, 1.6);
    addColliderCenter(ctx.spatial, siteX - 4.35, siteZ + bz, 0.8, 2.8, floorY, floorY + 2.5);
  }
  batch.addBookshelf(1.0, floorY, -14.1, 0, 2.7, 1.15, 1.6);
  addColliderCenter(ctx.spatial, siteX + 1.0, siteZ - 14.1, 5.6, 0.8, floorY, floorY + 2.5);

  // Circulation Desk
  const circDesk = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.1, 1.06, 3.4)),
    kit.darkWoodMat
  );
  circDesk.position.set(2.4, floorY + 0.53, 10.2);
  circDesk.castShadow = false;
  detailGroup.add(circDesk);
  addColliderCenter(ctx.spatial, siteX + 2.4, siteZ + 10.2, 1.1, 3.4, floorY, floorY + 1.2);
  batch.addMonitor(2.4, floorY + 1.32, 10.2, -Math.PI * 0.5, 1.1, 1.1);

  // Reading tables + green lamps + instanced chairs
  const lampStemGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.42, 8));
  const lampShadeGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 10));
  for (const [tx, tz] of [
    [0.8, -10.5],
    [0.8, -4.5],
    [0.8, 1.5],
    [0.0, 12.2],
  ]) {
    batch.addDeskSet(tx, floorY, tz, 0, false, false, 1.5, 2.0);
    for (const czOff of [-1.02, 1.02]) {
      for (const cxOff of [-0.68, 0.68]) {
        batch.addChair(tx + cxOff, floorY, tz + czOff, czOff > 0 ? 0 : Math.PI);
      }
    }
    const lampStem = new THREE.Mesh(lampStemGeo, ctx.darkIronMat);
    lampStem.position.set(tx, floorY + 1.0, tz);
    lampStem.castShadow = false;
    detailGroup.add(lampStem);

    const lampShade = new THREE.Mesh(lampShadeGeo, kit.lampShadeMat);
    lampShade.position.set(tx, floorY + 1.24, tz);
    lampShade.castShadow = false;
    detailGroup.add(lampShade);

    addColliderCenter(ctx.spatial, siteX + tx, siteZ + tz, 2.6, 1.5, floorY, floorY + 1.2);
  }

  batch.addExtinguisher(4.8, floorY, 11.4);
  batch.addWaterCooler(4.6, floorY, -14.0, -Math.PI * 0.5);
  batch.addPlantPot(-4.4, floorY, 12.2);
  batch.addPlantPot(4.2, floorY, 12.2);
  batch.addWallClock(0.0, floorY + 2.9, -15.02, 0);

  batch.flushToGroup(detailGroup, ctx, kit);
}

/**
 * 4. TECHNOPARK & INNOVATION HUB (46, 19) — Interactive Doors, 3D Printers, Stands & Instanced Labs
 */
export function buildTechnoparkBuilding(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  roofMat: THREE.Material
): void {
  const siteX = 46;
  const siteZ = 19;
  const floorY = 0.9;
  const wallH = 4.2;
  const midY = floorY + wallH * 0.5;

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 23.2, 10.2, floorY, 22);
  addRampFloorZone(
    ctx.spatial,
    siteX - 2.8,
    siteX + 2.8,
    siteZ + 5.4,
    siteZ + 7.8,
    floorY,
    0.55,
    'z',
    26
  );

  const plinth = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(25.4, 0.9, 12.2)),
    ctx.travertinePlinthMat
  );
  plinth.position.set(0, 0.45, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(5.6, 0.18, 0.75 + s * 0.45)),
      ctx.stoneWhiteMat
    );
    step.position.set(0, 0.52 + (2 - s) * 0.14, 6.0 + s * 0.48);
    step.castShadow = false;
    group.add(step);
  }

  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(23.6, 10.6)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(24.2, 0.3, 11.2)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  ceiling.castShadow = false;
  group.add(ceiling);

  addBoxWall(group, ctx, siteX, siteZ, 0, floorY + 0.55, -5.3, 24.0, 1.1, 0.36, kit.plasterWallMat, true, true, true);
  const northGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(23.6, 3.0, 0.12)),
    ctx.glassCyanMat
  );
  northGlass.position.set(0, floorY + 2.6, -5.3);
  group.add(northGlass);

  addBoxWall(group, ctx, siteX, siteZ, -11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, 11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat, true, true, true);
  for (const sx of [-11.8, 11.8]) {
    const sGlass = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.12, 3.0, 10.6)),
      ctx.glassCyanMat
    );
    sGlass.position.set(sx, floorY + 2.6, 0);
    group.add(sGlass);
    addColliderCenter(ctx.spatial, siteX + sx, siteZ, 0.45, 11.0, floorY, floorY + wallH);
  }
  addColliderCenter(ctx.spatial, siteX, siteZ - 5.3, 24.0, 0.45, floorY, floorY + wallH);

  addBoxWall(group, ctx, siteX, siteZ, -7.0, floorY + 0.55, 5.3, 10.0, 1.1, 0.36, kit.plasterWallMat, true, true, true);
  addBoxWall(group, ctx, siteX, siteZ, 7.0, floorY + 0.55, 5.3, 10.0, 1.1, 0.36, kit.plasterWallMat, true, true, true);
  addColliderCenter(ctx.spatial, siteX - 7.0, siteZ + 5.3, 10.0, 0.45, floorY, floorY + wallH);
  addColliderCenter(ctx.spatial, siteX + 7.0, siteZ + 5.3, 10.0, 0.45, floorY, floorY + wallH);

  for (const gx of [-7.0, 7.0]) {
    const fGlass = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(9.6, 3.0, 0.12)),
      ctx.glassCyanMat
    );
    fGlass.position.set(gx, floorY + 2.6, 5.3);
    group.add(fGlass);
  }

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'east_rotunda_hall',
    siteX,
    siteZ,
    0,
    floorY,
    5.3,
    1.85,
    2.75,
    0,
    'Вход в Технопарк ДДҲБСТ',
    'Даромадгоҳи Парки технологӣ'
  );

  for (let px = -11.8; px <= 11.8; px += 4.72) {
    for (const pz of [-5.5, 5.5]) {
      const col = new THREE.Mesh(
        ctx.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, wallH, 12)),
        ctx.stoneWhiteMat
      );
      col.position.set(px, midY, pz);
      col.castShadow = false;
      group.add(col);
    }
  }

  const eaves = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(25.2, 0.38, 12.4)),
    ctx.stoneWhiteMat
  );
  eaves.position.set(0, floorY + wallH + 0.18, 0);
  group.add(eaves);

  const techSignMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: createBuildingSignTexture(
        ctx.registry,
        ctx.maxAnisotropy,
        'ТЕХНОПАРК ДДҲБСТ',
        'IT · INNOVATION HUB · STARTUPS',
        '#0f172a',
        '#f8fafc',
        '#38bdf8'
      ),
      emissiveMap: createBuildingSignTexture(
        ctx.registry,
        ctx.maxAnisotropy,
        'ТЕХНОПАРК ДДҲБСТ',
        'IT · INNOVATION HUB · STARTUPS',
        '#0f172a',
        '#f8fafc',
        '#38bdf8'
      ),
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.45,
      roughness: 0.3,
    })
  );
  ctx.nightEmissiveMaterials.push(techSignMat);
  const techSignBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.6, 1.35, 0.24)),
    techSignMat
  );
  techSignBoard.position.set(0, floorY + wallH + 0.92, 6.18);
  group.add(techSignBoard);

  const roofShape = new THREE.ConeGeometry(14.5, 2.8, 4, 1);
  roofShape.rotateY(Math.PI * 0.25);
  const roof = new THREE.Mesh(ctx.trackGeo(roofShape), roofMat);
  roof.scale.set(1.25, 1.0, 0.62);
  roof.position.set(0, floorY + wallH + 1.72, 0);
  roof.castShadow = true;
  group.add(roof);

  // Culled Interior Details Group (40m dynamic visibility)
  const detailGroup = getOrCreateDetailGroup(group, ctx, 'east_rotunda_hall');
  const batch = new FloorInstanceBatch();

  for (const lx of [-7.5, 0, 7.5]) {
    batch.addCeilingLed(lx, floorY + wallH - 0.16, 0, 0, 1.8, 1.1);
  }

  // Presentation Display (interactive)
  const wallScreen = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.8, 2.0, 0.12)),
    kit.techScreenMat
  );
  wallScreen.position.set(6.5, floorY + 2.2, -4.9);
  wallScreen.castShadow = false;
  detailGroup.add(wallScreen);
  if (ctx.extras) {
    tagInteractable(
      wallScreen,
      {
        id: 'tp_wall_screen',
        kind: 'computer',
        labelRu: 'Стартап-стенд Технопарка',
        labelTj: 'Стенди стартапҳои Технопарк',
        subRu: 'Инновационные проекты ДДҲБСТ · Нажмите E',
        subTj: 'Лоиҳаҳои инноватсионӣ · E',
        buildingId: 'east_rotunda_hall',
        floor: 1,
      },
      ctx.extras.interactableMeshes
    );
  }

  // Server Rack
  const serverRack = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.1, 2.2, 0.9)),
    ctx.darkIronMat
  );
  serverRack.position.set(-10.4, floorY + 1.1, -4.1);
  serverRack.castShadow = false;
  detailGroup.add(serverRack);
  const rackScreen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.75, 0.45)),
    kit.techScreenMat
  );
  rackScreen.position.set(-10.4, floorY + 1.5, -3.63);
  detailGroup.add(rackScreen);
  addColliderCenter(ctx.spatial, siteX - 10.4, siteZ - 4.1, 1.2, 1.0, floorY, floorY + 2.4);

  // Computer Lab Rows (Instanced)
  for (const [dx, dz] of [
    [-7.6, -1.8],
    [-4.2, -1.8],
    [-7.6, 1.6],
    [-4.2, 1.6],
  ]) {
    batch.addDeskSet(dx, floorY, dz, 0, false, false, 1.5, 1.35);
    batch.addPowerOutlet(dx, floorY + 0.4, dz - 0.34, 0);
    for (const mx of [-0.62, 0.62]) {
      batch.addMonitor(dx + mx, floorY + 1.08, dz - 0.16, 0, 1.45, 1.3);
      batch.addChair(dx + mx, floorY, dz + 0.76, 0);
      batch.addNotebook(dx + mx, floorY + 0.78, dz + 0.16, 0);
      batch.addPencilCase(dx + mx + 0.22, floorY + 0.78, dz + 0.16, 0);
    }
    batch.addBackpack(dx - 0.85, floorY, dz + 0.85, 0);
    addColliderCenter(ctx.spatial, siteX + dx, siteZ + dz, 2.6, 1.1, floorY, floorY + 1.4);
  }

  // Innovation Table
  const collabTable = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.1, 2.0)),
    kit.woodMat
  );
  collabTable.position.set(5.4, floorY + 0.78, 0.2);
  collabTable.castShadow = false;
  detailGroup.add(collabTable);

  const collabBase = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 0.74, 1.4)),
    ctx.darkIronMat
  );
  collabBase.position.set(5.4, floorY + 0.37, 0.2);
  collabBase.castShadow = false;
  detailGroup.add(collabBase);

  const hubDisplay = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.5, 0.55, 0.08)),
    kit.techScreenMat
  );
  hubDisplay.position.set(5.4, floorY + 1.12, 0.2);
  detailGroup.add(hubDisplay);

  for (const czOff of [-1.25, 1.25]) {
    for (const cxOff of [-1.3, 0, 1.3]) {
      batch.addChair(5.4 + cxOff, floorY, 0.2 + czOff, czOff > 0 ? 0 : Math.PI);
    }
  }
  addColliderCenter(ctx.spatial, siteX + 5.4, siteZ + 0.2, 4.4, 2.1, floorY, floorY + 1.4);

  // 2 Interactive 3D Printers + Prototyping Pedestals (East Wing)
  const orangeFilamentMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, emissive: 0xb45309, emissiveIntensity: 0.25 })
  );
  for (const [idx, px, pz] of [
    [1, 9.5, -2.5],
    [2, 9.5, 2.2],
  ] as Array<[number, number, number]>) {
    const table = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(1.3, 0.85, 1.1)), kit.darkWoodMat);
    table.position.set(px, floorY + 0.425, pz);
    table.castShadow = false;
    detailGroup.add(table);

    const enclosure = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.74, 0.78, 0.7)), ctx.darkIronMat);
    enclosure.position.set(px, floorY + 1.24, pz);
    enclosure.castShadow = false;
    detailGroup.add(enclosure);

    const glassDoor = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.06, 0.62, 0.56)), ctx.glassCyanMat);
    glassDoor.position.set(px - 0.35, floorY + 1.24, pz);
    detailGroup.add(glassDoor);

    const printModel = new THREE.Mesh(ctx.trackGeo(new THREE.ConeGeometry(0.14, 0.28, 6)), orangeFilamentMat);
    printModel.position.set(px, floorY + 1.06, pz);
    detailGroup.add(printModel);

    const lcd = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(0.05, 0.14, 0.22)), kit.techScreenMat);
    lcd.position.set(px - 0.38, floorY + 0.94, pz + 0.2);
    detailGroup.add(lcd);

    addColliderCenter(ctx.spatial, siteX + px, siteZ + pz, 1.35, 1.15, floorY, floorY + 1.8);

    if (ctx.extras) {
      tagInteractable(
        enclosure,
        {
          id: `tp_3dprinter_${idx}`,
          kind: 'printer',
          labelRu: `3D-принтер №${idx} · Аддитивные технологии`,
          labelTj: `3D-принтери №${idx} · Технологияи аддитивӣ`,
          subRu: 'Лаборатория прототипирования · Нажмите E',
          subTj: 'Озмоишгоҳи прототипсозӣ · E',
          buildingId: 'east_rotunda_hall',
          floor: 1,
        },
        ctx.extras.interactableMeshes
      );
    }
  }

  // Exhibition Startup Project Stands: Mars Mission Simulator, VtorTj, Ватан 360
  const expoProjects: Array<{
    sx: number;
    projectId: 'mars' | 'vtortj' | 'vatan360';
    titleRu: string;
    titleTj: string;
    subRu: string;
    subTj: string;
    mat: THREE.Material;
  }> = [
    {
      sx: -3.2,
      projectId: 'mars',
      titleRu: 'Стенд: Mars Mission Simulator',
      titleTj: 'Стенд: Mars Mission Simulator',
      subRu: '3D симулятор марсохода · Нажмите E',
      subTj: '3D симулятори марсгард · E',
      mat: kit.projectExpoMats.mars,
    },
    {
      sx: 0.0,
      projectId: 'vtortj',
      titleRu: 'Стенд: VtorTj',
      titleTj: 'Стенд: VtorTj',
      subRu: 'Эко-платформа переработки · Нажмите E',
      subTj: 'Платформаи экологии коркард · E',
      mat: kit.projectExpoMats.vtortj,
    },
    {
      sx: 3.2,
      projectId: 'vatan360',
      titleRu: 'Стенд: Ватан 360',
      titleTj: 'Стенд: Ватан 360',
      subRu: '360° туры по Таджикистану · Нажмите E',
      subTj: 'Сайри 360° ба Тоҷикистон · E',
      mat: kit.projectExpoMats.vatan360,
    },
  ];

  for (const proj of expoProjects) {
    const stand = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(1.05, 1.25, 0.22)),
      ctx.darkIronMat
    );
    stand.position.set(proj.sx, floorY + 0.625, -3.8);
    stand.castShadow = false;
    detailGroup.add(stand);

    const board = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(1.12, 0.84, 0.08)),
      proj.mat
    );
    board.position.set(proj.sx, floorY + 1.52, -3.8);
    board.castShadow = false;
    detailGroup.add(board);

    addColliderCenter(ctx.spatial, siteX + proj.sx, siteZ - 3.8, 1.15, 0.4, floorY, floorY + 1.9);

    if (ctx.extras) {
      const prompt: ActiveInteractPrompt = {
        id: `tp_expo_${proj.projectId}`,
        kind: 'project_expo',
        projectId: proj.projectId,
        labelRu: proj.titleRu,
        labelTj: proj.titleTj,
        subRu: proj.subRu,
        subTj: proj.subTj,
        buildingId: 'east_rotunda_hall',
        floor: 1,
      };
      tagInteractable(stand, prompt, ctx.extras.interactableMeshes);
      tagInteractable(board, prompt, ctx.extras.interactableMeshes);
    }
  }

  batch.addExtinguisher(-11.0, floorY, 4.4);
  batch.addWaterCooler(10.8, floorY, 4.4, -Math.PI * 0.5);
  batch.addTrashBin(-10.4, floorY, 4.4);
  batch.addTrashBin(10.2, floorY, 4.4);
  batch.addWindowBlind(-7.0, floorY + 3.85, 5.15, 0, 1.5);
  batch.addWindowBlind(7.0, floorY + 3.85, 5.15, 0, 1.5);
  batch.addPlantPot(-10.8, floorY, -1.2);
  batch.addPlantPot(10.8, floorY, -4.2);
  batch.addWallClock(0.0, floorY + 3.1, -5.05, 0);

  batch.flushToGroup(detailGroup, ctx, kit);
}

/**
 * 5. 5TH ACADEMIC BUILDING (46, -94) — Ground Floor w/ Stairwell Cutout & Interactive Doors
 */
export function buildFifthBuildingGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material
): void {
  const siteX = 46;
  const siteZ = -94;
  const floorY = 0.65;
  const wallH = 3.35;
  const midY = floorY + wallH * 0.5;

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 27.6, 14.4, floorY, 20);
  addRampFloorZone(
    ctx.spatial,
    siteX - 3.2,
    siteX + 3.2,
    siteZ + 7.5,
    siteZ + 10.2,
    floorY,
    0.08,
    'z',
    25
  );

  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(27.8, 14.6)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Ground-floor ceiling split cleanly around East Stairwell void (x: 8.4..13.6, z: -7.0..-0.3)
  const ceilMain = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(22.4, 0.28, 14.8)),
    kit.plasterWallMat
  );
  ceilMain.position.set(-2.8, floorY + wallH, 0);
  ceilMain.castShadow = false;
  group.add(ceilMain);

  const ceilSe = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(5.4, 0.28, 7.6)),
    kit.plasterWallMat
  );
  ceilSe.position.set(11.1, floorY + wallH, 3.5);
  ceilSe.castShadow = false;
  group.add(ceilSe);

  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.3, 28.2, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -13.9, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 13.9, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -8.05, midY, 7.3, 12.1, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 8.05, midY, 7.3, 12.1, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 0, floorY + 3.05, 7.3, 4.2, 0.55, 0.45, ctx.stoneWhiteMat, false);

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'south_stadium_pavilion',
    siteX,
    siteZ,
    0,
    floorY,
    7.3,
    1.85,
    2.65,
    0,
    'Вход в 5-й корпус',
    'Даромадгоҳи Бинои 5-ум'
  );

  const detailGroup = getOrCreateDetailGroup(group, ctx, 'south_stadium_pavilion_ground');
  const batch = new FloorInstanceBatch();

  for (const lx of [-8.5, 0, 8.5]) {
    batch.addCeilingLed(lx, floorY + wallH - 0.16, 3.2, 0, 1.1, 1.15);
  }

  addReceptionDesk(detailGroup, ctx, kit, siteX, siteZ, -1.5, 2.2, floorY);

  addBoxWall(detailGroup, ctx, siteX, siteZ, -11.4, midY, 1.2, 4.6, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, -1.8, midY, 1.2, 9.6, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 6.2, midY, 1.2, 3.4, wallH, 0.24, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, -1.5, midY, -3.0, 0.24, wallH, 8.4, kit.plasterWallMat, true, false, true);
  addBoxWall(detailGroup, ctx, siteX, siteZ, 8.0, midY, -3.0, 0.24, wallH, 8.4, kit.plasterWallMat, true, false, true);

  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, -7.5, -3.0, 11.4, 8.0, floorY, true);
  addFurnishedClassroom(batch, detailGroup, ctx, kit, siteX, siteZ, 3.2, -3.0, 8.6, 8.0, floorY, true);

  const b5Honor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(2.2, 1.35, 0.1)),
    kit.honorBoardMat
  );
  b5Honor.position.set(11.1, floorY + 1.75, 1.32);
  detailGroup.add(b5Honor);

  batch.addExtinguisher(7.6, floorY, 6.4);
  batch.addWaterCooler(-12.9, floorY, 6.2, Math.PI * 0.5);
  batch.addPlantPot(-3.4, floorY, 6.4);
  batch.addPlantPot(3.4, floorY, 6.4);
  batch.addWallClock(0.0, floorY + 2.7, 1.32, 0);

  batch.flushToGroup(detailGroup, ctx, kit);
}

/**
 * 6. SPORTS HALL / GYMNASIUM (19, -94) — Basketball, Volleyball & Indoor Futsal Goals
 */
export function buildSportsHallGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material
): void {
  const siteX = 19;
  const siteZ = -94;
  const floorY = 0.65;
  const wallH = 4.2;
  const midY = floorY + wallH * 0.5;

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 21.4, 15.2, floorY, 20);
  addRampFloorZone(
    ctx.spatial,
    siteX - 3.0,
    siteX + 3.0,
    siteZ + 7.8,
    siteZ + 10.6,
    floorY,
    0.08,
    'z',
    25
  );

  const courtFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(21.2, 15.0)),
    kit.sportsCourtMat
  );
  courtFloor.rotation.x = -Math.PI * 0.5;
  courtFloor.position.set(0, floorY + 0.02, 0);
  courtFloor.receiveShadow = true;
  group.add(courtFloor);

  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(21.4, 0.28, 15.2)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  ceiling.castShadow = false;
  group.add(ceiling);

  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.7, 22.0, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -10.8, floorY + 0.45, 0, 0.42, 0.9, 15.6, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 10.8, floorY + 0.45, 0, 0.42, 0.9, 15.6, exteriorMat);
  addColliderCenter(ctx.spatial, siteX - 10.8, siteZ, 0.5, 15.6, floorY, floorY + wallH);
  addColliderCenter(ctx.spatial, siteX + 10.8, siteZ, 0.5, 15.6, floorY, floorY + wallH);

  for (const sx of [-10.8, 10.8]) {
    const sideGlass = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.12, 3.1, 14.8)),
      ctx.glassCyanMat
    );
    sideGlass.position.set(sx, floorY + 2.45, 0);
    group.add(sideGlass);
  }

  addBoxWall(group, ctx, siteX, siteZ, -6.5, floorY + 0.45, 7.7, 9.0, 0.9, 0.42, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 6.5, floorY + 0.45, 7.7, 9.0, 0.9, 0.42, exteriorMat);
  addColliderCenter(ctx.spatial, siteX - 6.5, siteZ + 7.7, 9.0, 0.5, floorY, floorY + wallH);
  addColliderCenter(ctx.spatial, siteX + 6.5, siteZ + 7.7, 9.0, 0.5, floorY, floorY + wallH);

  for (const gx of [-6.5, 6.5]) {
    const fGlass = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(8.6, 3.1, 0.12)),
      ctx.glassCyanMat
    );
    fGlass.position.set(gx, floorY + 2.45, 7.7);
    group.add(fGlass);
  }

  addInteractiveEntranceDoubleDoors(
    group,
    ctx,
    kit,
    'sports_gym',
    siteX,
    siteZ,
    0,
    floorY,
    7.7,
    1.85,
    2.75,
    0,
    'Вход в Спортзал ДДҲБСТ',
    'Даромадгоҳи Толори варзишӣ'
  );

  // Culled Interior Sports Equipment
  const detailGroup = getOrCreateDetailGroup(group, ctx, 'sports_gym');
  const batch = new FloorInstanceBatch();

  for (const lx of [-6.0, 0, 6.0]) {
    batch.addCeilingLed(lx, floorY + wallH - 0.16, 0, 0, 1.5, 1.5);
  }

  // Basketball Hoops at West (-9.8) and East (+9.8) ends
  for (const hx of [-9.8, 9.8]) {
    const dir = hx < 0 ? 1 : -1;
    const pole = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8)),
      ctx.darkIronMat
    );
    pole.position.set(hx, floorY + 1.6, 0);
    pole.castShadow = false;
    detailGroup.add(pole);

    const board = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.08, 1.15, 1.85)),
      ctx.stoneWhiteMat
    );
    board.position.set(hx + dir * 0.42, floorY + 2.95, 0);
    board.castShadow = false;
    detailGroup.add(board);

    const rim = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.28, 0.03, 8, 16)),
      ctx.darkIronMat
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(hx + dir * 0.74, floorY + 2.58, 0);
    detailGroup.add(rim);
  }

  // Indoor Mini-Football / Futsal Goals at West (-9.1) and East (+9.1)
  const netMat = ctx.trackMat(
    new THREE.MeshBasicMaterial({
      map: createGoalNetTexture(ctx.registry, ctx.maxAnisotropy),
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  for (const gx of [-9.0, 9.0]) {
    const dir = gx < 0 ? 1 : -1;
    const goalGrp = new THREE.Group();
    goalGrp.position.set(gx, floorY, 0);

    for (const gz of [-1.5, 1.5]) {
      const post = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 8)), ctx.stoneWhiteMat);
      post.position.set(0, 1.0, gz);
      goalGrp.add(post);

      const backLeg = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8)), ctx.stoneWhiteMat);
      backLeg.rotation.z = Math.PI * 0.5;
      backLeg.position.set(-dir * 0.5, 0.05, gz);
      goalGrp.add(backLeg);
    }
    const crossbar = new THREE.Mesh(ctx.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.05, 8)), ctx.stoneWhiteMat);
    crossbar.rotation.x = Math.PI * 0.5;
    crossbar.position.set(0, 2.0, 0);
    goalGrp.add(crossbar);

    const netBack = new THREE.Mesh(ctx.trackGeo(new THREE.PlaneGeometry(3.0, 2.0)), netMat);
    netBack.rotation.y = Math.PI * 0.5;
    netBack.position.set(-dir * 0.9, 1.0, 0);
    goalGrp.add(netBack);

    detailGroup.add(goalGrp);
  }

  // Spectator benches + Wall Scoreboard + Safety/Court Props (Clear Center for Indoor Mini-Football)
  for (const bx of [-5.2, 5.2]) {
    const bench = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.48, 0.72)),
      kit.woodMat
    );
    bench.position.set(bx, floorY + 0.24, -6.5);
    bench.castShadow = false;
    detailGroup.add(bench);
    addColliderCenter(ctx.spatial, siteX + bx, siteZ - 6.5, 4.4, 0.75, floorY, floorY + 0.8);
  }

  const scoreboard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.2, 1.35, 0.14)),
    kit.techScreenMat
  );
  scoreboard.position.set(0, floorY + 2.85, -7.35);
  detailGroup.add(scoreboard);

  batch.addExtinguisher(-9.9, floorY, -6.9);
  batch.addWaterCooler(9.9, floorY, -6.9, 0);
  batch.addWallClock(6.2, floorY + 2.85, -7.38, 0);

  batch.flushToGroup(detailGroup, ctx, kit);
}
