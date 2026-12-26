import { groundShadow } from '../world/ProceduralTextures';
import * as THREE from 'three';
import type { HairStyle, HatId, PlayerAppearance, ToolId } from '../types';

export class PlayerModel {
  public readonly group = new THREE.Group();
  private readonly bodyPivot = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();
  private readonly toolHolder = new THREE.Group();
  private readonly toolMeshes = new Map<ToolId, THREE.Group>();
  private readonly hatMeshes = new Map<HatId, THREE.Group>();
  private readonly hairStyleMeshes = new Map<HairStyle, THREE.Group>();
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly hairMat: THREE.MeshStandardMaterial;
  private readonly shirtMat: THREE.MeshStandardMaterial;
  private readonly overallMat: THREE.MeshStandardMaterial;
  private readonly rodTipAnchor = new THREE.Object3D();

  private walkPhase = 0;
  private idlePhase = 0;
  private swingTimer = 0;
  private waveTimer = 0;
  private celebrateTimer = 0;
  private activeTool: ToolId = 'hoe';
  private sitting = false;

  public triggerWave(): void {
    this.waveTimer = 1.1;
  }

  public triggerCelebrate(): void {
    this.celebrateTimer = 0.55;
    this.waveTimer = 0.9;
  }

  public setSitting(sitting: boolean): void {
    this.sitting = sitting;
  }

  constructor() {
    this.group.name = 'PlayerModel';
    groundShadow(this.group,1.06,.91);
    this.group.add(this.bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffdfc4, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.85, flatShading: true });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.85 });
    const overallMat = new THREE.MeshStandardMaterial({ color: 0x6ea6d4, roughness: 0.82, flatShading: true });
    this.skinMat = skinMat;
    this.hairMat = hairMat;
    this.shirtMat = shirtMat;
    this.overallMat = overallMat;
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xf1d28a, roughness: 0.85, flatShading: true });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe87d6d, roughness: 0.78 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x7c4f31, roughness: 0.85 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.3 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xff9eb0, roughness: 0.85 });

    // Capsule torso / overalls
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.2, 6, 12), overallMat);
    torso.position.y = 0.44;
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    // Cozy cream shirt collar peek
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 10), shirtMat);
    collar.position.y = 0.56;
    this.bodyPivot.add(collar);

    // Legs
    for (const [legGroup, sx] of [[this.leftLeg, -0.095], [this.rightLeg, 0.095]] as const) {
      legGroup.position.set(sx, 0.24, 0);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.1, 4, 8), overallMat);
      leg.position.y = -0.08;
      leg.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.18), shoeMat);
      shoe.position.set(0, -0.18, 0.03);
      shoe.castShadow = true;
      legGroup.add(leg, shoe);
      this.bodyPivot.add(legGroup);
    }

    // Arms
    this.leftArm.position.set(-0.24, 0.52, 0);
    const lArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 4, 8), shirtMat);
    lArmMesh.position.y = -0.08;
    lArmMesh.castShadow = true;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), skinMat);
    lHand.position.y = -0.18;
    this.leftArm.add(lArmMesh, lHand);
    this.bodyPivot.add(this.leftArm);

    this.rightArm.position.set(0.24, 0.52, 0);
    const rArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 4, 8), shirtMat);
    rArmMesh.position.y = -0.08;
    rArmMesh.castShadow = true;
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), skinMat);
    rHand.position.y = -0.18;
    this.toolHolder.position.set(0, -0.18, 0.06);
    this.rightArm.add(rArmMesh, rHand, this.toolHolder);
    this.bodyPivot.add(this.rightArm);

    // Oversized chibi head (+Z is forward!)
    this.headGroup.position.set(0, 0.88, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), skinMat);
    head.scale.set(1.06, 0.96, 1.0);
    head.castShadow = true;
    head.receiveShadow = true;
    this.headGroup.add(head);

    // 4 Hair styles (short, bob, ponytail, curly)
    const hairCapGeo = new THREE.SphereGeometry(0.315, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const shortHair = new THREE.Group();
    const shortCap = new THREE.Mesh(hairCapGeo, hairMat);
    shortCap.position.set(0, 0.02, -0.03);
    shortCap.rotation.x = -0.25;
    shortCap.castShadow = true;
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.12), hairMat);
    bangs.position.set(0, 0.19, 0.22);
    bangs.rotation.x = 0.25;
    shortHair.add(shortCap, bangs);
    this.hairStyleMeshes.set('short', shortHair);

    const bobHair = new THREE.Group();
    const bobCap = shortCap.clone();
    const bobBack = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.34, 12), hairMat);
    bobBack.position.set(0, -0.05, -0.09);
    bobBack.castShadow = true;
    for (const sx of [-0.26, 0.26]) {
      const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.2, 4, 8), hairMat);
      side.position.set(sx, -0.05, 0.02);
      bobHair.add(side);
    }
    bobHair.add(bobCap, bobBack);
    this.hairStyleMeshes.set('bob', bobHair);

    const ponytailHair = new THREE.Group();
    const ptCap = shortCap.clone();
    const ptBand = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 6, 10), ribbonMat);
    ptBand.position.set(0, 0.12, -0.3);
    ptBand.rotation.x = Math.PI / 2 - 0.35;
    const ptTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.24, 5, 8), hairMat);
    ptTail.position.set(0, -0.04, -0.38);
    ptTail.rotation.x = 0.35;
    ptTail.castShadow = true;
    ponytailHair.add(ptCap, ptBand, ptTail);
    this.hairStyleMeshes.set('ponytail', ponytailHair);

    const curlyHair = new THREE.Group();
    const cuCap = shortCap.clone();
    curlyHair.add(cuCap);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), hairMat);
      puff.position.set(Math.cos(a) * 0.26, 0.08 + (i % 2) * 0.07, Math.sin(a) * 0.26 - 0.04);
      puff.castShadow = true;
      curlyHair.add(puff);
    }
    const topPuff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), hairMat);
    topPuff.position.set(0, 0.28, -0.02);
    curlyHair.add(topPuff);
    this.hairStyleMeshes.set('curly', curlyHair);

    for (const [style, hg] of this.hairStyleMeshes.entries()) {
      hg.visible = style === 'short';
      this.headGroup.add(hg);
    }

    // Dot eyes & rosy blush cheeks
    for (const sx of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), eyeMat);
      eye.scale.set(1, 1.18, 0.7);
      eye.position.set(sx, -0.01, 0.285);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), blushMat);
      blush.scale.set(1.25, 0.65, 0.4);
      blush.position.set(sx * 1.55, -0.08, 0.255);
      this.headGroup.add(eye, blush);
    }

    // 7 Interchangeable 3D Hats
    // 1. Sun Hat (starter)
    const sunHat = new THREE.Group();
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.05, 16), hatMat);
    brim.position.y = 0.2;
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.2, 12), hatMat);
    crown.position.y = 0.3;
    crown.castShadow = true;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.06, 12), ribbonMat);
    ribbon.position.y = 0.24;
    sunHat.add(brim, crown, ribbon);
    this.hatMeshes.set('sunHat', sunHat);

    // 2. Straw Hat (starter)
    const strawHat = new THREE.Group();
    const sMat = new THREE.MeshStandardMaterial({ color: 0xe6be6a, roughness: 0.9, flatShading: true });
    const sBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.045, 14), sMat);
    sBrim.position.y = 0.2;
    const sCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 10), sMat);
    sCrown.position.y = 0.32;
    const sBand = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.055, 10), new THREE.MeshStandardMaterial({ color: 0x4f9450 }));
    sBand.position.y = 0.24;
    strawHat.add(sBrim, sCrown, sBand);
    this.hatMeshes.set('strawHat', strawHat);

    // 3. Frog Hood (starter)
    const frogHood = new THREE.Group();
    const fMat = new THREE.MeshStandardMaterial({ color: 0x62b85c, roughness: 0.8, flatShading: true });
    const fDome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), fMat);
    fDome.position.y = 0.08;
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const sx of [-0.17, 0.17]) {
      const bump = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), fMat);
      bump.position.set(sx, 0.33, 0.1);
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), whiteMat);
      ew.position.set(sx, 0.34, 0.17);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), eyeMat);
      ep.position.set(sx, 0.34, 0.215);
      frogHood.add(bump, ew, ep);
    }
    frogHood.add(fDome);
    this.hatMeshes.set('frogHood', frogHood);

    // 4. Flower Crown (Spring Blossom Fair reward)
    const flowerCrown = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 6, 14), new THREE.MeshStandardMaterial({ color: 0x5c9e4f }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.24;
    flowerCrown.add(ring);
    const fCols = [0xff9eb5, 0xffe066, 0xffffff, 0xc3b1f0, 0xff9eb5, 0xffe066];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshStandardMaterial({ color: fCols[i], emissive: fCols[i], emissiveIntensity: 0.2 }));
      fl.position.set(Math.cos(a) * 0.3, 0.26, Math.sin(a) * 0.3);
      flowerCrown.add(fl);
    }
    this.hatMeshes.set('flowerCrown', flowerCrown);

    // 5. Explorer Hat (Summer Beach Luau reward)
    const explorerHat = new THREE.Group();
    const eMat = new THREE.MeshStandardMaterial({ color: 0xb08a5d, roughness: 0.85, flatShading: true });
    const eBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.05, 12), eMat);
    eBrim.position.y = 0.21;
    const eTop = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.29, 0.24, 10), eMat);
    eTop.position.y = 0.32;
    const eBand = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x3b73b9 }));
    eBand.position.y = 0.24;
    explorerHat.add(eBrim, eTop, eBand);
    this.hatMeshes.set('explorerHat', explorerHat);

    // 6. Pumpkin Beret (Autumn Harvest Market reward)
    const pumpkinBeret = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: 0xf28c38, roughness: 0.8, flatShading: true });
    const pTop = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 7), pMat);
    pTop.scale.set(1.12, 0.45, 1.12);
    pTop.position.y = 0.26;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.14, 5), new THREE.MeshStandardMaterial({ color: 0x4f7c3c }));
    stem.position.y = 0.42;
    pumpkinBeret.add(pTop, stem);
    this.hatMeshes.set('pumpkinBeret', pumpkinBeret);

    // 7. Cozy Beanie (Winter Starlight Night reward)
    const cozyBeanie = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: 0xc94a4a, roughness: 0.92, flatShading: true });
    const bDome = new THREE.Mesh(new THREE.SphereGeometry(0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), bMat);
    bDome.position.y = 0.13;
    const bCuff = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.065, 6, 14), whiteMat);
    bCuff.rotation.x = Math.PI / 2;
    bCuff.position.y = 0.18;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), whiteMat);
    pom.position.y = 0.47;
    cozyBeanie.add(bDome, bCuff, pom);
    this.hatMeshes.set('cozyBeanie', cozyBeanie);

    // 8. Sailor Cap (Captain Koko's Merchant Boat)
    const sailorCap = new THREE.Group();
    const sailorTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.16, 12), whiteMat);
    sailorTop.position.y = 0.28;
    const sailorBand = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x244675 }));
    sailorBand.position.y = 0.21;
    const sailorVisor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.2), new THREE.MeshStandardMaterial({ color: 0x1d3557 }));
    sailorVisor.position.set(0, 0.18, 0.24);
    const sailorBadge = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshStandardMaterial({ color: 0xf7c948 }));
    sailorBadge.position.set(0, 0.29, 0.31);
    sailorCap.add(sailorTop, sailorBand, sailorVisor, sailorBadge);
    this.hatMeshes.set('sailorCap', sailorCap);

    // 9. Royal Crown (Merchant Boat exclusive)
    const royalCrown = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcf40, metalness: 0.65, roughness: 0.25 });
    const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.14, 12), goldMat);
    cBand.position.y = 0.27;
    royalCrown.add(cBand);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 4), goldMat);
      spike.position.set(Math.cos(a) * 0.23, 0.4, Math.sin(a) * 0.23);
      royalCrown.add(spike);
    }
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshStandardMaterial({ color: 0xd93b4b, emissive: 0x801824, emissiveIntensity: 0.5 }));
    ruby.position.set(0, 0.28, 0.28);
    royalCrown.add(ruby);
    this.hatMeshes.set('royalCrown', royalCrown);

    // 10. Mushroom Hat (Merchant Boat exclusive)
    const mushroomHat = new THREE.Group();
    const mCapMat = new THREE.MeshStandardMaterial({ color: 0xd94841, roughness: 0.68, flatShading: true });
    const mCap = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), mCapMat);
    mCap.scale.set(1.06, 0.72, 1.06);
    mCap.position.y = 0.18;
    mushroomHat.add(mCap);
    for (const [sx, sy, sz] of [[0, 0.44, 0.22], [-0.24, 0.34, 0.14], [0.24, 0.34, 0.14], [-0.14, 0.36, -0.22], [0.16, 0.36, -0.2]] as const) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), whiteMat);
      spot.position.set(sx, sy, sz);
      mushroomHat.add(spot);
    }
    this.hatMeshes.set('mushroomHat', mushroomHat);

    for (const [id, hm] of this.hatMeshes.entries()) {
      hm.visible = id === 'sunHat';
      this.headGroup.add(hm);
    }

    this.bodyPivot.add(this.headGroup);

    this.buildToolMeshes();
    this.setTool('hoe');
  }

  private buildToolMeshes(): void {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.86, flatShading: true });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xbac4cf, roughness: 0.38, metalness: 0.55 });

    // Hoe
    const hoe = new THREE.Group();
    const hHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.52, 6), woodMat);
    hHandle.rotation.x = Math.PI / 2 - 0.35;
    hHandle.position.set(0, 0.06, 0.16);
    const hBlade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.12), metalMat);
    hBlade.position.set(0, 0.12, 0.42);
    hBlade.rotation.x = 0.4;
    hoe.add(hHandle, hBlade);
    this.toolMeshes.set('hoe', hoe);

    // Watering Can
    const can = new THREE.Group();
    const canMat = new THREE.MeshStandardMaterial({ color: 0x6ec3de, roughness: 0.42, metalness: 0.18, flatShading: true });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 8), canMat);
    canBody.position.set(0, -0.02, 0.14);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.04, 0.2, 6), canMat);
    spout.rotation.x = Math.PI / 2 - 0.45;
    spout.position.set(0, 0.03, 0.28);
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.03, 0.04, 8), metalMat);
    rose.rotation.x = Math.PI / 2 - 0.45;
    rose.position.set(0, 0.07, 0.37);
    can.add(canBody, spout, rose);
    this.toolMeshes.set('water', can);

    // Seed Pouch
    const pouch = new THREE.Group();
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xead4ab, roughness: 0.9, flatShading: true });
    const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), bagMat);
    bag.scale.set(0.95, 1.15, 0.72);
    bag.position.set(0, 0, 0.1);
    const label = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x9b66b8, roughness: 0.6 }),
    );
    label.position.set(0, 0, 0.16);
    pouch.add(bag, label);
    this.toolMeshes.set('seeds', pouch);

    // Hand (empty)
    const hand = new THREE.Group();
    this.toolMeshes.set('hand', hand);

    // Decor Hammer
    const hammer = new THREE.Group();
    const mHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.38, 6), woodMat);
    mHandle.rotation.x = Math.PI / 2 - 0.5;
    mHandle.position.set(0, 0.08, 0.12);
    const mHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.75, flatShading: true }),
    );
    mHead.rotation.z = Math.PI / 2;
    mHead.position.set(0, 0.18, 0.28);
    hammer.add(mHandle, mHead);
    this.toolMeshes.set('decor', hammer);

    // Fishing Rod
    const rod = new THREE.Group();
    const rodMat = new THREE.MeshStandardMaterial({ color: 0xb9824e, roughness: 0.8, flatShading: true });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2a, roughness: 0.9 });
    const rodShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.028, 1.25, 6), rodMat);
    rodShaft.rotation.x = Math.PI / 2 - 0.52;
    rodShaft.position.set(0, 0.32, 0.54);
    rodShaft.castShadow = true;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 6), gripMat);
    grip.rotation.x = Math.PI / 2 - 0.52;
    grip.position.set(0, 0.08, 0.12);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 8), metalMat);
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0.035, 0.12, 0.22);
    this.rodTipAnchor.position.set(0, 0.62, 1.08);
    rod.add(rodShaft, grip, reel, this.rodTipAnchor);
    this.toolMeshes.set('rod', rod);

    for (const m of this.toolMeshes.values()) {
      m.visible = false;
      this.toolHolder.add(m);
    }
  }

  public applyAppearance(app: PlayerAppearance): void {
    if (app.skinTone) this.skinMat.color.set(app.skinTone);
    this.hairMat.color.set(app.hairColor);
    this.shirtMat.color.set(app.shirtColor);
    this.overallMat.color.set(app.pantsColor);
    const style: HairStyle = app.hairStyle ?? 'short';
    for (const [id, hg] of this.hairStyleMeshes.entries()) {
      hg.visible = id === style;
    }
    for (const [id, hm] of this.hatMeshes.entries()) {
      hm.visible = app.hat !== 'none' && id === app.hat;
    }
  }

  public getRodTipWorldPos(): THREE.Vector3 {
    const v = new THREE.Vector3();
    this.rodTipAnchor.getWorldPosition(v);
    return v;
  }

  public setTool(tool: ToolId): void {
    if (this.activeTool === tool && this.toolMeshes.get(tool)?.visible) return;
    this.activeTool = tool;
    for (const [id, mesh] of this.toolMeshes.entries()) {
      mesh.visible = id === tool;
    }
  }

  public triggerSwing(): void {
    this.swingTimer = 0.28;
  }

  public update(dt: number, isMoving: boolean, isSprinting = false): void {
    this.idlePhase += dt * 2.6;

    if (this.sitting) {
      this.bodyPivot.position.y = THREE.MathUtils.lerp(this.bodyPivot.position.y, -0.09, Math.min(1, dt * 10));
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, -1.25, Math.min(1, dt * 10));
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -1.25, Math.min(1, dt * 10));
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.25, Math.min(1, dt * 10));
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.25, Math.min(1, dt * 10));
      this.headGroup.rotation.z = Math.sin(this.idlePhase * 0.6) * 0.02;
    } else if (isMoving) {
      this.walkPhase += dt * (isSprinting ? 17.5 : 11.5);
      const stride = Math.sin(this.walkPhase);
      const bob = Math.abs(Math.cos(this.walkPhase)) * (isSprinting ? 0.115 : 0.075);
      this.bodyPivot.position.y = bob;
      this.leftLeg.rotation.x = stride * (isSprinting ? 0.85 : 0.65);
      this.rightLeg.rotation.x = -stride * (isSprinting ? 0.85 : 0.65);
      this.leftArm.rotation.x = -stride * (isSprinting ? 0.72 : 0.55);
      if (this.swingTimer <= 0) {
        this.rightArm.rotation.x = stride * 0.4;
      }
      this.headGroup.rotation.z = Math.sin(this.walkPhase) * 0.05;
    } else {
      const breathe = Math.sin(this.idlePhase) * 0.015;
      this.bodyPivot.position.y = breathe;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, Math.min(1, dt * 12));
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, Math.min(1, dt * 12));
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0, Math.min(1, dt * 12));
      if (this.swingTimer <= 0) {
        this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.18, Math.min(1, dt * 12));
      }
      this.headGroup.rotation.z = THREE.MathUtils.lerp(this.headGroup.rotation.z, 0, Math.min(1, dt * 10));
    }

    // Friendly wave animation (Smart Context button!)
    if (this.waveTimer > 0) {
      this.waveTimer = Math.max(0, this.waveTimer - dt);
      const waveSwing = Math.sin(this.waveTimer * 18) * 0.45;
      this.rightArm.rotation.z = 2.45 + waveSwing;
      this.rightArm.rotation.x = -0.35;
    } else {
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, Math.min(1, dt * 12));
    }

    // Happy hop celebrate (Character Creator & Wardrobe!)
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const t = 1 - this.celebrateTimer / 0.55;
      this.bodyPivot.position.y += Math.sin(t * Math.PI) * 0.28;
    }

    // Tool-swing squash-and-stretch
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = 1 - this.swingTimer / 0.28;
      const swing = Math.sin(t * Math.PI);
      this.rightArm.rotation.x = -1.65 * swing + 0.35 * (1 - swing);
      const sxz = 1 + Math.sin(t * Math.PI * 2) * 0.09;
      const sy = 1 - Math.sin(t * Math.PI * 2) * 0.1;
      this.bodyPivot.scale.set(sxz, sy, sxz);
    } else {
      this.bodyPivot.scale.set(
        THREE.MathUtils.lerp(this.bodyPivot.scale.x, 1, Math.min(1, dt * 16)),
        THREE.MathUtils.lerp(this.bodyPivot.scale.y, 1, Math.min(1, dt * 16)),
        THREE.MathUtils.lerp(this.bodyPivot.scale.z, 1, Math.min(1, dt * 16)),
      );
    }
  }
}
