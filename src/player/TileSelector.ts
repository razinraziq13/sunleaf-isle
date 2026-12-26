import * as THREE from 'three';
import type { GridCoord } from '../types';
import type { TerrainGrid } from '../world/TerrainGrid';

export type SelectorTone = 'default' | 'action' | 'invalid';

const TONES: Record<SelectorTone, number> = {
  default: 0xfff2b0,
  action: 0x8df0a8,
  invalid: 0xf46b62,
};

function makeFrameMesh(frameMat: THREE.MeshBasicMaterial, fillMat: THREE.MeshBasicMaterial): THREE.Group {
  const g = new THREE.Group();
  const thickness = 0.085;
  const len = 0.96;
  const h = 0.03;

  const north = new THREE.Mesh(new THREE.BoxGeometry(len, h, thickness), frameMat);
  north.position.z = -0.44;
  const south = new THREE.Mesh(new THREE.BoxGeometry(len, h, thickness), frameMat);
  south.position.z = 0.44;
  const west = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, len - thickness * 1.4), frameMat);
  west.position.x = -0.44;
  const east = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, len - thickness * 1.4), frameMat);
  east.position.x = 0.44;

  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), fillMat);
  fill.rotation.x = -Math.PI / 2;
  fill.position.y = -0.005;

  g.add(north, south, west, east, fill);
  return g;
}

export class TileSelector {
  public readonly group = new THREE.Group();
  private readonly primaryFrame: THREE.Group;
  private readonly extraFrames: THREE.Group[] = [];
  private readonly frameMat: THREE.MeshBasicMaterial;
  private readonly fillMat: THREE.MeshBasicMaterial;
  private readonly terrain: TerrainGrid;

  constructor(terrain: TerrainGrid) {
    this.terrain = terrain;
    this.group.name = 'TileSelector';

    this.frameMat = new THREE.MeshBasicMaterial({
      color: TONES.default,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.fillMat = new THREE.MeshBasicMaterial({
      color: TONES.default,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });

    this.primaryFrame = makeFrameMesh(this.frameMat, this.fillMat);
    this.group.add(this.primaryFrame);

    for (let i = 0; i < 2; i++) {
      const ex = makeFrameMesh(this.frameMat, this.fillMat);
      ex.visible = false;
      this.extraFrames.push(ex);
      this.group.add(ex);
    }
  }

  public update(
    tile: GridCoord,
    tone: SelectorTone,
    elapsed: number,
    extraTiles: GridCoord[] = [],
    overrideWorldFn?: (gx: number, gz: number) => { wx: number; wz: number; y: number; valid: boolean },
  ): void {
    const pulse = 1 + Math.sin(elapsed * 4.2) * 0.035;
    this.frameMat.color.setHex(TONES[tone]);
    this.fillMat.color.setHex(TONES[tone]);
    this.frameMat.opacity = 0.72 + Math.sin(elapsed * 4.2) * 0.18;
    this.fillMat.opacity = tone === 'invalid' ? 0.24 : 0.12 + Math.sin(elapsed * 4.2) * 0.05;

    const resolve = (c: GridCoord) => {
      if (overrideWorldFn) return overrideWorldFn(c.gx, c.gz);
      if (!this.terrain.inBounds(c.gx, c.gz)) return { wx: 0, wz: 0, y: 0, valid: false };
      const { wx, wz } = this.terrain.gridToWorld(c.gx, c.gz);
      return { wx, wz, y: this.terrain.getSurfaceY(c.gx, c.gz) + 0.045, valid: true };
    };

    const p = resolve(tile);
    this.primaryFrame.visible = p.valid;
    if (p.valid) {
      this.primaryFrame.position.set(p.wx, p.y, p.wz);
      this.primaryFrame.scale.set(pulse, 1, pulse);
    }

    for (let i = 0; i < this.extraFrames.length; i++) {
      const exFrame = this.extraFrames[i];
      const ec = extraTiles[i];
      if (!ec) {
        exFrame.visible = false;
        continue;
      }
      const ep = resolve(ec);
      exFrame.visible = ep.valid;
      if (ep.valid) {
        exFrame.position.set(ep.wx, ep.y, ep.wz);
        exFrame.scale.set(pulse, 1, pulse);
      }
    }
  }
}
