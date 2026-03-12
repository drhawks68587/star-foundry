import type { ResourceId } from '@/types/game-state';

export interface ResourceDef {
  id: ResourceId;
  name: string;
  /** Tailwind color class for value display */
  color: string;
  /** Sell price in credits (whole number). 0 = not sellable. */
  sellPrice: number;
}

export const RESOURCES: Record<ResourceId, ResourceDef> = {
  iron_ore: {
    id: 'iron_ore',
    name: 'Iron Ore',
    color: 'text-slate-400',
    sellPrice: 1,
  },
  coal: {
    id: 'coal',
    name: 'Coal',
    color: 'text-slate-500',
    sellPrice: 1,
  },
  iron_ingot: {
    id: 'iron_ingot',
    name: 'Iron Ingot',
    color: 'text-slate-300',
    sellPrice: 10,
  },
  iron_gear: {
    id: 'iron_gear',
    name: 'Iron Gear',
    color: 'text-blue-300',
    sellPrice: 50,
  },
};
