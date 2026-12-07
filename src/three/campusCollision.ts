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

export interface CampusSpatialMap {
  colliders: ColliderBox[];
  treeColliders: TreeCollider[];
  floorZones: WalkFloorZone[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export function createSpatialMap(): CampusSpatialMap {
  return {
    colliders: [],
    treeColliders: [],
    floorZones: [],
    bounds: { minX: -168, maxX: 175, minZ: -138, maxZ: 146 },
  };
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
  // Subdivide diagonal or axis-aligned wall into tight AABB chunks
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

function hitsCollider(
  spatial: CampusSpatialMap,
  x: number,
  z: number,
  feetY: number,
  radius: number
): boolean {
  const headY = feetY + 1.65;
  const stepClearY = feetY + 0.36;
  const boxes = spatial.colliders;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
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
  const trees = spatial.treeColliders;
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    const dx = x - t.x;
    const dz = z - t.z;
    const minD = radius + t.r;
    if (dx * dx + dz * dz < minD * minD) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves AABB + cylinder collisions independently on X and Z so the player
 * slides smoothly along walls, fences, furniture, and trees without tunneling.
 */
export function resolveWalkCollision(
  spatial: CampusSpatialMap,
  prevX: number,
  prevZ: number,
  targetX: number,
  targetZ: number,
  feetY: number,
  radius = 0.46
): [number, number] {
  let rx = Math.min(spatial.bounds.maxX, Math.max(spatial.bounds.minX, targetX));
  let rz = Math.min(spatial.bounds.maxZ, Math.max(spatial.bounds.minZ, targetZ));

  // Sub-step if fast sprint frame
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
