import React from 'react';
import { Sidebar } from './Sidebar';
import { useGameStore } from '@/store/game-store';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { MiningPanel } from '@/ui/panels/MiningPanel';
import { SmeltingPanel } from '@/ui/panels/SmeltingPanel';
import { FabricationPanel } from '@/ui/panels/FabricationPanel';
import { InventoryPanel } from '@/ui/panels/InventoryPanel';
import { OfflineModal } from '@/ui/shared/OfflineModal';
import { PowerPanel } from '@/ui/panels/PowerPanel';
import { ResearchPanel } from '@/ui/panels/ResearchPanel';
import { AssemblyPanel } from '@/ui/panels/AssemblyPanel';
import { ColonyPanel } from '@/ui/panels/ColonyPanel';
import { PlanetPanel } from '@/ui/panels/PlanetPanel';
import { PrestigePanel } from '@/ui/panels/PrestigePanel';
import { SettingsPanel } from '@/ui/panels/SettingsPanel';
import { LogisticsPanel } from '@/ui/panels/LogisticsPanel';
import { DefensePanel } from '@/ui/panels/DefensePanel';
import { ExplorationPanel } from '@/ui/panels/ExplorationPanel';
import { AchievementPanel } from '@/ui/panels/AchievementPanel';
import { GalaxyPanel } from '@/ui/panels/GalaxyPanel';
import { ChallengePanel } from '@/ui/panels/ChallengePanel';
import { DevPanel } from '@/ui/panels/DevPanel';
import { TutorialOverlay } from '@/ui/shared/TutorialOverlay';

export function Layout() {
  const activePanel = useGameStore((s) => s.ui.activePanel);
  const credits = useGameStore((s) => s.planets[s.activePlanetId]?.credits ?? 0);

  return (
    <div className="flex h-screen bg-[#0B0F19] text-slate-300 relative">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 pointer-events-none"
        style={{ backgroundImage: "url('/assets/backgrounds/app_background.png')" }}
      />
      <div className="relative z-10 flex h-full w-full">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-12 bg-slate-800 border-b border-slate-700 flex items-center justify-center px-6 flex-shrink-0">
          <div className="w-full max-w-4xl flex items-center">
            <span className="text-sm text-slate-400">Credits:</span>
            <BigNumberDisplay value={credits} className="ml-2 text-base" />
            <span className="ml-1 text-sm text-slate-500">C</span>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6 flex justify-center">
          <div className="w-full max-w-4xl">
          {activePanel === 'mining' && <MiningPanel />}
          {activePanel === 'smelting' && <SmeltingPanel />}
          {activePanel === 'fabrication' && <FabricationPanel />}
          {activePanel === 'assembly' && <AssemblyPanel />}
          {activePanel === 'colony' && <ColonyPanel />}
          {activePanel === 'inventory' && <InventoryPanel />}
          {activePanel === 'power' && <PowerPanel />}
          {activePanel === 'research' && <ResearchPanel />}
          {activePanel === 'planets' && <PlanetPanel />}
          {activePanel === 'prestige' && <PrestigePanel />}
          {activePanel === 'logistics' && <LogisticsPanel />}
          {activePanel === 'defense' && <DefensePanel />}
          {activePanel === 'exploration' && <ExplorationPanel />}
          {activePanel === 'achievements' && <AchievementPanel />}
          {activePanel === 'galaxy' && <GalaxyPanel />}
          {activePanel === 'challenge' && <ChallengePanel />}
          {activePanel === 'settings' && <SettingsPanel />}
          {activePanel === 'dev' && <DevPanel />}
          </div>
        </main>
      </div>
      </div>
    <OfflineModal />
    <TutorialOverlay />
    </div>
  );
}
