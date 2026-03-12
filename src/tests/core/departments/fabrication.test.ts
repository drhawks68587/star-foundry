import { describe, it, expect } from 'vitest';
import { setFabricationRecipe, tickFabrication } from '@/core/departments/fabrication';
import { createInitialPlanet } from '@/core/state';
import { FABRICATION_RECIPES } from '@/data/departments';
import type { PlanetState } from '@/types/game-state';

const RECIPE = FABRICATION_RECIPES[0]; // fab_iron_gear: iron_ingot ×1 → iron_gear, 5 ticks

describe('setFabricationRecipe', () => {
  it('sets the active recipe and resets progress', () => {
    const p = createInitialPlanet('p1', 'Test');
    const after = setFabricationRecipe(p, RECIPE.id);
    expect(after.fabrication.activeRecipeId).toBe(RECIPE.id);
    expect(after.fabrication.progressTicks).toBe(0);
  });

  it('clears recipe when passed null', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), fabrication: { activeRecipeId: RECIPE.id, progressTicks: 2 } };
    const after = setFabricationRecipe(p, null);
    expect(after.fabrication.activeRecipeId).toBeNull();
    expect(after.fabrication.progressTicks).toBe(0);
  });
});

describe('tickFabrication', () => {
  it('is a no-op with no active recipe', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickFabrication(p)).toEqual(p);
  });

  it('is a no-op when inputs are insufficient', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), fabrication: { activeRecipeId: RECIPE.id, progressTicks: 0 } };
    expect(tickFabrication(p).fabrication.progressTicks).toBe(0);
  });

  it('consumes inputs at batch start and advances progress', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ingot: 5 },
      fabrication: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    const after = tickFabrication(p);
    expect(after.fabrication.progressTicks).toBe(1);
    expect(after.inventory.iron_ingot).toBe(4); // 1 consumed
  });

  it('produces iron_gear after 5 ticks', () => {
    let p: PlanetState = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ingot: 3 },
      fabrication: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 5; i++) p = tickFabrication(p);
    expect(p.inventory.iron_gear).toBe(1);
    expect(p.inventory.iron_ingot).toBe(2); // 3 - 1
  });

  it('auto-starts next batch if inputs remain after completion', () => {
    let p: PlanetState = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ingot: 10 },
      fabrication: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 5; i++) p = tickFabrication(p); // complete batch 1
    const after = tickFabrication(p); // start batch 2
    expect(after.fabrication.progressTicks).toBe(1);
    expect(after.inventory.iron_ingot).toBe(8); // 10 - 1 - 1
  });
});

describe('tickFabrication with fabrication_speed_1 tech', () => {
  it('completes iron_gear batch in 4 ticks instead of 5 with tech', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { iron_ingot: 5 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
      tech: { researchPoints: 0, unlockedNodes: { fabrication_speed_1: true }, labEquipmentLevel: 0 },
    };
    // Tick 1: starts batch (consumes iron_ingot), progressTicks=1
    // Tick 2: progressTicks=2
    // Tick 3: progressTicks=3 — NOT complete (need 4 ticks total)
    let result = p;
    for (let i = 0; i < 3; i++) result = tickFabrication(result);
    expect(result.inventory.iron_gear ?? 0).toBe(0);

    // Tick 4: next=4 >= effectiveDuration(4) → complete!
    result = tickFabrication(result);
    expect(result.inventory.iron_gear ?? 0).toBe(1);
  });
});
