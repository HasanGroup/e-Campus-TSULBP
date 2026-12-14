import * as THREE from 'three';
import type { StoryBeatKind } from '../data/campusExecutiveData';
import type { PlayerStudentActor } from './gtaActors';
import type { ElevatorShaftRuntime } from './multiStoryInteriors';

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

interface StoryHumanoidRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heldJournal?: THREE.Mesh;
  heldBriefcase?: THREE.Mesh;
}

export interface CampusStoryCastRuntime {
  setActive: (active: boolean) => void;
  updateScene: (params: {
    kind: StoryBeatKind;
    localU: number;
    dt: number;
    elapsed: number;
    heroAvatar: PlayerStudentActor;
    rectElevator: ElevatorShaftRuntime | undefined;
  }) => void;
}

function createStoryHumanoid(
  parent: THREE.Group,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn,
  opts: {
    coatHex: number;
    pantsHex: number;
    hairHex: number;
    tieHex?: number;
    skinMat: THREE.Material;
    shoeMat: THREE.Material;
    shirtMat: THREE.Material;
    withBackpack?: boolean;
    withJournal?: boolean;
    withBriefcase?: boolean;
    seatedPose?: boolean;
  }
): StoryHumanoidRig {
  const root = new THREE.Group();
  root.visible = false;

  const coatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: opts.coatHex, roughness: 0.68 })
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: opts.pantsHex, roughness: 0.78 })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: opts.hairHex, roughness: 0.86 })
  );

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, opts.seatedPose ? 0.52 : 0.82, 0);
  root.add(torsoGroup);

  const torso = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.56, 0.24)),
    coatMat
  );
  torso.position.y = 0.28;
  torsoGroup.add(torso);

  const shirt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.15, 0.42, 0.025)),
    opts.shirtMat
  );
  shirt.position.set(0, 0.31, 0.12);
  torsoGroup.add(shirt);

  if (opts.tieHex !== undefined) {
    const tie = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.052, 0.32, 0.02)),
      trackMat(new THREE.MeshStandardMaterial({ color: opts.tieHex, roughness: 0.45 }))
    );
    tie.position.set(0, 0.29, 0.135);
    torsoGroup.add(tie);
  }

  if (opts.withBackpack) {
    const pack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 0.4, 0.16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }))
    );
    pack.position.set(0, 0.3, -0.19);
    torsoGroup.add(pack);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.59, 0.01);
  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
    opts.skinMat
  );
  head.position.y = 0.13;
  headPivot.add(head);

  const hair = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.148, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, 0.15, -0.004);
  headPivot.add(hair);
  torsoGroup.add(headPivot);

  const armGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.49, 0.11));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.085, 0.085));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.51, 0);
  const lMesh = new THREE.Mesh(armGeo, coatMat);
  lMesh.position.y = -0.245;
  leftArm.add(lMesh);
  const lHand = new THREE.Mesh(handGeo, opts.skinMat);
  lHand.position.y = -0.51;
  leftArm.add(lHand);
  torsoGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.51, 0);
  const rMesh = new THREE.Mesh(armGeo, coatMat);
  rMesh.position.y = -0.245;
  rightArm.add(rMesh);
  const rHand = new THREE.Mesh(handGeo, opts.skinMat);
  rHand.position.y = -0.51;
  rightArm.add(rHand);

  let heldJournal: THREE.Mesh | undefined;
  if (opts.withJournal) {
    heldJournal = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.26, 0.04, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 }))
    );
    heldJournal.position.set(-0.04, -0.52, 0.14);
    rightArm.add(heldJournal);
  }

  let heldBriefcase: THREE.Mesh | undefined;
  if (opts.withBriefcase) {
    heldBriefcase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.3, 0.42)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.52 }))
    );
    heldBriefcase.position.set(0.03, -0.59, 0.05);
    rightArm.add(heldBriefcase);
  }

  torsoGroup.add(rightArm);

  const legGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.7, 0.155));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.09, 0.24));

  const makeLeg = (lx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(lx, opts.seatedPose ? 0.52 : 0.79, 0);
    const lM = new THREE.Mesh(legGeo, pantsMat);
    lM.position.y = -0.35;
    leg.add(lM);
    const sM = new THREE.Mesh(shoeGeo, opts.shoeMat);
    sM.position.set(0, -0.74, 0.04);
    leg.add(sM);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });

  parent.add(root);
  return {
    root,
    torsoGroup,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    heldJournal,
    heldBriefcase,
  };
}

/**
 * Modular 3D Cast, Story Props, Elevator Breakdown Rig, Drone, Stadium Ball & Championship Trophy
 * for the 40-second GTA / Bully-style "One Day in TSULBP" Reels Story.
 * Hidden (`visible = false`) whenever normal Campus exploration is active (0 FPS overhead).
 */
export function buildCampusStoryCast(
  campusSiteGroup: THREE.Group,
  heroAvatar: PlayerStudentActor,
  rectElevator: ElevatorShaftRuntime | undefined,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn
): CampusStoryCastRuntime {
  const storyGroup = new THREE.Group();
  storyGroup.name = 'tsulbp-reels-story-cast';
  storyGroup.visible = false;
  campusSiteGroup.add(storyGroup);

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b896, roughness: 0.72 })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.45 })
  );
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 })
  );

  // ---------------------------------------------------------------------------
  // 1. Hero Attached Props (Stack of Folders / Books & Briefcase & Trophy Cup)
  // ---------------------------------------------------------------------------
  const heroFolderStack = new THREE.Group();
  heroFolderStack.visible = false;
  heroFolderStack.position.set(0, 0.16, 0.25);
  const folderSpecs: Array<{ hex: number; y: number; rot: number; w: number; d: number }> = [
    { hex: 0x1d4ed8, y: 0.0, rot: 0.04, w: 0.34, d: 0.26 },
    { hex: 0xd97706, y: 0.06, rot: -0.06, w: 0.32, d: 0.25 },
    { hex: 0x059669, y: 0.12, rot: 0.07, w: 0.35, d: 0.27 },
    { hex: 0xdc2626, y: 0.18, rot: -0.04, w: 0.31, d: 0.24 },
    { hex: 0xf8fafc, y: 0.24, rot: 0.02, w: 0.29, d: 0.22 },
  ];
  for (const fs of folderSpecs) {
    const fMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(fs.w, 0.052, fs.d)),
      trackMat(new THREE.MeshStandardMaterial({ color: fs.hex, roughness: 0.55 }))
    );
    fMesh.position.y = fs.y;
    fMesh.rotation.y = fs.rot;
    fMesh.castShadow = false;
    heroFolderStack.add(fMesh);
  }
  heroAvatar.torsoGroup.add(heroFolderStack);

  const heroBriefcase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.28, 0.4)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.48 }))
  );
  heroBriefcase.position.set(-0.04, -0.58, 0.06);
  heroBriefcase.castShadow = false;
  heroBriefcase.visible = false;
  heroAvatar.leftArm.add(heroBriefcase);

  // Comedic corrective-work Mop prop handed by the Dean
  const heroMop = new THREE.Group();
  heroMop.visible = false;
  heroMop.position.set(-0.08, -0.18, 0.14);
  heroMop.rotation.set(0.28, 0, 0.14);
  const mopStick = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 8)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }))
  );
  mopStick.position.y = 0.22;
  const mopHead = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.65 }))
  );
  mopHead.position.y = -0.48;
  heroMop.add(mopStick, mopHead);
  heroAvatar.leftArm.add(heroMop);

  // Handheld RC Drone Controller (Technopark Beat 5A)
  const heroDroneRemote = new THREE.Group();
  heroDroneRemote.visible = false;
  heroDroneRemote.position.set(0, -0.5, 0.16);
  const remoteBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.045, 0.14)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.65 }))
  );
  const remoteScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.11, 0.065)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  remoteScreen.rotation.x = -Math.PI * 0.5;
  remoteScreen.position.set(0, 0.025, 0);
  const remoteAnt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 6)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }))
  );
  remoteAnt.position.set(0.07, 0.09, -0.05);
  heroDroneRemote.add(remoteBody, remoteScreen, remoteAnt);
  heroAvatar.rightArm.add(heroDroneRemote);

  // Scattering reception papers for Scene 1 sprint past Rectorate turnstiles
  const paperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, side: THREE.DoubleSide })
  );
  const paperGeo = trackGeo(new THREE.PlaneGeometry(0.22, 0.3));
  const receptionPapers: Array<{
    mesh: THREE.Mesh;
    bx: number;
    bz: number;
    vx: number;
    vz: number;
    spin: number;
  }> = [];
  for (let p = 0; p < 8; p++) {
    const pm = new THREE.Mesh(paperGeo, paperMat);
    pm.castShadow = false;
    pm.visible = false;
    storyGroup.add(pm);
    receptionPapers.push({
      mesh: pm,
      bx: -66.0 + (p % 3) * 0.18,
      bz: 24.4 + Math.floor(p / 3) * 0.22,
      vx: (p % 2 === 0 ? 1 : -1) * (0.45 + (p % 4) * 0.22),
      vz: -0.6 - (p % 3) * 0.35,
      spin: (p % 2 === 0 ? 1 : -1) * (4.5 + p * 0.8),
    });
  }

  // Gleaming Gold Championship Trophy + Certificate
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0x92400e),
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.88,
    })
  );
  const buildTrophyGroup = () => {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.08, 0.16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.45 }))
    );
    plinth.position.y = 0.04;
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.055, 0.16, 12)),
      goldMat
    );
    stem.position.y = 0.16;
    const cupBowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.055, 0.19, 14)),
      goldMat
    );
    cupBowl.position.y = 0.31;
    const handleGeo = trackGeo(new THREE.TorusGeometry(0.055, 0.012, 8, 12));
    const hLeft = new THREE.Mesh(handleGeo, goldMat);
    hLeft.position.set(-0.11, 0.32, 0);
    const hRight = new THREE.Mesh(handleGeo, goldMat);
    hRight.position.set(0.11, 0.32, 0);
    g.add(plinth, stem, cupBowl, hLeft, hRight);
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = false;
    });
    return g;
  };
  const stageTrophy = buildTrophyGroup();
  stageTrophy.visible = false;
  storyGroup.add(stageTrophy);

  // ---------------------------------------------------------------------------
  // 2. Scene Cast Actors (Dean, Vice-Dean, Rival Student, Lecturer, Rector, Stadium)
  // ---------------------------------------------------------------------------
  const dean = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x1e293b,
    pantsHex: 0x0f172a,
    hairHex: 0xcbd5e1,
    tieHex: 0xb91c1c,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const viceDean = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x172554,
    pantsHex: 0x0f172a,
    hairHex: 0x1c1917,
    tieHex: 0xd97706,
    skinMat,
    shoeMat,
    shirtMat,
    withJournal: true,
  });
  const rivalStudent = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x0f766e,
    pantsHex: 0x1e293b,
    hairHex: 0x171412,
    skinMat,
    shoeMat,
    shirtMat,
    withBackpack: true,
    withBriefcase: true,
  });
  const lecturer = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x475569,
    pantsHex: 0x1e293b,
    hairHex: 0x94a3b8,
    tieHex: 0x0284c7,
    skinMat,
    shoeMat,
    shirtMat,
    withJournal: true,
  });
  const rector = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x0f172a,
    pantsHex: 0x090d16,
    hairHex: 0xe2e8f0,
    tieHex: 0xf59e0b,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const presidiumA = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x1e3a8a,
    pantsHex: 0x0f172a,
    hairHex: 0x334155,
    tieHex: 0xdc2626,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const presidiumB = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x7f1d1d,
    pantsHex: 0x0f172a,
    hairHex: 0x1c1917,
    skinMat,
    shoeMat,
    shirtMat,
  });

  // 6F Grand Hall Front-Row Applauding Student Audience (Scene 6 Beat 6A)
  const hallAudienceCoords: Array<{ x: number; z: number; coat: number }> = [
    { x: -100.8, z: 16.8, coat: 0x1e3a8a },
    { x: -100.8, z: 18.4, coat: 0x0f766e },
    { x: -100.8, z: 21.6, coat: 0x334155 },
    { x: -100.8, z: 23.2, coat: 0x7c2d12 },
    { x: -98.8, z: 17.6, coat: 0x1e293b },
    { x: -98.8, z: 22.4, coat: 0x1d4ed8 },
  ];
  const hallAudience = hallAudienceCoords.map((spec) =>
    createStoryHumanoid(storyGroup, trackGeo, trackMat, {
      coatHex: spec.coat,
      pantsHex: 0x0f172a,
      hairHex: 0x1c1917,
      skinMat,
      shoeMat,
      shirtMat,
      seatedPose: true,
    })
  );

  // Stadium Championship Cast (Red GK + 2 Red Defenders + 2 Blue Teammates)
  const gkRed = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0xca8a04,
    pantsHex: 0x0f172a,
    hairHex: 0x171412,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const defRedA = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0xdc2626,
    pantsHex: 0x1e293b,
    hairHex: 0x1e1b18,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const defRedB = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0xdc2626,
    pantsHex: 0x1e293b,
    hairHex: 0x292524,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const mateBlueA = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x1d4ed8,
    pantsHex: 0x0f172a,
    hairHex: 0x171412,
    skinMat,
    shoeMat,
    shirtMat,
  });
  const mateBlueB = createStoryHumanoid(storyGroup, trackGeo, trackMat, {
    coatHex: 0x1d4ed8,
    pantsHex: 0x0f172a,
    hairHex: 0x3f2e21,
    skinMat,
    shoeMat,
    shirtMat,
  });

  // Story Soccer Ball (Scene 5B winning goal shot)
  const ballCanvas = document.createElement('canvas');
  ballCanvas.width = 64;
  ballCanvas.height = 32;
  const bCtx = ballCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#ffffff';
    bCtx.fillRect(0, 0, 64, 32);
    bCtx.fillStyle = '#0f172a';
    bCtx.fillRect(10, 6, 10, 10);
    bCtx.fillRect(36, 14, 10, 10);
  }
  const ballTex = new THREE.CanvasTexture(ballCanvas);
  ballTex.colorSpace = THREE.SRGBColorSpace;
  const storyBall = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.16, 14, 12)),
    trackMat(new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.42 }))
  );
  storyBall.castShadow = false;
  storyBall.visible = false;
  storyGroup.add(storyBall);

  // ---------------------------------------------------------------------------
  // 3. Technopark Student Mini Camera Drone (Quadcopter + 4 Spinning Rotors)
  // ---------------------------------------------------------------------------
  const storyDrone = new THREE.Group();
  storyDrone.visible = false;
  const droneCarbonMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 })
  );
  const droneAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  const rotorMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const droneBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.32)),
    droneCarbonMat
  );
  const droneLed = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.03, 0.04)),
    droneAccentMat
  );
  droneLed.position.set(0, 0.02, 0.16);
  const gimbalCam = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.055, 10, 10)),
    droneCarbonMat
  );
  gimbalCam.position.set(0, -0.06, 0.1);
  storyDrone.add(droneBody, droneLed, gimbalCam);

  const armGeoDrone = trackGeo(new THREE.BoxGeometry(0.56, 0.025, 0.04));
  const arm1 = new THREE.Mesh(armGeoDrone, droneCarbonMat);
  arm1.rotation.y = Math.PI * 0.25;
  const arm2 = new THREE.Mesh(armGeoDrone, droneCarbonMat);
  arm2.rotation.y = -Math.PI * 0.25;
  storyDrone.add(arm1, arm2);

  const rotorGeo = trackGeo(new THREE.RingGeometry(0.02, 0.145, 14));
  rotorGeo.rotateX(-Math.PI * 0.5);
  const droneRotors: THREE.Mesh[] = [];
  for (const [rx, rz] of [
    [-0.19, -0.19],
    [0.19, -0.19],
    [-0.19, 0.19],
    [0.19, 0.19],
  ]) {
    const r = new THREE.Mesh(rotorGeo, rotorMat);
    r.position.set(rx, 0.032, rz);
    storyDrone.add(r);
    droneRotors.push(r);
  }
  storyDrone.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  storyGroup.add(storyDrone);

  // ---------------------------------------------------------------------------
  // 4. Rectorate Elevator Breakdown Rig (Red Alert Light + Electric Sparks)
  // ---------------------------------------------------------------------------
  const elevAlarmLight = new THREE.PointLight(0xff2222, 0, 7.5);
  elevAlarmLight.position.set(0, 2.05, 0);
  const elevAlertStripMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  const elevAlertStrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.06, 0.12)),
    elevAlertStripMat
  );
  elevAlertStrip.position.set(0, 2.26, 0.72);
  elevAlertStrip.visible = false;

  const sparkGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.14, 0.028));
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  const elevSparks: THREE.Mesh[] = [];
  const sparkDirs: Array<[number, number, number]> = [
    [-1, -0.8, 0.4],
    [1, -0.7, 0.2],
    [-0.6, -1.1, -0.5],
    [0.8, -0.9, -0.3],
    [0.3, -1.2, 0.7],
    [-0.9, -0.6, -0.2],
    [0.5, -1.0, 0.6],
    [-0.4, -1.3, 0.3],
  ];
  for (let i = 0; i < sparkDirs.length; i++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    sp.visible = false;
    elevSparks.push(sp);
  }

  if (rectElevator) {
    rectElevator.cabinGroup.add(elevAlarmLight, elevAlertStrip, ...elevSparks);
  }

  const allRigs: StoryHumanoidRig[] = [
    dean,
    viceDean,
    rivalStudent,
    lecturer,
    rector,
    presidiumA,
    presidiumB,
    ...hallAudience,
    gkRed,
    defRedA,
    defRedB,
    mateBlueA,
    mateBlueB,
  ];

  let lastElevFloorKey: '1' | '2' | '3' | '4' | 'ERR' = '1';

  const applyElevDisplayKey = (
    elev: ElevatorShaftRuntime | undefined,
    key: '1' | '2' | '3' | '4' | 'ERR'
  ) => {
    if (!elev || lastElevFloorKey === key) return;
    lastElevFloorKey = key;
    elev.floorDisplayMat.map = elev.floorDisplayTextures[key];
    elev.floorDisplayMat.needsUpdate = true;
  };

  const hideAllTransient = () => {
    for (let i = 0; i < allRigs.length; i++) {
      allRigs[i].root.visible = false;
    }
    heroFolderStack.visible = false;
    heroBriefcase.visible = false;
    heroMop.visible = false;
    heroDroneRemote.visible = false;
    for (let i = 0; i < receptionPapers.length; i++) {
      receptionPapers[i].mesh.visible = false;
    }
    stageTrophy.visible = false;
    storyDrone.visible = false;
    storyBall.visible = false;
    elevAlarmLight.intensity = 0;
    elevAlertStrip.visible = false;
    for (let i = 0; i < elevSparks.length; i++) {
      elevSparks[i].visible = false;
    }
    if (rectElevator) {
      rectElevator.cabinLedMat.emissiveIntensity = 0.95;
      rectElevator.sosGlowMat.color.setHex(0xef4444);
      applyElevDisplayKey(rectElevator, '1');
    }
  };

  const resetHeroAttachments = (hero: PlayerStudentActor) => {
    hero.torsoGroup.rotation.set(0, 0, 0);
    hero.leftArm.rotation.set(0, 0, 0);
    hero.rightArm.rotation.set(0, 0, 0);
    hero.rightForearm.rotation.set(0, 0, 0);
    hero.leftLeg.rotation.set(0, 0, 0);
    hero.rightLeg.rotation.set(0, 0, 0);
  };

  const setActive = (active: boolean) => {
    storyGroup.visible = active;
    if (!active) {
      hideAllTransient();
      resetHeroAttachments(heroAvatar);
    }
  };

  const updateScene: CampusStoryCastRuntime['updateScene'] = ({
    kind,
    localU,
    dt,
    elapsed,
    heroAvatar: hero,
    rectElevator: elev,
  }) => {
    storyGroup.visible = true;
    hideAllTransient();

    // Spin drone rotors whenever drone is shown
    const spinRotors = () => {
      for (let i = 0; i < droneRotors.length; i++) {
        droneRotors[i].rotation.y += dt * 42 * (i % 2 === 0 ? 1 : -1);
      }
    };

    if (kind === 'sprint_late') {
      // Scene 1: Hero holds briefcase & brushes past reception desk scattering papers
      heroBriefcase.visible = true;
      const scatterT = THREE.MathUtils.clamp((localU - 0.68) / 0.32, 0, 1);
      for (let i = 0; i < receptionPapers.length; i++) {
        const rp = receptionPapers[i];
        rp.mesh.visible = true;
        if (scatterT <= 0.001) {
          rp.mesh.position.set(rp.bx, 1.82 + i * 0.006, rp.bz);
          rp.mesh.rotation.set(-Math.PI * 0.5, 0, i * 0.14);
        } else {
          const lift = Math.sin(scatterT * Math.PI) * (0.45 + (i % 3) * 0.18);
          rp.mesh.position.set(
            rp.bx + rp.vx * scatterT * 1.4,
            THREE.MathUtils.lerp(1.82, 0.93, scatterT) + lift,
            rp.bz + rp.vz * scatterT * 1.5
          );
          rp.mesh.rotation.set(
            -Math.PI * 0.5 + lift * 1.2,
            rp.spin * scatterT * 0.35,
            rp.spin * scatterT
          );
        }
      }
      return;
    }

    if (kind === 'dean_encounter') {
      // Scene 2: Rectorate 1F Lobby — Vice-Dean checks watch & writes, Dean hands folder stack + mop
      hero.group.visible = true;
      dean.root.visible = true;
      viceDean.root.visible = true;

      dean.root.position.set(-68.35, 0.9, 18.6);
      dean.root.rotation.y = 0.22;
      viceDean.root.position.set(-66.85, 0.9, 19.0);
      viceDean.root.rotation.y = -0.32;

      // Dean strict wagging gesture & head shake
      dean.headPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.26;
      dean.rightArm.rotation.x = -1.25 + Math.sin(elapsed * 8.0) * 0.25;
      dean.leftArm.rotation.x = -0.22;

      // Vice-Dean raises left wristwatch strictly, then scribbles citation in notepad
      if (localU < 0.42) {
        viceDean.leftArm.rotation.set(-1.32, 0.35, 0.2);
        viceDean.rightArm.rotation.set(-0.52, 0, 0);
        viceDean.headPivot.rotation.set(0.28, 0.18, 0);
      } else {
        viceDean.leftArm.rotation.set(-0.82, 0.2, 0);
        viceDean.rightArm.rotation.set(-0.78 + Math.sin(elapsed * 16) * 0.12, -0.2, 0);
        viceDean.headPivot.rotation.set(0.2 + Math.sin(elapsed * 3.5) * 0.06, -0.05, 0);
      }

      if (localU < 0.34) {
        // Hero walks up into lobby and halts before Dean
        const p = localU / 0.34;
        const hx = -67.6;
        const hz = THREE.MathUtils.lerp(21.6, 20.4, p);
        hero.group.position.set(hx, 0.9, hz);
        hero.group.rotation.y = Math.PI;
        const sw = Math.sin(elapsed * 8.5) * 0.45;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.x = -sw * 0.65;
        hero.rightArm.rotation.x = sw * 0.65;
        hero.rightForearm.rotation.x = -0.15;
        heroBriefcase.visible = true;
      } else if (localU < 0.68) {
        // Hero shrugs apologetically ("Sorry!") then receives stack of folders + mop!
        hero.group.position.set(-67.6, 0.9, 20.4);
        hero.group.rotation.y = Math.PI;
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        const shrug = Math.sin(((localU - 0.34) / 0.34) * Math.PI);
        hero.leftArm.rotation.set(-0.5 * shrug, 0, -0.55 * shrug);
        hero.rightArm.rotation.set(-0.5 * shrug, 0, 0.55 * shrug);
        hero.rightForearm.rotation.x = -0.45;
        hero.torsoGroup.rotation.x = -0.04 * shrug;
        heroFolderStack.visible = localU >= 0.56;
        heroMop.visible = localU >= 0.58;
      } else {
        // Hero walks off toward glass elevator carrying stack of folders & mop!
        const p = (localU - 0.68) / 0.32;
        const hx = THREE.MathUtils.lerp(-67.6, -68.7, p);
        const hz = THREE.MathUtils.lerp(20.4, 14.5, p);
        hero.group.position.set(hx, 0.9, hz);
        hero.group.rotation.y = Math.PI + 0.18;
        heroFolderStack.visible = true;
        heroMop.visible = true;
        const sw = Math.sin(elapsed * 8.2) * 0.44;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.set(-0.88, 0, -0.12);
        hero.rightArm.rotation.set(-0.88, 0, 0.12);
        hero.rightForearm.rotation.x = -0.58;
        hero.torsoGroup.rotation.x = 0.08;
      }
      return;
    }

    if (kind === 'elevator_breakdown') {
      // Scene 3: Camera STRICTLY INSIDE Elevator Cabin — live 1->2->3->ERR->4 display, lights cut, panel sparks, SOS press
      hero.group.visible = true;
      heroFolderStack.visible = true;
      heroMop.visible = localU < 0.92;

      const cabY = elev ? elev.cabinY : 4.35;
      const inBreakdown = localU >= 0.44 && localU < 0.72;

      // Update live digital floor indicator above West panel
      if (localU < 0.24) {
        applyElevDisplayKey(elev, '1');
      } else if (localU < 0.36) {
        applyElevDisplayKey(elev, '2');
      } else if (localU < 0.44) {
        applyElevDisplayKey(elev, '3');
      } else if (localU < 0.72) {
        applyElevDisplayKey(elev, 'ERR');
      } else {
        applyElevDisplayKey(elev, '4');
      }

      if (elev) {
        const powerFlicker = inBreakdown
          ? Math.sin(elapsed * 32) > 0.72
            ? 0.22
            : 0.04
          : 0.95;
        elev.cabinLedMat.emissiveIntensity = powerFlicker;
        elev.sosGlowMat.color.setHex(
          inBreakdown && Math.sin(elapsed * 18) > 0 ? 0xff4444 : 0x7f1d1d
        );
      }

      if (localU < 0.84) {
        // Hero stands beside the West panel (-68.7 - 0.22, cabY, 12.68 + 0.16) facing slightly toward panel/camera
        hero.group.position.set(-68.92, cabY, 12.82);
        hero.group.rotation.y = -0.45;
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        if (localU < 0.16) {
          // Pressing 4F button calmly at ride start
          hero.leftArm.rotation.set(-1.12, 0.35, -0.32);
          hero.rightArm.rotation.set(-0.78, 0, 0.1);
          hero.rightForearm.rotation.x = -0.5;
        } else if (localU >= 0.48 && localU < 0.70) {
          // Panicked hammering of the red SOS emergency button!
          const slam = Math.sin(elapsed * 22) * 0.14;
          hero.leftArm.rotation.set(-1.15 + slam, 0.38, -0.42);
          hero.rightArm.rotation.set(-0.92, 0, 0.14);
          hero.rightForearm.rotation.x = -0.56;
          hero.torsoGroup.rotation.set(0.08 + Math.sin(elapsed * 26) * 0.04, -0.18, 0);
        } else {
          const jitter = inBreakdown ? Math.sin(elapsed * 30) * 0.04 : 0;
          hero.leftArm.rotation.set(-0.92 + jitter, 0, -0.1);
          hero.rightArm.rotation.set(-0.92 - jitter, 0, 0.1);
          hero.rightForearm.rotation.x = -0.55;
          hero.torsoGroup.rotation.set(inBreakdown ? 0.08 : 0.03, 0, 0);
        }
      } else {
        // Doors open on 4F — student dashes out into 4F corridor toward Lab 402!
        const p = (localU - 0.84) / 0.16;
        hero.group.position.set(
          THREE.MathUtils.lerp(-68.9, -73.0, p),
          11.25,
          THREE.MathUtils.lerp(13.2, 18.8, p)
        );
        hero.group.rotation.y = -Math.PI * 0.38;
        const sw = Math.sin(elapsed * 11) * 0.55;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.set(-0.88, 0, -0.1);
        hero.rightArm.rotation.set(-0.88, 0, 0.1);
        hero.rightForearm.rotation.x = -0.52;
      }

      if (inBreakdown) {
        const flicker = Math.sin(elapsed * 26) > -0.2 ? 1 : 0.15;
        elevAlarmLight.intensity = 5.6 * flicker;
        elevAlertStrip.visible = flicker > 0.5;
        // Electric sparks erupting straight out of the West button panel (-0.82, 1.25, 0.55)
        for (let i = 0; i < elevSparks.length; i++) {
          const sp = elevSparks[i];
          const [dx, dy, dz] = sparkDirs[i];
          const phase = (elapsed * 6.2 + i * 0.37) % 1;
          sp.visible = true;
          sp.position.set(
            -0.82 + Math.abs(dx) * phase * 0.48,
            1.25 + dy * phase * 0.52,
            0.55 + dz * phase * 0.42
          );
          sp.rotation.set(elapsed * 10 + i, elapsed * 7, i);
          sp.scale.setScalar(1 - phase * 0.68);
        }
      }
      return;
    }

    if (kind === 'pc_battle_4f') {
      // Scene 4: 4F IT Lab (Room 402) — comic tussle over last window PC, then freeze when lecturer turns!
      hero.group.visible = true;
      rivalStudent.root.visible = true;
      lecturer.root.visible = true;

      const f4Y = 11.25;
      const caught = localU >= 0.6;

      // Lecturer at whiteboard (-87.0, f4Y, 12.6)
      lecturer.root.position.set(-87.0, f4Y, 12.6);
      if (!caught) {
        // Writing on north whiteboard, facing away (yaw = Math.PI)
        lecturer.root.rotation.y = Math.PI;
        lecturer.rightArm.rotation.x = -1.35 + Math.sin(elapsed * 7.5) * 0.25;
        lecturer.leftArm.rotation.x = -0.35;
        lecturer.headPivot.rotation.y = Math.sin(elapsed * 2.2) * 0.12;
      } else {
        // Turns sharply 180° toward the class!
        const turnP = THREE.MathUtils.clamp((localU - 0.6) / 0.12, 0, 1);
        lecturer.root.rotation.y = THREE.MathUtils.lerp(Math.PI, 0, turnP);
        lecturer.rightArm.rotation.set(-0.45, 0, 0.22);
        lecturer.leftArm.rotation.set(-0.45, 0, -0.22);
        lecturer.headPivot.rotation.y = Math.sin(elapsed * 2.4) * 0.25;
      }

      if (!caught) {
        // Comic tussle behind chairs around window-row workstation (-84.6, f4Y, 17.8)
        heroBriefcase.visible = true;
        const cycle = Math.sin(elapsed * 9.5);
        const heroX = -85.15 + cycle * 0.34;
        const rivalX = -84.05 + cycle * 0.34;

        hero.group.position.set(heroX, f4Y, 18.05);
        hero.group.rotation.y = Math.PI * 0.5;
        hero.torsoGroup.rotation.set(0.14, 0, -cycle * 0.18);
        hero.leftArm.rotation.set(-1.05, 0, -0.2);
        hero.rightArm.rotation.set(-0.95 + cycle * 0.35, 0, 0.25);
        hero.rightForearm.rotation.x = -0.45;
        hero.leftLeg.rotation.x = cycle * 0.35;
        hero.rightLeg.rotation.x = -cycle * 0.35;

        rivalStudent.root.position.set(rivalX, f4Y, 18.05);
        rivalStudent.root.rotation.y = -Math.PI * 0.5;
        rivalStudent.torsoGroup.rotation.set(0.14, 0, cycle * 0.18);
        rivalStudent.leftArm.rotation.set(-0.95 - cycle * 0.35, 0, -0.2);
        rivalStudent.rightArm.rotation.set(-1.1, 0, 0.2);
        rivalStudent.leftLeg.rotation.x = -cycle * 0.35;
        rivalStudent.rightLeg.rotation.x = cycle * 0.35;
      } else {
        // Instantly seated upright at adjacent PCs (-86.4 & -83.6, rowZ = -2.5 -> siteZ = 18.12) typing innocently!
        hero.group.position.set(-86.4, f4Y - 0.28, 18.06);
        hero.group.rotation.y = Math.PI;
        hero.torsoGroup.rotation.set(0.06, 0, 0);
        const typeA = Math.sin(elapsed * 18) * 0.12;
        hero.leftArm.rotation.set(-0.78 + typeA, 0, 0);
        hero.rightArm.rotation.set(-0.78 - typeA, 0, 0);
        hero.rightForearm.rotation.x = -0.58;
        hero.leftLeg.rotation.x = -1.25;
        hero.rightLeg.rotation.x = -1.25;

        rivalStudent.root.position.set(-83.6, f4Y - 0.28, 18.06);
        rivalStudent.root.rotation.y = Math.PI;
        rivalStudent.torsoGroup.rotation.set(0.06, 0, 0);
        rivalStudent.leftArm.rotation.set(-0.78 - typeA, 0, 0);
        rivalStudent.rightArm.rotation.set(-0.78 + typeA, 0, 0);
        rivalStudent.leftLeg.rotation.x = -1.25;
        rivalStudent.rightLeg.rotation.x = -1.25;
      }
      return;
    }

    if (kind === 'tech_drone_and_goal') {
      // Scene 5 Beat 5A: Technopark RC Remote & mini-drone flight west toward Stadium -> Beat 5B: Stadium winning goal!
      if (localU < 0.44) {
        const beatU = localU / 0.44;
        hero.group.visible = true;
        heroDroneRemote.visible = true;
        storyDrone.visible = true;
        spinRotors();

        hero.group.position.set(53.9, 0.65, 18.4);
        hero.group.rotation.y = -Math.PI * 0.46;
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.torsoGroup.rotation.set(0.04, 0, 0);
        hero.leftArm.rotation.set(-0.82, 0.25, 0);
        hero.rightArm.rotation.set(-0.86, -0.25, 0);
        hero.rightForearm.rotation.x = -0.35;

        const liftU = THREE.MathUtils.clamp((beatU - 0.12) / 0.88, 0, 1);
        const smoothLift = liftU * liftU * (3 - 2 * liftU);
        storyDrone.position.set(
          THREE.MathUtils.lerp(54.9, 44.0, smoothLift),
          THREE.MathUtils.lerp(1.58, 5.2, smoothLift) + Math.sin(elapsed * 5) * 0.05,
          THREE.MathUtils.lerp(18.4, 20.5, smoothLift)
        );
        storyDrone.rotation.set(0.22 * smoothLift, -Math.PI * 0.5 + smoothLift * 0.25, -0.08 * smoothLift);
      } else {
        // Beat 5B: TSULBP Central Stadium Championship Goal!
        const beatU = (localU - 0.44) / 0.56;
        const pitchY = -1.46;
        hero.group.visible = true;
        storyBall.visible = true;
        gkRed.root.visible = true;
        defRedA.root.visible = true;
        defRedB.root.visible = true;
        mateBlueA.root.visible = true;
        mateBlueB.root.visible = true;

        // Defenders & GK
        defRedA.root.position.set(2.9, pitchY, -12.6);
        defRedA.root.rotation.y = 0.35;
        defRedB.root.position.set(-0.6, pitchY, -16.8);
        defRedB.root.rotation.y = 0.25;

        mateBlueA.root.position.set(-2.8, pitchY, -12.2);
        mateBlueA.root.rotation.y = Math.PI;
        mateBlueB.root.position.set(4.5, pitchY, -14.2);
        mateBlueB.root.rotation.y = Math.PI * 0.85;

        const kickU = 0.42;
        if (beatU < kickU) {
          // Hero sprints with ball toward penalty spot
          const p = beatU / kickU;
          const hx = THREE.MathUtils.lerp(2.4, 1.35, p);
          const hz = THREE.MathUtils.lerp(-7.8, -14.6, p);
          hero.group.position.set(hx, pitchY, hz);
          hero.group.rotation.y = Math.PI + 0.14;
          const sw = Math.sin(elapsed * 14) * 0.68;
          hero.leftLeg.rotation.x = sw;
          hero.rightLeg.rotation.x = -sw;
          hero.leftArm.rotation.x = -sw * 0.78;
          hero.rightArm.rotation.x = sw * 0.78;
          hero.rightForearm.rotation.x = -0.4;
          hero.torsoGroup.rotation.x = 0.16;

          storyBall.position.set(hx - 0.15, pitchY + 0.16, hz - 0.55);
          storyBall.rotation.x -= dt * 9;

          gkRed.root.position.set(0.3, pitchY, -21.2);
          gkRed.root.rotation.y = 0;
          gkRed.leftArm.rotation.set(-0.7, 0, -0.4);
          gkRed.rightArm.rotation.set(-0.7, 0, 0.4);
        } else {
          // Ball arcs smoothly into upper-right corner of North Goal (sx ~ 1.8, y ~ -0.35, sz ~ -22.2)!
          const shotP = THREE.MathUtils.clamp((beatU - kickU) / 0.36, 0, 1);
          const arcY = Math.sin(shotP * Math.PI) * 1.15;
          storyBall.position.set(
            THREE.MathUtils.lerp(1.2, 1.85, shotP),
            THREE.MathUtils.lerp(pitchY + 0.16, pitchY + 1.12, shotP) + arcY * 0.55,
            THREE.MathUtils.lerp(-15.15, -22.4, shotP)
          );
          storyBall.rotation.x -= dt * 18;
          storyBall.rotation.z += dt * 11;

          // Hero follow-through kick -> arms raised running in celebration!
          const celebP = THREE.MathUtils.clamp((beatU - kickU) / 0.25, 0, 1);
          hero.group.position.set(
            THREE.MathUtils.lerp(1.35, 0.9, celebP),
            pitchY + Math.max(0, Math.sin(beatU * 12)) * 0.14,
            THREE.MathUtils.lerp(-14.6, -15.8, celebP)
          );
          hero.group.rotation.y = Math.PI;
          hero.leftArm.rotation.set(-2.45, 0, -0.35);
          hero.rightArm.rotation.set(-2.45, 0, 0.35);
          hero.rightForearm.rotation.x = -0.15;
          hero.leftLeg.rotation.x = 0.25 * Math.sin(elapsed * 10);
          hero.rightLeg.rotation.x = shotP < 0.35 ? -0.95 : -0.25 * Math.sin(elapsed * 10);
          hero.torsoGroup.rotation.x = -0.08;

          // Goalkeeper dives helplessly the opposite way!
          const diveP = THREE.MathUtils.clamp(shotP * 1.2, 0, 1);
          gkRed.root.position.set(THREE.MathUtils.lerp(0.3, -1.35, diveP), pitchY + 0.25 * Math.sin(diveP * Math.PI), -21.2);
          gkRed.torsoGroup.rotation.z = diveP * 0.95;

          // Teammates raise both arms cheering!
          for (const tm of [mateBlueA, mateBlueB]) {
            tm.leftArm.rotation.set(-2.5, 0, -0.25);
            tm.rightArm.rotation.set(-2.5, 0, 0.25);
            tm.root.position.y = pitchY + Math.max(0, Math.sin(elapsed * 9)) * 0.16;
          }
        }
      }
      return;
    }

    if (kind === 'award_ceremony_6f') {
      // Scene 6 Beat 6A: 6F Grand Hall Stage & Student Audience Applause -> Beat 6B: High Aerial Flyout
      if (localU >= 0.52) {
        storyDrone.visible = true;
        spinRotors();
        const skyU = (localU - 0.52) / 0.48;
        storyDrone.position.set(
          THREE.MathUtils.lerp(-84.5, -72.0, skyU),
          THREE.MathUtils.lerp(27.5, 34.0, skyU),
          THREE.MathUtils.lerp(24.0, 38.0, skyU)
        );
        storyDrone.rotation.set(0.2, 0.5, -0.1);
        return;
      }

      const beatU = localU / 0.52;
      const stageY = 18.71;
      hero.group.visible = true;
      rector.root.visible = true;
      presidiumA.root.visible = true;
      presidiumB.root.visible = true;
      stageTrophy.visible = true;

      // Rector & Presidium on Stage (-107.4, stageY, 20.0)
      rector.root.position.set(-106.4, stageY, 20.85);
      rector.root.rotation.y = -Math.PI * 0.82;

      presidiumA.root.position.set(-108.4, stageY, 18.3);
      presidiumA.root.rotation.y = Math.PI * 0.5;
      presidiumB.root.position.set(-108.4, stageY, 21.7);
      presidiumB.root.rotation.y = Math.PI * 0.5;

      // Enthusiastic clapping motion on presidium & 6F front-row student audience!
      const clap = Math.sin(elapsed * 13);
      for (const p of [presidiumA, presidiumB]) {
        p.leftArm.rotation.set(-0.92, 0.28 + clap * 0.22, 0);
        p.rightArm.rotation.set(-0.92, -0.28 - clap * 0.22, 0);
        p.headPivot.rotation.x = Math.sin(elapsed * 4.5) * 0.08;
      }
      for (let ai = 0; ai < hallAudience.length; ai++) {
        const aud = hallAudience[ai];
        const spec = hallAudienceCoords[ai];
        aud.root.visible = true;
        aud.root.position.set(spec.x, 18.15, spec.z);
        aud.root.rotation.y = -Math.PI * 0.5;
        const c = Math.sin(elapsed * 12 + ai * 0.9);
        aud.leftArm.rotation.set(-0.9, 0.25 + c * 0.24, 0);
        aud.rightArm.rotation.set(-0.9, -0.25 - c * 0.24, 0);
        aud.leftLeg.rotation.x = -1.25;
        aud.rightLeg.rotation.x = -1.25;
      }

      // Hero walks onto stage center & receives Trophy at beatU >= 0.45
      const stepInP = THREE.MathUtils.clamp(beatU / 0.35, 0, 1);
      hero.group.position.set(
        THREE.MathUtils.lerp(-104.2, -106.2, stepInP),
        stageY,
        THREE.MathUtils.lerp(18.6, 19.35, stepInP)
      );
      hero.group.rotation.y = beatU < 0.55 ? 0.35 : Math.PI * 0.48;

      if (beatU < 0.35) {
        const sw = Math.sin(elapsed * 7.8) * 0.42;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.x = -sw * 0.6;
        hero.rightArm.rotation.x = sw * 0.6;
        rector.rightArm.rotation.x = -0.82;
        stageTrophy.position.set(-106.35, stageY + 1.05, 20.3);
      } else if (beatU < 0.55) {
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.leftArm.rotation.set(-0.7, 0, 0);
        hero.rightArm.rotation.set(-0.95, 0, 0);
        hero.rightForearm.rotation.x = -0.35;
        rector.rightArm.rotation.set(-0.95, 0, 0);
        const hP = (beatU - 0.35) / 0.2;
        stageTrophy.position.set(
          THREE.MathUtils.lerp(-106.35, -106.1, hP),
          stageY + 1.1,
          THREE.MathUtils.lerp(20.3, 19.55, hP)
        );
      } else {
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.rightArm.rotation.set(-2.35, 0, 0.12);
        hero.rightForearm.rotation.x = -0.18;
        hero.leftArm.rotation.set(-0.35, 0, -0.2);
        stageTrophy.position.set(
          -106.02,
          stageY + 1.66 + Math.sin(elapsed * 5) * 0.03,
          19.48
        );
        stageTrophy.rotation.y = elapsed * 1.4;

        rector.leftArm.rotation.set(-0.92, 0.28 + clap * 0.22, 0);
        rector.rightArm.rotation.set(-0.92, -0.28 - clap * 0.22, 0);
      }
      return;
    }

    if (kind === 'drone_fpv_finale') {
      // Scene 7: Student Mini-Drone hovering in front of opening ascent then sweeping out over Khujand!
      if (localU < 0.35) {
        storyDrone.visible = true;
        spinRotors();
        const p = localU / 0.35;
        storyDrone.position.set(
          THREE.MathUtils.lerp(-85.6, -83.0, p),
          THREE.MathUtils.lerp(25.6, 28.4, p) + Math.sin(elapsed * 4.5) * 0.08,
          THREE.MathUtils.lerp(20.2, 24.5, p)
        );
        storyDrone.rotation.set(0.18, 0.55, -0.08);
      }
    }
  };

  return { setActive, updateScene };
}
