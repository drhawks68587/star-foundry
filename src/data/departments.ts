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
  {
    id: 'smelt_copper_ingot',
    name: 'Copper Ingot',
    inputs: { copper_ore: 2 },
    outputs: { copper_ingot: 1 },
    durationTicks: 3,
  },
  {
    id: 'smelt_steel_ingot',
    name: 'Steel Ingot',
    inputs: { iron_ingot: 1, coal: 1 },
    outputs: { steel_ingot: 1 },
    durationTicks: 5,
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
  {
    id: 'fab_circuit',
    name: 'Circuit',
    inputs: { copper_ingot: 1, iron_gear: 1 },
    outputs: { circuit: 1 },
    durationTicks: 8,
  },
  {
    id: 'fab_steel_plate',
    name: 'Steel Plate',
    inputs: { steel_ingot: 2 },
    outputs: { steel_plate: 1 },
    durationTicks: 6,
  },
];

export const ASSEMBLY_RECIPES: Recipe[] = [
  {
    id: 'asm_automation_unit',
    name: 'Automation Unit',
    inputs: { circuit: 1, steel_plate: 1 },
    outputs: { automation_unit: 1 },
    durationTicks: 12,
  },
];
