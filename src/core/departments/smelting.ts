import type { PlanetState, Inventory } from '@/types/game-state';
import { SMELTING_RECIPES } from '@/data/departments';

function hasInputs(inv: Inventory, inputs: Partial<Record<string, number>>): boolean {
  return Object.entries(inputs).every(([id, qty]) => (inv[id as keyof Inventory] ?? 0) >= (qty ?? 0));
}

function applyInputs(inv: Inventory, inputs: Partial<Record<string, number>>, sign: 1 | -1): Inventory {
  const next = { ...inv };
  for (const [id, qty] of Object.entries(inputs)) {
    next[id as keyof Inventory] = (next[id as keyof Inventory] ?? 0) + (qty ?? 0) * sign;
  }
  return next;
}

export function setSmeltingRecipe(planet: PlanetState, recipeId: string | null): PlanetState {
  return { ...planet, smelting: { activeRecipeId: recipeId, progressTicks: 0 } };
}

export function tickSmelting(planet: PlanetState, isPowered = true, speedMultiplier = 1.0): PlanetState {
  if (!isPowered) return planet;
  const { activeRecipeId, progressTicks } = planet.smelting;
  if (!activeRecipeId) return planet;

  const recipe = SMELTING_RECIPES.find((r) => r.id === activeRecipeId);
  if (!recipe) return planet;

  // Effective duration: speedMultiplier < 1 means faster (fewer ticks needed)
  const effectiveDuration = Math.max(1, Math.ceil(recipe.durationTicks * speedMultiplier));

  // Start new batch
  if (progressTicks === 0) {
    if (!hasInputs(planet.inventory, recipe.inputs)) return planet;
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.inputs, -1),
      smelting: { ...planet.smelting, progressTicks: 1 },
    };
  }

  const next = progressTicks + 1;

  // Batch complete — deliver output
  if (next >= effectiveDuration) {
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.outputs, 1),
      smelting: { ...planet.smelting, progressTicks: 0 },
    };
  }

  return { ...planet, smelting: { ...planet.smelting, progressTicks: next } };
}
