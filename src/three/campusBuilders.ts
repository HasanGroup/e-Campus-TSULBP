import * as THREE from 'three';
import { CAMPUS_TILT_RAD, siteToWorld } from '../data/campusData';
import type { OsmDataset } from '../types/campus';
import {
  TextureRegistry,
  createAsphaltTexture,
  createBlueBannerTexture,
  createCrosswalkTexture,
  createFacadeTextures,
  createGateOrnamentTexture,
  createNoticeboardTexture,
  createPavingTileTexture,
  createPoolMosaicTexture,
  createRectorateSignTexture,
  createRoofTileTexture,
  createRunningTrackTexture,
  createStadiumPitchTexture,
  createStuccoWallTexture,
  createTajikistanFlagTexture,
  createTurfTexture,
} from './textures';

export interface WalkerAgent {
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  speed: number;
  phase: number;
  shirtHex: number;
}

export interface CampusBuildArtifacts {
  campusRoot: THREE.Group;
  campusSiteGroup: THREE.Group;
  buildingGroups: Record<string, THREE.Group>;
  clickableMeshes: THREE.Object3D[];
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  glassReflectiveMaterials: THREE.MeshPhysicalMaterial[];
  lampHeadMaterial: THREE.MeshStandardMaterial;
  flagMeshes: Array<{ mesh: THREE.Mesh; basePositions: Float32Array; width: number }>;
  waterMesh: THREE.Mesh;
  fountainJets: THREE.Mesh[];
  fountainRipples: THREE.Mesh[];
  walkers: WalkerAgent[];
  walkerBodies: THREE.InstancedMesh;
  walkerHeads: THREE.InstancedMesh;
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
    // Front slope
    -hw, 0, hd,
    hw, 0, hd,
    ridgeHalf, height, 0,
    -hw, 0, hd,
    ridgeHalf, height, 0,
    -ridgeHalf, height, 0,
    // Back slope
    hw, 0, -hd,
    -hw, 0, -hd,
    -ridgeHalf, height, 0,
    hw, 0, -hd,
    -ridgeHalf, height, 0,
    ridgeHalf, height, 0,
    // Right hip
    hw, 0, hd,
    hw, 0, -hd,
    ridgeHalf, height, 0,
    // Left hip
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

export function buildCampusArchitecture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): CampusBuildArtifacts {
  const campusRoot = new THREE.Group();
  campusRoot.name = 'tsulbp-campus-root';

  // Unified orthogonal blueprint site group aligned to Khujand satellite imagery
  const campusSiteGroup = new THREE.Group();
  campusSiteGroup.name = 'tsulbp-blueprint-site';
  campusSiteGroup.rotation.y = CAMPUS_TILT_RAD;
  campusRoot.add(campusSiteGroup);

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
  const travertineBeigeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createStuccoWallTexture(registry, maxAnisotropy, '#e8ce8e'),
      roughness: 0.78,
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
      color: 0x3b82b6,
      roughness: 0.08,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.96,
      emissive: new THREE.Color(0x93c5fd),
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.86,
    })
  );
  glassReflectiveMaterials.push(glassCyanMat);

  const bruschatkaMainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createPavingTileTexture(registry, maxAnisotropy, 34, 28),
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const bruschatkaWalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createPavingTileTexture(registry, maxAnisotropy, 10, 10),
      roughness: 0.85,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const asphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createAsphaltTexture(registry, maxAnisotropy),
      roughness: 0.92,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const turfGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createTurfTexture(registry, maxAnisotropy),
      roughness: 0.92,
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

  // Helper: Curbed Green Lawn Block (supports optional 2x2 internal cross paths)
  const addLawnBlock = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    options?: { crossPath?: boolean; elevation?: number; rotY?: number }
  ) => {
    const elev = options?.elevation ?? 0.34;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    if (options?.rotY) grp.rotation.y = options.rotY;

    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.7, elev, d + 0.7)),
      travertinePlinthMat
    );
    curb.position.y = elev * 0.5 + 0.04;
    curb.receiveShadow = true;
    grp.add(curb);

    const turf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, elev + 0.05, d)),
      turfGreenMat
    );
    turf.position.y = (elev + 0.05) * 0.5 + 0.04;
    turf.receiveShadow = true;
    grp.add(turf);

    if (options?.crossPath) {
      const pathW = 1.9;
      const hPath = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.72, 0.06, pathW)),
        bruschatkaWalkMat
      );
      hPath.position.y = elev + 0.08;
      hPath.receiveShadow = true;
      grp.add(hPath);

      const vPath = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pathW, 0.06, d + 0.72)),
        bruschatkaWalkMat
      );
      vPath.position.y = elev + 0.08;
      vPath.receiveShadow = true;
      grp.add(vPath);
    }

    campusSiteGroup.add(grp);
  };

  // Helper: Polygon/Trapezoid Green Lawn Block for blueprint diagonal edges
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

  // =========================================================================
  // 0. CAMPUS INTERLOCKING PAVED FLOOR (БРУСЧАТКА) + GREEN LAWN ZONES (1:1 BLUEPRINT)
  // =========================================================================
  const campusPavedDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(274, 0.08, 224)),
    bruschatkaMainMat
  );
  campusPavedDeck.position.set(0, 0.04, 2);
  campusPavedDeck.receiveShadow = true;
  campusSiteGroup.add(campusPavedDeck);

  // Diagonal walkway curb framing between Left Garden & Right Garden (blueprint left-lower)
  const diagWalk = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.4, 0.1, 40)),
    bruschatkaWalkMat
  );
  diagWalk.position.set(-70, 0.09, 68);
  diagWalk.rotation.y = -0.44;
  campusSiteGroup.add(diagWalk);

  // --- Bottom Gate Decorative Lawn Strips (2 outside front, 2 inside back) ---
  addLawnBlock(-105, 105, 32, 5.2, { elevation: 0.24 });
  addLawnBlock(-48, 105, 28, 5.2, { elevation: 0.24 });
  addLawnBlock(-105, 91, 32, 5.2, { elevation: 0.24 });
  addLawnBlock(-48, 91, 28, 5.2, { elevation: 0.24 });
  // Small outer SW corner bed outside gate left post
  addLawnBlock(-132, 102, 7, 7, { elevation: 0.24 });

  // --- Left Zone Garden Blocks behind Main Gate ---
  // Left 2x2 cross-divided square garden block
  addLawnBlock(-96, 68, 28, 24, { crossPath: true, elevation: 0.32 });
  // Small triangular lawn wedge between diagonal path and left square garden
  addPolygonLawn(
    [
      [-76, 80],
      [-65, 56],
      [-76, 56],
    ],
    0.26
  );
  // Right garden block next to diagonal path
  addLawnBlock(-50, 66, 22, 28, { elevation: 0.32 });
  // Small lawn wedge & noticeboard courtyard right of Main Building steps
  addLawnBlock(-44, 30, 12, 8.5, { elevation: 0.28 });

  // --- Vertical Lawn Strip Separating Auxiliary Red Roofs from Stadium ---
  addLawnBlock(-31, -12, 5.5, 30, { elevation: 0.34 });

  // --- Top-Left Open Green Lawn Blocks (separated by paved walkways) ---
  addLawnBlock(-78, -88, 38, 24, { elevation: 0.34 });
  addLawnBlock(-32, -88, 42, 24, { elevation: 0.34 });
  // Trapezoidal green lawn block left of L-pavilion
  addPolygonLawn(
    [
      [-100, -40],
      [-74, -40],
      [-70, -70],
      [-92, -70],
    ],
    0.32
  );
  // Twin conifer beds directly in front of L-shaped brown-roofed building
  addLawnBlock(-38, -44, 26, 9, { elevation: 0.32 });
  addLawnBlock(-10, -44, 15, 9, { elevation: 0.32 });

  // --- Central Zone: Four Park Quadrants Flanking Wide Promenade ---
  addLawnBlock(-26, 70, 5.5, 28, { elevation: 0.32 }); // Narrow west border strip
  addLawnBlock(-9, 70, 22, 28, { crossPath: true, elevation: 0.32 }); // Lower-left 2x2 quadrant
  addLawnBlock(34, 70, 28, 28, { crossPath: true, elevation: 0.32 }); // Lower-right 2x2 quadrant
  addLawnBlock(-10, 34, 24, 12.5, { elevation: 0.32 }); // Upper-left conifer quadrant
  addLawnBlock(32, 34, 22, 12.5, { elevation: 0.32 }); // Upper-right conifer quadrant

  // --- Right Zone: Dense Tree Bed beside Library & Large Eastern Lawns ---
  addLawnBlock(29, -12, 11, 28, { elevation: 0.34 }); // Dense conifer bed left of Library
  addLawnBlock(34, -49, 36, 11, { elevation: 0.34 }); // Conifer bed in front of NE complex
  // Top-right small divided lawn beds
  addLawnBlock(79, -92, 11, 16, { elevation: 0.3 });
  addLawnBlock(95, -92, 11, 16, { elevation: 0.3 });
  // Far-right rectangular lawn zones separated by clean walkways
  addLawnBlock(88, -62, 30, 26, { elevation: 0.32 });
  addLawnBlock(90, -24, 34, 18, { elevation: 0.32 });
  addLawnBlock(90, 2, 34, 18, { elevation: 0.32 });
  addLawnBlock(92, 62, 42, 56, { elevation: 0.32 });
  // Far-right continuous green border strip along eastern avenue
  addLawnBlock(125, -4, 11, 198, { elevation: 0.32 });

  // Right-side elevated paved plaza (брусчатка) around Library + southern steps
  const eastPlaza = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(44, 0.55, 56)),
    bruschatkaWalkMat
  );
  eastPlaza.position.set(46, 0.28, -4);
  eastPlaza.receiveShadow = true;
  campusSiteGroup.add(eastPlaza);

  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(20, 0.2, 0.8 + s * 0.5)),
      travertinePlinthMat
    );
    step.position.set(57, 0.1 + (2 - s) * 0.16, 24.4 + s * 0.5);
    campusSiteGroup.add(step);
  }

  // =========================================================================
  // 1. MAIN RECTORATE BUILDING (Left-Center Multi-Story Beige Complex)
  // =========================================================================
  const rectorateGroup = new THREE.Group();
  rectorateGroup.position.set(-86, 0, 20);

  const rectTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#ead092',
    corniceHex: '#f8fafc',
    plinthHex: '#cbd5e1',
    windowHex: '#255585',
    stories: 6,
    bays: 12,
    pilasters: true,
    seed: 101,
  });
  const rectSideTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#ead092',
    corniceHex: '#f8fafc',
    plinthHex: '#cbd5e1',
    windowHex: '#255585',
    stories: 6,
    bays: 4,
    pilasters: false,
    seed: 102,
  });

  const rectFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rectTex.map,
      emissiveMap: rectTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const rectSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rectSideTex.map,
      emissiveMap: rectSideTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.74,
      metalness: 0.04,
    })
  );
  nightEmissiveMaterials.push(rectFrontMat, rectSideMat);

  // Contact shadow grounding skirt + travertine plinth
  const rectBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(54.5, 0.9, 20.5)),
    travertinePlinthMat
  );
  rectBase.position.set(0, 0.45, 0);
  rectorateGroup.add(rectBase);

  const rectBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 21.5, 18)), [
    rectSideMat,
    rectSideMat,
    rectRoofSlabMat,
    travertinePlinthMat,
    rectFrontMat,
    rectFrontMat,
  ]);
  rectBody.position.set(0, 11.65, 0);
  rectBody.castShadow = true;
  rectorateGroup.add(rectBody);

  // Protruding white inter-floor cornice ledges
  for (let i = 1; i <= 6; i++) {
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(52.8, 0.36, 18.7)),
      stoneWhiteMat
    );
    ledge.position.set(0, 0.9 + i * 3.56, 0);
    rectorateGroup.add(ledge);
  }

  // Physical 3D pilasters across front & back facades
  for (let px = -22; px <= 22; px += 8.8) {
    for (const pz of [9.18, -9.18]) {
      const pilaster = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.76, 21.5, 0.52)),
        stoneWhiteMat
      );
      pilaster.position.set(px, 11.65, pz);
      rectorateGroup.add(pilaster);
    }
  }

  // Raised rooftop parapet + red Tajik signage board
  const parapet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50.5, 2.2, 1.1)),
    stoneWhiteMat
  );
  parapet.position.set(0, 23.4, 8.2);
  parapet.castShadow = true;
  rectorateGroup.add(parapet);

  const backParapet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50.5, 1.1, 0.7)),
    stoneWhiteMat
  );
  backParapet.position.set(0, 22.8, -8.4);
  rectorateGroup.add(backParapet);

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
  signMesh.position.set(0, 23.45, 8.78);
  rectorateGroup.add(signMesh);

  // Blue vertical facade banner & recessed vertical glass atrium bays
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createBlueBannerTexture(registry, maxAnisotropy),
      roughness: 0.38,
      metalness: 0.1,
    })
  );
  const bannerMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, 8.8, 0.32)),
    bannerMat
  );
  bannerMesh.position.set(19.5, 16.2, 9.28);
  rectorateGroup.add(bannerMesh);

  // Semicircular front-right columned canopy + recessed glass doors + wide tiered steps
  const rectDoorGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.8, 3.8, 0.4)),
    glassCyanMat
  );
  rectDoorGlass.position.set(20.5, 2.7, 9.16);
  rectorateGroup.add(rectDoorGlass);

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
  canopyDeck.castShadow = true;
  rectorateGroup.add(canopyDeck);

  for (let col = -3.8; col <= 3.8; col += 3.8) {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.3, 0.36, 4.3, 12)),
      stoneWhiteMat
    );
    pillar.position.set(20.5 + col, 2.35, 12.6);
    pillar.castShadow = true;
    rectorateGroup.add(pillar);
  }

  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(11.4, 0.24, 0.9 + s * 0.62)),
      travertinePlinthMat
    );
    step.position.set(20.5, 0.12 + (4 - s) * 0.18, 12.4 + s * 0.62);
    rectorateGroup.add(step);
  }

  // Rooftop flagpole & waving Tajikistan flag
  const createFlagAssembly = (
    parent: THREE.Group,
    px: number,
    baseY: number,
    pz: number,
    poleH: number,
    flagW: number,
    flagH: number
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
        map: createTajikistanFlagTexture(registry, maxAnisotropy),
        roughness: 0.58,
        metalness: 0.04,
        side: THREE.DoubleSide,
      })
    );
    const fMesh = new THREE.Mesh(fGeo, fMat);
    fMesh.position.set(px + 0.05, baseY + poleH - flagH * 0.52, pz);
    fMesh.castShadow = true;
    parent.add(fMesh);
    flagMeshes.push({ mesh: fMesh, basePositions: basePos, width: flagW });
  };

  createFlagAssembly(rectorateGroup, 0, 22.8, 8.2, 11.2, 7.0, 3.5);

  registerClickable(rectorateGroup, 'rectorate', clickableMeshes);
  campusSiteGroup.add(rectorateGroup);
  buildingGroups.rectorate = rectorateGroup;

  // Noticeboard / Honor Stand right of Main Building courtyard (blueprint match)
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
    [travertineBeigeMat, travertineBeigeMat, travertineBeigeMat, travertineBeigeMat, nbMat, nbMat]
  );
  board.position.set(0, 2.0, 0);
  board.castShadow = true;
  noticeGroup.add(board);
  campusSiteGroup.add(noticeGroup);

  // =========================================================================
  // 2. MONUMENTAL MAIN GATE + 3-BASIN BLUE REFLECTING POOL & FOUNTAIN (main_gate)
  // =========================================================================
  const gateGroup = new THREE.Group();
  gateGroup.position.set(-76, 0, 98);

  // 3-Basin Blue Reflecting Pool / Fountain in front of Main Building (world-site [-94, 44] -> relative [-18, -54])
  const poolRelX = -18;
  const poolRelZ = -54;
  const poolOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34.5, 0.72, 8.8)),
    stoneWhiteMat
  );
  poolOuter.position.set(poolRelX, 0.36, poolRelZ);
  poolOuter.castShadow = true;
  gateGroup.add(poolOuter);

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

  // Two travertine cross-bridges dividing the pool into 3 blue basins (1:1 blueprint)
  for (const bx of [poolRelX - 5.6, poolRelX + 5.6]) {
    const divider = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 0.78, 8.8)),
      stoneWhiteMat
    );
    divider.position.set(bx, 0.39, poolRelZ);
    gateGroup.add(divider);
  }

  // Animated fountain nozzles, vertical water jets & expanding ripple rings in the 3 basins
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

  for (const jx of [poolRelX - 11.2, poolRelX, poolRelX + 11.2]) {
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

  // Monumental Yellow/Ochre Triple-Arched Portal along bottom-left edge
  const gatePortalMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createStuccoWallTexture(registry, maxAnisotropy, '#dca02e'),
      roughness: 0.58,
      metalness: 0.08,
    })
  );
  const gateFriezeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createGateOrnamentTexture(registry, maxAnisotropy),
      roughness: 0.48,
      metalness: 0.1,
    })
  );

  // True beveled ExtrudeGeometry arches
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
  }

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

  // Wrought-iron gate bars in flanking bays
  for (let gx = -10.2; gx <= 10.2; gx += 0.85) {
    if (Math.abs(gx) < 4.1) continue;
    const bar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 4.0, 6)),
      darkIronMat
    );
    bar.position.set(gx, 2.0, 0);
    gateGroup.add(bar);
  }

  // Left & Right Yellow-Ochre Gate Wing Fences (spanning X = -126..-90 and -62..-32)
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
    base.castShadow = true;
    gateGroup.add(base);

    const rail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len, 0.12, 0.12)),
      darkIronMat
    );
    rail.position.set(mid, 2.55, 0);
    gateGroup.add(rail);

    const count = Math.round(len / 5.5);
    for (let i = 0; i <= count; i++) {
      const px = startX + (i / count) * len;
      const post = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.65, 2.9, 0.65)),
        gatePortalMat
      );
      post.position.set(px, 1.45, 0);
      gateGroup.add(post);
    }
  }

  // Ceremonial Waving Flags flanking the Main Entrance Gate
  createFlagAssembly(gateGroup, -15.5, 0, 3.2, 8.2, 4.0, 2.0);
  createFlagAssembly(gateGroup, 15.5, 0, 3.2, 8.2, 4.0, 2.0);

  // Zebra crosswalk outside main gate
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
  const crosswalk = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.5, 5.2)),
    crosswalkMat
  );
  crosswalk.rotation.x = -Math.PI * 0.5;
  crosswalk.position.set(0, 0.14, 15.0);
  gateGroup.add(crosswalk);

  registerClickable(gateGroup, 'main_gate', clickableMeshes);
  campusSiteGroup.add(gateGroup);
  buildingGroups.main_gate = gateGroup;

  // =========================================================================
  // 3. PERIMETER WALLS & WROUGHT-IRON FENCING (1:1 Blueprint Perimeter)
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
    wall.castShadow = true;
    wall.receiveShadow = true;
    fenceGroup.add(wall);

    const coping = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(len + 0.7, 0.35, 0.85)),
      travertinePlinthMat
    );
    coping.position.set(cx, wallH + 0.17, cz);
    coping.rotation.y = angle;
    fenceGroup.add(coping);
  };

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
      const bar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 5)),
        darkIronMat
      );
      bar.position.set(x1 + dx * t, 1.55, z1 + dz * t);
      fenceGroup.add(bar);
    }

    const piers = Math.max(1, Math.round(len / pierSpacing));
    for (let i = 0; i <= piers; i++) {
      const t = i / piers;
      const pier = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.45, 2.8, 0.45)),
        darkIronMat
      );
      pier.position.set(x1 + dx * t, 1.4, z1 + dz * t);
      pier.castShadow = true;
      fenceGroup.add(pier);
    }
  };

  // West solid wall stepping inward above Main Building + entire North solid wall (matches blueprint 1:1)
  addSolidWallSegment(-132, 100, -124, 16);
  addSolidWallSegment(-124, 16, -106, 16);
  addSolidWallSegment(-106, 16, -104, -108);
  addSolidWallSegment(-104, -108, 106, -108);

  // Dark wrought-iron fence along bottom-center-right & turning north to east plaza
  addIronFenceSegment(-32, 98, 4, 98);
  addIronFenceSegment(18, 98, 52, 98);
  addIronFenceSegment(52, 98, 52, 34);

  campusSiteGroup.add(fenceGroup);

  // =========================================================================
  // 4. SUNKEN / BORDERED RECTANGULAR FOOTBALL STADIUM (Center Zone)
  // =========================================================================
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.set(2, 0, -10);

  // Sloped concrete retaining embankment (wider western berm + crisp inner stadium deck)
  const embankment = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(52, 1.4, 44)),
    travertinePlinthMat
  );
  embankment.position.set(-2, 0.7, 0);
  embankment.castShadow = true;
  embankment.receiveShadow = true;
  stadiumGroup.add(embankment);

  // Sloped southern retaining wall face & tiered steps down to promenade
  const southEmbankWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(52, 1.4, 3.2)),
    concreteWallMat
  );
  southEmbankWall.position.set(-2, 0.65, 22.8);
  stadiumGroup.add(southEmbankWall);

  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(10.5, 0.25, 0.9 + s * 0.55)),
      stoneWhiteMat
    );
    step.position.set(9, 0.14 + (4 - s) * 0.24, 22.2 + s * 0.55);
    stadiumGroup.add(step);
  }

  // Rounded-rectangle multi-lane running track surrounding pitch
  const trackShape = new THREE.Shape();
  const tw = 16.5;
  const th = 14.5;
  trackShape.moveTo(-tw, -th);
  trackShape.lineTo(tw, -th);
  trackShape.absarc(tw, 0, th, -Math.PI * 0.5, Math.PI * 0.5, false);
  trackShape.lineTo(-tw, th);
  trackShape.absarc(-tw, 0, th, Math.PI * 0.5, Math.PI * 1.5, false);

  const trackGeo2 = trackGeo(
    new THREE.ExtrudeGeometry(trackShape, {
      depth: 0.22,
      bevelEnabled: false,
      curveSegments: 24,
    })
  );
  trackGeo2.rotateX(-Math.PI * 0.5);
  trackGeo2.rotateY(Math.PI * 0.5);
  const runningTrackMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createRunningTrackTexture(registry, maxAnisotropy),
      roughness: 0.85,
      metalness: 0.03,
    })
  );
  const trackMesh = new THREE.Mesh(trackGeo2, runningTrackMat);
  trackMesh.position.set(0, 1.38, 0);
  stadiumGroup.add(trackMesh);

  // Emerald football pitch with crisp white regulation lines (goal boxes at N & S)
  const pitchMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: createStadiumPitchTexture(registry, maxAnisotropy),
      roughness: 0.9,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const pitchMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(23, 35)),
    pitchMat
  );
  pitchMesh.rotation.x = -Math.PI * 0.5;
  pitchMesh.position.set(0, 1.64, 0);
  stadiumGroup.add(pitchMesh);

  // Football goals at north and south ends
  for (const gz of [-15.8, 15.8]) {
    const crossbar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.0, 0.14, 0.14)),
      stoneWhiteMat
    );
    crossbar.position.set(0, 3.3, gz);
    stadiumGroup.add(crossbar);

    for (const gx of [-2.5, 2.5]) {
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 8)),
        stoneWhiteMat
      );
      post.position.set(gx, 2.45, gz);
      stadiumGroup.add(post);
    }
  }

  registerClickable(stadiumGroup, 'stadium', clickableMeshes);
  campusSiteGroup.add(stadiumGroup);
  buildingGroups.stadium = stadiumGroup;

  // =========================================================================
  // 5. CENTRAL PARK PROMENADE & SECONDARY ARCHWAY (green_square)
  // =========================================================================
  const squareGroup = new THREE.Group();
  squareGroup.position.set(11, 0, 66);

  // Wide central interlocking stone promenade (X=11, width 14m, running Z=20..98)
  const promenadeMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(14, 0.24, 72)),
    bruschatkaWalkMat
  );
  promenadeMesh.position.set(0, 0.12, -2);
  promenadeMesh.receiveShadow = true;
  squareGroup.add(promenadeMesh);

  // Secondary yellow/ochre archway with dark roof cap (blueprint Z ~ 50 -> local Z = -16)
  for (const ax of [-5.2, 5.2]) {
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.1, 4.8, 1.4)),
      gatePortalMat
    );
    col.position.set(ax, 2.4, -16);
    col.castShadow = true;
    squareGroup.add(col);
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

  // South promenade entrance steps at Z = 96 -> local Z = 30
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
  // 6. LONG RED-ROOFED LIBRARY WITH ROUNDED SOUTHERN END (east_rotunda_hall)
  // =========================================================================
  const libraryGroup = new THREE.Group();
  libraryGroup.position.set(44, 0, -12);

  const libTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e6c982',
    corniceHex: '#f8fafc',
    plinthHex: '#8d2d26',
    windowHex: '#255585',
    stories: 2,
    bays: 8,
    pilasters: true,
    seed: 204,
  });
  const libMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: libTex.map,
      emissiveMap: libTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  nightEmissiveMaterials.push(libMat);

  const libPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(12.0, 0.9, 28.8)),
    redPlinthMat
  );
  libPlinth.position.set(0, 0.45, -1.5);
  libraryGroup.add(libPlinth);

  const libBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.2, 7.6, 28)),
    [libMat, libMat, travertinePlinthMat, redPlinthMat, libMat, libMat]
  );
  libBody.position.set(0, 4.7, -1.5);
  libBody.castShadow = true;
  libraryGroup.add(libBody);

  // White eaves gutter & cornice bands + pilasters
  for (const cy of [4.6, 8.6]) {
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(12.2, 0.34, 28.8)),
      stoneWhiteMat
    );
    ledge.position.set(0, cy, -1.5);
    libraryGroup.add(ledge);
  }
  for (let pz = -13; pz <= 10; pz += 5.75) {
    for (const px of [-5.75, 5.75]) {
      const pil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.4, 7.6, 0.6)),
        stoneWhiteMat
      );
      pil.position.set(px, 4.7, pz);
      libraryGroup.add(pil);
    }
  }

  // Semicircular southern reading rotunda bay with reflective glass & white columns
  const southBay = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(
        5.6,
        5.6,
        7.6,
        24,
        1,
        false,
        -Math.PI * 0.5,
        Math.PI
      )
    ),
    glassCyanMat
  );
  southBay.position.set(0, 4.7, 12.5);
  southBay.castShadow = true;
  libraryGroup.add(southBay);

  for (let i = 0; i <= 4; i++) {
    const ang = (i / 4) * Math.PI - Math.PI * 0.5;
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 7.8, 10)),
      stoneWhiteMat
    );
    col.position.set(Math.sin(ang) * 5.85, 4.7, 12.5 + Math.cos(ang) * 5.85);
    libraryGroup.add(col);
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
  bayCornice.position.set(0, 8.6, 12.5);
  libraryGroup.add(bayCornice);

  // Standing-seam red metal pitched roof with overhangs + conical rotunda cap
  const libRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(29.2, 12.6, 3.4)),
    redRoofMat
  );
  libRoof.rotation.y = Math.PI * 0.5;
  libRoof.position.set(0, 8.78, -1.5);
  libRoof.castShadow = true;
  libraryGroup.add(libRoof);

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
  bayConeRoof.position.set(0, 10.48, 12.5);
  bayConeRoof.castShadow = true;
  libraryGroup.add(bayConeRoof);

  registerClickable(libraryGroup, 'east_rotunda_hall', clickableMeshes);
  campusSiteGroup.add(libraryGroup);
  buildingGroups.east_rotunda_hall = libraryGroup;

  // =========================================================================
  // 7. SMALLER RED-ROOFED PAVILION BELOW LIBRARY (south_stadium_pavilion / Technopark)
  // =========================================================================
  const techGroup = new THREE.Group();
  techGroup.position.set(36, 0, 14);

  const techTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e6c982',
    corniceHex: '#f8fafc',
    plinthHex: '#8d2d26',
    windowHex: '#255585',
    stories: 1,
    bays: 6,
    pilasters: true,
    seed: 212,
  });
  const techMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: techTex.map,
      emissiveMap: techTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  nightEmissiveMaterials.push(techMat);

  const techPlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.6, 0.7, 8.8)),
    redPlinthMat
  );
  techPlinth.position.set(0, 0.35, 0);
  techGroup.add(techPlinth);

  const techBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(21.6, 4.6, 8.0)),
    [techMat, techMat, travertinePlinthMat, redPlinthMat, techMat, techMat]
  );
  techBody.position.set(0, 3.0, 0);
  techBody.castShadow = true;
  techGroup.add(techBody);

  const techGutter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(22.4, 0.3, 8.8)),
    stoneWhiteMat
  );
  techGutter.position.set(0, 5.4, 0);
  techGroup.add(techGutter);

  const techRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(23.0, 9.2, 2.7)),
    redRoofMat
  );
  techRoof.position.set(0, 5.55, 0);
  techRoof.castShadow = true;
  techGroup.add(techRoof);

  registerClickable(techGroup, 'south_stadium_pavilion', clickableMeshes);
  campusSiteGroup.add(techGroup);
  buildingGroups.south_stadium_pavilion = techGroup;

  // =========================================================================
  // 8. LONG SINGLE-STORY RED-ROOFED BUILDING + 2 AUXILIARY STRUCTURES (Left Rear)
  // =========================================================================
  const rearHallGroup = new THREE.Group();
  rearHallGroup.position.set(-82, 0, -18);

  const rearBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34, 5.8, 12.5)),
    [techMat, techMat, travertinePlinthMat, redPlinthMat, techMat, techMat]
  );
  rearBody.position.set(0, 2.9, 0);
  rearBody.castShadow = true;
  rearHallGroup.add(rearBody);

  // Small left vestibule entrance wing (visible in attached blueprint)
  const rearWing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.5, 4.2, 5.2)),
    travertineBeigeMat
  );
  rearWing.position.set(-18.5, 2.1, 2.2);
  rearWing.castShadow = true;
  rearHallGroup.add(rearWing);

  const rearCornice = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34.8, 0.32, 13.3)),
    stoneWhiteMat
  );
  rearCornice.position.set(0, 5.9, 0);
  rearHallGroup.add(rearCornice);

  const rearRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(35.6, 14.0, 3.6)),
    redRoofMat
  );
  rearRoof.position.set(0, 6.05, 0);
  rearRoof.castShadow = true;
  rearHallGroup.add(rearRoof);

  registerClickable(rearHallGroup, 'sports_hall', clickableMeshes);
  campusSiteGroup.add(rearHallGroup);
  buildingGroups.sports_hall = rearHallGroup;

  // Two smaller red-roofed utility/auxiliary structures to its right (unlabeled)
  const auxGroup = new THREE.Group();
  for (const [ax, az, bw, bd] of [
    [-52, -18, 7.2, 12.5],
    [-42, -17, 7.2, 15.5],
  ]) {
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, 4.8, bd)),
      travertineBeigeMat
    );
    body.position.set(ax, 2.4, az);
    body.castShadow = true;
    body.receiveShadow = true;
    auxGroup.add(body);

    const eaves = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw + 0.6, 0.25, bd + 0.6)),
      stoneWhiteMat
    );
    eaves.position.set(ax, 4.9, az);
    auxGroup.add(eaves);

    const roof = new THREE.Mesh(
      trackGeo(createPitchedRoofGeometry(bd + 1.0, bw + 1.0, 2.3)),
      redRoofMat
    );
    roof.rotation.y = Math.PI * 0.5;
    roof.position.set(ax, 5.02, az);
    roof.castShadow = true;
    auxGroup.add(roof);
  }
  campusSiteGroup.add(auxGroup);

  // =========================================================================
  // 9. L-SHAPED BROWN-ROOFED BUILDING (Top-Left-Center, Unlabeled)
  // =========================================================================
  const lBldgGroup = new THREE.Group();
  lBldgGroup.position.set(-36, 0, -58);

  const lMainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(30, 5.8, 8.8)),
    travertineBeigeMat
  );
  lMainBody.position.set(0, 2.9, 1.5);
  lMainBody.castShadow = true;
  lMainBody.receiveShadow = true;
  lBldgGroup.add(lMainBody);

  const lWingBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.2, 5.8, 11.5)),
    travertineBeigeMat
  );
  lWingBody.position.set(10.4, 2.9, -7.2);
  lWingBody.castShadow = true;
  lWingBody.receiveShadow = true;
  lBldgGroup.add(lWingBody);

  const lMainRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(31.2, 0.55, 9.8)),
    brownRoofMat
  );
  lMainRoof.position.set(0, 6.05, 1.5);
  lMainRoof.castShadow = true;
  lBldgGroup.add(lMainRoof);

  const lWingRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.2, 0.55, 12.2)),
    brownRoofMat
  );
  lWingRoof.position.set(10.4, 6.05, -7.2);
  lWingRoof.castShadow = true;
  lBldgGroup.add(lWingRoof);

  // Panoramic reflective cyan glass bays along south facade
  for (let gx = -11.5; gx <= 11.5; gx += 5.75) {
    const winBay = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 3.8, 0.35)),
      glassCyanMat
    );
    winBay.position.set(gx, 2.7, 6.0);
    lBldgGroup.add(winBay);
  }
  campusSiteGroup.add(lBldgGroup);

  // =========================================================================
  // 10. TOP-RIGHT MULTI-STORY ACADEMIC COMPLEX (northeast_main_hall)
  // =========================================================================
  const neHallGroup = new THREE.Group();
  neHallGroup.position.set(40, 0, -64);

  const neTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e5c678',
    corniceHex: '#f8fafc',
    plinthHex: '#cbd5e1',
    windowHex: '#255585',
    stories: 5,
    bays: 14,
    pilasters: true,
    seed: 301,
  });
  const neMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: neTex.map,
      emissiveMap: neTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  nightEmissiveMaterials.push(neMat);

  const nePlinth = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(50, 0.85, 16.5)),
    travertinePlinthMat
  );
  nePlinth.position.set(0, 0.42, 0);
  neHallGroup.add(nePlinth);

  const neMainBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(48.5, 17.5, 15)),
    [neMat, neMat, rectRoofSlabMat, travertinePlinthMat, neMat, neMat]
  );
  neMainBody.position.set(0, 9.6, 0);
  neMainBody.castShadow = true;
  neHallGroup.add(neMainBody);

  // Pitched roof & eaves cornice over top-right academic complex
  for (let i = 1; i <= 5; i++) {
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(49.2, 0.32, 15.6)),
      stoneWhiteMat
    );
    ledge.position.set(0, 0.85 + i * 3.45, 0);
    neHallGroup.add(ledge);
  }
  const neMainRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(49.8, 16.2, 3.2)),
    rectRoofSlabMat
  );
  neMainRoof.position.set(0, 18.4, 0);
  neMainRoof.castShadow = true;
  neHallGroup.add(neMainRoof);

  // Front-right projecting wing
  const neFrontWing = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(13.5, 14.0, 11)),
    [neMat, neMat, rectRoofSlabMat, travertinePlinthMat, neMat, neMat]
  );
  neFrontWing.position.set(17.5, 7.4, 12.2);
  neFrontWing.castShadow = true;
  neHallGroup.add(neFrontWing);

  // Eastern semicircular bay
  const neEastRotunda = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(5.8, 5.8, 12.2, 24, 1, false, 0, Math.PI)
    ),
    neMat
  );
  neEastRotunda.position.set(24.2, 6.5, 0);
  neEastRotunda.castShadow = true;
  neHallGroup.add(neEastRotunda);

  // West step-down side annex
  const neWestAnnex = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(6.5, 7.2, 8.5)),
    concreteWallMat
  );
  neWestAnnex.position.set(-27.2, 3.6, 2);
  neHallGroup.add(neWestAnnex);

  registerClickable(neHallGroup, 'northeast_main_hall', clickableMeshes);
  campusSiteGroup.add(neHallGroup);
  buildingGroups.northeast_main_hall = neHallGroup;

  // =========================================================================
  // 11. SMALLER ADMINISTRATIVE BUILDINGS BEHIND NE COMPLEX (building_5_new)
  // =========================================================================
  const b5Group = new THREE.Group();
  b5Group.position.set(42, 0, -94);

  const b5Tex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#edd07b',
    corniceHex: '#ffffff',
    plinthHex: '#9e2a22',
    windowHex: '#3c7db6',
    stories: 3,
    bays: 8,
    pilasters: true,
    seed: 505,
  });
  const b5Mat = trackMat(
    new THREE.MeshStandardMaterial({
      map: b5Tex.map,
      emissiveMap: b5Tex.emissiveMap,
      emissive: new THREE.Color(0xffe08a),
      emissiveIntensity: 0,
      roughness: 0.68,
      metalness: 0.05,
    })
  );
  nightEmissiveMaterials.push(b5Mat);

  // Right rear: 3-story New 5th Building with eastern semicircular rotunda
  const b5Main = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(28, 11.8, 15)),
    [b5Mat, b5Mat, travertinePlinthMat, redPlinthMat, b5Mat, b5Mat]
  );
  b5Main.position.set(4, 6.4, 0);
  b5Main.castShadow = true;
  b5Group.add(b5Main);

  const b5Roof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(29.2, 16.0, 3.6)),
    rectRoofSlabMat
  );
  b5Roof.position.set(4, 12.3, 0);
  b5Roof.castShadow = true;
  b5Group.add(b5Roof);

  // Twin dormer glass bays
  for (const dx of [-3.5, 11.5]) {
    const dormer = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.0, 12.2, 2.8)),
      b5Mat
    );
    dormer.position.set(dx, 6.6, 8.2);
    b5Group.add(dormer);

    const glass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 8.8, 0.3)),
      glassCyanMat
    );
    glass.position.set(dx, 6.8, 9.65);
    b5Group.add(glass);
  }

  // Semicircular eastern glass rotunda with white columns
  const rotundaGlass = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(5.6, 5.6, 11.2, 24, 1, false, 0, Math.PI)
    ),
    glassCyanMat
  );
  rotundaGlass.position.set(18, 6.1, 0);
  b5Group.add(rotundaGlass);

  for (let i = 0; i <= 5; i++) {
    const ang = (i / 5) * Math.PI - Math.PI * 0.5;
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.26, 0.3, 11.4, 10)),
      stoneWhiteMat
    );
    col.position.set(18 + Math.cos(ang) * 5.9, 6.2, Math.sin(ang) * 5.9);
    b5Group.add(col);
  }

  // Left rear: 2-story warm orange-ochre administrative building + bridge
  const orangeTex = createFacadeTextures(registry, maxAnisotropy, {
    wallHex: '#e5a356',
    corniceHex: '#fff7ed',
    plinthHex: '#9e2a22',
    windowHex: '#3b82b6',
    stories: 2,
    bays: 6,
    pilasters: true,
    seed: 506,
  });
  const orangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: orangeTex.map,
      emissiveMap: orangeTex.emissiveMap,
      emissive: new THREE.Color(0xffd27a),
      emissiveIntensity: 0,
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  nightEmissiveMaterials.push(orangeMat);

  const westOrangeAnnex = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(15.5, 9.2, 18)),
    orangeMat
  );
  westOrangeAnnex.position.set(-20, 4.6, 0);
  westOrangeAnnex.castShadow = true;
  b5Group.add(westOrangeAnnex);

  const westAnnexRoof = new THREE.Mesh(
    trackGeo(createPitchedRoofGeometry(16.4, 18.8, 3.4)),
    orangeMat
  );
  westAnnexRoof.position.set(-20, 9.2, 0);
  westAnnexRoof.castShadow = true;
  b5Group.add(westAnnexRoof);

  registerClickable(b5Group, 'building_5_new', clickableMeshes);
  campusSiteGroup.add(b5Group);
  buildingGroups.building_5_new = b5Group;

  // =========================================================================
  // 12. MOGOLTAU MOUNTAIN RIDGE SILHOUETTE (Northern Horizon)
  // =========================================================================
  const mountainGroup = new THREE.Group();
  mountainGroup.name = 'mogoltau-mountains';
  const ridgeSpecs = [
    { x: -380, z: -430, w: 340, h: 78, d: 170, col: 0x6b7280 },
    { x: -110, z: -465, w: 380, h: 108, d: 190, col: 0x64748b },
    { x: 185, z: -445, w: 360, h: 94, d: 180, col: 0x5f6b7a },
    { x: 430, z: -415, w: 310, h: 72, d: 160, col: 0x6b7280 },
  ];
  for (const spec of ridgeSpecs) {
    const mGeo = trackGeo(new THREE.ConeGeometry(spec.w * 0.52, spec.h, 7, 2));
    const mMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: spec.col,
        roughness: 0.94,
        metalness: 0.02,
        flatShading: true,
      })
    );
    const mMesh = new THREE.Mesh(mGeo, mMat);
    mMesh.position.set(spec.x, spec.h * 0.45, spec.z);
    mMesh.scale.set(1.2, 1, spec.d / spec.w);
    mountainGroup.add(mMesh);
  }
  campusRoot.add(mountainGroup);

  // =========================================================================
  // 13. DETAILED MULTI-SPECIES TREES (Conifers, Pines, Deciduous) & HEDGES
  // =========================================================================
  interface TreeSpec {
    x: number;
    y: number;
    z: number;
    scale: number;
    kind: 'cypress' | 'pine' | 'deciduous';
  }
  const treeList: TreeSpec[] = [];

  // A. Left 2x2 Garden Block behind Main Gate (4 quadrants x 6 trees)
  for (const qx of [-106, -101, -99, -92, -89, -85]) {
    for (const qz of [59, 63, 72, 76]) {
      treeList.push({ x: qx, y: 0.36, z: qz, scale: 0.78, kind: 'cypress' });
    }
  }
  // B. Right Garden Block behind Main Gate (4x5 neat rows)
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
  // C. Row of Cypresses directly in front of Main Building (behind 3-basin pool)
  for (let cx = -109; cx <= -79; cx += 4.2) {
    treeList.push({ x: cx, y: 0.1, z: 36.5, scale: 0.92, kind: 'cypress' });
  }
  // D. Vertical cypress row between Auxiliary red-roof sheds and Stadium
  for (let cz = -24; cz <= 0; cz += 4.6) {
    treeList.push({ x: -31, y: 0.38, z: cz, scale: 0.95, kind: 'cypress' });
  }
  // E. Twin conifer beds in front of L-shaped brown-roofed building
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
  // F. Center Zone Lower 2x2 Park Quadrants (4x4 trees each)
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
  // G. Center Zone Upper Conifer Quadrants (2 rows each)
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
  // H. Dense Conifer Grove between Stadium and Library (3 cols x 6 rows)
  for (const tx of [25.5, 29.0, 32.5]) {
    for (let tz = -23; tz <= -1; tz += 4.4) {
      treeList.push({ x: tx, y: 0.38, z: tz, scale: 1.02, kind: 'cypress' });
    }
  }
  // I. Dense Conifer Rows in front of Top-Right Multi-Story Academic Complex
  for (let tx = 18; tx <= 49; tx += 3.8) {
    for (const tz of [-52.5, -49.0, -45.5]) {
      treeList.push({ x: tx, y: 0.38, z: tz, scale: 0.9, kind: 'pine' });
    }
  }

  // Build 3-part Detailed Trees via InstancedMesh (Cypresses, Pines, Deciduous)
  const cypresses = treeList.filter((t) => t.kind === 'cypress');
  const pines = treeList.filter((t) => t.kind === 'pine');
  const deciduous = treeList.filter((t) => t.kind === 'deciduous');

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 2.0, 7));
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

  // All trunks in one InstancedMesh
  const allTrees = [...cypresses, ...pines, ...deciduous];
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, allTrees.length);
  trunkInst.castShadow = !isSoftwareGl;
  for (let i = 0; i < allTrees.length; i++) {
    const t = allTrees[i];
    dummy.position.set(t.x, t.y + 1.0 * t.scale, t.z);
    dummy.scale.setScalar(t.scale);
    dummy.rotation.set(0, (i * 1.13) % (Math.PI * 2), 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  campusSiteGroup.add(trunkInst);

  // 1. Cypresses: 3-tier sculpted spire cones
  if (cypresses.length > 0) {
    const cyLowGeo = trackGeo(new THREE.ConeGeometry(1.35, 3.4, 8));
    const cyMidGeo = trackGeo(new THREE.ConeGeometry(1.05, 3.0, 8));
    const cyTopGeo = trackGeo(new THREE.ConeGeometry(0.65, 2.4, 8));
    const cyLow = new THREE.InstancedMesh(cyLowGeo, foliageMat, cypresses.length);
    const cyMid = new THREE.InstancedMesh(cyMidGeo, foliageMat, cypresses.length);
    const cyTop = new THREE.InstancedMesh(cyTopGeo, foliageMat, cypresses.length);
    cyLow.castShadow = !isSoftwareGl;
    cyMid.castShadow = !isSoftwareGl;
    cyLow.receiveShadow = true;
    const palette = [0x265c36, 0x2d6a3e, 0x1f4f2d];
    for (let i = 0; i < cypresses.length; i++) {
      const t = cypresses[i];
      dummy.rotation.set(0, (i * 0.9) % (Math.PI * 2), 0);
      dummy.scale.setScalar(t.scale);
      dummy.position.set(t.x, t.y + 2.8 * t.scale, t.z);
      dummy.updateMatrix();
      cyLow.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.4 * t.scale, t.z);
      dummy.updateMatrix();
      cyMid.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 5.8 * t.scale, t.z);
      dummy.updateMatrix();
      cyTop.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      cyLow.setColorAt(i, color);
      cyMid.setColorAt(i, color.clone().offsetHSL(0, 0, 0.03));
      cyTop.setColorAt(i, color.clone().offsetHSL(0, 0, 0.06));
    }
    [cyLow, cyMid, cyTop].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(cyLow, cyMid, cyTop);
  }

  // 2. Pines: Broad layered conical pads
  if (pines.length > 0) {
    const pLowGeo = trackGeo(new THREE.ConeGeometry(1.9, 2.8, 9));
    const pTopGeo = trackGeo(new THREE.ConeGeometry(1.4, 2.6, 9));
    const pLow = new THREE.InstancedMesh(pLowGeo, foliageMat, pines.length);
    const pTop = new THREE.InstancedMesh(pTopGeo, foliageMat, pines.length);
    pLow.castShadow = !isSoftwareGl;
    pTop.castShadow = !isSoftwareGl;
    const palette = [0x327242, 0x3b804b, 0x2b6339];
    for (let i = 0; i < pines.length; i++) {
      const t = pines[i];
      dummy.rotation.set(0, (i * 1.3) % (Math.PI * 2), 0);
      dummy.scale.setScalar(t.scale);
      dummy.position.set(t.x, t.y + 2.9 * t.scale, t.z);
      dummy.updateMatrix();
      pLow.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.5 * t.scale, t.z);
      dummy.updateMatrix();
      pTop.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      pLow.setColorAt(i, color);
      pTop.setColorAt(i, color.clone().offsetHSL(0, 0, 0.05));
    }
    [pLow, pTop].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(pLow, pTop);
  }

  // 3. Deciduous Park Trees: Multi-lobe rounded canopies
  if (deciduous.length > 0) {
    const dMainGeo = trackGeo(new THREE.DodecahedronGeometry(1.85, 1));
    const dSideGeo = trackGeo(new THREE.DodecahedronGeometry(1.25, 1));
    const dMain = new THREE.InstancedMesh(dMainGeo, foliageMat, deciduous.length);
    const dSide = new THREE.InstancedMesh(dSideGeo, foliageMat, deciduous.length);
    dMain.castShadow = !isSoftwareGl;
    dMain.receiveShadow = true;
    const palette = [0x4b8f48, 0x5ea352, 0x3f7f42];
    for (let i = 0; i < deciduous.length; i++) {
      const t = deciduous[i];
      dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
      dummy.scale.set(t.scale, t.scale * 0.9, t.scale);
      dummy.position.set(t.x, t.y + 3.8 * t.scale, t.z);
      dummy.updateMatrix();
      dMain.setMatrixAt(i, dummy.matrix);

      dummy.scale.setScalar(t.scale);
      dummy.position.set(t.x + 0.7 * t.scale, t.y + 3.2 * t.scale, t.z - 0.5 * t.scale);
      dummy.updateMatrix();
      dSide.setMatrixAt(i, dummy.matrix);

      color.setHex(palette[i % palette.length]);
      dMain.setColorAt(i, color);
      dSide.setColorAt(i, color.clone().offsetHSL(0.02, 0, 0.05));
    }
    [dMain, dSide].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
    campusSiteGroup.add(dMain, dSide);
  }

  // Trimmed Boxwood Hedges lining the central promenade & fountain plaza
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
    hMesh.castShadow = true;
    hMesh.receiveShadow = true;
    campusSiteGroup.add(hMesh);
  }

  // =========================================================================
  // 14. PROPS: CLASSIC LAMPPOSTS, WOODEN BENCHES, TRASH BINS, FLOWERBEDS
  // =========================================================================
  const lampList: Array<[number, number]> = [
    // Promenade classic lampposts
    [4.4, 90],
    [17.6, 90],
    [4.4, 72],
    [17.6, 72],
    [4.4, 54],
    [17.6, 54],
    [4.4, 36],
    [17.6, 36],
    // Fountain & Main Building plaza
    [-112, 49],
    [-94, 49],
    [-76, 49],
    [-58, 49],
    // Tashkent Avenue south sidewalk
    [-115, 110],
    [-95, 110],
    [-57, 110],
    [-35, 110],
    [-5, 110],
    [28, 110],
    [55, 110],
    // Library plaza & NE courtyard
    [58, 18],
    [58, -8],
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
  }
  poleInst.instanceMatrix.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  headInst.computeBoundingSphere();
  campusSiteGroup.add(poleInst, headInst);

  // Wooden Benches + Trash Bins along the Central Promenade & Fountain Plaza
  const benchList: Array<{ x: number; z: number; rot: number }> = [
    { x: 5.5, z: 82, rot: Math.PI * 0.5 },
    { x: 16.5, z: 82, rot: -Math.PI * 0.5 },
    { x: 5.5, z: 66, rot: Math.PI * 0.5 },
    { x: 16.5, z: 66, rot: -Math.PI * 0.5 },
    { x: 5.5, z: 38, rot: Math.PI * 0.5 },
    { x: 16.5, z: 38, rot: -Math.PI * 0.5 },
    { x: -102, z: 50.8, rot: 0 },
    { x: -86, z: 50.8, rot: 0 },
    { x: 24, z: -41, rot: 0 },
    { x: 40, z: -41, rot: 0 },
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
  }
  [bSeats, bBacks, bLegs, bins].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  });
  campusSiteGroup.add(bSeats, bBacks, bLegs, bins);

  // Flowerbeds at Main Gate, Promenade Entrance & Southeast Roundabout Island
  const steleSiteCenter: [number, number] = [162, 104];
  const flowerList: Array<[number, number, number, number]> = [
    [-89, 92, 0.08, 1.15],
    [-63, 92, 0.08, 1.15],
    [3.8, 92, 0.08, 1.0],
    [18.2, 92, 0.08, 1.0],
    [-62, 36, 0.08, 1.0],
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
  const bloomMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 })
  );
  const planterInst = new THREE.InstancedMesh(
    planterGeo,
    travertinePlinthMat,
    flowerList.length
  );
  const bloomInst = new THREE.InstancedMesh(bloomGeo, bloomMat, flowerList.length);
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

    color.setHex(bloomPalette[i % bloomPalette.length]);
    bloomInst.setColorAt(i, color);
  }
  planterInst.instanceMatrix.needsUpdate = true;
  bloomInst.instanceMatrix.needsUpdate = true;
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  planterInst.computeBoundingSphere();
  bloomInst.computeBoundingSphere();
  campusSiteGroup.add(planterInst, bloomInst);

  // =========================================================================
  // 15. WALKING STUDENT / FACULTY SILHOUETTES ALONG CAMPUS PATHWAYS
  // =========================================================================
  const walkers: WalkerAgent[] = [
    { startX: 8.5, startZ: 92, endX: 8.5, endZ: 26, speed: 0.042, phase: 0.1, shirtHex: 0x1e3a8a },
    { startX: 13.5, startZ: 28, endX: 13.5, endZ: 90, speed: 0.038, phase: 0.55, shirtHex: 0x0f172a },
    { startX: 11, startZ: 76, endX: 11, endZ: 44, speed: 0.048, phase: 0.3, shirtHex: 0x991b1b },
    { startX: -76, startZ: 94, endX: -62, endZ: 38, speed: 0.04, phase: 0.15, shirtHex: 0x1d4ed8 },
    { startX: -64, startZ: 40, endX: -78, endZ: 90, speed: 0.036, phase: 0.72, shirtHex: 0x334155 },
    { startX: -102, startZ: 35, endX: -66, endZ: 35, speed: 0.044, phase: 0.4, shirtHex: 0xbe123c },
    { startX: 46, startZ: 22, endX: 46, endZ: -38, speed: 0.041, phase: 0.22, shirtHex: 0x0369a1 },
    { startX: 52, startZ: -36, endX: 52, endZ: 20, speed: 0.037, phase: 0.8, shirtHex: 0x1e293b },
    { startX: 16, startZ: -41, endX: 58, endZ: -41, speed: 0.045, phase: 0.5, shirtHex: 0x047857 },
    { startX: -54, startZ: -34, endX: -14, endZ: -34, speed: 0.04, phase: 0.65, shirtHex: 0x4338ca },
    { startX: -98, startZ: 109, endX: -48, endZ: 109, speed: 0.038, phase: 0.18, shirtHex: 0x1e3a8a },
    { startX: -10, startZ: 109, endX: 42, endZ: 109, speed: 0.04, phase: 0.62, shirtHex: 0x475569 },
  ];

  const walkerBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.24, 0.95, 4, 8));
  const walkerHeadGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
  const walkerBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 })
  );
  const walkerHeadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })
  );
  const walkerBodies = new THREE.InstancedMesh(
    walkerBodyGeo,
    walkerBodyMat,
    walkers.length
  );
  const walkerHeads = new THREE.InstancedMesh(
    walkerHeadGeo,
    walkerHeadMat,
    walkers.length
  );
  walkerBodies.castShadow = !isSoftwareGl;
  walkerBodies.frustumCulled = false;
  walkerHeads.frustumCulled = false;

  for (let i = 0; i < walkers.length; i++) {
    color.setHex(walkers[i].shirtHex);
    walkerBodies.setColorAt(i, color);
  }
  if (walkerBodies.instanceColor) walkerBodies.instanceColor.needsUpdate = true;
  campusSiteGroup.add(walkerBodies, walkerHeads);

  // =========================================================================
  // 16. SOUTHEAST ROUNDABOUT & MONUMENTAL STELE (Adjacent SE Corner)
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

  // Subtle parked/driving cars on Tashkent Avenue road only
  const carList: Array<{ x: number; z: number; rot: number; colorHex: number }> =
    [
      { x: -112, z: 123, rot: 0, colorHex: 0xf8fafc },
      { x: -42, z: 129, rot: Math.PI, colorHex: 0x1e293b },
      { x: 24, z: 123, rot: 0, colorHex: 0x94a3b8 },
      { x: 84, z: 129, rot: Math.PI, colorHex: 0xb91c1c },
      { x: 162, z: 122, rot: 0, colorHex: 0x0f172a },
    ];
  const carChassisGeo = trackGeo(new THREE.BoxGeometry(4.2, 0.85, 1.85));
  const carCabinGeo = trackGeo(new THREE.BoxGeometry(2.2, 0.65, 1.55));
  const carChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
      metalness: 0.68,
    })
  );
  const carChassisInst = new THREE.InstancedMesh(
    carChassisGeo,
    carChassisMat,
    carList.length
  );
  const carCabinInst = new THREE.InstancedMesh(
    carCabinGeo,
    glassCyanMat,
    carList.length
  );
  carChassisInst.castShadow = !isSoftwareGl;
  for (let i = 0; i < carList.length; i++) {
    const c = carList[i];
    dummy.position.set(c.x, 0.52, c.z);
    dummy.rotation.set(0, c.rot, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    carChassisInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(c.x, 1.24, c.z);
    dummy.updateMatrix();
    carCabinInst.setMatrixAt(i, dummy.matrix);

    color.setHex(c.colorHex);
    carChassisInst.setColorAt(i, color);
  }
  carChassisInst.instanceMatrix.needsUpdate = true;
  carCabinInst.instanceMatrix.needsUpdate = true;
  if (carChassisInst.instanceColor) {
    carChassisInst.instanceColor.needsUpdate = true;
  }
  carChassisInst.computeBoundingSphere();
  carCabinInst.computeBoundingSphere();
  campusSiteGroup.add(carChassisInst, carCabinInst);

  // Confirm world coordinate utility usage for compiler clarity
  void siteToWorld;

  return {
    campusRoot,
    campusSiteGroup,
    buildingGroups,
    clickableMeshes,
    nightEmissiveMaterials,
    glassReflectiveMaterials,
    lampHeadMaterial,
    flagMeshes,
    waterMesh,
    fountainJets,
    fountainRipples,
    walkers,
    walkerBodies,
    walkerHeads,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}

/**
 * Builds surrounding 17th Microdistrict OSM context buildings and roads.
 */
export function buildOsmContextGroup(
  dataset: OsmDataset,
  registry: TextureRegistry,
  maxAnisotropy: number
): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'osm-context-layer';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const contextBuildingMat = new THREE.MeshStandardMaterial({
    map: createStuccoWallTexture(registry, maxAnisotropy, '#cbd5e1'),
    roughness: 0.86,
    metalness: 0.04,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(registry, maxAnisotropy),
    roughness: 0.92,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const roadMarkingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.7,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  materials.push(contextBuildingMat, roadMat, roadMarkingMat);

  for (const b of dataset.buildings) {
    if (b.points.length < 3) continue;
    const shape = new THREE.Shape();
    shape.moveTo(b.points[0][0], -b.points[0][1]);
    for (let i = 1; i < b.points.length; i++) {
      shape.lineTo(b.points[i][0], -b.points[i][1]);
    }
    shape.closePath();

    const height = b.height ?? 10;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: true,
      bevelSize: 0.2,
      bevelThickness: 0.2,
      bevelSegments: 1,
    });
    geo.rotateX(-Math.PI * 0.5);
    geometries.push(geo);

    const mesh = new THREE.Mesh(geo, contextBuildingMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (const r of dataset.roads) {
    const pts = r.points;
    if (pts.length < 2) continue;
    const halfW = (r.width ?? 8) * 0.5;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.5) continue;

      const segGeo = new THREE.PlaneGeometry(segLen + halfW * 0.4, halfW * 2);
      geometries.push(segGeo);

      const segMesh = new THREE.Mesh(segGeo, roadMat);
      segMesh.rotation.x = -Math.PI * 0.5;
      segMesh.rotation.z = -Math.atan2(dz, dx);
      segMesh.position.set((x1 + x2) * 0.5, 0.06, (z1 + z2) * 0.5);
      segMesh.receiveShadow = true;
      group.add(segMesh);

      if ((r.width ?? 8) >= 12 && segLen > 8) {
        const dashGeo = new THREE.PlaneGeometry(segLen * 0.72, 0.28);
        geometries.push(dashGeo);
        const dashMesh = new THREE.Mesh(dashGeo, roadMarkingMat);
        dashMesh.rotation.x = -Math.PI * 0.5;
        dashMesh.rotation.z = -Math.atan2(dz, dx);
        dashMesh.position.set((x1 + x2) * 0.5, 0.08, (z1 + z2) * 0.5);
        group.add(dashMesh);
      }
    }
  }

  return {
    group,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
