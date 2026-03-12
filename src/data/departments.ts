import type { ResourceId } from '@/types/game-state';

export interface Recipe {
  id: string;
  name: string;
  inputs: Partial<Record<ResourceId, number>>;
  outputs: Partial<Record<ResourceId, number>>;
  /** Duration in ticks (1 tick = 1 second) */
  durationTicks: number;
}

export const SMELTING_RECIPES: Recipe[] = [
  {
    id: 'smelt_iron_ingot',
    name: 'Iron Ingot',
    inputs: { iron_ore: 2, coal: 1 },
    outputs: { iron_ingot: 1 },
    durationTicks: 3,
  },
];

export const FABRICATION_RECIPES: Recipe[] = [
  {
    id: 'fab_iron_gear',
    name: 'Iron Gear',
    inputs: { iron_ingot: 1 },
    outputs: { iron_gear: 1 },
    durationTicks: 5,
  },
];
