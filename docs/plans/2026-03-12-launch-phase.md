# Launch Phase Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the 3 missing support departments (Logistics, Defense, Exploration) and Prestige Layer 2 (Sector Conquest) to complete the Star Foundry web game for Dillon's test.

**Architecture:** New departments follow the established pattern: types in `game-state.ts`, constants in `constants.ts`, pure-function logic in `core/departments/`, store actions in `game-store.ts`, UI panels in `ui/panels/`. Logistics uses post-tick inventory capping (no changes to individual tick functions). Defense ticks only in Standard mode. Exploration uses a simple countdown expedition timer.

**Tech Stack:** TypeScript, React, Zustand, break_infinity.js (Decimal), Vitest, Playwright

---

## File Structure

**Modify:**
- `src/types/game-state.ts` — add LogisticsState, DefenseState, ExplorationState, SectorConquestState, panel union type
- `src/core/constants.ts` — logistics/defense/exploration constants
- `src/core/state.ts` — add initial states for new departments in createInitialPlanet/createInitialState
- `src/core/engine/tick.ts` — wire in logistics cap, tickDefense, tickExploration; pass conveyor bonus to tickFabrication
- `src/core/departments/prestige.ts` — add Sector Conquest logic
- `src/core/save/save.ts` — migration for new state fields
- `src/store/game-store.ts` — new store actions (buyWarehouse, buyConveyor, buyTurret, buyWall, startExpedition, performSectorConquest, buySectorPerk)
- `src/ui/layout/Layout.tsx` — add new panel routes
- `src/ui/layout/Sidebar.tsx` — add new panel nav entries

**Create:**
- `src/core/departments/logistics.ts` — storage capacity helper, conveyor bonus, upgrade purchase
- `src/core/departments/defense.ts` — raid tick, defense rating, upgrade purchase
- `src/core/departments/exploration.ts` — expedition tick, discovery logic
- `src/ui/panels/LogisticsPanel.tsx`
- `src/ui/panels/DefensePanel.tsx`
- `src/ui/panels/ExplorationPanel.tsx`
- `src/tests/core/departments/logistics.test.ts`
- `src/tests/core/departments/defense.test.ts`
- `src/tests/core/departments/exploration.test.ts`

**Modify tests:**
- `src/tests/core/departments/prestige.test.ts` — add Sector Conquest tests

---

## Chunk 1: Logistics Department

### Task 1: Logistics Types & Constants

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/core/constants.ts`

- [ ] **Step 1: Add LogisticsState to game-state.ts**

Add after `PowerState` and before the `// ── Tech ──` comment:

```typescript
export interface LogisticsState {
  /** Warehouse level (0 = base, max 3). Each level adds +400 storage per resource. */
  warehouseLevel: number;
  /** Conveyor level (0 = base, max 2). Each level adds +20% fabrication batch speed. */
  conveyorLevel: number;
}
```

Add `'logistics' | 'defense' | 'exploration'` to the `ActivePanel` type:
```typescript
export type ActivePanel = 'mining' | 'smelting' | 'fabrication' | 'inventory' | 'power' | 'research' | 'assembly' | 'colony' | 'planets' | 'prestige' | 'settings' | 'logistics' | 'defense' | 'exploration';
```

Add `logistics: LogisticsState;` to `PlanetState` after `power: PowerState;`.

- [ ] **Step 2: Add logistics constants to constants.ts**

```typescript
/** Base storage per resource before warehouse upgrades */
export const BASE_STORAGE_CAPACITY = 200;

/** Additional storage per warehouse level */
export const WAREHOUSE_LEVEL_BONUS = 400;

/** Max warehouse level */
export const MAX_WAREHOUSE_LEVEL = 3;

/** Credit cost per warehouse level (level 1, 2, 3) */
export const WAREHOUSE_COSTS = [200, 500, 1200] as const;

/** Max conveyor level */
export const MAX_CONVEYOR_LEVEL = 2;

/** Credit cost per conveyor level (level 1, 2) */
export const CONVEYOR_COSTS = [150, 400] as const;

/** Fabrication speed multiplier bonus per conveyor level (additive) */
export const CONVEYOR_SPEED_BONUS_PER_LEVEL = 0.2;
```

- [ ] **Step 3: Update createInitialPlanet in state.ts**

Add `logistics: { warehouseLevel: 0, conveyorLevel: 0 },` to the returned object.

- [ ] **Step 4: Verify TypeScript compiles**

```bash
npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(logistics): add types, constants, and initial state"
```

---

### Task 2: Logistics Core Logic (TDD)

**Files:**
- Create: `src/core/departments/logistics.ts`
- Create: `src/tests/core/departments/logistics.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/tests/core/departments/logistics.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { getStorageCapacity, getConveyorSpeedMultiplier, buyWarehouseUpgrade, buyConveyorUpgrade, capInventoryToStorage } from '@/core/departments/logistics';
import type { PlanetState } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('getStorageCapacity', () => {
  it('returns base capacity at level 0', () => {
    const p = makePlanet();
    expect(getStorageCapacity(p)).toBe(200);
  });

  it('returns 600 at warehouse level 1', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 1, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(600);
  });

  it('returns 1000 at warehouse level 2', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 2, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(1000);
  });

  it('returns 1400 at warehouse level 3', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 3, conveyorLevel: 0 } });
    expect(getStorageCapacity(p)).toBe(1400);
  });
});

describe('getConveyorSpeedMultiplier', () => {
  it('returns 1.0 at level 0 (no bonus)', () => {
    const p = makePlanet();
    expect(getConveyorSpeedMultiplier(p)).toBe(1.0);
  });

  it('returns 0.8 at level 1 (20% faster = 0.8x duration)', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 1 } });
    expect(getConveyorSpeedMultiplier(p)).toBeCloseTo(0.8);
  });

  it('returns 0.6 at level 2 (40% faster = 0.6x duration)', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 2 } });
    expect(getConveyorSpeedMultiplier(p)).toBeCloseTo(0.6);
  });
});

describe('buyWarehouseUpgrade', () => {
  it('returns null if already at max level', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 3, conveyorLevel: 0 }, credits: 9999 });
    expect(buyWarehouseUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 100 });
    expect(buyWarehouseUpgrade(p)).toBeNull();
  });

  it('upgrades warehouse level and deducts cost', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 500 });
    const updated = buyWarehouseUpgrade(p);
    expect(updated).not.toBeNull();
    expect(updated!.logistics.warehouseLevel).toBe(1);
    expect(updated!.credits).toBe(300); // 500 - 200
  });

  it('uses correct cost for each level (level 2 costs 500)', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 1, conveyorLevel: 0 }, credits: 600 });
    const updated = buyWarehouseUpgrade(p);
    expect(updated!.logistics.warehouseLevel).toBe(2);
    expect(updated!.credits).toBe(100); // 600 - 500
  });
});

describe('buyConveyorUpgrade', () => {
  it('returns null if already at max level', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 2 }, credits: 9999 });
    expect(buyConveyorUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 50 });
    expect(buyConveyorUpgrade(p)).toBeNull();
  });

  it('upgrades conveyor level and deducts cost', () => {
    const p = makePlanet({ logistics: { warehouseLevel: 0, conveyorLevel: 0 }, credits: 300 });
    const updated = buyConveyorUpgrade(p);
    expect(updated!.logistics.conveyorLevel).toBe(1);
    expect(updated!.credits).toBe(150); // 300 - 150
  });
});

describe('capInventoryToStorage', () => {
  it('does not change inventory within capacity', () => {
    const p = makePlanet({ inventory: { iron_ore: 100 } });
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(100);
  });

  it('caps inventory to storage capacity', () => {
    const p = makePlanet({ inventory: { iron_ore: 999 } }); // base cap = 200
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(200);
  });

  it('caps all resources independently', () => {
    const p = makePlanet({ inventory: { iron_ore: 999, coal: 999 } });
    const capped = capInventoryToStorage(p);
    expect(capped.inventory.iron_ore).toBe(200);
    expect(capped.inventory.coal).toBe(200);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test -- --run src/tests/core/departments/logistics.test.ts
```

Expected: FAIL (module not found)

- [ ] **Step 3: Implement logistics.ts**

Create `src/core/departments/logistics.ts`:

```typescript
import type { PlanetState } from '@/types/game-state';
import {
  BASE_STORAGE_CAPACITY,
  WAREHOUSE_LEVEL_BONUS,
  MAX_WAREHOUSE_LEVEL,
  WAREHOUSE_COSTS,
  MAX_CONVEYOR_LEVEL,
  CONVEYOR_COSTS,
  CONVEYOR_SPEED_BONUS_PER_LEVEL,
} from '@/core/constants';

/** Total storage capacity per resource slot. */
export function getStorageCapacity(planet: PlanetState): number {
  return BASE_STORAGE_CAPACITY + planet.logistics.warehouseLevel * WAREHOUSE_LEVEL_BONUS;
}

/**
 * Conveyor speed multiplier for fabrication batch duration.
 * < 1.0 = faster (e.g. 0.8 = 20% faster).
 */
export function getConveyorSpeedMultiplier(planet: PlanetState): number {
  return Math.max(0.2, 1.0 - planet.logistics.conveyorLevel * CONVEYOR_SPEED_BONUS_PER_LEVEL);
}

/** Upgrade warehouse level. Returns updated planet or null if cannot upgrade. */
export function buyWarehouseUpgrade(planet: PlanetState): PlanetState | null {
  const { warehouseLevel } = planet.logistics;
  if (warehouseLevel >= MAX_WAREHOUSE_LEVEL) return null;
  const cost = WAREHOUSE_COSTS[warehouseLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    logistics: { ...planet.logistics, warehouseLevel: warehouseLevel + 1 },
  };
}

/** Upgrade conveyor level. Returns updated planet or null if cannot upgrade. */
export function buyConveyorUpgrade(planet: PlanetState): PlanetState | null {
  const { conveyorLevel } = planet.logistics;
  if (conveyorLevel >= MAX_CONVEYOR_LEVEL) return null;
  const cost = CONVEYOR_COSTS[conveyorLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    logistics: { ...planet.logistics, conveyorLevel: conveyorLevel + 1 },
  };
}

/** Cap all inventory values to the planet's storage capacity. Called post-tick. */
export function capInventoryToStorage(planet: PlanetState): PlanetState {
  const cap = getStorageCapacity(planet);
  const capped = { ...planet.inventory };
  for (const key of Object.keys(capped) as (keyof typeof capped)[]) {
    const val = capped[key];
    if (val !== undefined && val > cap) {
      capped[key] = cap;
    }
  }
  return { ...planet, inventory: capped };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test -- --run src/tests/core/departments/logistics.test.ts
```

Expected: all logistics tests pass

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/logistics.ts src/tests/core/departments/logistics.test.ts
git commit -m "feat(logistics): add core logic with storage capping and upgrade purchases"
```

---

### Task 3: Wire Logistics into Tick Engine

**Files:**
- Modify: `src/core/engine/tick.ts`

- [ ] **Step 1: Import logistics helpers and wire into tickPlanet**

Update `src/core/engine/tick.ts`:

```typescript
import type { GameState, PlanetState, PrestigeMultipliers } from '@/types/game-state';
import { TICK_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
import { tickMining } from '@/core/departments/mining';
import { tickSmelting } from '@/core/departments/smelting';
import { tickFabrication } from '@/core/departments/fabrication';
import { tickAssembly } from '@/core/departments/assembly';
import { tickCoalPlant, canPowerSmelting, canPowerFabrication, canPowerAssembly } from '@/core/departments/power';
import { tickResearchPoints } from '@/core/departments/research';
import { tickColony } from '@/core/departments/colony';
import { computePrestigeMultipliers } from '@/core/departments/prestige';
import { capInventoryToStorage, getConveyorSpeedMultiplier } from '@/core/departments/logistics';

function tickPlanet(planet: PlanetState, multipliers: PrestigeMultipliers): PlanetState {
  let p = planet;
  p = tickMining(p, multipliers.miningSpeed);
  p = tickCoalPlant(p);
  const poweredSmelting = canPowerSmelting(p, multipliers.powerCapacity);
  const poweredFabrication = canPowerFabrication(p, multipliers.powerCapacity);
  const poweredAssembly = canPowerAssembly(p, multipliers.powerCapacity);
  p = tickSmelting(p, poweredSmelting, multipliers.smeltingSpeed);
  // Pass conveyor speed multiplier to fabrication
  const conveyorMult = getConveyorSpeedMultiplier(p);
  p = tickFabrication(p, poweredFabrication, conveyorMult);
  p = tickAssembly(p, poweredAssembly);
  p = tickResearchPoints(p);
  p = tickColony(p, multipliers.colonyGrowthInterval);
  // Post-tick: cap inventory to storage capacity
  p = capInventoryToStorage(p);
  return { ...p, tickCount: p.tickCount + 1 };
}
```

Note: `tickFabrication` already accepts a `speedMultiplier` param (same as smelting), so this is a no-op change for existing behavior when conveyorLevel=0 (returns 1.0).

- [ ] **Step 2: Check tickFabrication accepts speedMultiplier — read it**

```bash
grep -n "speedMultiplier" src/core/departments/fabrication.ts
```

If `tickFabrication` does NOT have a `speedMultiplier` param, add it (same pattern as `tickSmelting`):
- Add `speedMultiplier = 1.0` param
- Apply `Math.max(1, Math.ceil(recipe.durationTicks * speedMultiplier))` for effective duration

- [ ] **Step 3: Run all tests**

```bash
npm test -- --run
```

Expected: 102+ tests pass, 0 fail

- [ ] **Step 4: Commit**

```bash
git add src/core/engine/tick.ts src/core/departments/fabrication.ts
git commit -m "feat(logistics): wire storage cap and conveyor speed into tick engine"
```

---

### Task 4: Save Migration for Logistics

**Files:**
- Modify: `src/core/save/save.ts`

- [ ] **Step 1: Add logistics migration**

Read the existing migration function in `save.ts`. After the existing migration block, add a migration for `logistics`:

Each planet needs `logistics: { warehouseLevel: 0, conveyorLevel: 0 }` if missing.

Add this inside the `migrateState` function (or create one if not present):

```typescript
// Migrate: add logistics to existing planets
for (const planet of Object.values(state.planets)) {
  if (!planet.logistics) {
    (planet as PlanetState).logistics = { warehouseLevel: 0, conveyorLevel: 0 };
  }
}
```

- [ ] **Step 2: Run save tests**

```bash
npm test -- --run src/tests/core/save/save.test.ts
```

Expected: all pass

- [ ] **Step 3: Commit**

```bash
git add src/core/save/save.ts
git commit -m "feat(logistics): add save migration for logistics state"
```

---

### Task 5: Logistics Store Actions & UI Panel

**Files:**
- Modify: `src/store/game-store.ts`
- Create: `src/ui/panels/LogisticsPanel.tsx`
- Modify: `src/ui/layout/Layout.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`

- [ ] **Step 1: Add store actions**

In `game-store.ts`, add to the `GameStore` type:
```typescript
buyWarehouseUpgrade(): void;
buyConveyorUpgrade(): void;
```

Add implementations:
```typescript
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
```

Import at top: `import { buyWarehouseUpgrade as buyWarehouseUpgradeCore, buyConveyorUpgrade as buyConveyorUpgradeCore, getStorageCapacity, getConveyorSpeedMultiplier } from '@/core/departments/logistics';`

- [ ] **Step 2: Create LogisticsPanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { getStorageCapacity, getConveyorSpeedMultiplier } from '@/core/departments/logistics';
import { WAREHOUSE_COSTS, CONVEYOR_COSTS, MAX_WAREHOUSE_LEVEL, MAX_CONVEYOR_LEVEL } from '@/core/constants';

export function LogisticsPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const buyWarehouse = useGameStore((s) => s.buyWarehouseUpgrade);
  const buyConveyor = useGameStore((s) => s.buyConveyorUpgrade);

  const { warehouseLevel, conveyorLevel } = planet.logistics;
  const capacity = getStorageCapacity(planet);
  const conveyorMult = getConveyorSpeedMultiplier(planet);
  const conveyorBonus = Math.round((1 - conveyorMult) * 100);

  const warehouseCost = warehouseLevel < MAX_WAREHOUSE_LEVEL ? WAREHOUSE_COSTS[warehouseLevel] : null;
  const conveyorCost = conveyorLevel < MAX_CONVEYOR_LEVEL ? CONVEYOR_COSTS[conveyorLevel] : null;
  const canBuyWarehouse = warehouseCost !== null && planet.credits >= warehouseCost;
  const canBuyConveyor = conveyorCost !== null && planet.credits >= conveyorCost;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Logistics</h1>
      <p className="text-sm text-slate-400">Manage storage capacity and transport speed.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Storage Capacity</div>
          <div className="text-3xl font-bold text-yellow-400 font-mono">{capacity}</div>
          <div className="text-xs text-slate-600 mt-0.5">per resource slot</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Conveyor Speed</div>
          <div className="text-3xl font-bold text-orange-400 font-mono">+{conveyorBonus}%</div>
          <div className="text-xs text-slate-600 mt-0.5">fabrication speed</div>
        </Panel>
      </div>

      <Panel title="Warehouse Upgrades">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm text-slate-300">Level {warehouseLevel} / {MAX_WAREHOUSE_LEVEL}</div>
              <div className="text-xs text-slate-500">+{capacity} storage per resource</div>
            </div>
            {warehouseCost !== null ? (
              <button
                onClick={buyWarehouse}
                disabled={!canBuyWarehouse}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyWarehouse ? 'bg-yellow-600 hover:bg-yellow-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
              >
                Upgrade ({warehouseCost}C)
              </button>
            ) : (
              <span className="text-xs text-slate-500">MAX</span>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Conveyor Upgrades">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm text-slate-300">Level {conveyorLevel} / {MAX_CONVEYOR_LEVEL}</div>
              <div className="text-xs text-slate-500">+20% fabrication speed per level</div>
            </div>
            {conveyorCost !== null ? (
              <button
                onClick={buyConveyor}
                disabled={!canBuyConveyor}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyConveyor ? 'bg-orange-600 hover:bg-orange-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
              >
                Upgrade ({conveyorCost}C)
              </button>
            ) : (
              <span className="text-xs text-slate-500">MAX</span>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Current Inventory Usage">
        {Object.entries(planet.inventory).length === 0 ? (
          <div className="text-sm text-slate-500 text-center py-2">No resources stored.</div>
        ) : (
          <div className="space-y-2">
            {Object.entries(planet.inventory).map(([id, amount]) => (
              <div key={id} className="flex justify-between items-center text-sm">
                <span className="text-slate-400 capitalize">{id.replace(/_/g, ' ')}</span>
                <span className={`font-mono ${(amount ?? 0) >= capacity ? 'text-red-400' : 'text-slate-300'}`}>
                  {amount ?? 0} / {capacity}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
```

- [ ] **Step 3: Wire panel into Layout.tsx and Sidebar.tsx**

In `Layout.tsx`, add import and route:
```tsx
import { LogisticsPanel } from '@/ui/panels/LogisticsPanel';
// ...
{activePanel === 'logistics' && <LogisticsPanel />}
```

In `Sidebar.tsx`, find the existing nav items and add Logistics entry (yellow color):
```tsx
{ panel: 'logistics', label: 'Logistics', icon: '📦' },
```

- [ ] **Step 4: Build check**

```bash
npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 5: Run all tests**

```bash
npm test -- --run
```

Expected: 102+ tests pass

- [ ] **Step 6: Commit**

```bash
git add src/store/game-store.ts src/ui/panels/LogisticsPanel.tsx src/ui/layout/Layout.tsx src/ui/layout/Sidebar.tsx
git commit -m "feat(logistics): add store actions, LogisticsPanel, and sidebar routing"
```

---

## Chunk 2: Defense Department

### Task 6: Defense Types & Constants

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/core/constants.ts`

- [ ] **Step 1: Add DefenseState to game-state.ts**

Add after `LogisticsState`:

```typescript
export interface DefenseState {
  /** Turret level (0 = none, max 3). Each level +15 defense rating. */
  turretLevel: number;
  /** Wall level (0 = none, max 2). Each level +10 defense rating. */
  wallLevel: number;
  /** Tick counter for next raid event */
  raidTickCount: number;
  /** Total raids survived (for display) */
  raidsSurvived: number;
  /** Total raids lost (for display) */
  raidsLost: number;
}
```

Add `defense: DefenseState;` to `PlanetState`.

- [ ] **Step 2: Add defense constants to constants.ts**

```typescript
/** Ticks between alien raid events (Standard mode only) */
export const RAID_INTERVAL_TICKS = 300;

/** Base raid strength at first raid */
export const BASE_RAID_STRENGTH = 10;

/** Raid strength growth per raid (additive) */
export const RAID_STRENGTH_GROWTH = 5;

/** Defense rating per turret level */
export const TURRET_DEFENSE_PER_LEVEL = 15;

/** Defense rating per wall level */
export const WALL_DEFENSE_PER_LEVEL = 10;

/** Credit cost per turret level (level 1, 2, 3) */
export const TURRET_COSTS = [100, 300, 700] as const;

/** Credit cost per wall level (level 1, 2) */
export const WALL_COSTS = [150, 400] as const;

/** Max turret level */
export const MAX_TURRET_LEVEL = 3;

/** Max wall level */
export const MAX_WALL_LEVEL = 2;

/** Resources lost when a raid succeeds (each) */
export const RAID_RESOURCE_LOSS = 20;
```

- [ ] **Step 3: Update createInitialPlanet in state.ts**

Add `defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 },`

- [ ] **Step 4: TypeScript check**

```bash
npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(defense): add types, constants, and initial state"
```

---

### Task 7: Defense Core Logic (TDD)

**Files:**
- Create: `src/core/departments/defense.ts`
- Create: `src/tests/core/departments/defense.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/tests/core/departments/defense.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { getDefenseRating, getRaidStrength, tickDefense, buyTurretUpgrade, buyWallUpgrade } from '@/core/departments/defense';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import { RAID_INTERVAL_TICKS } from '@/core/constants';

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('getDefenseRating', () => {
  it('returns 0 at level 0/0', () => {
    const p = makePlanet();
    expect(getDefenseRating(p)).toBe(0);
  });

  it('adds 15 per turret level', () => {
    const p = makePlanet({ defense: { turretLevel: 2, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 } });
    expect(getDefenseRating(p)).toBe(30);
  });

  it('adds 10 per wall level', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 2, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 } });
    expect(getDefenseRating(p)).toBe(20);
  });

  it('combines turrets and walls', () => {
    const p = makePlanet({ defense: { turretLevel: 3, wallLevel: 2, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 } });
    expect(getDefenseRating(p)).toBe(65); // 3*15 + 2*10
  });
});

describe('getRaidStrength', () => {
  it('returns base strength for raidsSurvived=0', () => {
    const p = makePlanet();
    expect(getRaidStrength(p)).toBe(10);
  });

  it('grows with raids survived', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 3, raidsLost: 0 } });
    expect(getRaidStrength(p)).toBe(25); // 10 + 3*5
  });
});

describe('tickDefense', () => {
  it('does nothing in peaceful mode', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 299, raidsSurvived: 0, raidsLost: 0 } });
    const result = tickDefense(p, 'peaceful');
    expect(result.defense.raidTickCount).toBe(299); // not incremented
    expect(result.defense.raidsSurvived).toBe(0);
  });

  it('does nothing in sandbox mode', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 299, raidsSurvived: 0, raidsLost: 0 } });
    const result = tickDefense(p, 'sandbox');
    expect(result.defense.raidTickCount).toBe(299);
  });

  it('increments raidTickCount each tick in standard mode', () => {
    const p = makePlanet();
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(1);
  });

  it('resets counter and increments raidsSurvived when defense wins', () => {
    const p = makePlanet({
      defense: { turretLevel: 3, wallLevel: 2, raidTickCount: RAID_INTERVAL_TICKS - 1, raidsSurvived: 0, raidsLost: 0 },
    }); // defense rating = 65 > raid strength 10
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(0);
    expect(result.defense.raidsSurvived).toBe(1);
    expect(result.defense.raidsLost).toBe(0);
  });

  it('resets counter, increments raidsLost, and removes resources when raid wins', () => {
    const p = makePlanet({
      inventory: { iron_ore: 50, coal: 30 },
      defense: { turretLevel: 0, wallLevel: 0, raidTickCount: RAID_INTERVAL_TICKS - 1, raidsSurvived: 0, raidsLost: 0 },
    }); // defense = 0 < raid strength 10
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(0);
    expect(result.defense.raidsLost).toBe(1);
    expect(result.defense.raidsSurvived).toBe(0);
    // Resources lost (capped at 0)
    expect(result.inventory.iron_ore).toBe(30); // 50 - 20
    expect(result.inventory.coal).toBe(10);      // 30 - 20
  });
});

describe('buyTurretUpgrade', () => {
  it('returns null at max level', () => {
    const p = makePlanet({ defense: { turretLevel: 3, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 }, credits: 9999 });
    expect(buyTurretUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 }, credits: 50 });
    expect(buyTurretUpgrade(p)).toBeNull();
  });

  it('upgrades turret level and deducts cost', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 }, credits: 200 });
    const updated = buyTurretUpgrade(p);
    expect(updated!.defense.turretLevel).toBe(1);
    expect(updated!.credits).toBe(100); // 200 - 100
  });
});

describe('buyWallUpgrade', () => {
  it('returns null at max level', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 2, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 }, credits: 9999 });
    expect(buyWallUpgrade(p)).toBeNull();
  });

  it('upgrades wall level and deducts cost', () => {
    const p = makePlanet({ defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 }, credits: 300 });
    const updated = buyWallUpgrade(p);
    expect(updated!.defense.wallLevel).toBe(1);
    expect(updated!.credits).toBe(150); // 300 - 150
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test -- --run src/tests/core/departments/defense.test.ts
```

- [ ] **Step 3: Implement defense.ts**

Create `src/core/departments/defense.ts`:

```typescript
import type { PlanetState } from '@/types/game-state';
import type { GameMode } from '@/types/game-state';
import {
  TURRET_DEFENSE_PER_LEVEL,
  WALL_DEFENSE_PER_LEVEL,
  RAID_INTERVAL_TICKS,
  BASE_RAID_STRENGTH,
  RAID_STRENGTH_GROWTH,
  TURRET_COSTS,
  WALL_COSTS,
  MAX_TURRET_LEVEL,
  MAX_WALL_LEVEL,
  RAID_RESOURCE_LOSS,
} from '@/core/constants';

export function getDefenseRating(planet: PlanetState): number {
  return (
    planet.defense.turretLevel * TURRET_DEFENSE_PER_LEVEL +
    planet.defense.wallLevel * WALL_DEFENSE_PER_LEVEL
  );
}

export function getRaidStrength(planet: PlanetState): number {
  return BASE_RAID_STRENGTH + planet.defense.raidsSurvived * RAID_STRENGTH_GROWTH;
}

/** Tick the defense system. Only active in 'standard' mode. */
export function tickDefense(planet: PlanetState, mode: GameMode): PlanetState {
  if (mode !== 'standard') return planet;

  const nextTick = planet.defense.raidTickCount + 1;

  if (nextTick < RAID_INTERVAL_TICKS) {
    return { ...planet, defense: { ...planet.defense, raidTickCount: nextTick } };
  }

  // Raid event!
  const defense = getDefenseRating(planet);
  const raidStrength = getRaidStrength(planet);
  const survived = defense >= raidStrength;

  if (survived) {
    return {
      ...planet,
      defense: {
        ...planet.defense,
        raidTickCount: 0,
        raidsSurvived: planet.defense.raidsSurvived + 1,
      },
    };
  }

  // Raid wins — lose resources
  const inv = { ...planet.inventory };
  for (const key of Object.keys(inv) as (keyof typeof inv)[]) {
    const val = inv[key] ?? 0;
    inv[key] = Math.max(0, val - RAID_RESOURCE_LOSS);
  }

  return {
    ...planet,
    inventory: inv,
    defense: {
      ...planet.defense,
      raidTickCount: 0,
      raidsLost: planet.defense.raidsLost + 1,
    },
  };
}

export function buyTurretUpgrade(planet: PlanetState): PlanetState | null {
  const { turretLevel } = planet.defense;
  if (turretLevel >= MAX_TURRET_LEVEL) return null;
  const cost = TURRET_COSTS[turretLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    defense: { ...planet.defense, turretLevel: turretLevel + 1 },
  };
}

export function buyWallUpgrade(planet: PlanetState): PlanetState | null {
  const { wallLevel } = planet.defense;
  if (wallLevel >= MAX_WALL_LEVEL) return null;
  const cost = WALL_COSTS[wallLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    defense: { ...planet.defense, wallLevel: wallLevel + 1 },
  };
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
npm test -- --run src/tests/core/departments/defense.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/defense.ts src/tests/core/departments/defense.test.ts
git commit -m "feat(defense): add core logic with raid tick and upgrade purchases"
```

---

### Task 8: Wire Defense into Tick Engine + UI Panel

**Files:**
- Modify: `src/core/engine/tick.ts`
- Create: `src/ui/panels/DefensePanel.tsx`
- Modify: `src/core/save/save.ts`
- Modify: `src/store/game-store.ts`
- Modify: `src/ui/layout/Layout.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`

- [ ] **Step 1: Wire tickDefense into tick.ts**

In `tickPlanet`, add after `tickColony`:
```typescript
import { tickDefense } from '@/core/departments/defense';
// ...
p = tickDefense(p, /* need game mode here */);
```

**Problem:** `tickPlanet` doesn't have access to `GameMode`. Fix: add `mode: GameMode` parameter to `tickPlanet`:

```typescript
function tickPlanet(planet: PlanetState, multipliers: PrestigeMultipliers, mode: GameMode): PlanetState {
  // ... existing code ...
  p = tickDefense(p, mode);
  // ...
}
```

Update the `tick` function call:
```typescript
let ticked = tickPlanet(planet, multipliers, state.settings?.mode ?? 'standard');
```

- [ ] **Step 2: Add save migration for defense**

In `save.ts` migration, add:
```typescript
for (const planet of Object.values(state.planets)) {
  if (!planet.defense) {
    (planet as PlanetState).defense = { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 };
  }
}
```

- [ ] **Step 3: Add store actions**

In `game-store.ts`:
```typescript
buyTurretUpgrade(): void;
buyWallUpgrade(): void;
// implementations:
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
```

- [ ] **Step 4: Create DefensePanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { getDefenseRating, getRaidStrength } from '@/core/departments/defense';
import { TURRET_COSTS, WALL_COSTS, MAX_TURRET_LEVEL, MAX_WALL_LEVEL, RAID_INTERVAL_TICKS } from '@/core/constants';

export function DefensePanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const mode = useGameStore((s) => s.settings.mode);
  const buyTurret = useGameStore((s) => s.buyTurretUpgrade);
  const buyWall = useGameStore((s) => s.buyWallUpgrade);

  const { turretLevel, wallLevel, raidTickCount, raidsSurvived, raidsLost } = planet.defense;
  const defenseRating = getDefenseRating(planet);
  const raidStrength = getRaidStrength(planet);
  const raidIn = RAID_INTERVAL_TICKS - raidTickCount;

  const turretCost = turretLevel < MAX_TURRET_LEVEL ? TURRET_COSTS[turretLevel] : null;
  const wallCost = wallLevel < MAX_WALL_LEVEL ? WALL_COSTS[wallLevel] : null;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Defense</h1>
      <p className="text-sm text-slate-400">
        {mode === 'peaceful' || mode === 'sandbox'
          ? 'Alien raids disabled in this game mode.'
          : 'Protect your colony from alien raids.'}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Defense Rating</div>
          <div className={`text-3xl font-bold font-mono ${defenseRating >= raidStrength ? 'text-green-400' : 'text-red-400'}`}>
            {defenseRating}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">vs {raidStrength} raid strength</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">
            {mode === 'standard' ? 'Next Raid In' : 'Raids (disabled)'}
          </div>
          <div className="text-3xl font-bold text-red-400 font-mono">
            {mode === 'standard' ? `${raidIn}s` : '—'}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">{raidsSurvived}W / {raidsLost}L</div>
        </Panel>
      </div>

      <Panel title="Turret Upgrades">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {turretLevel} / {MAX_TURRET_LEVEL}</div>
            <div className="text-xs text-slate-500">+15 defense rating per level</div>
          </div>
          {turretCost !== null ? (
            <button
              onClick={buyTurret}
              disabled={planet.credits < turretCost}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${planet.credits >= turretCost ? 'bg-red-700 hover:bg-red-600 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({turretCost}C)
            </button>
          ) : <span className="text-xs text-slate-500">MAX</span>}
        </div>
      </Panel>

      <Panel title="Wall Upgrades">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {wallLevel} / {MAX_WALL_LEVEL}</div>
            <div className="text-xs text-slate-500">+10 defense rating per level</div>
          </div>
          {wallCost !== null ? (
            <button
              onClick={buyWall}
              disabled={planet.credits < wallCost}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${planet.credits >= wallCost ? 'bg-slate-600 hover:bg-slate-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({wallCost}C)
            </button>
          ) : <span className="text-xs text-slate-500">MAX</span>}
        </div>
      </Panel>
    </div>
  );
}
```

- [ ] **Step 5: Wire into Layout.tsx and Sidebar.tsx**

Add `{activePanel === 'defense' && <DefensePanel />}` to Layout.

Add `{ panel: 'defense', label: 'Defense', icon: '🛡️' }` to Sidebar nav.

- [ ] **Step 6: Run all tests**

```bash
npm test -- --run
```

Expected: all pass

- [ ] **Step 7: Commit**

```bash
git add src/core/engine/tick.ts src/core/departments/defense.ts src/core/save/save.ts src/store/game-store.ts src/ui/panels/DefensePanel.tsx src/ui/layout/Layout.tsx src/ui/layout/Sidebar.tsx
git commit -m "feat(defense): wire tick, save migration, store actions, DefensePanel"
```

---

## Chunk 3: Exploration Department

### Task 9: Exploration Types & Constants

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/core/constants.ts`

- [ ] **Step 1: Add ExplorationState to game-state.ts**

Add after `DefenseState`:

```typescript
export type DiscoveryType = 'resources' | 'research_points' | 'credits';

export interface Discovery {
  type: DiscoveryType;
  amount: number;
  /** Tick count when discovery was made */
  discoveredAt: number;
}

export interface ExplorationState {
  /** Whether an expedition is currently active */
  expeditionActive: boolean;
  /** Ticks elapsed in current expedition */
  expeditionTickCount: number;
  /** Total expeditions completed */
  expeditionsCompleted: number;
  /** Recent discoveries (last 5) */
  discoveries: Discovery[];
}
```

Add `exploration: ExplorationState;` to `PlanetState`.

- [ ] **Step 2: Add exploration constants to constants.ts**

```typescript
/** Credits cost to start an expedition */
export const EXPEDITION_COST = 50;

/** Ticks for an expedition to complete */
export const EXPEDITION_DURATION_TICKS = 60;

/** Resources granted on a resource discovery */
export const EXPLORATION_RESOURCE_GRANT = 30;

/** Research points granted on RP discovery */
export const EXPLORATION_RP_GRANT = 25;

/** Credits granted on credits discovery */
export const EXPLORATION_CREDITS_GRANT = 100;

/** Max discoveries kept in history */
export const MAX_DISCOVERY_HISTORY = 5;
```

- [ ] **Step 3: Update createInitialPlanet in state.ts**

Add `exploration: { expeditionActive: false, expeditionTickCount: 0, expeditionsCompleted: 0, discoveries: [] },`

- [ ] **Step 4: TypeScript check**

```bash
npx tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(exploration): add types, constants, and initial state"
```

---

### Task 10: Exploration Core Logic (TDD)

**Files:**
- Create: `src/core/departments/exploration.ts`
- Create: `src/tests/core/departments/exploration.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/tests/core/departments/exploration.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { startExpedition, tickExploration, canStartExpedition } from '@/core/departments/exploration';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import { EXPEDITION_COST, EXPEDITION_DURATION_TICKS } from '@/core/constants';

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('canStartExpedition', () => {
  it('returns false if expedition already active', () => {
    const p = makePlanet({ exploration: { expeditionActive: true, expeditionTickCount: 0, expeditionsCompleted: 0, discoveries: [] }, credits: 200 });
    expect(canStartExpedition(p)).toBe(false);
  });

  it('returns false if insufficient credits', () => {
    const p = makePlanet({ credits: 30 });
    expect(canStartExpedition(p)).toBe(false);
  });

  it('returns true when idle and has enough credits', () => {
    const p = makePlanet({ credits: 100 });
    expect(canStartExpedition(p)).toBe(true);
  });
});

describe('startExpedition', () => {
  it('returns null if cannot start', () => {
    const p = makePlanet({ credits: 10 });
    expect(startExpedition(p)).toBeNull();
  });

  it('deducts cost and activates expedition', () => {
    const p = makePlanet({ credits: 100 });
    const updated = startExpedition(p);
    expect(updated).not.toBeNull();
    expect(updated!.credits).toBe(100 - EXPEDITION_COST);
    expect(updated!.exploration.expeditionActive).toBe(true);
    expect(updated!.exploration.expeditionTickCount).toBe(0);
  });
});

describe('tickExploration', () => {
  it('does nothing when no expedition active', () => {
    const p = makePlanet();
    const result = tickExploration(p, 12345);
    expect(result.exploration.expeditionTickCount).toBe(0);
    expect(result.exploration.expeditionsCompleted).toBe(0);
  });

  it('increments tick count when expedition active', () => {
    const p = makePlanet({
      exploration: { expeditionActive: true, expeditionTickCount: 5, expeditionsCompleted: 0, discoveries: [] },
    });
    const result = tickExploration(p, 12345);
    expect(result.exploration.expeditionTickCount).toBe(6);
    expect(result.exploration.expeditionActive).toBe(true);
  });

  it('completes expedition after EXPEDITION_DURATION_TICKS and adds discovery', () => {
    const p = makePlanet({
      exploration: {
        expeditionActive: true,
        expeditionTickCount: EXPEDITION_DURATION_TICKS - 1,
        expeditionsCompleted: 0,
        discoveries: [],
      },
    });
    const result = tickExploration(p, 99999);
    expect(result.exploration.expeditionActive).toBe(false);
    expect(result.exploration.expeditionTickCount).toBe(0);
    expect(result.exploration.expeditionsCompleted).toBe(1);
    expect(result.exploration.discoveries).toHaveLength(1);
  });

  it('caps discovery history at MAX_DISCOVERY_HISTORY', () => {
    const existing = Array.from({ length: 5 }, (_, i) => ({
      type: 'credits' as const,
      amount: 100,
      discoveredAt: i,
    }));
    const p = makePlanet({
      exploration: {
        expeditionActive: true,
        expeditionTickCount: EXPEDITION_DURATION_TICKS - 1,
        expeditionsCompleted: 5,
        discoveries: existing,
      },
    });
    const result = tickExploration(p, 99999);
    expect(result.exploration.discoveries).toHaveLength(5);
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
npm test -- --run src/tests/core/departments/exploration.test.ts
```

- [ ] **Step 3: Implement exploration.ts**

Create `src/core/departments/exploration.ts`:

```typescript
import type { PlanetState, Discovery, DiscoveryType } from '@/types/game-state';
import {
  EXPEDITION_COST,
  EXPEDITION_DURATION_TICKS,
  EXPLORATION_RESOURCE_GRANT,
  EXPLORATION_RP_GRANT,
  EXPLORATION_CREDITS_GRANT,
  MAX_DISCOVERY_HISTORY,
} from '@/core/constants';

export function canStartExpedition(planet: PlanetState): boolean {
  return !planet.exploration.expeditionActive && planet.credits >= EXPEDITION_COST;
}

export function startExpedition(planet: PlanetState): PlanetState | null {
  if (!canStartExpedition(planet)) return null;
  return {
    ...planet,
    credits: planet.credits - EXPEDITION_COST,
    exploration: { ...planet.exploration, expeditionActive: true, expeditionTickCount: 0 },
  };
}

function makeDiscovery(seed: number, tickCount: number): Discovery {
  // Deterministic pseudo-random from seed
  const roll = seed % 3;
  const types: DiscoveryType[] = ['resources', 'research_points', 'credits'];
  const amounts = [EXPLORATION_RESOURCE_GRANT, EXPLORATION_RP_GRANT, EXPLORATION_CREDITS_GRANT];
  return { type: types[roll], amount: amounts[roll], discoveredAt: tickCount };
}

export function tickExploration(planet: PlanetState, tickSeed: number): PlanetState {
  const { expeditionActive, expeditionTickCount, expeditionsCompleted, discoveries } = planet.exploration;
  if (!expeditionActive) return planet;

  const nextTick = expeditionTickCount + 1;

  if (nextTick < EXPEDITION_DURATION_TICKS) {
    return { ...planet, exploration: { ...planet.exploration, expeditionTickCount: nextTick } };
  }

  // Expedition complete!
  const discovery = makeDiscovery(tickSeed, planet.tickCount);
  const newDiscoveries = [discovery, ...discoveries].slice(0, MAX_DISCOVERY_HISTORY);

  // Apply discovery effects
  let p: PlanetState = {
    ...planet,
    exploration: {
      expeditionActive: false,
      expeditionTickCount: 0,
      expeditionsCompleted: expeditionsCompleted + 1,
      discoveries: newDiscoveries,
    },
  };

  if (discovery.type === 'resources') {
    p = { ...p, inventory: { ...p.inventory, iron_ore: (p.inventory.iron_ore ?? 0) + discovery.amount } };
  } else if (discovery.type === 'research_points') {
    p = { ...p, tech: { ...p.tech, researchPoints: p.tech.researchPoints + discovery.amount } };
  } else if (discovery.type === 'credits') {
    p = { ...p, credits: p.credits + discovery.amount };
  }

  return p;
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
npm test -- --run src/tests/core/departments/exploration.test.ts
```

- [ ] **Step 5: Commit**

```bash
git add src/core/departments/exploration.ts src/tests/core/departments/exploration.test.ts
git commit -m "feat(exploration): add core logic with expedition tick and discovery system"
```

---

### Task 11: Wire Exploration into Tick Engine + UI Panel

**Files:**
- Modify: `src/core/engine/tick.ts`
- Create: `src/ui/panels/ExplorationPanel.tsx`
- Modify: `src/core/save/save.ts`
- Modify: `src/store/game-store.ts`
- Modify: `src/ui/layout/Layout.tsx`
- Modify: `src/ui/layout/Sidebar.tsx`

- [ ] **Step 1: Wire tickExploration into tick.ts**

In `tickPlanet`, add after `tickDefense`:
```typescript
import { tickExploration } from '@/core/departments/exploration';
// ...
p = tickExploration(p, p.tickCount);
```

- [ ] **Step 2: Add save migration for exploration**

```typescript
for (const planet of Object.values(state.planets)) {
  if (!planet.exploration) {
    (planet as PlanetState).exploration = {
      expeditionActive: false,
      expeditionTickCount: 0,
      expeditionsCompleted: 0,
      discoveries: [],
    };
  }
}
```

- [ ] **Step 3: Add startExpedition store action**

```typescript
startExpedition(): void;
// ...
startExpedition() {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    const updated = startExpeditionCore(planet);
    if (!updated) return s;
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
```

Import: `import { startExpedition as startExpeditionCore, canStartExpedition } from '@/core/departments/exploration';`

- [ ] **Step 4: Create ExplorationPanel.tsx**

```tsx
import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { canStartExpedition } from '@/core/departments/exploration';
import { EXPEDITION_COST, EXPEDITION_DURATION_TICKS } from '@/core/constants';
import { ProgressBar } from '@/ui/shared/ProgressBar';

export function ExplorationPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const startExpedition = useGameStore((s) => s.startExpedition);

  const { expeditionActive, expeditionTickCount, expeditionsCompleted, discoveries } = planet.exploration;
  const canStart = canStartExpedition(planet);
  const progress = expeditionActive ? expeditionTickCount / EXPEDITION_DURATION_TICKS : 0;
  const remaining = EXPEDITION_DURATION_TICKS - expeditionTickCount;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Exploration</h1>
      <p className="text-sm text-slate-400">Send expeditions to discover resources and new planets.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Expeditions Completed</div>
          <div className="text-3xl font-bold text-purple-400 font-mono">{expeditionsCompleted}</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Status</div>
          <div className={`text-lg font-bold font-mono ${expeditionActive ? 'text-yellow-400' : 'text-slate-500'}`}>
            {expeditionActive ? `${remaining}s remaining` : 'Idle'}
          </div>
        </Panel>
      </div>

      {expeditionActive && (
        <Panel title="Expedition in Progress">
          <ProgressBar value={progress} color="bg-purple-500" />
          <div className="text-xs text-slate-500 mt-1">Returning in {remaining}s...</div>
        </Panel>
      )}

      {!expeditionActive && (
        <Panel title="Launch Expedition">
          <div className="flex justify-between items-center">
            <div>
              <div className="text-sm text-slate-300">Send scouts to explore nearby space</div>
              <div className="text-xs text-slate-500 mt-0.5">Duration: {EXPEDITION_DURATION_TICKS}s • Cost: {EXPEDITION_COST}C</div>
            </div>
            <button
              onClick={startExpedition}
              disabled={!canStart}
              className={`px-4 py-2 rounded text-sm font-medium transition-colors ${canStart ? 'bg-purple-700 hover:bg-purple-600 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Launch
            </button>
          </div>
        </Panel>
      )}

      {discoveries.length > 0 && (
        <Panel title="Recent Discoveries">
          <div className="space-y-2">
            {discoveries.map((d, i) => (
              <div key={i} className="flex justify-between items-center text-sm">
                <span className="text-slate-400 capitalize">{d.type.replace(/_/g, ' ')}</span>
                <span className="font-mono text-purple-400">+{d.amount}</span>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Wire into Layout.tsx and Sidebar.tsx**

Add `{activePanel === 'exploration' && <ExplorationPanel />}` to Layout.

Add `{ panel: 'exploration', label: 'Exploration', icon: '🚀' }` to Sidebar.

- [ ] **Step 6: Run all tests**

```bash
npm test -- --run
```

Expected: all pass

- [ ] **Step 7: Commit**

```bash
git add src/core/engine/tick.ts src/core/departments/exploration.ts src/core/save/save.ts src/store/game-store.ts src/ui/panels/ExplorationPanel.tsx src/ui/layout/Layout.tsx src/ui/layout/Sidebar.tsx
git commit -m "feat(exploration): wire tick, save migration, store actions, ExplorationPanel"
```

---

## Chunk 4: Prestige Layer 2 — Sector Conquest

### Task 12: Sector Conquest Types & Constants

**Files:**
- Modify: `src/types/game-state.ts`
- Modify: `src/core/constants.ts`

- [ ] **Step 1: Add SectorConquestState and SectorPerkId to game-state.ts**

Add after `PrestigeState`:

```typescript
export type SectorPerkId =
  | 'auto_colonize'       // 3 SP: First colonization in each run is free
  | 'fast_research'       // 5 SP: Research costs -20%
  | 'sector_mining_boost'; // 10 SP: +50% mining output globally

export interface SectorConquestState {
  /** Number of sector conquests performed */
  sectorConquestCount: number;
  /** Total sector points earned */
  totalSectorPoints: number;
  /** Sector points spent */
  spentSectorPoints: number;
  /** Purchased sector perks */
  unlockedPerks: Partial<Record<SectorPerkId, boolean>>;
}
```

Add `sectorConquest: SectorConquestState;` to `GameState`.

Also add `SectorPerkId` to the `EpSkillId` and `PrestigeMultipliers` - actually keep them separate. But add `sectorMiningBoost: number` to `PrestigeMultipliers`:

```typescript
export interface PrestigeMultipliers {
  miningSpeed: number;
  smeltingSpeed: number;
  colonyGrowthInterval: number;
  powerCapacity: number;
  sellPriceMultiplier: number;
  sectorMiningBoost: number; // from sector_mining_boost perk: 1.5, else 1.0
}

export const DEFAULT_PRESTIGE_MULTIPLIERS: PrestigeMultipliers = {
  miningSpeed: 1.0,
  smeltingSpeed: 1.0,
  colonyGrowthInterval: 60,
  powerCapacity: 1.0,
  sellPriceMultiplier: 1.0,
  sectorMiningBoost: 1.0,
};
```

- [ ] **Step 2: Add sector conquest constants**

```typescript
/** Expansions required before Sector Conquest is available */
export const SECTOR_CONQUEST_EXPANSION_THRESHOLD = 3;

/** EP-to-SP conversion rate (1 EP = 1 SP) */
export const EP_TO_SP_RATE = 1;

/** Sector Perk SP costs */
export const SECTOR_PERK_COSTS: Record<string, number> = {
  auto_colonize: 3,
  fast_research: 5,
  sector_mining_boost: 10,
};
```

- [ ] **Step 3: Update createInitialState to include sectorConquest**

```typescript
sectorConquest: {
  sectorConquestCount: 0,
  totalSectorPoints: 0,
  spentSectorPoints: 0,
  unlockedPerks: {},
},
```

- [ ] **Step 4: TypeScript check**

```bash
npx tsc --noEmit
```

Fix any errors from `sectorMiningBoost` not being in callers.

- [ ] **Step 5: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts
git commit -m "feat(sector): add Sector Conquest types, constants, and initial state"
```

---

### Task 13: Sector Conquest Core Logic (TDD)

**Files:**
- Modify: `src/core/departments/prestige.ts`
- Modify: `src/tests/core/departments/prestige.test.ts`

- [ ] **Step 1: Add failing tests to prestige.test.ts**

Add these describe blocks:

```typescript
import { canSectorConquest, performSectorConquest, buySectorPerk, computePrestigeMultipliers } from '@/core/departments/prestige';
import type { GameState, SectorConquestState } from '@/types/game-state';
// Assume createInitialState from '@/core/state'

function makeStateWithExpansions(count: number): GameState {
  const state = createInitialState();
  return {
    ...state,
    prestige: { ...state.prestige, expansionCount: count, totalEp: 20, spentEp: 0, allTimeBestCredits: 999999 },
  };
}

describe('canSectorConquest', () => {
  it('returns false if expansionCount < 3', () => {
    const state = makeStateWithExpansions(2);
    expect(canSectorConquest(state)).toBe(false);
  });

  it('returns true when expansionCount >= 3', () => {
    const state = makeStateWithExpansions(3);
    expect(canSectorConquest(state)).toBe(true);
  });
});

describe('performSectorConquest', () => {
  it('resets prestige EP and converts to sector points', () => {
    const state = makeStateWithExpansions(3);
    // totalEp=20, spentEp=0 → available=20 SP earned
    const result = performSectorConquest(state);
    expect(result.sectorConquest.totalSectorPoints).toBe(20);
    expect(result.prestige.totalEp).toBe(0);
    expect(result.prestige.spentEp).toBe(0);
    expect(result.prestige.expansionCount).toBe(0);
    expect(result.sectorConquest.sectorConquestCount).toBe(1);
  });

  it('resets all planets to fresh state', () => {
    const state = makeStateWithExpansions(3);
    const result = performSectorConquest(state);
    const planet = result.planets[result.activePlanetId];
    expect(planet.credits).toBe(0);
    expect(planet.mining.workers).toBe(0);
  });
});

describe('buySectorPerk', () => {
  it('returns null if already purchased', () => {
    const sc: SectorConquestState = {
      sectorConquestCount: 1,
      totalSectorPoints: 10,
      spentSectorPoints: 3,
      unlockedPerks: { auto_colonize: true },
    };
    expect(buySectorPerk(sc, 'auto_colonize')).toBeNull();
  });

  it('returns null if insufficient SP', () => {
    const sc: SectorConquestState = {
      sectorConquestCount: 1,
      totalSectorPoints: 2,
      spentSectorPoints: 0,
      unlockedPerks: {},
    };
    expect(buySectorPerk(sc, 'auto_colonize')).toBeNull(); // costs 3
  });

  it('purchases perk and deducts SP', () => {
    const sc: SectorConquestState = {
      sectorConquestCount: 1,
      totalSectorPoints: 10,
      spentSectorPoints: 0,
      unlockedPerks: {},
    };
    const result = buySectorPerk(sc, 'auto_colonize');
    expect(result).not.toBeNull();
    expect(result!.spentSectorPoints).toBe(3);
    expect(result!.unlockedPerks.auto_colonize).toBe(true);
  });
});

describe('computePrestigeMultipliers with sector perks', () => {
  it('applies sector_mining_boost (1.5x) when unlocked', () => {
    const state = makeStateWithExpansions(3);
    const stateWithPerk = {
      ...state,
      sectorConquest: {
        ...state.sectorConquest,
        unlockedPerks: { sector_mining_boost: true },
      },
    };
    const mults = computePrestigeMultipliers(stateWithPerk.prestige, stateWithPerk.sectorConquest);
    expect(mults.sectorMiningBoost).toBe(1.5);
  });
});
```

- [ ] **Step 2: Run prestige tests — verify new ones fail**

```bash
npm test -- --run src/tests/core/departments/prestige.test.ts
```

- [ ] **Step 3: Implement Sector Conquest in prestige.ts**

```typescript
import type { GameState, PrestigeState, EpSkillId, PrestigeMultipliers, SectorConquestState, SectorPerkId } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';
import { SECTOR_CONQUEST_EXPANSION_THRESHOLD, EP_TO_SP_RATE, SECTOR_PERK_COSTS } from '@/core/constants';

// ... existing exports ...

export function computePrestigeMultipliers(prestige: PrestigeState, sectorConquest?: SectorConquestState): PrestigeMultipliers {
  const s = prestige.unlockedSkills;
  const sp = sectorConquest?.unlockedPerks ?? {};
  return {
    miningSpeed: s.swift_mining ? 1.25 : 1.0,
    smeltingSpeed: s.efficient_smelting ? 0.9 : 1.0,
    colonyGrowthInterval: s.expert_workers ? 40 : 60,
    powerCapacity: s.power_surplus ? 1.2 : 1.0,
    sellPriceMultiplier: s.credits_multiplier ? 2.0 : 1.0,
    sectorMiningBoost: sp.sector_mining_boost ? 1.5 : 1.0,
  };
}

export function canSectorConquest(state: GameState): boolean {
  return state.prestige.expansionCount >= SECTOR_CONQUEST_EXPANSION_THRESHOLD;
}

export function performSectorConquest(state: GameState): GameState {
  const availableEp = state.prestige.totalEp - state.prestige.spentEp;
  const earnedSp = Math.floor(availableEp * EP_TO_SP_RATE);

  // Reset active planet
  const planet = state.planets[state.activePlanetId];
  const freshPlanet = createInitialPlanet(state.activePlanetId, planet.name, planet.typeId);

  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: freshPlanet },
    colonizedPlanetIds: [state.activePlanetId],
    prestige: {
      expansionCount: 0,
      totalEp: 0,
      spentEp: 0,
      unlockedSkills: {},
      allTimeBestCredits: 0,
    },
    sectorConquest: {
      ...state.sectorConquest,
      sectorConquestCount: state.sectorConquest.sectorConquestCount + 1,
      totalSectorPoints: state.sectorConquest.totalSectorPoints + earnedSp,
    },
  };
}

export function buySectorPerk(sc: SectorConquestState, perkId: SectorPerkId): SectorConquestState | null {
  if (sc.unlockedPerks[perkId]) return null;
  const cost = SECTOR_PERK_COSTS[perkId] ?? 999;
  const available = sc.totalSectorPoints - sc.spentSectorPoints;
  if (available < cost) return null;
  return {
    ...sc,
    spentSectorPoints: sc.spentSectorPoints + cost,
    unlockedPerks: { ...sc.unlockedPerks, [perkId]: true },
  };
}
```

- [ ] **Step 4: Update computePrestigeMultipliers call sites**

In `tick.ts`:
```typescript
const multipliers = computePrestigeMultipliers(state.prestige, state.sectorConquest);
```

Apply `sectorMiningBoost` to mining: in `tickPlanet`, pass `multipliers.miningSpeed * multipliers.sectorMiningBoost` to `tickMining`:
```typescript
p = tickMining(p, multipliers.miningSpeed * multipliers.sectorMiningBoost);
```

- [ ] **Step 5: Apply fast_research perk in research.ts**

The `fast_research` perk (-20% research costs) should be applied in `unlockTech`. Pass `sectorConquest` state or a pre-computed discount. Simplest: pass a `researchCostMultiplier` param (default 1.0) to `unlockTech`:

```typescript
export function unlockTech(planet: PlanetState, nodeId: TechNodeId, costMultiplier = 1.0): PlanetState | null {
  const node = TECH_BY_ID[nodeId];
  if (!node) return null;
  if (planet.tech.unlockedNodes[nodeId]) return null;
  if (!node.requires.every((req) => planet.tech.unlockedNodes[req])) return null;
  const effectiveCost = Math.floor(node.cost * costMultiplier);
  if (planet.tech.researchPoints < effectiveCost) return null;
  // ... rest unchanged, use effectiveCost instead of node.cost ...
}
```

In `game-store.ts`, when calling `unlockTechCore`:
```typescript
unlockTech(nodeId: TechNodeId) {
  set((s) => {
    const planet = s.planets[s.activePlanetId];
    const costMult = s.sectorConquest?.unlockedPerks?.fast_research ? 0.8 : 1.0;
    const updated = unlockTechCore(planet, nodeId, costMult);
    if (!updated) return s;
    return { ...s, planets: { ...s.planets, [s.activePlanetId]: updated } };
  });
},
```

- [ ] **Step 6: Run all tests**

```bash
npm test -- --run
```

Expected: all pass

- [ ] **Step 7: Commit**

```bash
git add src/types/game-state.ts src/core/constants.ts src/core/state.ts src/core/departments/prestige.ts src/core/departments/research.ts src/core/engine/tick.ts src/store/game-store.ts src/tests/core/departments/prestige.test.ts
git commit -m "feat(sector): implement Sector Conquest prestige layer 2 with SP and perks"
```

---

### Task 14: Sector Conquest UI + Save Migration

**Files:**
- Modify: `src/ui/panels/PrestigePanel.tsx`
- Modify: `src/core/save/save.ts`
- Modify: `src/store/game-store.ts`

- [ ] **Step 1: Add save migration for sectorConquest**

In `save.ts`:
```typescript
if (!state.sectorConquest) {
  (state as GameState).sectorConquest = {
    sectorConquestCount: 0,
    totalSectorPoints: 0,
    spentSectorPoints: 0,
    unlockedPerks: {},
  };
}
```

- [ ] **Step 2: Add store actions**

```typescript
performSectorConquest(): void;
buySectorPerk(perkId: SectorPerkId): void;
// ...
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
```

Import the new functions from prestige.ts.

- [ ] **Step 3: Update PrestigePanel.tsx to show Sector Conquest tab**

Add a "Sector Conquest" section below the existing EP skills section:

```tsx
// After the EP skills grid, add:
{/* Sector Conquest section */}
{canConquest ? (
  <Panel title="Sector Conquest — Available!">
    <div className="space-y-3">
      <p className="text-sm text-slate-400">
        You have expanded {prestige.expansionCount} times. Perform a Sector Conquest to earn Sector Points
        and unlock powerful permanent perks.
      </p>
      <div className="text-xs text-slate-500">
        You will earn <span className="text-yellow-400 font-bold">{earnedSp} SP</span> from your {availableEp} available EP.
      </div>
      <div className="text-xs text-red-400">Warning: This resets all planets and EP.</div>
      <button
        onClick={performSectorConquest}
        className="w-full px-4 py-2 bg-yellow-700 hover:bg-yellow-600 text-white rounded text-sm font-medium"
      >
        Perform Sector Conquest
      </button>
    </div>
  </Panel>
) : (
  <Panel title="Sector Conquest">
    <p className="text-sm text-slate-500">
      Requires {SECTOR_CONQUEST_EXPANSION_THRESHOLD} solar system expansions. You have {prestige.expansionCount}.
    </p>
  </Panel>
)}

{sectorConquest.totalSectorPoints > 0 && (
  <Panel title="Sector Perks">
    <div className="mb-2 text-xs text-slate-500">
      {sectorConquest.totalSectorPoints - sectorConquest.spentSectorPoints} SP available
    </div>
    <div className="space-y-2">
      {SECTOR_PERK_DEFS.map((perk) => {
        const owned = sectorConquest.unlockedPerks[perk.id];
        const canAfford = (sectorConquest.totalSectorPoints - sectorConquest.spentSectorPoints) >= perk.cost;
        return (
          <div key={perk.id} className="flex justify-between items-center p-2 rounded bg-slate-800">
            <div>
              <div className="text-sm text-slate-300">{perk.name}</div>
              <div className="text-xs text-slate-500">{perk.description}</div>
            </div>
            {owned ? (
              <span className="text-xs text-green-400">Owned</span>
            ) : (
              <button
                onClick={() => buySectorPerk(perk.id)}
                disabled={!canAfford}
                className={`px-2 py-1 rounded text-xs font-medium ${canAfford ? 'bg-yellow-600 hover:bg-yellow-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
              >
                {perk.cost} SP
              </button>
            )}
          </div>
        );
      })}
    </div>
  </Panel>
)}
```

Add `SECTOR_PERK_DEFS` constant near the component:
```typescript
const SECTOR_PERK_DEFS = [
  { id: 'auto_colonize' as const, name: 'Auto-Colonize', description: 'First colonization per run is free', cost: 3 },
  { id: 'fast_research' as const, name: 'Fast Research', description: 'Research costs -20%', cost: 5 },
  { id: 'sector_mining_boost' as const, name: 'Sector Mining Boost', description: '+50% mining output globally', cost: 10 },
];
```

- [ ] **Step 4: Build check**

```bash
npx tsc --noEmit
```

- [ ] **Step 5: Run all tests**

```bash
npm test -- --run
```

Expected: all pass

- [ ] **Step 6: Commit**

```bash
git add src/ui/panels/PrestigePanel.tsx src/core/save/save.ts src/store/game-store.ts
git commit -m "feat(sector): add Sector Conquest UI in PrestigePanel and save migration"
```

---

## Chunk 5: Integration & E2E Tests

### Task 15: Final Integration Check

- [ ] **Step 1: Full build + type check**

```bash
npx tsc --noEmit && echo "TypeScript OK"
```

- [ ] **Step 2: Run all unit tests**

```bash
npm test -- --run
```

Expected: 130+ tests pass, 0 fail

- [ ] **Step 3: Smoke test the dev server**

```bash
npm run dev &
sleep 3
```

Navigate to http://localhost:5173. Verify:
- [ ] Sidebar shows Logistics, Defense, Exploration entries
- [ ] LogisticsPanel loads without errors
- [ ] DefensePanel shows raid countdown
- [ ] ExplorationPanel shows "Launch" button
- [ ] PrestigePanel shows Sector Conquest section

Kill dev server.

---

### Task 16: E2E Tests

**Files:**
- Modify: `e2e/game.spec.ts` (or create `e2e/launch-phase.spec.ts`)

Read the existing e2e test file to understand the pattern:

- [ ] **Step 1: Read existing E2E pattern**

```bash
cat e2e/game.spec.ts | head -80
```

- [ ] **Step 2: Add E2E tests for Launch Phase**

Create `e2e/launch-phase.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

// Helpers identical to game.spec.ts
async function waitForLoad(page: any) {
  await page.waitForSelector('[data-testid="sidebar"]', { timeout: 10000 });
}

test.describe('Launch Phase — Logistics', () => {
  test('LogisticsPanel renders and shows storage info', async ({ page }) => {
    await page.goto('/');
    await waitForLoad(page);
    await page.click('[data-panel="logistics"]');
    await expect(page.locator('h1')).toContainText('Logistics');
    await expect(page.locator('text=Storage Capacity')).toBeVisible();
    await expect(page.locator('text=Conveyor Speed')).toBeVisible();
  });
});

test.describe('Launch Phase — Defense', () => {
  test('DefensePanel renders with defense rating and raid info', async ({ page }) => {
    await page.goto('/');
    await waitForLoad(page);
    await page.click('[data-panel="defense"]');
    await expect(page.locator('h1')).toContainText('Defense');
    await expect(page.locator('text=Defense Rating')).toBeVisible();
  });
});

test.describe('Launch Phase — Exploration', () => {
  test('ExplorationPanel renders and shows Launch button', async ({ page }) => {
    await page.goto('/');
    await waitForLoad(page);
    await page.click('[data-panel="exploration"]');
    await expect(page.locator('h1')).toContainText('Exploration');
    await expect(page.locator('button', { hasText: 'Launch' })).toBeVisible();
  });
});

test.describe('Launch Phase — Sector Conquest', () => {
  test('PrestigePanel shows Sector Conquest section', async ({ page }) => {
    await page.goto('/');
    await waitForLoad(page);
    await page.click('[data-panel="prestige"]');
    await expect(page.locator('text=Sector Conquest')).toBeVisible();
  });
});
```

Note: E2E tests require `data-panel` attributes on Sidebar buttons. Add them when wiring sidebar entries:
```tsx
<button data-panel={item.panel} onClick={() => setActivePanel(item.panel)}>
```

- [ ] **Step 3: Run E2E tests**

```bash
npx playwright test e2e/launch-phase.spec.ts --reporter=list
```

Expected: 4 tests pass

- [ ] **Step 4: Run full E2E suite (all tests)**

```bash
npx playwright test --reporter=list
```

Expected: all existing + new tests pass

- [ ] **Step 5: Commit**

```bash
git add e2e/launch-phase.spec.ts
git commit -m "test(e2e): add Launch Phase E2E gate tests for Logistics, Defense, Exploration, Sector Conquest"
```

---

### Task 17: Session State Update & DONE Report

- [ ] **Step 1: Update SESSION-STATE.md**

Write current state: all 3 departments complete, Sector Conquest complete, all E2E passing.

- [ ] **Step 2: Report DONE to orchestrator**

```bash
python3.12 /Users/hgijersey/dev/forge/forge_cli.py send orchestrator "DONE: Star Foundry Launch Phase — Complete game web version

FILES: src/core/departments/logistics.ts, defense.ts, exploration.ts, prestige.ts (Sector Conquest), src/ui/panels/LogisticsPanel.tsx, DefensePanel.tsx, ExplorationPanel.tsx, PrestigePanel.tsx (updated), src/types/game-state.ts, src/core/constants.ts, src/core/state.ts, src/core/engine/tick.ts, src/core/save/save.ts, src/store/game-store.ts + E2E tests

TESTS: 130+ unit tests + 21+ E2E tests passing

LEARNED: PATTERN: Post-tick inventory capping (capInventoryToStorage after all dept ticks) is the cleanest way to enforce storage limits without touching individual tick functions. PATTERN: GameMode flows through tick as a param on tickPlanet to gate defense raids. PATTERN: SectorConquestState lives on GameState (not PlanetState) since it persists across all resets." --type status --subject "DONE: Launch Phase — Complete game web version" --from starfoundry-lead
```

- [ ] **Step 3: Reply to Dillon in Slack**

```bash
python3.12 /Users/hgijersey/dev/forge/forge_cli.py reply "Launch Phase complete! Added Logistics (storage capacity + conveyor upgrades), Defense (turrets + walls + alien raids), Exploration (expeditions + discoveries), and Prestige Layer 2 (Sector Conquest with SP perks). All tests passing. Ready to test the web version!" --from starfoundry-lead
```

---

## Summary

| Chunk | Tasks | New Files | New Tests |
|-------|-------|-----------|-----------|
| Logistics | 1-5 | logistics.ts, LogisticsPanel.tsx | ~12 unit |
| Defense | 6-8 | defense.ts, DefensePanel.tsx | ~14 unit |
| Exploration | 9-11 | exploration.ts, ExplorationPanel.tsx | ~8 unit |
| Sector Conquest | 12-14 | (extends prestige.ts, PrestigePanel.tsx) | ~8 unit |
| Integration + E2E | 15-17 | launch-phase.spec.ts | ~4 E2E |

**Total new:** ~42 unit tests + 4 E2E tests on top of existing 102+17.
