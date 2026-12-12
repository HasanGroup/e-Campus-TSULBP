export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface TreeCollider {
  x: number;
  z: number;
  r: number;
}

export interface WalkFloorZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'flat' | 'x' | 'z';
  priority: number;
}

const GRID_CELL_SIZE = 8;
const COLLISION_CHECK_RADIUS = 5.0;

export interface CampusSpatialMap {
  colliders: ColliderBox[];
  treeColliders: TreeCollider[];
  floorZones: WalkFloorZone[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  gridDirty: boolean;
  boxGrid: Map<number, number[]>;
  treeGrid: Map<number, number[]>;
  boxStamp: Int32Array;
  queryCounter: number;
}

function cellHash(cx: number, cz: number): number {
  return ((cx + 512) << 12) | (cz + 512);
}

export function createSpatialMap(): CampusSpatialMap {
  return {
    colliders: [],
    treeColliders: [],
    floorZones: [],
    bounds: { minX: -168, maxX: 175, minZ: -138, maxZ: 146 },
    gridDirty: true,
    boxGrid: new Map(),
    treeGrid: new Map(),
    boxStamp: new Int32Array(0),
    queryCounter: 1,
  };
}

export function buildSpatialHash(spatial: CampusSpatialMap): void {
  spatial.boxGrid.clear();
  spatial.treeGrid.clear();

  const boxes = spatial.colliders;
  spatial.boxStamp = new Int32Array(boxes.length);

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    const cMinX = Math.floor(b.minX / GRID_CELL_SIZE);
    const cMaxX = Math.floor(b.maxX / GRID_CELL_SIZE);
    const cMinZ = Math.floor(b.minZ / GRID_CELL_SIZE);
    const cMaxZ = Math.floor(b.maxZ / GRID_CELL_SIZE);
    for (let cx = cMinX; cx <= cMaxX; cx++) {
      for (let cz = cMinZ; cz <= cMaxZ; cz++) {
        const key = cellHash(cx, cz);
        let bucket = spatial.boxGrid.get(key);
        if (!bucket) {
          bucket = [];
          spatial.boxGrid.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }

  const trees = spatial.treeColliders;
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    const cMinX = Math.floor((t.x - t.r) / GRID_CELL_SIZE);
    const cMaxX = Math.floor((t.x + t.r) / GRID_CELL_SIZE);
    const cMinZ = Math.floor((t.z - t.r) / GRID_CELL_SIZE);
    const cMaxZ = Math.floor((t.z + t.r) / GRID_CELL_SIZE);
    for (let cx = cMinX; cx <= cMaxX; cx++) {
      for (let cz = cMinZ; cz <= cMaxZ; cz++) {
        const key = cellHash(cx, cz);
        let bucket = spatial.treeGrid.get(key);
        if (!bucket) {
          bucket = [];
          spatial.treeGrid.set(key, bucket);
        }
        bucket.push(i);
      }
    }
  }

  spatial.gridDirty = false;
}

export function addColliderCenter(
  spatial: CampusSpatialMap,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  minY = -4,
  maxY = 30
): void {
  spatial.colliders.push({
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    minZ: cz - depth * 0.5,
    maxZ: cz + depth * 0.5,
    minY,
    maxY,
  });
  spatial.gridDirty = true;
}

export function addWallSegmentCollider(
  spatial: CampusSpatialMap,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness = 0.9,
  maxY = 5.0
): void {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const steps = Math.max(1, Math.ceil(len / 2.2));
  const halfT = thickness * 0.5;
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const sx = x1 + dx * t0;
    const sz = z1 + dz * t0;
    const ex = x1 + dx * t1;
    const ez = z1 + dz * t1;
    spatial.colliders.push({
      minX: Math.min(sx, ex) - halfT,
      maxX: Math.max(sx, ex) + halfT,
      minZ: Math.min(sz, ez) - halfT,
      maxZ: Math.max(sz, ez) + halfT,
      minY: -2,
      maxY,
    });
  }
  spatial.gridDirty = true;
}

export function addFlatFloorZone(
  spatial: CampusSpatialMap,
  cx: number,
  cz: number,
  width: number,
  depth: number,
  height: number,
  priority: number
): void {
  spatial.floorZones.push({
    minX: cx - width * 0.5,
    maxX: cx + width * 0.5,
    minZ: cz - depth * 0.5,
    maxZ: cz + depth * 0.5,
    yStart: height,
    yEnd: height,
    axis: 'flat',
    priority,
  });
}

export function addRampFloorZone(
  spatial: CampusSpatialMap,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  yStart: number,
  yEnd: number,
  axis: 'x' | 'z',
  priority: number
): void {
  spatial.floorZones.push({
    minX,
    maxX,
    minZ,
    maxZ,
    yStart,
    yEnd,
    axis,
    priority,
  });
}

/**
 * Compute exact walkable ground height (stairs, sunken stadium, plinths, plazas, multi-story floors)
 * in site-local coordinates. Zero GC allocations.
 */
export function getWalkGroundHeight(
  spatial: CampusSpatialMap,
  sx: number,
  sz: number,
  currentY?: number
): number {
  let bestPriority = -1;
  let bestHeight = 0.08;

  const zones = spatial.floorZones;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (sx >= z.minX && sx <= z.maxX && sz >= z.minZ && sz <= z.maxZ) {
      let zoneH: number;
      if (z.axis === 'flat') {
        zoneH = z.yStart;
      } else if (z.axis === 'z') {
        const span = Math.max(0.001, z.maxZ - z.minZ);
        const t = Math.min(1, Math.max(0, (sz - z.minZ) / span));
        zoneH = z.yStart + (z.yEnd - z.yStart) * t;
      } else {
        const span = Math.max(0.001, z.maxX - z.minX);
        const t = Math.min(1, Math.max(0, (sx - z.minX) / span));
        zoneH = z.yStart + (z.yEnd - z.yStart) * t;
      }

      if (currentY !== undefined && zoneH > currentY + 1.15) {
        continue;
      }

      if (
        z.priority > bestPriority ||
        (z.priority === bestPriority && zoneH > bestHeight)
      ) {
        bestPriority = z.priority;
        bestHeight = zoneH;
      }
    }
  }

  return bestHeight;
}

const STEP_HEIGHT = 0.45;

function hitsCollider(
  spatial: CampusSpatialMap,
  x: number,
  z: number,
  feetY: number,
  radius: number
): boolean {
  if (spatial.gridDirty) {
    buildSpatialHash(spatial);
  }

  const headY = feetY + 1.68;
  const stepClearY = feetY + STEP_HEIGHT;
  const boxes = spatial.colliders;
  const trees = spatial.treeColliders;
  const stamp = ++spatial.queryCounter;

  const cMinX = Math.floor((x - COLLISION_CHECK_RADIUS) / GRID_CELL_SIZE);
  const cMaxX = Math.floor((x + COLLISION_CHECK_RADIUS) / GRID_CELL_SIZE);
  const cMinZ = Math.floor((z - COLLISION_CHECK_RADIUS) / GRID_CELL_SIZE);
  const cMaxZ = Math.floor((z + COLLISION_CHECK_RADIUS) / GRID_CELL_SIZE);

  for (let cx = cMinX; cx <= cMaxX; cx++) {
    for (let cz = cMinZ; cz <= cMaxZ; cz++) {
      const key = cellHash(cx, cz);
      const boxBucket = spatial.boxGrid.get(key);
      if (boxBucket) {
        for (let k = 0; k < boxBucket.length; k++) {
          const idx = boxBucket[k];
          if (spatial.boxStamp[idx] === stamp) continue;
          spatial.boxStamp[idx] = stamp;

          const b = boxes[idx];
          const bMinY = b.minY ?? -4;
          const bMaxY = b.maxY ?? 30;
          if (headY <= bMinY || stepClearY >= bMaxY) continue;
          if (
            x + radius > b.minX &&
            x - radius < b.maxX &&
            z + radius > b.minZ &&
            z - radius < b.maxZ
          ) {
            return true;
          }
        }
      }

      const treeBucket = spatial.treeGrid.get(key);
      if (treeBucket) {
        for (let k = 0; k < treeBucket.length; k++) {
          const t = trees[treeBucket[k]];
          const dx = x - t.x;
          const dz = z - t.z;
          const minD = radius + t.r;
          if (dx * dx + dz * dz < minD * minD) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

/**
 * Resolves AABB + cylinder collisions independently on X and Z within a 5m spatial radius
 * so the player slides smoothly along walls, fences, furniture, and trees without tunneling.
 */
export function resolveWalkCollision(
  spatial: CampusSpatialMap,
  prevX: number,
  prevZ: number,
  targetX: number,
  targetZ: number,
  feetY: number,
  radius = 0.44
): [number, number] {
  const rx = Math.min(spatial.bounds.maxX, Math.max(spatial.bounds.minX, targetX));
  const rz = Math.min(spatial.bounds.maxZ, Math.max(spatial.bounds.minZ, targetZ));

  const totalDist = Math.hypot(rx - prevX, rz - prevZ);
  const subSteps = totalDist > 0.35 ? Math.ceil(totalDist / 0.35) : 1;
  let curX = prevX;
  let curZ = prevZ;

  for (let s = 1; s <= subSteps; s++) {
    const stepTargetX = prevX + ((rx - prevX) * s) / subSteps;
    const stepTargetZ = prevZ + ((rz - prevZ) * s) / subSteps;

    if (!hitsCollider(spatial, stepTargetX, curZ, feetY, radius)) {
      curX = stepTargetX;
    }
    if (!hitsCollider(spatial, curX, stepTargetZ, feetY, radius)) {
      curZ = stepTargetZ;
    }
  }

  return [curX, curZ];
}

function hitsCameraSphere(
  spatial: CampusSpatialMap,
  x: number,
  y: number,
  z: number,
  radius: number
): boolean {
  if (spatial.gridDirty) {
    buildSpatialHash(spatial);
  }
  const boxes = spatial.colliders;
  const stamp = ++spatial.queryCounter;

  const cMinX = Math.floor((x - 1.5) / GRID_CELL_SIZE);
  const cMaxX = Math.floor((x + 1.5) / GRID_CELL_SIZE);
  const cMinZ = Math.floor((z - 1.5) / GRID_CELL_SIZE);
  const cMaxZ = Math.floor((z + 1.5) / GRID_CELL_SIZE);

  for (let cx = cMinX; cx <= cMaxX; cx++) {
    for (let cz = cMinZ; cz <= cMaxZ; cz++) {
      const key = cellHash(cx, cz);
      const boxBucket = spatial.boxGrid.get(key);
      if (!boxBucket) continue;
      for (let k = 0; k < boxBucket.length; k++) {
        const idx = boxBucket[k];
        if (spatial.boxStamp[idx] === stamp) continue;
        spatial.boxStamp[idx] = stamp;

        const b = boxes[idx];
        const bMinY = b.minY ?? -4;
        const bMaxY = b.maxY ?? 30;
        if (y + radius <= bMinY || y - radius >= bMaxY) continue;
        if (
          x + radius > b.minX &&
          x - radius < b.maxX &&
          z + radius > b.minZ &&
          z - radius < b.maxZ
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Returns safe [0.22 .. 1.0] arm fraction along pivot -> desiredCam in site-local space
 * so the GTA 3rd-person chase camera compresses smoothly in corridors/doorways instead of clipping walls.
 */
export function resolveCameraSpringArm(
  spatial: CampusSpatialMap,
  pivotSx: number,
  pivotY: number,
  pivotSz: number,
  desiredCamSx: number,
  desiredCamY: number,
  desiredCamSz: number
): number {
  const dx = desiredCamSx - pivotSx;
  const dy = desiredCamY - pivotY;
  const dz = desiredCamSz - pivotSz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.25) return 1.0;

  const steps = Math.max(4, Math.min(18, Math.ceil(dist / 0.24)));
  for (let s = 2; s <= steps; s++) {
    const t = s / steps;
    const sx = pivotSx + dx * t;
    const sy = pivotY + dy * t;
    const sz = pivotSz + dz * t;
    const groundY = getWalkGroundHeight(spatial, sx, sz, pivotY - 0.5);
    if (sy < groundY + 0.34 || hitsCameraSphere(spatial, sx, sy, sz, 0.24)) {
      return Math.max(0.24, (s - 1) / steps);
    }
  }
  return 1.0;
}
