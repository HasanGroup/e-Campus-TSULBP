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
  getScene2FocusWorld: (out: THREE.Vector3, localU: number) => boolean;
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
      bx: -65.56 + (p % 3 - 1) * 0.06,
      bz: 25.12 + Math.floor(p / 3) * 0.14,
      vx: (p % 2 === 0 ? -1 : 1) * (0.42 + (p % 4) * 0.18),
      vz: -0.65 - (p % 3) * 0.35,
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
  // 1B. Detective Thriller Clue Props (Footprints, Hacked Terminal, Keycard, Scan Ring, Flash Drive)
  // ---------------------------------------------------------------------------
  const footprintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const footprintGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.34));
  footprintGeo.rotateX(-Math.PI * 0.5);
  const footprintCoords: Array<[number, number, number]> = [
    [-66.65, 19.1, 0.28],
    [-67.15, 18.0, 0.34],
    [-67.65, 16.8, 0.36],
    [-68.18, 15.55, 0.3],
    [-68.62, 14.35, 0.14],
  ];
  const clueFootprints: THREE.Mesh[] = footprintCoords.map(([fx, fz, fyaw]) => {
    const fp = new THREE.Mesh(footprintGeo, footprintMat);
    fp.position.set(fx, 0.925, fz);
    fp.rotation.y = fyaw;
    fp.visible = false;
    storyGroup.add(fp);
    return fp;
  });

  // Scene 4: Hacked terminal screen glow overlay + dropped keycard badge on Lab 402 desk (-86.4, 11.25, 15.6)
  const hackCanvas = document.createElement('canvas');
  hackCanvas.width = 128;
  hackCanvas.height = 80;
  const hCtx = hackCanvas.getContext('2d');
  if (hCtx) {
    hCtx.fillStyle = '#090d16';
    hCtx.fillRect(0, 0, 128, 80);
    hCtx.fillStyle = '#ef4444';
    hCtx.fillRect(8, 8, 112, 16);
    hCtx.fillStyle = '#ffffff';
    hCtx.font = 'bold 10px sans-serif';
    hCtx.fillText('AI-PROJECT EXFIL 99%', 11, 20);
    hCtx.fillStyle = '#38bdf8';
    hCtx.fillRect(10, 32, 92, 8);
    hCtx.fillRect(10, 46, 68, 8);
    hCtx.fillStyle = '#22c55e';
    hCtx.fillRect(10, 60, 108, 10);
  }
  const hackTex = new THREE.CanvasTexture(hackCanvas);
  hackTex.colorSpace = THREE.SRGBColorSpace;
  const clueTerminalScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.46, 0.28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: hackTex,
        side: THREE.DoubleSide,
      })
    )
  );
  clueTerminalScreen.position.set(-86.4, 12.24, 15.72);
  clueTerminalScreen.visible = false;
  storyGroup.add(clueTerminalScreen);

  const clueKeycard = new THREE.Group();
  clueKeycard.position.set(-86.02, 12.06, 15.76);
  clueKeycard.rotation.y = 0.42;
  const cardBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.012, 0.075)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: new THREE.Color(0xf59e0b),
        emissiveIntensity: 0.9,
        roughness: 0.3,
      })
    )
  );
  const cardStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.112, 0.014, 0.02)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x0284c7 }))
  );
  cardStripe.position.z = -0.018;
  clueKeycard.add(cardBody, cardStripe);
  clueKeycard.visible = false;
  storyGroup.add(clueKeycard);

  const detectiveScanRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.35, 0.44, 24)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  detectiveScanRing.rotation.x = -Math.PI * 0.5;
  detectiveScanRing.position.set(-86.22, 12.06, 15.7);
  detectiveScanRing.visible = false;
  storyGroup.add(detectiveScanRing);

  // Scene 5B & 6A: Glowing stolen USB Flash Drive
  const flashDriveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.65,
    })
  );
  const suspectFlashDrive = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.06, 0.03, 0.16)),
    flashDriveMat
  );
  suspectFlashDrive.visible = false;
  storyGroup.add(suspectFlashDrive);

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

  // Volumetric searchlight cone & dynamic point light under drone for Scene 5B chase
  const droneSpotlightCone = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.12, 2.25, 4.4, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  droneSpotlightCone.position.set(0, -2.25, 0);
  droneSpotlightCone.visible = false;
  const droneSearchLight = new THREE.PointLight(0x38bdf8, 0, 14);
  droneSearchLight.position.set(0, -0.4, 0);
  storyDrone.add(droneSpotlightCone, droneSearchLight);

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
    for (let i = 0; i < clueFootprints.length; i++) {
      clueFootprints[i].visible = false;
    }
    clueTerminalScreen.visible = false;
    clueKeycard.visible = false;
    detectiveScanRing.visible = false;
    suspectFlashDrive.visible = false;
    storyDrone.visible = false;
    droneSpotlightCone.visible = false;
    droneSearchLight.intensity = 0;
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

  // Pre-allocated scratch vectors for Scene 2 figure-8 camera anchor calculation
  const _wDean = new THREE.Vector3();
  const _wVice = new THREE.Vector3();
  const _wFoot = new THREE.Vector3();

  const getScene2FocusWorld: CampusStoryCastRuntime['getScene2FocusWorld'] = (
    out,
    localU
  ) => {
    if (!dean.root.visible || !viceDean.root.visible) return false;
    dean.root.getWorldPosition(_wDean);
    viceDean.root.getWorldPosition(_wVice);
    out.copy(_wDean).add(_wVice).multiplyScalar(0.5);
    out.y += 1.48;
    if (localU >= 0.72 && clueFootprints.length > 0) {
      const lookT = THREE.MathUtils.clamp((localU - 0.72) / 0.25, 0, 1);
      clueFootprints[2].getWorldPosition(_wFoot);
      _wFoot.y += 0.25;
      out.lerp(_wFoot, lookT * 0.75);
    }
    return true;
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
      // Scene 1: 3P Over-the-Shoulder — Detective Hero in black hoodie sprints into Rectorate checking phone alert
      hero.group.visible = true;
      const scatterT = THREE.MathUtils.clamp((localU - 0.74) / 0.26, 0, 1);
      for (let i = 0; i < receptionPapers.length; i++) {
        const rp = receptionPapers[i];
        rp.mesh.visible = true;
        if (scatterT <= 0.001) {
          rp.mesh.position.set(rp.bx, 1.868 + i * 0.004, rp.bz);
          rp.mesh.rotation.set(-Math.PI * 0.5, 0, i * 0.14);
        } else {
          const lift = Math.sin(scatterT * Math.PI) * (0.42 + (i % 3) * 0.16);
          rp.mesh.position.set(
            rp.bx + rp.vx * scatterT * 1.15,
            THREE.MathUtils.lerp(1.868, 0.93, scatterT) + lift,
            rp.bz + rp.vz * scatterT * 1.25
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
      // Scene 2: 1F Open Lobby Interrogation — Hero facing Dean & Vice-Dean, glowing footprints toward elevator
      hero.group.visible = true;
      dean.root.visible = true;
      viceDean.root.visible = true;

      hero.group.position.set(-66.55, 0.9, 20.85);
      const glanceTurn = THREE.MathUtils.clamp((localU - 0.72) / 0.25, 0, 1);
      hero.group.rotation.y = THREE.MathUtils.lerp(Math.PI - 0.16, Math.PI + 0.38, glanceTurn);
      hero.leftLeg.rotation.x = 0;
      hero.rightLeg.rotation.x = 0;
      hero.torsoGroup.rotation.set(0.03, 0, 0);
      hero.leftArm.rotation.set(-0.18, 0, 0);
      hero.rightArm.rotation.set(-0.42 + Math.sin(elapsed * 4) * 0.06, 0, 0);
      hero.rightForearm.rotation.x = -0.55;

      dean.root.position.set(-66.25, 0.9, 19.45);
      dean.root.rotation.y = 0.14;
      viceDean.root.position.set(-65.45, 0.9, 19.75);
      viceDean.root.rotation.y = -0.32;

      // Dean points urgently toward elevator & warns about cut security cameras
      dean.headPivot.rotation.y = Math.sin(elapsed * 4.5) * 0.2;
      if (localU < 0.55) {
        dean.rightArm.rotation.x = -1.15 + Math.sin(elapsed * 7.5) * 0.22;
        dean.leftArm.rotation.x = -0.25;
      } else {
        // Points right toward the elevator trail
        dean.rightArm.rotation.set(-1.05, 0.55, 0.22);
        dean.leftArm.rotation.x = -0.3;
      }

      // Vice-Dean flips open visitor logbook and reveals glowing clue footprints
      viceDean.leftArm.rotation.set(-0.78, 0.22, 0);
      viceDean.rightArm.rotation.set(-0.92 + Math.sin(elapsed * 10) * 0.08, -0.18, 0);
      viceDean.headPivot.rotation.set(0.18, -0.14, 0);

      if (localU >= 0.36) {
        const pulse = 0.55 + Math.sin(elapsed * 7.5) * 0.3;
        footprintMat.opacity = pulse;
        const visibleCount = Math.min(
          clueFootprints.length,
          Math.floor(((localU - 0.36) / 0.45) * clueFootprints.length) + 1
        );
        for (let i = 0; i < visibleCount; i++) {
          clueFootprints[i].visible = true;
        }
      }
      return;
    }

    if (kind === 'elevator_breakdown') {
      // Scene 3: Hero visible inside cabin during sabotage, then sprints out on 4F corridor
      hero.group.visible = true;
      const inBreakdown = localU >= 0.42 && localU < 0.72;
      const cabX = elev ? elev.siteX : -68.7;
      const cabZ = elev ? elev.cabinCenterZ : 12.68;
      const cabY = elev ? elev.cabinGroup.position.y : 0.9;

      if (localU < 0.22) {
        applyElevDisplayKey(elev, '1');
      } else if (localU < 0.34) {
        applyElevDisplayKey(elev, '2');
      } else if (localU < 0.42) {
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

      if (inBreakdown) {
        const flicker = Math.sin(elapsed * 26) > -0.2 ? 1 : 0.15;
        elevAlarmLight.intensity = 5.6 * flicker;
        elevAlertStrip.visible = flicker > 0.5;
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

      if (localU < 0.84) {
        hero.group.position.set(cabX - 0.18, cabY, cabZ + 0.14);
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        if (inBreakdown) {
          hero.group.rotation.y = -Math.PI * 0.64;
          hero.torsoGroup.rotation.set(0.08, 0, Math.sin(elapsed * 22) * 0.04);
          // Hero shields face then reaches to hit emergency panel reset
          hero.leftArm.rotation.set(-1.3, 0.25, -0.2);
          hero.rightArm.rotation.set(localU > 0.6 ? -1.18 : -0.5, 0, 0.12);
          hero.rightForearm.rotation.x = -0.35;
        } else {
          const turnOut = THREE.MathUtils.clamp((localU - 0.72) / 0.1, 0, 1);
          hero.group.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.64, 0, turnOut);
          hero.torsoGroup.rotation.set(0.03, 0, 0);
          hero.leftArm.rotation.set(0.04, 0, 0);
          hero.rightArm.rotation.set(-0.42, 0, 0);
          hero.rightForearm.rotation.x = -0.75;
        }
      } else {
        // Doors open on 4F: hero sprints out into the 4F hallway!
        const exitT = (localU - 0.84) / 0.16;
        const f4Y = 11.25;
        if (exitT < 0.58) {
          const p = exitT / 0.58;
          hero.group.position.set(cabX - 0.18, f4Y, THREE.MathUtils.lerp(cabZ + 0.35, 19.3, p));
          hero.group.rotation.y = 0;
        } else {
          const p = (exitT - 0.58) / 0.42;
          hero.group.position.set(
            THREE.MathUtils.lerp(cabX - 0.18, -72.2, p),
            f4Y,
            THREE.MathUtils.lerp(19.3, 20.1, p)
          );
          hero.group.rotation.y = -Math.PI * 0.42;
        }
        const sw = Math.sin(elapsed * 11.4) * 0.65;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.x = -sw * 0.78;
        hero.rightArm.rotation.x = sw * 0.72;
        hero.rightForearm.rotation.x = -0.45;
        hero.torsoGroup.rotation.set(0.12, 0, 0);
      }
      return;
    }

    if (kind === 'pc_battle_4f') {
      // Scene 4: 4F Lab 402 Investigation — hero walks down open aisle to hacked workstation & scans forgotten keycard
      hero.group.visible = true;
      clueTerminalScreen.visible = true;
      clueKeycard.visible = true;
      const f4Y = 11.25;

      if (localU < 0.46) {
        const walkP = localU / 0.46;
        hero.group.position.set(
          THREE.MathUtils.lerp(-81.8, -86.28, walkP),
          f4Y,
          THREE.MathUtils.lerp(16.55, 16.25, walkP)
        );
        hero.group.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.5, Math.PI, Math.max(0, (walkP - 0.7) / 0.3));
        const sw = Math.sin(elapsed * 8.0) * 0.46;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.x = -sw * 0.72;
        hero.rightArm.rotation.x = sw * 0.72;
        hero.rightForearm.rotation.x = -0.25;
        hero.torsoGroup.rotation.set(0.06, 0, 0);
      } else {
        // Inspects hacked monitor and picks up/scans glowing keycard badge
        hero.group.position.set(-86.28, f4Y, 16.22);
        hero.group.rotation.y = Math.PI - 0.14;
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.torsoGroup.rotation.set(0.18, 0, 0);
        hero.leftArm.rotation.set(-0.22, 0, 0);
        hero.rightArm.rotation.set(-0.92 + Math.sin(elapsed * 4.5) * 0.08, 0, -0.1);
        hero.rightForearm.rotation.x = -0.58;
      }

      if (localU >= 0.3) {
        detectiveScanRing.visible = true;
        const pulse = 0.88 + Math.sin(elapsed * 8.0) * 0.24;
        detectiveScanRing.scale.setScalar(pulse);
        detectiveScanRing.rotation.z = elapsed * 1.4;
      }
      return;
    }

    if (kind === 'tech_drone_and_goal') {
      // Scene 5 Beat 5A: Inside Technopark launching tracking drone -> Beat 5B: Outdoor drone spotlight chase at Stadium!
      if (localU < 0.42) {
        const beatU = localU / 0.42;
        hero.group.visible = true;
        heroDroneRemote.visible = true;
        storyDrone.visible = true;
        spinRotors();

        const stepP = THREE.MathUtils.clamp(beatU / 0.35, 0, 1);
        hero.group.position.set(
          THREE.MathUtils.lerp(46.0, 47.4, stepP),
          0.65,
          THREE.MathUtils.lerp(24.0, 21.8, stepP)
        );
        hero.group.rotation.y = 0.18;
        hero.leftLeg.rotation.x = stepP < 1 ? Math.sin(elapsed * 8) * 0.42 : 0;
        hero.rightLeg.rotation.x = stepP < 1 ? -Math.sin(elapsed * 8) * 0.42 : 0;
        hero.torsoGroup.rotation.set(0.05, 0, 0);
        hero.leftArm.rotation.set(-0.82, 0.22, 0);
        hero.rightArm.rotation.set(-0.86, -0.22, 0);
        hero.rightForearm.rotation.x = -0.35;

        const liftU = THREE.MathUtils.clamp((beatU - 0.14) / 0.86, 0, 1);
        const sL = liftU * liftU * (3 - 2 * liftU);
        if (sL < 0.6) {
          const dT = sL / 0.6;
          storyDrone.position.set(
            THREE.MathUtils.lerp(47.4, 46.0, dT),
            THREE.MathUtils.lerp(1.75, 2.55, dT) + Math.sin(elapsed * 6) * 0.05,
            THREE.MathUtils.lerp(22.4, 24.3, dT)
          );
        } else {
          const sT = (sL - 0.6) / 0.4;
          storyDrone.position.set(
            THREE.MathUtils.lerp(46.0, 39.5, sT),
            THREE.MathUtils.lerp(2.55, 5.2, sT) + Math.sin(elapsed * 6) * 0.05,
            THREE.MathUtils.lerp(24.3, 27.0, sT)
          );
        }
        storyDrone.rotation.set(0.22 * sL, Math.PI * 0.82, -0.08 * sL);
      } else {
        // Beat 5B: Outdoor chase along Stadium south promenade — Drone Spotlight + Hero intercepts Suspect with Flash Drive!
        const beatU = (localU - 0.42) / 0.58;
        hero.group.visible = true;
        rivalStudent.root.visible = true;
        suspectFlashDrive.visible = true;
        storyDrone.visible = true;
        droneSpotlightCone.visible = true;
        droneSearchLight.intensity = 6.5;
        spinRotors();

        const groundY = 0.08;
        const catchU = 0.84;
        const runP = THREE.MathUtils.clamp(beatU / catchU, 0, 1);

        const suspX = THREE.MathUtils.lerp(19.5, 8.2, runP);
        const suspZ = THREE.MathUtils.lerp(16.8, 15.8, runP);
        rivalStudent.root.position.set(suspX, groundY, suspZ);
        rivalStudent.root.rotation.y = runP < 0.96 ? -Math.PI * 0.5 : Math.PI * 0.5;

        const heroX = THREE.MathUtils.lerp(22.2, 9.2, runP);
        const heroZ = THREE.MathUtils.lerp(17.1, 16.0, runP);
        hero.group.position.set(heroX, groundY, heroZ);
        hero.group.rotation.y = -Math.PI * 0.5;

        if (beatU < catchU) {
          const sw = Math.sin(elapsed * 12.5) * 0.68;
          hero.leftLeg.rotation.x = sw;
          hero.rightLeg.rotation.x = -sw;
          hero.leftArm.rotation.x = -sw * 0.78;
          hero.rightArm.rotation.x = sw * 0.78;
          hero.rightForearm.rotation.x = -0.45;
          hero.torsoGroup.rotation.set(0.16, 0, 0);

          const rSw = Math.sin(elapsed * 13.5 + 1.1) * 0.7;
          rivalStudent.leftLeg.rotation.x = rSw;
          rivalStudent.rightLeg.rotation.x = -rSw;
          rivalStudent.leftArm.rotation.x = -rSw * 0.75;
          rivalStudent.rightArm.rotation.x = -0.45;
          rivalStudent.torsoGroup.rotation.set(0.18, 0, 0);

          suspectFlashDrive.position.set(suspX - 0.15, groundY + 1.12, suspZ - 0.24);
          suspectFlashDrive.rotation.y = elapsed * 3.0;
        } else {
          // Intercepted! Suspect raises hands in surrender; Hero grabs glowing Flash Drive!
          hero.leftLeg.rotation.x = 0;
          hero.rightLeg.rotation.x = 0;
          hero.torsoGroup.rotation.set(0.05, 0, 0);
          hero.rightArm.rotation.set(-1.12, 0, 0);
          hero.rightForearm.rotation.x = -0.4;
          hero.leftArm.rotation.set(-0.35, 0, 0);

          rivalStudent.leftLeg.rotation.x = 0;
          rivalStudent.rightLeg.rotation.x = 0;
          rivalStudent.torsoGroup.rotation.set(-0.04, 0, 0);
          rivalStudent.leftArm.rotation.set(-2.3, 0, -0.22);
          rivalStudent.rightArm.rotation.set(-2.3, 0, 0.22);

          suspectFlashDrive.position.set(heroX - 0.52, groundY + 1.24, heroZ - 0.08);
          suspectFlashDrive.rotation.y = elapsed * 4.0;
        }

        // Drone dives from above keeping spotlight beam centered right on suspect
        storyDrone.position.set(
          THREE.MathUtils.lerp(24.0, suspX, Math.min(1, runP * 1.15)),
          THREE.MathUtils.lerp(7.2, 4.35, runP) + Math.sin(elapsed * 5.2) * 0.08,
          THREE.MathUtils.lerp(18.5, suspZ, Math.min(1, runP * 1.15))
        );
        storyDrone.rotation.set(0.16 * (1 - runP), -Math.PI * 0.5, 0);
      }
      return;
    }

    if (kind === 'award_ceremony_6f') {
      // Scene 6 Beat 6A: 6F Grand Hall — Hero plugs rescued USB & receives Championship Trophy -> Beat 6B: High Aerial Flyout
      if (localU >= 0.56) {
        hero.group.visible = true;
        hero.group.position.set(-106.2, 18.71, 19.35);
        storyDrone.visible = true;
        spinRotors();
        const skyU = (localU - 0.56) / 0.44;
        storyDrone.position.set(
          THREE.MathUtils.lerp(-85.0, -72.0, skyU),
          THREE.MathUtils.lerp(27.5, 34.0, skyU),
          THREE.MathUtils.lerp(23.5, 37.5, skyU)
        );
        storyDrone.rotation.set(0.2, 0.5, -0.1);
        return;
      }

      const beatU = localU / 0.56;
      const stageY = 18.71;
      hero.group.visible = true;
      rector.root.visible = true;
      presidiumA.root.visible = true;
      presidiumB.root.visible = true;
      stageTrophy.visible = true;
      suspectFlashDrive.visible = beatU < 0.42;

      rector.root.position.set(-106.4, stageY, 20.85);
      rector.root.rotation.y = -Math.PI * 0.82;
      presidiumA.root.position.set(-108.4, stageY, 18.3);
      presidiumA.root.rotation.y = Math.PI * 0.5;
      presidiumB.root.position.set(-108.4, stageY, 21.7);
      presidiumB.root.rotation.y = Math.PI * 0.5;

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

      const stepInP = THREE.MathUtils.clamp(beatU / 0.34, 0, 1);
      hero.group.position.set(
        THREE.MathUtils.lerp(-104.0, -106.2, stepInP),
        stageY,
        THREE.MathUtils.lerp(18.6, 19.35, stepInP)
      );
      hero.group.rotation.y = beatU < 0.56 ? -Math.PI * 0.35 : Math.PI * 0.48;

      if (beatU < 0.34) {
        const sw = Math.sin(elapsed * 7.8) * 0.42;
        hero.leftLeg.rotation.x = sw;
        hero.rightLeg.rotation.x = -sw;
        hero.leftArm.rotation.x = -sw * 0.6;
        hero.rightArm.rotation.set(-0.85, 0, 0);
        hero.rightForearm.rotation.x = -0.4;
        suspectFlashDrive.position.set(
          hero.group.position.x - 0.25,
          stageY + 1.15,
          hero.group.position.z - 0.1
        );
        rector.rightArm.rotation.x = -0.82;
        stageTrophy.position.set(-106.35, stageY + 1.05, 20.3);
      } else if (beatU < 0.56) {
        hero.leftLeg.rotation.x = 0;
        hero.rightLeg.rotation.x = 0;
        hero.leftArm.rotation.set(-0.7, 0, 0);
        hero.rightArm.rotation.set(-0.95, 0, 0);
        hero.rightForearm.rotation.x = -0.35;
        suspectFlashDrive.position.set(-106.8, stageY + 1.04, 19.35);
        rector.rightArm.rotation.set(-0.95, 0, 0);
        const hP = (beatU - 0.34) / 0.22;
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
      // Scene 7: Hero Detective stands proudly at illuminated Rectorate portico while camera crane-pulls back over twilight campus!
      hero.group.visible = true;
      hero.group.position.set(-65.5, 0.9, 31.6);
      hero.group.rotation.y = 0;
      hero.leftLeg.rotation.x = 0;
      hero.rightLeg.rotation.x = 0;
      hero.torsoGroup.rotation.set(0.02, 0, 0);
      hero.leftArm.rotation.set(-0.08, 0, -0.08);
      hero.rightArm.rotation.set(-0.48, 0, 0.08);
      hero.rightForearm.rotation.x = -0.95;

      if (localU > 0.15) {
        storyDrone.visible = true;
        spinRotors();
        const p = (localU - 0.15) / 0.85;
        storyDrone.position.set(
          THREE.MathUtils.lerp(-64.0, -72.0, p),
          THREE.MathUtils.lerp(6.5, 24.0, p) + Math.sin(elapsed * 4.2) * 0.08,
          THREE.MathUtils.lerp(33.5, 27.0, p)
        );
        storyDrone.rotation.set(0.18, 0.45, -0.06);
      }
    }
  };

  return { setActive, getScene2FocusWorld, updateScene };
}
