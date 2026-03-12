import { describe, it, expect } from 'vitest';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import {
  getPowerCapacity,
  getPowerDemand,
  canPowerSmelting,
  canPowerFabrication,
  tickCoalPlant,
} from '@/core/departments/power';

describe('getPowerCapacity', () => {
  it('returns MANUAL_GENERATOR_POWER (10) without coal plant', () => {
    const p = createInitialPlanet('t', 'T');
    expect(getPowerCapacity(p)).toBe(10);
  });

  it('returns 25 with coal plant purchased (10+15)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      power: { coalPlantPurchased: true, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
    };
    expect(getPowerCapacity(p)).toBe(25);
  });

  it('returns 35 with coal plant + coal_plant_upgrade tech (10+15+10)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      power: { coalPlantPurchased: true, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
      tech: { researchPoints: 0, unlockedNodes: { coal_plant_upgrade: true }, labEquipmentLevel: 0 },
    };
    expect(getPowerCapacity(p)).toBe(35);
  });

  it('returns 25 with solar_panel tech and no coal plant (10+15)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 0, unlockedNodes: { solar_panel: true }, labEquipmentLevel: 0 },
    };
    expect(getPowerCapacity(p)).toBe(25);
  });

  it('returns 50 with coal plant + coal_plant_upgrade + solar_panel (10+15+10+15)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      power: { coalPlantPurchased: true, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
      tech: { researchPoints: 0, unlockedNodes: { coal_plant_upgrade: true, solar_panel: true }, labEquipmentLevel: 0 },
    };
    expect(getPowerCapacity(p)).toBe(50);
  });
});

describe('getPowerDemand', () => {
  it('returns 0 with no workers and no active departments', () => {
    const p = createInitialPlanet('t', 'T');
    expect(getPowerDemand(p)).toBe(0);
  });

  it('returns 2 per passive mining worker', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
    };
    expect(getPowerDemand(p)).toBe(2);
  });

  it('adds 4 for active smelting recipe', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(4);
  });

  it('adds 4 for active fabrication recipe', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(4);
  });

  it('sums all active: 1 worker + smelting + fab = 10', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(10);
  });
});

describe('canPowerSmelting', () => {
  it('true when capacity covers mining + smelting', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8 >= 4 → true
    expect(canPowerSmelting(p)).toBe(true);
  });

  it('false when workers consume too much for smelting to fit', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 4, maxWorkers: 4, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    // capacity=10, mining=8, available=2 < 4 → false
    expect(canPowerSmelting(p)).toBe(false);
  });
});

describe('canPowerFabrication', () => {
  it('true: 1 worker + smelting + fab exactly hits 10 capacity', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8; smelting=4, for fab: 8-4=4 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });

  it('false: 2 workers + smelting + fab exceeds manual generator capacity', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 2, maxWorkers: 2, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=4, available=6; smelting=4, for fab: 6-4=2 < 4 → false
    expect(canPowerFabrication(p)).toBe(false);
  });

  it('true: 2 workers + everything with coal plant purchased', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 2, maxWorkers: 2, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
    };
    // capacity=25, mining=4, available=21; for fab: 21-4=17 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });

  it('true: fabrication alone (no smelting active) with 1 worker', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8; smelting not active=0, for fab: 8 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });
});

describe('tickCoalPlant', () => {
  it('does nothing when coal plant not purchased', () => {
    const p = createInitialPlanet('t', 'T');
    expect(tickCoalPlant(p)).toEqual(p);
  });

  it('increments tickCount when coal is available', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 5 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(1);
    expect(result.inventory.coal).toBe(5); // not consumed yet
  });

  it('consumes 1 coal and resets counter at COAL_PLANT_COAL_CADENCE (tick 3)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 5 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 2, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false }, // next tick is 3
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(0);
    expect(result.inventory.coal).toBe(4);
  });

  it('resets counter but does not go below 0 coal when starved', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 0 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 2, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(0);
    expect(result.inventory.coal).toBe(0);
  });
});
