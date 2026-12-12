import * as THREE from 'three';
import type { ModularFloorSlice } from './multiStoryInteriors';

export interface CampusSimulationRuntime {
  update: (
    dt: number,
    elapsed: number,
    camSx: number,
    camSz: number,
    opts: {
      isNight: boolean;
      isTwilightThin: boolean;
      isBreakMode: boolean;
      hideOutdoorFootball?: boolean;
    }
  ) => void;
}

export interface CampusSimulationParams {
  campusSiteGroup: THREE.Group;
  rectorateFloors: ModularFloorSlice[];
  building2Floors: ModularFloorSlice[];
  fifthF2Group: THREE.Group;
  interiorGroupsByBuilding: Record<string, THREE.Group>;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}

type ActorVisibilityGroup = 'class_actor' | 'conference' | 'break_social' | 'football';
type ActorAnimKind =
  | 'lecture'
  | 'speaker'
  | 'seated'
  | 'chat'
  | 'cheer'
  | 'stand_work';

interface SimActor {
  root: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  siteX: number;
  siteZ: number;
  baseY: number;
  baseYaw: number;
  groupKind: ActorVisibilityGroup;
  animKind: ActorAnimKind;
  phase: number;
}

interface FootballPlayer {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  homeX: number;
  homeZ: number;
  radiusX: number;
  radiusZ: number;
  phase: number;
  team: 'blue' | 'red';
  currentX: number;
  currentZ: number;
  currentYaw: number;
}

interface FootballMatch {
  players: FootballPlayer[];
  ball: THREE.Mesh;
  pitchY: number;
  ballRadius: number;
  boundX: number;
  boundZ: number;
  axisXPrimary: boolean;
  isLocalCoords: boolean;
  siteCenterX: number;
  siteCenterZ: number;
  speedMult: number;
  phaseOffset: number;
}

const CULL_DIST_SQ = 25 * 25;

function createSoccerBallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#0f172a';
    const spots: Array<[number, number, number]> = [
      [16, 16, 8],
      [48, 44, 8],
      [80, 18, 8],
      [112, 46, 8],
      [32, 48, 6],
      [96, 48, 6],
    ];
    for (const [x, y, r] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCampusSimulation(
  params: CampusSimulationParams
): CampusSimulationRuntime {
  const {
    campusSiteGroup,
    rectorateFloors,
    building2Floors,
    fifthF2Group,
    interiorGroupsByBuilding,
    trackGeo,
    trackMat,
  } = params;

  // Shared Geometries (Zero duplicate allocations)
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.4, 0.54, 0.22));
  const headGeo = trackGeo(new THREE.SphereGeometry(0.135, 10, 10));
  const hairGeo = trackGeo(
    new THREE.SphereGeometry(0.142, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)
  );
  const armGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.46, 0.11));
  const legStandGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.74, 0.14));
  const thighGeo = trackGeo(new THREE.BoxGeometry(0.13, 0.13, 0.36));
  const calfGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.42, 0.13));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.085, 0.22));
  const clipboardGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.024, 0.32));
  const outdoorBallGeo = trackGeo(new THREE.SphereGeometry(0.14, 14, 12));
  const indoorBallGeo = trackGeo(new THREE.SphereGeometry(0.12, 14, 12));

  // Shared Materials (~12 materials total)
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf0c29c, roughness: 0.72 })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.88 })
  );
  const pantsDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84 })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
  );
  const paperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
  );
  const outfitPalette = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.74 })), // 0 Navy suit (faculty/rector)
    trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.76 })), // 1 Charcoal suit
    trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.74 })), // 2 Burgundy blazer
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.74 })), // 3 Emerald sweater
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72 })), // 4 Royal blue
    trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72 })), // 5 Crimson jersey
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.74 })), // 6 Ochre jacket
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68 })), // 7 Crisp white shirt
  ];

  const ballTex = createSoccerBallTexture();
  const ballMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.45,
      metalness: 0.04,
    })
  );

  const actors: SimActor[] = [];
  let phaseSeq = 0;

  const spawnActor = (
    parent: THREE.Group,
    localX: number,
    localY: number,
    localZ: number,
    siteX: number,
    siteZ: number,
    yaw: number,
    seated: boolean,
    outfitIdx: number,
    groupKind: ActorVisibilityGroup,
    animKind: ActorAnimKind,
    withClipboard = false
  ) => {
    const root = new THREE.Group();
    root.position.set(localX, localY, localZ);
    root.rotation.y = yaw;

    const coatMat = outfitPalette[outfitIdx % outfitPalette.length];

    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.position.set(0, seated ? 0.8 : 1.04, 0);
    torso.castShadow = false;
    torso.frustumCulled = true;
    root.add(torso);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, seated ? 1.12 : 1.36, 0);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 0.13, 0);
    head.castShadow = false;
    headPivot.add(head);

    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 0.15, 0);
    hair.castShadow = false;
    headPivot.add(hair);
    root.add(headPivot);

    if (seated) {
      for (const lx of [-0.1, 0.1]) {
        const thigh = new THREE.Mesh(thighGeo, pantsDarkMat);
        thigh.position.set(lx, 0.51, 0.14);
        thigh.castShadow = false;
        root.add(thigh);
        const calf = new THREE.Mesh(calfGeo, pantsDarkMat);
        calf.position.set(lx, 0.24, 0.29);
        calf.castShadow = false;
        root.add(calf);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(lx, 0.045, 0.33);
        shoe.castShadow = false;
        root.add(shoe);
      }
    } else {
      for (const lx of [-0.1, 0.1]) {
        const leg = new THREE.Mesh(legStandGeo, pantsDarkMat);
        leg.position.set(lx, 0.41, 0);
        leg.castShadow = false;
        root.add(leg);
        const shoe = new THREE.Mesh(shoeGeo, shoeMat);
        shoe.position.set(lx, 0.045, 0.03);
        shoe.castShadow = false;
        root.add(shoe);
      }
    }

    const buildArm = (ax: number, holdNote: boolean) => {
      const pivot = new THREE.Group();
      pivot.position.set(ax, seated ? 1.03 : 1.28, 0);
      const arm = new THREE.Mesh(armGeo, coatMat);
      arm.position.set(0, -0.22, 0);
      arm.castShadow = false;
      pivot.add(arm);
      if (holdNote) {
        const board = new THREE.Mesh(clipboardGeo, paperMat);
        board.position.set(0, -0.44, 0.13);
        pivot.add(board);
      }
      if (seated) {
        pivot.rotation.x = -0.52;
      }
      root.add(pivot);
      return pivot;
    };

    const leftArm = buildArm(-0.26, withClipboard);
    const rightArm = buildArm(0.26, false);

    parent.add(root);
    actors.push({
      root,
      headPivot,
      leftArm,
      rightArm,
      siteX,
      siteZ,
      baseY: localY,
      baseYaw: yaw,
      groupKind,
      animKind,
      phase: phaseSeq * 0.73,
    });
    phaseSeq++;
  };

  // =========================================================================
  // 1. RECTORATE (-86, 20): F1..F5, F7 CLASSROOMS & HALLWAYS + F6 CONFERENCE
  // =========================================================================
  const rX = -86;
  const rZ = 20;
  const rectByFloor = new Map(rectorateFloors.map((s) => [s.floor, s.interiorGroup]));

  const rectGround = interiorGroupsByBuilding.rectorate_ground;
  if (rectGround) {
    // F1 Reception & Hallway Break Socializing
    spawnActor(rectGround, 2.0, 0.9, -4.4, rX + 2.0, rZ - 4.4, 0, true, 0, 'class_actor', 'seated');
    spawnActor(rectGround, -15.5, 0.9, -6.5, rX - 15.5, rZ - 6.5, 0, false, 2, 'class_actor', 'lecture', true);
    spawnActor(rectGround, -15.5, 0.9, -4.6, rX - 15.5, rZ - 4.6, Math.PI, true, 4, 'class_actor', 'seated');
    // Break pair in Main F1 Lobby
    spawnActor(rectGround, 19.2, 0.9, 1.8, rX + 19.2, rZ + 1.8, 0.25, false, 3, 'break_social', 'chat');
    spawnActor(rectGround, 19.8, 0.9, 2.8, rX + 19.8, rZ + 2.8, -Math.PI + 0.25, false, 6, 'break_social', 'chat');
  }

  for (const fl of [2, 3, 4, 5, 7]) {
    const fGrp = rectByFloor.get(fl);
    if (!fGrp) continue;
    const fy = 0.9 + (fl - 1) * 3.45;
    // Lecturer in room N01
    spawnActor(fGrp, -16.7, fy, -6.8, rX - 16.7, rZ - 6.8, 0, false, fl % 3, 'class_actor', 'lecture', true);
    // Seated student in N01 (clear of podium at -15.3)
    spawnActor(fGrp, -18.56, fy, -4.78, rX - 18.56, rZ - 4.78, Math.PI, true, 3 + (fl % 4), 'class_actor', 'seated');
    // Lecturer in N05
    spawnActor(fGrp, 7.4, fy, 7.1, rX + 7.4, rZ + 7.1, Math.PI, false, (fl + 1) % 3, 'class_actor', 'lecture', true);
    // Seated student in N05
    spawnActor(fGrp, 5.54, fy, 5.08, rX + 5.54, rZ + 5.08, 0, true, 4 + (fl % 3), 'class_actor', 'seated');

    if (fl === 4) {
      // IT Lab 402 Instructor + two additional students at clear PCs
      spawnActor(fGrp, -1.0, fy, -7.55, rX - 1.0, rZ - 7.55, 0, false, 0, 'class_actor', 'lecture', true);
      spawnActor(fGrp, -5.8, fy, -5.78, rX - 5.8, rZ - 5.78, Math.PI, true, 4, 'class_actor', 'seated');
      spawnActor(fGrp, -0.4, fy, -3.78, rX - 0.4, rZ - 3.78, Math.PI, true, 6, 'class_actor', 'seated');
    }

    // Break-time conversing student pair in corridor (away from static F2/F3/F5/F7 char at x=-4.5)
    spawnActor(fGrp, 3.2, fy, 0.35, rX + 3.2, rZ + 0.35, Math.PI * 0.5, false, 3, 'break_social', 'chat');
    spawnActor(fGrp, 4.35, fy, 0.35, rX + 4.35, rZ + 0.35, -Math.PI * 0.5, false, 4, 'break_social', 'chat');
  }

  // RECTORATE F6 CONFERENCE HALL (floorY = 18.15, stageY = 18.71)
  const rectF6 = rectByFloor.get(6);
  if (rectF6) {
    const f6Y = 18.15;
    const stageY = f6Y + 0.56;
    // Keynote speaker behind podium (-18.5, 2.4) facing audience (+X)
    spawnActor(rectF6, -19.25, stageY, 2.4, rX - 19.25, rZ + 2.4, Math.PI * 0.5, false, 0, 'conference', 'speaker', true);
    // Rector & Presidium seated behind table (-21.8) facing audience (+X)
    spawnActor(rectF6, -22.6, stageY, -1.3, rX - 22.6, rZ - 1.3, Math.PI * 0.5, true, 1, 'conference', 'seated');
    spawnActor(rectF6, -22.6, stageY, 0.0, rX - 22.6, rZ, Math.PI * 0.5, true, 0, 'conference', 'seated');
    spawnActor(rectF6, -22.6, stageY, 1.3, rX - 22.6, rZ + 1.3, Math.PI * 0.5, true, 2, 'conference', 'seated');

    // 24 Seated Conference Attendees across rows & columns (chairs face -X toward stage)
    const seatCoords: Array<[number, number, number]> = [
      [0, -1, 0], [0, -1, 2], [0, 1, 1], [0, 1, 3],
      [1, -1, 1], [1, -1, 3], [1, 1, 0], [1, 1, 2],
      [2, -1, 0], [2, -1, 2], [2, -1, 4], [2, 1, 1],
      [3, -1, 1], [3, 1, 0], [3, 1, 3], [4, -1, 0],
      [4, -1, 3], [4, 1, 2], [5, -1, 2], [5, 1, 1],
      [5, 1, 4], [6, -1, 1], [6, 1, 0], [7, -1, 2],
    ];
    seatCoords.forEach(([r, zGroup, c], idx) => {
      const sx = -14.2 + r * 2.7;
      const sz = zGroup * (1.6 + c * 1.02);
      spawnActor(
        rectF6,
        sx,
        f6Y,
        sz,
        rX + sx,
        rZ + sz,
        -Math.PI * 0.5,
        true,
        idx % 7,
        'conference',
        'seated'
      );
    });
  }

  // =========================================================================
  // 2. 2ND ACADEMIC BUILDING (40, -64): F1..F4 CLASSROOMS, LABS & CORRIDORS
  // =========================================================================
  const b2X = 40;
  const b2Z = -64;
  const b2ByFloor = new Map(building2Floors.map((s) => [s.floor, s.interiorGroup]));

  const b2Ground = interiorGroupsByBuilding.northeast_main_hall_ground;
  if (b2Ground) {
    spawnActor(b2Ground, -15.6, 0.85, -5.2, b2X - 15.6, b2Z - 5.2, 0, false, 1, 'class_actor', 'lecture', true);
    spawnActor(b2Ground, -15.6, 0.85, -2.58, b2X - 15.6, b2Z - 2.58, Math.PI, true, 4, 'class_actor', 'seated');
    spawnActor(b2Ground, 12.1, 0.85, -5.2, b2X + 12.1, b2Z - 5.2, 0, false, 0, 'class_actor', 'lecture', true);
    // Break pair near B2 main lobby
    spawnActor(b2Ground, -1.2, 0.85, 2.2, b2X - 1.2, b2Z + 2.2, 0.4, false, 3, 'break_social', 'chat');
    spawnActor(b2Ground, -0.35, 0.85, 3.05, b2X - 0.35, b2Z + 3.05, -Math.PI + 0.4, false, 6, 'break_social', 'chat');
  }

  for (const fl of [2, 3]) {
    const fGrp = b2ByFloor.get(fl);
    if (!fGrp) continue;
    const fy = 0.85 + (fl - 1) * 3.45;
    spawnActor(fGrp, 0.0, fy, -6.1, b2X, b2Z - 6.1, 0, false, fl % 3, 'class_actor', 'lecture', true);
    spawnActor(fGrp, -0.46, fy, -4.08, b2X - 0.46, b2Z - 4.08, Math.PI, true, 4, 'class_actor', 'seated');
    spawnActor(fGrp, -12.8, fy, 6.2, b2X - 12.8, b2Z + 6.2, Math.PI, false, 2, 'class_actor', 'lecture', true);
    spawnActor(fGrp, 3.5, fy, 0.25, b2X + 3.5, b2Z + 0.25, Math.PI * 0.5, false, 3, 'break_social', 'chat');
    spawnActor(fGrp, 4.65, fy, 0.25, b2X + 4.65, b2Z + 0.25, -Math.PI * 0.5, false, 6, 'break_social', 'chat');
  }

  const b2F4 = b2ByFloor.get(4);
  if (b2F4) {
    const fy = 11.2;
    spawnActor(b2F4, -22.2, fy, -2.5, b2X - 22.2, b2Z - 2.5, Math.PI * 0.5, false, 0, 'class_actor', 'lecture', true);
    spawnActor(b2F4, -13.5, fy, -5.28, b2X - 13.5, b2Z - 5.28, Math.PI, true, 4, 'class_actor', 'seated');
    spawnActor(b2F4, -6.5, fy, -5.28, b2X - 6.5, b2Z - 5.28, Math.PI, true, 3, 'class_actor', 'seated');
    spawnActor(b2F4, 6.0, fy, -5.28, b2X + 6.0, b2Z - 5.28, Math.PI, true, 6, 'class_actor', 'seated');
  }

  // =========================================================================
  // 3. 5TH BUILDING (46, -94), LIBRARY (44, -12), TECHNOPARK (46, 19)
  // =========================================================================
  const b5X = 46;
  const b5Z = -94;
  const b5Ground = interiorGroupsByBuilding.south_stadium_pavilion_ground;
  if (b5Ground) {
    spawnActor(b5Ground, -7.5, 0.65, -5.2, b5X - 7.5, b5Z - 5.2, 0, false, 2, 'class_actor', 'lecture', true);
    spawnActor(b5Ground, -7.5, 0.65, -2.88, b5X - 7.5, b5Z - 2.88, Math.PI, true, 4, 'class_actor', 'seated');
    spawnActor(b5Ground, 3.2, 0.65, -5.2, b5X + 3.2, b5Z - 5.2, 0, false, 0, 'class_actor', 'lecture', true);
  }
  if (fifthF2Group) {
    spawnActor(fifthF2Group, -7.5, 4.0, -5.1, b5X - 7.5, b5Z - 5.1, 0, false, 1, 'class_actor', 'lecture', true);
    spawnActor(fifthF2Group, -7.96, 4.0, -2.98, b5X - 7.96, b5Z - 2.98, Math.PI, true, 3, 'class_actor', 'seated');
    spawnActor(fifthF2Group, 0.2, 4.0, 2.4, b5X + 0.2, b5Z + 2.4, Math.PI * 0.5, false, 4, 'break_social', 'chat');
    spawnActor(fifthF2Group, 1.3, 4.0, 2.4, b5X + 1.3, b5Z + 2.4, -Math.PI * 0.5, false, 6, 'break_social', 'chat');
  }

  const libX = 44;
  const libZ = -12;
  const libGroup = interiorGroupsByBuilding.building_5_new;
  if (libGroup) {
    // Librarian behind circulation desk (2.4, 10.2)
    spawnActor(libGroup, 3.45, 0.9, 10.2, libX + 3.45, libZ + 10.2, -Math.PI * 0.5, false, 2, 'class_actor', 'stand_work');
    // 6 Readers seated at reading tables
    const libSeats: Array<[number, number, number, number]> = [
      [0.8 - 0.68, -10.5 + 1.02, Math.PI, 4],
      [0.8 + 0.68, -10.5 - 1.02, 0, 3],
      [0.8 - 0.68, -4.5 + 1.02, Math.PI, 6],
      [0.8 + 0.68, 1.5 - 1.02, 0, 1],
      [0.0 - 0.68, 12.2 + 1.02, Math.PI, 4],
      [0.0 + 0.68, 12.2 + 1.02, Math.PI, 3],
    ];
    for (const [lx, lz, yaw, outfit] of libSeats) {
      spawnActor(libGroup, lx, 0.9, lz, libX + lx, libZ + lz, yaw, true, outfit, 'class_actor', 'seated');
    }
  }

  const tpX = 46;
  const tpZ = 19;
  const tpGroup = interiorGroupsByBuilding.east_rotunda_hall;
  if (tpGroup) {
    // 2 Developers working at 3D printers (9.5, ±2.2)
    spawnActor(tpGroup, 8.2, 0.9, -2.5, tpX + 8.2, tpZ - 2.5, Math.PI * 0.5, false, 7, 'class_actor', 'stand_work');
    spawnActor(tpGroup, 8.2, 0.9, 2.2, tpX + 8.2, tpZ + 2.2, Math.PI * 0.5, false, 4, 'class_actor', 'stand_work');
    // 2 Researchers at innovation table (5.4, 0.2)
    spawnActor(tpGroup, 4.1, 0.9, 1.45, tpX + 4.1, tpZ + 1.45, Math.PI, true, 3, 'class_actor', 'seated');
    spawnActor(tpGroup, 6.7, 0.9, -1.05, tpX + 6.7, tpZ - 1.05, 0, true, 0, 'class_actor', 'seated');
    // 1 Student developer at PC workstation (-4.2, -1.8)
    spawnActor(tpGroup, -4.82, 0.9, -1.04, tpX - 4.82, tpZ - 1.04, Math.PI, true, 6, 'class_actor', 'seated');
  }

  // =========================================================================
  // 4. OUTDOOR COURTYARD & STUDENT GAZEBO BREAK-TIME SOCIALIZING
  // =========================================================================
  // Inside & around Student Gazebo (-33, 0, 50)
  spawnActor(campusSiteGroup, -34.2, 0.34, 50.0, -34.2, 50.0, Math.PI * 0.5, true, 4, 'break_social', 'seated');
  spawnActor(campusSiteGroup, -31.8, 0.34, 50.0, -31.8, 50.0, -Math.PI * 0.5, true, 3, 'break_social', 'seated');
  spawnActor(campusSiteGroup, -33.0, 0.08, 45.2, -33.0, 45.2, 0.15, false, 6, 'break_social', 'chat');
  spawnActor(campusSiteGroup, -32.2, 0.08, 46.2, -32.2, 46.2, -Math.PI + 0.15, false, 4, 'break_social', 'chat');

  // Rectorate Fountain Plaza & Central Promenade break pairs
  spawnActor(campusSiteGroup, -75.4, 0.14, 52.0, -75.4, 52.0, 0.5, false, 3, 'break_social', 'chat');
  spawnActor(campusSiteGroup, -74.6, 0.14, 52.8, -74.6, 52.8, -Math.PI + 0.5, false, 6, 'break_social', 'chat');
  spawnActor(campusSiteGroup, 7.6, 0.24, 72.0, 7.6, 72.0, 1.3, false, 4, 'break_social', 'chat');
  spawnActor(campusSiteGroup, 8.7, 0.24, 72.3, 8.7, 72.3, -1.8, false, 2, 'break_social', 'chat');
  spawnActor(campusSiteGroup, 34.0, 0.1, -46.0, 34.0, -46.0, 0.8, false, 3, 'break_social', 'chat');
  spawnActor(campusSiteGroup, 34.9, 0.1, -46.7, 34.9, -46.7, -2.3, false, 4, 'break_social', 'chat');

  // =========================================================================
  // 5. ANIMATED MINI-FOOTBALL MATCHES (OUTDOOR STADIUM + INDOOR SPORTS HALL)
  // =========================================================================
  const matches: FootballMatch[] = [];

  const createFootballPlayer = (
    parent: THREE.Group,
    homeX: number,
    y: number,
    homeZ: number,
    radiusX: number,
    radiusZ: number,
    team: 'blue' | 'red',
    phase: number
  ): FootballPlayer => {
    const root = new THREE.Group();
    root.position.set(homeX, y, homeZ);
    const jerseyMat = outfitPalette[team === 'blue' ? 4 : 5];

    const torso = new THREE.Mesh(torsoGeo, jerseyMat);
    torso.position.y = 1.04;
    torso.castShadow = false;
    root.add(torso);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.49;
    head.castShadow = false;
    root.add(head);

    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.y = 1.51;
    hair.castShadow = false;
    root.add(hair);

    const makeLeg = (lx: number) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.76, 0);
      const m = new THREE.Mesh(legStandGeo, pantsDarkMat);
      m.position.y = -0.37;
      m.castShadow = false;
      p.add(m);
      const s = new THREE.Mesh(shoeGeo, shoeMat);
      s.position.set(0, -0.71, 0.03);
      s.castShadow = false;
      p.add(s);
      root.add(p);
      return p;
    };
    const leftLeg = makeLeg(-0.1);
    const rightLeg = makeLeg(0.1);

    const makeArm = (ax: number) => {
      const p = new THREE.Group();
      p.position.set(ax, 1.28, 0);
      const m = new THREE.Mesh(armGeo, jerseyMat);
      m.position.y = -0.22;
      m.castShadow = false;
      p.add(m);
      root.add(p);
      return p;
    };
    const leftArm = makeArm(-0.26);
    const rightArm = makeArm(0.26);

    parent.add(root);
    return {
      root,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      homeX,
      homeZ,
      radiusX,
      radiusZ,
      phase,
      team,
      currentX: homeX,
      currentZ: homeZ,
      currentYaw: 0,
    };
  };

  // 5A. Outdoor Stadium Match (site center (2, -10), pitch y = -1.46, goals at z = ±12.1)
  const stX = 2;
  const stZ = -10;
  const stPitchY = -1.46;
  const outdoorPlayers: FootballPlayer[] = [
    createFootballPlayer(campusSiteGroup, stX - 2.6, stPitchY, stZ + 4.8, 3.2, 4.2, 'blue', 0.2),
    createFootballPlayer(campusSiteGroup, stX + 2.8, stPitchY, stZ + 2.2, 3.4, 4.8, 'blue', 1.7),
    createFootballPlayer(campusSiteGroup, stX - 1.2, stPitchY, stZ - 1.4, 3.8, 5.0, 'blue', 3.1),
    createFootballPlayer(campusSiteGroup, stX + 0.4, stPitchY, stZ + 8.6, 2.2, 1.5, 'blue', 4.4),
    createFootballPlayer(campusSiteGroup, stX + 2.6, stPitchY, stZ - 4.8, 3.2, 4.2, 'red', 0.9),
    createFootballPlayer(campusSiteGroup, stX - 2.8, stPitchY, stZ - 2.2, 3.4, 4.8, 'red', 2.4),
    createFootballPlayer(campusSiteGroup, stX + 1.2, stPitchY, stZ + 1.4, 3.8, 5.0, 'red', 3.9),
    createFootballPlayer(campusSiteGroup, stX - 0.4, stPitchY, stZ - 8.6, 2.2, 1.5, 'red', 5.2),
  ];
  const outdoorBall = new THREE.Mesh(outdoorBallGeo, ballMat);
  outdoorBall.position.set(stX, stPitchY + 0.14, stZ);
  outdoorBall.castShadow = false;
  campusSiteGroup.add(outdoorBall);

  matches.push({
    players: outdoorPlayers,
    ball: outdoorBall,
    pitchY: stPitchY,
    ballRadius: 0.14,
    boundX: 6.2,
    boundZ: 9.8,
    axisXPrimary: false,
    isLocalCoords: false,
    siteCenterX: stX,
    siteCenterZ: stZ,
    speedMult: 1.0,
    phaseOffset: 0,
  });

  // 14 Cheering Spectators on Outdoor Stadium Bleachers (west & east tiers)
  const bleacherSpecs: Array<[number, number, number]> = [
    [-1, 0, -10], [-1, 1, -4], [-1, 2, 1], [-1, 0, 7], [-1, 3, -7], [-1, 2, 11], [-1, 1, -13],
    [1, 0, -8], [1, 1, -2], [1, 2, 4], [1, 0, 9], [1, 3, 2], [1, 2, -12], [1, 1, 13],
  ];
  bleacherSpecs.forEach(([side, tier, zOff], idx) => {
    const sx = stX + side * (16.4 + tier * 1.55);
    const sy = -1.52 + (tier + 1) * 0.42;
    const sz = stZ + zOff;
    const yaw = side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    spawnActor(
      campusSiteGroup,
      sx,
      sy,
      sz,
      sx,
      sz,
      yaw,
      true,
      idx % 7,
      'football',
      'cheer'
    );
  });

  // 5B. Indoor Sports Hall Match (site (19, -94), floorY = 0.65, goals at local x = ±9.0)
  const gymX = 19;
  const gymZ = -94;
  const gymGroup = interiorGroupsByBuilding.sports_gym;
  if (gymGroup) {
    const gymY = 0.65;
    const indoorPlayers: FootballPlayer[] = [
      createFootballPlayer(gymGroup, -3.5, gymY, -1.6, 3.0, 2.2, 'blue', 0.5),
      createFootballPlayer(gymGroup, -1.2, gymY, 1.8, 3.2, 2.2, 'blue', 2.0),
      createFootballPlayer(gymGroup, -6.2, gymY, 0.0, 1.2, 1.8, 'blue', 3.8),
      createFootballPlayer(gymGroup, 3.5, gymY, 1.6, 3.0, 2.2, 'red', 1.2),
      createFootballPlayer(gymGroup, 1.2, gymY, -1.8, 3.2, 2.2, 'red', 2.8),
      createFootballPlayer(gymGroup, 6.2, gymY, 0.0, 1.2, 1.8, 'red', 4.5),
    ];
    const indoorBall = new THREE.Mesh(indoorBallGeo, ballMat);
    indoorBall.position.set(0, gymY + 0.12, 0);
    indoorBall.castShadow = false;
    gymGroup.add(indoorBall);

    matches.push({
      players: indoorPlayers,
      ball: indoorBall,
      pitchY: gymY,
      ballRadius: 0.12,
      boundX: 7.2,
      boundZ: 3.3,
      axisXPrimary: true,
      isLocalCoords: true,
      siteCenterX: gymX,
      siteCenterZ: gymZ,
      speedMult: 1.12,
      phaseOffset: 1.8,
    });

    // 6 Cheering Spectators seated along North Sports Hall benches (local z = -6.5, facing +Z court)
    for (const [idx, bx] of [-6.6, -5.2, -3.8, 3.8, 5.2, 6.6].entries()) {
      spawnActor(
        gymGroup,
        bx,
        gymY + 0.04,
        -6.5,
        gymX + bx,
        gymZ - 6.5,
        0,
        true,
        idx % 7,
        'football',
        'cheer'
      );
    }
  }

  // Initialize every actor pose cleanly at frame 0 before distance culling kicks in
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (a.animKind === 'speaker') {
      a.rightArm.rotation.x = -0.82;
      a.leftArm.rotation.x = -0.48;
    } else if (a.animKind === 'lecture') {
      a.rightArm.rotation.x = -0.7;
      a.leftArm.rotation.x = -0.55;
    } else if (a.animKind === 'stand_work') {
      a.leftArm.rotation.x = -0.62;
      a.rightArm.rotation.x = -0.62;
    }
  }

  // =========================================================================
  // PER-FRAME SIMULATION UPDATE (35M HORIZONTAL ANIMATION CULLING, ZERO GC)
  // =========================================================================
  const update = (
    dt: number,
    elapsed: number,
    camSx: number,
    camSz: number,
    opts: {
      isNight: boolean;
      isTwilightThin: boolean;
      isBreakMode: boolean;
      hideOutdoorFootball?: boolean;
    }
  ) => {
    const showDayCampus = !opts.isNight;
    const showBreakSocial = !opts.isNight && !opts.isTwilightThin && opts.isBreakMode;

    // 1. Update Classroom, Conference, Break Social, and Spectator Actors
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      let visible = showDayCampus;
      if (a.groupKind === 'break_social') {
        visible = showBreakSocial;
      } else if (a.groupKind === 'football' && opts.isTwilightThin) {
        visible = i % 2 === 0;
      }
      if (a.root.visible !== visible) {
        a.root.visible = visible;
      }
      if (!visible || !a.root.parent?.visible) continue;

      const dx = camSx - a.siteX;
      const dz = camSz - a.siteZ;
      if (dx * dx + dz * dz > CULL_DIST_SQ) continue;

      const t = elapsed + a.phase;
      if (a.animKind === 'speaker') {
        a.rightArm.rotation.x = -0.86 + Math.sin(t * 2.9) * 0.34;
        a.rightArm.rotation.z = -0.14 + Math.cos(t * 2.1) * 0.14;
        a.leftArm.rotation.x = -0.46 + Math.cos(t * 2.2) * 0.12;
        a.headPivot.rotation.y = Math.sin(t * 0.95) * 0.36;
        a.headPivot.rotation.x = Math.sin(t * 2.3) * 0.08;
        a.root.rotation.y = a.baseYaw + Math.sin(t * 0.65) * 0.14;
      } else if (a.animKind === 'lecture') {
        a.rightArm.rotation.x = -0.74 + Math.sin(t * 2.4) * 0.28;
        a.rightArm.rotation.z = -0.1 + Math.sin(t * 1.7) * 0.12;
        a.leftArm.rotation.x = -0.58;
        a.headPivot.rotation.y = Math.sin(t * 0.85) * 0.3;
        a.root.rotation.y = a.baseYaw + Math.sin(t * 0.55) * 0.18;
      } else if (a.animKind === 'chat') {
        a.rightArm.rotation.x = -0.64 + Math.sin(t * 3.1) * 0.3;
        a.leftArm.rotation.x = -0.42 + Math.cos(t * 2.4) * 0.18;
        a.headPivot.rotation.y = Math.sin(t * 1.6) * 0.22;
        a.headPivot.rotation.x = Math.sin(t * 3.2) * 0.09;
      } else if (a.animKind === 'cheer') {
        const excitement = Math.sin(t * 4.4);
        a.leftArm.rotation.x = -0.7 - Math.max(0, excitement) * 1.45;
        a.rightArm.rotation.x = -0.7 - Math.max(0, excitement) * 1.45;
        a.root.position.y = a.baseY + Math.max(0, excitement) * 0.06;
        a.headPivot.rotation.x = Math.sin(t * 2.8) * 0.1;
      } else if (a.animKind === 'stand_work') {
        a.leftArm.rotation.x = -0.62 + Math.sin(t * 4.2) * 0.09;
        a.rightArm.rotation.x = -0.62 + Math.cos(t * 4.5) * 0.09;
        a.headPivot.rotation.x = 0.1 + Math.sin(t * 1.4) * 0.06;
      } else {
        // Seated student / conference attendee / presidium
        a.headPivot.rotation.x = 0.05 + Math.sin(t * 1.35) * 0.08;
        a.headPivot.rotation.y = Math.sin(t * 0.72) * 0.12;
        a.rightArm.rotation.x = -0.54 + Math.sin(t * 3.2) * 0.07;
      }
    }

    // 2. Update Outdoor Stadium & Indoor Sports Hall Mini-Football Matches
    for (let mIdx = 0; mIdx < matches.length; mIdx++) {
      const m = matches[mIdx];
      const matchVisible =
        !opts.isNight && !(opts.hideOutdoorFootball && !m.isLocalCoords);
      if (m.ball.visible !== matchVisible) {
        m.ball.visible = matchVisible;
        for (let p = 0; p < m.players.length; p++) {
          m.players[p].root.visible = matchVisible;
        }
      }
      if (!matchVisible || !m.ball.parent?.visible) continue;

      const dx = camSx - m.siteCenterX;
      const dz = camSz - m.siteCenterZ;
      if (dx * dx + dz * dz > CULL_DIST_SQ) continue;

      const bt = (elapsed + m.phaseOffset) * m.speedMult;
      const ox = m.isLocalCoords ? 0 : m.siteCenterX;
      const oz = m.isLocalCoords ? 0 : m.siteCenterZ;
      const ballX = m.axisXPrimary
        ? ox + Math.sin(bt * 0.85) * m.boundX
        : ox + Math.sin(bt * 1.35) * m.boundX;
      const ballZ = m.axisXPrimary
        ? oz + Math.sin(bt * 1.45) * m.boundZ
        : oz + Math.sin(bt * 0.82) * m.boundZ;
      const ballBounce = Math.abs(Math.sin(bt * 3.8)) * 0.28;
      m.ball.position.set(ballX, m.pitchY + m.ballRadius + ballBounce, ballZ);
      m.ball.rotation.x += dt * 5.2;
      m.ball.rotation.z -= dt * 3.6;

      for (let pIdx = 0; pIdx < m.players.length; pIdx++) {
        const pl = m.players[pIdx];
        const pt = bt * 1.15 + pl.phase;
        // Blend tactical zone patrol with attraction toward the ball
        const patrolX = pl.homeX + Math.sin(pt * 0.92) * pl.radiusX;
        const patrolZ = pl.homeZ + Math.cos(pt * 0.78) * pl.radiusZ;
        const targetX = patrolX * 0.65 + ballX * 0.35;
        const targetZ = patrolZ * 0.65 + ballZ * 0.35;

        const vx = targetX - pl.currentX;
        const vz = targetZ - pl.currentZ;
        const stepAlpha = Math.min(1, dt * 3.6);
        pl.currentX += vx * stepAlpha;
        pl.currentZ += vz * stepAlpha;
        pl.root.position.set(pl.currentX, m.pitchY, pl.currentZ);

        // Turn toward ball or movement direction
        const lookX = ballX - pl.currentX;
        const lookZ = ballZ - pl.currentZ;
        const targetYaw = Math.atan2(lookX, lookZ);
        let diff = targetYaw - pl.currentYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        pl.currentYaw += diff * Math.min(1, dt * 7.5);
        pl.root.rotation.y = pl.currentYaw;

        const distBallSq = lookX * lookX + lookZ * lookZ;
        const runSwing = Math.sin(bt * 6.5 + pl.phase) * (distBallSq < 4.0 ? 0.78 : 0.48);
        pl.leftLeg.rotation.x = runSwing;
        pl.rightLeg.rotation.x = -runSwing;
        pl.leftArm.rotation.x = -runSwing * 0.75;
        pl.rightArm.rotation.x = runSwing * 0.75;
      }
    }
  };

  return { update };
}
