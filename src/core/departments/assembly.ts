import type { PlanetState, Inventory } from '@/types/game-state';
import { ASSEMBLY_RECIPES } from '@/data/departments';

/** Check whether inventory has all required inputs for a recipe. */
function hasInputs(inv: Inventory, inputs: Partial<Record<string, number>>): boolean {
  return Object.entries(inputs).every(([id, qty]) => (inv[id as keyof Inventory] ?? 0) >= (qty ?? 0));
}

/** Add or subtract recipe quantities from inventory. */
function applyInputs(inv: Inventory, inputs: Partial<Record<string, number>>, sign: 1 | -1): Inventory {
  const next = { ...inv };
  for (const [id, qty] of Object.entries(inputs)) {
    next[id as keyof Inventory] = (next[id as keyof Inventory] ?? 0) + (qty ?? 0) * sign;
  }
  return next;
}

/** Set the active assembly recipe and reset progress. */
export function setAssemblyRecipe(planet: PlanetState, recipeId: string | null): PlanetState {
  return { ...planet, assembly: { activeRecipeId: recipeId, progressTicks: 0 } };
}

/**
 * Advance assembly by one tick.
 * At progressTicks === 0, verify inputs are available before starting (but do not consume yet).
 * On completion (progressTicks >= durationTicks), consume inputs, produce outputs, and reset.
 */
export function tickAssembly(planet: PlanetState, isPowered = true): PlanetState {
  if (!isPowered) return planet;
  const { activeRecipeId, progressTicks } = planet.assembly;
  if (!activeRecipeId) return planet;

  const recipe = ASSEMBLY_RECIPES.find((r) => r.id === activeRecipeId);
  if (!recipe) return planet;

  // Start new batch — verify inputs exist but do not consume yet
  if (progressTicks === 0) {
    if (!hasInputs(planet.inventory, recipe.inputs)) return planet;
    return {
      ...planet,
      assembly: { ...planet.assembly, progressTicks: 1 },
    };
  }

  const next = progressTicks + 1;

  // Batch complete — consume inputs, deliver outputs, reset progress
  if (next >= recipe.durationTicks) {
    let inv = applyInputs(planet.inventory, recipe.inputs, -1);
    inv = applyInputs(inv, recipe.outputs, 1);
    return {
      ...planet,
      inventory: inv,
      assembly: { ...planet.assembly, progressTicks: 0 },
    };
  }

  return { ...planet, assembly: { ...planet.assembly, progressTicks: next } };
}
