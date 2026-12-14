import * as THREE from 'three';

export interface PlayerStudentActor {
  group: THREE.Group;
  torsoGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  phoneScreenMat: THREE.MeshStandardMaterial;
  setDetectiveMode: (enabled: boolean) => void;
  facingYaw: number;
  walkPhase: number;
  phoneHoldRatio: number;
}

export interface DrivingVehicleActor {
  group: THREE.Group;
  laneZ: number;
  direction: 1 | -1;
  x: number;
  speed: number;
  minX: number;
  maxX: number;
}

export interface DoorBeaconActor {
  group: THREE.Group;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
}

type TrackGeoFn = <T extends THREE.BufferGeometry>(g: T) => T;
type TrackMatFn = <T extends THREE.Material>(m: T) => T;

/**
 * Stylized 3rd-person playable TSULBP student character:
 * white shirt, dark blazer jacket, tailored pants, backpack, and smartphone held when idle.
 */
export function buildPlayerStudentActor(
  campusSiteGroup: THREE.Group,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn
): PlayerStudentActor {
  const group = new THREE.Group();
  group.visible = false;

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b896, roughness: 0.72 })
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.85 })
  );
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.62 })
  );
  const shirtMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 })
  );
  const tieMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })
  );
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.74 })
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.45 })
  );
  const packMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 })
  );
  const packAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  const phoneBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.25,
      metalness: 0.6,
    })
  );
  const phoneScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );

  // Subtle grounded contact shadow ring under feet
  const contactGeo = trackGeo(new THREE.CircleGeometry(0.32, 16));
  contactGeo.rotateX(-Math.PI * 0.5);
  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.position.y = 0.025;
  group.add(contactShadow);

  // Upper body group (for subtle forward sprint tilt and walk bob)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.82, 0);
  group.add(torsoGroup);

  // Blazer jacket torso + crisp white shirt front + tie
  const jacket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.56, 0.25)),
    jacketMat
  );
  jacket.position.y = 0.28;
  torsoGroup.add(jacket);

  const shirtFront = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.16, 0.44, 0.03)),
    shirtMat
  );
  shirtFront.position.set(0, 0.31, 0.122);
  torsoGroup.add(shirtFront);

  const tie = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.34, 0.02)),
    tieMat
  );
  tie.position.set(0, 0.29, 0.138);
  torsoGroup.add(tie);

  // Backpack behind blazer
  const backpack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.33, 0.42, 0.17)),
    packMat
  );
  backpack.position.set(0, 0.3, -0.2);
  torsoGroup.add(backpack);

  const packStripe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.045, 0.02)),
    packAccentMat
  );
  packStripe.position.set(0, 0.37, -0.286);
  torsoGroup.add(packStripe);

  // Neck, head & styled hair
  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.09, 10)),
    skinMat
  );
  neck.position.set(0, 0.59, 0.01);
  torsoGroup.add(neck);

  // Detective hoodie folded hood collar (hidden during regular student attire)
  const hoodCollar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.22)),
    jacketMat
  );
  hoodCollar.position.set(0, 0.56, -0.08);
  hoodCollar.rotation.x = -0.25;
  hoodCollar.visible = false;
  torsoGroup.add(hoodCollar);

  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.142, 12, 12)),
    skinMat
  );
  head.position.set(0, 0.72, 0.01);
  torsoGroup.add(head);

  const hair = new THREE.Mesh(
    trackGeo(
      new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)
    ),
    hairMat
  );
  hair.position.set(0, 0.74, -0.005);
  torsoGroup.add(hair);

  // Articulated arms
  const upperArmGeo = trackGeo(new THREE.BoxGeometry(0.115, 0.27, 0.115));
  const forearmGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.25, 0.1));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.09, 0.085));

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.28, 0.51, 0);
  const leftUpper = new THREE.Mesh(upperArmGeo, jacketMat);
  leftUpper.position.y = -0.135;
  leftArm.add(leftUpper);
  const leftLower = new THREE.Mesh(forearmGeo, jacketMat);
  leftLower.position.y = -0.37;
  leftArm.add(leftLower);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.y = -0.52;
  leftArm.add(leftHand);
  torsoGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.28, 0.51, 0);
  const rightUpper = new THREE.Mesh(upperArmGeo, jacketMat);
  rightUpper.position.y = -0.135;
  rightArm.add(rightUpper);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.26, 0);
  const rightLower = new THREE.Mesh(forearmGeo, jacketMat);
  rightLower.position.y = -0.12;
  rightForearm.add(rightLower);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.y = -0.265;
  rightForearm.add(rightHand);

  // Smartphone held in right hand (glows softly when student stops walking)
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-0.02, -0.285, 0.065);
  phoneGroup.rotation.x = -0.45;
  const phoneBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.145, 0.014)),
    phoneBodyMat
  );
  const phoneScreen = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.068, 0.128)),
    phoneScreenMat
  );
  phoneScreen.position.z = 0.008;
  phoneGroup.add(phoneBody, phoneScreen);
  rightForearm.add(phoneGroup);

  rightArm.add(rightForearm);
  torsoGroup.add(rightArm);

  // Articulated legs
  const legGeo = trackGeo(new THREE.BoxGeometry(0.145, 0.7, 0.165));
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.155, 0.095, 0.25));

  const createLeg = (lx: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.79, 0);
    const legMesh = new THREE.Mesh(legGeo, pantsMat);
    legMesh.position.y = -0.35;
    pivot.add(legMesh);
    const shoeMesh = new THREE.Mesh(shoeGeo, shoeMat);
    shoeMesh.position.set(0, -0.74, 0.042);
    pivot.add(shoeMesh);
    group.add(pivot);
    return pivot;
  };

  const leftLeg = createLeg(-0.115);
  const rightLeg = createLeg(0.115);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });

  campusSiteGroup.add(group);

  const setDetectiveMode = (enabled: boolean) => {
    jacketMat.color.setHex(enabled ? 0x0b0f19 : 0x162238);
    shirtFront.visible = !enabled;
    tie.visible = !enabled;
    hoodCollar.visible = enabled;
    packMat.color.setHex(enabled ? 0x0f172a : 0x334155);
  };

  return {
    group,
    torsoGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    rightForearm,
    phoneScreenMat,
    setDetectiveMode,
    facingYaw: 0,
    walkPhase: 0,
    phoneHoldRatio: 1,
  };
}

/**
 * Updates student limb swing, torso lean, and smartphone-check pose (zero allocations).
 */
export function updatePlayerStudentActor(
  actor: PlayerStudentActor,
  dt: number,
  speedMs: number,
  isSprinting: boolean,
  isAirborne: boolean,
  keepPhoneAlert = false
): void {
  const moving = speedMs > 0.35 && !isAirborne;
  if (moving) {
    const freq = isSprinting ? 11.4 : 7.6;
    actor.walkPhase += dt * freq;
    const amp = isSprinting ? 0.68 : 0.48;
    const swing = Math.sin(actor.walkPhase) * amp;
    actor.leftLeg.rotation.x = swing;
    actor.rightLeg.rotation.x = -swing;
    actor.leftArm.rotation.x = -swing * 0.78;
    if (keepPhoneAlert) {
      actor.rightArm.rotation.x = -0.58;
      actor.rightForearm.rotation.x = -0.95;
      actor.rightArm.rotation.z = -0.14;
      actor.phoneHoldRatio = 1;
    } else {
      actor.rightArm.rotation.x = swing * 0.72;
      actor.rightForearm.rotation.x = isSprinting ? -0.45 : -0.18;
      actor.rightArm.rotation.z = 0;
      actor.phoneHoldRatio = Math.max(0, actor.phoneHoldRatio - dt * 5.0);
    }
    actor.torsoGroup.rotation.x = isSprinting ? 0.14 : 0.05;
    actor.torsoGroup.position.y = 0.82 + Math.abs(Math.sin(actor.walkPhase)) * 0.032;
  } else if (isAirborne) {
    actor.leftLeg.rotation.x = 0.25;
    actor.rightLeg.rotation.x = -0.22;
    actor.leftArm.rotation.x = -0.35;
    actor.rightArm.rotation.x = -0.35;
    actor.rightForearm.rotation.x = -0.25;
    actor.torsoGroup.rotation.x = 0.06;
    actor.torsoGroup.position.y = 0.82;
    actor.phoneHoldRatio = 0;
  } else {
    // Smooth return to idle pose with right hand raising glowing smartphone
    actor.phoneHoldRatio = Math.min(1, actor.phoneHoldRatio + dt * 2.6);
    const p = actor.phoneHoldRatio;
    const dampK = 1 - Math.exp(-10 * dt);
    actor.leftLeg.rotation.x += (0 - actor.leftLeg.rotation.x) * dampK;
    actor.rightLeg.rotation.x += (0 - actor.rightLeg.rotation.x) * dampK;
    actor.leftArm.rotation.x += (0.04 - actor.leftArm.rotation.x) * dampK;
    actor.torsoGroup.rotation.x += (0.03 * p - actor.torsoGroup.rotation.x) * dampK;
    actor.torsoGroup.position.y += (0.82 - actor.torsoGroup.position.y) * dampK;

    const targetUpperArmX = -0.52 * p;
    const targetForearmX = -1.12 * p;
    actor.rightArm.rotation.x += (targetUpperArmX - actor.rightArm.rotation.x) * dampK;
    actor.rightForearm.rotation.x += (targetForearmX - actor.rightForearm.rotation.x) * dampK;
    actor.rightArm.rotation.z = -0.14 * p;
  }
  actor.phoneScreenMat.emissiveIntensity = 0.25 + actor.phoneHoldRatio * 1.15;
}

/**
 * Adds Khujand Route Marshrutkas (Minibuses) driving along Tashkent Avenue
 * for authentic GTA urban atmosphere without extra draw-call bloat.
 */
export function buildMarshrutkaVehicles(
  campusSiteGroup: THREE.Group,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn
): DrivingVehicleActor[] {
  const vanShape = new THREE.Shape();
  vanShape.moveTo(-2.75, 0.32);
  vanShape.lineTo(2.7, 0.32);
  vanShape.lineTo(2.75, 0.96);
  vanShape.lineTo(2.15, 2.08);
  vanShape.lineTo(-2.45, 2.08);
  vanShape.lineTo(-2.78, 1.25);
  vanShape.closePath();

  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(vanShape, {
      depth: 1.98,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 1,
    })
  );
  bodyGeo.translate(0, 0, -0.99);

  const glassGeo = trackGeo(new THREE.BoxGeometry(3.85, 0.64, 2.02));
  const stripeGeo = trackGeo(new THREE.BoxGeometry(5.1, 0.22, 2.04));
  const roofSignGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.22, 0.72));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14));
  wheelGeo.rotateX(Math.PI * 0.5);
  const lightGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.38));

  const whiteBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.2 })
  );
  const creamBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.34, metalness: 0.15 })
  );
  const stripeAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
  );
  const stripeSkyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.55 })
  );
  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 })
  );
  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.75,
      roughness: 0.3,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: new THREE.Color(0xfef08a),
      emissiveIntensity: 1.0,
    })
  );
  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.9,
    })
  );

  const specs: Array<{
    x: number;
    laneZ: number;
    direction: 1 | -1;
    speed: number;
    amber: boolean;
  }> = [
    { x: -115, laneZ: 121.2, direction: 1, speed: 12.6, amber: true },
    { x: 65, laneZ: 121.2, direction: 1, speed: 13.0, amber: false },
    { x: -12, laneZ: 113.8, direction: -1, speed: 12.4, amber: true },
  ];

  const out: DrivingVehicleActor[] = [];
  for (const s of specs) {
    const grp = new THREE.Group();
    grp.position.set(s.x, 0.08, s.laneZ);
    grp.rotation.y = s.direction === 1 ? 0 : Math.PI;

    const body = new THREE.Mesh(bodyGeo, s.amber ? whiteBodyMat : creamBodyMat);
    grp.add(body);

    const stripe = new THREE.Mesh(
      stripeGeo,
      s.amber ? stripeAmberMat : stripeSkyMat
    );
    stripe.position.set(-0.08, 0.96, 0);
    grp.add(stripe);

    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.position.set(0.15, 1.56, 0);
    grp.add(glass);

    const routeSign = new THREE.Mesh(roofSignGeo, signMat);
    routeSign.position.set(1.82, 2.2, 0);
    grp.add(routeSign);

    for (const [wx, wz] of [
      [-1.72, -0.96],
      [-1.72, 0.96],
      [1.72, -0.96],
      [1.72, 0.96],
    ]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.36, wz);
      grp.add(tire);
    }

    for (const lz of [-0.66, 0.66]) {
      const hl = new THREE.Mesh(lightGeo, headlightMat);
      hl.position.set(2.76, 0.65, lz);
      grp.add(hl);
      const tl = new THREE.Mesh(lightGeo, taillightMat);
      tl.position.set(-2.79, 0.7, lz);
      grp.add(tl);
    }

    grp.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });

    campusSiteGroup.add(grp);
    out.push({
      group: grp,
      laneZ: s.laneZ,
      direction: s.direction,
      x: s.x,
      speed: s.speed,
      minX: -195,
      maxX: 135,
    });
  }

  return out;
}

/**
 * Creates GTA-style glowing entry marker rings outside major walkable building doorways.
 */
export function buildDoorEntryBeacons(
  campusSiteGroup: THREE.Group,
  trackGeo: TrackGeoFn,
  trackMat: TrackMatFn
): DoorBeaconActor[] {
  const ringGeo = trackGeo(new THREE.RingGeometry(0.68, 0.92, 24));
  ringGeo.rotateX(-Math.PI * 0.5);
  const beamGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 20, 1, true));

  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const coords: Array<[number, number, number]> = [
    [-64.2, 0.65, 20.0], // Rectorate main entrance
    [40.0, 0.5, -53.2],  // Building 2 entrance
    [49.4, 0.32, -4.5],  // Library entrance
    [46.0, 0.35, 26.8],  // Technopark entrance
    [46.0, 0.35, -86.8], // 5th Building entrance
    [19.0, 0.35, -86.8], // Sports Hall entrance
    [2.0, 0.14, 14.5],   // Stadium southern entrance
  ];

  const beacons: DoorBeaconActor[] = [];
  for (const [x, y, z] of coords) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.04;
    grp.add(ring);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 0.62;
    grp.add(beam);

    campusSiteGroup.add(grp);
    beacons.push({ group: grp, ring, beam });
  }

  return beacons;
}
