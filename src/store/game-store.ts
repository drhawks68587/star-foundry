import { create } from 'zustand';
import type { GameState, ActivePanel, TechNodeId, PlanetTypeId, EpSkillId, GameMode, SectorPerkId } from '@/types/game-state';
import type { PlanetState } from '@/types/game-state';
import { PLANET_TYPES_BY_ID } from '@/data/planets';
import { TICK_MS, OFFLINE_CAP_HOURS, COAL_PLANT_COST } from '@/core/constants';
import { createInitialState, createInitialPlanet } from '@/core/state';
import { tick, calculateOfflineProgress } from '@/core/engine/tick';
import { clickMine, buyMiner } from '@/core/departments/mining';
import { setSmeltingRecipe } from '@/core/departments/smelting';
import { setFabricationRecipe } from '@/core/departments/fabrication';
import { setAssemblyRecipe as setAssemblyRecipeCore } from '@/core/departments/assembly';
import { sellResource } from '@/core/departments/credits';
import { unlockTech as unlockTechCore } from '@/core/departments/research';
import { saveToLocalStorage, loadFromLocalStorage } from '@/core/save/save';
import { canExpand, performExpansion, buyEpSkill as buyEpSkillCore, canSectorConquest, performSectorConquest as performSectorConquestCore, buySectorPerk as buySectorPerkCore } from '@/core/departments/prestige';
import { buyWarehouseUpgrade as buyWarehouseUpgradeCore, buyConveyorUpgrade as buyConveyorUpgradeCore } from '@/core/departments/logistics';
import { buyTurretUpgrade as buyTurretUpgradeCore, buyWallUpgrade as buyWallUpgradeCore } from '@/core/departments/defense';
import { startExpedition as startExpeditionCore } from '@/core/departments/exploration';

type GameStore = GameState & {
  tickOnce(): void;
  load(): void;
  save(): void;
  setActivePanel(panel: ActivePanel): void;
  clickMine(): void;
  buyMiner(): void;
  buyCoalPlant(): void;
  setSmeltingRecipe(recipeId: string | null): void;
  setFabricationRecipe(recipeId: string | null): void;
  setAssemblyRecipe(recipeId: string | null): void;
  sellResource(resourceId: string, amount: number): void;
  dismissOfflineModal(): void;
  unlockTech(nodeId: TechNodeId): void;
  colonizePlanet(typeId: PlanetTypeId): void;
  switchPlanet(planetId: string): void;
  expandSolarSystem(): void;
  buyEpSkill(skillId: EpSkillId): void;
  setGameMode(mode: GameMode): void;
  buyWarehouseUpgrade(): void;
  buyConveyorUpgrade(): void;
  buyTurretUpgrade(): void;
  buyWallUpgrade(): void;
  startExpedition(): void;
  performSectorConquest(): void;
  buySectorPerk(perkId: SectorPerkId): void;
};

function withPlanet(
  state: GameStore,
  fn: (planet: PlanetState) => PlanetState
): Partial<GameStore> {
  const planet = state.planets[state.activePlanetId];
  const updated = fn(planet);
  return { planets: { ...state.planets, [state.activePlanetId]: updated } };
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...createInitialState(),

  tickOnce() {
    set((s) => tick(s as GameState) as GameStore);
  },

  load() {
    const saved = loadFromLocalStorage();
    if (saved) {
      const planet = saved.planets[saved.activePlanetId];
      const lastSavedAt = planet?.lastSavedAt ?? Date.now();
      const capMs = OFFLINE_CAP_HOURS * 60 * 60 * 1000;
      const elapsed = Math.min(Date.now() - lastSavedAt, capMs);
      const ticks = Math.floor(elapsed / TICK_MS);

      const withOffline = calculateOfflineProgress(saved, lastSavedAt);

      const beforeCredits = saved.planets[saved.activePlanetId]?.credits ?? 0;
      const afterCredits = withOffline.planets[withOffline.activePlanetId]?.credits ?? 0;
      const creditsGained = afterCredits - beforeCredits;

      // Only show modal if meaningful offline time elapsed (> 10 ticks)
      const offlineGains = ticks > 10 ? { ticks, creditsGained } : null;

      set({
        ...(withOffline as GameStore),
        ui: { ...withOffline.ui, loaded: true, offlineGains },
      });
    } else {
      set((s) => ({ ...s, ui: { ...s.ui, loaded: true, offlineGains: null } }));
    }
  },

  save() {
    const s = get();
    const planet = s.planets[s.activePlanetId];
    const toSave: GameState = {
      ...s,
      planets: { ...s.planets, [s.activePlanetId]: { ...planet, lastSavedAt: Date.now() } },
    };
    saveToLocalStorage(toSave);
  },

  setActivePanel(panel: ActivePanel) {
    set((s) => ({ ...s, ui: { ...s.ui, activePanel: panel } }));
  },

  clickMine() {
    set((s) => ({ ...s, ...withPlanet(s, (p) => clickMine(p)) }));
  },

  buyMiner() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyMiner(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyCoalPlant() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      if (planet.power.coalPlantPurchased) return s;
      if (planet.credits < COAL_PLANT_COST) return s;
      const updated = {
        ...planet,
        credits: planet.credits - COAL_PLANT_COST,
        power: { ...planet.power, coalPlantPurchased: true },
      };
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  setSmeltingRecipe(recipeId: string | null) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => setSmeltingRecipe(p, recipeId)) }));
  },

  setFabricationRecipe(recipeId: string | null) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => setFabricationRecipe(p, recipeId)) }));
  },

  setAssemblyRecipe(recipeId: string | null) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => setAssemblyRecipeCore(p, recipeId)) }));
  },

  sellResource(resourceId: string, amount: number) {
    set((s) => ({ ...s, ...withPlanet(s, (p) => sellResource(p, resourceId, amount)) }));
  },

  dismissOfflineModal() {
    set((s) => ({ ...s, ui: { ...s.ui, offlineGains: null } }));
  },

  unlockTech(nodeId: TechNodeId) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const costMult = s.sectorConquest?.unlockedPerks?.fast_research ? 0.8 : 1.0;
      const updated = unlockTechCore(planet, nodeId, costMult);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  colonizePlanet(typeId: PlanetTypeId) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const typeDef = PLANET_TYPES_BY_ID[typeId];
      if (!typeDef) return s;
      if (planet.credits < typeDef.colonizeCost) return s;
      if (typeDef.requiredTechNode && !planet.tech.unlockedNodes[typeDef.requiredTechNode]) return s;
      const newId = `planet-${Date.now()}`;
      const planetNames: Record<string, string[]> = {
        rocky: ['Iron Ridge', 'Stone Harbor', 'Dustfall', 'Rockmore IV'],
        mineral_rich: ['Copperfield', 'Vein World', 'Orebelt Prime', 'Galena Station'],
      };
      const names = planetNames[typeId] ?? ['New Colony'];
      const name = names[Math.floor(Math.random() * names.length)];
      const newPlanet = createInitialPlanet(newId, name, typeId);
      return {
        ...s,
        planets: {
          ...s.planets,
          [s.activePlanetId]: { ...planet, credits: planet.credits - typeDef.colonizeCost },
          [newId]: newPlanet,
        },
        colonizedPlanetIds: [...s.colonizedPlanetIds, newId],
      };
    });
  },

  switchPlanet(planetId: string) {
    set((s) => {
      if (!s.planets[planetId]) return s;
      return { ...s, activePlanetId: planetId };
    });
  },

  expandSolarSystem() {
    set((s) => {
      if (!canExpand(s.prestige)) return s;
      // Update allTimeBestCredits before expansion
      const planet = s.planets[s.activePlanetId];
      const stateWithBest = {
        ...s,
        prestige: {
          ...s.prestige,
          allTimeBestCredits: Math.max(s.prestige.allTimeBestCredits, planet.credits),
        },
      };
      return performExpansion(stateWithBest as GameState) as GameStore;
    });
  },

  buyEpSkill(skillId: EpSkillId) {
    set((s) => {
      const updated = buyEpSkillCore(s.prestige, skillId);
      if (!updated) return s;
      return { ...s, prestige: updated };
    });
  },

  setGameMode(mode: GameMode) {
    set((s) => ({ ...s, settings: { mode } }));
  },

  buyWarehouseUpgrade() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyWarehouseUpgradeCore(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyConveyorUpgrade() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyConveyorUpgradeCore(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyTurretUpgrade() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyTurretUpgradeCore(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyWallUpgrade() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyWallUpgradeCore(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  startExpedition() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = startExpeditionCore(planet);
      if (!updated) return s;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  performSectorConquest() {
    set((s) => {
      if (!canSectorConquest(s as GameState)) return s;
      return performSectorConquestCore(s as GameState) as GameStore;
    });
  },

  buySectorPerk(perkId: SectorPerkId) {
    set((s) => {
      const updated = buySectorPerkCore(s.sectorConquest, perkId);
      if (!updated) return s;
      return { ...s, sectorConquest: updated };
    });
  },
}));
