import type { ToolId } from '../types';
import type { ZoneId } from '../systems/ZoneSystem';

const FARM_ONLY_TOOLS = new Set<ToolId>(['hoe', 'water', 'seeds', 'decor', 'machine']);

export function isToolAllowedInZone(tool: ToolId, zoneId: ZoneId): boolean {
  if (tool === 'hand') return true;
  if (FARM_ONLY_TOOLS.has(tool)) return zoneId === 'farm';
  if (tool === 'pickaxe') return zoneId === 'farm' || zoneId === 'cave' || zoneId === 'pineWoods';
  if (tool === 'rod') return zoneId !== 'cottage' && zoneId !== 'museum';
  if (tool === 'net') return zoneId !== 'cottage' && zoneId !== 'museum' && zoneId !== 'cave';
  return true;
}

export function getToolLockLabel(tool: ToolId): string {
  if (FARM_ONLY_TOOLS.has(tool)) return 'Farm Only';
  if (tool === 'pickaxe') return 'Farm / Woods / Cave';
  if (tool === 'rod') return 'Water Only';
  if (tool === 'net') return 'Outdoors Only';
  return 'Unavailable Here';
}
