import React from 'react';
import { useGameStore } from '@/store/game-store';
import type { ActivePanel } from '@/types/game-state';

const NAV = [
  { id: 'mining' as ActivePanel, label: 'Mining', icon: '⛏', activeClass: 'text-blue-400 bg-blue-950 border-blue-500' },
  { id: 'smelting' as ActivePanel, label: 'Smelting', icon: '🔥', activeClass: 'text-orange-400 bg-orange-950 border-orange-500' },
  { id: 'fabrication' as ActivePanel, label: 'Fabrication', icon: '⚙', activeClass: 'text-slate-200 bg-slate-700 border-slate-500' },
  { id: 'assembly' as ActivePanel, label: 'Assembly', icon: '🏭', activeClass: 'text-purple-400 bg-purple-950 border-purple-500' },
  { id: 'colony' as ActivePanel, label: 'Colony', icon: '🏘', activeClass: 'text-green-400 bg-green-950 border-green-500' },
  { id: 'inventory' as ActivePanel, label: 'Inventory', icon: '📦', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-600' },
  { id: 'power' as ActivePanel, label: 'Power', icon: '⚡', activeClass: 'text-green-400 bg-green-950 border-green-600' },
  { id: 'research' as ActivePanel, label: 'Research', icon: '🔬', activeClass: 'text-purple-400 bg-purple-950 border-purple-600' },
  { id: 'planets' as ActivePanel, label: 'Planets', icon: '🪐', activeClass: 'text-sky-400 bg-sky-950 border-sky-500' },
  { id: 'logistics' as ActivePanel, label: 'Logistics', icon: '📦', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-600' },
  { id: 'defense' as ActivePanel, label: 'Defense', icon: '🛡', activeClass: 'text-red-400 bg-red-950 border-red-500' },
  { id: 'exploration' as ActivePanel, label: 'Exploration', icon: '🔭', activeClass: 'text-sky-400 bg-sky-950 border-sky-500' },
  { id: 'prestige' as ActivePanel, label: 'Prestige', icon: '🌟', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
  { id: 'achievements' as ActivePanel, label: 'Achievements', icon: '🏆', activeClass: 'text-amber-400 bg-amber-950 border-amber-500' },
  { id: 'galaxy' as ActivePanel, label: 'Galaxy', icon: '🌌', activeClass: 'text-indigo-400 bg-indigo-950 border-indigo-500' },
  { id: 'challenge' as ActivePanel, label: 'Challenges', icon: '⚔️', activeClass: 'text-red-400 bg-red-950 border-red-500' },
  { id: 'settings' as ActivePanel, label: 'Settings', icon: '⚙', activeClass: 'text-slate-400 bg-slate-700 border-slate-500' },
  { id: 'dev' as ActivePanel, label: 'Dev Tools', icon: '🔧', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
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
      <nav className="flex-1 px-2 py-3 space-y-1">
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
              <span>{item.icon}</span>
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
