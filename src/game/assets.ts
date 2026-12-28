import * as THREE from "three";
import {
  LANE_WIDTH,
  PowerUpType,
  RAMP_LENGTH,
  RoadCheckpoint,
  VEHICLE_HEIGHT_AUTO,
  VEHICLE_HEIGHT_LARGE,
  VEHICLE_LENGTH_LARGE,
  VEHICLE_LENGTH_SMALL,
  VEHICLE_WIDTH,
} from "./types";
import { createRoadArchTexture, IndianRoadTextures } from "./textures";

export interface RunnerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  leftElbow: THREE.Group;
  rightArm: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightLeg: THREE.Group;
  rightKnee: THREE.Group;
  hoverboard: THREE.Group;
  jetpack: THREE.Group;
  jetFlameL: THREE.Mesh;
  jetFlameR: THREE.Mesh;
  magnetAura: THREE.Mesh;
  shadow: THREE.Mesh;
}

export interface ChaserRig {
  root: THREE.Group;
  guardBody: THREE.Group;
  guardArmL: THREE.Group;
  guardArmR: THREE.Group;
  guardLegL: THREE.Group;
  guardLegR: THREE.Group;
  dog: THREE.Group;
  dogLegs: THREE.Mesh[];
}

function mat(color: number | string, roughness = 0.58, metalness = 0.08): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function roundedDeckGeo(width: number, length: number, thickness: number): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const hl = length / 2;
  const r = hw * 0.85;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hl + r);
  shape.quadraticCurveTo(-hw, -hl, 0, -hl);
  shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
  shape.lineTo(hw, hl - r);
  shape.quadraticCurveTo(hw, hl, 0, hl);
  shape.quadraticCurveTo(-hw, hl, -hw, hl - r);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

export function createRunner(): RunnerRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const jacketMat = mat("#0f766e", 0.5); // Peacock teal Indian street jacket
  const jacketDark = mat("#115e59", 0.58);
  const vestMat = mat("#ff6b1a", 0.48); // Vibrant saffron puffer vest
  const seamMat = mat("#d9480f", 0.6);
  const jeansMat = mat("#1d3b66", 0.68);
  const cuffMat = mat("#f1f5f9", 0.6);
  const skinMat = mat("#d9986b", 0.58); // Warm South Asian skin tone
  const hairMat = mat("#1a1410", 0.78);
  const shoeMat = mat("#e63946", 0.42);
  const whiteMat = mat("#ffffff", 0.45);
  const capMat = mat("#ff9f1c", 0.46); // Saffron backwards cap
  const capBrimMat = mat("#141c2c", 0.45);
  const packMat = mat("#1e293b", 0.62);

  const shadowGeo = new THREE.CircleGeometry(0.7, 28);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({ color: 0x0b1220, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.position.y = 0.03;
  root.add(shadow);

  const hips = new THREE.Group();
  hips.position.set(0, 0.9, 0);
  bodyGroup.add(hips);

  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.16, 6, 12), jeansMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(0.86, 1, 0.85);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.09, 16), mat("#111827", 0.4, 0.3));
  belt.scale.set(1.06, 1, 0.82);
  belt.position.y = 0.12;
  hips.add(belt);

  const torso = new THREE.Group();
  torso.position.set(0, 0.14, 0);
  hips.add(torso);

  const bodyCore = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.56, 16), jacketMat);
  bodyCore.scale.set(1.08, 1, 0.78);
  bodyCore.position.y = 0.28;
  bodyCore.castShadow = true;
  torso.add(bodyCore);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.3, 0.46, 16), vestMat);
  vest.scale.set(1.08, 1, 0.84);
  vest.position.y = 0.32;
  vest.castShadow = true;
  torso.add(vest);

  for (const ry of [0.22, 0.34, 0.46]) {
    const baffle = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.022, 6, 18), seamMat);
    baffle.rotation.x = Math.PI / 2;
    baffle.scale.set(1.13, 0.86, 1);
    baffle.position.y = ry;
    torso.add(baffle);
  }

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 16), vestMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56, 0);
  torso.add(collar);

  const hoodFold = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), jacketDark);
  hoodFold.scale.set(1.12, 0.58, 0.85);
  hoodFold.position.set(0, 0.52, 0.14);
  torso.add(hoodFold);

  // Backpack with Tricolor stripe!
  const pack = new THREE.Group();
  pack.position.set(0, 0.3, 0.26);
  torso.add(pack);
  const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.24, 8, 12), packMat);
  packMain.scale.set(1.08, 1.0, 0.62);
  packMain.castShadow = true;
  pack.add(packMain);
  const triColors = ["#ff9933", "#ffffff", "#138808"];
  triColors.forEach((c, i) => {
    const bar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.02, 0.24, 4, 8),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15 }),
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 0.08 - i * 0.055, 0.13);
    pack.add(bar);
  });

  for (const sx of [-0.17, 0.17]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.028, 6, 14, Math.PI * 1.1), packMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.34, 0.06);
    torso.add(strap);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.6, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), skinMat);
  head.add(neck);

  // Neck headphones
  const hpBand = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.025, 8, 16, Math.PI * 1.25), mat("#111827", 0.3, 0.4));
  hpBand.rotation.x = Math.PI / 2 + 0.25;
  hpBand.rotation.z = -Math.PI * 0.125;
  hpBand.position.set(0, 0.03, 0.02);
  head.add(hpBand);
  for (const sx of [-0.16, 0.16]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 12), mat("#ffd60a", 0.3, 0.4));
    cup.rotation.z = Math.PI / 2;
    cup.position.set(sx, 0.05, -0.05);
    head.add(cup);
  }

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 16), skinMat);
  skull.scale.set(0.96, 1.06, 0.98);
  skull.position.y = 0.26;
  skull.castShadow = true;
  head.add(skull);

  for (const sx of [-0.23, 0.23]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), skinMat);
    ear.scale.set(0.55, 1.05, 0.85);
    ear.position.set(sx, 0.25, 0);
    head.add(ear);
  }

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), hairMat);
  hairBack.scale.set(1.01, 0.62, 0.92);
  hairBack.position.set(0, 0.24, 0.05);
  head.add(hairBack);

  const eyeMat = mat("#111827", 0.2);
  for (const sx of [-0.088, 0.088]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(sx, 0.27, -0.22);
    head.add(eye);
  }

  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.262, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    capMat,
  );
  capCrown.scale.set(1.02, 1, 1.05);
  capCrown.position.y = 0.295;
  capCrown.castShadow = true;
  head.add(capCrown);

  const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.022, 8, 20), whiteMat);
  capBand.rotation.x = Math.PI / 2;
  capBand.position.y = 0.305;
  head.add(capBand);

  const brim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.22, 0.038, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84),
    capBrimMat,
  );
  brim.position.set(0, 0.3, 0.21);
  brim.rotation.x = 0.14;
  head.add(brim);

  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), whiteMat);
  capBtn.position.y = 0.555;
  head.add(capBtn);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.47, 0);
    torso.add(shoulder);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), jacketMat);
    cap.castShadow = true;
    shoulder.add(cap);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 6, 10), jacketMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.2, 6, 10), jacketMat);
    fore.position.y = -0.14;
    fore.castShadow = true;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.068, 0.055, 10), jacketDark);
    cuff.position.y = -0.24;
    elbow.add(cuff);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), skinMat);
    hand.position.y = -0.3;
    elbow.add(hand);

    // Classic desi touch: cutting chai glass in right hand!
    if (side === 1) {
      const chaiCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.045, 0.14, 10),
        mat("#e09f3e", 0.35),
      );
      chaiCup.position.set(0, -0.32, -0.1);
      chaiCup.rotation.x = Math.PI * 0.35;
      elbow.add(chaiCup);
    }
    return { shoulder, elbow };
  };

  const lArm = makeArm(-1);
  const rArm = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.145, -0.02, 0);
    hips.add(hip);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.25, 6, 12), jeansMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.36;
    hip.add(knee);
    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 12), jeansMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 6, 12), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.31;
    knee.add(cuff);

    const shoe = new THREE.Group();
    shoe.position.set(0, -0.43, -0.07);
    knee.add(shoe);
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.1, 0.14, 12), shoeMat);
    ankle.position.set(0, 0.06, 0.06);
    shoe.add(ankle);
    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.19, 6, 10), shoeMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.06, 1, 0.85);
    foot.position.set(0, -0.01, -0.02);
    foot.castShadow = true;
    shoe.add(foot);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), whiteMat);
    toe.scale.set(1.02, 0.65, 0.95);
    toe.position.set(0, -0.02, -0.13);
    shoe.add(toe);
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.22, 6, 10), whiteMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1, 0.42);
    sole.position.set(0, -0.07, -0.02);
    shoe.add(sole);
    return { hip, knee };
  };

  const lLeg = makeLeg(-1);
  const rLeg = makeLeg(1);

  // "Chetak Hover-Board" shield deck in retro mint & saffron!
  const hoverboard = new THREE.Group();
  hoverboard.visible = false;
  hoverboard.position.y = 0.24;
  const deck = new THREE.Mesh(
    roundedDeckGeo(0.86, 2.1, 0.09),
    mat("#2ec4b6", 0.28, 0.25),
  );
  deck.castShadow = true;
  hoverboard.add(deck);
  const grip = new THREE.Mesh(
    roundedDeckGeo(0.5, 1.64, 0.03),
    new THREE.MeshStandardMaterial({ color: "#ffd60a", emissive: "#ff9f1c", emissiveIntensity: 0.3 }),
  );
  grip.position.y = 0.065;
  hoverboard.add(grip);
  const glowMat = new THREE.MeshBasicMaterial({ color: "#00f5ff", transparent: true, opacity: 0.9 });
  for (const sx of [-0.43, 0.43]) {
    const rail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 1.2, 6, 8), glowMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.x = sx;
    hoverboard.add(rail);
  }
  const tGeo = new THREE.TorusGeometry(0.24, 0.048, 8, 20);
  tGeo.rotateX(Math.PI / 2);
  const tF = new THREE.Mesh(tGeo, glowMat);
  tF.position.set(0, -0.09, -0.58);
  const tB = tF.clone();
  tB.position.z = 0.58;
  hoverboard.add(tF, tB);
  root.add(hoverboard);

  // Diwali Rocket Jetpack!
  const jetpack = new THREE.Group();
  jetpack.visible = false;
  jetpack.position.set(0, 0.3, 0.42);
  for (const sx of [-0.17, 0.17]) {
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.4, 8, 12), mat("#e63946", 0.3, 0.4));
    pod.position.x = sx;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.22, 12), mat("#ffd60a", 0.3, 0.5));
    cone.position.set(sx, 0.32, 0);
    jetpack.add(pod, cone);
  }
  const flameGeo = new THREE.ConeGeometry(0.13, 0.85, 12);
  flameGeo.rotateX(Math.PI);
  const fMat = new THREE.MeshBasicMaterial({ color: "#ffbe0b", transparent: true, opacity: 0.94 });
  const jetFlameL = new THREE.Mesh(flameGeo, fMat);
  jetFlameL.position.set(-0.17, -0.68, 0);
  const jetFlameR = jetFlameL.clone();
  jetFlameR.position.x = 0.17;
  jetpack.add(jetFlameL, jetFlameR);
  torso.add(jetpack);

  const auraGeo = new THREE.TorusGeometry(1.18, 0.045, 8, 32);
  auraGeo.rotateX(Math.PI / 2);
  const magnetAura = new THREE.Mesh(
    auraGeo,
    new THREE.MeshBasicMaterial({ color: "#ff595e", transparent: true, opacity: 0.72 }),
  );
  magnetAura.position.y = 1.1;
  magnetAura.visible = false;
  root.add(magnetAura);

  return {
    root,
    bodyGroup,
    hips,
    torso,
    head,
    leftArm: lArm.shoulder,
    leftElbow: lArm.elbow,
    rightArm: rArm.shoulder,
    rightElbow: rArm.elbow,
    leftLeg: lLeg.hip,
    leftKnee: lLeg.knee,
    rightLeg: rLeg.hip,
    rightKnee: rLeg.knee,
    hoverboard,
    jetpack,
    jetFlameL,
    jetFlameR,
    magnetAura,
    shadow,
  };
}

// Indian Traffic Police ("Mama / Havaldar") in classic Khaki uniform + Sheru the Desi Indie Dog!
export function createPoliceAndDog(): ChaserRig {
  const root = new THREE.Group();
  const guardBody = new THREE.Group();
  root.add(guardBody);

  const khakiMat = mat("#c2a878", 0.65); // Classic Indian Police Khaki
  const khakiDark = mat("#9c8252", 0.68);
  const redBand = mat("#d62828", 0.5);
  const skinMat = mat("#c68652", 0.62);
  const leatherMat = mat("#3d2817", 0.55);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.34, 8, 14), khakiMat);
  torso.scale.set(1.08, 1.0, 0.88);
  torso.position.y = 1.18;
  torso.castShadow = true;
  guardBody.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.39, 0.1, 16), leatherMat);
  belt.scale.set(1.06, 1, 0.86);
  belt.position.y = 0.96;
  guardBody.add(belt);

  const shoulderStrap = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 6, 16), leatherMat);
  shoulderStrap.rotation.y = Math.PI / 4;
  shoulderStrap.position.y = 1.24;
  guardBody.add(shoulderStrap);

  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat("#ffd60a", 0.25, 0.75));
  badge.scale.set(1, 1, 0.45);
  badge.position.set(0.18, 1.38, -0.31);
  guardBody.add(badge);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), skinMat);
  head.position.y = 1.82;
  head.castShadow = true;
  guardBody.add(head);

  // Peaked khaki cap with iconic red police band
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 16), redBand);
  hatBase.position.y = 1.97;
  const hatCrown = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), khakiDark);
  hatCrown.scale.set(1.06, 0.65, 1.1);
  hatCrown.position.set(0, 2.02, 0.02);
  const hatBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.25, 0.04, 14, 1, false, Math.PI * 0.58, Math.PI * 0.84),
    leatherMat,
  );
  hatBrim.position.set(0, 1.94, -0.2);
  hatBrim.rotation.x = -0.14;
  guardBody.add(hatBase, hatCrown, hatBrim);

  const makeArm = (side: -1 | 1) => {
    const p = new THREE.Group();
    p.position.set(side * 0.46, 1.46, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.36, 6, 10), khakiMat);
    arm.position.y = -0.24;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), skinMat);
    hand.position.y = -0.48;
    p.add(arm, hand);
    if (side === 1) {
      // Wooden lathi stick!
      const lathi = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.95, 8), mat("#8b5a2b", 0.7));
      lathi.position.set(0.04, -0.52, -0.25);
      lathi.rotation.x = 0.7;
      p.add(lathi);
    }
    guardBody.add(p);
    return p;
  };
  const guardArmL = makeArm(-1);
  const guardArmR = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const p = new THREE.Group();
    p.position.set(side * 0.19, 0.78, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 10), khakiDark);
    leg.position.y = -0.28;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.18, 6, 10), leatherMat);
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, -0.58, -0.06);
    p.add(leg, boot);
    guardBody.add(p);
    return p;
  };
  const guardLegL = makeLeg(-1);
  const guardLegR = makeLeg(1);

  // Sheru — classic friendly-ferocious Desi Indie stray dog!
  const dog = new THREE.Group();
  dog.position.set(1.18, 0, -0.2);
  const furMat = mat("#e0a458", 0.68);
  const darkFur = mat("#6b4423", 0.72);
  const dogBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.46, 8, 12), furMat);
  dogBody.rotation.x = Math.PI / 2;
  dogBody.position.y = 0.46;
  dogBody.castShadow = true;
  dog.add(dogBody);
  const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), furMat);
  dogHead.position.set(0, 0.65, -0.37);
  dog.add(dogHead);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.1, 6, 8), darkFur);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.6, -0.55);
  dog.add(snout);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 6, 10, Math.PI * 1.15), furMat);
  tail.rotation.y = Math.PI / 2;
  tail.position.set(0, 0.64, 0.36);
  dog.add(tail);
  for (const sx of [-0.15, 0.15]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.17, 6), darkFur);
    ear.position.set(sx, 0.8, -0.34);
    ear.rotation.z = sx > 0 ? -0.35 : 0.35;
    dog.add(ear);
  }
  const dogLegs: THREE.Mesh[] = [];
  for (const [lx, ly, lz] of [
    [-0.14, 0.22, -0.22],
    [0.14, 0.22, -0.22],
    [-0.14, 0.22, 0.22],
    [0.14, 0.22, 0.22],
  ]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), furMat);
    leg.position.set(lx, ly, lz);
    dog.add(leg);
    dogLegs.push(leg);
  }
  root.add(dog);

  return { root, guardBody, guardArmL, guardArmR, guardLegL, guardLegR, dog, dogLegs };
}

export function createRampMesh(textures: IndianRoadTextures, targetHeight: number, targetLen: number): THREE.Mesh {
  const rampGeo = new THREE.BoxGeometry(VEHICLE_WIDTH * 0.96, 0.24, Math.hypot(RAMP_LENGTH, targetHeight));
  const rampMat = new THREE.MeshStandardMaterial({ map: textures.rampStripe, roughness: 0.55 });
  const ramp = new THREE.Mesh(rampGeo, rampMat);
  ramp.rotation.x = Math.atan2(targetHeight, RAMP_LENGTH);
  ramp.position.set(0, targetHeight / 2, targetLen / 2 + RAMP_LENGTH / 2);
  ramp.receiveShadow = true;
  ramp.castShadow = true;
  return ramp;
}

// 1. Decorated "HORN OK PLEASE" Indian Highway Truck (surfable!)
export function createIndianTruckMesh(textures: IndianRoadTextures, withRamp: boolean): THREE.Group {
  const group = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({ map: textures.truckSide, roughness: 0.5 });
  const rearMat = new THREE.MeshStandardMaterial({ map: textures.truckRear, roughness: 0.45 });
  const roofMat = mat("#3d4752", 0.6, 0.25);

  const cargoLen = 9.2;
  const cargo = new THREE.Mesh(
    new THREE.BoxGeometry(VEHICLE_WIDTH, VEHICLE_HEIGHT_LARGE - 0.55, cargoLen),
    [sideMat, sideMat, roofMat, mat("#1f2937"), rearMat, sideMat],
  );
  cargo.position.set(0, VEHICLE_HEIGHT_LARGE / 2 + 0.28, 1.5);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  group.add(cargo);

  // Decorated bright orange wooden driver cab in front (-Z)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.25, 3.0), mat("#f77f00", 0.45));
  cab.position.set(0, 1.55, -4.6);
  cab.castShadow = true;
  group.add(cab);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.52, 2.1), mat("#d62828", 0.45));
  crown.position.set(0, 2.92, -4.3);
  group.add(crown);

  const garland = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 16, Math.PI), mat("#ffd60a", 0.6));
  garland.position.set(0, 2.55, -6.12);
  garland.rotation.z = Math.PI;
  group.add(garland);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 0.1), mat("#1c2836", 0.2, 0.5));
  windshield.position.set(0, 1.98, -6.08);
  group.add(windshield);

  // Wheels
  const wheelMat = mat("#141c2c", 0.8);
  for (const wz of [-4.6, 0.6, 3.8]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, VEHICLE_WIDTH + 0.1, 12), wheelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.46, wz);
    group.add(axle);
  }

  if (withRamp) {
    group.add(createRampMesh(textures, VEHICLE_HEIGHT_LARGE, VEHICLE_LENGTH_LARGE));
  }
  return group;
}

// 2. BEST / State Express Bus ("Lal Pari") — surfable!
export function createIndianBusMesh(textures: IndianRoadTextures, withRamp: boolean, moving: boolean): THREE.Group {
  const group = new THREE.Group();
  const sideMat = new THREE.MeshStandardMaterial({ map: textures.busSide, roughness: 0.45 });
  const frontMat = new THREE.MeshStandardMaterial({ map: textures.busFront, roughness: 0.4 });
  const roofMat = mat("#e5e7eb", 0.55);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(VEHICLE_WIDTH, VEHICLE_HEIGHT_LARGE - 0.35, VEHICLE_LENGTH_LARGE),
    [sideMat, sideMat, roofMat, mat("#1f2937"), frontMat, frontMat],
  );
  body.position.y = VEHICLE_HEIGHT_LARGE / 2 + 0.18;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Roof luggage rail
  const rack = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 7.2), mat("#9ca3af", 0.5, 0.5));
  rack.position.set(0, VEHICLE_HEIGHT_LARGE + 0.11, -0.5);
  group.add(rack);

  const wheelMat = mat("#141c2c", 0.8);
  for (const wz of [-4.2, 4.0]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, VEHICLE_WIDTH + 0.08, 12), wheelMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, 0.44, wz);
    group.add(axle);
  }

  if (moving) {
    const beamMat = new THREE.MeshBasicMaterial({ color: "#fff3b0", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    for (const sx of [-0.72, 0.72]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 12, 1, true), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(sx, 0.9, VEHICLE_LENGTH_LARGE / 2 + 2.6);
      group.add(cone);
    }
  }

  if (withRamp) {
    group.add(createRampMesh(textures, VEHICLE_HEIGHT_LARGE, VEHICLE_LENGTH_LARGE));
  }
  return group;
}

// 3. Iconic Yellow-Green Auto-Rickshaw (Tuk-Tuk)
export function createAutoRickshawMesh(moving: boolean): THREE.Group {
  const group = new THREE.Group();
  const greenMat = mat("#1b7a3d", 0.45);
  const yellowMat = mat("#ffd60a", 0.4);
  const blackMat = mat("#141c2c", 0.65);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.85, 3.2), greenMat);
  lower.position.y = 0.7;
  lower.castShadow = true;
  group.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 2.75), yellowMat);
  upper.position.set(0, 1.38, -0.08);
  upper.castShadow = true;
  group.add(upper);

  // Curved black canvas canopy roof
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.98, 2.85, 12, 1, false, 0, Math.PI), blackMat);
  canopy.rotation.z = Math.PI / 2;
  canopy.rotation.y = Math.PI / 2;
  canopy.scale.set(1, 0.34, 1);
  canopy.position.set(0, 1.72, -0.08);
  group.add(canopy);

  // Windshield facing +Z
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.56, 0.08), mat("#243b53", 0.15, 0.6));
  glass.position.set(0, 1.36, 1.31);
  group.add(glass);

  // Iconic single front headlight
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: moving ? "#fff9c4" : "#fde047" }));
  bulb.position.set(0, 0.76, 1.62);
  group.add(bulb);

  // 3 Wheels (2 rear, 1 front!)
  for (const [wx, wz] of [[-0.86, -1.0], [0.86, -1.0], [0, 1.35]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10), blackMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.32, wz);
    group.add(w);
  }
  return group;
}

// 4. Classic Kolkata Yellow Ambassador / Kaali-Peeli Taxi
export function createTaxiMesh(): THREE.Group {
  const group = new THREE.Group();
  const yellow = mat("#f5b700", 0.38, 0.18);
  const dark = mat("#141c2c", 0.55);

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.78, VEHICLE_LENGTH_SMALL), yellow);
  lower.position.y = 0.72;
  lower.castShadow = true;
  group.add(lower);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.68, 2.75), yellow);
  cabin.position.set(0, 1.4, -0.15);
  cabin.castShadow = true;
  group.add(cabin);

  // Black Kolkata stripe / Kaali-Peeli vibe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.14, VEHICLE_LENGTH_SMALL + 0.02), dark);
  stripe.position.y = 0.92;
  group.add(stripe);

  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.28), mat("#ffffff", 0.4));
  sign.position.set(0, 1.85, -0.15);
  group.add(sign);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 2.45), mat("#1e293b", 0.2, 0.5));
  glass.position.set(0, 1.4, -0.15);
  group.add(glass);

  for (const [wx, wz] of [[-1.02, -1.65], [1.02, -1.65], [-1.02, 1.65], [1.02, 1.65]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10), dark);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.36, wz);
    group.add(w);
  }
  return group;
}

export function createPoliceBarrierMesh(textures: IndianRoadTextures, kind: "low" | "high" | "double"): THREE.Group {
  const group = new THREE.Group();
  const signMat = new THREE.MeshStandardMaterial({ map: textures.policeBarrier, roughness: 0.45 });
  const frameMat = mat("#ffd60a", 0.5);

  const postH = kind === "low" ? 1.38 : 3.2;
  for (const sx of [-1.12, 1.12]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, postH, 8), frameMat);
    post.position.set(sx, postH / 2, 0);
    post.castShadow = true;
    group.add(post);

    // Classic orange traffic cone beside barrier base
    if (kind === "low") {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 10), mat("#ff5400", 0.5));
      cone.position.set(sx * 1.25, 0.24, 0.2);
      group.add(cone);
    }
  }

  if (kind === "low") {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.88, 0.16), signMat);
    board.position.y = 0.82;
    board.castShadow = true;
    group.add(board);
  } else if (kind === "high") {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.25, 0.22), signMat);
    board.position.y = 2.08;
    board.castShadow = true;
    group.add(board);
  } else {
    const low = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.9, 0.2), signMat);
    low.position.y = 0.7;
    const high = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.2, 0.22), signMat);
    high.position.y = 2.35;
    low.castShadow = true;
    high.castShadow = true;
    group.add(low, high);
  }

  return group;
}

export function createRupeeCoinMesh(): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.44, 0.44, 0.13, 18);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: "#ffd60a",
      emissive: "#ff9f1c",
      emissiveIntensity: 0.34,
      roughness: 0.22,
      metalness: 0.85,
    }),
  );
  return mesh;
}

export function createPowerUpMesh(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();
  const colors: Record<PowerUpType, string> = {
    magnet: "#ff3366",
    jetpack: "#ff6b35",
    sneakers: "#38bdf8",
    multiplier: "#ffd60a",
    hoverboard: "#2ec4b6",
  };
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({ color: colors[type], transparent: true, opacity: 0.78 }),
  );
  group.add(ring);

  if (type === "multiplier") {
    // Cutting Chai Cup = 2× Masala Boost!
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.56, 12), mat("#fff3d6", 0.3));
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.32, 12), mat("#c97a2b", 0.35));
    tea.position.y = 0.06;
    group.add(cup, tea);
  } else if (type === "jetpack") {
    // Diwali Rocket!
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.68, 12), mat("#e63946", 0.3));
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 12), mat("#ffd60a", 0.25));
    nose.position.y = 0.48;
    group.add(body, nose);
  } else if (type === "magnet") {
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 18, Math.PI), mat("#e63946", 0.35));
    u.rotation.z = Math.PI;
    group.add(u);
  } else if (type === "sneakers") {
    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 6, 10), mat("#0ea5e9", 0.35));
    shoe.rotation.x = Math.PI / 2;
    group.add(shoe);
  } else {
    const board = new THREE.Mesh(roundedDeckGeo(0.46, 0.9, 0.08), mat("#2ec4b6", 0.25));
    board.rotation.x = 0.38;
    group.add(board);
  }
  return group;
}

export function createRoadCheckpointArch(cp: RoadCheckpoint): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = mat("#1f2937", 0.55, 0.5);
  const accentMat = new THREE.MeshStandardMaterial({
    color: cp.color,
    emissive: cp.color,
    emissiveIntensity: 0.45,
  });

  for (const sx of [-6.1, 6.1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, 9.2, 0.72), pillarMat);
    col.position.set(sx, 4.6, 0);
    group.add(col);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 7.6, 0.8), accentMat);
    strip.position.set(sx, 4.3, 0);
    group.add(strip);
  }

  const bannerTex = createRoadArchTexture(cp.code, cp.label, cp.sublabel, cp.color);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissive: cp.color,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.32,
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(11.8, 3.0, 0.55), [
    pillarMat,
    pillarMat,
    pillarMat,
    pillarMat,
    bannerMat,
    bannerMat,
  ]);
  sign.position.y = 8.45;
  group.add(sign);

  const line = new THREE.Mesh(
    new THREE.BoxGeometry(11.2, 0.06, 0.35),
    new THREE.MeshBasicMaterial({ color: cp.color, transparent: true, opacity: 0.7 }),
  );
  line.position.y = 0.05;
  group.add(line);
  return group;
}

export const CHUNK_LENGTH = 36;

export function createRoadChunk(textures: IndianRoadTextures, chunkIndex: number, nightMode: boolean): THREE.Group {
  const group = new THREE.Group();
  const roadWidth = LANE_WIDTH * 3 + 2.4;

  // Sun-baked Indian asphalt highway!
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(roadWidth, CHUNK_LENGTH),
    new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: 0.92 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  group.add(road);

  // Classic black-and-yellow painted curbs + footpaths + vibrant Indian bazaar shops
  const curbMat = new THREE.MeshStandardMaterial({ map: textures.curb, roughness: 0.75 });
  const pathMat = mat("#c8beb0", 0.88);
  for (const side of [-1, 1] as const) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, CHUNK_LENGTH), curbMat);
    curb.position.set(side * (roadWidth / 2 + 0.32), 0.21, 0);
    group.add(curb);

    const path = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.38, CHUNK_LENGTH), pathMat);
    path.position.set(side * (roadWidth / 2 + 2.65), 0.19, 0);
    path.receiveShadow = true;
    group.add(path);

    // Colorful Indian street shop storefront! (Sign only on road-facing face)
    const wallSide = mat("#e8d5b7", 0.85);
    const shopTex = textures.shopFronts[(chunkIndex + (side > 0 ? 1 : 0)) % textures.shopFronts.length];
    const shopFace = new THREE.MeshStandardMaterial({ map: shopTex, roughness: 0.8 });
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 4.8, CHUNK_LENGTH * 0.46),
      side < 0 ? [shopFace, wallSide, wallSide, wallSide, wallSide, wallSide] : [wallSide, shopFace, wallSide, wallSide, wallSide, wallSide],
    );
    shop.position.set(side * (roadWidth / 2 + 5.3), 2.4, -7);
    group.add(shop);

    const shop2Tex = textures.shopFronts[(chunkIndex + (side > 0 ? 2 : 3)) % textures.shopFronts.length];
    const shop2Face = new THREE.MeshStandardMaterial({ map: shop2Tex, roughness: 0.8 });
    const shop2 = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 4.8, CHUNK_LENGTH * 0.46),
      side < 0 ? [shop2Face, wallSide, wallSide, wallSide, wallSide, wallSide] : [wallSide, shop2Face, wallSide, wallSide, wallSide, wallSide],
    );
    shop2.position.set(side * (roadWidth / 2 + 5.3), 2.4, 10.5);
    group.add(shop2);

    // Electric utility street lamp pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.2, 8), mat("#2f3640", 0.5, 0.5));
    pole.position.set(side * (roadWidth / 2 + 1.0), 3.1, 0);
    group.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({ color: nightMode ? "#ffd60a" : "#fff9db" }),
    );
    bulb.position.set(side * (roadWidth / 2 + 0.3), 6.2, 0);
    group.add(bulb);
  }

  // Overhead festive Indian bunting/toran flags elevated cleanly above chase camera
  const wireZ = -CHUNK_LENGTH * 0.25;
  const wire = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 1.8, 0.06, 0.06), mat("#1f2937"));
  wire.position.set(0, 7.65, wireZ);
  group.add(wire);

  const flagColors = ["#ff9933", "#ffd60a", "#22c55e", "#e6396b", "#00b4d8"];
  for (let i = -5; i <= 5; i++) {
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.38, 3),
      mat(flagColors[Math.abs(i + chunkIndex) % flagColors.length], 0.55),
    );
    flag.rotation.z = Math.PI;
    flag.position.set(i * 1.05, 7.42 - Math.cos(i * 0.25) * 0.16, wireZ);
    group.add(flag);
  }

  // Funny Indian roadside billboards (positioned cleanly in front of buildings)
  if (chunkIndex % 2 === 0) {
    const side = chunkIndex % 4 === 0 ? -1 : 1;
    const tex = textures.billboards[(chunkIndex / 2) % textures.billboards.length];
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.55, 0.24),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
    );
    board.position.set(side * (roadWidth / 2 + 3.4), 6.9, 4);
    board.rotation.y = -side * Math.PI * 0.32;
    group.add(board);
  }

  // Warm Indian skyline buildings
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 2; i++) {
      const h = 11 + ((chunkIndex * 7 + i * 9 + (side > 0 ? 4 : 0)) % 15);
      const w = 7 + ((chunkIndex * 3 + i * 4) % 5);
      const facade = nightMode
        ? textures.buildingNight
        : (chunkIndex + i) % 2 === 0
          ? textures.buildingDayA
          : textures.buildingDayB;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 12),
        new THREE.MeshStandardMaterial({ map: facade, roughness: 0.8 }),
      );
      bldg.position.set(side * (roadWidth / 2 + 11.2 + i * 4.2), h / 2 - 0.5, -8 + i * 17);
      group.add(bldg);
    }
  }

  // Gulmohar / Neem trees peeking beside bazaar
  if (chunkIndex % 2 === 1) {
    const side = chunkIndex % 4 === 1 ? -1 : 1;
    const isGulmohar = chunkIndex % 3 === 0;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.6, 8), mat("#6c4a2e"));
    trunk.position.set(side * (roadWidth / 2 + 6.4), 2.1, 12);
    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.9, 0),
      mat(nightMode ? "#1b4332" : isGulmohar ? "#ff5400" : "#2d6a4f", 0.72),
    );
    canopy.position.set(side * (roadWidth / 2 + 6.4), 5.0, 12);
    group.add(trunk, canopy);
  }

  return group;
}

export { VEHICLE_HEIGHT_AUTO, VEHICLE_HEIGHT_LARGE };
