import { describe, it, expect } from 'vitest';
import { tickColony } from '@/core/departments/colony';
import { createInitialPlanet } from '@/core/state';

describe('Colony', () => {
  it('increments growthTickCount each tick', () => {
    const p = createInitialPlanet('p1', 'Test');
    const result = tickColony(p);
    expect(result.colony.growthTickCount).toBe(1);
  });

  it('grows population by 1 at COLONY_GROWTH_TICKS', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 2, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(3);
    expect(result.colony.growthTickCount).toBe(0);
  });

  it('does not grow beyond maxPopulation', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 5, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(5);
  });

  it('resets growthTickCount to 0 after growth event', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 2, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.growthTickCount).toBe(0);
  });

  it('does not grow when at max capacity even on growth tick', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 5, maxPopulation: 5, growthTickCount: 59 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(5);
    expect(result.colony.growthTickCount).toBe(0);
  });

  it('does not fire growth at tick 58', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      colony: { population: 2, maxPopulation: 5, growthTickCount: 58 },
    };
    const result = tickColony(p);
    expect(result.colony.population).toBe(2);
    expect(result.colony.growthTickCount).toBe(59);
  });
});
