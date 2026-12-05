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
  createBuildingSignTexture,
  createMarbleFloorTexture,
  createNoticeboardTexture,
  createSportsCourtTexture,
  createTechScreenTexture,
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
  techScreenMat: THREE.MeshStandardMaterial;
  sportsCourtMat: THREE.MeshStandardMaterial;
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
  nightEmissiveMaterials.push(ceilingLightMat, lampShadeMat, techScreenMat);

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
 * 2. 2ND ACADEMIC BUILDING (4 Stories) — Recessed Walkable Portico + Ground-Floor Lobby & Auditoriums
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

  // Continuous walkable zones: Courtyard -> Steps Ramp -> Portico Landing -> Lobby -> Classrooms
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

  // Marble ground floor & portico landing slab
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
  const recessLight = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(3.4, 0.9)),
    kit.ceilingLightMat
  );
  recessLight.rotation.x = Math.PI * 0.5;
  recessLight.position.set(0, floorY + wallH - 0.16, 6.7);
  group.add(recessLight);

  // Exterior walls with wide recessed center portico doorway (gap x: -2.4 .. +2.4 on z = +7.3)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.3, 48.5, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 24.05, midY, 0, 0.45, wallH, 15.0, exteriorMat);

  addBoxWall(group, ctx, siteX, siteZ, -13.25, midY, 7.3, 21.7, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 13.25, midY, 7.3, 21.7, wallH, 0.45, exteriorMat);

  // Recessed vestibule cheek walls (from z = 7.3 inward to z = 6.0) + pilasters
  addBoxWall(group, ctx, siteX, siteZ, -2.45, midY, 6.65, 0.36, wallH, 1.5, ctx.stoneWhiteMat);
  addBoxWall(group, ctx, siteX, siteZ, 2.45, midY, 6.65, 0.36, wallH, 1.5, ctx.stoneWhiteMat);

  // Illuminated glazed transom & white lintel above recessed double doors (no collider)
  addBoxWall(
    group,
    ctx,
    siteX,
    siteZ,
    0,
    floorY + 2.95,
    6.15,
    4.9,
    0.52,
    0.35,
    ctx.stoneWhiteMat,
    false
  );
  const transomGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.58, 0.12)),
    ctx.glassCyanMat
  );
  transomGlass.position.set(0, floorY + 2.45, 6.15);
  group.add(transomGlass);

  // Recessed open double entrance doors (wide clear passage > 3.8m)
  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 6.15, 2.0, 2.45, 0);

  // Lobby columns & department notice boards
  for (const cx of [-4.6, 4.6]) {
    const col = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.26, 0.3, wallH, 12)),
      ctx.stoneWhiteMat
    );
    col.position.set(cx, midY, 3.1);
    group.add(col);
    addColliderCenter(ctx.spatial, siteX + cx, siteZ + 3.1, 0.6, 0.6, floorY, floorY + wallH);
  }

  const noticeBoardNorth = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.2, 1.75, 0.14)),
    kit.noticeboardMat
  );
  noticeBoardNorth.position.set(4.5, floorY + 1.75, -6.96);
  group.add(noticeBoardNorth);

  const noticeBoardCorridor = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.4, 1.65, 0.14)),
    kit.noticeboardMat
  );
  noticeBoardCorridor.position.set(-10.8, floorY + 1.72, 1.98);
  group.add(noticeBoardCorridor);

  // Reception / Security Desk & Grand Interior Stairwell
  addReceptionDeskAndStair(group, ctx, kit, siteX, siteZ, -1.6, -2.8, 20.0, -2.5, floorY);

  // Corridor partition walls with wide open doorways into 2 large furnished classrooms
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
 * 3. SCIENTIFIC LIBRARY (2 Stories, right of stadium at (44, -12)) — Enterable Reading Hall
 * Group placed at (44, 0, -12), footprint 11.2 x 28 + southern rotunda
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

  // Walkable floor + east plaza stairs up to open double door at local x = +5.4, z = +7.5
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

  // Warm oak reading hall floor
  const hallFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(10.6, 27.2)),
    kit.oakFloorMat
  );
  hallFloor.rotation.x = -Math.PI * 0.5;
  hallFloor.position.set(0, floorY + 0.02, -1.5);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  // Rotunda lobby marble reading lounge floor
  const rotFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(5.3, 24, 0, Math.PI)),
    kit.marbleFloorMat
  );
  rotFloor.rotation.x = -Math.PI * 0.5;
  rotFloor.position.set(0, floorY + 0.025, 12.5);
  group.add(rotFloor);

  // Ceiling slab dividing 1st floor reading hall from 2nd story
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

  const midY = floorY + wallH * 0.5;
  // Exterior ground-floor walls (open double doorway on east wall at z = +7.5, gap z: +5.5..+9.5)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -15.3, 11.2, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -5.4, midY, -1.5, 0.45, wallH, 28.0, exteriorMat);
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

  // Tall reflective reading-hall windows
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

  // Library Interior Furniture: 6 Wooden Bookshelves along West wall + Circulation Desk + 3 Reading Tables w/ Green Lamps
  for (const bz of [-12.2, -8.4, -4.6, -0.8, 3.0]) {
    const shelf = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.76, 2.4, 2.8)),
      [
        kit.bookshelfMat,
        kit.bookshelfMat,
        kit.darkWoodMat,
        kit.darkWoodMat,
        kit.darkWoodMat,
        kit.darkWoodMat,
      ]
    );
    shelf.position.set(-4.35, floorY + 1.2, bz);
    shelf.castShadow = true;
    group.add(shelf);
    addColliderCenter(ctx.spatial, siteX - 4.35, siteZ + bz, 0.8, 2.8, floorY, floorY + 2.5);
  }

  // North end double-sided bookshelf row
  const northShelf = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(5.6, 2.4, 0.78)),
    [
      kit.darkWoodMat,
      kit.darkWoodMat,
      kit.darkWoodMat,
      kit.darkWoodMat,
      kit.bookshelfMat,
      kit.bookshelfMat,
    ]
  );
  northShelf.position.set(1.0, floorY + 1.2, -14.1);
  group.add(northShelf);
  addColliderCenter(ctx.spatial, siteX + 1.0, siteZ - 14.1, 5.6, 0.8, floorY, floorY + 2.5);

  // Circulation / Librarian Desk near entrance
  const circDesk = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.1, 1.06, 3.4)),
    kit.darkWoodMat
  );
  circDesk.position.set(2.4, floorY + 0.53, 10.2);
  group.add(circDesk);
  addColliderCenter(ctx.spatial, siteX + 2.4, siteZ + 10.2, 1.1, 3.4, floorY, floorY + 1.2);

  // Reading tables with green-shaded library lamps down the reading hall & rotunda
  for (const [tx, tz] of [
    [0.8, -10.5],
    [0.8, -4.5],
    [0.8, 1.5],
    [0.0, 12.2],
  ]) {
    const table = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.6, 0.1, 1.5)),
      kit.woodMat
    );
    table.position.set(tx, floorY + 0.76, tz);
    group.add(table);

    const legs = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.2, 0.74, 1.1)),
      ctx.darkIronMat
    );
    legs.position.set(tx, floorY + 0.37, tz);
    group.add(legs);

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

    for (const czOff of [-1.02, 1.02]) {
      for (const cxOff of [-0.68, 0.68]) {
        const chair = new THREE.Mesh(
          ctx.trackGeo(new THREE.BoxGeometry(0.48, 0.45, 0.48)),
          kit.chairFabricMat
        );
        chair.position.set(tx + cxOff, floorY + 0.22, tz + czOff);
        group.add(chair);
      }
    }
    addColliderCenter(ctx.spatial, siteX + tx, siteZ + tz, 2.6, 1.5, floorY, floorY + 1.2);
  }
}

/**
 * 4. TECHNOPARK & INNOVATION HUB (1 Story, Panoramic Glass, Computer Labs & Tech Signage)
 * Group placed at (46, 0, 19), footprint 24 x 11, plinth Y = 0.90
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

  // Sleek light marble/tech lab floor
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(23.6, 10.6)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  // Interior ceiling + modern LED light strips
  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(24.2, 0.3, 11.2)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  group.add(ceiling);

  for (const lx of [-7.5, 0, 7.5]) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(4.2, 0.9)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 0);
    group.add(panel);
  }

  // Low knee walls + panoramic transparent glass facade + colonnade pillars
  addBoxWall(group, ctx, siteX, siteZ, 0, floorY + 0.55, -5.3, 24.0, 1.1, 0.36, kit.plasterWallMat);
  const northGlass = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(23.6, 3.0, 0.12)),
    ctx.glassCyanMat
  );
  northGlass.position.set(0, floorY + 2.6, -5.3);
  group.add(northGlass);

  addBoxWall(group, ctx, siteX, siteZ, -11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 11.8, floorY + 0.55, 0, 0.36, 1.1, 11.0, kit.plasterWallMat);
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

  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 5.3, 1.85, 2.75, 0);

  // White colonnade pillars framing the glass hub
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

  // Clean eaves + modern Technopark illuminated glass/fascia signage + pitched roof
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

  // Technopark Interior: Computer Lab Rows (West wing) + Central Innovation Table + Server Rack + Presentation Display
  // Large presentation display on north bay
  const wallScreen = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.8, 2.0, 0.12)),
    kit.techScreenMat
  );
  wallScreen.position.set(6.5, floorY + 2.2, -4.9);
  group.add(wallScreen);

  // IT Server / Prototyping Rack in NW corner
  const serverRack = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.1, 2.2, 0.9)),
    ctx.darkIronMat
  );
  serverRack.position.set(-10.4, floorY + 1.1, -4.1);
  group.add(serverRack);
  const rackScreen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.75, 0.45)),
    kit.techScreenMat
  );
  rackScreen.position.set(-10.4, floorY + 1.5, -3.63);
  group.add(rackScreen);
  addColliderCenter(ctx.spatial, siteX - 10.4, siteZ - 4.1, 1.2, 1.0, floorY, floorY + 2.4);

  // Computer Lab Desks with glowing dual monitors (West half)
  for (const [dx, dz] of [
    [-7.6, -1.8],
    [-4.2, -1.8],
    [-7.6, 1.6],
    [-4.2, 1.6],
  ]) {
    const desk = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.6, 0.08, 1.0)),
      kit.plasterWallMat
    );
    desk.position.set(dx, floorY + 0.76, dz);
    group.add(desk);

    const frame = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(2.3, 0.72, 0.8)),
      ctx.darkIronMat
    );
    frame.position.set(dx, floorY + 0.36, dz);
    group.add(frame);

    for (const mx of [-0.62, 0.62]) {
      const monitor = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(0.86, 0.5, 0.05)),
        kit.techScreenMat
      );
      monitor.position.set(dx + mx, floorY + 1.08, dz - 0.16);
      group.add(monitor);

      const chair = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(0.48, 0.46, 0.48)),
        kit.chairFabricMat
      );
      chair.position.set(dx + mx, floorY + 0.23, dz + 0.76);
      group.add(chair);
    }
    addColliderCenter(ctx.spatial, siteX + dx, siteZ + dz, 2.6, 1.1, floorY, floorY + 1.4);
  }

  // Startup Innovation Collaboration Table (East half)
  const collabTable = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.1, 2.0)),
    kit.woodMat
  );
  collabTable.position.set(6.4, floorY + 0.78, 0.2);
  group.add(collabTable);

  const collabBase = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(3.8, 0.74, 1.4)),
    ctx.darkIronMat
  );
  collabBase.position.set(6.4, floorY + 0.37, 0.2);
  group.add(collabBase);

  // Center holographic/CAD hub display on collaboration table
  const hubDisplay = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.5, 0.55, 0.08)),
    kit.techScreenMat
  );
  hubDisplay.position.set(6.4, floorY + 1.12, 0.2);
  group.add(hubDisplay);

  for (const czOff of [-1.25, 1.25]) {
    for (const cxOff of [-1.3, 0, 1.3]) {
      const chair = new THREE.Mesh(
        ctx.trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.46)),
        kit.chairFabricMat
      );
      chair.position.set(6.4 + cxOff, floorY + 0.23, 0.2 + czOff);
      group.add(chair);
    }
  }
  addColliderCenter(ctx.spatial, siteX + 6.4, siteZ + 0.2, 4.4, 2.1, floorY, floorY + 1.4);
}

/**
 * 5. 5TH ACADEMIC BUILDING (2 Stories, at (46, -94)) — Enterable Classrooms & Faculty Rooms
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

  // Marble floor & ceiling
  const floorMesh = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(27.8, 14.6)),
    kit.marbleFloorMat
  );
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.set(0, floorY + 0.02, 0);
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(28.0, 0.28, 14.8)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  group.add(ceiling);

  for (const lx of [-8.5, 0, 8.5]) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(2.4, 1.0)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 3.2);
    group.add(panel);
  }

  // Exterior walls with open south doorway (gap x: -2.0 .. +2.0 on z = +7.3)
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.3, 28.2, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, -13.9, midY, 0, 0.45, wallH, 15.0, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 13.9, midY, 0, 0.45, wallH, 15.0, exteriorMat);

  addBoxWall(group, ctx, siteX, siteZ, -8.05, midY, 7.3, 12.1, wallH, 0.45, exteriorMat);
  addBoxWall(group, ctx, siteX, siteZ, 8.05, midY, 7.3, 12.1, wallH, 0.45, exteriorMat);
  addBoxWall(
    group,
    ctx,
    siteX,
    siteZ,
    0,
    floorY + 3.05,
    7.3,
    4.2,
    0.55,
    0.45,
    ctx.stoneWhiteMat,
    false
  );

  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 7.3, 1.85, 2.65, 0);

  addReceptionDeskAndStair(group, ctx, kit, siteX, siteZ, -1.5, 2.2, 10.6, 1.2, floorY);

  // Corridor & 2 furnished academic classrooms (north bay)
  addBoxWall(group, ctx, siteX, siteZ, -11.4, midY, 1.2, 4.6, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, -1.8, midY, 1.2, 9.6, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 6.2, midY, 1.2, 3.4, wallH, 0.24, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, -1.5, midY, -3.0, 0.24, wallH, 8.4, kit.plasterWallMat);
  addBoxWall(group, ctx, siteX, siteZ, 8.0, midY, -3.0, 0.24, wallH, 8.4, kit.plasterWallMat);

  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, -7.5, -3.0, 11.4, 8.0, floorY, true);
  addFurnishedClassroom(group, ctx, kit, siteX, siteZ, 3.2, -3.0, 8.6, 8.0, floorY, true);
}

/**
 * 6. SPORTS HALL / GYMNASIUM (2 Stories Twin next to 5th Building at (19, -94))
 * Panoramic windows reveal indoor basketball & volleyball court markings, hoops, net & benches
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

  // Indoor Basketball + Volleyball Court Floor (visible from outside & inside)
  const courtFloor = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(21.2, 15.0)),
    kit.sportsCourtMat
  );
  courtFloor.rotation.x = -Math.PI * 0.5;
  courtFloor.position.set(0, floorY + 0.02, 0);
  courtFloor.receiveShadow = true;
  group.add(courtFloor);

  // Ceiling slab dividing 1st story gym court from 2nd story gallery/facade
  const ceiling = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(21.4, 0.28, 15.2)),
    kit.plasterWallMat
  );
  ceiling.position.set(0, floorY + wallH, 0);
  group.add(ceiling);

  for (const lx of [-6.0, 0, 6.0]) {
    const panel = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(3.4, 1.3)),
      kit.ceilingLightMat
    );
    panel.rotation.x = Math.PI * 0.5;
    panel.position.set(lx, floorY + wallH - 0.16, 0);
    group.add(panel);
  }

  // North solid masonry wall + low knee walls with tall transparent glass on South/East/West so court is clearly visible
  addBoxWall(group, ctx, siteX, siteZ, 0, midY, -7.7, 22.0, wallH, 0.45, exteriorMat);

  // West & East knee walls + tall clear panoramic glass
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

  // South front knee walls + panoramic windows split around open double doorway (x: -2.0 .. +2.0)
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

  addOpenDoubleDoors(group, ctx, kit, 0, floorY, 7.7, 1.85, 2.75, 0);

  // Basketball Hoops at West (-9.8) and East (+9.8) ends
  for (const hx of [-9.8, 9.8]) {
    const dir = hx < 0 ? 1 : -1;
    const pole = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8)),
      ctx.darkIronMat
    );
    pole.position.set(hx, floorY + 1.6, 0);
    group.add(pole);

    const board = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(0.08, 1.15, 1.85)),
      ctx.stoneWhiteMat
    );
    board.position.set(hx + dir * 0.42, floorY + 2.95, 0);
    group.add(board);

    const rim = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.28, 0.03, 8, 16)),
      ctx.darkIronMat
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.set(hx + dir * 0.74, floorY + 2.58, 0);
    group.add(rim);
  }

  // Indoor Volleyball Net & Posts across mid-court (x = 0)
  for (const vz of [-4.9, 4.9]) {
    const vPost = new THREE.Mesh(
      ctx.trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 2.45, 8)),
      ctx.darkIronMat
    );
    vPost.position.set(0, floorY + 1.22, vz);
    group.add(vPost);
  }
  const vNet = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(0.08, 0.95)),
    ctx.stoneWhiteMat
  );
  vNet.rotation.y = Math.PI * 0.5;
  vNet.scale.set(120, 1, 1);
  vNet.position.set(0, floorY + 1.95, 0);
  group.add(vNet);

  // Spectator benches along north wall
  for (const bx of [-5.2, 5.2]) {
    const bench = new THREE.Mesh(
      ctx.trackGeo(new THREE.BoxGeometry(4.4, 0.48, 0.72)),
      kit.woodMat
    );
    bench.position.set(bx, floorY + 0.24, -6.5);
    group.add(bench);
    addColliderCenter(ctx.spatial, siteX + bx, siteZ - 6.5, 4.4, 0.75, floorY, floorY + 0.8);
  }
}

