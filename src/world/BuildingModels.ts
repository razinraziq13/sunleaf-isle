import { texture } from './ProceduralTextures';
import * as THREE from 'three';
import type { GridCoord } from '../types';
import type { TerrainGrid } from './TerrainGrid';

export function buildTent(terrain: TerrainGrid, anchor: GridCoord) {
  const tent = new THREE.Group();
  tent.name = 'StarterTent';
  const w0 = terrain.gridToWorld(anchor.gx, anchor.gz);
  const w1 = terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
  const cx = (w0.wx + w1.wx) / 2;
  const cz = (w0.wz + w1.wz) / 2;
  const baseY = terrain.getSurfaceY(anchor.gx, anchor.gz);
  tent.position.set(cx, baseY, cz);

  const fabricMat = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.85, flatShading: true });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xe6846d, roughness: 0.82, flatShading: true });
  const woodMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7c5033, roughness: 0.9, flatShading: true });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.95 });
  const matMat = new THREE.MeshStandardMaterial({ color: 0x89ba7a, roughness: 0.92, flatShading: true });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 1.85), woodMat);
  deck.position.y = 0.05;
  deck.receiveShadow = true;
  deck.castShadow = true;
  tent.add(deck);

  // Symmetric A-frame tent aligned with south entrance (+Z)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.88, 0);
  roofShape.lineTo(0.88, 0);
  roofShape.lineTo(0, 1.38);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 1.56, bevelEnabled: false });
  roofGeo.translate(0, 0, -0.78);
  const body = new THREE.Mesh(roofGeo, fabricMat);
  body.position.set(0, 0.08, -0.02);
  body.castShadow = true;
  body.receiveShadow = true;
  tent.add(body);

  const stripeGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.44, bevelEnabled: false });
  stripeGeo.translate(0, 0, -0.22);
  const stripe = new THREE.Mesh(stripeGeo, coralMat);
  stripe.scale.set(1.02, 1.02, 1.0);
  stripe.position.set(0, 0.08, -0.02);
  stripe.castShadow = true;
  tent.add(stripe);

  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.34, 0);
  doorShape.lineTo(0.34, 0);
  doorShape.lineTo(0, 0.72);
  doorShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.06, bevelEnabled: false });
  const door = new THREE.Mesh(doorGeo, interiorMat);
  door.position.set(0, 0.08, 0.74);
  tent.add(door);

  for (const side of [-1, 1]) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.06), coralMat);
    flap.position.set(side * 0.32, 0.36, 0.8);
    flap.rotation.z = side * -0.44;
    flap.castShadow = true;
    tent.add(flap);
  }

  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.72, 6), woodMat);
  ridgeBeam.rotation.x = Math.PI / 2;
  ridgeBeam.position.set(0, 1.46, -0.02);
  ridgeBeam.castShadow = true;
  tent.add(ridgeBeam);

  const frontPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.42, 6), woodMat);
  frontPole.position.set(0, 0.76, 0.78);
  frontPole.castShadow = true;
  tent.add(frontPole);

  const welcomeMat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.4), matMat);
  welcomeMat.position.set(0, 0.04, 1.02);
  welcomeMat.receiveShadow = true;
  tent.add(welcomeMat);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.15, 6), woodMat);
  post.position.set(0.72, 0.58, 0.95);
  post.castShadow = true;
  tent.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), woodMat);
  arm.position.set(0.84, 1.12, 0.95);
  tent.add(arm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe8a6,
    emissive: 0xffb347,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), bulbMat);
  lantern.position.set(0.96, 0.96, 0.95);
  tent.add(lantern);

  const lanternLight = new THREE.PointLight(0xffb85c, 0.6, 8.0, 1.5);
  lanternLight.position.set(0.96, 0.96, 0.95);
  tent.add(lanternLight);

  const lighting = {
    light: lanternLight,
    bulbMat,
    baseIntensity: 0.5,
    nightIntensity: 5.5,
  };
  return { group: tent, lantern: lighting };
}

export function buildCottage(terrain: TerrainGrid, anchor: GridCoord) {
  const cottage = new THREE.Group();
  cottage.name = 'WoodenCottage';
  const w0 = terrain.gridToWorld(anchor.gx, anchor.gz);
  const w1 = terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
  const cx = (w0.wx + w1.wx) / 2;
  const cz = (w0.wz + w1.wz) / 2;
  const baseY = terrain.getSurfaceY(anchor.gx, anchor.gz);
  cottage.position.set(cx, baseY, cz);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.85, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ map: texture('planks'), color: 0x7a4e32, roughness: 0.88, flatShading: true });
  const roofMat = new THREE.MeshStandardMaterial({ map: texture('shingles'), color: 0xe57551, roughness: 0.89, flatShading: true });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b8f84, roughness: 0.92, flatShading: true });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.82, flatShading: true });
  const knobMat = new THREE.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.3, metalness: 0.5 });

  // Stone foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 1.88), stoneMat);
  base.position.y = 0.1;
  base.receiveShadow = true;
  base.castShadow = true;
  cottage.add(base);

  // Walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 1.72), wallMat);
  walls.position.y = 0.75;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Corner timber beams
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-0.84, 0.84]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.2, 0.11), trimMat);
      beam.position.set(sx, 0.76, sz);
      beam.castShadow = true;
      cottage.add(beam);
    }
  }

  // Pitched cozy roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.18, 0);
  roofShape.lineTo(1.18, 0);
  roofShape.lineTo(0, 0.92);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 2.04, bevelEnabled: false });
  roofGeo.translate(0, 0, -1.02);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 1.28, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  cottage.add(roof);

  // Chimney
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.32), stoneMat);
  chimney.position.set(0.58, 1.9, -0.35);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), trimMat);
  chimneyCap.position.set(0.58, 2.26, -0.35);
  cottage.add(chimney, chimneyCap);
  const chimneyWorld = new THREE.Vector3(cx + 0.58, baseY + 2.38, cz - 0.35);

  // Front Door (+Z)
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 0.08), trimMat);
  doorFrame.position.set(-0.32, 0.56, 0.86);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.7, 0.08), doorMat);
  door.position.set(-0.32, 0.53, 0.88);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), knobMat);
  knob.position.set(-0.17, 0.52, 0.94);
  cottage.add(doorFrame, door, knob);

  // Glowing front window (+Z)
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffeeb3,
    emissive: 0xffb85c,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.08), trimMat);
  winFrame.position.set(0.44, 0.76, 0.86);
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.09), windowMat);
  winPane.position.set(0.44, 0.76, 0.87);
  const winBarV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.1), trimMat);
  winBarV.position.set(0.44, 0.76, 0.88);
  const winBarH = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.1), trimMat);
  winBarH.position.set(0.44, 0.76, 0.88);
  dressFacade(cottage,.44,.48,.92);
  cottage.add(winFrame, winPane, winBarV, winBarH);

  // Warm welcome mat
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.04, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x89ba7a, roughness: 0.92 }),
  );
  matMesh.position.set(-0.32, 0.04, 1.06);
  matMesh.receiveShadow = true;
  cottage.add(matMesh);

  const winLight = new THREE.PointLight(0xffbf6b, 0.6, 8.2, 1.45);
  winLight.position.set(0.44, 0.8, 1.3);
  cottage.add(winLight);

  // Tier 2 expansion group: side dormer & stone hearth wing
  const tier2Group = new THREE.Group();
  const dormer = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.68), wallMat);
  dormer.position.set(-0.2, 1.62, 0.45);
  dormer.castShadow = true;
  const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.4, 4), roofMat);
  dormerRoof.rotation.y = Math.PI / 4;
  dormerRoof.position.set(-0.2, 2.08, 0.45);
  const sideWing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 1.32), wallMat);
  sideWing.position.set(1.25, 0.56, -0.1);
  sideWing.castShadow = true;
  const sideRoof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 1.52), roofMat);
  sideRoof.position.set(1.25, 1.06, -0.1);
  tier2Group.add(dormer, dormerRoof, sideWing, sideRoof);
  tier2Group.visible = false;
  cottage.add(tier2Group);

  // Tier 3 Grand Villa group: wraparound wooden flower porch & glowing porch lanterns
  const tier3Group = new THREE.Group();
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.16, 2.75), trimMat);
  porchDeck.position.set(0.25, 0.08, 0.35);
  porchDeck.receiveShadow = true;
  const pGlowMat = new THREE.MeshStandardMaterial({ color: 0xffe8a6, emissive: 0xffb347, emissiveIntensity: 0.95 });
  for (const px of [-1.2, 0.25, 1.7]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.1), trimMat);
    post.position.set(px, 0.58, 1.62);
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), pGlowMat);
    bulb.position.set(px, 1.08, 1.62);
    tier3Group.add(post, bulb);
  }
  const fBox = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.24), trimMat);
  fBox.position.set(-0.85, 0.28, 1.62);
  const fLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.18), new THREE.MeshStandardMaterial({ color: 0x5d9c52 }));
  fLeaf.position.set(-0.85, 0.4, 1.62);
  tier3Group.add(porchDeck, fBox, fLeaf);
  tier3Group.visible = false;
  cottage.add(tier3Group);

  const lantern = {
    light: winLight,
    bulbMat: windowMat,
    baseIntensity: 0.4,
    nightIntensity: 6.2,
  };
  return {
    group: cottage,
    lantern,
    chimney: chimneyWorld,
    windowMat,
    setTier: (tier: 1 | 2 | 3) => {
      tier2Group.visible = tier >= 2;
      tier3Group.visible = tier >= 3;
    },
    setPaint: (roofColor: string, wallColor: string) => {
      roofMat.color.set(roofColor);
      wallMat.color.set(wallColor);
    },
  };
}

export function buildShopStall(terrain: TerrainGrid, anchor: GridCoord) {
  const stall = new THREE.Group();
  stall.name = 'VillageShopStall';
  const w0 = terrain.gridToWorld(anchor.gx, anchor.gz);
  const w1 = terrain.gridToWorld(anchor.gx + 1, anchor.gz + 1);
  const cx = (w0.wx + w1.wx) / 2;
  const cz = (w0.wz + w1.wz) / 2;
  const baseY = terrain.getSurfaceY(anchor.gx, anchor.gz);
  stall.position.set(cx, baseY, cz);
  const center = new THREE.Vector3(cx, baseY, cz);

  const woodLight = new THREE.MeshStandardMaterial({ color: 0xc99661, roughness: 0.86, flatShading: true });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x7c5033, roughness: 0.9, flatShading: true });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.8, flatShading: true });
  const sageMat = new THREE.MeshStandardMaterial({ color: 0x6ea86a, roughness: 0.8, flatShading: true });

  // Wooden floor platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.08, 1.85), woodLight);
  deck.position.y = 0.04;
  deck.receiveShadow = true;
  deck.castShadow = true;
  stall.add(deck);

  // Front counter (+Z facing south plaza)
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 0.46), woodLight);
  counter.position.set(0, 0.34, 0.56);
  counter.castShadow = true;
  counter.receiveShadow = true;
  stall.add(counter);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.56), woodDark);
  counterTop.position.set(0, 0.65, 0.56);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  stall.add(counterTop);

  // Four vertical corner posts
  for (const sx of [-0.9, 0.9]) {
    for (const sz of [-0.74, 0.62]) {
      const h = sz > 0 ? 1.56 : 1.78;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, h, 0.11), woodDark);
      post.position.set(sx, h / 2 + 0.04, sz);
      post.castShadow = true;
      stall.add(post);
    }
  }

  // Back half-wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.9, 0.08), woodLight);
  backWall.position.set(0, 0.49, -0.74);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  stall.add(backWall);

  // Striped sage & cream awning sloping forward
  const awningGroup = new THREE.Group();
  awningGroup.position.set(0, 1.66, -0.02);
  awningGroup.rotation.x = 0.22;
  const stripeCount = 5;
  const stripeW = 2.18 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const mat = i % 2 === 0 ? sageMat : creamMat;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(stripeW + 0.005, 0.08, 1.76), mat);
    panel.position.x = -1.09 + stripeW * (i + 0.5);
    panel.castShadow = true;
    panel.receiveShadow = true;
    awningGroup.add(panel);

    // Scalloped front flap tab
    const tab = new THREE.Mesh(new THREE.BoxGeometry(stripeW - 0.02, 0.18, 0.05), mat);
    tab.position.set(panel.position.x, -0.11, 0.86);
    tab.castShadow = true;
    awningGroup.add(tab);
  }
  stall.add(awningGroup);

  // Display produce crates on the counter
  const items: [number, number, number][] = [
    [-0.55, 0xe85a62, 0.11], // strawberries
    [-0.25, 0xf29038, 0.12], // pumpkin mini
    [0.45, 0xa86ec9, 0.1],   // turnip
    [0.68, 0xffe484, 0.09],  // seed bag
  ];
  for (const [ox, color, r] of items) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.22), woodDark);
    crate.position.set(ox, 0.71, 0.56);
    stall.add(crate);

    const prop = new THREE.Mesh(
      new THREE.SphereGeometry(r, 8, 7),
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, flatShading: true }),
    );
    prop.position.set(ox, 0.76 + r * 0.5, 0.56);
    prop.castShadow = true;
    stall.add(prop);
  }

  // Warm shop lantern hanging on the left front post
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0be,
    emissive: 0xffb85c,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  const shopLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), bulbMat);
  shopLantern.position.set(-0.9, 1.38, 0.82);
  stall.add(shopLantern);

  const shopLight = new THREE.PointLight(0xffc36e, 0.5, 7.5, 1.5);
  shopLight.position.set(-0.9, 1.38, 0.82);
  stall.add(shopLight);
  const lantern = {
    light: shopLight,
    bulbMat,
    baseIntensity: 0.4,
    nightIntensity: 4.8,
  };
  return { group: stall, lantern, center };
}

export function dressFacade(group: THREE.Group,x:number,y:number,z:number) {
  const oak = new THREE.MeshStandardMaterial({map:texture('planks'),color:0x9e5f39,roughness:.91});
  const box = new THREE.Mesh(new THREE.BoxGeometry(.68,.14,.22),oak);
  box.position.set(x,y,z+.07);
  box.castShadow = true;
  group.add(box);
  for (const side of [-1,1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(.092,1.08,.092),oak);
    post.position.set(side*.87,.54,z-.025);
    group.add(post);
  }
  const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({roughness:.87}),10);
  for(let i=0;i<5;i++){
    const px = x+(i-2)*.118;
    flowers.setMatrixAt(i,new THREE.Matrix4().makeScale(.105,.087,.088).setPosition(px,y+.1,z+.09));
    flowers.setColorAt(i,new THREE.Color(0x549449));
    flowers.setMatrixAt(i+5,new THREE.Matrix4().makeScale(.064,.06,.065).setPosition(px,y+.17+.025*(i%2),z+.14));
    flowers.setColorAt(i+5,new THREE.Color(i%2 ? 0xff5476 : 0xffcc45));
  }
  group.add(flowers);
}

export function buildBoat(repaired:boolean) {
  const boat = new THREE.Group();
  const timber = new THREE.MeshStandardMaterial({ color:repaired?0xcb8854:0x966746, roughness:.9, map:texture('planks') });
  const paint = new THREE.MeshStandardMaterial({ color:repaired?0x1ba29c:0x654531, roughness:.86 });
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(.76,.5,.51,12),timber);
  hull.scale.z = 1.75;
  hull.position.y = .12;
  hull.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.74,.06,5,12),paint);
  rim.rotation.x = Math.PI/2;
  rim.scale.y = 1.74;
  rim.position.y = .38;
  const inside = new THREE.Mesh(new THREE.CircleGeometry(.7,12),paint);
  inside.rotation.x = -Math.PI/2;
  inside.scale.y=1.72;
  inside.position.y=.38;
  boat.add(hull,rim,inside);
  for(const z of [-.59,.48]){
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.25,.09,.23),timber);
    seat.position.set(0,.425,z);
    seat.rotation.z = !repaired && z>0 ? -.23 : 0;
    boat.add(seat);
  }
  if (repaired) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.043,.068,2.2,7),timber);
    mast.position.set(0,1.44,-.18);
    boat.add(mast);
    const canvas = new THREE.MeshStandardMaterial({color:0xfff5cf,side:THREE.DoubleSide,roughness:.92});
    for(const side of [-1,1]){
      const triangle = new THREE.Shape();
      triangle.moveTo(0,0);
      triangle.lineTo(side*.79,0);
      triangle.quadraticCurveTo(side*.46,.85,0,side>0?1.45:1.05);
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(triangle,4),canvas);
      sail.position.set(side*.07,.89,-.14);
      sail.rotation.y = .28;
      boat.add(sail);
    }
    const pennant = new THREE.Mesh(new THREE.ConeGeometry(.123,.46,4),new THREE.MeshStandardMaterial({color:0xf4674e,roughness:.88}));
    pennant.rotation.z = Math.PI/2;
    pennant.position.set(-.21,2.47,-.18);
    boat.add(pennant);
  }
  return boat;
}
