import type { GridCoord, NpcId } from '../types';
import type { SeasonPalette } from '../systems/SeasonSystem';
import type { TerrainGrid } from '../world/TerrainGrid';
import type { DistrictLabel, FastTravelSignpost } from '../world/IslandGenerator';

export class Minimap {
  private readonly wrap: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly offscreen: HTMLCanvasElement;
  private readonly offCtx: CanvasRenderingContext2D;
  private readonly toggleBtn: HTMLButtonElement;
  private readonly backdrop: HTMLElement;

  public isExpandedOverlay = false;
  private readonly compactSize = 148;
  private readonly overlaySize = 420;
  private lastDrawTime = 0;
  private offWidth = 128;
  private districtLabels: DistrictLabel[] = [];
  private signposts: FastTravelSignpost[] = [];

  constructor(root: HTMLElement, onToggle?: () => void) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'map-overlay-backdrop';
    this.backdrop.addEventListener('click', () => {
      if (this.isExpandedOverlay) {
        this.toggleOverlay();
        onToggle?.();
      }
    });
    root.appendChild(this.backdrop);

    this.wrap = document.createElement('div');
    this.wrap.className = 'minimap-wrap minimap-topright';
    this.wrap.id = 'minimap-wrap';

    this.toggleBtn = document.createElement('button');
    this.toggleBtn.type = 'button';
    this.toggleBtn.className = 'minimap-toggle';
    this.toggleBtn.title = 'Expand Island Map [M]';
    this.toggleBtn.textContent = 'Expand Map [M]';
    this.toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleOverlay();
      onToggle?.();
    });

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.compactSize;
    this.canvas.height = this.compactSize;
    this.canvas.className = 'minimap-canvas';
    this.canvas.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleOverlay();
      onToggle?.();
    });
    this.ctx = this.canvas.getContext('2d')!;

    this.offscreen = document.createElement('canvas');
    this.offscreen.width = 128;
    this.offscreen.height = 128;
    this.offCtx = this.offscreen.getContext('2d')!;

    this.wrap.appendChild(this.toggleBtn);
    this.wrap.appendChild(this.canvas);
    root.appendChild(this.wrap);
  }

  public setMetadata(labels: DistrictLabel[], signposts: FastTravelSignpost[]): void {
    this.districtLabels = labels;
    this.signposts = signposts;
  }

  public toggleOverlay(): void {
    this.isExpandedOverlay = !this.isExpandedOverlay;
    const sz = this.isExpandedOverlay ? this.overlaySize : this.compactSize;
    this.canvas.width = sz;
    this.canvas.height = sz;
    this.wrap.classList.toggle('expanded', this.isExpandedOverlay);
    this.backdrop.classList.toggle('open', this.isExpandedOverlay);
    this.toggleBtn.textContent = this.isExpandedOverlay ? 'Close Map [M]' : 'Expand Map [M]';
    this.lastDrawTime = 0; // force immediate redraw
  }

  public rebuildTerrain(terrain: TerrainGrid, palette: SeasonPalette): void {
    const n = terrain.size;
    const step = n >= 400 ? 2 : 1;
    const ow = Math.ceil(n / step);
    if (this.offWidth !== ow) {
      this.offWidth = ow;
      this.offscreen.width = ow;
      this.offscreen.height = ow;
    }
    const img = this.offCtx.createImageData(ow, ow);
    const data = img.data;
    const hexToRgb = (hex: number): [number, number, number] => [
      (hex >> 16) & 255, (hex >> 8) & 255, hex & 255,
    ];
    for (let oz = 0; oz < ow; oz++) {
      const gz = Math.min(n - 1, oz * step);
      for (let ox = 0; ox < ow; ox++) {
        const gx = Math.min(n - 1, ox * step);
        const cell = terrain.cells[gz][gx];
        let hex = palette.water;
        if (cell.type === 'grass') hex = cell.elevation >= 3 ? 0xa3de90 : cell.elevation >= 2 ? palette.grassHigh : palette.grassA;
        else if (cell.type === 'sand') hex = palette.sandA;
        else if (cell.type === 'dirt') hex = palette.dirt;
        else if (cell.type === 'tilled') hex = 0x8a5a36;
        else if (cell.type === 'watered') hex = 0x4b2f1c;
        else if (cell.type === 'ramp') hex = 0xe3b478;
        else if (cell.type === 'bridge') hex = 0xb8824d;
        const [r, g, b] = hexToRgb(hex);
        const i = (oz * ow + ox) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    this.offCtx.putImageData(img, 0, 0);
    this.lastDrawTime = 0;
  }

  public update(
    nowMs: number,
    isIndoors: boolean,
    playerGrid: GridCoord,
    playerFacing: number,
    landmarks: { tent: GridCoord; shop: GridCoord; bin: GridCoord },
    npcs: { id: NpcId; gx: number; gz: number }[],
  ): void {
    this.wrap.style.display = isIndoors ? 'none' : 'flex';
    if (isIndoors) {
      this.backdrop.classList.remove('open');
      return;
    }
    if (nowMs - this.lastDrawTime < 66) return;
    this.lastDrawTime = nowMs;

    const sz = this.canvas.width;
    const worldN = this.offWidth >= 200 ? 600 : this.offWidth;
    const s = sz / worldN;
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, sz, sz);
    ctx.drawImage(this.offscreen, 0, 0, sz, sz);

    // Landmarks
    ctx.fillStyle = '#e3775c';
    ctx.fillRect(landmarks.tent.gx * s, landmarks.tent.gz * s, Math.max(4, 2.5 * s), Math.max(4, 2.5 * s));
    ctx.fillStyle = '#539e5d';
    ctx.fillRect(landmarks.shop.gx * s, landmarks.shop.gz * s, Math.max(4, 2.5 * s), Math.max(4, 2.5 * s));
    ctx.fillStyle = '#f2be49';
    ctx.fillRect(landmarks.bin.gx * s, landmarks.bin.gz * s, Math.max(3, 1.5 * s), Math.max(3, 1.5 * s));

    // Fast-travel signpost pins
    for (const sp of this.signposts) {
      ctx.beginPath();
      ctx.arc((sp.tile.gx + 0.5) * s, (sp.tile.gz + 0.5) * s, this.isExpandedOverlay ? 5 : 2.2, 0, Math.PI * 2);
      ctx.fillStyle = '#5ac8fa';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // NPCs
    const npcColors: Record<NpcId, string> = {
      milo: '#d96b4f',
      pip: '#4da866',
      luna: '#4c94d4',
      hana: '#c95f55',
      idris: '#3f706f',
      flora: '#e5b12e',
    };
    for (const n of npcs) {
      ctx.beginPath();
      ctx.arc((n.gx + 0.5) * s, (n.gz + 0.5) * s, this.isExpandedOverlay ? 5.5 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = npcColors[n.id];
      ctx.fill();
      ctx.strokeStyle = '#fff8ec';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // District labels on expanded map overlay
    if (this.isExpandedOverlay) {
      ctx.font = '800 13px Nunito, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const lbl of this.districtLabels) {
        const lx = lbl.gx * s;
        const lz = lbl.gz * s;
        ctx.fillStyle = 'rgba(255, 248, 236, 0.88)';
        const w = ctx.measureText(lbl.name).width + 12;
        ctx.beginPath();
        ctx.roundRect(lx - w / 2, lz - 10, w, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#6e4730';
        ctx.fillText(lbl.name, lx, lz);
      }
    }

    // Player directional triangle
    const px = (playerGrid.gx + 0.5) * s;
    const pz = (playerGrid.gz + 0.5) * s;
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-playerFacing + Math.PI);
    const r = this.isExpandedOverlay ? 8 : 5.2;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.78, r * 0.75);
    ctx.lineTo(-r * 0.78, r * 0.75);
    ctx.closePath();
    ctx.fillStyle = '#fff8ec';
    ctx.fill();
    ctx.strokeStyle = '#6e4730';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}
