import React from 'react';
import { useGameStore } from '@/store/game-store';
import { ACHIEVEMENT_DEFS_LIST } from '@/core/departments/achievements';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { INFLUENCE_PERK_COSTS } from '@/core/constants';
import type { InfluencePerkId } from '@/types/game-state';

const INFLUENCE_PERKS: { id: InfluencePerkId; name: string; description: string }[] = [
  { id: 'quick_start', name: 'Quick Start', description: 'Begin each run with 100 bonus credits.' },
  { id: 'research_boost', name: 'Research Boost', description: '+50% RP generation permanently.' },
  { id: 'lucky_expeditions', name: 'Lucky Expeditions', description: 'Expeditions always return credits.' },
];

export function AchievementPanel() {
  const achievements = useGameStore((s) => s.achievements);
  const buyInfluencePerk = useGameStore((s) => s.buyInfluencePerk);

  const available = achievements.totalInfluence - achievements.spentInfluence;

  return (
    <Panel title="🏆 Achievements">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Influence</div>
            <div className="text-2xl font-bold text-amber-400 font-mono">{available}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Earned</div>
            <div className="text-2xl font-bold text-slate-200 font-mono">
              {Object.values(achievements.earned).filter(Boolean).length} / {ACHIEVEMENT_DEFS_LIST.length}
            </div>
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Milestones</div>
          <div className="space-y-2">
            {ACHIEVEMENT_DEFS_LIST.map((def) => {
              const earned = !!achievements.earned[def.id];
              return (
                <div
                  key={def.id}
                  className={`flex items-center gap-3 p-2.5 rounded border ${
                    earned ? 'border-amber-600 bg-amber-950' : 'border-slate-700 opacity-60'
                  }`}
                >
                  <span className="text-lg">{earned ? '✅' : '⬜'}</span>
                  <div>
                    <div className="text-sm font-medium text-slate-200">{def.name}</div>
                    <div className="text-xs text-slate-500">{def.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-600 pt-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Influence Perks</div>
          <div className="space-y-2">
            {INFLUENCE_PERKS.map((perk) => {
              const owned = !!achievements.unlockedPerks[perk.id];
              const cost = INFLUENCE_PERK_COSTS[perk.id] ?? 999;
              const canBuy = !owned && available >= cost;
              return (
                <div
                  key={perk.id}
                  className={`border rounded p-2.5 flex justify-between items-center ${
                    owned ? 'border-amber-600 bg-amber-950' : 'border-slate-600'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-slate-200">{perk.name}</div>
                    <div className="text-xs text-slate-500">{perk.description}</div>
                  </div>
                  {owned ? (
                    <span className="text-amber-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                  ) : (
                    <Button onClick={() => buyInfluencePerk(perk.id)} disabled={!canBuy} className="ml-2 shrink-0">
                      {cost} INF
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
