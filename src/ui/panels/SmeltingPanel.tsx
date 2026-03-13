import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { GameIcon } from '@/ui/shared';
import { SMELTING_RECIPES } from '@/data/departments';
import { RESOURCES } from '@/data/resources';

export function SmeltingPanel() {
  const activeRecipeId = useGameStore((s) => s.planets[s.activePlanetId].smelting.activeRecipeId);
  const progressTicks = useGameStore((s) => s.planets[s.activePlanetId].smelting.progressTicks);
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const setRecipe = useGameStore((s) => s.setSmeltingRecipe);
  const sell = useGameStore((s) => s.sellResource);

  const activeRecipe = SMELTING_RECIPES.find((r) => r.id === activeRecipeId);
  const progress = activeRecipe && progressTicks > 0
    ? progressTicks / activeRecipe.durationTicks : 0;

  function canStart(recipe: typeof SMELTING_RECIPES[0]) {
    return Object.entries(recipe.inputs).every(([id, qty]) => (inventory[id as keyof typeof inventory] ?? 0) >= (qty ?? 0));
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Smelting Operations</h1>
      <p className="text-sm text-slate-400">Refine raw ore into usable ingots.</p>

      <Panel title="Recipes">
        {SMELTING_RECIPES.map((recipe) => {
          const isActive = activeRecipeId === recipe.id;
          return (
            <div
              key={recipe.id}
              className={`p-3 rounded border mb-2 last:mb-0 ${isActive ? 'border-orange-500 bg-orange-950/20' : 'border-slate-600 hover:border-slate-500'}`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-medium text-slate-200">{recipe.name}</span>
                <Button onClick={() => setRecipe(isActive ? null : recipe.id)} variant={isActive ? 'accent' : 'secondary'} className="text-xs py-1">
                  {isActive ? 'Stop' : 'Start'}
                </Button>
              </div>
              <div className="text-xs text-slate-500 space-x-2">
                <span>In: {Object.entries(recipe.inputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>→</span>
                <span>Out: {Object.entries(recipe.outputs).map(([id, q]) => `${q}× ${RESOURCES[id as keyof typeof RESOURCES]?.name}`).join(', ')}</span>
                <span>· {recipe.durationTicks}s</span>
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
              Smelting: <span className="font-medium text-orange-400">{activeRecipe.name}</span>
            </div>
            <ProgressBar
              value={progress}
              color="bg-orange-500"
              label={progressTicks > 0 ? `${progressTicks} / ${activeRecipe.durationTicks}s` : 'Waiting for inputs...'}
            />
          </div>
        </Panel>
      )}

      <Panel title="Output">
        {(['iron_ingot'] as const).map((id) => {
          const def = RESOURCES[id];
          const qty = inventory[id] ?? 0;
          return (
            <div key={id} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <GameIcon category="resources" id={id} size="xs" />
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
