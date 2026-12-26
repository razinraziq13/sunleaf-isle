import * as THREE from 'three';

export class SkyIsletScene {
  public readonly group = new THREE.Group();
  private readonly starflowers: THREE.Group[] = [];
  private collected = new Set<number>();

  constructor() {
    this.group.name = 'SkyIsletScene';

    const hemi = new THREE.HemisphereLight(0xd9f0ff, 0xf2d9ff, 1.35);
    const sun = new THREE.DirectionalLight(0xfff0c4, 1.85);
    sun.position.set(10, 18, 12);
    this.group.add(hemi, sun);

    // Fluffy cloud island platform
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfffaff, roughness: 0.9, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x8ae09c, roughness: 0.78, flatShading: true });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 5.2, 1.4, 14), cloudMat);
    base.position.y = -0.8;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.0, 0.35, 14), grassMat);
    top.position.y = -0.12;
    top.receiveShadow = true;
    this.group.add(base, top);

    // Surrounding floating cloud puffs
    const puffGeo = new THREE.DodecahedronGeometry(1.4, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(Math.cos(a) * 8.2, -1.6 + Math.sin(i * 2) * 0.4, Math.sin(a) * 8.2);
      puff.scale.set(1.2, 0.65, 1.1);
      this.group.add(puff);
    }

    // Glowing Starflowers (forageable for bonus coins!)
    const flowerMat = new THREE.MeshStandardMaterial({
      color: 0xffe875,
      emissive: 0xffc642,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      flatShading: true,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4fb36b, roughness: 0.8 });
    const coords: [number, number][] = [[-3.2, -2.1], [2.8, -2.6], [-2.5, 2.2], [3.1, 1.4], [0, -3.8]];
    coords.forEach(([x, z]) => {
      const g = new THREE.Group();
      g.position.set(x, 0.05, z);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 5), stemMat);
      stem.position.y = 0.22;
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flowerMat);
      head.position.y = 0.56;
      g.add(stem, head);
      this.group.add(g);
      this.starflowers.push(g);
    });

    // Return balloon basket
    const basket = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.6, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x8f5d38, roughness: 0.85 }),
    );
    basket.position.set(0, 0.3, 4.6);
    this.group.add(basket);
  }

  public isWalkable(wx: number, wz: number): boolean {
    return Math.hypot(wx, wz) <= 6.2;
  }

  public isNearBalloon(wx: number, wz: number): boolean {
    return Math.hypot(wx, wz - 4.6) <= 1.9;
  }

  public collectStarflower(pos: THREE.Vector3): THREE.Vector3 | null {
    for (let i = 0; i < this.starflowers.length; i++) {
      if (this.collected.has(i)) continue;
      const sf = this.starflowers[i];
      if (Math.hypot(pos.x - sf.position.x, pos.z - sf.position.z) <= 1.8) {
        this.collected.add(i);
        sf.visible = false;
        return sf.position.clone().add(new THREE.Vector3(0, 0.8, 0));
      }
    }
    return null;
  }

  public resetDaily(): void {
    this.collected.clear();
    this.starflowers.forEach((f) => { f.visible = true; });
  }

  public update(elapsed: number): void {
    for (let i = 0; i < this.starflowers.length; i++) {
      if (this.collected.has(i)) continue;
      this.starflowers[i].rotation.y = elapsed * 1.4 + i;
      this.starflowers[i].position.y = 0.05 + Math.sin(elapsed * 2.6 + i) * 0.08;
    }
  }
}
