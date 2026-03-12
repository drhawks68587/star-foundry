import React from 'react';
import { useGameStore } from '@/store/game-store';
import { canGalacticExpand } from '@/core/departments/galactic';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { GALACTIC_EXPANSION_SECTOR_THRESHOLD, GALACTIC_PERK_COSTS } from '@/core/constants';
import type { GalacticPerkId } from '@/types/game-state';

const GALACTIC_PERKS: { id: GalacticPerkId; name: string; description: string }[] = [
  { id: 'galactic_trade', name: 'Galactic Trade Network', description: '+30% sell prices across all planets.' },
  { id: 'megastructure_boost', name: 'Megastructure Mastery', description: '+50% power from Fusion Plant and Antimatter Engine.' },
  { id: 'eternal_empire', name: 'Eternal Empire', description: 'All prestige layers grant +10% more points.' },
];

export function GalaxyPanel() {
  const state = useGameStore((s) => s);
  const planets = useGameStore((s) => s.planets);
  const colonizedPlanetIds = useGameStore((s) => s.colonizedPlanetIds);
  const galacticExpansion = useGameStore((s) => s.galacticExpansion);
  const sectorConquest = useGameStore((s) => s.sectorConquest);
  const performGalacticExpansion = useGameStore((s) => s.performGalacticExpansion);
  const buyGalacticPerk = useGameStore((s) => s.buyGalacticPerk);

  const canExpand = canGalacticExpand(state);
  const availableGp = galacticExpansion.totalGalacticPoints - galacticExpansion.spentGalacticPoints;
  const totalCredits = Object.values(planets).reduce((sum, p) => sum + (p.credits ?? 0), 0);

  return (
    <Panel title="🌌 Galaxy & Empire">
      <div className="space-y-4">
        {/* Empire stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Planets Colonized</div>
            <div className="text-2xl font-bold text-sky-400 font-mono">{colonizedPlanetIds.length}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Total Credits</div>
            <div className="text-2xl font-bold text-slate-200 font-mono">{Math.floor(totalCredits).toLocaleString()}</div>
          </div>
        </div>

        {/* Colony cards */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Colonies</div>
          <div className="space-y-2">
            {colonizedPlanetIds.map((id) => {
              const planet = planets[id];
              if (!planet) return null;
              return (
                <div key={id} className="border border-slate-600 rounded p-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-sm font-medium text-slate-200">{planet.name}</div>
                      <div className="text-xs text-slate-500 capitalize">{planet.typeId.replace('_', ' ')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono text-yellow-400">{Math.floor(planet.credits).toLocaleString()}C</div>
                      <div className="text-xs text-slate-500">{planet.mining.workers} workers</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Galactic Expansion — hidden until sectorConquestCount >= 2 */}
        {sectorConquest.sectorConquestCount >= GALACTIC_EXPANSION_SECTOR_THRESHOLD && (
          <div className="border-t border-slate-600 pt-4">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Galactic Expansion (Layer 3)</div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-slate-700 rounded p-3">
                <div className="text-xs text-slate-500">Galactic Points</div>
                <div className="text-2xl font-bold text-indigo-400 font-mono">{availableGp}</div>
              </div>
              <div className="bg-slate-700 rounded p-3">
                <div className="text-xs text-slate-500">Expansions</div>
                <div className="text-2xl font-bold text-slate-200 font-mono">{galacticExpansion.galacticExpansionCount}</div>
              </div>
            </div>
            <div className="border border-slate-600 rounded p-3 mb-3">
              <div className="text-sm font-medium text-slate-200 mb-1">Galactic Expansion</div>
              <div className="text-xs text-slate-500 mb-2">
                Requires {GALACTIC_EXPANSION_SECTOR_THRESHOLD} Sector Conquests. Resets everything — Sector Points convert to Galactic Points (×10).
              </div>
              <Button onClick={performGalacticExpansion} disabled={!canExpand} className="w-full" variant="accent">
                {canExpand ? 'Expand Galaxy' : `Need ${GALACTIC_EXPANSION_SECTOR_THRESHOLD} Sector Conquests`}
              </Button>
            </div>
            <div className="space-y-2">
              {GALACTIC_PERKS.map((perk) => {
                const owned = !!galacticExpansion.unlockedPerks[perk.id];
                const cost = GALACTIC_PERK_COSTS[perk.id] ?? 999;
                const canBuy = !owned && availableGp >= cost;
                return (
                  <div
                    key={perk.id}
                    className={`border rounded p-2.5 flex justify-between items-center ${
                      owned ? 'border-indigo-600 bg-indigo-950' : 'border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-200">{perk.name}</div>
                      <div className="text-xs text-slate-500">{perk.description}</div>
                    </div>
                    {owned ? (
                      <span className="text-indigo-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                    ) : (
                      <Button onClick={() => buyGalacticPerk(perk.id)} disabled={!canBuy} className="ml-2 shrink-0">
                        {cost} GP
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {sectorConquest.sectorConquestCount < GALACTIC_EXPANSION_SECTOR_THRESHOLD && (
          <div className="border border-dashed border-slate-700 rounded p-4 text-center">
            <div className="text-slate-500 text-sm">🔒 Galactic Expansion unlocks after {GALACTIC_EXPANSION_SECTOR_THRESHOLD} Sector Conquests</div>
            <div className="text-xs text-slate-600 mt-1">Current: {sectorConquest.sectorConquestCount} conquest(s)</div>
          </div>
        )}
      </div>
    </Panel>
  );
}
