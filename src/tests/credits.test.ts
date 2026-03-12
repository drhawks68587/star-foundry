import { describe, it, expect } from 'vitest';
import { sellResource } from '@/core/departments/credits';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';

describe('sellResource', () => {
  it('sells iron_ingot for 10 credits each', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_ingot: 5 } };
    const after = sellResource(p, 'iron_ingot', 5);
    expect(after.credits).toBe(50);
    expect(after.inventory.iron_ingot).toBe(0);
  });

  it('sells iron_gear for 50 credits each', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_gear: 2 } };
    expect(sellResource(p, 'iron_gear', 2).credits).toBe(100);
  });

  it('is a no-op if zero inventory', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(sellResource(p, 'iron_ingot', 1).credits).toBe(0);
  });

  it('clamps sell amount to available inventory', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), inventory: { iron_ingot: 3 } };
    const after = sellResource(p, 'iron_ingot', 999);
    expect(after.credits).toBe(30); // 3 × 10C
    expect(after.inventory.iron_ingot).toBe(0);
  });

  it('applies gear_value_1 bonus when selling iron_gear (+20C)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { iron_gear: 1 },
      tech: { researchPoints: 0, unlockedNodes: { gear_value_1: true }, labEquipmentLevel: 0 },
    };
    const result = sellResource(p, 'iron_gear', 1);
    expect(result.credits).toBe(70); // 50 base + 20 bonus
  });
});
