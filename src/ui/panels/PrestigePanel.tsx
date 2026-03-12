import React from 'react';
import { useGameStore } from '@/store/game-store';
import { calculateEp, EP_SKILL_COSTS, canExpand } from '@/core/departments/prestige';
import type { EpSkillId } from '@/types/game-state';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

const EP_SKILLS: { id: EpSkillId; name: string; description: string }[] = [
  { id: 'swift_mining', name: 'Swift Mining', description: '+25% mining output per worker' },
  { id: 'efficient_smelting', name: 'Efficient Smelting', description: '-10% smelting batch duration' },
  { id: 'expert_workers', name: 'Expert Workers', description: 'Colony grows 50% faster' },
  { id: 'power_surplus', name: 'Power Surplus', description: '+20% power capacity from all sources' },
  { id: 'credits_multiplier', name: 'Credit Surge', description: 'Double all sell prices' },
];

export function PrestigePanel() {
  const prestige = useGameStore((s) => s.prestige);
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const expandSolarSystem = useGameStore((s) => s.expandSolarSystem);
  const buyEpSkill = useGameStore((s) => s.buyEpSkill);

  const availableEp = prestige.totalEp - prestige.spentEp;
  const previewEp = calculateEp(planet.credits);

  return (
    <Panel title="🌟 Solar System Expansion">
      <div className="space-y-4">
        {/* EP display */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Available EP</div>
            <div className="text-2xl font-bold text-yellow-400 font-mono">{availableEp}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Expansions</div>
            <div className="text-2xl font-bold text-slate-200 font-mono">{prestige.expansionCount}</div>
          </div>
        </div>

        {/* Expand button */}
        <div className="border border-slate-600 rounded p-3">
          <div className="text-sm font-medium text-slate-200 mb-1">Expand to New Solar System</div>
          <div className="text-xs text-slate-500 mb-2">
            Reset this planet to earn {previewEp} EP. Best credits: {prestige.allTimeBestCredits.toLocaleString()}C.
            Planet tech is preserved.
          </div>
          <Button
            onClick={expandSolarSystem}
            disabled={!canExpand(prestige)}
            className="w-full"
            variant="accent"
          >
            {previewEp > 0 ? `Expand (+${previewEp} EP)` : 'Need 1,000+ Credits to Expand'}
          </Button>
        </div>

        {/* EP Skill Tree */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">EP Skills</div>
          <div className="space-y-2">
            {EP_SKILLS.map((skill) => {
              const owned = !!prestige.unlockedSkills[skill.id];
              const cost = EP_SKILL_COSTS[skill.id];
              const canBuy = !owned && availableEp >= cost;
              return (
                <div
                  key={skill.id}
                  className={`border rounded p-2.5 flex justify-between items-center ${
                    owned ? 'border-yellow-600 bg-yellow-950' : 'border-slate-600'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-slate-200">{skill.name}</div>
                    <div className="text-xs text-slate-500">{skill.description}</div>
                  </div>
                  {owned ? (
                    <span className="text-yellow-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                  ) : (
                    <Button onClick={() => buyEpSkill(skill.id)} disabled={!canBuy} className="ml-2 shrink-0">
                      {cost} EP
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
