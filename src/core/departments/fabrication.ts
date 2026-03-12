import type { PlanetState, Inventory } from '@/types/game-state';
import { FABRICATION_RECIPES } from '@/data/departments';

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

export function setFabricationRecipe(planet: PlanetState, recipeId: string | null): PlanetState {
  return { ...planet, fabrication: { activeRecipeId: recipeId, progressTicks: 0 } };
}

export function tickFabrication(planet: PlanetState, isPowered = true, speedMultiplier = 1.0): PlanetState {
  if (!isPowered) return planet;
  const { activeRecipeId, progressTicks } = planet.fabrication;
  if (!activeRecipeId) return planet;

  const recipe = FABRICATION_RECIPES.find((r) => r.id === activeRecipeId);
  if (!recipe) return planet;

  // Start new batch
  if (progressTicks === 0) {
    if (!hasInputs(planet.inventory, recipe.inputs)) return planet;
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.inputs, -1),
      fabrication: { ...planet.fabrication, progressTicks: 1 },
    };
  }

  const next = progressTicks + 1;
  // Apply tech speed bonuses then conveyor multiplier
  const baseDuration = recipe.durationTicks - (planet.tech.unlockedNodes.fabrication_speed_1 ? 1 : 0);
  const autoMult = planet.tech.unlockedNodes.fabrication_auto ? (1 - 0.3) : 1.0;
  const stellarMult = planet.tech.unlockedNodes.stellar_forge ? 0.5 : 1.0;
  const effectiveDuration = Math.max(1, Math.ceil(baseDuration * speedMultiplier * autoMult * stellarMult));

  // Batch complete — deliver output
  if (next >= effectiveDuration) {
    return {
      ...planet,
      inventory: applyInputs(planet.inventory, recipe.outputs, 1),
      fabrication: { ...planet.fabrication, progressTicks: 0 },
    };
  }

  return { ...planet, fabrication: { ...planet.fabrication, progressTicks: next } };
}
