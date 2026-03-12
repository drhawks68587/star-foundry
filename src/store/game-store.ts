import { create } from 'zustand';
import type { GameState, ActivePanel, TechNodeId, PlanetTypeId, EpSkillId, GameMode, SectorPerkId, GalacticPerkId, InfluencePerkId, ChallengeModifierId } from '@/types/game-state';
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
import { unlockTech as unlockTechCore, buyLabEquipment as buyLabEquipmentCore } from '@/core/departments/research';
import { saveToLocalStorage, loadFromLocalStorage, exportSave, importSave, hardReset } from '@/core/save/save';
import { canExpand, performExpansion, buyEpSkill as buyEpSkillCore, canSectorConquest, performSectorConquest as performSectorConquestCore, buySectorPerk as buySectorPerkCore } from '@/core/departments/prestige';
import { buyWarehouseUpgrade as buyWarehouseUpgradeCore, buyConveyorUpgrade as buyConveyorUpgradeCore } from '@/core/departments/logistics';
import { buyTurretUpgrade as buyTurretUpgradeCore, buyWallUpgrade as buyWallUpgradeCore } from '@/core/departments/defense';
import { startExpedition as startExpeditionCore } from '@/core/departments/exploration';
import { canGalacticExpand, performGalacticExpansion as performGalacticExpansionCore, buyGalacticPerk as buyGalacticPerkCore } from '@/core/departments/galactic';
import { buyInfluencePerk as buyInfluencePerkCore } from '@/core/departments/achievements';
import { startChallenge as startChallengeCore } from '@/core/departments/challenge';
import { advanceTutorial as advanceTutorialCore, dismissTutorial as dismissTutorialCore } from '@/core/departments/tutorial';
import { NUCLEAR_REACTOR_COST, FUSION_PLANT_COST, ANTIMATTER_ENGINE_COST, QUICK_START_BONUS, TICK_MS as _TICK_MS } from '@/core/constants';
import { TECH_TREE } from '@/data/tech-tree';
import type { ResourceId } from '@/types/game-state';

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
  buyLabEquipment(): void;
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
  performGalacticExpansion(): void;
  buyGalacticPerk(perkId: GalacticPerkId): void;
  buyInfluencePerk(perkId: InfluencePerkId): void;
  startChallenge(id: ChallengeModifierId): void;
  advanceTutorial(): void;
  dismissTutorial(): void;
  buyNuclearReactor(): void;
  buyFusionPlant(): void;
  buyAntimatterEngine(): void;
  exportSave(): string;
  importSave(json: string): boolean;
  hardReset(): void;
  // Dev tools
  devGrantResource(resourceId: ResourceId, amount: number): void;
  devGrantCredits(amount: number): void;
  devGrantRP(amount: number): void;
  devUnlockAllTech(): void;
  devUnlockTech(nodeId: TechNodeId): void;
  devSetTickSpeed(multiplier: number): void;
  devSetPopulation(pop: number): void;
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

      // Build per-planet credit breakdown
      const byPlanet: Record<string, number> = {};
      for (const id of Object.keys(withOffline.planets)) {
        const before = saved.planets[id]?.credits ?? 0;
        const after = withOffline.planets[id]?.credits ?? 0;
        const delta = after - before;
        if (delta > 0) byPlanet[id] = delta;
      }

      // Only show modal if meaningful offline time elapsed (> 10 ticks)
      const offlineGains = ticks > 10 ? { ticks, creditsGained, byPlanet } : null;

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

  buyLabEquipment() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = buyLabEquipmentCore(planet);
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

  performGalacticExpansion() {
    set((s) => {
      if (!canGalacticExpand(s as GameState)) return s;
      return performGalacticExpansionCore(s as GameState) as GameStore;
    });
  },

  buyGalacticPerk(perkId: GalacticPerkId) {
    set((s) => {
      const updated = buyGalacticPerkCore(s.galacticExpansion, perkId);
      if (!updated) return s;
      return { ...s, galacticExpansion: updated };
    });
  },

  buyInfluencePerk(perkId: InfluencePerkId) {
    set((s) => {
      const updated = buyInfluencePerkCore(s.achievements, perkId);
      if (!updated) return s;
      return { ...s, achievements: updated };
    });
  },

  startChallenge(id: ChallengeModifierId) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const updated = startChallengeCore(s.challenge, id, planet.tickCount);
      if (!updated) return s;
      return { ...s, challenge: updated };
    });
  },

  advanceTutorial() {
    set((s) => ({ ...s, tutorial: advanceTutorialCore(s.tutorial) }));
  },

  dismissTutorial() {
    set((s) => ({ ...s, tutorial: dismissTutorialCore(s.tutorial) }));
  },

  buyNuclearReactor() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      if (!planet.tech.unlockedNodes.nuclear_reactor) return s;
      if (planet.power.nuclearReactorPurchased) return s;
      if (planet.credits < NUCLEAR_REACTOR_COST) return s;
      const updated = { ...planet, credits: planet.credits - NUCLEAR_REACTOR_COST, power: { ...planet.power, nuclearReactorPurchased: true } };
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyFusionPlant() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      if (!planet.tech.unlockedNodes.dyson_sphere) return s;
      if (planet.power.fusionPlantPurchased) return s;
      if (planet.credits < FUSION_PLANT_COST) return s;
      const updated = { ...planet, credits: planet.credits - FUSION_PLANT_COST, power: { ...planet.power, fusionPlantPurchased: true } };
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  buyAntimatterEngine() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      if (!planet.tech.unlockedNodes.endgame_ascension) return s;
      if (planet.power.antimatterEnginePurchased) return s;
      if (planet.credits < ANTIMATTER_ENGINE_COST) return s;
      const updated = { ...planet, credits: planet.credits - ANTIMATTER_ENGINE_COST, power: { ...planet.power, antimatterEnginePurchased: true } };
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
    });
  },

  exportSave(): string {
    return exportSave(get() as GameState);
  },

  importSave(json: string): boolean {
    const loaded = importSave(json);
    if (!loaded) return false;
    set({ ...(loaded as GameStore), ui: { ...loaded.ui, loaded: true, offlineGains: null } });
    return true;
  },

  hardReset() {
    hardReset();
    const fresh = createInitialState();
    set({ ...(fresh as GameStore), ui: { ...fresh.ui, loaded: true } });
  },

  // ── Dev tools ─────────────────────────────────────────────────
  devGrantResource(resourceId: ResourceId, amount: number) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const current = planet.inventory[resourceId] ?? 0;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, inventory: { ...planet.inventory, [resourceId]: current + amount } } } };
    });
  },

  devGrantCredits(amount: number) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, credits: planet.credits + amount } } };
    });
  },

  devGrantRP(amount: number) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, tech: { ...planet.tech, researchPoints: planet.tech.researchPoints + amount } } } };
    });
  },

  devUnlockAllTech() {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const allNodes: Partial<Record<TechNodeId, boolean>> = {};
      for (const node of TECH_TREE) allNodes[node.id] = true;
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, tech: { ...planet.tech, unlockedNodes: { ...planet.tech.unlockedNodes, ...allNodes } } } } };
    });
  },

  devUnlockTech(nodeId: TechNodeId) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, tech: { ...planet.tech, unlockedNodes: { ...planet.tech.unlockedNodes, [nodeId]: true } } } } };
    });
  },

  devSetTickSpeed(multiplier: number) {
    // Store the multiplier — the game loop reads it
    set((s) => ({ ...s, _devTickMultiplier: multiplier }));
  },

  devSetPopulation(pop: number) {
    set((s) => {
      const planet = s.planets[s.activePlanetId];
      const maxPop = Math.max(planet.colony.maxPopulation, pop);
      return { ...s, planets: { ...s.planets, [s.activePlanetId]: { ...planet, colony: { ...planet.colony, population: pop, maxPopulation: maxPop } } } };
    });
  },
}));
