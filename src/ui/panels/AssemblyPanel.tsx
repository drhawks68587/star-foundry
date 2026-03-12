import React from 'react';
import { useGameStore } from '@/store/game-store';
import { ASSEMBLY_RECIPES } from '@/data/departments';
import { RESOURCES } from '@/data/resources';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';

/** Panel for assembling advanced products (e.g. Automation Units) from fabricated components. */
export function AssemblyPanel() {
  const activeRecipeId = useGameStore((s) => s.planets[s.activePlanetId].assembly.activeRecipeId);
  const progressTicks = useGameStore((s) => s.planets[s.activePlanetId].assembly.progressTicks);
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const setAssemblyRecipe = useGameStore((s) => s.setAssemblyRecipe);
  const sell = useGameStore((s) => s.sellResource);

  const activeRecipe = ASSEMBLY_RECIPES.find((r) => r.id === activeRecipeId);
  const progress = activeRecipe && progressTicks > 0
    ? progressTicks / activeRecipe.durationTicks : 0;

  /** Check whether the player has enough inputs to start a recipe. */
  function canStart(recipe: typeof ASSEMBLY_RECIPES[0]) {
    return Object.entries(recipe.inputs).every(
      ([id, qty]) => (inventory[id as keyof typeof inventory] ?? 0) >= (qty ?? 0)
    );
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Assembly</h1>
      <p className="text-sm text-slate-400">Combine components into advanced products.</p>

      <Panel title="Recipes">
        {ASSEMBLY_RECIPES.map((recipe) => {
          const isActive = activeRecipeId === recipe.id;
          return (
            <div
              key={recipe.id}
              className={`p-3 rounded border mb-2 last:mb-0 ${isActive ? 'border-purple-500 bg-purple-950/20' : 'border-slate-600 hover:border-slate-500'}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-200">{recipe.name}</span>
                <Button
                  onClick={() => setAssemblyRecipe(isActive ? null : recipe.id)}
                  variant={isActive ? 'accent' : 'secondary'}
                  className="text-xs py-1"
                >
                  {isActive ? 'Stop' : 'Start'}
                </Button>
              </div>
              <div className="text-xs text-slate-500 space-x-2">
                <span>In: {Object.entries(recipe.inputs).map(([id, q]) => `${q}\u00d7 ${RESOURCES[id as keyof typeof RESOURCES]?.name ?? id}`).join(', ')}</span>
                <span>&rarr;</span>
                <span>Out: {Object.entries(recipe.outputs).map(([id, q]) => `${q}\u00d7 ${RESOURCES[id as keyof typeof RESOURCES]?.name ?? id}`).join(', ')}</span>
                <span>&middot; {recipe.durationTicks}s</span>
              </div>
              {!canStart(recipe) && !isActive && (
                <div className="text-xs text-red-400 mt-1">Insufficient inputs</div>
              )}
            </div>
          );
        })}
      </Panel>

      {activeRecipe && (
        <Panel title="Active Production">
          <div className="space-y-3">
            <div className="text-sm text-slate-300">
              Assembling: <span className="font-medium text-purple-400">{activeRecipe.name}</span>
            </div>
            <ProgressBar
              value={progress}
              color="bg-purple-500"
              label={progressTicks > 0 ? `${progressTicks} / ${activeRecipe.durationTicks}s` : 'Waiting for inputs...'}
            />
          </div>
        </Panel>
      )}

      <Panel title="Output">
        {(['automation_unit'] as const).map((id) => {
          const def = RESOURCES[id];
          const qty = inventory[id] ?? 0;
          return (
            <div key={id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`text-sm font-medium ${def.color}`}>{def.name}</span>
                <BigNumberDisplay value={qty} />
              </div>
              {qty > 0 && (
                <div className="flex gap-2">
                  <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">Sell 1 ({def.sellPrice}C)</Button>
                  <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">Sell All</Button>
                </div>
              )}
            </div>
          );
        })}
      </Panel>
    </div>
  );
}
