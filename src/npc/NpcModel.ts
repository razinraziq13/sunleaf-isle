import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { NpcId } from '../types';

export class NpcModel {
  public readonly group = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();
  private walkPhase = 0;
  private idlePhase = Math.random() * Math.PI * 2;
  private waving = false;
  private sitting = false;

  public setWaving(waving: boolean): void {
    this.waving = waving;
  }

  public setSitting(sitting: boolean): void {
    this.sitting = sitting;
  }

  constructor(
    npcId: NpcId | string,
    customPalette?: {
      skin: number;
      hair: number;
      shirt: number;
      outfit: number;
      shoe: number;
      hatMain: number;
      hatAccent: number;
    },
  ) {
    this.group.name = `NPC_${npcId}`;
    this.group.userData.npcId = npcId;
    groundShadow(this.group,1.06,.91);
    this.group.add(this.bodyPivot);

    const palettes: Record<string, {
      skin: number;
      hair: number;
      shirt: number;
      outfit: number;
      shoe: number;
      hatMain: number;
      hatAccent: number;
    }> = {
      milo: {
        skin: 0xf7d2b5,
        hair: 0x5c3c24,
        shirt: 0xfff3de,
        outfit: 0xc9694f, // rust-red overalls
        shoe: 0x6b4428,
        hatMain: 0xebd089,
        hatAccent: 0x6ca164,
      },
      pip: {
        skin: 0xffdfc4,
        hair: 0x7b4e2e,
        shirt: 0xfff8ec,
        outfit: 0x4f9d62, // emerald apron
        shoe: 0x62442e,
        hatMain: 0x4f9d62,
        hatAccent: 0xfff5e4,
      },
      luna: {
        skin: 0xfde2cc,
        hair: 0x3b4466,
        shirt: 0x558fb8, // teal/ocean sweater
        outfit: 0x43607f,
        shoe: 0x4f3b31,
        hatMain: 0x5696cc, // cozy blue beanie
        hatAccent: 0xffffff,
      },
    };

    const p = customPalette ?? palettes[npcId] ?? palettes.milo;
    const skinMat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.85, flatShading: true });
    const shirtMat = new THREE.MeshStandardMaterial({ color: p.shirt, roughness: 0.84, flatShading: true });
    const outfitMat = new THREE.MeshStandardMaterial({ color: p.outfit, roughness: 0.82, flatShading: true });
    const shoeMat = new THREE.MeshStandardMaterial({ color: p.shoe, roughness: 0.86 });
    const hatMat = new THREE.MeshStandardMaterial({ color: p.hatMain, roughness: 0.82, flatShading: true });
    const accentMat = new THREE.MeshStandardMaterial({ color: p.hatAccent, roughness: 0.78 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.3 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xff9eb0, roughness: 0.85 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.19, 6, 12), npcId === 'luna' ? shirtMat : outfitMat);
    torso.position.y = 0.43;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.13, 10), shirtMat);
    collar.position.y = 0.54;
    this.bodyPivot.add(collar);

    if (npcId === 'pip') {
      // Cute front apron pocket
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.05), accentMat);
      pocket.position.set(0, 0.39, 0.18);
      this.bodyPivot.add(pocket);
    }

    // Legs
    for (const [legGroup, sx] of [[this.leftLeg, -0.09], [this.rightLeg, 0.09]] as const) {
      legGroup.position.set(sx, 0.24, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.1, 4, 8), outfitMat);
      leg.position.y = -0.08;
      leg.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.085, 0.17), shoeMat);
      shoe.position.set(0, -0.175, 0.03);
      shoe.castShadow = true;
      legGroup.add(leg, shoe);
      this.bodyPivot.add(legGroup);
    }

    // Arms
    for (const [armGroup, sx] of [[this.leftArm, -0.23], [this.rightArm, 0.23]] as const) {
      armGroup.position.set(sx, 0.51, 0);
      const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 4, 8), shirtMat);
      armMesh.position.y = -0.08;
      armMesh.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 6), skinMat);
      hand.position.y = -0.17;
      armGroup.add(armMesh, hand);
      this.bodyPivot.add(armGroup);
    }

    // Chibi oversized head
    this.headGroup.position.set(0, 0.85, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.295, 16, 14), skinMat);
    head.scale.set(1.06, 0.96, 1.0);
    head.castShadow = true;
    head.receiveShadow = true;
    this.headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.02, -0.03);
    hair.rotation.x = -0.24;
    hair.castShadow = true;
    this.headGroup.add(hair);

    for (const sx of [-0.105, 0.105]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eye.scale.set(1, 1.18, 0.7);
      eye.position.set(sx, -0.01, 0.27);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), blushMat);
      blush.scale.set(1.25, 0.65, 0.4);
      blush.position.set(sx * 1.52, -0.075, 0.24);
      this.headGroup.add(eye, blush);
    }

    // Signature hats/accessories
    if (npcId === 'milo') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.05, 14), hatMat);
      brim.position.y = 0.19;
      brim.castShadow = true;
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 0.19, 12), hatMat);
      crown.position.y = 0.28;
      crown.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.272, 0.28, 0.06, 12), accentMat);
      band.position.y = 0.22;
      this.headGroup.add(brim, crown, band);
    } else if (npcId === 'pip') {
      // Green shopkeeper visor
      const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.085, 14), hatMat);
      headband.position.y = 0.13;
      headband.castShadow = true;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.24), hatMat);
      visor.position.set(0, 0.11, 0.28);
      visor.rotation.x = 0.2;
      visor.castShadow = true;
      this.headGroup.add(headband, visor);
    } else {
      // Cozy ocean-blue knit beanie + pom-pom
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.32, 0.1, 14), hatMat);
      cuff.position.y = 0.16;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.305, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hatMat);
      dome.position.y = 0.19;
      dome.castShadow = true;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 7), accentMat);
      pom.position.y = 0.49;
      pom.castShadow = true;
      this.headGroup.add(cuff, dome, pom);
    }

    this.bodyPivot.add(this.headGroup);

    // Propagate npcId on all child meshes so raycasting finds the NPC reliably
    this.group.traverse((obj) => {
      obj.userData.npcId = npcId;
    });
  }

  public update(dt: number, isMoving: boolean): void {
    this.idlePhase += dt * 2.5;
    if (isMoving) {
      this.walkPhase += dt * 8.6;
      const s = Math.sin(this.walkPhase);
      this.bodyPivot.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.06;
      this.leftLeg.rotation.x = s * 0.55;
      this.rightLeg.rotation.x = -s * 0.55;
      this.leftArm.rotation.x = -s * 0.45;
      this.rightArm.rotation.x = s * 0.45;
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, Math.min(1, dt * 10));
      this.headGroup.rotation.z = s * 0.04;
    } else if (this.sitting) {
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, -0.1, Math.min(1, dt * 8));
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -1.25, Math.min(1, dt * 8));
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -1.25, Math.min(1, dt * 8));
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.25, Math.min(1, dt * 8));
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.25, Math.min(1, dt * 8));
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, Math.min(1, dt * 8));
      this.headGroup.rotation.z = Math.sin(this.idlePhase * 0.7) * 0.03;
    } else {
      this.bodyPivot.position.y = Math.sin(this.idlePhase) * 0.018;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, Math.min(1, dt * 10));
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, Math.min(1, dt * 10));
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0, Math.min(1, dt * 10));
      if (this.waving) {
        this.rightArm.rotation.z = -2.45 + Math.sin(this.idlePhase * 4.2) * 0.35;
        this.rightArm.rotation.x = -0.2;
      } else {
        this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, Math.min(1, dt * 10));
        this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, 0, Math.min(1, dt * 10));
      }
      this.headGroup.rotation.z = THREE.MathUtils.lerp(this.headGroup.rotation.z, 0, Math.min(1, dt * 10));
    }
  }
}
