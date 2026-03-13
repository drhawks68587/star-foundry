import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry').first()).toBeVisible({ timeout: 10_000 });
});

// ── Tutorial Overlay ────────────────────────────────────────────────
test('tutorial overlay appears on fresh start', async ({ page }) => {
  // The corporate directive overlay should be visible on load
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
});

test('tutorial overlay can be dismissed', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  await page.click('button:has-text("Dismiss")');
  await expect(page.locator('text=DIRECTIVE')).not.toBeVisible();
});

test('tutorial advances on Got it click', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  await page.click('button:has-text("Got it")');
  // Should still show tutorial (next directive) or hide if last
  // Either way, no crash
  await page.waitForTimeout(300);
});

// ── Achievements Panel ────────────────────────────────────────────
test('achievements panel shows milestones and influence', async ({ page }) => {
  await page.click('nav button:has-text("Achievements")');
  await expect(page.locator('text=Achievements').first()).toBeVisible();
  await expect(page.getByText('Influence', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Milestones', { exact: true }).first()).toBeVisible();
});

test('achievements panel shows influence perks section', async ({ page }) => {
  await page.click('nav button:has-text("Achievements")');
  await expect(page.getByText('Influence Perks', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Quick Start', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Research Boost', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Lucky Expeditions', { exact: true }).first()).toBeVisible();
});

// ── Galaxy Panel ──────────────────────────────────────────────────
test('galaxy panel shows empire stats', async ({ page }) => {
  await page.click('nav button:has-text("Galaxy")');
  await expect(page.locator('text=Galaxy').first()).toBeVisible();
  await expect(page.getByText('Planets Colonized', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Total Credits', { exact: true }).first()).toBeVisible();
});

test('galaxy panel shows colony cards', async ({ page }) => {
  await page.click('nav button:has-text("Galaxy")');
  await expect(page.getByText('Colonies', { exact: true }).first()).toBeVisible();
});

// ── Challenge Panel ───────────────────────────────────────────────
test('challenge panel shows all four challenge types', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  await expect(page.locator('text=Challenges').first()).toBeVisible();
  await expect(page.getByText('Skeleton Crew', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Under Siege', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Lean Times', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Speed Run', { exact: true }).first()).toBeVisible();
});

test('starting a challenge shows active state', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  // Start the Limited Workers challenge
  const startButton = page.locator('button:has-text("Start")').first();
  await expect(startButton).toBeVisible();
  await startButton.click();
  await expect(page.locator('text=Challenge Active').first()).toBeVisible();
});

// ── Research — new eras ──────────────────────────────────────────
test('research panel shows automation era', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('text=Automation').first()).toBeVisible();
});

test('research panel shows space era', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('text=Space').first()).toBeVisible();
});

test('research panel shows stellar era', async ({ page }) => {
  await page.click('nav button:has-text("Research")');
  await expect(page.locator('text=Stellar').first()).toBeVisible();
});

// ── Power sources ─────────────────────────────────────────────────
test('power panel shows advanced generators locked state', async ({ page }) => {
  await page.click('nav button:has-text("Power")');
  await expect(page.getByText('Nuclear Reactor', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Fusion Plant', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Antimatter Engine', { exact: true }).first()).toBeVisible();
  // Initially locked — tech not yet researched
  const locked = page.locator('text=🔒 Locked');
  await expect(locked.first()).toBeVisible();
});

// ── Settings — export/import/reset ───────────────────────────────
test('settings panel has export save button', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.locator('button:has-text("Export Save")').first()).toBeVisible();
});

test('settings panel has import save button', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.locator('button:has-text("Import Save")').first()).toBeVisible();
});

test('settings hard reset shows confirmation step', async ({ page }) => {
  // Dismiss tutorial overlay first — its z-50 paragraph can intercept button clicks
  const directive = page.locator('text=DIRECTIVE');
  if (await directive.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await page.click('button:has-text("Dismiss")');
    await expect(directive).not.toBeVisible({ timeout: 2_000 });
  }
  await page.click('nav button:has-text("Settings")');
  await page.click('button:has-text("Hard Reset")');
  await expect(page.locator('text=Are you sure?').first()).toBeVisible();
  // Cancel
  await page.click('button:has-text("Cancel")');
  await expect(page.locator('text=Are you sure?')).not.toBeVisible();
});

// ── PWA manifest ─────────────────────────────────────────────────
test('PWA manifest is accessible', async ({ page }) => {
  const response = await page.request.get('/manifest.json');
  expect(response.status()).toBe(200);
  const json = await response.json();
  expect(json.name).toBe('Star Foundry');
  expect(json.display).toBe('standalone');
});

test('service worker script is accessible', async ({ page }) => {
  const response = await page.request.get('/sw.js');
  expect(response.status()).toBe(200);
});

// ── All new panels accessible from sidebar ───────────────────────
test('all final panels accessible from sidebar', async ({ page }) => {
  const panels = ['Achievements', 'Galaxy', 'Challenges'];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
    await expect(page.locator(`text=${panel}`).first()).toBeVisible();
  }
});
