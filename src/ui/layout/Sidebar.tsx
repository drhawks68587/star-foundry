import React from 'react';
import { useGameStore } from '@/store/game-store';
import { GameIcon } from '@/ui/shared';
import type { ActivePanel } from '@/types/game-state';

const NAV: { id: ActivePanel; label: string; icon: string; deptIcon: string; activeClass: string }[] = [
  { id: 'mining', label: 'Mining', icon: '⛏', deptIcon: 'dept_mining', activeClass: 'text-blue-400 bg-blue-950 border-blue-500' },
  { id: 'smelting', label: 'Smelting', icon: '🔥', deptIcon: 'dept_smelting', activeClass: 'text-orange-400 bg-orange-950 border-orange-500' },
  { id: 'fabrication', label: 'Fabrication', icon: '⚙', deptIcon: 'dept_fabrication', activeClass: 'text-slate-200 bg-slate-700 border-slate-500' },
  { id: 'assembly', label: 'Assembly', icon: '🏭', deptIcon: 'dept_assembly', activeClass: 'text-purple-400 bg-purple-950 border-purple-500' },
  { id: 'colony', label: 'Colony', icon: '🏘', deptIcon: 'dept_colony', activeClass: 'text-green-400 bg-green-950 border-green-500' },
  { id: 'inventory', label: 'Inventory', icon: '📦', deptIcon: 'dept_inventory', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-600' },
  { id: 'power', label: 'Power', icon: '⚡', deptIcon: 'dept_power', activeClass: 'text-green-400 bg-green-950 border-green-600' },
  { id: 'research', label: 'Research', icon: '🔬', deptIcon: 'dept_research', activeClass: 'text-purple-400 bg-purple-950 border-purple-600' },
  { id: 'planets', label: 'Planets', icon: '🪐', deptIcon: 'dept_planets', activeClass: 'text-sky-400 bg-sky-950 border-sky-500' },
  { id: 'logistics', label: 'Logistics', icon: '📦', deptIcon: 'dept_logistics', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-600' },
  { id: 'defense', label: 'Defense', icon: '🛡', deptIcon: 'dept_defense', activeClass: 'text-red-400 bg-red-950 border-red-500' },
  { id: 'exploration', label: 'Exploration', icon: '🔭', deptIcon: 'dept_exploration', activeClass: 'text-sky-400 bg-sky-950 border-sky-500' },
  { id: 'prestige', label: 'Prestige', icon: '🌟', deptIcon: 'dept_prestige', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
  { id: 'achievements', label: 'Achievements', icon: '🏆', deptIcon: 'dept_achievements', activeClass: 'text-amber-400 bg-amber-950 border-amber-500' },
  { id: 'galaxy', label: 'Galaxy', icon: '🌌', deptIcon: 'dept_galaxy', activeClass: 'text-indigo-400 bg-indigo-950 border-indigo-500' },
  { id: 'challenge', label: 'Challenges', icon: '⚔️', deptIcon: 'dept_challenge', activeClass: 'text-red-400 bg-red-950 border-red-500' },
  { id: 'settings', label: 'Settings', icon: '⚙', deptIcon: 'dept_settings', activeClass: 'text-slate-400 bg-slate-700 border-slate-500' },
  { id: 'dev', label: 'Dev Tools', icon: '🔧', deptIcon: 'dept_dev', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
];

export function Sidebar() {
  const activePanel = useGameStore((s) => s.ui.activePanel);
  const setActivePanel = useGameStore((s) => s.setActivePanel);
  const activePlanetName = useGameStore((s) => s.planets[s.activePlanetId]?.name ?? 'Unknown');

  return (
    <aside className="w-52 flex-shrink-0 bg-slate-800 border-r border-slate-700 flex flex-col">
      <div className="px-4 py-5 border-b border-slate-700">
        <div className="text-lg font-bold text-slate-100 tracking-tight">⭐ Star Foundry</div>
        <div className="text-xs text-slate-500 font-mono mt-0.5">{activePlanetName}</div>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-1 overflow-y-auto">
        {NAV.map((item) => {
          const isActive = activePanel === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePanel(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-medium border transition-colors duration-150 ${
                isActive ? item.activeClass : 'text-slate-400 border-transparent hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              <GameIcon category="departments" id={item.deptIcon} size="sm" fallback={item.icon} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="px-4 py-3 border-t border-slate-700">
        <div className="text-xs text-slate-600 font-mono">v1.0.0</div>
      </div>
    </aside>
  );
}
