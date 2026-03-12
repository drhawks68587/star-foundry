# Star Foundry Alpha — Remaining Features Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete the remaining Alpha features: resource inventory panel, offline progress modal, power system (manual generator + coal plant), and tech tree (Frontier + Industrial eras with 6 nodes).

**Architecture:** All features follow the existing data→core→store→UI one-way data flow. New state (PowerState, TechState) is added to PlanetState. Power gates smelting/fabrication production. Tech tree uses RP (1/tick) to purchase nodes with tangible effects. Save/load is already complete — verified at 37/37 tests.

**Tech Stack:** React 18, TypeScript 5, Tailwind CSS 3, Zustand 4, break_infinity.js, Vitest, Vite 5

---

## Status: Already Implemented — Skip

- Save/load to localStorage: `src/core/save/save.ts` + `src/store/game-store.ts` + `src/store/use-game-loop.ts`
- Verify: `npm test` → 37/37 passing before starting

---

## Power System Design

Manual generator (always on): **10 MW capacity**
Coal plant (150C purchase): **+15 MW capacity**

Power demand:
- Per passive miner worker: **2 MW**
- Smelting active: **4 MW**
- Fabrication active: **4 MW**

Priority: mining > smelting > fabrication
- 1 worker + smelting + fab = 2+4+4 = 10 MW = exactly manual generator capacity ✓
- 2 workers + smelting + fab = 4+4+4 = 12 MW → need coal plant ← natural gate!

Manual click mining never uses power (it's manual action, not passive).

---

## Tech Tree Design

**6 nodes across 2 eras:**

| ID | Name | Era | Cost | Requires | Effect |
|----|------|-----|------|----------|--------|
| `mining_yield_1` | Improved Drills | Frontier | 10 RP | — | Click mine gives 2 ore instead of 1 |
| `coal_cadence_1` | Coal Seams | Frontier | 15 RP | — | Coal produced every 2s instead of 3s |
| `miner_slot_2` | Expanded Crew | Frontier | 25 RP | mining_yield_1 | Unlocks 2nd miner slot (maxWorkers → 2) |
| `fabrication_speed_1` | Precision Tools | Industrial | 50 RP | miner_slot_2 | Fabrication batch -1 tick (5→4) |
| `gear_value_1` | Alloy Quality | Industrial | 60 RP | fabrication_speed_1 | Iron Gear +20C sell price (50→70C) |
| `coal_plant_upgrade` | Power Grid Upgrade | Industrial | 80 RP | gear_value_1 | Coal Plant +10 MW (15→25 MW) |

RP generation: **+1 RP per game tick** (passive, always)

---

## File Map

### New Files

| File | Responsibility |
|------|----------------|
| `src/ui/panels/InventoryPanel.tsx` | All 4 resources with amounts + sell shortcuts |
| `src/ui/shared/OfflineModal.tsx` | Modal: time away + credits earned |
| `src/core/departments/power.ts` | Power capacity/demand + coal plant tick |
| `src/tests/core/departments/power.test.ts` | Power logic tests |
| `src/ui/panels/PowerPanel.tsx` | Power status + coal plant purchase |
| `src/data/tech-tree.ts` | Static tech node definitions |
| `src/core/departments/research.ts` | RP accumulation + unlockTech logic |
| `src/tests/core/departments/research.test.ts` | Research/tech logic tests |
| `src/ui/panels/ResearchPanel.tsx` | Tech tree UI with era sections |

### Modified Files

| File | Changes |
|------|---------|
| `src/types/game-state.ts` | Add PowerState, TechState, TechNodeId, OfflineGains; update ActivePanel, UiState, PlanetState |
| `src/core/state.ts` | Add power + tech to createInitialPlanet; add offlineGains:null to ui |
| `src/core/constants.ts` | Add power + tech constants |
| `src/core/engine/tick.ts` | Add tickCoalPlant + tickResearchPoints calls; pass power to departments |
| `src/core/departments/smelting.ts` | Add `isPowered = true` guard |
| `src/core/departments/fabrication.ts` | Add `isPowered = true` guard + fabrication_speed_1 effect |
| `src/core/departments/mining.ts` | clickMine checks mining_yield_1; tickMining checks coal_cadence_1 |
| `src/core/departments/credits.ts` | sellResource checks gear_value_1 for iron_gear price |
| `src/store/game-store.ts` | Add buyCoalPlant, unlockTech, dismissOfflineModal; update load() for offline gains |
| `src/ui/layout/Sidebar.tsx` | Add inventory, power, research nav items |
| `src/ui/layout/Layout.tsx` | Render InventoryPanel, PowerPanel, ResearchPanel, OfflineModal |

---

## Chunk 1: Inventory Panel + Offline Modal

### Task 1: InventoryPanel

**Files:**
- Create: `src/ui/panels/InventoryPanel.tsx`
- Modify: `src/types/game-state.ts` (add 'inventory' to ActivePanel)
- Modify: `src/ui/layout/Sidebar.tsx`
- Modify: `src/ui/layout/Layout.tsx`

- [ ] **Step 1: Add 'inventory' to ActivePanel type**

In `src/types/game-state.ts`, line 44:
```typescript
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory';
```

- [ ] **Step 2: Create InventoryPanel**

Create `src/ui/panels/InventoryPanel.tsx`:
```typescript
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { RESOURCES } from '@/data/resources';
import type { ResourceId } from '@/types/game-state';

const ALL_RESOURCES: ResourceId[] = ['iron_ore', 'coal', 'iron_ingot', 'iron_gear'];

export function InventoryPanel() {
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const sell = useGameStore((s) => s.sellResource);

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Inventory</h1>
      <p className="text-sm text-slate-400">Current resource stockpile on Kepler Prime.</p>

      <Panel title="Credits">
        <div className="flex items-center gap-2">
          <BigNumberDisplay value={credits} className="text-2xl text-yellow-400" />
          <span className="text-slate-400">C</span>
        </div>
      </Panel>

      <Panel title="Resources">
        <div className="space-y-1">
          {ALL_RESOURCES.map((id) => {
            const def = RESOURCES[id];
            const qty = inventory[id] ?? 0;
            return (
              <div
                key={id}
                className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-medium w-28 ${def.color}`}>{def.name}</span>
                  <BigNumberDisplay value={qty} />
                </div>
                <div className="flex items-center gap-3">
                  {def.sellPrice > 0 && (
                    <span className="text-xs text-slate-600 font-mono">{def.sellPrice}C ea</span>
                  )}
                  {qty > 0 && def.sellPrice > 0 && (
                    <div className="flex gap-2">
                      <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">
                        Sell 1
                      </Button>
                      <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">
                        Sell All
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
```

- [ ] **Step 3: Add inventory nav to Sidebar**

In `src/ui/layout/Sidebar.tsx`, update the NAV array (add after fabrication):
```typescript
{ id: 'inventory' as ActivePanel, label: 'Inventory', icon: '📦', activeClass: 'text-yellow-400 bg-yellow-950 border-yellow-600' },
```

- [ ] **Step 4: Render InventoryPanel in Layout**

In `src/ui/layout/Layout.tsx`, add import:
```typescript
import { InventoryPanel } from '@/ui/panels/InventoryPanel';
```

In the `<main>` block, add:
```typescript
{activePanel === 'inventory' && <InventoryPanel />}
```

- [ ] **Step 5: Build to verify**

```bash
npm run build
```
Expected: clean build, no TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add src/ui/panels/InventoryPanel.tsx src/types/game-state.ts src/ui/layout/Sidebar.tsx src/ui/layout/Layout.tsx
git commit -m "feat(ui): add InventoryPanel showing all resource stockpiles with sell shortcuts"
```

---

### Task 2: Offline Progress Modal

**Files:**
- Modify: `src/types/game-state.ts` (add OfflineGains to UiState)
- Modify: `src/core/state.ts` (offlineGains: null in ui)
- Modify: `src/store/game-store.ts` (capture gains in load(), add dismissOfflineModal)
- Create: `src/ui/shared/OfflineModal.tsx`
- Modify: `src/ui/layout/Layout.tsx`

- [ ] **Step 1: Add OfflineGains + update UiState**

In `src/types/game-state.ts`, after the ActivePanel type:
```typescript
export interface OfflineGains {
  /** Ticks simulated during offline period */
  ticks: number;
  /** Credits delta earned while offline */
  creditsGained: number;
}
```

Update UiState:
```typescript
export interface UiState {
  activePanel: ActivePanel;
  loaded: boolean;
  offlineGains: OfflineGains | null;
}
```

- [ ] **Step 2: Update createInitialState to set offlineGains: null**

In `src/core/state.ts`, update the ui field:
```typescript
ui: { activePanel: 'mining', loaded: false, offlineGains: null },
```

- [ ] **Step 3: Update game-store load() to capture gains**

In `src/store/game-store.ts`, add imports:
```typescript
import { TICK_MS, AUTO_SAVE_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
```

Update the load() method:
```typescript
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
```

Add dismissOfflineModal to the GameStore type and implementation:
```typescript
// In type:
dismissOfflineModal(): void;

// In implementation:
dismissOfflineModal() {
  set((s) => ({ ...s, ui: { ...s.ui, offlineGains: null } }));
},
```

- [ ] **Step 4: Create OfflineModal component**

Create `src/ui/shared/OfflineModal.tsx`:
```typescript
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Button } from './Button';

function formatDuration(ticks: number): string {
  const seconds = ticks;
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function OfflineModal() {
  const offlineGains = useGameStore((s) => s.ui.offlineGains);
  const dismiss = useGameStore((s) => s.dismissOfflineModal);

  if (!offlineGains) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-slate-800 border border-slate-600 rounded-lg p-6 max-w-sm w-full mx-4 shadow-2xl">
        <div className="text-center mb-4">
          <div className="text-2xl mb-2">🌙</div>
          <h2 className="text-lg font-bold text-slate-100">Welcome Back</h2>
          <p className="text-sm text-slate-400 mt-1">Operations continued while you were away.</p>
        </div>

        <div className="space-y-3 mb-5">
          <div className="flex justify-between items-center py-2 border-b border-slate-700">
            <span className="text-sm text-slate-400">Time away</span>
            <span className="font-mono text-slate-200">{formatDuration(offlineGains.ticks)}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-sm text-slate-400">Credits earned</span>
            <span className="font-mono text-yellow-400 font-bold">
              +{offlineGains.creditsGained.toLocaleString()}C
            </span>
          </div>
        </div>

        <Button onClick={dismiss} variant="primary" className="w-full">
          Continue Operations
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Add OfflineModal to Layout**

In `src/ui/layout/Layout.tsx`, add import:
```typescript
import { OfflineModal } from '@/ui/shared/OfflineModal';
```

Add `<OfflineModal />` just before the closing `</div>` of the root element:
```typescript
return (
  <div className="flex h-screen bg-[#0B0F19] text-slate-300">
    <Sidebar />
    <div className="flex-1 flex flex-col overflow-hidden">
      <header ...>...</header>
      <main ...>...</main>
    </div>
    <OfflineModal />
  </div>
);
```

- [ ] **Step 6: Build + verify**

```bash
npm run build
```
Expected: clean build.

- [ ] **Step 7: Commit**

```bash
git add src/types/game-state.ts src/core/state.ts src/store/game-store.ts src/ui/shared/OfflineModal.tsx src/ui/layout/Layout.tsx
git commit -m "feat(ui): add offline progress modal showing time elapsed and credits earned"
```

---

## Chunk 2: Power System

### Task 3: Power types, constants, initial state

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/core/constants.ts`
- Modify: `src/core/state.ts`

- [ ] **Step 1: Add power constants**

Append to `src/core/constants.ts`:
```typescript
/** Credits cost to purchase the coal plant */
export const COAL_PLANT_COST = 150;

/** Power capacity from the always-on manual generator (MW) */
export const MANUAL_GENERATOR_POWER = 10;

/** Additional power capacity from the coal plant (MW) */
export const COAL_PLANT_POWER = 15;

/** Extra MW from coal_plant_upgrade tech node */
export const COAL_PLANT_UPGRADE_BONUS = 10;

/** Power demand per passive miner worker (MW) */
export const POWER_PER_MINER = 2;

/** Power demand when smelting is active (MW) */
export const POWER_SMELTING_ACTIVE = 4;

/** Power demand when fabrication is active (MW) */
export const POWER_FABRICATION_ACTIVE = 4;

/** Ticks between coal plant consuming 1 coal */
export const COAL_PLANT_COAL_CADENCE = 3;
```

- [ ] **Step 2: Add PowerState to game-state.ts**

In `src/types/game-state.ts`, after FabricationState and before the Planet section comment:
```typescript
export interface PowerState {
  /** Whether the coal plant has been purchased (150C) */
  coalPlantPurchased: boolean;
  /** Internal tick counter for coal consumption cadence */
  coalPlantTickCount: number;
}
```

Add `power: PowerState` field to PlanetState (after fabrication, before tickCount):
```typescript
export interface PlanetState {
  id: string;
  name: string;
  inventory: Inventory;
  credits: number;
  mining: MiningState;
  smelting: SmeltingState;
  fabrication: FabricationState;
  power: PowerState;
  tickCount: number;
  lastSavedAt: number;
}
```

- [ ] **Step 3: Add power to createInitialPlanet**

In `src/core/state.ts`, add after fabrication:
```typescript
power: { coalPlantPurchased: false, coalPlantTickCount: 0 },
```

- [ ] **Step 4: Run tests to confirm they still pass**

```bash
npm test
```
Expected: 37/37 passing (power has safe defaults, no logic changed yet).

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(power): add PowerState type and power constants"
```

---

### Task 4: Power logic + tests (TDD)

**Files:**
- Create: `src/tests/core/departments/power.test.ts`
- Create: `src/core/departments/power.ts`

- [ ] **Step 1: Write failing tests**

Create `src/tests/core/departments/power.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import {
  getPowerCapacity,
  getPowerDemand,
  canPowerSmelting,
  canPowerFabrication,
  tickCoalPlant,
} from '@/core/departments/power';

describe('getPowerCapacity', () => {
  it('returns MANUAL_GENERATOR_POWER (10) without coal plant', () => {
    const p = createInitialPlanet('t', 'T');
    expect(getPowerCapacity(p)).toBe(10);
  });

  it('returns 25 with coal plant purchased (10+15)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      power: { coalPlantPurchased: true, coalPlantTickCount: 0 },
    };
    expect(getPowerCapacity(p)).toBe(25);
  });

  it('returns 35 with coal plant + coal_plant_upgrade tech (10+15+10)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      power: { coalPlantPurchased: true, coalPlantTickCount: 0 },
      tech: { researchPoints: 0, unlockedNodes: { coal_plant_upgrade: true } },
    };
    expect(getPowerCapacity(p)).toBe(35);
  });
});

describe('getPowerDemand', () => {
  it('returns 0 with no workers and no active departments', () => {
    const p = createInitialPlanet('t', 'T');
    expect(getPowerDemand(p)).toBe(0);
  });

  it('returns 2 per passive mining worker', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
    };
    expect(getPowerDemand(p)).toBe(2);
  });

  it('adds 4 for active smelting recipe', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(4);
  });

  it('adds 4 for active fabrication recipe', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(4);
  });

  it('sums all active: 1 worker + smelting + fab = 10', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    expect(getPowerDemand(p)).toBe(10);
  });
});

describe('canPowerSmelting', () => {
  it('true when capacity covers mining + smelting', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8 >= 4 → true
    expect(canPowerSmelting(p)).toBe(true);
  });

  it('false when workers consume too much for smelting to fit', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 4, maxWorkers: 4, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
    };
    // capacity=10, mining=8, available=2 < 4 → false
    expect(canPowerSmelting(p)).toBe(false);
  });
});

describe('canPowerFabrication', () => {
  it('true: 1 worker + smelting + fab exactly hits 10 capacity', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8; smelting=4, for fab: 8-4=4 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });

  it('false: 2 workers + smelting + fab exceeds manual generator capacity', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 2, maxWorkers: 2, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=4, available=6; smelting=4, for fab: 6-4=2 < 4 → false
    expect(canPowerFabrication(p)).toBe(false);
  });

  it('true: 2 workers + everything with coal plant purchased', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 2, maxWorkers: 2, tickCount: 0 },
      smelting: { activeRecipeId: 'smelt_iron_ingot', progressTicks: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 0 },
    };
    // capacity=25, mining=4, available=21; for fab: 21-4=17 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });

  it('true: fabrication alone (no smelting active) with 1 worker', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
    };
    // capacity=10, mining=2, available=8; smelting not active=0, for fab: 8 >= 4 → true
    expect(canPowerFabrication(p)).toBe(true);
  });
});

describe('tickCoalPlant', () => {
  it('does nothing when coal plant not purchased', () => {
    const p = createInitialPlanet('t', 'T');
    expect(tickCoalPlant(p)).toEqual(p);
  });

  it('increments tickCount when coal is available', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 5 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 0 },
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(1);
    expect(result.inventory.coal).toBe(5); // not consumed yet
  });

  it('consumes 1 coal and resets counter at COAL_PLANT_COAL_CADENCE (tick 3)', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 5 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 2 }, // next tick is 3
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(0);
    expect(result.inventory.coal).toBe(4);
  });

  it('resets counter but does not go below 0 coal when starved', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { coal: 0 },
      power: { coalPlantPurchased: true, coalPlantTickCount: 2 },
    };
    const result = tickCoalPlant(p);
    expect(result.power.coalPlantTickCount).toBe(0);
    expect(result.inventory.coal).toBe(0);
  });
});
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test src/tests/core/departments/power.test.ts
```
Expected: FAIL — "Cannot find module '@/core/departments/power'"

- [ ] **Step 3: Implement power.ts**

Create `src/core/departments/power.ts`:
```typescript
import type { PlanetState } from '@/types/game-state';
import {
  MANUAL_GENERATOR_POWER,
  COAL_PLANT_POWER,
  COAL_PLANT_UPGRADE_BONUS,
  POWER_PER_MINER,
  POWER_SMELTING_ACTIVE,
  POWER_FABRICATION_ACTIVE,
  COAL_PLANT_COAL_CADENCE,
} from '@/core/constants';

/** Total power generation capacity for this planet (MW). */
export function getPowerCapacity(planet: PlanetState): number {
  let capacity = MANUAL_GENERATOR_POWER;
  if (planet.power.coalPlantPurchased) {
    capacity += COAL_PLANT_POWER;
    if (planet.tech?.unlockedNodes?.coal_plant_upgrade) {
      capacity += COAL_PLANT_UPGRADE_BONUS;
    }
  }
  return capacity;
}

/** Total power demand from all active departments (MW). */
export function getPowerDemand(planet: PlanetState): number {
  let demand = planet.mining.workers * POWER_PER_MINER;
  if (planet.smelting.activeRecipeId !== null) demand += POWER_SMELTING_ACTIVE;
  if (planet.fabrication.activeRecipeId !== null) demand += POWER_FABRICATION_ACTIVE;
  return demand;
}

/** Power available after mining gets first priority. */
function powerAvailableAfterMining(planet: PlanetState): number {
  return getPowerCapacity(planet) - planet.mining.workers * POWER_PER_MINER;
}

/** Whether there's enough capacity for smelting after mining takes its share. */
export function canPowerSmelting(planet: PlanetState): boolean {
  return powerAvailableAfterMining(planet) >= POWER_SMELTING_ACTIVE;
}

/** Whether there's enough capacity for fabrication after mining + smelting take their shares. */
export function canPowerFabrication(planet: PlanetState): boolean {
  const afterMining = powerAvailableAfterMining(planet);
  const smeltingUsed = planet.smelting.activeRecipeId !== null ? POWER_SMELTING_ACTIVE : 0;
  return afterMining - smeltingUsed >= POWER_FABRICATION_ACTIVE;
}

/** Tick the coal plant: consume 1 coal every COAL_PLANT_COAL_CADENCE ticks. */
export function tickCoalPlant(planet: PlanetState): PlanetState {
  if (!planet.power.coalPlantPurchased) return planet;

  const nextCount = planet.power.coalPlantTickCount + 1;
  if (nextCount < COAL_PLANT_COAL_CADENCE) {
    return { ...planet, power: { ...planet.power, coalPlantTickCount: nextCount } };
  }

  // Cadence reached — consume coal (if available) and reset counter
  const coal = planet.inventory.coal ?? 0;
  return {
    ...planet,
    inventory: { ...planet.inventory, coal: Math.max(0, coal - 1) },
    power: { ...planet.power, coalPlantTickCount: 0 },
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test src/tests/core/departments/power.test.ts
```
Expected: all power tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/power.ts src/tests/core/departments/power.test.ts
git commit -m "feat(power): implement power capacity/demand and coal plant tick logic"
```

---

### Task 5: Wire power into tick engine

**Files:**
- Modify: `src/core/departments/smelting.ts`
- Modify: `src/core/departments/fabrication.ts`
- Modify: `src/core/engine/tick.ts`

- [ ] **Step 1: Add isPowered guard to tickSmelting**

In `src/core/departments/smelting.ts`, update the function signature and add an early return:
```typescript
export function tickSmelting(planet: PlanetState, isPowered = true): PlanetState {
  if (!isPowered) return planet;
  // ... rest of existing implementation unchanged
```

- [ ] **Step 2: Add isPowered guard to tickFabrication**

In `src/core/departments/fabrication.ts`, same pattern:
```typescript
export function tickFabrication(planet: PlanetState, isPowered = true): PlanetState {
  if (!isPowered) return planet;
  // ... rest of existing implementation unchanged
```

- [ ] **Step 3: Update tick.ts to compute power and pass to departments**

Replace the contents of `src/core/engine/tick.ts`:
```typescript
import type { GameState, PlanetState } from '@/types/game-state';
import { TICK_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
import { tickMining } from '@/core/departments/mining';
import { tickSmelting } from '@/core/departments/smelting';
import { tickFabrication } from '@/core/departments/fabrication';
import { tickCoalPlant, canPowerSmelting, canPowerFabrication } from '@/core/departments/power';

function tickPlanet(planet: PlanetState): PlanetState {
  let p = planet;
  p = tickMining(p);
  p = tickCoalPlant(p);
  p = tickSmelting(p, canPowerSmelting(p));
  p = tickFabrication(p, canPowerFabrication(p));
  return { ...p, tickCount: p.tickCount + 1 };
}

/** Apply one game tick to the active planet. */
export function tick(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return state;
  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: tickPlanet(planet) },
  };
}

/** Simulate ticks for time elapsed since lastSavedAt, capped at OFFLINE_CAP_HOURS. */
export function calculateOfflineProgress(state: GameState, lastSavedAt: number): GameState {
  const capMs = OFFLINE_CAP_HOURS * 60 * 60 * 1000;
  const elapsed = Math.min(Date.now() - lastSavedAt, capMs);
  const ticks = Math.floor(elapsed / TICK_MS);

  let current = state;
  for (let i = 0; i < ticks; i++) current = tick(current);
  return current;
}
```

- [ ] **Step 4: Run all tests**

```bash
npm test
```
Expected: 37/37 passing (isPowered defaults to true — no existing test breaks).

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/smelting.ts src/core/departments/fabrication.ts src/core/engine/tick.ts
git commit -m "feat(power): wire power gating into tick engine — smelting/fabrication pause when underpowered"
```

---

### Task 6: buyCoalPlant + PowerPanel UI

**Files:**
- Modify: `src/store/game-store.ts`
- Modify: `src/types/game-state.ts` (add 'power' to ActivePanel)
- Create: `src/ui/panels/PowerPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`
- Modify: `src/ui/layout/Layout.tsx`

- [ ] **Step 1: Add buyCoalPlant to game store**

In `src/store/game-store.ts`, add to GameStore type:
```typescript
buyCoalPlant(): void;
```

Add to imports:
```typescript
import { TICK_MS, AUTO_SAVE_MS, OFFLINE_CAP_HOURS, COAL_PLANT_COST } from '@/core/constants';
```

Add implementation (after buyMiner):
```typescript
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
```

- [ ] **Step 2: Add 'power' to ActivePanel**

In `src/types/game-state.ts`:
```typescript
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power';
```

- [ ] **Step 3: Create PowerPanel**

Create `src/ui/panels/PowerPanel.tsx`:
```typescript
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { COAL_PLANT_COST, MANUAL_GENERATOR_POWER, COAL_PLANT_POWER } from '@/core/constants';
import { getPowerCapacity, getPowerDemand } from '@/core/departments/power';

export function PowerPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const buyCoalPlant = useGameStore((s) => s.buyCoalPlant);

  const capacity = getPowerCapacity(planet);
  const demand = getPowerDemand(planet);
  const surplus = capacity - demand;
  const surplusColor = surplus >= 0 ? 'text-green-400' : 'text-red-400';
  const surplusText = surplus >= 0 ? `+${surplus} surplus` : `${surplus} deficit`;
  const canBuy = !planet.power.coalPlantPurchased && credits >= COAL_PLANT_COST;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Power Grid</h1>
      <p className="text-sm text-slate-400">Manage energy production and consumption on Kepler Prime.</p>

      <Panel title="Power Status">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xs text-slate-500 mb-1">Capacity</div>
            <div className="font-mono font-bold text-blue-400 text-lg">{capacity} MW</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Demand</div>
            <div className="font-mono font-bold text-orange-400 text-lg">{demand} MW</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Balance</div>
            <div className={`font-mono font-bold text-lg ${surplusColor}`}>{surplusText}</div>
          </div>
        </div>
        {surplus < 0 && (
          <p className="text-xs text-red-400 mt-3">
            ⚠ Power deficit — some departments are paused. Build a Coal Plant to restore operations.
          </p>
        )}
      </Panel>

      <Panel title="Generators">
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className="text-sm font-medium text-slate-200">Manual Generator</div>
              <div className="text-xs text-slate-500">Always active · No fuel required</div>
            </div>
            <div className="font-mono text-green-400 text-sm font-bold">+{MANUAL_GENERATOR_POWER} MW</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className={`text-sm font-medium ${planet.power.coalPlantPurchased ? 'text-slate-200' : 'text-slate-500'}`}>
                Coal Plant
              </div>
              <div className="text-xs text-slate-500">
                {planet.power.coalPlantPurchased
                  ? 'Active · consumes 1 coal every 3s'
                  : `Costs ${COAL_PLANT_COST}C to construct`}
              </div>
            </div>
            {planet.power.coalPlantPurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{COAL_PLANT_POWER} MW</div>
            ) : (
              <Button onClick={buyCoalPlant} disabled={!canBuy} variant="secondary">
                Build ({COAL_PLANT_COST}C)
              </Button>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Consumers">
        <div className="space-y-1 text-sm">
          {planet.mining.workers > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">
                Mining ({planet.mining.workers} worker{planet.mining.workers > 1 ? 's' : ''})
              </span>
              <span className="font-mono text-orange-400">-{planet.mining.workers * 2} MW</span>
            </div>
          )}
          {planet.smelting.activeRecipeId && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Smelting</span>
              <span className="font-mono text-orange-400">-4 MW</span>
            </div>
          )}
          {planet.fabrication.activeRecipeId && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Fabrication</span>
              <span className="font-mono text-orange-400">-4 MW</span>
            </div>
          )}
          {demand === 0 && <div className="text-slate-600 text-xs">No active consumers.</div>}
        </div>
      </Panel>
    </div>
  );
}
```

- [ ] **Step 4: Add power to Sidebar nav**

In `src/ui/layout/Sidebar.tsx`, add to NAV (after inventory):
```typescript
{ id: 'power' as ActivePanel, label: 'Power', icon: '⚡', activeClass: 'text-green-400 bg-green-950 border-green-600' },
```

- [ ] **Step 5: Render PowerPanel in Layout**

In `src/ui/layout/Layout.tsx`, add import and render:
```typescript
import { PowerPanel } from '@/ui/panels/PowerPanel';
// in <main>:
{activePanel === 'power' && <PowerPanel />}
```

- [ ] **Step 6: Build + run all tests**

```bash
npm run build && npm test
```
Expected: clean build, all tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/store/game-store.ts src/types/game-state.ts src/ui/panels/PowerPanel.tsx src/ui/layout/Sidebar.tsx src/ui/layout/Layout.tsx
git commit -m "feat(power): add coal plant purchase action + PowerPanel with status display"
```

---

## Chunk 3: Tech Tree

### Task 7: Tech types + data + initial state

**Files:**
- Modify: `src/types/game-state.ts`
- Create: `src/data/tech-tree.ts`
- Modify: `src/core/constants.ts`
- Modify: `src/core/state.ts`

- [ ] **Step 1: Add TechNodeId and TechState to game-state.ts**

In `src/types/game-state.ts`, after PowerState:
```typescript
export type TechNodeId =
  | 'mining_yield_1'
  | 'coal_cadence_1'
  | 'miner_slot_2'
  | 'fabrication_speed_1'
  | 'gear_value_1'
  | 'coal_plant_upgrade';

export interface TechState {
  /** Accumulated research points */
  researchPoints: number;
  /** Nodes purchased with RP */
  unlockedNodes: Partial<Record<TechNodeId, boolean>>;
}
```

Add `tech: TechState` to PlanetState (after power, before tickCount):
```typescript
export interface PlanetState {
  id: string;
  name: string;
  inventory: Inventory;
  credits: number;
  mining: MiningState;
  smelting: SmeltingState;
  fabrication: FabricationState;
  power: PowerState;
  tech: TechState;
  tickCount: number;
  lastSavedAt: number;
}
```

- [ ] **Step 2: Create tech tree data**

Create `src/data/tech-tree.ts`:
```typescript
import type { TechNodeId } from '@/types/game-state';

export type TechEra = 'frontier' | 'industrial';

export interface TechNode {
  id: TechNodeId;
  name: string;
  description: string;
  era: TechEra;
  cost: number; // RP
  requires: TechNodeId[];
}

export const TECH_TREE: TechNode[] = [
  // ── Frontier Era ──────────────────────────────────────────────
  {
    id: 'mining_yield_1',
    name: 'Improved Drills',
    description: 'Manual mining yields 2 iron ore per click instead of 1.',
    era: 'frontier',
    cost: 10,
    requires: [],
  },
  {
    id: 'coal_cadence_1',
    name: 'Coal Seams',
    description: 'Miners find coal deposits more frequently. Coal every 2s instead of 3s.',
    era: 'frontier',
    cost: 15,
    requires: [],
  },
  {
    id: 'miner_slot_2',
    name: 'Expanded Crew',
    description: 'Hire a second miner. Unlocks the second workforce slot.',
    era: 'frontier',
    cost: 25,
    requires: ['mining_yield_1'],
  },
  // ── Industrial Era ────────────────────────────────────────────
  {
    id: 'fabrication_speed_1',
    name: 'Precision Tools',
    description: 'Improved tooling cuts Fabrication batch time by 1 tick (5s → 4s).',
    era: 'industrial',
    cost: 50,
    requires: ['miner_slot_2'],
  },
  {
    id: 'gear_value_1',
    name: 'Alloy Quality',
    description: 'Iron Gears fetch a premium. Sell price +20C each (50C → 70C).',
    era: 'industrial',
    cost: 60,
    requires: ['fabrication_speed_1'],
  },
  {
    id: 'coal_plant_upgrade',
    name: 'Power Grid Upgrade',
    description: 'Improved coal plant turbines add +10 MW capacity.',
    era: 'industrial',
    cost: 80,
    requires: ['gear_value_1'],
  },
];

export const TECH_BY_ID: Record<TechNodeId, TechNode> = Object.fromEntries(
  TECH_TREE.map((n) => [n.id, n])
) as Record<TechNodeId, TechNode>;
```

- [ ] **Step 3: Add tech constants**

Append to `src/core/constants.ts`:
```typescript
/** Research points earned per game tick */
export const RP_PER_TICK = 1;

/** Iron gear sell price bonus from gear_value_1 tech node */
export const GEAR_VALUE_BONUS = 20;
```

- [ ] **Step 4: Add tech to createInitialPlanet**

In `src/core/state.ts`, add after power:
```typescript
tech: { researchPoints: 0, unlockedNodes: {} },
```

- [ ] **Step 5: Run tests to verify they still pass**

```bash
npm test
```
Expected: all tests pass (safe defaults, no logic changed yet).

- [ ] **Step 6: Commit**

```bash
git add src/types/game-state.ts src/data/tech-tree.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(tech): add TechState types, tech tree data (6 nodes, Frontier + Industrial eras)"
```

---

### Task 8: RP generation + tech unlock logic + tests (TDD)

**Files:**
- Create: `src/tests/core/departments/research.test.ts`
- Create: `src/core/departments/research.ts`
- Modify: `src/core/engine/tick.ts`

- [ ] **Step 1: Write failing tests**

Create `src/tests/core/departments/research.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import { tickResearchPoints, unlockTech } from '@/core/departments/research';
import { RP_PER_TICK } from '@/core/constants';

describe('tickResearchPoints', () => {
  it('adds RP_PER_TICK each tick', () => {
    const p = createInitialPlanet('t', 'T');
    const result = tickResearchPoints(p);
    expect(result.tech.researchPoints).toBe(RP_PER_TICK);
  });

  it('accumulates correctly over multiple ticks', () => {
    let p = createInitialPlanet('t', 'T');
    for (let i = 0; i < 10; i++) p = tickResearchPoints(p);
    expect(p.tech.researchPoints).toBe(10 * RP_PER_TICK);
  });
});

describe('unlockTech', () => {
  it('returns null when insufficient RP', () => {
    const p = createInitialPlanet('t', 'T'); // 0 RP, mining_yield_1 costs 10
    expect(unlockTech(p, 'mining_yield_1')).toBeNull();
  });

  it('returns null when prerequisites not met', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 50, unlockedNodes: {} },
    };
    // miner_slot_2 requires mining_yield_1
    expect(unlockTech(p, 'miner_slot_2')).toBeNull();
  });

  it('returns null when already unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 20, unlockedNodes: { mining_yield_1: true } },
    };
    expect(unlockTech(p, 'mining_yield_1')).toBeNull();
  });

  it('deducts RP and marks node unlocked on success', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 15, unlockedNodes: {} },
    };
    const result = unlockTech(p, 'mining_yield_1'); // costs 10
    expect(result).not.toBeNull();
    expect(result!.tech.researchPoints).toBe(5);
    expect(result!.tech.unlockedNodes.mining_yield_1).toBe(true);
  });

  it('unlocking miner_slot_2 sets mining.maxWorkers to 2', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 30, unlockedNodes: { mining_yield_1: true } },
    };
    const result = unlockTech(p, 'miner_slot_2'); // costs 25, prereq met
    expect(result).not.toBeNull();
    expect(result!.mining.maxWorkers).toBe(2);
  });

  it('unlocking a node with no side-effects does not change other state', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 20, unlockedNodes: {} },
    };
    const result = unlockTech(p, 'coal_cadence_1'); // costs 15
    expect(result!.mining.maxWorkers).toBe(1); // unchanged
    expect(result!.tech.unlockedNodes.coal_cadence_1).toBe(true);
  });
});
```

- [ ] **Step 2: Run to confirm they fail**

```bash
npm test src/tests/core/departments/research.test.ts
```
Expected: FAIL — module not found.

- [ ] **Step 3: Implement research.ts**

Create `src/core/departments/research.ts`:
```typescript
import type { PlanetState, TechNodeId } from '@/types/game-state';
import { TECH_BY_ID } from '@/data/tech-tree';
import { RP_PER_TICK } from '@/core/constants';

/** Add RP_PER_TICK research points to the planet each tick. */
export function tickResearchPoints(planet: PlanetState): PlanetState {
  return {
    ...planet,
    tech: { ...planet.tech, researchPoints: planet.tech.researchPoints + RP_PER_TICK },
  };
}

/**
 * Attempt to unlock a tech node.
 * Returns updated PlanetState on success, null if conditions not met.
 */
export function unlockTech(planet: PlanetState, nodeId: TechNodeId): PlanetState | null {
  const node = TECH_BY_ID[nodeId];
  if (!node) return null;
  if (planet.tech.unlockedNodes[nodeId]) return null;
  if (!node.requires.every((req) => planet.tech.unlockedNodes[req])) return null;
  if (planet.tech.researchPoints < node.cost) return null;

  let updated: PlanetState = {
    ...planet,
    tech: {
      ...planet.tech,
      researchPoints: planet.tech.researchPoints - node.cost,
      unlockedNodes: { ...planet.tech.unlockedNodes, [nodeId]: true },
    },
  };

  // Side-effects for nodes that change other state immediately
  if (nodeId === 'miner_slot_2') {
    updated = { ...updated, mining: { ...updated.mining, maxWorkers: 2 } };
  }

  return updated;
}
```

- [ ] **Step 4: Run to confirm tests pass**

```bash
npm test src/tests/core/departments/research.test.ts
```
Expected: all research tests PASS.

- [ ] **Step 5: Add tickResearchPoints to tick.ts**

In `src/core/engine/tick.ts`, add import and call in tickPlanet:
```typescript
import { tickResearchPoints } from '@/core/departments/research';

function tickPlanet(planet: PlanetState): PlanetState {
  let p = planet;
  p = tickMining(p);
  p = tickCoalPlant(p);
  p = tickSmelting(p, canPowerSmelting(p));
  p = tickFabrication(p, canPowerFabrication(p));
  p = tickResearchPoints(p);
  return { ...p, tickCount: p.tickCount + 1 };
}
```

- [ ] **Step 6: Run all tests**

```bash
npm test
```
Expected: all tests pass.

- [ ] **Step 7: Commit**

```bash
git add src/core/departments/research.ts src/tests/core/departments/research.test.ts src/core/engine/tick.ts
git commit -m "feat(tech): implement RP generation (1/tick) and tech unlock logic with tests"
```

---

### Task 9: Wire tech effects into departments

**Files:**
- Modify: `src/core/departments/mining.ts`
- Modify: `src/core/departments/fabrication.ts`
- Modify: `src/core/departments/credits.ts`
- Modify: `src/tests/core/departments/mining.test.ts`
- Modify: `src/tests/core/departments/fabrication.test.ts`
- Modify: `src/tests/credits.test.ts`

**Tech effects to wire:**
1. `mining_yield_1` → clickMine yields 2 ore instead of 1
2. `coal_cadence_1` → coal every 2 ticks instead of 3
3. `fabrication_speed_1` → fabrication durationTicks reduced by 1 (5→4)
4. `gear_value_1` → iron_gear sells for +20C (50→70C)

- [ ] **Step 1: Add tech effect tests to mining**

In `src/tests/core/departments/mining.test.ts`, add a new describe block:
```typescript
describe('clickMine with tech', () => {
  it('mines 1 ore without mining_yield_1', () => {
    const p = createInitialPlanet('t', 'T');
    const result = clickMine(p);
    expect(result.inventory.iron_ore).toBe(1);
  });

  it('mines 2 ore with mining_yield_1 unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 0, unlockedNodes: { mining_yield_1: true } },
    };
    const result = clickMine(p);
    expect(result.inventory.iron_ore).toBe(2);
  });
});

describe('tickMining with coal_cadence_1 tech', () => {
  it('produces coal every 2 ticks with coal_cadence_1 unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      tech: { researchPoints: 0, unlockedNodes: { coal_cadence_1: true } },
    };
    let result = tickMining(p); // tick 1 — no coal yet (1 % 2 !== 0)
    expect(result.inventory.coal ?? 0).toBe(0);
    result = tickMining(result); // tick 2 — coal! (2 % 2 === 0)
    expect(result.inventory.coal ?? 0).toBe(1);
  });
});
```

- [ ] **Step 2: Run to confirm new mining tests fail**

```bash
npm test src/tests/core/departments/mining.test.ts
```
Expected: new tech tests FAIL.

- [ ] **Step 3: Update mining.ts for tech effects**

In `src/core/departments/mining.ts`, update `clickMine`:
```typescript
export function clickMine(planet: PlanetState): PlanetState {
  const amount = planet.tech?.unlockedNodes?.mining_yield_1 ? 2 : CLICK_MINE_AMOUNT;
  return { ...planet, inventory: add(planet.inventory, 'iron_ore', amount) };
}
```

Update `tickMining`, replacing the `MINER_COAL_EVERY_N_TICKS` check:
```typescript
export function tickMining(planet: PlanetState): PlanetState {
  if (planet.mining.workers === 0) return planet;

  const nextTick = planet.mining.tickCount + 1;
  const coalCadence = planet.tech?.unlockedNodes?.coal_cadence_1 ? 2 : MINER_COAL_EVERY_N_TICKS;
  let inv = add(planet.inventory, 'iron_ore', MINER_ORE_PER_TICK * planet.mining.workers);

  if (nextTick % coalCadence === 0) {
    inv = add(inv, 'coal', planet.mining.workers);
  }

  return { ...planet, inventory: inv, mining: { ...planet.mining, tickCount: nextTick } };
}
```

- [ ] **Step 4: Run mining tests**

```bash
npm test src/tests/core/departments/mining.test.ts
```
Expected: all mining tests PASS.

- [ ] **Step 5: Add tech effect test to fabrication**

In `src/tests/core/departments/fabrication.test.ts`, add:
```typescript
describe('tickFabrication with fabrication_speed_1 tech', () => {
  it('completes iron_gear batch in 4 ticks instead of 5 with tech', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      inventory: { iron_ingot: 5 },
      fabrication: { activeRecipeId: 'fab_iron_gear', progressTicks: 0 },
      tech: { researchPoints: 0, unlockedNodes: { fabrication_speed_1: true } },
    };
    // Tick 1: starts batch (consumes iron_ingot), progressTicks=1
    // Tick 2: progressTicks=2
    // Tick 3: progressTicks=3 — NOT complete (need 4 ticks total)
    let result = p;
    for (let i = 0; i < 3; i++) result = tickFabrication(result);
    expect(result.inventory.iron_gear ?? 0).toBe(0);

    // Tick 4: next=4 >= effectiveDuration(4) → complete!
    result = tickFabrication(result);
    expect(result.inventory.iron_gear ?? 0).toBe(1);
  });
});
```

- [ ] **Step 6: Run to confirm new fabrication test fails**

```bash
npm test src/tests/core/departments/fabrication.test.ts
```
Expected: new tech test FAIL.

- [ ] **Step 7: Update fabrication.ts for fabrication_speed_1**

In `src/core/departments/fabrication.ts`, update the batch-complete check inside `tickFabrication`.

Change the line `if (next >= recipe.durationTicks) {` to use an effective duration:
```typescript
  const next = progressTicks + 1;
  const effectiveDuration =
    recipe.durationTicks - (planet.tech?.unlockedNodes?.fabrication_speed_1 ? 1 : 0);

  // Batch complete — deliver output
  if (next >= effectiveDuration) {
```

- [ ] **Step 8: Run fabrication tests**

```bash
npm test src/tests/core/departments/fabrication.test.ts
```
Expected: all fabrication tests PASS.

- [ ] **Step 9: Add gear_value_1 test to credits**

In `src/tests/credits.test.ts`, add:
```typescript
it('applies gear_value_1 bonus when selling iron_gear (+20C)', () => {
  const p: PlanetState = {
    ...createInitialPlanet('t', 'T'),
    inventory: { iron_gear: 1 },
    tech: { researchPoints: 0, unlockedNodes: { gear_value_1: true } },
  };
  const result = sellResource(p, 'iron_gear', 1);
  expect(result.credits).toBe(70); // 50 base + 20 bonus
});

it('base iron_gear price without tech is 50C', () => {
  const p: PlanetState = {
    ...createInitialPlanet('t', 'T'),
    inventory: { iron_gear: 1 },
  };
  const result = sellResource(p, 'iron_gear', 1);
  expect(result.credits).toBe(50);
});
```

- [ ] **Step 10: Run to confirm new credits test fails**

```bash
npm test src/tests/credits.test.ts
```
Expected: gear_value_1 test FAIL.

- [ ] **Step 11: Update credits.ts for gear_value_1**

In `src/core/departments/credits.ts`, add import and helper:
```typescript
import { GEAR_VALUE_BONUS } from '@/core/constants';
import type { ResourceId } from '@/types/game-state';
```

Add before `sellResource`:
```typescript
function getEffectiveSellPrice(planet: PlanetState, resourceId: ResourceId): number {
  const base = RESOURCES[resourceId as keyof typeof RESOURCES]?.sellPrice ?? 0;
  if (resourceId === 'iron_gear' && planet.tech?.unlockedNodes?.gear_value_1) {
    return base + GEAR_VALUE_BONUS;
  }
  return base;
}
```

Update `sellResource` to use it:
```typescript
export function sellResource(planet: PlanetState, resourceId: string, amount: number): PlanetState {
  const def = RESOURCES[resourceId as keyof typeof RESOURCES];
  if (!def || def.sellPrice === 0) return planet;

  const available = planet.inventory[resourceId as keyof typeof planet.inventory] ?? 0;
  if (available <= 0) return planet;

  const sellAmount = Math.min(amount, available);
  const price = getEffectiveSellPrice(planet, resourceId as ResourceId);
  const earned = new Decimal(sellAmount).mul(price).toNumber();

  return {
    ...planet,
    credits: planet.credits + earned,
    inventory: { ...planet.inventory, [resourceId]: available - sellAmount },
  };
}
```

- [ ] **Step 12: Run all tests**

```bash
npm test
```
Expected: all tests pass (37+ with new tech tests).

- [ ] **Step 13: Commit**

```bash
git add src/core/departments/mining.ts src/core/departments/fabrication.ts src/core/departments/credits.ts src/tests/core/departments/mining.test.ts src/tests/core/departments/fabrication.test.ts src/tests/credits.test.ts
git commit -m "feat(tech): wire tech effects into mining, fabrication, and credits departments"
```

---

### Task 10: unlockTech store action + ResearchPanel UI

**Files:**
- Modify: `src/store/game-store.ts`
- Modify: `src/types/game-state.ts` (add 'research' to ActivePanel)
- Create: `src/ui/panels/ResearchPanel.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`
- Modify: `src/ui/layout/Layout.tsx`

- [ ] **Step 1: Add unlockTech to game store**

In `src/store/game-store.ts`, add imports:
```typescript
import type { TechNodeId } from '@/types/game-state';
import { unlockTech as unlockTechCore } from '@/core/departments/research';
```

Add to GameStore type:
```typescript
unlockTech(nodeId: TechNodeId): void;
```

Add implementation (after buyCoalPlant):
```typescript
unlockTech(nodeId: TechNodeId) {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    const updated = unlockTechCore(planet, nodeId);
    if (!updated) return s;
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
```

- [ ] **Step 2: Add 'research' to ActivePanel**

In `src/types/game-state.ts`:
```typescript
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power' | 'research';
```

- [ ] **Step 3: Create ResearchPanel**

Create `src/ui/panels/ResearchPanel.tsx`:
```typescript
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { TECH_TREE, type TechEra } from '@/data/tech-tree';
import type { TechNodeId } from '@/types/game-state';

const ERA_CONFIG: Record<TechEra, { label: string; color: string }> = {
  frontier: { label: 'Frontier Era', color: 'text-blue-400' },
  industrial: { label: 'Industrial Era', color: 'text-orange-400' },
};

const ERAS: TechEra[] = ['frontier', 'industrial'];

export function ResearchPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const unlockTech = useGameStore((s) => s.unlockTech);

  const rp = Math.floor(planet.tech.researchPoints);
  const unlocked = planet.tech.unlockedNodes;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Research</h1>
      <div className="flex items-center gap-3">
        <span className="text-sm text-slate-400">Research Points:</span>
        <span className="font-mono font-bold text-purple-400 text-xl">{rp} RP</span>
        <span className="text-xs text-slate-600 font-mono">+1/sec</span>
      </div>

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
```

- [ ] **Step 4: Add research to Sidebar nav**

In `src/ui/layout/Sidebar.tsx`, add to NAV (after power):
```typescript
{ id: 'research' as ActivePanel, label: 'Research', icon: '🔬', activeClass: 'text-purple-400 bg-purple-950 border-purple-600' },
```

- [ ] **Step 5: Render ResearchPanel in Layout**

In `src/ui/layout/Layout.tsx`, add import and render:
```typescript
import { ResearchPanel } from '@/ui/panels/ResearchPanel';
// in <main>:
{activePanel === 'research' && <ResearchPanel />}
```

- [ ] **Step 6: Final build + full test run**

```bash
npm run build && npm test
```
Expected: clean build, all tests passing (37 original + new power + research tests).

- [ ] **Step 7: Final commit**

```bash
git add src/store/game-store.ts src/types/game-state.ts src/ui/panels/ResearchPanel.tsx src/ui/layout/Sidebar.tsx src/ui/layout/Layout.tsx
git commit -m "feat(tech): add ResearchPanel with Frontier/Industrial era tech tree UI"
```

---

## Final Verification

After all tasks complete, verify:

```bash
npm run build && npm test
```

Expected:
- Build: clean (no TypeScript errors)
- Tests: all passing (50+ tests)

**Panels now in Sidebar:** Mining · Smelting · Fabrication · Inventory · Power · Research

**Game loop:** mine → smelt → fabricate → sell for credits → buy passive miner → buy coal plant (150C) → unlock 2nd miner (via tech) → research upgrades with RP

Send DONE to orchestrator:
```bash
python3.12 /Users/hgijersey/dev/forge/forge_cli.py send orchestrator "DONE: Alpha remaining features complete
FILES: src/types/game-state.ts, src/core/constants.ts, src/core/state.ts, src/core/engine/tick.ts, src/core/departments/power.ts, src/core/departments/research.ts, src/core/departments/mining.ts, src/core/departments/fabrication.ts, src/core/departments/credits.ts, src/store/game-store.ts, src/data/tech-tree.ts, src/ui/panels/InventoryPanel.tsx, src/ui/panels/PowerPanel.tsx, src/ui/panels/ResearchPanel.tsx, src/ui/shared/OfflineModal.tsx, src/ui/layout/Sidebar.tsx, src/ui/layout/Layout.tsx
TESTS: 50+/50+ passing
LEARNED: Power gating with 1MW=exactly-enough creates natural coal plant purchase gate; TechNodeId as discriminated union makes tech checks optional-chained and safe" --type status --subject "DONE: Alpha remaining features (inventory, offline modal, power, tech tree)" --from starfoundry-lead
```
