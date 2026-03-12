import type { TutorialState } from '@/types/game-state';

export interface TutorialDirective {
  title: string;
  message: string;
  triggerStep: number;
}

export const TUTORIAL_DIRECTIVES: TutorialDirective[] = [
  {
    triggerStep: 0,
    title: 'DIRECTIVE 001: Welcome to Star Foundry',
    message: 'You have been appointed CEO of a new galactic mining operation. Click the ore node to begin extraction. Every empire starts with a single click.',
  },
  {
    triggerStep: 1,
    title: 'DIRECTIVE 002: Power Infrastructure',
    message: 'Mining operations require power. Your manual generator provides 10 MW — sufficient for early operations. Purchase a Coal Plant when credits allow.',
  },
  {
    triggerStep: 2,
    title: 'DIRECTIVE 003: Workforce Acquisition',
    message: 'Manual labor scales poorly. Save 50 credits and hire your first Passive Miner. Automation is the path to galactic dominance.',
  },
  {
    triggerStep: 3,
    title: 'DIRECTIVE 004: Smelting Operations',
    message: 'Raw ore has minimal value. Smelt iron ore into ingots to increase profit margins. Navigate to the Smelting department.',
  },
  {
    triggerStep: 4,
    title: 'DIRECTIVE 005: Research Investment',
    message: 'Technology unlocks exponential growth. Allocate resources to Research. The tech tree spans from Frontier basics to Stellar-era megastructures.',
  },
  {
    triggerStep: 5,
    title: 'DIRECTIVE 006: Fabrication Division',
    message: 'Processed materials become high-value components in Fabrication. Iron Gears sell for 50C each — far more than raw ore.',
  },
  {
    triggerStep: 6,
    title: 'DIRECTIVE 007: Colony Management',
    message: 'Your workforce is your most valuable asset. Grow your colony to unlock additional workers. Population drives all production.',
  },
  {
    triggerStep: 7,
    title: 'DIRECTIVE 008: Prestige Protocol',
    message: 'When profits plateau, initiate Solar System Expansion. Reset your planet, earn Expansion Points, and begin anew — stronger.',
  },
  {
    triggerStep: 8,
    title: 'DIRECTIVE 009: Galactic Ambition',
    message: 'The galaxy awaits. Progress through Sector Conquest and Galactic Expansion to unlock megastructures, Dyson Spheres, and ultimate ascension.',
  },
];

const MAX_STEP = TUTORIAL_DIRECTIVES.length - 1;

export function getTutorialDirective(tutorial: TutorialState): TutorialDirective | null {
  if (tutorial.dismissed) return null;
  const directive = TUTORIAL_DIRECTIVES.find((d) => d.triggerStep === tutorial.currentStep);
  return directive ?? null;
}

export function advanceTutorial(tutorial: TutorialState): TutorialState {
  if (tutorial.dismissed) return tutorial;
  const nextStep = Math.min(tutorial.currentStep + 1, MAX_STEP);
  return { ...tutorial, currentStep: nextStep };
}

export function dismissTutorial(tutorial: TutorialState): TutorialState {
  return { ...tutorial, dismissed: true };
}
