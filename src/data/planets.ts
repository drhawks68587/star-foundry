import type { PlanetTypeDef } from '@/types/game-state';

export const PLANET_TYPES: PlanetTypeDef[] = [
  {
    id: 'rocky',
    name: 'Rocky World',
    description: 'Standard iron/copper/coal deposits. Your first planet type.',
    colonizeCost: 0,
    miningMultiplier: 1.0,
    requiredTechNode: null,
  },
  {
    id: 'mineral_rich',
    name: 'Mineral-Rich World',
    description: 'Abundant copper and iron. +50% ore yield. Requires Copper Seams research.',
    colonizeCost: 500,
    miningMultiplier: 1.5,
    requiredTechNode: 'copper_mining',
  },
];

export const PLANET_TYPES_BY_ID = Object.fromEntries(
  PLANET_TYPES.map((p) => [p.id, p])
) as Record<string, PlanetTypeDef>;
