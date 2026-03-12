import { describe, it, expect } from 'vitest';
import { setSmeltingRecipe, tickSmelting } from '@/core/departments/smelting';
import { createInitialPlanet } from '@/core/state';
import { SMELTING_RECIPES } from '@/data/departments';
import type { PlanetState } from '@/types/game-state';

const RECIPE = SMELTING_RECIPES[0]; // smelt_iron_ingot: 2 iron_ore + 1 coal → 1 iron_ingot, 3 ticks

describe('setSmeltingRecipe', () => {
  it('sets the active recipe and resets progress', () => {
    const p = createInitialPlanet('p1', 'Test');
    const after = setSmeltingRecipe(p, RECIPE.id);
    expect(after.smelting.activeRecipeId).toBe(RECIPE.id);
    expect(after.smelting.progressTicks).toBe(0);
  });

  it('clears recipe when passed null', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), smelting: { activeRecipeId: RECIPE.id, progressTicks: 2 } };
    const after = setSmeltingRecipe(p, null);
    expect(after.smelting.activeRecipeId).toBeNull();
    expect(after.smelting.progressTicks).toBe(0);
  });
});

describe('tickSmelting', () => {
  it('is a no-op with no active recipe', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickSmelting(p)).toEqual(p);
  });

  it('is a no-op when inputs are insufficient', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 } };
    expect(tickSmelting(p).smelting.progressTicks).toBe(0);
  });

  it('consumes inputs at batch start and advances progress', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 10, coal: 5 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    const after = tickSmelting(p);
    expect(after.smelting.progressTicks).toBe(1);
    expect(after.inventory.iron_ore).toBe(8); // 2 consumed
    expect(after.inventory.coal).toBe(4);     // 1 consumed
  });

  it('outputs product and resets after durationTicks', () => {
    let p: PlanetState = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 10, coal: 5 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 3; i++) p = tickSmelting(p); // 3 ticks = durationTicks
    expect(p.inventory.iron_ingot).toBe(1);
    expect(p.smelting.progressTicks).toBe(0);
  });

  it('auto-starts next batch if inputs remain after completion', () => {
    let p: PlanetState = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { iron_ore: 20, coal: 10 },
      smelting: { activeRecipeId: RECIPE.id, progressTicks: 0 },
    };
    for (let i = 0; i < 3; i++) p = tickSmelting(p); // complete batch 1
    const after = tickSmelting(p); // start batch 2
    expect(after.smelting.progressTicks).toBe(1);
    expect(after.inventory.iron_ore).toBe(16); // 20 - 2 - 2
  });
});
