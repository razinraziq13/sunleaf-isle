import * as THREE from 'three';
import type { IslandLayout } from './IslandGenerator';
import type { TerrainGrid } from './TerrainGrid';

export class WorldLandmarks600 {
  public readonly group = new THREE.Group();
  private readonly farmGateGroup = new THREE.Group();
  private readonly plot1Group = new THREE.Group();
  private readonly plot2Group = new THREE.Group();
  private readonly towerBeamPivot = new THREE.Group();
  private readonly towerBeamMat: THREE.MeshBasicMaterial;
  public readonly plot1SignWorld = new THREE.Vector3();
  public readonly plot2SignWorld = new THREE.Vector3();
  public readonly farmGateWorld = new THREE.Vector3();

  constructor(private readonly terrain: TerrainGrid, private readonly layout: IslandLayout) {
    this.group.name = 'WorldLandmarks600';
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.86, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.84, flatShading: true });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8c877d, roughness: 0.92, flatShading: true });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc94e43, roughness: 0.78, flatShading: true });

    // 1. Moored Ferry Boat beside Southern Beach Pier
    const pw = terrain.gridToWorld(layout.pierRect.x0 - 2.4, layout.pierRect.z1 - 4);
    const ferry = new THREE.Group();
    ferry.position.set(pw.wx, 0, pw.wz);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 5.2), woodMat);
    hull.position.y = 0.25;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.3, 2.2), trimMat);
    cabin.position.set(0, 1.3, -0.4);
    const fRoof = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.2, 2.45), redMat);
    fRoof.position.set(0, 2.02, -0.4);
    ferry.add(hull, cabin, fRoof);
    this.group.add(ferry);

    // 2. Town Hall (Civic Quarter)
    const thw = terrain.gridToWorld(layout.townHallAnchor.gx, layout.townHallAnchor.gz);
    const thy = terrain.getSurfaceY(layout.townHallAnchor.gx, layout.townHallAnchor.gz);
    const townHall = new THREE.Group();
    townHall.position.set(thw.wx, thy, thw.wz);
    const thBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 2.8), trimMat);
    thBody.position.y = 1.05;
    thBody.castShadow = true;
    const thRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.3, 4), new THREE.MeshStandardMaterial({ color: 0x3b6e6d, flatShading: true }));
    thRoof.rotation.y = Math.PI / 4;
    thRoof.position.y = 2.7;
    const thTower = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 1.0), trimMat);
    thTower.position.y = 2.95;
    const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffc845, emissiveIntensity: 0.4 }));
    clock.rotation.x = Math.PI / 2;
    clock.position.set(0, 3.0, 0.52);
    townHall.add(thBody, thRoof, thTower, clock);
    this.group.add(townHall);

    // 3. NPC Farm (upper-left red barn + neighbor fence)
    const nf = layout.npcFarmRect;
    const nfw = terrain.gridToWorld(nf.x0 + 24, nf.z0 + 18);
    const nfy = terrain.getSurfaceY(nf.x0 + 24, nf.z0 + 18);
    const npcBarn = new THREE.Group();
    npcBarn.position.set(nfw.wx, nfy, nfw.wz);
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.7, 2.1), redMat);
    bBody.position.y = 0.85;
    const bRoof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.1, 4), woodMat);
    bRoof.rotation.y = Math.PI / 4;
    bRoof.position.y = 2.25;
    npcBarn.add(bBody, bRoof);
    this.group.add(npcBarn);

    // 4. Cozy NPC House right north of Channel Bridge
    const nhw = terrain.gridToWorld(layout.npcHouseAnchor.gx, layout.npcHouseAnchor.gz);
    const nhy = terrain.getSurfaceY(layout.npcHouseAnchor.gx, layout.npcHouseAnchor.gz);
    const npcHouse = new THREE.Group();
    npcHouse.position.set(nhw.wx, nhy, nhw.wz);
    const nhWalls = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 2.2), trimMat);
    nhWalls.position.y = 0.75;
    const nhRoof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), new THREE.MeshStandardMaterial({ color: 0xe6a853, flatShading: true }));
    nhRoof.rotation.y = Math.PI / 4;
    nhRoof.position.y = 2.0;
    npcHouse.add(nhWalls, nhRoof);
    this.group.add(npcHouse);

    // 5. Watch Light Tower (SE Offshore Island with sweeping night beam!)
    const tw = terrain.gridToWorld(layout.watchTowerTile.gx, layout.watchTowerTile.gz);
    const ty = terrain.getSurfaceY(layout.watchTowerTile.gx, layout.watchTowerTile.gz);
    const tower = new THREE.Group();
    tower.position.set(tw.wx, ty, tw.wz);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.7, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1 - i * 0.1, 1.25 - i * 0.1, 1.15, 10),
        i % 2 === 0 ? whiteMat : redMat,
      );
      seg.position.y = 0.57 + i * 1.15;
      seg.castShadow = true;
      tower.add(seg);
    }
    const lampRoom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.74, 0.9, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff0a8, emissive: 0xffc845, emissiveIntensity: 1.4 }),
    );
    lampRoom.position.y = 7.4;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 10), redMat);
    cap.position.y = 8.4;
    this.towerBeamPivot.position.y = 7.4;
    this.towerBeamMat = new THREE.MeshBasicMaterial({ color: 0xffe896, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 16, 10, 1, true), this.towerBeamMat);
    beam.rotation.z = -Math.PI / 2;
    beam.position.x = 8;
    this.towerBeamPivot.add(beam);
    tower.add(lampRoom, cap, this.towerBeamPivot);
    this.group.add(tower);

    // 6. Ancient Ruins (mossy stone pillars, broken arch & glowing rune tablets)
    const rw = terrain.gridToWorld(layout.ruinsCenterTile.gx, layout.ruinsCenterTile.gz);
    const ry = terrain.getSurfaceY(layout.ruinsCenterTile.gx, layout.ruinsCenterTile.gz);
    const ruins = new THREE.Group();
    ruins.position.set(rw.wx, ry, rw.wz);
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x6f9473, roughness: 0.92, flatShading: true });
    for (const [px, pz, h] of [[-4, -3, 3.2], [4, -3, 2.8], [-4, 3, 2.2], [4, 3, 3.4], [0, -5, 4.0]] as const) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, h, 8), stoneMat);
      col.position.set(px, h / 2, pz);
      col.castShadow = true;
      ruins.add(col);
      const capBlock = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 1.0), mossMat);
      capBlock.position.set(px, h + 0.1, pz);
      ruins.add(capBlock);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.48, 0.9), mossMat);
    lintel.position.set(0, 3.2, -3);
    ruins.add(lintel);
    const rune = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.4, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x8adbd8, emissive: 0x2ec4d4, emissiveIntensity: 0.65 }),
    );
    rune.position.set(0, 0.7, 0);
    ruins.add(rune);
    this.group.add(ruins);

    // 7. Locked Grandpa's Farm Gate
    const fg = layout.farmGateTiles[1];
    const fgw = terrain.gridToWorld(fg.gx, fg.gz);
    const fgy = terrain.getSurfaceY(fg.gx, fg.gz);
    this.farmGateWorld.set(fgw.wx, fgy, fgw.wz);
    this.farmGateGroup.position.set(fgw.wx, fgy, fgw.wz);
    const gateBar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 3.4), woodMat);
    gateBar.position.y = 0.7;
    const lockOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf4c95d, emissive: 0xd99b26, emissiveIntensity: 0.5 }));
    lockOrb.position.set(0.22, 0.9, 0);
    this.farmGateGroup.add(gateBar, lockOrb);
    this.group.add(this.farmGateGroup);

    // 8. Plot 1 (20k) & Plot 2 (100k) "FOR SALE" Wooden Signs & Dividing Fences
    const makeSign = (tile: { gx: number; gz: number }, targetGroup: THREE.Group, worldOut: THREE.Vector3, colorHex: number) => {
      const sw = terrain.gridToWorld(tile.gx, tile.gz);
      const sy = terrain.getSurfaceY(tile.gx, tile.gz);
      worldOut.set(sw.wx, sy, sw.wz);
      targetGroup.position.set(sw.wx, sy, sw.wz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.2, 0.18), woodMat);
      post.position.y = 0.6;
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.14), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.7 }));
      board.position.y = 1.25;
      const fBar = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.65, 0.18), woodMat);
      fBar.position.set(0, 0.4, -0.6);
      targetGroup.add(post, board, fBar);
      this.group.add(targetGroup);
    };
    makeSign(layout.plot1SignTile, this.plot1Group, this.plot1SignWorld, 0xffe49c);
    makeSign(layout.plot2SignTile, this.plot2Group, this.plot2SignWorld, 0xffc87a);
  }

  public setFarmKeyUnlocked(unlocked: boolean): void {
    this.farmGateGroup.visible = !unlocked;
    for (const t of this.layout.farmGateTiles) {
      const c = this.terrain.getCell(t.gx, t.gz);
      if (c) c.blocked = !unlocked;
    }
  }

  public setPlotOwned(plotNum: 1 | 2, owned: boolean): void {
    if (plotNum === 1) this.plot1Group.visible = !owned;
    else this.plot2Group.visible = !owned;
  }

  public isNearFarmGate(pos: THREE.Vector3): boolean {
    return this.farmGateGroup.visible && Math.hypot(pos.x - this.farmGateWorld.x, pos.z - this.farmGateWorld.z) <= 2.8;
  }

  public isNearPlot1Sign(pos: THREE.Vector3): boolean {
    return this.plot1Group.visible && Math.hypot(pos.x - this.plot1SignWorld.x, pos.z - this.plot1SignWorld.z) <= 3.0;
  }

  public isNearPlot2Sign(pos: THREE.Vector3): boolean {
    return this.plot2Group.visible && Math.hypot(pos.x - this.plot2SignWorld.x, pos.z - this.plot2SignWorld.z) <= 3.0;
  }

  public update(dt: number, isTwilight: boolean): void {
    this.towerBeamPivot.rotation.y += dt * 0.65;
    this.towerBeamPivot.visible = true;
    this.towerBeamMat.opacity = isTwilight ? 0.34 : 0.08;
  }
}
