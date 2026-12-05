import * as THREE from 'three';
import {
  type CampusSpatialMap,
  addColliderCenter,
  addFlatFloorZone,
  addRampFloorZone,
} from './campusCollision';
import {
  TextureRegistry,
  createBookshelfTexture,
  createMarbleFloorTexture,
  createNoticeboardTexture,
  createWoodFloorTexture,
  createWhiteboardTexture,
} from './textures';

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
  ceilingLightMat: THREE.MeshStandardMaterial;
  lampShadeMat: THREE.MeshStandardMaterial;
}

export function createSharedInteriorKit(
  ctx: InteriorBuildContext
): SharedInteriorKit {
  const { registry, maxAnisotropy, trackMat, nightEmissiveMaterials } = ctx;

  const marbleFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createMarbleFloorTexture(registry, maxAnisotropy, 10, 4),
      roughness: 0.28,
      metalness: 0.08,
    })
  );
  const oakFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createWoodFloorTexture(registry, maxAnisotropy, '#b37b46', 6, 4),
      roughness: 0.48,
      metalness: 0.04,
    })
  );
  const mapleCourtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createWoodFloorTexture(registry, maxAnisotropy, '#d69f61', 4, 9),
      roughness: 0.36,
      metalness: 0.05,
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
  nightEmissiveMaterials.push(ceilingLightMat, lampShadeMat);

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
    ceilingLightMat,
    lampShadeMat,
  };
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
  registerCollider = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(ctx.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(cx, cy, cz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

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

function addOpenDoubleDoors(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  doorCenterX: number,
  floorY: number,
  doorZ: number,
  halfSpan: number,
  doorHeight: number,
  rotOffsetY = 0
): void {
  const leafW = halfSpan - 0.12;
  const doorPivotGroup = new THREE.Group();
  doorPivotGroup.position.set(doorCenterX, floorY, doorZ);
  doorPivotGroup.rotation.y = rotOffsetY;

  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * halfSpan, 0, 0);
    // Swung wide open inward (~72 deg)
    hinge.rotation.y = side * 1.25;

    const frame = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(leafW, doorHeight, 0.1)),
      kit.darkWoodMat
    );
    frame.position.set(-side * leafW * 0.5, doorHeight * 0.5, 0);
    hinge.add(frame);

    const glassInset = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(leafW * 0.72, doorHeight * 0.68, 0.12)),
      ctx.glassCyanMat
    );
    glassInset.position.set(-side * leafW * 0.5, doorHeight * 0.54, 0);
    hinge.add(glassInset);

    const handle = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.08, 0.55, 0.16)),
      ctx.darkIronMat
    );
    handle.position.set(-side * (leafW - 0.2), doorHeight * 0.45, 0);
    hinge.add(handle);

    doorPivotGroup.add(hinge);
  }

  group.add(doorPivotGroup);
}

function addFurnishedClassroom(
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
  // Whiteboard on north or south interior wall
  const wbZ = whiteboardFacingSouth ? roomCz - roomD * 0.44 : roomCz + roomD * 0.44;
  const wb = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(Math.min(4.8, roomW * 0.52), 1.5, 0.08)),
    kit.whiteboardMat
  );
  wb.position.set(roomCx, floorY + 1.85, wbZ);
  if (!whiteboardFacingSouth) wb.rotation.y = Math.PI;
  group.add(wb);

  // Teacher's podium / desk
  const podiumZ = whiteboardFacingSouth ? wbZ + 1.35 : wbZ - 1.35;
  const podium = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.6, 0.88, 0.85)),
    kit.darkWoodMat
  );
  podium.position.set(roomCx + 1.2, floorY + 0.44, podiumZ);
  group.add(podium);
  addColliderCenter(
    ctx.spatial,
    siteOffsetX + roomCx + 1.2,
    siteOffsetZ + podiumZ,
    1.6,
    0.85,
    floorY,
    floorY + 1.2
  );

  // Student desk & chair rows
  const rowCols = roomW >= 11 ? [-3.4, 0, 3.4] : [-2.2, 2.2];
  const rowZs = whiteboardFacingSouth
    ? [roomCz - 0.5, roomCz + 1.45]
    : [roomCz + 0.5, roomCz - 1.45];

  const deskGeo = ctx.trackGeo(new THREE.BoxGeometry(2.1, 0.08, 0.72));
  const deskLegGeo = ctx.trackGeo(new THREE.BoxGeometry(1.9, 0.7, 0.56));
  const chairSeatGeo = ctx.trackGeo(new THREE.BoxGeometry(0.55, 0.08, 0.5));
  const chairBackGeo = ctx.trackGeo(new THREE.BoxGeometry(0.55, 0.44, 0.07));

  for (const dz of rowZs) {
    for (const dxOffset of rowCols) {
      const dx = roomCx + dxOffset;
      const deskTop = new THREE.Mesh(deskGeo, kit.woodMat);
      deskTop.position.set(dx, floorY + 0.74, dz);
      group.add(deskTop);

      const deskBase = new THREE.Mesh(deskLegGeo, ctx.darkIronMat);
      deskBase.position.set(dx, floorY + 0.35, dz);
      group.add(deskBase);

      addColliderCenter(
        ctx.spatial,
        siteOffsetX + dx,
        siteOffsetZ + dz,
        2.1,
        0.72,
        floorY,
        floorY + 1.0
      );

      for (const cxOff of [-0.55, 0.55]) {
        const chairZ = dz + (whiteboardFacingSouth ? 0.62 : -0.62);
        const seat = new THREE.Mesh(chairSeatGeo, kit.chairFabricMat);
        seat.position.set(dx + cxOff, floorY + 0.44, chairZ);
        group.add(seat);

        const back = new THREE.Mesh(chairBackGeo, kit.chairFabricMat);
        back.position.set(
          dx + cxOff,
          floorY + 0.66,
          chairZ + (whiteboardFacingSouth ? 0.22 : -0.22)
        );
        group.add(back);
      }
    }
  }
}

function addReceptionDeskAndStair(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  siteOffsetX: number,
  siteOffsetZ: number,
  deskX: number,
  deskZ: number,
  stairX: number,
  stairZ: number,
  floorY: number
): void {
  // Reception counter
  const counter = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 1.08, 1.15)),
    kit.darkWoodMat
  );
  counter.position.set(deskX, floorY + 0.54, deskZ);
  counter.castShadow = true;
  group.add(counter);

  const counterTop = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.0, 0.1, 1.3)),
    ctx.stoneWhiteMat
  );
  counterTop.position.set(deskX, floorY + 1.1, deskZ);
  group.add(counterTop);

  // Reception computer monitor
  const monitor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.06)),
    ctx.darkIronMat
  );
  monitor.position.set(deskX, floorY + 1.38, deskZ - 0.18);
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

  // Grand interior staircase ascending toward upper floors
  const steps = 10;
  for (let s = 0; s < steps; s++) {
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.8, 0.3, 0.48)),
      ctx.stoneWhiteMat
    );
    step.position.set(stairX, floorY + 0.15 + s * 0.28, stairZ - s * 0.38);
    group.add(step);
  }
  const handrail = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.1, 0.12, 4.2)),
    ctx.darkIronMat
  );
  handrail.position.set(stairX - 1.35, floorY + 2.1, stairZ - 1.7);
  handrail.rotation.x = 0.62;
  group.add(handrail);

  addColliderCenter(
    ctx.spatial,
    siteOffsetX + stairX,
    siteOffsetZ + stairZ - 1.6,
    3.0,
    4.0,
    floorY,
    floorY + 3.2
  );
}

/**
 * 1. MAIN ACADEMIC BUILDING (7 Stories) — Enterable Ground Floor + Open Double Doors
 * Group placed at (-86, 0, 20), footprint 52 x 18, plinth Y = 0.90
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

  // Walkable marble ground floor inside Main Building + stepped portico ramp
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

  // Polished marble floor slab
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(51.4, 17.4)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Interior ceiling slab separating open ground floor from floors 2..7
  const ceilingMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(51.6, 0.3, 17.6)),
    kit.plasterWallMat
  );
  ceilingMesh.position.set(0, floorY + wallH, 0);
  group.add(ceilingMesh);

  // Warm illuminated ceiling panels along lobby & corridor
  for (let lx = -20; lx <= 22; lx += 8.4) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(2.6, 1.1)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 4.5);
    group.add(panel);
  }
  for (const cx of [-18, -5, 6]) {
    const cPanel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(2.4, 1.2)),
      kit.ceilingLightMat
    );
    cPanel.rotation.x = Math.PI * 0.5;
    cPanel.position.set(cx, floorY + wallH - 0.16, -3.5);
    group.add(cPanel);
  }

  // Ground-floor exterior shell walls (with 4.4m open double doorway at x = +20.5, z = +8.8)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -8.8, 52.0, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -25.8, midY, 0, 0.45, wallH, 18.0, sideMat);
  addBoxWall(group, ctx, siteX, siteZ, 25.8, midY, 0, 0.45, wallH, 18.0, sideMat);

  // South wall split around open portico doorway (gap x: +18.3 .. +22.7)
  addBoxWall(group, ctx, siteX, siteZ, -3.85, midY, 8.8, 44.3, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 24.35, midY, 8.8, 3.3, wallH, 0.45, exteriorMat);
  // Header transom above doorway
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

  // Interior plaster liner on inner wall surfaces
  const northLiner = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(51.2, wallH)),
    kit.plasterWallMat
  );
  northLiner.position.set(0, midY, -8.56);
  group.add(northLiner);

  // Open Double Entrance Doors
  addOpenDoubleDoors(group, ctx, kit, 20.5, floorY, 8.8, 2.0, 2.55, 0);

  // Lobby structural columns & bulletin boards
  for (const lx of [15.5, 22.8]) {
    const col = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.28, 0.32, wallH, 12)),
      ctx.stoneWhiteMat
    );
    col.position.set(lx, midY, 3.2);
    group.add(col);
    addColliderCenter(ctx.spatial, siteX + lx, siteZ + 3.2, 0.65, 0.65, floorY, floorY + wallH);
  }
  const lobbyBoard = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(0.12, 1.8, 3.8)),
    kit.noticeboardMat
  );
  lobbyBoard.position.set(25.45, floorY + 1.75, 1.5);
  group.add(lobbyBoard);

  // Reception desk & staircase on right wing
  addReceptionDeskAndStair(group, ctx, kit, siteX, siteZ, 16.5, -1.5, 22.8, -4.4, floorY);

  // Corridor partition wall separating northern classrooms (z = +2.0) with 3 open doorways
  // Classrooms occupy x: -25.4..-12.0 (door -18), -12.0..0.0 (door -6), 0.0..12.0 (door +6)
  addBoxWall(group, ctx, siteX, siteZ, -22.5, midY, 2.0, 6.2, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, -12.0, midY, 2.0, 9.4, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 0.0, midY, 2.0, 9.4, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 10.0, midY, 2.0, 5.2, wallH, 0.24, kit.plasterWallMat);

  // Cross walls dividing the 3 classrooms
  addBoxWall(group, ctx, siteX, siteZ, -12.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 0.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 12.0, midY, -3.3, 0.24, wallH, 10.6, kit.plasterWallMat);

  // Furnish the 3 ground-floor classrooms
  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, -18.8, -3.3, 12.8, 10.2, floorY, true);
  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, -6.0, -3.3, 11.4, 10.2, floorY, true);
  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, 6.0, -3.3, 11.4, 10.2, floorY, true);
}

/**
 * 2. 2ND ACADEMIC BUILDING (4 Stories) — Enterable Ground Floor + 2 Auditoriums
 * Group placed at (40, 0, -64), footprint 48.5 x 15, plinth Y = 0.85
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

  addFlatFloorZone(ctx.spatial, siteX, siteZ, 47.6, 14.2, floorY, 20);
  addFlatFloorZone(ctx.spatial, siteX, siteZ + 8.6, 8.6, 2.5, floorY, 22);
  addRampFloorZone(
    ctx.spatial,
    siteX - 4.4,
    siteX + 4.4,
    siteZ + 9.6,
    siteZ + 12.8,
    floorY,
    0.08,
    'z',
    25
  );

  // Marble ground floor & ceiling
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(47.8, 14.4)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const ceilingMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(48.0, 0.3, 14.6)),
    kit.plasterWallMat
  );
  ceilingMesh.position.set(0, floorY + wallH, 0);
  group.add(ceilingMesh);

  for (let lx = -18; lx <= 18; lx += 9) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(2.4, 1.0)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 3.6);
    group.add(panel);
  }

  // Exterior walls with open center portico doorway (gap x: -2.1 .. +2.1 on z = +7.3)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.3, 48.5, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);

  addBoxWall(group, ctx, siteX, siteZ, -13.2, midY, 7.3, 22.1, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 13.2, midY, 7.3, 22.1, wallH, 0.45, exteriorMat);
  addBoxWall(
    group,
    ctx,
    siteX,
    siteZ,
    0,
    floorY + 2.95,
    7.3,
    4.5,
    0.55,
    0.45,
    ctx.stoneWhiteMat,
    false
  );

  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 7.3, 1.9, 2.55, 0);

  // Lobby columns & bulletin board
  for (const cx of [-4.2, 4.2]) {
    const col = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.26, 0.3, wallH, 12)),
      ctx.stoneWhiteMat
    );
    col.position.set(cx, midY, 3.0);
    group.add(col);
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + 3.0, 0.6, 0.6, floorY, floorY + wallH);
  }
  const board = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 1.7, 0.12)),
    kit.noticeboardMat
  );
  board.position.set(5.4, floorY + 1.75, -6.95);
  group.add(board);

  addReceptionDeskAndStair(group, ctx, kit, siteX, siteZ, 0, -3.0, 19.6, -3.5, floorY);

  // Corridor & 2 large classrooms (left: -23.6..-7.8, right: 6.8..17.6)
  addBoxWall(group, ctx, siteX, siteZ, -20.8, midY, 1.8, 5.6, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, -11.4, midY, 1.8, 7.6, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, -7.8, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat);

  addBoxWall(group, ctx, siteX, siteZ, 8.2, midY, 1.8, 3.0, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 15.2, midY, 1.8, 5.0, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 6.8, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 17.5, midY, -2.7, 0.24, wallH, 9.0, kit.plasterWallMat);

  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, -15.6, -2.7, 14.5, 8.6, floorY, true);
  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, 12.1, -2.7, 10.0, 8.6, floorY, true);
}

/**
 * 3. 5TH ACADEMIC & SPORTS HALL (2 Stories, right of stadium) — Enterable Sports Hall
 * Group placed at (44, 0, -12), footprint 11.2 x 28 + southern rotunda
 */
export function buildFifthSportsHallGroundFloor(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  exteriorMat: THREE.Material
): void {
  const siteX = 44;
  const siteZ = -12;
  const floorY = 0.9;
  const wallH = 3.9;
  const midY = floorY + wallH * 0.5;

  // Walkable floor + east plaza stairs up to open double door at local x = +5.6, z = +7.5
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

  // Maple sports court floor
  const courtFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(10.6, 27.2)),
    kit.mapleCourtMat
  );
  courtFloor.rotation.x = -Math.PI * 0.5;
  courtFloor.position.set(0, floorY + 0.02, -1.5);
  courtFloor.receiveShadow = true;
  group.add(courtFloor);

  // Rotunda lobby marble floor
  const rotFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(5.3, 24, 0, Math.PI)),
    kit.marbleFloorMat
  );
  rotFloor.rotation.x = -Math.PI * 0.5;
  rotFloor.position.set(0, floorY + 0.025, 12.5);
  group.add(rotFloor);

  // Crisp court markings on sports hall floor
  const lineMat = ctx.stoneWhiteMat;
  const midLine = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(9.2, 0.14)),
    lineMat
  );
  midLine.rotation.x = -Math.PI * 0.5;
  midLine.position.set(0, floorY + 0.035, -3.5);
  group.add(midLine);

  const centerRing = new THREE.Mesh(
    ctx.trackGeo(new THREE.RingGeometry(1.5, 1.64, 28)),
    lineMat
  );
  centerRing.rotation.x = -Math.PI * 0.5;
  centerRing.position.set(0, floorY + 0.035, -3.5);
  group.add(centerRing);

  // Ceiling slab dividing 1st floor hall from 2nd story
  const ceilingSlab = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(10.8, 0.28, 27.6)),
    kit.plasterWallMat
  );
  ceilingSlab.position.set(0, floorY + wallH, -1.5);
  group.add(ceilingSlab);

  for (let lz = -11; lz <= 9; lz += 5) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(3.2, 1.2)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(0, floorY + wallH - 0.16, lz);
    group.add(panel);
  }

  // Exterior ground-floor walls (open double doorway on east wall at z = +7.5, gap z: +5.5..+9.5)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -15.3, 11.2, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -5.4, midY, -1.5, 0.45, wallH, 28.0, exteriorMat);
  // East wall split around open door at z = +7.5
  addBoxWall(group, ctx, siteX, siteZ, 5.4, midY, -5.0, 0.45, wallH, 21.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 5.4, midY, 11.0, 0.45, wallH, 3.0, exteriorMat);
  addBoxWall(
    group,
    ctx,
    siteX,
    siteZ,
    5.4,
    floorY + 3.4,
    7.5,
    0.45,
    0.9,
    4.2,
    ctx.stoneWhiteMat,
    false
  );

  // Tall transparent gym window insets on west and east walls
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

  // Open double doors facing east plaza
  addOpenDoubleDoors(group, ctx, kit, 5.4, floorY, 7.5, 1.85, 2.75, Math.PI * 0.5);

  // Stepped entry porch on east side
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.85 + s * 0.4, 0.18, 5.4)),
      ctx.travertinePlinthMat
    );
    step.position.set(5.9 + s * 0.45, 0.52 + (2 - s) * 0.14, 7.5);
    group.add(step);
  }

  // Basketball hoops at north & south court ends + spectator bench
  for (const hz of [-14.2, 6.8]) {
    const dir = hz < 0 ? 1 : -1;
    const pole = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8)),
      ctx.darkIronMat
    );
    pole.position.set(0, floorY + 1.6, hz);
    group.add(pole);

    const board = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(1.8, 1.1, 0.08)),
      ctx.stoneWhiteMat
    );
    board.position.set(0, floorY + 2.9, hz + dir * 0.4);
    group.add(board);

    const rim = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.28, 0.03, 8, 16)),
      ctx.darkIronMat
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(0, floorY + 2.55, hz + dir * 0.72);
    group.add(rim);
  }

  for (const bz of [-8, -1]) {
    const bench = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.65, 0.48, 3.6)),
      kit.woodMat
    );
    bench.position.set(-4.5, floorY + 0.24, bz);
    group.add(bench);
    addColliderCenter(ctx.spatial, siteX - 4.5, siteZ + bz, 0.65, 3.6, floorY, floorY + 0.8);
  }
}

/**
 * 4. LIBRARY (1 Story, Panoramic Windows, Columns, Bookshelves, Reading Tables & Lamps)
 * Group placed at (36, 0, 18), footprint 24 x 11, plinth Y = 0.90
 */
export function buildLibraryBuilding(
  group: THREE.Group,
  ctx: InteriorBuildContext,
  kit: SharedInteriorKit,
  redRoofMat: THREE.Material
): void {
  const siteX = 46;
  const siteZ = 19;
  const floorY = 0.9;
  const wallH = 4.2;
  const midY = floorY + wallH * 0.5;

  // Walkable floor + south approach stairs from east plaza (y = 0.55)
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

  // Raised stone plinth
  const plinth = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(25.4, 0.9, 12.2)),
    ctx.travertinePlinthMat
  );
  plinth.position.set(0, 0.45, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  // Southern stepped approach
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(5.6, 0.18, 0.75 + s * 0.45)),
      ctx.stoneWhiteMat
    );
    step.position.set(0, 0.52 + (2 - s) * 0.14, 6.0 + s * 0.48);
    group.add(step);
  }

  // Warm oak library reading floor
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(23.6, 10.6)),
    kit.oakFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Interior ceiling + glowing ceiling panels
  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(24.2, 0.3, 11.2)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  group.add(ceiling);

  for (const lx of [-7.5, 0, 7.5]) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(3.0, 1.2)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 0);
    group.add(panel);
  }

  // Low knee walls + panoramic transparent glass facade + colonnade pillars
  // North wall (low masonry knee wall + panoramic glass above)
  addBoxWall(group, ctx, siteX, siteZ, 0, floorY + 0.55, -5.3, 24.0, 1.1, 0.36, kit.plasterWallMat);
  const northGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(23.6, 3.0, 0.12)),
    ctx.glassCyanMat
  );
  northGlass.position.set(0, floorY + 2.6, -5.3);
  group.add(northGlass);

  // West & East walls
  addBoxWall(group, ctx, siteX, siteZ, -11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat);
  for (const sx of [-11.8, 11.8]) {
    const sGlass = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.12, 3.0, 10.6)),
      ctx.glassCyanMat
    );
    sGlass.position.set(sx, floorY + 2.6, 0);
    group.add(sGlass);
    // Register full-height collider on knee-wall sides so player doesn't walk through glass
    addColliderCenter(ctx.spatial, siteX + sx, siteZ, 0.45, 11.0, floorY, floorY + wallH);
  }
  addColliderCenter(ctx.spatial, siteX, siteZ - 5.3, 24.0, 0.45, floorY, floorY + wallH);

  // South front wall split around open double entrance doors (gap x: -2.0 .. +2.0)
  addBoxWall(group, ctx, siteX, siteZ, -7.0, floorY + 0.55, 5.3, 10.0, 1.1, 0.36, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 7.0, floorY + 0.55, 5.3, 10.0, 1.1, 0.36, kit.plasterWallMat);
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

  // Open double entrance doors
  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 5.3, 1.85, 2.75, 0);

  // Exterior white classical colonnade pillars framing the panoramic windows
  for (let px = -11.8; px <= 11.8; px += 4.72) {
    for (const pz of [-5.5, 5.5]) {
      const col = new THREE.Mesh(
        ctx.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, wallH, 12)),
        ctx.stoneWhiteMat
      );
      col.position.set(px, midY, pz);
      col.castShadow = true;
      group.add(col);
    }
  }

  // Clean architectural eaves & pitched hipped roof
  const eaves = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(25.2, 0.32, 12.4)),
    ctx.stoneWhiteMat
  );
  eaves.position.set(0, floorY + wallH + 0.16, 0);
  group.add(eaves);

  // Hipped architectural roof using Octagonal/4-sided frustum or pitched geometry
  const roofShape = new THREE.ConeGeometry(14.5, 2.8, 4, 1);
  roofShape.rotateY(Math.PI * 0.25);
  const roof = new THREE.Mesh(ctx.trackGeo(roofShape), redRoofMat);
  roof.scale.set(1.25, 1.0, 0.62);
  roof.position.set(0, floorY + wallH + 1.72, 0);
  roof.castShadow = true;
  group.add(roof);

  // Interior Furniture: 6 Wooden Bookshelves along West & North bays + Circulation Desk + 4 Reading Tables w/ Lamps
  for (const bx of [-8.8, -5.0, -1.2]) {
    const shelf = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.6, 2.35, 0.72)),
      [kit.darkWoodMat, kit.darkWoodMat, kit.darkWoodMat, kit.darkWoodMat, kit.bookshelfMat, kit.bookshelfMat]
    );
    shelf.position.set(bx, floorY + 1.18, -3.2);
    shelf.castShadow = true;
    group.add(shelf);
    addColliderCenter(ctx.spatial, siteX + bx, siteZ - 3.2, 2.6, 0.72, floorY, floorY + 2.4);
  }
  for (const bx of [-8.8, -5.0]) {
    const shelf2 = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.6, 2.35, 0.72)),
      [kit.darkWoodMat, kit.darkWoodMat, kit.darkWoodMat, kit.darkWoodMat, kit.bookshelfMat, kit.bookshelfMat]
    );
    shelf2.position.set(bx, floorY + 1.18, -0.4);
    shelf2.castShadow = true;
    group.add(shelf2);
    addColliderCenter(ctx.spatial, siteX + bx, siteZ - 0.4, 2.6, 0.72, floorY, floorY + 2.4);
  }

  // Circulation desk near entrance left
  const circDesk = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.2, 1.04, 1.0)),
    kit.darkWoodMat
  );
  circDesk.position.set(-7.6, floorY + 0.52, 2.8);
  group.add(circDesk);
  addColliderCenter(ctx.spatial, siteX - 7.6, siteZ + 2.8, 3.2, 1.0, floorY, floorY + 1.2);

  // 4 Reading Tables with chairs & glowing library lamps (East half of hall)
  for (const [tx, tz] of [
    [4.4, -2.2],
    [9.0, -2.2],
    [4.4, 1.8],
    [9.0, 1.8],
  ]) {
    const table = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.8, 0.1, 1.35)),
      kit.woodMat
    );
    table.position.set(tx, floorY + 0.76, tz);
    group.add(table);

    const legs = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.4, 0.74, 1.05)),
      ctx.darkIronMat
    );
    legs.position.set(tx, floorY + 0.37, tz);
    group.add(legs);

    // Classic green-shaded library desk lamp
    const lampStem = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.04, 0.08, 0.42, 8)),
      ctx.darkIronMat
    );
    lampStem.position.set(tx, floorY + 1.0, tz);
    group.add(lampStem);

    const lampShade = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.14, 0.22, 0.16, 10)),
      kit.lampShadeMat
    );
    lampShade.position.set(tx, floorY + 1.24, tz);
    group.add(lampShade);

    for (const czOff of [-0.95, 0.95]) {
      for (const cxOff of [-0.7, 0.7]) {
        const chair = new THREE.Mesh(
          ctx.trackGeo(new THREE.BoxGeometry(0.48, 0.45, 0.48)),
          kit.chairFabricMat
        );
        chair.position.set(tx + cxOff, floorY + 0.22, tz + czOff);
        group.add(chair);
      }
    }

    addColliderCenter(ctx.spatial, siteX + tx, siteZ + tz, 2.8, 1.4, floorY, floorY + 1.2);
  }
}
