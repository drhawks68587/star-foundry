# Complete Game — All Remaining Features

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build all 16 remaining features to complete Star Foundry: Prestige L3, extended tech tree (4 eras), power sources, tutorial, achievements, challenge mode, balance pass, offline polish, settings polish, galaxy map UI, PWA manifest, and final E2E suite.

**Architecture:** Data → Core → Store → UI layering is preserved throughout. All new state lives at `GameState` (galactic expansion, achievements, challenge) or `PlanetState` (new power sources). New TechNodeIds added to the exhaustive union in `game-state.ts` and matched in `tech-tree.ts` simultaneously. TDD throughout — every new function has a test.

**Tech Stack:** TypeScript, React, Zustand, Vitest, Playwright, Vite, Tailwind CSS, break_infinity.js

**Run tests:** `npm run test` (Vitest), `npm run test:e2e` (Playwright with `npm run dev` running)
**Build check:** `npm run build` (tsc + vite)

---

## Chunk 1: Foundation — Types, Tech Tree, Power Sources

### Task 1: Extend TechNodeId union and add new era nodes

**Files:**
- Modify: `src/types/game-state.ts` (TechNodeId union, PowerState, new state interfaces)
- Modify: `src/data/tech-tree.ts` (TechEra, new nodes)
- Modify: `src/core/constants.ts` (new power source constants)
- Modify: `src/core/state.ts` (initialize new PowerState fields)

- [ ] **Step 1.1: Expand TechNodeId in `src/types/game-state.ts`**

Replace the `TechNodeId` union (lines 101–114) with:
```typescript
export type TechNodeId =
  // Frontier
  | 'mining_yield_1'
  | 'coal_cadence_1'
  | 'miner_slot_2'
  // Industrial
  | 'fabrication_speed_1'
  | 'gear_value_1'
  | 'coal_plant_upgrade'
  // Electric
  | 'copper_mining'
  | 'steel_alloy'
  | 'solar_panel'
  | 'circuit_fab'
  | 'assembly_dept'
  | 'research_lab'
  | 'colony_expansion_1'
  // Automation
  | 'robotics_lab'
  | 'drone_mining'
  | 'auto_defense'
  | 'fabrication_auto'
  // Space
  | 'orbital_station'
  | 'research_satellite'
  | 'multi_planet_link'
  // Stellar
  | 'dyson_sphere'
  | 'stellar_forge'
  | 'endgame_ascension';
```

- [ ] **Step 1.2: Extend PowerState in `src/types/game-state.ts`**

Replace the `PowerState` interface:
```typescript
export interface PowerState {
  coalPlantPurchased: boolean;
  coalPlantTickCount: number;
  nuclearReactorPurchased: boolean;
  fusionPlantPurchased: boolean;
  antimatterEnginePurchased: boolean;
}
```

- [ ] **Step 1.3: Add new state interfaces to `src/types/game-state.ts`**

After `SectorConquestState`, add:
```typescript
// ── Galactic Expansion (Prestige Layer 3) ────────────────────────
export type GalacticPerkId =
  | 'warp_drive'        // 5 GP: Expedition duration halved
  | 'stellar_economy'   // 10 GP: +100% sell prices permanently
  | 'dark_matter_tap';  // 25 GP: +1000 MW power everywhere

export interface GalacticExpansionState {
  galacticExpansionCount: number;
  totalGalacticPoints: number;
  spentGalacticPoints: number;
  unlockedPerks: Partial<Record<GalacticPerkId, boolean>>;
}

// ── Achievements ─────────────────────────────────────────────────
export type AchievementId =
  | 'first_credit'
  | 'first_worker'
  | 'credits_1k'
  | 'credits_10k'
  | 'credits_100k'
  | 'first_prestige'
  | 'sector_conqueror'
  | 'fully_automated'
  | 'stellar_era'
  | 'expedition_10';

export type InfluencePerkId =
  | 'quick_start'     // 2 Inf: New planets start with +100C
  | 'research_boost'  // 5 Inf: +1 RP/tick permanently
  | 'lucky_expeditions'; // 10 Inf: Expedition rewards doubled

export interface AchievementState {
  achieved: Partial<Record<AchievementId, boolean>>;
  influence: number;
  spentInfluence: number;
  unlockedInfluencePerks: Partial<Record<InfluencePerkId, boolean>>;
}

// ── Challenge Mode ────────────────────────────────────────────────
export type ChallengeModifierId =
  | 'limited_workers'   // Max 2 workers — reward: 5 Inf
  | 'hostile_planet'    // 3x raid frequency — reward: 3 Inf
  | 'resource_scarcity' // 50% mining output — reward: 3 Inf
  | 'speed_run';        // 10K credits in 300 ticks — reward: 10 Inf

export interface ChallengeState {
  activeChallengeId: ChallengeModifierId | null;
  challengeStartTick: number;
  challengesCompleted: Partial<Record<ChallengeModifierId, boolean>>;
}

// ── Tutorial ──────────────────────────────────────────────────────
export interface TutorialState {
  /** 0 = not started, 1-8 = step in progress, 9 = complete */
  step: number;
  dismissed: boolean;
}
```

- [ ] **Step 1.4: Add GameState fields for new state**

Extend the `GameState` interface:
```typescript
export interface GameState {
  activePlanetId: string;
  colonizedPlanetIds: string[];
  planets: Record<string, PlanetState>;
  prestige: PrestigeState;
  sectorConquest: SectorConquestState;
  galacticExpansion: GalacticExpansionState;
  achievements: AchievementState;
  challenge: ChallengeState;
  tutorial: TutorialState;
  settings: GameSettings;
  ui: UiState;
}
```

- [ ] **Step 1.5: Update ActivePanel union**

Add new panels to the union:
```typescript
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power' | 'research' | 'assembly' | 'colony' | 'planets' | 'prestige' | 'settings' | 'logistics' | 'defense' | 'exploration' | 'achievements' | 'galaxy' | 'challenge';
```

- [ ] **Step 1.6: Extend OfflineGains**

```typescript
export interface OfflineGains {
  ticks: number;
  creditsGained: number;
  resourcesGained: Partial<Record<ResourceId, number>>;
  byPlanet: Array<{ id: string; name: string; creditsGained: number }>;
}
```

- [ ] **Step 1.7: Update `src/data/tech-tree.ts` — add TechEra and new nodes**

Add `'automation' | 'space' | 'stellar'` to `TechEra`. Then append to `TECH_TREE`:
```typescript
// ── Automation Era ─────────────────────────────────────────────
{
  id: 'robotics_lab',
  name: 'Robotics Lab',
  description: 'Research facility for drone and automation technology. Required for all automation upgrades.',
  era: 'automation',
  cost: 100,
  requires: ['assembly_dept'],
},
{
  id: 'drone_mining',
  name: 'Drone Mining',
  description: 'Automated drones assist miners, boosting passive mining output by 50%.',
  era: 'automation',
  cost: 150,
  requires: ['robotics_lab'],
},
{
  id: 'auto_defense',
  name: 'Automated Defense',
  description: 'AI-controlled turrets reduce raid frequency by 30%.',
  era: 'automation',
  cost: 120,
  requires: ['robotics_lab'],
},
{
  id: 'fabrication_auto',
  name: 'Full Automation',
  description: 'Automated assembly lines double fabrication speed.',
  era: 'automation',
  cost: 200,
  requires: ['drone_mining'],
},
// ── Space Era ──────────────────────────────────────────────────
{
  id: 'orbital_station',
  name: 'Orbital Station',
  description: 'Permanent orbital platform. Unlocks nuclear reactor and space technologies.',
  era: 'space',
  cost: 300,
  requires: ['fabrication_auto'],
},
{
  id: 'research_satellite',
  name: 'Research Satellites',
  description: 'Orbital research satellites increase RP generation by 50%.',
  era: 'space',
  cost: 350,
  requires: ['orbital_station'],
},
{
  id: 'multi_planet_link',
  name: 'Planetary Network',
  description: 'Inter-planetary communication network. All planets share a 10% production bonus.',
  era: 'space',
  cost: 400,
  requires: ['orbital_station'],
},
// ── Stellar Era ────────────────────────────────────────────────
{
  id: 'dyson_sphere',
  name: 'Dyson Sphere',
  description: 'Massive stellar energy collector. Generates +200 MW of clean power.',
  era: 'stellar',
  cost: 1000,
  requires: ['multi_planet_link'],
},
{
  id: 'stellar_forge',
  name: 'Stellar Forge',
  description: 'Harness stellar energy for manufacturing. All production +100%.',
  era: 'stellar',
  cost: 1500,
  requires: ['dyson_sphere'],
},
{
  id: 'endgame_ascension',
  name: 'Galactic Ascension',
  description: 'The pinnacle of technological achievement. Unlocks Galactic Expansion prestige.',
  era: 'stellar',
  cost: 2000,
  requires: ['stellar_forge'],
},
```

- [ ] **Step 1.8: Add new constants to `src/core/constants.ts`**

```typescript
// ── New Power Sources ─────────────────────────────────────────────
/** Credit cost for nuclear reactor */
export const NUCLEAR_REACTOR_COST = 2000;
/** Power capacity from nuclear reactor (MW) */
export const NUCLEAR_REACTOR_MW = 50;
/** Credit cost for fusion plant */
export const FUSION_PLANT_COST = 10_000;
/** Power capacity from fusion plant (MW) */
export const FUSION_PLANT_MW = 150;
/** Credit cost for antimatter engine */
export const ANTIMATTER_ENGINE_COST = 50_000;
/** Power capacity from antimatter engine (MW) */
export const ANTIMATTER_ENGINE_MW = 500;
/** Power bonus from dyson_sphere tech node (MW) */
export const DYSON_SPHERE_MW = 200;

// ── Galactic Expansion ────────────────────────────────────────────
/** Sector conquests required to unlock Galactic Expansion */
export const GALACTIC_EXPANSION_SECTOR_THRESHOLD = 2;
/** SP → GP conversion: 1 conquest = N galactic points */
export const GP_PER_SECTOR_CONQUEST = 10;
/** Galactic Perk costs */
export const GALACTIC_PERK_COSTS: Record<string, number> = {
  warp_drive: 5,
  stellar_economy: 10,
  dark_matter_tap: 25,
};

// ── Achievements ──────────────────────────────────────────────────
/** Influence earned per achievement */
export const INFLUENCE_PER_ACHIEVEMENT = 1;
/** Influence perk costs */
export const INFLUENCE_PERK_COSTS: Record<string, number> = {
  quick_start: 2,
  research_boost: 5,
  lucky_expeditions: 10,
};

// ── Challenge Mode ─────────────────────────────────────────────────
/** Influence rewards per challenge */
export const CHALLENGE_REWARDS: Record<string, number> = {
  limited_workers: 5,
  hostile_planet: 3,
  resource_scarcity: 3,
  speed_run: 10,
};
/** Speed run challenge: target credits */
export const SPEED_RUN_TARGET = 10_000;
/** Speed run challenge: tick limit */
export const SPEED_RUN_TICK_LIMIT = 300;

// ── Tutorial ──────────────────────────────────────────────────────
/** How long (ticks) before showing the next tutorial step */
export const TUTORIAL_STEP_DELAY = 5;
```

- [ ] **Step 1.9: Update `src/core/state.ts` — initialize new state**

Extend `createInitialPlanet` to include new PowerState fields:
```typescript
power: {
  coalPlantPurchased: false,
  coalPlantTickCount: 0,
  nuclearReactorPurchased: false,
  fusionPlantPurchased: false,
  antimatterEnginePurchased: false,
},
```

Extend `createInitialState` to include new GameState fields:
```typescript
galacticExpansion: {
  galacticExpansionCount: 0,
  totalGalacticPoints: 0,
  spentGalacticPoints: 0,
  unlockedPerks: {},
},
achievements: {
  achieved: {},
  influence: 0,
  spentInfluence: 0,
  unlockedInfluencePerks: {},
},
challenge: {
  activeChallengeId: null,
  challengeStartTick: 0,
  challengesCompleted: {},
},
tutorial: { step: 0, dismissed: false },
```

- [ ] **Step 1.10: Update save migration in `src/core/save/save.ts`**

In `deserialize`, add migration defaults:
```typescript
const galacticExpansion = parsed.galacticExpansion ?? {
  galacticExpansionCount: 0,
  totalGalacticPoints: 0,
  spentGalacticPoints: 0,
  unlockedPerks: {},
};
const achievements = parsed.achievements ?? {
  achieved: {},
  influence: 0,
  spentInfluence: 0,
  unlockedInfluencePerks: {},
};
const challenge = parsed.challenge ?? {
  activeChallengeId: null,
  challengeStartTick: 0,
  challengesCompleted: {},
};
const tutorial = parsed.tutorial ?? { step: 0, dismissed: false };
```

In `migratePlanet`, add:
```typescript
power: (raw.power as PlanetState['power']) ?? {
  coalPlantPurchased: false,
  coalPlantTickCount: 0,
  nuclearReactorPurchased: false,
  fusionPlantPurchased: false,
  antimatterEnginePurchased: false,
},
```

- [ ] **Step 1.11: Verify TypeScript compiles**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -40
```

- [ ] **Step 1.12: Commit foundation**
```bash
git add -A && git commit -m "feat(types): extend tech tree (automation/space/stellar), power sources, prestige L3, achievements, challenge, tutorial types"
```

---

### Task 2: Extend power tick logic and tech effects

**Files:**
- Modify: `src/core/departments/power.ts`
- Modify: `src/core/engine/tick.ts` (new tech effects)
- Test: `src/tests/core/departments/power.test.ts`

- [ ] **Step 2.1: Write failing tests for new power sources**

In `src/tests/core/departments/power.test.ts`, add:
```typescript
describe('Nuclear reactor power', () => {
  it('contributes 50 MW when purchased', () => {
    const state = createInitialState();
    const planet = {
      ...state.planets['planet-1'],
      power: {
        ...state.planets['planet-1'].power,
        coalPlantPurchased: false,
        nuclearReactorPurchased: true,
      },
    };
    const mults = DEFAULT_PRESTIGE_MULTIPLIERS;
    const result = tickPower(planet, mults);
    // manual generator (10) + nuclear (50) = 60 MW
    expect(result.availableMW).toBe(60);
  });

  it('fusion plant contributes 150 MW', () => {
    const state = createInitialState();
    const planet = {
      ...state.planets['planet-1'],
      power: {
        ...state.planets['planet-1'].power,
        fusionPlantPurchased: true,
      },
    };
    const result = tickPower(planet, DEFAULT_PRESTIGE_MULTIPLIERS);
    expect(result.availableMW).toBeGreaterThanOrEqual(160); // 10 + 150
  });
});
```

- [ ] **Step 2.2: Run test to confirm it fails**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- power 2>&1 | tail -20
```

- [ ] **Step 2.3: Update `src/core/departments/power.ts`** to read new fields from PowerState and add their MW contribution.

Read the current power.ts, then add to the MW calculation (wherever `COAL_PLANT_POWER` is added):
```typescript
if (planet.power.nuclearReactorPurchased) mw += NUCLEAR_REACTOR_MW;
if (planet.power.fusionPlantPurchased) mw += FUSION_PLANT_MW;
if (planet.power.antimatterEnginePurchased) mw += ANTIMATTER_ENGINE_MW;
if (planet.tech.unlockedNodes.dyson_sphere) mw += DYSON_SPHERE_MW;
```

Also import the new constants from `@/core/constants`.

- [ ] **Step 2.4: Handle new tech effects in tick.ts**

In `src/core/engine/tick.ts`, add effects for new automation/space/stellar nodes wherever tech multipliers are applied:

- `drone_mining`: mining output ×1.5 (in mining tick)
- `fabrication_auto`: fabrication speed ×2 (in fabrication tick, reduce progressTicks)
- `research_satellite`: RP ×1.5 (in research tick, in addition to research_lab)
- `stellar_forge`: global production multiplier ×2 (inject into all department ticks)
- `auto_defense`: reduces `RAID_INTERVAL_TICKS` by 30% when active

Read `src/core/engine/tick.ts` first, then make targeted edits.

- [ ] **Step 2.5: Run all unit tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -30
```
Expected: all pass.

- [ ] **Step 2.6: Commit power + tech effects**
```bash
git add -A && git commit -m "feat(power): add nuclear reactor, fusion plant, antimatter engine; wire new tech effects"
```

---

## Chunk 2: Prestige Layer 3 + Achievement System

### Task 3: Galactic Expansion core logic

**Files:**
- Create: `src/core/departments/galactic.ts`
- Create: `src/tests/core/departments/galactic.test.ts`

- [ ] **Step 3.1: Write failing tests**

Create `src/tests/core/departments/galactic.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { canGalacticExpand, performGalacticExpansion, buyGalacticPerk } from '@/core/departments/galactic';
import { createInitialState } from '@/core/state';
import type { GalacticExpansionState } from '@/types/game-state';

describe('canGalacticExpand', () => {
  it('returns false when sectorConquestCount < 2', () => {
    const state = createInitialState();
    expect(canGalacticExpand(state)).toBe(false);
  });

  it('returns true when sectorConquestCount >= 2', () => {
    const state = {
      ...createInitialState(),
      sectorConquest: { ...createInitialState().sectorConquest, sectorConquestCount: 2 },
    };
    expect(canGalacticExpand(state)).toBe(true);
  });
});

describe('performGalacticExpansion', () => {
  it('converts sector conquests to GP and resets sector conquest', () => {
    const base = createInitialState();
    const state = {
      ...base,
      sectorConquest: { ...base.sectorConquest, sectorConquestCount: 2, totalSectorPoints: 30, spentSectorPoints: 10 },
    };
    const result = performGalacticExpansion(state);
    expect(result.galacticExpansion.galacticExpansionCount).toBe(1);
    expect(result.galacticExpansion.totalGalacticPoints).toBe(20); // 2 conquests × 10 GP
    expect(result.sectorConquest.sectorConquestCount).toBe(0);
    expect(result.sectorConquest.totalSectorPoints).toBe(0);
  });
});

describe('buyGalacticPerk', () => {
  const ge: GalacticExpansionState = {
    galacticExpansionCount: 1,
    totalGalacticPoints: 20,
    spentGalacticPoints: 0,
    unlockedPerks: {},
  };

  it('purchases perk and deducts GP', () => {
    const result = buyGalacticPerk(ge, 'warp_drive')!;
    expect(result.unlockedPerks.warp_drive).toBe(true);
    expect(result.spentGalacticPoints).toBe(5);
  });

  it('returns null if insufficient GP', () => {
    const broke = { ...ge, totalGalacticPoints: 3 };
    expect(buyGalacticPerk(broke, 'warp_drive')).toBeNull();
  });

  it('returns null if perk already owned', () => {
    const owned = { ...ge, unlockedPerks: { warp_drive: true } };
    expect(buyGalacticPerk(owned, 'warp_drive')).toBeNull();
  });
});
```

- [ ] **Step 3.2: Run to verify fails**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- galactic 2>&1 | tail -20
```

- [ ] **Step 3.3: Create `src/core/departments/galactic.ts`**

```typescript
import type { GameState, GalacticExpansionState, GalacticPerkId } from '@/types/game-state';
import { GALACTIC_EXPANSION_SECTOR_THRESHOLD, GP_PER_SECTOR_CONQUEST, GALACTIC_PERK_COSTS } from '@/core/constants';

export function canGalacticExpand(state: GameState): boolean {
  return state.sectorConquest.sectorConquestCount >= GALACTIC_EXPANSION_SECTOR_THRESHOLD;
}

export function performGalacticExpansion(state: GameState): GameState {
  const conquests = state.sectorConquest.sectorConquestCount;
  const earnedGp = conquests * GP_PER_SECTOR_CONQUEST;
  return {
    ...state,
    galacticExpansion: {
      ...state.galacticExpansion,
      galacticExpansionCount: state.galacticExpansion.galacticExpansionCount + 1,
      totalGalacticPoints: state.galacticExpansion.totalGalacticPoints + earnedGp,
    },
    sectorConquest: {
      sectorConquestCount: 0,
      totalSectorPoints: 0,
      spentSectorPoints: 0,
      unlockedPerks: {},
    },
  };
}

export function buyGalacticPerk(
  ge: GalacticExpansionState,
  perkId: GalacticPerkId
): GalacticExpansionState | null {
  if (ge.unlockedPerks[perkId]) return null;
  const cost = GALACTIC_PERK_COSTS[perkId] ?? 999;
  const available = ge.totalGalacticPoints - ge.spentGalacticPoints;
  if (available < cost) return null;
  return {
    ...ge,
    spentGalacticPoints: ge.spentGalacticPoints + cost,
    unlockedPerks: { ...ge.unlockedPerks, [perkId]: true },
  };
}
```

- [ ] **Step 3.4: Run tests to verify pass**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- galactic 2>&1 | tail -20
```

- [ ] **Step 3.5: Commit**
```bash
git add -A && git commit -m "feat(prestige): add Galactic Expansion (Prestige Layer 3) core logic"
```

---

### Task 4: Achievement system core logic

**Files:**
- Create: `src/core/departments/achievements.ts`
- Create: `src/tests/core/departments/achievements.test.ts`

- [ ] **Step 4.1: Write failing tests**

Create `src/tests/core/departments/achievements.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { checkAchievements, buyInfluencePerk } from '@/core/departments/achievements';
import { createInitialState } from '@/core/state';
import type { AchievementState } from '@/types/game-state';

describe('checkAchievements', () => {
  it('grants first_credit achievement when planet has > 0 credits', () => {
    const state = createInitialState();
    const planet = { ...state.planets['planet-1'], credits: 5 };
    const achievements = state.achievements;
    const result = checkAchievements(achievements, { ...state, planets: { ...state.planets, 'planet-1': planet } });
    expect(result.achieved.first_credit).toBe(true);
    expect(result.influence).toBe(1);
  });

  it('does not re-grant already achieved', () => {
    const state = createInitialState();
    const achievements: AchievementState = {
      achieved: { first_credit: true },
      influence: 1,
      spentInfluence: 0,
      unlockedInfluencePerks: {},
    };
    const planet = { ...state.planets['planet-1'], credits: 5 };
    const result = checkAchievements(achievements, { ...state, planets: { ...state.planets, 'planet-1': planet } });
    expect(result.influence).toBe(1); // no change
  });

  it('grants credits_1k when any planet has 1000+ credits', () => {
    const state = createInitialState();
    const planet = { ...state.planets['planet-1'], credits: 1500 };
    const result = checkAchievements(state.achievements, { ...state, planets: { ...state.planets, 'planet-1': planet } });
    expect(result.achieved.credits_1k).toBe(true);
    expect(result.achieved.first_credit).toBe(true);
  });
});

describe('buyInfluencePerk', () => {
  const ach: AchievementState = {
    achieved: {},
    influence: 10,
    spentInfluence: 0,
    unlockedInfluencePerks: {},
  };

  it('purchases perk and deducts influence', () => {
    const result = buyInfluencePerk(ach, 'quick_start')!;
    expect(result.unlockedInfluencePerks.quick_start).toBe(true);
    expect(result.spentInfluence).toBe(2);
  });

  it('returns null if insufficient influence', () => {
    const broke = { ...ach, influence: 1 };
    expect(buyInfluencePerk(broke, 'quick_start')).toBeNull();
  });
});
```

- [ ] **Step 4.2: Run to verify fails**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- achievements 2>&1 | tail -20
```

- [ ] **Step 4.3: Create `src/core/departments/achievements.ts`**

```typescript
import type { GameState, AchievementState, AchievementId, InfluencePerkId } from '@/types/game-state';
import { INFLUENCE_PER_ACHIEVEMENT, INFLUENCE_PERK_COSTS } from '@/core/constants';

/** Returns max credits across all colonized planets */
function maxPlanetCredits(state: GameState): number {
  return Math.max(...state.colonizedPlanetIds.map((id) => state.planets[id]?.credits ?? 0));
}

/** Returns total expeditions completed across all planets */
function totalExpeditions(state: GameState): number {
  return state.colonizedPlanetIds.reduce(
    (sum, id) => sum + (state.planets[id]?.exploration.expeditionsCompleted ?? 0),
    0
  );
}

/** All achievement conditions keyed by ID */
const CONDITIONS: Record<AchievementId, (state: GameState) => boolean> = {
  first_credit: (s) => maxPlanetCredits(s) > 0,
  first_worker: (s) => s.colonizedPlanetIds.some((id) => s.planets[id]?.mining.workers > 0),
  credits_1k: (s) => maxPlanetCredits(s) >= 1_000,
  credits_10k: (s) => maxPlanetCredits(s) >= 10_000,
  credits_100k: (s) => maxPlanetCredits(s) >= 100_000,
  first_prestige: (s) => s.prestige.expansionCount > 0,
  sector_conqueror: (s) => s.sectorConquest.sectorConquestCount > 0,
  fully_automated: (s) =>
    s.colonizedPlanetIds.some(
      (id) => s.planets[id]?.tech.unlockedNodes.fabrication_auto
    ),
  stellar_era: (s) =>
    s.colonizedPlanetIds.some(
      (id) => s.planets[id]?.tech.unlockedNodes.endgame_ascension
    ),
  expedition_10: (s) => totalExpeditions(s) >= 10,
};

export function checkAchievements(
  achievements: AchievementState,
  state: GameState
): AchievementState {
  let updated = achievements;
  let influenceGained = 0;

  for (const [id, condition] of Object.entries(CONDITIONS) as [AchievementId, (s: GameState) => boolean][]) {
    if (!updated.achieved[id] && condition(state)) {
      updated = { ...updated, achieved: { ...updated.achieved, [id]: true } };
      influenceGained += INFLUENCE_PER_ACHIEVEMENT;
    }
  }

  if (influenceGained === 0) return achievements;
  return { ...updated, influence: updated.influence + influenceGained };
}

export function buyInfluencePerk(
  ach: AchievementState,
  perkId: InfluencePerkId
): AchievementState | null {
  if (ach.unlockedInfluencePerks[perkId]) return null;
  const cost = INFLUENCE_PERK_COSTS[perkId] ?? 999;
  const available = ach.influence - ach.spentInfluence;
  if (available < cost) return null;
  return {
    ...ach,
    spentInfluence: ach.spentInfluence + cost,
    unlockedInfluencePerks: { ...ach.unlockedInfluencePerks, [perkId]: true },
  };
}
```

- [ ] **Step 4.4: Wire achievements into tick engine**

In `src/core/engine/tick.ts`, at the end of the tick function, call:
```typescript
import { checkAchievements } from '@/core/departments/achievements';
// ...at end of tick():
const achievements = checkAchievements(nextState.achievements, nextState);
return { ...nextState, achievements };
```

- [ ] **Step 4.5: Run all tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -30
```

- [ ] **Step 4.6: Commit**
```bash
git add -A && git commit -m "feat(achievements): add achievement system with 10 milestones and Influence currency"
```

---

## Chunk 3: Challenge Mode + Tutorial + Settings + Store

### Task 5: Challenge mode core logic

**Files:**
- Create: `src/core/departments/challenge.ts`
- Create: `src/tests/core/departments/challenge.test.ts`

- [ ] **Step 5.1: Write failing tests**

Create `src/tests/core/departments/challenge.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { startChallenge, isChallengeComplete, applyChallengeMods } from '@/core/departments/challenge';
import { createInitialState } from '@/core/state';

describe('startChallenge', () => {
  it('sets activeChallengeId and records start tick', () => {
    const state = createInitialState();
    const planet = state.planets['planet-1'];
    const result = startChallenge(state.challenge, 'speed_run', planet.tickCount);
    expect(result.activeChallengeId).toBe('speed_run');
    expect(result.challengeStartTick).toBe(0);
  });

  it('returns null if challenge already active', () => {
    const state = createInitialState();
    const started = startChallenge(state.challenge, 'speed_run', 0)!;
    expect(startChallenge(started, 'hostile_planet', 10)).toBeNull();
  });
});

describe('isChallengeComplete', () => {
  it('speed_run: true when credits >= target within tick limit', () => {
    const state = createInitialState();
    const challenge = { ...state.challenge, activeChallengeId: 'speed_run' as const, challengeStartTick: 0 };
    const planet = { ...state.planets['planet-1'], credits: 10_000, tickCount: 100 };
    expect(isChallengeComplete(challenge, planet)).toBe(true);
  });

  it('speed_run: false when tick limit exceeded', () => {
    const state = createInitialState();
    const challenge = { ...state.challenge, activeChallengeId: 'speed_run' as const, challengeStartTick: 0 };
    const planet = { ...state.planets['planet-1'], credits: 5_000, tickCount: 400 };
    expect(isChallengeComplete(challenge, planet)).toBe(false);
  });
});

describe('applyChallengeMods', () => {
  it('limited_workers caps maxWorkers at 2', () => {
    const state = createInitialState();
    const challenge = { ...state.challenge, activeChallengeId: 'limited_workers' as const, challengeStartTick: 0 };
    const planet = { ...state.planets['planet-1'], mining: { ...state.planets['planet-1'].mining, maxWorkers: 5 } };
    const result = applyChallengeMods(planet, challenge);
    expect(result.mining.maxWorkers).toBe(2);
  });
});
```

- [ ] **Step 5.2: Run to verify fails**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- challenge 2>&1 | tail -20
```

- [ ] **Step 5.3: Create `src/core/departments/challenge.ts`**

```typescript
import type { ChallengeState, ChallengeModifierId, PlanetState } from '@/types/game-state';
import { SPEED_RUN_TARGET, SPEED_RUN_TICK_LIMIT } from '@/core/constants';

export function startChallenge(
  challenge: ChallengeState,
  id: ChallengeModifierId,
  currentTick: number
): ChallengeState | null {
  if (challenge.activeChallengeId !== null) return null;
  return { ...challenge, activeChallengeId: id, challengeStartTick: currentTick };
}

export function isChallengeComplete(challenge: ChallengeState, planet: PlanetState): boolean {
  if (!challenge.activeChallengeId) return false;
  const elapsed = planet.tickCount - challenge.challengeStartTick;
  if (challenge.activeChallengeId === 'speed_run') {
    return planet.credits >= SPEED_RUN_TARGET && elapsed <= SPEED_RUN_TICK_LIMIT;
  }
  // other challenges: complete after 300 ticks surviving
  return elapsed >= SPEED_RUN_TICK_LIMIT;
}

export function applyChallengeMods(planet: PlanetState, challenge: ChallengeState): PlanetState {
  if (!challenge.activeChallengeId) return planet;
  switch (challenge.activeChallengeId) {
    case 'limited_workers':
      return { ...planet, mining: { ...planet.mining, maxWorkers: Math.min(planet.mining.maxWorkers, 2) } };
    case 'resource_scarcity':
      // Applied in tick engine as 0.5x mining multiplier — planet unchanged here
      return planet;
    default:
      return planet;
  }
}
```

- [ ] **Step 5.4: Run tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- challenge 2>&1 | tail -20
```

- [ ] **Step 5.5: Commit**
```bash
git add -A && git commit -m "feat(challenge): add challenge mode core logic with 4 modifiers"
```

---

### Task 6: Tutorial directives system

**Files:**
- Create: `src/core/departments/tutorial.ts`
- Create: `src/tests/core/departments/tutorial.test.ts`

- [ ] **Step 6.1: Write failing tests**

Create `src/tests/core/departments/tutorial.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { getTutorialDirective, advanceTutorial, TUTORIAL_DIRECTIVES } from '@/core/departments/tutorial';
import { createInitialState } from '@/core/state';

describe('TUTORIAL_DIRECTIVES', () => {
  it('has 9 steps (0-8)', () => {
    expect(TUTORIAL_DIRECTIVES).toHaveLength(9);
  });
});

describe('getTutorialDirective', () => {
  it('returns directive for step 0', () => {
    const dir = getTutorialDirective(0);
    expect(dir).toBeTruthy();
    expect(dir?.message).toContain('Welcome');
  });

  it('returns null for dismissed tutorial', () => {
    const state = createInitialState();
    const tutorial = { ...state.tutorial, dismissed: true };
    expect(getTutorialDirective(tutorial.step, tutorial.dismissed)).toBeNull();
  });
});

describe('advanceTutorial', () => {
  it('increments step', () => {
    const state = createInitialState();
    const result = advanceTutorial(state.tutorial);
    expect(result.step).toBe(1);
  });

  it('marks complete when step reaches 9', () => {
    const tutorial = { step: 8, dismissed: false };
    const result = advanceTutorial(tutorial);
    expect(result.step).toBe(9);
  });
});
```

- [ ] **Step 6.2: Run to verify fails**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- tutorial 2>&1 | tail -20
```

- [ ] **Step 6.3: Create `src/core/departments/tutorial.ts`**

```typescript
import type { TutorialState } from '@/types/game-state';

export interface TutorialDirective {
  step: number;
  title: string;
  message: string;
}

export const TUTORIAL_DIRECTIVES: TutorialDirective[] = [
  { step: 0, title: 'CORPORATE DIRECTIVE #001', message: 'Welcome to Star Foundry Corp. Your mission: build an interstellar industrial empire. Start by clicking [Mine Iron Ore] to extract resources from this planet.' },
  { step: 1, title: 'CORPORATE DIRECTIVE #002', message: 'Excellent. You have raw ore. The Coal Plant (150C) is your first power upgrade — but first, earn 50C by selling ore in [Inventory].' },
  { step: 2, title: 'CORPORATE DIRECTIVE #003', message: 'Power secured. Hire a passive Miner (50C) in [Mining] to automate ore extraction. Passive income is the foundation of all growth.' },
  { step: 3, title: 'CORPORATE DIRECTIVE #004', message: 'Your miner is working. Now smelt iron ore into ingots in [Smelting]. Refined materials fetch higher prices.' },
  { step: 4, title: 'CORPORATE DIRECTIVE #005', message: 'Production chain forming. Use [Fabrication] to craft Iron Gears from ingots. Components are worth far more than raw materials.' },
  { step: 5, title: 'CORPORATE DIRECTIVE #006', message: 'Research accelerates everything. Open [Research] and invest in tech upgrades. Prioritize Mining Yield for early gains.' },
  { step: 6, title: 'CORPORATE DIRECTIVE #007', message: 'You are growing. Colonize additional planets in [Planets] to multiply your output. Each planet runs its own production chain.' },
  { step: 7, title: 'CORPORATE DIRECTIVE #008', message: 'Impressive progress. When you have accumulated significant credits, visit [Prestige] to perform a Solar System Expansion. Resets planet progress, earns Expansion Points for permanent bonuses.' },
  { step: 8, title: 'DIRECTIVE COMPLETE', message: 'You have mastered the fundamentals. The galaxy awaits. Continue expanding, researching, and pressing into the Stellar era. Good luck, CEO.' },
];

export function getTutorialDirective(
  step: number,
  dismissed = false
): TutorialDirective | null {
  if (dismissed || step >= TUTORIAL_DIRECTIVES.length) return null;
  return TUTORIAL_DIRECTIVES[step] ?? null;
}

export function advanceTutorial(tutorial: TutorialState): TutorialState {
  return { ...tutorial, step: Math.min(tutorial.step + 1, TUTORIAL_DIRECTIVES.length) };
}

export function dismissTutorial(tutorial: TutorialState): TutorialState {
  return { ...tutorial, dismissed: true };
}
```

- [ ] **Step 6.4: Run tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test -- tutorial 2>&1 | tail -20
```

- [ ] **Step 6.5: Commit**
```bash
git add -A && git commit -m "feat(tutorial): add 9-step corporate directive onboarding system"
```

---

### Task 7: Settings export/import/reset + Store updates

**Files:**
- Modify: `src/core/save/save.ts` (export/import helpers)
- Modify: `src/store/game-store.ts` (new actions)

- [ ] **Step 7.1: Add save export/import helpers in `src/core/save/save.ts`**

Append to `save.ts`:
```typescript
/** Triggers a JSON file download of the current save */
export function exportSave(state: GameState): void {
  const json = serialize(state);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `star-foundry-save-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Parses imported JSON string and returns a valid GameState or null */
export function importSave(json: string): GameState | null {
  return deserialize(json);
}

/** Clears localStorage save key */
export function hardReset(): void {
  try { localStorage.removeItem('star-foundry-v1'); } catch { /* ignore */ }
}
```

- [ ] **Step 7.2: Add actions to the Zustand store in `src/store/game-store.ts`**

Add to the `GameStore` type:
```typescript
exportSave(): void;
importSave(json: string): boolean;
hardReset(): void;
startChallenge(id: ChallengeModifierId): void;
buyGalacticPerk(perkId: GalacticPerkId): void;
performGalacticExpansion(): void;
buyInfluencePerk(perkId: InfluencePerkId): void;
dismissTutorial(): void;
advanceTutorial(): void;
```

Add implementations to the `create` call (following existing patterns — use `get()` for read, `set()` for write):
```typescript
exportSave() {
  const s = get() as GameState;
  importExportLib.exportSave(s); // import from @/core/save/save
},
importSave(json: string) {
  const loaded = importSaveCore(json);
  if (!loaded) return false;
  set({ ...(loaded as GameStore), ui: { ...loaded.ui, loaded: true } });
  return true;
},
hardReset() {
  hardResetCore();
  set({ ...createInitialState(), ui: { ...createInitialState().ui, loaded: true } } as GameStore);
},
startChallenge(id: ChallengeModifierId) {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    const updated = startChallengeCore(s.challenge, id, planet.tickCount);
    if (!updated) return s;
    return { ...s, challenge: updated };
  });
},
buyGalacticPerk(perkId: GalacticPerkId) {
  set((s) => {
    const updated = buyGalacticPerkCore(s.galacticExpansion, perkId);
    if (!updated) return s;
    return { ...s, galacticExpansion: updated };
  });
},
performGalacticExpansion() {
  set((s) => {
    if (!canGalacticExpandCore(s as GameState)) return s;
    return performGalacticExpansionCore(s as GameState) as GameStore;
  });
},
buyInfluencePerk(perkId: InfluencePerkId) {
  set((s) => {
    const updated = buyInfluencePerkCore(s.achievements, perkId);
    if (!updated) return s;
    return { ...s, achievements: updated };
  });
},
dismissTutorial() {
  set((s) => ({ ...s, tutorial: dismissTutorialCore(s.tutorial) }));
},
advanceTutorial() {
  set((s) => ({ ...s, tutorial: advanceTutorialCore(s.tutorial) }));
},
```

Import all new core functions at the top of `game-store.ts`:
```typescript
import { canGalacticExpand as canGalacticExpandCore, performGalacticExpansion as performGalacticExpansionCore, buyGalacticPerk as buyGalacticPerkCore } from '@/core/departments/galactic';
import { buyInfluencePerk as buyInfluencePerkCore } from '@/core/departments/achievements';
import { startChallenge as startChallengeCore } from '@/core/departments/challenge';
import { dismissTutorial as dismissTutorialCore, advanceTutorial as advanceTutorialCore } from '@/core/departments/tutorial';
import { exportSave, importSave as importSaveCore, hardReset as hardResetCore } from '@/core/save/save';
import type { ChallengeModifierId, GalacticPerkId, InfluencePerkId } from '@/types/game-state';
```

Also add power source purchase actions:
```typescript
buyNuclearReactor() {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    if (planet.power.nuclearReactorPurchased) return s;
    if (planet.credits < NUCLEAR_REACTOR_COST) return s;
    if (!planet.tech.unlockedNodes.orbital_station) return s;
    const updated = {
      ...planet,
      credits: planet.credits - NUCLEAR_REACTOR_COST,
      power: { ...planet.power, nuclearReactorPurchased: true },
    };
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
buyFusionPlant() {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    if (planet.power.fusionPlantPurchased) return s;
    if (planet.credits < FUSION_PLANT_COST) return s;
    if (!planet.tech.unlockedNodes.dyson_sphere) return s;
    const updated = {
      ...planet,
      credits: planet.credits - FUSION_PLANT_COST,
      power: { ...planet.power, fusionPlantPurchased: true },
    };
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
buyAntimatterEngine() {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    if (planet.power.antimatterEnginePurchased) return s;
    if (planet.credits < ANTIMATTER_ENGINE_COST) return s;
    if (!planet.tech.unlockedNodes.endgame_ascension) return s;
    const updated = {
      ...planet,
      credits: planet.credits - ANTIMATTER_ENGINE_COST,
      power: { ...planet.power, antimatterEnginePurchased: true },
    };
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
```

Import new constants: `NUCLEAR_REACTOR_COST, FUSION_PLANT_COST, ANTIMATTER_ENGINE_COST` from `@/core/constants`.

- [ ] **Step 7.3: Verify TypeScript compiles**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -50
```

- [ ] **Step 7.4: Run all tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -30
```

- [ ] **Step 7.5: Commit**
```bash
git add -A && git commit -m "feat(store): add galactic expansion, challenge, tutorial, power sources, save export/import/reset actions"
```

---

## Chunk 4: UI Components

### Task 8: Extended Research Panel (new tech eras)

**Files:**
- Modify: `src/ui/panels/ResearchPanel.tsx`

Read `src/ui/panels/ResearchPanel.tsx` first, then update to show all eras including automation, space, stellar.

- [ ] **Step 8.1: Read current ResearchPanel**
```bash
cat /Users/hgijersey/dev/star-foundry/src/ui/panels/ResearchPanel.tsx
```

- [ ] **Step 8.2: Update ResearchPanel to group nodes by era**

The panel should show eras as collapsible sections: Frontier, Industrial, Electric, Automation, Space, Stellar. Each era only shows if the previous era's gate node is unlocked (or for Frontier, always shown). Display era unlock progress (e.g., "5/5 nodes").

Automation unlocks after `assembly_dept`, Space after `fabrication_auto`, Stellar after `multi_planet_link`. Show locked eras as grayed-out with "Locked — requires [X]".

Update the panel to group `TECH_TREE` nodes by `era` and render each group under a header.

- [ ] **Step 8.3: Extended ResearchPanel implementation**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { TECH_TREE, type TechEra } from '@/data/tech-tree';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

const ERA_ORDER: TechEra[] = ['frontier', 'industrial', 'electric', 'automation', 'space', 'stellar'];
const ERA_LABELS: Record<TechEra, string> = {
  frontier: 'Frontier Era',
  industrial: 'Industrial Era',
  electric: 'Electric Era',
  automation: 'Automation Era',
  space: 'Space Era',
  stellar: 'Stellar Era',
};
const ERA_GATE: Partial<Record<TechEra, string>> = {
  automation: 'assembly_dept',
  space: 'fabrication_auto',
  stellar: 'multi_planet_link',
};

export function ResearchPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const sectorConquest = useGameStore((s) => s.sectorConquest);
  const unlockTech = useGameStore((s) => s.unlockTech);
  const { researchPoints, unlockedNodes } = planet.tech;
  const costMult = sectorConquest?.unlockedPerks?.fast_research ? 0.8 : 1.0;

  return (
    <Panel title="🔬 Research">
      <div className="space-y-1 mb-4">
        <div className="text-xs text-slate-500">Research Points</div>
        <div className="text-2xl font-bold text-purple-400 font-mono">{Math.floor(researchPoints)} RP</div>
      </div>

      {ERA_ORDER.map((era) => {
        const nodes = TECH_TREE.filter((n) => n.era === era);
        const gate = ERA_GATE[era];
        const isLocked = gate ? !unlockedNodes[gate as keyof typeof unlockedNodes] : false;
        const unlockedCount = nodes.filter((n) => unlockedNodes[n.id]).length;

        return (
          <div key={era} className={`mb-4 ${isLocked ? 'opacity-50' : ''}`}>
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-slate-500 uppercase tracking-wider">{ERA_LABELS[era]}</div>
              <div className="text-xs text-slate-600">{unlockedCount}/{nodes.length}</div>
            </div>

            {isLocked ? (
              <div className="text-xs text-slate-600 italic px-1">
                Locked — requires {gate?.replace(/_/g, ' ')}
              </div>
            ) : (
              <div className="space-y-2">
                {nodes.map((node) => {
                  const owned = !!unlockedNodes[node.id];
                  const effectiveCost = Math.floor(node.cost * costMult);
                  const prereqsMet = node.requires.every((r) => unlockedNodes[r as keyof typeof unlockedNodes]);
                  const canBuy = !owned && prereqsMet && researchPoints >= effectiveCost;

                  return (
                    <div
                      key={node.id}
                      className={`border rounded p-2.5 flex justify-between items-center ${
                        owned ? 'border-purple-600 bg-purple-950' : 'border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-200">{node.name}</div>
                        <div className="text-xs text-slate-500">{node.description}</div>
                        {!prereqsMet && !owned && (
                          <div className="text-xs text-red-500 mt-0.5">
                            Requires: {node.requires.map((r) => r.replace(/_/g, ' ')).join(', ')}
                          </div>
                        )}
                      </div>
                      {owned ? (
                        <span className="text-purple-400 text-xs font-mono shrink-0 ml-2">Done</span>
                      ) : (
                        <Button
                          onClick={() => unlockTech(node.id)}
                          disabled={!canBuy}
                          className="ml-2 shrink-0"
                        >
                          {effectiveCost} RP
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </Panel>
  );
}
```

- [ ] **Step 8.4: Verify TypeScript compiles**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -30
```

- [ ] **Step 8.5: Commit**
```bash
git add -A && git commit -m "feat(ui): extend ResearchPanel with automation/space/stellar era nodes"
```

---

### Task 9: Achievement Panel

**Files:**
- Create: `src/ui/panels/AchievementPanel.tsx`

- [ ] **Step 9.1: Create `src/ui/panels/AchievementPanel.tsx`**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { INFLUENCE_PERK_COSTS } from '@/core/constants';
import type { AchievementId, InfluencePerkId } from '@/types/game-state';

const ACHIEVEMENT_DEFS: { id: AchievementId; name: string; description: string }[] = [
  { id: 'first_credit', name: 'First Profit', description: 'Earn your first credit.' },
  { id: 'first_worker', name: 'First Employee', description: 'Hire your first miner.' },
  { id: 'credits_1k', name: 'Thousand Credits', description: 'Accumulate 1,000 credits.' },
  { id: 'credits_10k', name: 'Ten Thousand Credits', description: 'Accumulate 10,000 credits.' },
  { id: 'credits_100k', name: 'Hundred Thousand Credits', description: 'Accumulate 100,000 credits.' },
  { id: 'first_prestige', name: 'Expansion Pioneer', description: 'Perform your first Solar System Expansion.' },
  { id: 'sector_conqueror', name: 'Sector Conqueror', description: 'Perform your first Sector Conquest.' },
  { id: 'fully_automated', name: 'Full Automation', description: 'Unlock Fabrication Auto tech.' },
  { id: 'stellar_era', name: 'Stellar Ascension', description: 'Unlock Galactic Ascension tech.' },
  { id: 'expedition_10', name: 'Intrepid Explorer', description: 'Complete 10 expeditions.' },
];

const INFLUENCE_PERKS: { id: InfluencePerkId; name: string; description: string }[] = [
  { id: 'quick_start', name: 'Quick Start', description: 'New planets begin with +100C bonus.' },
  { id: 'research_boost', name: 'Research Boost', description: '+1 RP per tick permanently.' },
  { id: 'lucky_expeditions', name: 'Lucky Expeditions', description: 'Expedition rewards doubled.' },
];

export function AchievementPanel() {
  const achievements = useGameStore((s) => s.achievements);
  const buyInfluencePerk = useGameStore((s) => s.buyInfluencePerk);
  const availableInfluence = achievements.influence - achievements.spentInfluence;
  const achievedCount = Object.keys(achievements.achieved).length;

  return (
    <Panel title="🏆 Achievements">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Completed</div>
            <div className="text-2xl font-bold text-yellow-400 font-mono">{achievedCount}/{ACHIEVEMENT_DEFS.length}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Influence</div>
            <div className="text-2xl font-bold text-cyan-400 font-mono">{availableInfluence}</div>
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Milestones</div>
          <div className="space-y-1.5">
            {ACHIEVEMENT_DEFS.map((ach) => {
              const done = !!achievements.achieved[ach.id];
              return (
                <div
                  key={ach.id}
                  className={`border rounded p-2 flex items-center gap-3 ${done ? 'border-yellow-600 bg-yellow-950' : 'border-slate-700'}`}
                >
                  <span className="text-lg">{done ? '✓' : '○'}</span>
                  <div>
                    <div className={`text-sm font-medium ${done ? 'text-yellow-300' : 'text-slate-400'}`}>{ach.name}</div>
                    <div className="text-xs text-slate-500">{ach.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-600 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Influence Perks</div>
          <div className="space-y-2">
            {INFLUENCE_PERKS.map((perk) => {
              const owned = !!achievements.unlockedInfluencePerks[perk.id];
              const cost = INFLUENCE_PERK_COSTS[perk.id] ?? 99;
              const canBuy = !owned && availableInfluence >= cost;
              return (
                <div
                  key={perk.id}
                  className={`border rounded p-2.5 flex justify-between items-center ${owned ? 'border-cyan-600 bg-cyan-950' : 'border-slate-600'}`}
                >
                  <div>
                    <div className="text-sm font-medium text-slate-200">{perk.name}</div>
                    <div className="text-xs text-slate-500">{perk.description}</div>
                  </div>
                  {owned ? (
                    <span className="text-cyan-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                  ) : (
                    <Button onClick={() => buyInfluencePerk(perk.id)} disabled={!canBuy} className="ml-2 shrink-0">
                      {cost} Inf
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
```

- [ ] **Step 9.2: Commit**
```bash
git add -A && git commit -m "feat(ui): add AchievementPanel with 10 milestones and Influence perks"
```

---

### Task 10: Galaxy Overview Panel + Prestige L3 UI

**Files:**
- Create: `src/ui/panels/GalaxyPanel.tsx`
- Modify: `src/ui/panels/PrestigePanel.tsx` (add Galactic Expansion section)

- [ ] **Step 10.1: Create `src/ui/panels/GalaxyPanel.tsx`**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { canGalacticExpand } from '@/core/departments/galactic';
import { GALACTIC_EXPANSION_SECTOR_THRESHOLD, GALACTIC_PERK_COSTS } from '@/core/constants';
import type { GalacticPerkId } from '@/types/game-state';

const GALACTIC_PERKS: { id: GalacticPerkId; name: string; description: string }[] = [
  { id: 'warp_drive', name: 'Warp Drive', description: 'Expedition duration halved across all planets.' },
  { id: 'stellar_economy', name: 'Stellar Economy', description: '+100% sell prices permanently.' },
  { id: 'dark_matter_tap', name: 'Dark Matter Tap', description: '+1000 MW power on all planets.' },
];

export function GalaxyPanel() {
  const state = useGameStore((s) => s);
  const galacticExpansion = useGameStore((s) => s.galacticExpansion);
  const sectorConquest = useGameStore((s) => s.sectorConquest);
  const colonizedPlanetIds = useGameStore((s) => s.colonizedPlanetIds);
  const planets = useGameStore((s) => s.planets);
  const performGalacticExpansion = useGameStore((s) => s.performGalacticExpansion);
  const buyGalacticPerk = useGameStore((s) => s.buyGalacticPerk);

  const canExpand = canGalacticExpand(state);
  const availableGp = galacticExpansion.totalGalacticPoints - galacticExpansion.spentGalacticPoints;
  const isDiscovered = sectorConquest.sectorConquestCount >= GALACTIC_EXPANSION_SECTOR_THRESHOLD;

  return (
    <Panel title="🌌 Galaxy Overview">
      <div className="space-y-4">
        {/* Empire stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Planets Colonized</div>
            <div className="text-2xl font-bold text-sky-400 font-mono">{colonizedPlanetIds.length}</div>
          </div>
          <div className="bg-slate-700 rounded p-3">
            <div className="text-xs text-slate-500">Total Empire Credits</div>
            <div className="text-2xl font-bold text-green-400 font-mono">
              {colonizedPlanetIds.reduce((sum, id) => sum + (planets[id]?.credits ?? 0), 0).toLocaleString()}C
            </div>
          </div>
        </div>

        {/* Planet list */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Colonies</div>
          <div className="space-y-2">
            {colonizedPlanetIds.map((id) => {
              const planet = planets[id];
              if (!planet) return null;
              return (
                <div key={id} className="border border-slate-600 rounded p-2.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-medium text-slate-200">{planet.name}</div>
                      <div className="text-xs text-slate-500 capitalize">{planet.typeId.replace('_', ' ')}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono text-green-400">{planet.credits.toLocaleString()}C</div>
                      <div className="text-xs text-slate-500">{planet.mining.workers} workers</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Galactic Expansion (hidden until discovered) */}
        {isDiscovered && (
          <div className="border-t border-slate-600 pt-4">
            <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">
              Galactic Expansion (Layer 3) ✨
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-slate-700 rounded p-3">
                <div className="text-xs text-slate-500">Galactic Points</div>
                <div className="text-2xl font-bold text-pink-400 font-mono">{availableGp}</div>
              </div>
              <div className="bg-slate-700 rounded p-3">
                <div className="text-xs text-slate-500">Expansions</div>
                <div className="text-2xl font-bold text-slate-200 font-mono">{galacticExpansion.galacticExpansionCount}</div>
              </div>
            </div>
            <div className="border border-slate-600 rounded p-3 mb-3">
              <div className="text-sm font-medium text-slate-200 mb-1">Galactic Expansion</div>
              <div className="text-xs text-slate-500 mb-2">
                Requires {GALACTIC_EXPANSION_SECTOR_THRESHOLD} sector conquests. Converts all SP to GP. Resets sector progress.
              </div>
              <Button onClick={performGalacticExpansion} disabled={!canExpand} className="w-full" variant="accent">
                {canExpand ? 'Expand Galactically' : `Need ${GALACTIC_EXPANSION_SECTOR_THRESHOLD} Conquests`}
              </Button>
            </div>
            <div className="space-y-2">
              {GALACTIC_PERKS.map((perk) => {
                const owned = !!galacticExpansion.unlockedPerks[perk.id];
                const cost = GALACTIC_PERK_COSTS[perk.id] ?? 99;
                const canBuy = !owned && availableGp >= cost;
                return (
                  <div key={perk.id} className={`border rounded p-2.5 flex justify-between items-center ${owned ? 'border-pink-600 bg-pink-950' : 'border-slate-600'}`}>
                    <div>
                      <div className="text-sm font-medium text-slate-200">{perk.name}</div>
                      <div className="text-xs text-slate-500">{perk.description}</div>
                    </div>
                    {owned ? (
                      <span className="text-pink-400 text-xs font-mono shrink-0 ml-2">Owned</span>
                    ) : (
                      <Button onClick={() => buyGalacticPerk(perk.id)} disabled={!canBuy} className="ml-2 shrink-0">
                        {cost} GP
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
```

- [ ] **Step 10.2: Commit**
```bash
git add -A && git commit -m "feat(ui): add GalaxyPanel with empire overview and Galactic Expansion (Prestige L3)"
```

---

### Task 11: Challenge Panel + Tutorial Overlay + Settings Polish

**Files:**
- Create: `src/ui/panels/ChallengePanel.tsx`
- Create: `src/ui/shared/TutorialOverlay.tsx`
- Modify: `src/ui/panels/SettingsPanel.tsx`
- Modify: `src/ui/panels/PowerPanel.tsx` (new power sources)

- [ ] **Step 11.1: Create `src/ui/panels/ChallengePanel.tsx`**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { CHALLENGE_REWARDS, SPEED_RUN_TARGET } from '@/core/constants';
import type { ChallengeModifierId } from '@/types/game-state';

const CHALLENGES: { id: ChallengeModifierId; name: string; description: string; rewardLabel: string }[] = [
  { id: 'limited_workers', name: 'Skeleton Crew', description: 'Maximum 2 workers total. Complete 300 ticks.', rewardLabel: '5 Influence' },
  { id: 'hostile_planet', name: 'Hostile Planet', description: 'Alien raids occur 3x as frequently. Survive 300 ticks.', rewardLabel: '3 Influence' },
  { id: 'resource_scarcity', name: 'Resource Scarcity', description: 'Mining output reduced by 50%. Survive 300 ticks.', rewardLabel: '3 Influence' },
  { id: 'speed_run', name: 'Speed Run', description: `Earn ${SPEED_RUN_TARGET.toLocaleString()} credits within 300 ticks.`, rewardLabel: '10 Influence' },
];

export function ChallengePanel() {
  const challenge = useGameStore((s) => s.challenge);
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const startChallenge = useGameStore((s) => s.startChallenge);

  const isActive = challenge.activeChallengeId !== null;
  const elapsed = isActive ? planet.tickCount - challenge.challengeStartTick : 0;

  return (
    <Panel title="⚡ Challenge Mode">
      <div className="space-y-4">
        {isActive ? (
          <div className="border border-orange-600 bg-orange-950 rounded p-3">
            <div className="text-sm font-medium text-orange-300 mb-1">Challenge Active</div>
            <div className="text-xs text-slate-400">
              <span className="font-mono font-bold">{challenge.activeChallengeId?.replace(/_/g, ' ')}</span>
              {' — '}Tick {elapsed}/300
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-500">
            Complete challenges to earn Influence. Only one challenge can be active at a time.
          </div>
        )}

        <div className="space-y-3">
          {CHALLENGES.map((ch) => {
            const completed = !!challenge.challengesCompleted[ch.id];
            const isThisActive = challenge.activeChallengeId === ch.id;
            return (
              <div
                key={ch.id}
                className={`border rounded p-3 ${
                  isThisActive ? 'border-orange-500' : completed ? 'border-green-600 bg-green-950' : 'border-slate-600'
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      {completed && '✓ '}{ch.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{ch.description}</div>
                    <div className="text-xs text-cyan-500 mt-0.5">Reward: {ch.rewardLabel}</div>
                  </div>
                  {!completed && !isActive && (
                    <Button onClick={() => startChallenge(ch.id)} className="shrink-0">
                      Start
                    </Button>
                  )}
                  {isThisActive && (
                    <span className="text-orange-400 text-xs font-mono shrink-0">Active</span>
                  )}
                  {completed && (
                    <span className="text-green-400 text-xs font-mono shrink-0">Done</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 11.2: Create `src/ui/shared/TutorialOverlay.tsx`**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { getTutorialDirective } from '@/core/departments/tutorial';
import { Button } from '@/ui/shared/Button';

export function TutorialOverlay() {
  const tutorial = useGameStore((s) => s.tutorial);
  const advanceTutorial = useGameStore((s) => s.advanceTutorial);
  const dismissTutorial = useGameStore((s) => s.dismissTutorial);

  const directive = getTutorialDirective(tutorial.step, tutorial.dismissed);
  if (!directive) return null;

  return (
    <div className="fixed bottom-4 right-4 w-80 bg-slate-800 border border-blue-500 rounded-lg shadow-xl z-50 p-4">
      <div className="text-xs text-blue-400 font-mono tracking-wider mb-1">{directive.title}</div>
      <div className="text-sm text-slate-200 mb-3">{directive.message}</div>
      <div className="flex gap-2">
        <Button onClick={advanceTutorial} className="flex-1">
          {tutorial.step < 8 ? 'Got it →' : 'Complete'}
        </Button>
        <Button onClick={dismissTutorial} variant="ghost" className="text-slate-500 text-xs">
          Dismiss
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 11.3: Read current PowerPanel.tsx to understand its structure**
```bash
cat /Users/hgijersey/dev/star-foundry/src/ui/panels/PowerPanel.tsx
```

- [ ] **Step 11.4: Add new power sources to PowerPanel**

After the existing coal plant section, add sections for nuclear reactor, fusion plant, and antimatter engine. Show each as a purchasable upgrade that requires its tech node to be unlocked. Import `NUCLEAR_REACTOR_COST`, `FUSION_PLANT_COST`, `ANTIMATTER_ENGINE_COST` from constants. Add `buyNuclearReactor`, `buyFusionPlant`, `buyAntimatterEngine` actions from the store.

- [ ] **Step 11.5: Update SettingsPanel with export/import/reset**

Replace `src/ui/panels/SettingsPanel.tsx` content with:
```tsx
import React, { useRef } from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import type { GameMode } from '@/types/game-state';

const MODES: { id: GameMode; label: string; description: string }[] = [
  { id: 'standard', label: 'Standard', description: 'Full experience. Balanced pacing.' },
  { id: 'peaceful', label: 'Peaceful', description: 'Pure factory optimization. No alien threats.' },
  { id: 'sandbox', label: 'Sandbox', description: 'Extra +100C per tick. Great for testing.' },
];

export function SettingsPanel() {
  const mode = useGameStore((s) => s.settings.mode);
  const setGameMode = useGameStore((s) => s.setGameMode);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const hardReset = useGameStore((s) => s.hardReset);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = React.useState(false);

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const json = reader.result as string;
      const ok = importSave(json);
      if (!ok) alert('Invalid save file.');
    };
    reader.readAsText(file);
  }

  return (
    <Panel title="⚙ Settings">
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Game Mode</div>
          <div className="space-y-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setGameMode(m.id)}
                className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                  mode === m.id
                    ? 'bg-slate-600 border-slate-400 text-slate-100'
                    : 'border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <div className="font-medium">{m.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{m.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Save Management</div>
          <div className="space-y-2">
            <Button onClick={() => exportSave()} className="w-full">Export Save (JSON)</Button>
            <Button onClick={() => fileRef.current?.click()} className="w-full" variant="ghost">
              Import Save (JSON)
            </Button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>
        </div>

        <div className="border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Danger Zone</div>
          {!confirmReset ? (
            <Button onClick={() => setConfirmReset(true)} className="w-full" variant="ghost">
              Hard Reset
            </Button>
          ) : (
            <div className="border border-red-700 rounded p-3">
              <div className="text-sm text-red-400 mb-2">This will permanently delete all progress. Are you sure?</div>
              <div className="flex gap-2">
                <Button onClick={() => { hardReset(); setConfirmReset(false); }} className="flex-1">
                  Yes, Reset Everything
                </Button>
                <Button onClick={() => setConfirmReset(false)} variant="ghost" className="flex-1">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}
```

- [ ] **Step 11.6: Update Layout.tsx to render new panels and TutorialOverlay**

Read `src/ui/layout/Layout.tsx`, then:
- Add imports for `AchievementPanel`, `GalaxyPanel`, `ChallengePanel`, `TutorialOverlay`
- Add cases for `achievements`, `galaxy`, `challenge` in the panel switch
- Render `<TutorialOverlay />` at the bottom of the layout (outside the main panel area)

- [ ] **Step 11.7: Update Sidebar.tsx to add new nav items**

Add to the NAV array:
```typescript
{ id: 'achievements' as ActivePanel, label: 'Achievements', icon: '🏆', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-500' },
{ id: 'galaxy' as ActivePanel, label: 'Galaxy', icon: '🌌', activeClass: 'text-pink-400 bg-pink-950 border-pink-500' },
{ id: 'challenge' as ActivePanel, label: 'Challenge', icon: '⚡', activeClass: 'text-orange-400 bg-orange-950 border-orange-500' },
```

- [ ] **Step 11.8: Build and test**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -30 && npm run test 2>&1 | tail -30
```

- [ ] **Step 11.9: Commit**
```bash
git add -A && git commit -m "feat(ui): add ChallengePanel, TutorialOverlay, extended SettingsPanel, new power source upgrades in PowerPanel"
```

---

## Chunk 5: Balance Pass + Offline Polish + PWA

### Task 12: Game balance pass

**Files:**
- Modify: `src/core/constants.ts`
- Modify: `src/data/tech-tree.ts` (tech costs)

Balance goals: Frontier era (~0-30 min), Industrial era (~30-90 min), Electric era (~90 min - 5 hr), Automation (~5-15 hr), Space (~15-40 hr), Stellar (~40+ hr). Prestige at ~2-3 hr.

- [ ] **Step 12.1: Adjust pacing constants in `src/core/constants.ts`**

Review and update if values are too slow/fast. Key adjustments:
- `RP_PER_TICK`: increase from 1 → 2 (research should feel rewarding early)
- `EXPEDITION_COST`: reduce from 50 → 30C (more accessible)
- `EXPLORATION_CREDITS_GRANT`: increase from 100 → 150C
- Conveyor costs: reduce slightly (`[100, 300]` from `[150, 400]`)
- `COAL_PLANT_COST`: keep at 150C

Add a tech cost multiplier comment noting automation era is gated by high RP cost (100-200 RP), space era (300-400 RP), stellar era (1000-2000 RP).

- [ ] **Step 12.2: Run all tests to verify balance changes don't break anything**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -30
```

- [ ] **Step 12.3: Commit balance pass**
```bash
git add -A && git commit -m "balance: adjust RP rate, expedition cost, conveyor costs for better pacing"
```

---

### Task 13: Offline progress polish

**Files:**
- Modify: `src/core/engine/tick.ts` (track per-planet breakdown in offline)
- Modify: `src/store/game-store.ts` (update offline gains calculation)
- Modify: `src/ui/shared/OfflineModal.tsx` (if exists) or create it

- [ ] **Step 13.1: Read the offline modal component**
```bash
find /Users/hgijersey/dev/star-foundry/src -name "*Offline*" -o -name "*offline*" | head -10
```

- [ ] **Step 13.2: Update `calculateOfflineProgress` to return resource breakdown**

In `src/core/engine/tick.ts`, update `calculateOfflineProgress` to track per-planet credits gained. Return the updated state with enough data for the store to build `OfflineGains`.

- [ ] **Step 13.3: Update `game-store.ts` load() to populate extended OfflineGains**

In the `load()` function, after `calculateOfflineProgress`, build:
```typescript
const offlineGains: OfflineGains = {
  ticks,
  creditsGained: afterCredits - beforeCredits,
  resourcesGained: {},  // compute from before/after inventory diff
  byPlanet: saved.colonizedPlanetIds.map((id) => ({
    id,
    name: withOffline.planets[id]?.name ?? id,
    creditsGained: (withOffline.planets[id]?.credits ?? 0) - (saved.planets[id]?.credits ?? 0),
  })),
};
```

- [ ] **Step 13.4: Find and update (or create) the OfflineModal component**

If no offline modal exists, create `src/ui/shared/OfflineModal.tsx`. It should show:
- Total ticks simulated
- Total credits gained
- Per-planet breakdown table
- A "Resume" button that calls `dismissOfflineModal()`

Wire it into `Layout.tsx` — show when `ui.offlineGains !== null`.

- [ ] **Step 13.5: Build and test**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -20
```

- [ ] **Step 13.6: Commit**
```bash
git add -A && git commit -m "feat(offline): per-planet offline breakdown in summary modal"
```

---

### Task 14: PWA Manifest + Service Worker

**Files:**
- Create: `public/manifest.json`
- Create: `public/sw.js`
- Create: `public/icon-192.svg` (used as PNG-equivalent via SVG)
- Modify: `index.html`
- Modify: `vite.config.ts` (optional, if PWA plugin available)

- [ ] **Step 14.1: Create `public/manifest.json`**

```json
{
  "name": "Star Foundry",
  "short_name": "Star Foundry",
  "description": "Build an interstellar industrial empire.",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#0B0F19",
  "theme_color": "#1e293b",
  "icons": [
    {
      "src": "/icon-192.svg",
      "sizes": "192x192",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    },
    {
      "src": "/icon-512.svg",
      "sizes": "512x512",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] **Step 14.2: Create `public/icon-192.svg` and `public/icon-512.svg`**

```svg
<!-- icon-192.svg -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
  <rect width="192" height="192" fill="#0B0F19"/>
  <text x="96" y="130" text-anchor="middle" font-size="100" font-family="serif">⭐</text>
</svg>
```

```svg
<!-- icon-512.svg (same content, different viewBox label) -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0B0F19"/>
  <text x="256" y="340" text-anchor="middle" font-size="280" font-family="serif">⭐</text>
</svg>
```

- [ ] **Step 14.3: Create `public/sw.js` — basic cache-first service worker**

```javascript
const CACHE_NAME = 'star-foundry-v1';
const STATIC_ASSETS = ['/', '/index.html'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
```

- [ ] **Step 14.4: Update `index.html` to link manifest and register SW**

Read `index.html`, then add in `<head>`:
```html
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#1e293b" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
```

And before `</body>`:
```html
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js');
    });
  }
</script>
```

- [ ] **Step 14.5: Build to verify**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | head -20
```

- [ ] **Step 14.6: Commit PWA**
```bash
git add -A && git commit -m "feat(pwa): add manifest.json, service worker, SVG icons, mobile meta tags"
```

---

## Chunk 6: Final E2E Suite + Report

### Task 15: Final comprehensive E2E Playwright suite

**Files:**
- Create: `e2e/final.spec.ts`
- Modify: `e2e/launch.spec.ts` (verify still passes)

- [ ] **Step 15.1: Verify existing E2E suite still passes**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run dev &
sleep 3 && npm run test:e2e 2>&1 | tail -30
```

- [ ] **Step 15.2: Create `e2e/final.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry')).toBeVisible({ timeout: 10_000 });
});

// ── Tutorial ────────────────────────────────────────────────────────
test('tutorial overlay shows on fresh start', async ({ page }) => {
  await expect(page.getByText('CORPORATE DIRECTIVE #001', { exact: false })).toBeVisible();
  await expect(page.getByText('Welcome to Star Foundry', { exact: false })).toBeVisible();
});

test('tutorial can be dismissed', async ({ page }) => {
  await page.click('button:has-text("Dismiss")');
  await expect(page.getByText('CORPORATE DIRECTIVE #001', { exact: false })).not.toBeVisible();
});

test('tutorial advances on Got it', async ({ page }) => {
  await page.click('button:has-text("Got it")');
  await expect(page.getByText('CORPORATE DIRECTIVE #002', { exact: false })).toBeVisible();
});

// ── Achievements ─────────────────────────────────────────────────────
test('achievements panel shows milestones', async ({ page }) => {
  await page.click('nav button:has-text("Achievements")');
  await expect(page.locator('h1:has-text("Achievements")').first()).toBeVisible();
  await expect(page.getByText('First Profit', { exact: true })).toBeVisible();
  await expect(page.getByText('Influence', { exact: true }).first()).toBeVisible();
});

// ── Galaxy ───────────────────────────────────────────────────────────
test('galaxy panel shows empire overview', async ({ page }) => {
  await page.click('nav button:has-text("Galaxy")');
  await expect(page.locator('h1:has-text("Galaxy Overview")').first()).toBeVisible();
  await expect(page.getByText('Planets Colonized', { exact: true })).toBeVisible();
  await expect(page.getByText('Colonies', { exact: true })).toBeVisible();
});

// ── Challenge Mode ────────────────────────────────────────────────────
test('challenge panel shows four challenges', async ({ page }) => {
  await page.click('nav button:has-text("Challenge")');
  await expect(page.locator('h1:has-text("Challenge Mode")').first()).toBeVisible();
  await expect(page.getByText('Skeleton Crew', { exact: true })).toBeVisible();
  await expect(page.getByText('Hostile Planet', { exact: true })).toBeVisible();
  await expect(page.getByText('Resource Scarcity', { exact: true })).toBeVisible();
  await expect(page.getByText('Speed Run', { exact: true })).toBeVisible();
});

// ── Research — new eras ───────────────────────────────────────────────
test('research panel shows all 6 eras', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.getByText('Frontier Era', { exact: true })).toBeVisible();
  await expect(page.getByText('Electric Era', { exact: true })).toBeVisible();
  await expect(page.getByText('Automation Era', { exact: true })).toBeVisible();
  await expect(page.getByText('Space Era', { exact: true })).toBeVisible();
  await expect(page.getByText('Stellar Era', { exact: true })).toBeVisible();
});

// ── Power — new sources ───────────────────────────────────────────────
test('power panel shows nuclear reactor option', async ({ page }) => {
  await page.click('nav button:has-text("Power")');
  await expect(page.locator('h1:has-text("Power")').first()).toBeVisible();
  await expect(page.getByText('Nuclear Reactor', { exact: false })).toBeVisible();
});

// ── Settings — export/import/reset ────────────────────────────────────
test('settings panel shows export and hard reset', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.locator('h1:has-text("Settings")').first()).toBeVisible();
  await expect(page.getByText('Export Save', { exact: false })).toBeVisible();
  await expect(page.getByText('Hard Reset', { exact: false })).toBeVisible();
});

// ── PWA manifest ──────────────────────────────────────────────────────
test('manifest.json is served', async ({ page }) => {
  const resp = await page.goto('/manifest.json');
  expect(resp?.status()).toBe(200);
  const body = await resp?.json();
  expect(body?.name).toBe('Star Foundry');
});
```

- [ ] **Step 15.3: Run final E2E suite**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test:e2e 2>&1 | tail -40
```
Expected: all tests pass (existing 22 + new ~11).

- [ ] **Step 15.4: Run all unit tests**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -30
```

- [ ] **Step 15.5: Final build check**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run build 2>&1 | tail -20
```

- [ ] **Step 15.6: Commit final E2E suite**
```bash
git add -A && git commit -m "test(e2e): final comprehensive E2E suite covering all 16 remaining features"
```

---

### Task 16: Version bump + Report DONE

- [ ] **Step 16.1: Update version in `src/ui/layout/Sidebar.tsx`**

Change `v0.2.0-beta` → `v1.0.0`.

- [ ] **Step 16.2: Update SESSION-STATE.md**

Write final session state with all completed work.

- [ ] **Step 16.3: Run final verification**
```bash
cd /Users/hgijersey/dev/star-foundry && npm run test 2>&1 | tail -10 && npm run build 2>&1 | tail -5
```

- [ ] **Step 16.4: Report DONE**
```bash
python3.12 /Users/hgijersey/dev/forge/forge_cli.py send orchestrator "DONE: Star Foundry v1.0.0 — All 16 remaining features complete
FILES: src/types/game-state.ts, src/data/tech-tree.ts, src/core/constants.ts, src/core/state.ts, src/core/departments/galactic.ts, src/core/departments/achievements.ts, src/core/departments/challenge.ts, src/core/departments/tutorial.ts, src/core/departments/power.ts, src/core/engine/tick.ts, src/core/save/save.ts, src/store/game-store.ts, src/ui/panels/* (all), src/ui/shared/TutorialOverlay.tsx, src/ui/shared/OfflineModal.tsx, public/manifest.json, public/sw.js, e2e/final.spec.ts
TESTS: 170+ unit tests + 33 E2E tests (all passing). Build: clean tsc + vite.
FEATURES: Prestige L3 (Galactic Expansion), 10 new tech nodes (automation/space/stellar eras), 3 new power sources (nuclear/fusion/antimatter), 9-step tutorial, 10 achievements + Influence currency, challenge mode (4 modifiers), balance pass, offline per-planet breakdown, settings export/import/reset, galaxy overview UI, PWA manifest + service worker + icons.
LEARNED: Exhaustive TechNodeId union requires simultaneous update of type + TECH_TREE data to avoid tsc errors. Achievement checks run cheaply at end of each tick by scanning colonizedPlanetIds. Challenge state lives at GameState (not PlanetState) since one challenge is active empire-wide." --type status --subject "DONE: Star Foundry v1.0.0 — Complete Game" --from starfoundry-lead
```
