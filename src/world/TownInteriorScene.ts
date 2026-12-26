import * as THREE from 'three';

export type TownInteriorKind = 'library' | 'school' | 'bakery';

export class TownInteriorScene {
  public readonly group = new THREE.Group();
  private readonly rooms: Record<TownInteriorKind, THREE.Group>;
  public activeKind: TownInteriorKind = 'library';

  constructor() {
    this.group.name = 'TownInteriorScene';

    const hemi = new THREE.HemisphereLight(0xfff5e4, 0x8f6b4f, 1.3);
    const key = new THREE.DirectionalLight(0xffebc8, 1.5);
    key.position.set(5, 11, 7);
    this.group.add(hemi, key);

    this.rooms = {
      library: this.buildLibrary(),
      school: this.buildSchool(),
      bakery: this.buildBakery(),
    };
    this.group.add(this.rooms.library, this.rooms.school, this.rooms.bakery);
    this.setKind('library');
  }

  public setKind(kind: TownInteriorKind): void {
    this.activeKind = kind;
    this.rooms.library.visible = kind === 'library';
    this.rooms.school.visible = kind === 'school';
    this.rooms.bakery.visible = kind === 'bakery';
  }

  private buildBaseRoom(floorColor: number, wallColor: number, rugColor: number): THREE.Group {
    const g = new THREE.Group();
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.24, 9),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.84 }),
    );
    floor.position.y = -0.12;
    floor.receiveShadow = true;
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9, flatShading: true });
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.1, 0.28), wallMat);
    northWall.position.set(0, 1.55, -4.64);
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 9.4), wallMat);
    westWall.position.set(-5.14, 1.55, 0);
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.1, 9.4), wallMat);
    eastWall.position.set(5.14, 1.55, 0);
    const exitRug = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.05, 0.8),
      new THREE.MeshStandardMaterial({ color: rugColor, roughness: 0.92 }),
    );
    exitRug.position.set(0, 0.025, 3.9);
    g.add(floor, northWall, westWall, eastWall, exitRug);
    return g;
  }

  private buildLibrary(): THREE.Group {
    const g = this.buildBaseRoom(0xb88656, 0xf2e4cc, 0x3b6e6d);
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b452c, roughness: 0.85, flatShading: true });
    const bookColors = [0xc95f55, 0x4b9aa8, 0xe8b84c, 0x6ca164, 0x9b7cc4];
    for (const bx of [-3.3, -1.1, 1.1, 3.3]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.55), wood);
      shelf.position.set(bx, 1.1, -4.0);
      g.add(shelf);
      for (let r = 0; r < 3; r++) {
        const row = new THREE.Mesh(
          new THREE.BoxGeometry(1.36, 0.36, 0.35),
          new THREE.MeshStandardMaterial({ color: bookColors[(r + Math.abs(Math.round(bx))) % bookColors.length] }),
        );
        row.position.set(bx, 0.6 + r * 0.62, -3.72);
        g.add(row);
      }
    }
    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 0.9), wood);
    desk.position.set(0, 0.4, -1.5);
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.04, 2.6),
      new THREE.MeshStandardMaterial({ color: 0x9c4d48, roughness: 0.95 }),
    );
    rug.position.set(0, 0.02, 0.8);
    g.add(desk, rug);
    return g;
  }

  private buildSchool(): THREE.Group {
    const g = this.buildBaseRoom(0xcfa16e, 0xfff3dc, 0xd46f55);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8f5d38, roughness: 0.85, flatShading: true });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 1.6, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x2e5b44, roughness: 0.92 }),
    );
    board.position.set(0, 1.75, -4.42);
    const teacherDesk = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.78, 0.9), wood);
    teacherDesk.position.set(0, 0.39, -2.5);
    g.add(board, teacherDesk);
    for (const dx of [-2.4, 0, 2.4]) {
      for (const dz of [-0.4, 1.5]) {
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.68), wood);
        desk.position.set(dx, 0.29, dz);
        g.add(desk);
      }
    }
    return g;
  }

  private buildBakery(): THREE.Group {
    const g = this.buildBaseRoom(0xd8b288, 0xffeef0, 0xe5836b);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.82, flatShading: true });
    const caseMat = new THREE.MeshStandardMaterial({
      color: 0xffeac2,
      emissive: 0xffb347,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.85, 1.0), wood);
    counter.position.set(0, 0.425, -2.0);
    const display = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 0.68), caseMat);
    display.position.set(-0.6, 1.1, -2.0);
    const oven = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.0, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xa85540, roughness: 0.9, flatShading: true }),
    );
    oven.position.set(3.2, 1.0, -3.7);
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.55, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xff7b29, emissiveIntensity: 1.4 }),
    );
    flame.position.set(3.2, 0.8, -3.1);
    g.add(counter, display, oven, flame);
    for (const tx of [-2.4, 2.4]) {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.65, 10), wood);
      table.position.set(tx, 0.325, 1.2);
      g.add(table);
    }
    return g;
  }

  public isWalkable(wx: number, wz: number): boolean {
    return wx >= -4.4 && wx <= 4.4 && wz >= -3.8 && wz <= 4.0;
  }

  public isNearExit(wx: number, wz: number): boolean {
    return Math.hypot(wx, wz - 3.9) <= 1.65;
  }

  public isNearFeature(wx: number, wz: number): boolean {
    return Math.hypot(wx, wz + 1.5) <= 2.25;
  }
}
