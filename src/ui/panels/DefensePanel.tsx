import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { getDefenseRating, getRaidStrength } from '@/core/departments/defense';
import { TURRET_COSTS, WALL_COSTS, MAX_TURRET_LEVEL, MAX_WALL_LEVEL, RAID_INTERVAL_TICKS } from '@/core/constants';

export function DefensePanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const mode = useGameStore((s) => s.settings?.mode ?? 'standard');
  const buyTurret = useGameStore((s) => s.buyTurretUpgrade);
  const buyWall = useGameStore((s) => s.buyWallUpgrade);

  const { turretLevel, wallLevel, raidTickCount, raidsSurvived, raidsLost } = planet.defense;
  const defenseRating = getDefenseRating(planet);
  const raidStrength = getRaidStrength(planet);
  const ticksUntilRaid = RAID_INTERVAL_TICKS - raidTickCount;

  const turretCost = turretLevel < MAX_TURRET_LEVEL ? TURRET_COSTS[turretLevel] : null;
  const wallCost = wallLevel < MAX_WALL_LEVEL ? WALL_COSTS[wallLevel] : null;
  const canBuyTurret = turretCost !== null && planet.credits >= turretCost;
  const canBuyWall = wallCost !== null && planet.credits >= wallCost;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Defense</h1>
      <p className="text-sm text-slate-400">Protect your planet from raids.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Defense Rating</div>
          <div className={`text-3xl font-bold font-mono ${defenseRating >= raidStrength ? 'text-green-400' : 'text-red-400'}`}>
            {defenseRating}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">vs raid strength {raidStrength}</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">
            {mode === 'standard' ? 'Next Raid' : 'Raids Disabled'}
          </div>
          <div className="text-3xl font-bold text-orange-400 font-mono">
            {mode === 'standard' ? `${ticksUntilRaid}s` : '—'}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            {raidsSurvived}W / {raidsLost}L
          </div>
        </Panel>
      </div>

      <Panel title="Turret Systems">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {turretLevel} / {MAX_TURRET_LEVEL}</div>
            <div className="text-xs text-slate-500 mt-0.5">+15 defense rating per level</div>
          </div>
          {turretCost !== null ? (
            <button
              onClick={buyTurret}
              disabled={!canBuyTurret}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyTurret ? 'bg-red-700 hover:bg-red-600 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({turretCost}C)
            </button>
          ) : (
            <span className="text-xs text-slate-500">MAX</span>
          )}
        </div>
      </Panel>

      <Panel title="Wall Fortifications">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {wallLevel} / {MAX_WALL_LEVEL}</div>
            <div className="text-xs text-slate-500 mt-0.5">+10 defense rating per level</div>
          </div>
          {wallCost !== null ? (
            <button
              onClick={buyWall}
              disabled={!canBuyWall}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyWall ? 'bg-slate-600 hover:bg-slate-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({wallCost}C)
            </button>
          ) : (
            <span className="text-xs text-slate-500">MAX</span>
          )}
        </div>
      </Panel>

      {mode !== 'standard' && (
        <Panel>
          <div className="text-sm text-slate-400 text-center py-1">
            Raids are disabled in {mode} mode.
          </div>
        </Panel>
      )}
    </div>
  );
}
