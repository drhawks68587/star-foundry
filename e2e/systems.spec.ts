import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('text=Star Foundry').first()).toBeVisible({ timeout: 10_000 });
});

// ── Tutorial completeness ──────────────────────────────────────────

test('tutorial directive title has blue monospace styling', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  // The directive title element carries text-blue-400 and font-mono classes
  await expect(page.locator('.text-blue-400.font-mono').first()).toBeVisible();
});

test('tutorial message body is non-empty', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  // The overlay renders a <p> with the directive message
  const msgEl = page.locator('.fixed.bottom-4 p').first();
  await expect(msgEl).toBeVisible();
  const text = await msgEl.textContent();
  expect(text?.trim().length).toBeGreaterThan(0);
});

test('tutorial Got it button advances without crashing', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  await page.click('button:has-text("Got it")');
  await page.waitForTimeout(300);
  // App still functional after advance
  await expect(page.locator('text=Star Foundry').first()).toBeVisible();
});

test('stepping through all tutorial directives does not crash', async ({ page }) => {
  let steps = 0;
  while (steps < 20) {
    const directive = page.locator('text=DIRECTIVE');
    if (!await directive.isVisible()) break;
    await page.click('button:has-text("Got it")');
    await page.waitForTimeout(200);
    steps++;
  }
  // After exhausting tutorial, can still navigate
  await expect(page.locator('text=Star Foundry').first()).toBeVisible();
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining Operations')).toBeVisible();
});

test('dismissing tutorial overlay keeps app fully usable', async ({ page }) => {
  await expect(page.locator('text=DIRECTIVE').first()).toBeVisible({ timeout: 5_000 });
  await page.click('button:has-text("Dismiss")');
  await expect(page.locator('text=DIRECTIVE')).not.toBeVisible({ timeout: 2_000 });
  // Mining button still works
  await expect(page.locator('[data-testid="click-mine-btn"]')).toBeVisible();
  await page.locator('[data-testid="click-mine-btn"]').click();
});

// ── Challenge flows ────────────────────────────────────────────────

test('challenge panel shows all four challenges', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  await expect(page.locator('text=Challenges').first()).toBeVisible();
  await expect(page.getByText('Skeleton Crew', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Under Siege', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Lean Times', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Speed Run', { exact: true }).first()).toBeVisible();
});

test('challenge panel shows a reward for each challenge', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  await expect(page.locator('text=Challenges').first()).toBeVisible();
  await expect(page.locator('text=Reward:').first()).toBeVisible();
  // All four should have rewards
  expect(await page.locator('text=Reward:').count()).toBe(4);
});

test('starting a challenge disables Start on all remaining challenges', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  const firstStart = page.locator('button:has-text("Start")').first();
  await expect(firstStart).toBeVisible();
  await firstStart.click();
  await expect(page.locator('text=Challenge Active').first()).toBeVisible();
  // Remaining Start buttons (for other challenges) are disabled
  const startBtns = page.locator('button:has-text("Start")');
  const count = await startBtns.count();
  for (let i = 0; i < count; i++) {
    await expect(startBtns.nth(i)).toBeDisabled();
  }
});

test('active challenge shows elapsed ticks counter', async ({ page }) => {
  await page.click('nav button:has-text("Challenges")');
  await page.locator('button:has-text("Start")').first().click();
  await expect(page.locator('text=Ticks elapsed:').first()).toBeVisible({ timeout: 2_000 });
});

// ── Settings panel behaviors ───────────────────────────────────────

test('all three game mode descriptions are visible', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await expect(page.getByText('Full experience. Balanced pacing.').first()).toBeVisible();
  await expect(page.getByText('Pure factory optimization. No alien threats.').first()).toBeVisible();
  await expect(page.getByText('Extra +100C per tick. Great for testing.').first()).toBeVisible();
});

test('switching to Sandbox mode does not crash', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  await page.locator('button', { hasText: 'Sandbox' }).click();
  // Settings panel still visible and functional
  await expect(page.locator('button:has-text("Export Save")').first()).toBeVisible();
});

test('hard reset erase confirms and clears mined resources', async ({ page }) => {
  // Mine some ore (Mining is the default panel)
  const mineBtn = page.locator('[data-testid="click-mine-btn"]');
  await mineBtn.click();
  await mineBtn.click();
  await mineBtn.click();
  await expect(page.getByText('Iron Ore', { exact: true }).first()).toBeVisible();

  // Perform hard reset
  await page.click('nav button:has-text("Settings")');
  await page.click('button:has-text("Hard Reset")');
  await expect(page.locator('text=Are you sure? This will erase ALL progress.').first()).toBeVisible();
  await page.click('button:has-text("Yes, Reset Everything")');

  // Navigate back to Mining — stockpile should be empty
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining Operations')).toBeVisible({ timeout: 5_000 });
  await expect(page.locator('button:has-text("Sell All")')).not.toBeVisible({ timeout: 2_000 });
});

test('export save triggers a JSON file download', async ({ page }) => {
  await page.click('nav button:has-text("Settings")');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Export Save")'),
  ]);
  expect(download.suggestedFilename()).toMatch(/star-foundry-save-.*\.json/);
});

// ── Colony panel behaviors ─────────────────────────────────────────

test('colony panel shows population growth progress bar', async ({ page }) => {
  await page.click('nav button:has-text("Colony")');
  await expect(page.locator('h1:has-text("Colony Management")')).toBeVisible();
  await expect(page.getByText('Population Growth', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Next worker in/).first()).toBeVisible();
});

test('colony panel shows workforce assignment with mining row', async ({ page }) => {
  await page.click('nav button:has-text("Colony")');
  await expect(page.getByText('Workforce Assignment', { exact: true }).first()).toBeVisible();
  await expect(page.locator('text=Mining').first()).toBeVisible();
});

test('hiring a miner is reflected in colony workforce assignment', async ({ page }) => {
  // Grant credits via DevPanel and hire a miner
  const devBtn = page.locator('nav button:has-text("Dev Tools")');
  await devBtn.scrollIntoViewIfNeeded();
  await devBtn.click();
  await page.click('button:has-text("+100 C")');
  await page.click('nav button:has-text("Mining")');
  await page.locator('button:has-text("Hire Miner (50C)")').click();

  // Colony panel should show 1 miner assigned to Mining
  await page.click('nav button:has-text("Colony")');
  await expect(page.getByText('1 workers').first()).toBeVisible({ timeout: 2_000 });
});

// ── No crashes / dead states ──────────────────────────────────────

test('navigating through all 17 panels rapidly does not crash', async ({ page }) => {
  const panels = [
    'Mining', 'Smelting', 'Fabrication', 'Assembly',
    'Colony', 'Inventory', 'Power', 'Research',
    'Planets', 'Logistics', 'Defense', 'Exploration',
    'Prestige', 'Achievements', 'Galaxy', 'Challenges', 'Settings',
  ];
  for (const panel of panels) {
    await page.click(`nav button:has-text("${panel}")`);
  }
  // Return to Mining — mine button should still work
  await page.click('nav button:has-text("Mining")');
  await expect(page.locator('text=Mining Operations')).toBeVisible();
  await expect(page.locator('[data-testid="click-mine-btn"]')).toBeVisible();
});

test('no console errors when running smelting and fabrication chains', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));

  // Set up state via DevPanel
  const devBtn = page.locator('nav button:has-text("Dev Tools")');
  await devBtn.scrollIntoViewIfNeeded();
  await devBtn.click();
  await page.getByRole('button', { name: '+100', exact: true }).nth(0).click(); // Iron Ore
  await page.getByRole('button', { name: '+100', exact: true }).nth(2).click(); // Coal
  await page.getByRole('button', { name: '+100', exact: true }).nth(4).click(); // Iron Ingot

  // Start smelting
  await page.click('nav button:has-text("Smelting")');
  await page.locator('button:has-text("Start")').first().click();
  await expect(page.locator('text=Active Production').first()).toBeVisible();

  // Start fabrication
  await page.click('nav button:has-text("Fabrication")');
  await page.locator('button:has-text("Start")').first().click();
  await expect(page.locator('text=Active Production').first()).toBeVisible();

  // Let 3 ticks run
  await page.waitForTimeout(3_500);

  expect(errors).toHaveLength(0);
});

test('no console errors on initial game load', async ({ page }) => {
  // Set up listener for any future errors on this already-loaded page
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(err.message));

  // Let game loop run for a few ticks
  await page.waitForTimeout(3_000);

  expect(errors).toHaveLength(0);
});
