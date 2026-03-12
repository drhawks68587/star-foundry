import React from 'react';
import { useGameStore } from '@/store/game-store';
import { calculateEp, EP_SKILL_COSTS, canExpand, canSectorConquest } from '@/core/departments/prestige';
import type { EpSkillId, SectorPerkId } from '@/types/game-state';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { SECTOR_CONQUEST_EXPANSION_THRESHOLD, SECTOR_PERK_COSTS } from '@/core/constants';

const EP_SKILLS: { id: EpSkillId; name: string; description: string }[] = [
  { id: 'swift_mining', name: 'Swift Mining', description: '+25% mining output per worker' },
  { id: 'efficient_smelting', name: 'Efficient Smelting', description: '-10% smelting batch duration' },
  { id: 'expert_workers', name: 'Expert Workers', description: 'Colony grows 50% faster' },
  { id: 'power_surplus', name: 'Power Surplus', description: '+20% power capacity from all sources' },
  { id: 'credits_multiplier', name: 'Credit Surge', description: 'Double all sell prices' },
];

const SECTOR_PERKS: { id: SectorPerkId; name: string; description: string }[] = [
  { id: 'auto_colonize', name: 'Auto Colonize', description: 'New planets colonize automatically on expansion' },
  { id: 'fast_research', name: 'Fast Research', description: '-20% tech unlock cost' },
  { id: 'sector_mining_boost', name: 'Sector Mining Boost', description: '+50% mining speed across all planets' },
];

export function PrestigePanel() {
  const prestige = useGameStore((s) => s.prestige);
  const sectorConquest = useGameStore((s) => s.sectorConquest);
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const state = useGameStore((s) => s);
  const expandSolarSystem = useGameStore((s) => s.expandSolarSystem);
  const buyEpSkill = useGameStore((s) => s.buyEpSkill);
  const performSectorConquest = useGameStore((s) => s.performSectorConquest);
  const buySectorPerk = useGameStore((s) => s.buySectorPerk);

  const availableSp = sectorConquest.totalSectorPoints - sectorConquest.spentSectorPoints;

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

        {/* Sector Conquest */}
        <div className="border-t border-slate-600 pt-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Sector Conquest (Layer 2)</div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="bg-slate-700 rounded p-3">
              <div className="text-xs text-slate-500">Sector Points</div>
              <div className="text-2xl font-bold text-purple-400 font-mono">{availableSp}</div>
            </div>
            <div className="bg-slate-700 rounded p-3">
              <div className="text-xs text-slate-500">Conquests</div>
              <div className="text-2xl font-bold text-slate-200 font-mono">{sectorConquest.sectorConquestCount}</div>
            </div>
          </div>
          <div className="border border-slate-600 rounded p-3 mb-3">
            <div className="text-sm font-medium text-slate-200 mb-1">Perform Sector Conquest</div>
            <div className="text-xs text-slate-500 mb-2">
              Requires {SECTOR_CONQUEST_EXPANSION_THRESHOLD} expansions (current: {prestige.expansionCount}).
              Resets everything — EP converts to Sector Points.
            </div>
            <Button
              onClick={performSectorConquest}
              disabled={!canSectorConquest(state)}
              className="w-full"
              variant="accent"
            >
              {canSectorConquest(state) ? 'Conquer Sector' : `Need ${SECTOR_CONQUEST_EXPANSION_THRESHOLD} Expansions`}
            </Button>
          </div>
          <div className="space-y-2">
            {SECTOR_PERKS.map((perk) => {
              const owned = !!sectorConquest.unlockedPerks[perk.id];
              const cost = SECTOR_PERK_COSTS[perk.id] ?? 999;
              const canBuy = !owned && availableSp >= cost;
              return (
                <div
                  key={perk.id}
                  className={`border rounded p-2.5 flex justify-between items-center ${
                    owned ? 'border-purple-600 bg-purple-950' : 'border-slate-600'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-slate-200">{perk.name}</div>
                    <div className="text-xs text-slate-500">{perk.description}</div>
                  </div>
                  {owned ? (
                    <span className="text-purple-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                  ) : (
                    <Button onClick={() => buySectorPerk(perk.id)} disabled={!canBuy} className="ml-2 shrink-0">
                      {cost} SP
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
