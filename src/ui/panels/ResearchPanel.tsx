import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { TECH_TREE, type TechEra } from '@/data/tech-tree';
import type { TechNodeId } from '@/types/game-state';
import { GameIcon } from '@/ui/shared';
import { getRpPerTick } from '@/core/departments/research';
import { MAX_LAB_EQUIPMENT_LEVEL, LAB_EQUIPMENT_COSTS, LAB_EQUIPMENT_RP_BONUS, RESEARCH_BOOST_MULT } from '@/core/constants';

const ERA_CONFIG: Record<TechEra, { label: string; color: string }> = {
  frontier: { label: 'Frontier Era', color: 'text-blue-400' },
  industrial: { label: 'Industrial Era', color: 'text-orange-400' },
  electric: { label: 'Electric Era', color: 'text-yellow-400' },
  automation: { label: 'Automation Era', color: 'text-green-400' },
  space: { label: 'Space Era', color: 'text-sky-400' },
  stellar: { label: 'Stellar Era', color: 'text-purple-400' },
};

const ERAS: TechEra[] = ['frontier', 'industrial', 'electric', 'automation', 'space', 'stellar'];

/** Displays the full tech tree grouped by era, allowing the player to spend RP. */
export function ResearchPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const tech = planet.tech;
  const unlockTech = useGameStore((s) => s.unlockTech);
  const buyLabEquipment = useGameStore((s) => s.buyLabEquipment);
  const influenceBoost = useGameStore((s) => s.achievements?.unlockedPerks?.research_boost ? RESEARCH_BOOST_MULT : 1.0);

  const rp = Math.floor(tech.researchPoints);
  const unlocked = tech.unlockedNodes;
  const rpPerTick = getRpPerTick(planet, influenceBoost);
  const labLevel = tech.labEquipmentLevel ?? 0;
  const labMaxed = labLevel >= MAX_LAB_EQUIPMENT_LEVEL;
  const labCost = labMaxed ? 0 : LAB_EQUIPMENT_COSTS[labLevel];
  const canAffordLab = !labMaxed && planet.credits >= labCost;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Research</h1>
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-400">Research Points:</span>
        <span className="font-mono font-bold text-purple-400 text-xl">{rp} RP</span>
        <span className="text-xs text-slate-600 font-mono">+{rpPerTick.toFixed(2)}/sec</span>
      </div>

      {/* Lab Equipment Upgrades */}
      <Panel>
        <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Lab Equipment (Level {labLevel}/{MAX_LAB_EQUIPMENT_LEVEL})</div>
        <div className="text-sm text-slate-400 mb-2">
          Each level adds +{LAB_EQUIPMENT_RP_BONUS}/tick base RP generation.
          {labLevel > 0 && <span className="text-purple-400 ml-1">(Current bonus: +{(labLevel * LAB_EQUIPMENT_RP_BONUS).toFixed(2)}/tick)</span>}
        </div>
        {labMaxed ? (
          <div className="text-xs text-green-400">Fully upgraded</div>
        ) : (
          <Button onClick={buyLabEquipment} disabled={!canAffordLab} variant="secondary" className="text-sm">
            Upgrade to Level {labLevel + 1} ({labCost.toLocaleString()} C)
          </Button>
        )}
      </Panel>

      {ERAS.map((era) => {
        const nodes = TECH_TREE.filter((n) => n.era === era);
        const { label, color } = ERA_CONFIG[era];
        return (
          <Panel key={era} title={label}>
            <div className={`text-xs font-mono font-bold mb-3 tracking-widest ${color}`}>
              {label.toUpperCase()}
            </div>
            <div className="space-y-3">
              {nodes.map((node) => {
                const isUnlocked = !!unlocked[node.id as TechNodeId];
                const prereqsMet = node.requires.every((req) => unlocked[req as TechNodeId]);
                const canAfford = rp >= node.cost;
                const canUnlock = !isUnlocked && prereqsMet && canAfford;

                return (
                  <div
                    key={node.id}
                    className={`flex items-start justify-between gap-4 py-2 border-b border-slate-700 last:border-0 transition-opacity ${
                      !prereqsMet ? 'opacity-40' : ''
                    }`}
                  >
                    <GameIcon
                      category="tech"
                      id={`tech_${node.id}`}
                      size="md"
                      className={`flex-shrink-0 ${isUnlocked ? '' : !prereqsMet ? 'grayscale opacity-30' : 'grayscale opacity-60'}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-medium ${isUnlocked ? 'text-green-400' : 'text-slate-200'}`}>
                        {isUnlocked && '✓ '}{node.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {node.description}
                      </div>
                      {!prereqsMet && node.requires.length > 0 && (
                        <div className="text-xs text-slate-600 mt-0.5">
                          Requires: {node.requires.join(', ')}
                        </div>
                      )}
                    </div>
                    <div className="flex-shrink-0 flex items-center gap-2">
                      <span className="text-xs font-mono text-purple-400 whitespace-nowrap">
                        {node.cost} RP
                      </span>
                      {!isUnlocked && (
                        <Button
                          onClick={() => unlockTech(node.id as TechNodeId)}
                          disabled={!canUnlock}
                          variant="secondary"
                          className="text-xs py-1 px-2"
                        >
                          Research
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
