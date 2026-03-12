import { describe, it, expect } from 'vitest';
import { tickAssembly, setAssemblyRecipe } from '@/core/departments/assembly';
import { createInitialPlanet } from '@/core/state';

describe('Assembly', () => {
  it('does nothing when no recipe selected', () => {
    const p = createInitialPlanet('p1', 'Test');
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('does nothing when powered off', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 0 },
    };
    const result = tickAssembly(p, false);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('does not start without required inputs', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 0 },
    };
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('advances progress when powered and inputs available', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { circuit: 1, steel_plate: 1 },
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 0 },
    };
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(1);
  });

  it('completes batch on tick 12: consumes inputs, produces output, resets progress', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { circuit: 2, steel_plate: 2 },
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 11 },
    };
    const result = tickAssembly(p, true);
    expect(result.assembly.progressTicks).toBe(0);
    expect(result.inventory.automation_unit).toBe(1);
    expect(result.inventory.circuit).toBe(1);
    expect(result.inventory.steel_plate).toBe(1);
  });

  it('setAssemblyRecipe resets progress and sets new recipe', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 7 },
    };
    const result = setAssemblyRecipe(p, null);
    expect(result.assembly.activeRecipeId).toBeNull();
    expect(result.assembly.progressTicks).toBe(0);
  });

  it('does not progress in subsequent ticks if inputs run out after batch completes', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      inventory: { circuit: 1, steel_plate: 1 },
      assembly: { activeRecipeId: 'asm_automation_unit', progressTicks: 11 },
    };
    const afterBatch = tickAssembly(p, true);
    expect(afterBatch.inventory.automation_unit).toBe(1);
    // inventory now has circuit: 0, steel_plate: 0
    const secondTick = tickAssembly(afterBatch, true);
    expect(secondTick.assembly.progressTicks).toBe(0); // should not have advanced
  });
});
