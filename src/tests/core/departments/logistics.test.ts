import { describe, it, expect } from 'vitest';
import {
  getStorageCapacity,
  getConveyorSpeedMultiplier,
  buyWarehouseUpgrade,
  buyConveyorUpgrade,
  capInventoryToStorage,
} from '@/core/departments/logistics';
import type { PlanetState } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('getStorageCapacity', () => {
  it('returns base 200 at warehouse level 0', () => {
    expect(getStorageCapacity(makePlanet())).toBe(200);
  });

  it('returns 600 at warehouse level 1', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 1, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(600);
  });

  it('returns 1000 at warehouse level 2', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 2, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(1000);
  });

  it('returns 1400 at warehouse level 3', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 3, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(1400);
  });
});

describe('getConveyorSpeedMultiplier', () => {
  it('returns 1.0 at level 0', () => {
    expect(getConveyorSpeedMultiplier(makePlanet())).toBe(1.0);
  });

  it('returns 0.8 at level 1 (20% faster)', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 1 } });
    expect(getConveyorSpeedMultiplier(p)).toBeCloseTo(0.8);
  });

  it('returns 0.6 at level 2 (40% faster)', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 2 } });
    expect(getConveyorSpeedMultiplier(p)).toBeCloseTo(0.6);
  });
});

describe('buyWarehouseUpgrade', () => {
  it('returns null if already at max level', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 3, conveyorLevel: 0 }, credits: 9999 });
    expect(buyWarehouseUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 100 });
    expect(buyWarehouseUpgrade(p)).toBeNull();
  });

  it('upgrades level 0→1 and deducts 200C', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 500 });
    const updated = buyWarehouseUpgrade(p)!;
    expect(updated.logistics.warehouseLevel).toBe(1);
    expect(updated.credits).toBe(300);
  });

  it('upgrades level 1→2 and deducts 500C', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 1, conveyorLevel: 0 }, credits: 600 });
    const updated = buyWarehouseUpgrade(p)!;
    expect(updated.logistics.warehouseLevel).toBe(2);
    expect(updated.credits).toBe(100);
  });
});

describe('buyConveyorUpgrade', () => {
  it('returns null if already at max level', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 2 }, credits: 9999 });
    expect(buyConveyorUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 50 });
    expect(buyConveyorUpgrade(p)).toBeNull();
  });

  it('upgrades level 0→1 and deducts 150C', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 300 });
    const updated = buyConveyorUpgrade(p)!;
    expect(updated.logistics.conveyorLevel).toBe(1);
    expect(updated.credits).toBe(150);
  });
});

describe('capInventoryToStorage', () => {
  it('leaves inventory unchanged when within capacity', () => {
    const p = makePlanet({ inventory: { iron_ore: 100 } });
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(100);
  });

  it('caps inventory to storage capacity', () => {
    const p = makePlanet({ inventory: { iron_ore: 999 } }); // base cap = 200
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(200);
  });

  it('caps all resource slots independently', () => {
    const p = makePlanet({ inventory: { iron_ore: 999, coal: 999 } });
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(200);
    expect(capped.inventory.coal).toBe(200);
  });
});
