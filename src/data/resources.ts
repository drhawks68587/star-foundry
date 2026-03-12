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
  copper_ore: {
    id: 'copper_ore',
    name: 'Copper Ore',
    color: 'text-orange-400',
    sellPrice: 1,
  },
  copper_ingot: {
    id: 'copper_ingot',
    name: 'Copper Ingot',
    color: 'text-orange-300',
    sellPrice: 8,
  },
  steel_ingot: {
    id: 'steel_ingot',
    name: 'Steel Ingot',
    color: 'text-slate-200',
    sellPrice: 20,
  },
  circuit: {
    id: 'circuit',
    name: 'Circuit',
    color: 'text-emerald-400',
    sellPrice: 80,
  },
  steel_plate: {
    id: 'steel_plate',
    name: 'Steel Plate',
    color: 'text-slate-300',
    sellPrice: 35,
  },
  automation_unit: {
    id: 'automation_unit',
    name: 'Automation Unit',
    color: 'text-purple-400',
    sellPrice: 500,
  },
};
