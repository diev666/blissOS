import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { startInstalledSession } from './helpers/system-session.mjs';

const captureDir = process.env.BLISS_WS1_CAPTURE_DIR;

async function enter(page, { dark = false, system = 'blissos' } = {}) {
  await page.setViewportSize({ width:1280, height:800 });
  await page.goto('/');
  await startInstalledSession(page, {
    system, dark, language:'en', displayName:'WindowShade Review',
    profileId:`windowshade-${system}-${dark ? 'dark' : 'light'}`,
  });
}

async function openSystemApp(page, appId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  if (appId === 'settings') {
    await page.locator('#blissosAppleMenu .has-submenu').first().hover();
    await page.locator('#blissosAppleMenu [data-blissos-settings-tab="general"]').click();
    const settings = page.locator('#windows > #win_settings');
    await expect(settings).toBeVisible();
    await expect(settings).not.toHaveClass(/\banim-open\b/);
    return settings;
  }
  const item = page.locator(`#blissosAppleMenu [data-blissos-open-app="${appId}"]`);
  await expect(item).toBeVisible();
  await item.click();
  const win = page.locator(`#windows > #win_${appId}`);
  await expect(win).toBeVisible();
  await expect(win).not.toHaveClass(/\banim-open\b/);
  return win;
}

async function saveCapture(page, name) {
  if (!captureDir) return;
  await mkdir(captureDir, { recursive:true });
  await page.screenshot({ path:join(captureDir, name), animations:'disabled' });
}

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route => {
    try { return new URL(route.request().url()).origin === origin ? route.continue() : route.abort(); }
    catch { return route.abort(); }
  });
  await context.routeWebSocket('**/*', socket => socket.close());
});

for (const dark of [false, true]) {
  const mode = dark ? 'Dark' : 'Light';
  test(`Platinum ${mode} WindowShade preserves the window and restores through the Application Menu`, async ({ page }) => {
    await enter(page, { dark });
    const settings = await openSystemApp(page, 'settings');
    const titlebar = settings.locator(':scope > .frame > .titlebar');
    const content = settings.locator(':scope > .frame > .content');
    const controls = settings.locator('.pui-window-controls');
    const shade = controls.locator('[data-action="shade"]');
    await expect(settings).toBeVisible();
    await expect(controls.locator('[data-action="close"]')).toHaveCount(1);
    await expect(controls.locator('[data-action="max"]')).toHaveCount(1);
    await expect(shade).toHaveCount(1);
    await expect(controls.locator('[data-action="min"]')).toHaveCount(0);
    const controlGeometry = await controls.evaluate(element => {
      const get = action => {
        const rect = element.querySelector(`[data-action="${action}"]`).getBoundingClientRect();
        return { left:rect.left, right:rect.right };
      };
      return { close:get('close'), max:get('max'), shade:get('shade') };
    });
    expect(controlGeometry.close.left).toBeLessThan(controlGeometry.max.left);
    expect(controlGeometry.max.right).toBeLessThanOrEqual(controlGeometry.shade.left);
    expect(controlGeometry.max.left).toBeLessThan(controlGeometry.shade.left);
    await expect(shade).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => shade.evaluate(element => getComputedStyle(element).backgroundImage)).toContain('game-window-minimize.png');
    await expect(shade.locator('svg')).toHaveCount(0);

    const originalWindow = await settings.elementHandle();
    const originalContent = await content.elementHandle();
    const initial = await settings.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { x:rect.x, y:rect.y, width:rect.width, height:rect.height, left:element.style.left, top:element.style.top, inlineWidth:element.style.width, inlineHeight:element.style.height };
    });
    await saveCapture(page, `windowshade-${mode.toLowerCase()}-open.png`);

    await shade.click();
    await expect(settings).toHaveClass(/\bpui-window-shaded\b/);
    await expect(settings).toBeVisible();
    await expect(content).toBeHidden();
    await expect(content).toHaveAttribute('aria-hidden', 'true');
    await expect(shade).toHaveAttribute('aria-pressed', 'true');
    const shaded = await settings.boundingBox();
    const titlebarBounds = await titlebar.boundingBox();
    expect(shaded).not.toBeNull();
    expect(titlebarBounds).not.toBeNull();
    // The outer frame retains its thin Platinum bevel around the titlebar.
    expect(shaded.height - titlebarBounds.height).toBeGreaterThanOrEqual(0);
    expect(shaded.height - titlebarBounds.height).toBeLessThanOrEqual(7);
    expect(await settings.evaluate((element, prior) => element === prior, originalWindow)).toBe(true);
    expect(await content.evaluate((element, prior) => element === prior, originalContent)).toBe(true);
    const retained = await settings.evaluate(element => ({ left:element.style.left, top:element.style.top, width:element.style.width, height:element.style.height }));
    expect(retained).toEqual({ left:initial.left, top:initial.top, width:initial.inlineWidth, height:initial.inlineHeight });
    await saveCapture(page, `windowshade-${mode.toLowerCase()}-shaded.png`);

    await page.locator('#blissosAppMenu').click();
    await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="settings"]').click();
    await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
    await expect(content).toBeVisible();
    await expect(content).not.toHaveAttribute('aria-hidden', 'true');
    await expect(shade).toHaveAttribute('aria-pressed', 'false');
    const restored = await settings.boundingBox();
    expect(restored).not.toBeNull();
    for (const key of ['x', 'y', 'width', 'height']) expect(Math.abs(restored[key] - initial[key])).toBeLessThanOrEqual(2);
    expect(await settings.evaluate((element, prior) => element === prior, originalWindow)).toBe(true);
  });
}

test('Platinum WindowShade supports keyboard, movement, viewport containment, and maximized restoration', async ({ page }) => {
  await enter(page);
  for (const appId of ['music', 'mediaplayer']) {
    const background = page.locator(`#windows > #win_${appId}`);
    if (await background.count()) {
      const close = background.locator('[data-action="close"]:visible').first();
      if (await close.count()) await close.click();
    }
  }
  const settings = await openSystemApp(page, 'settings');
  const shade = settings.locator('[data-action="shade"]');
  const max = settings.locator('[data-action="max"]');
  const titlebar = settings.locator(':scope > .frame > .titlebar');
  const originalWindow = await settings.elementHandle();

  await shade.focus();
  await expect(shade).toBeFocused();
  await shade.press('Enter');
  await expect(settings).toHaveClass(/\bpui-window-shaded\b/);
  await expect(shade).toHaveAttribute('aria-pressed', 'true');
  await shade.focus();
  await shade.press('Space');
  await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(shade).toHaveAttribute('aria-pressed', 'false');

  // Move the normal window into open desktop space first; the auto-opened
  // Music and Media Player windows otherwise cover the titlebar's old spot.
  const normalBeforeMove = await settings.boundingBox();
  const normalTitle = await titlebar.boundingBox();
  // Keep the window inside the viewport so the later restore correctly has
  // no reason to apply the Window Manager's viewport-containment adjustment.
  const targetX = Math.max(24, Math.min(560, 1280 - normalBeforeMove.width - 80));
  const normalStartX = normalTitle.x + Math.min(130, normalTitle.width - 60);
  const normalStartY = normalTitle.y + normalTitle.height / 2;
  await page.mouse.move(normalStartX, normalStartY);
  await page.mouse.down();
  await page.mouse.move(normalStartX + targetX - normalBeforeMove.x, normalStartY + 105 - normalBeforeMove.y, { steps:6 });
  await page.mouse.up();
  await expect.poll(async () => {
    const rect = await settings.boundingBox();
    return rect && Math.abs(rect.x - targetX) <= 5 && Math.abs(rect.y - 105) <= 5;
  }).toBe(true);

  await shade.click();
  await expect(settings.locator(':scope > .resize')).toBeHidden();
  expect(await settings.locator(':scope > .resize').evaluate(element => getComputedStyle(element).display)).toBe('none');
  const beforeMove = await settings.boundingBox();
  const title = await titlebar.boundingBox();
  const startX = title.x + Math.min(42, title.width - 60);
  const startY = title.y + title.height / 2;
  const dragHit = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    return { tag:element?.tagName, id:element?.id, className:typeof element?.className === 'string' ? element.className : '', text:element?.textContent?.trim().slice(0, 40) };
  }, { x:startX, y:startY });
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 54, startY + 31, { steps:6 });
  await page.mouse.up();
  await expect.poll(async () => {
    const rect = await settings.boundingBox();
    return rect && Math.abs(rect.x - beforeMove.x - 54) <= 5 && Math.abs(rect.y - beforeMove.y - 31) <= 5;
  }, { message:JSON.stringify({ beforeMove, title, startX, startY, dragHit }) }).toBe(true);
  const moved = await settings.boundingBox();
  const beforeResizeAttempt = { ...moved };
  await page.mouse.move(moved.x + moved.width - 2, moved.y + moved.height / 2);
  await page.mouse.down();
  await page.mouse.move(moved.x + moved.width + 70, moved.y + moved.height / 2, { steps:5 });
  await page.mouse.up();
  const afterResizeAttempt = await settings.boundingBox();
  for (const key of ['width', 'height']) expect(Math.abs(afterResizeAttempt[key] - beforeResizeAttempt[key])).toBeLessThanOrEqual(1);
  await shade.click();
  const restored = await settings.boundingBox();
  expect(Math.abs(restored.x - afterResizeAttempt.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(restored.y - afterResizeAttempt.y)).toBeLessThanOrEqual(2);
  await expect(settings.locator(':scope > .resize')).toBeVisible();
  expect(await settings.locator(':scope > .resize').evaluate(element => getComputedStyle(element).display)).not.toBe('none');
  const resizeStart = await settings.boundingBox();
  await page.mouse.move(resizeStart.x + resizeStart.width - 2, resizeStart.y + resizeStart.height / 2);
  await page.mouse.down();
  await page.mouse.move(resizeStart.x + resizeStart.width + 44, resizeStart.y + resizeStart.height / 2, { steps:5 });
  await page.mouse.up();
  await expect.poll(async () => (await settings.boundingBox()).width).toBeGreaterThan(resizeStart.width + 20);
  expect(await settings.evaluate((element, prior) => element === prior, originalWindow)).toBe(true);

  await max.click();
  await expect(settings).toHaveClass(/\bfit\b/);
  const maximized = await settings.boundingBox();
  await shade.click();
  await expect(settings).toHaveClass(/\bpui-window-shaded\b/);
  await page.setViewportSize({ width:980, height:640 });
  await page.locator('#blissosAppMenu').click();
  await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="settings"]').click();
  await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(settings).toHaveClass(/\bfit\b/);
  const restoredMax = await settings.boundingBox();
  expect(restoredMax.width).toBeLessThanOrEqual(980);
  expect(restoredMax.height).toBeLessThanOrEqual(640);
  expect(restoredMax.width).toBeGreaterThanOrEqual(940);
  expect(restoredMax.height).toBeGreaterThan(580);
  expect(maximized.width).toBeGreaterThan(900);
  await expect(settings.locator(':scope > .frame > .content')).toBeVisible();
});

test('Platinum skeuomorphic shells minimize conventionally and shared shells use WindowShade', async ({ page }) => {
  for (const dark of [false, true]) {
    await enter(page, { dark });
    for (const appId of ['games', 'contact', 'ical']) {
      const win = await openSystemApp(page, appId);
      await expect(win).toBeVisible();
      const min = win.locator('[data-action="min"]:visible').first();
      await expect(min).toHaveCount(1);
      await expect(win.locator('[data-action="shade"]')).toHaveCount(0);
      await expect(win).toHaveAttribute('data-window-shell-capability', 'skeuomorphic');
      await saveCapture(page, `windowshade-skeuomorphic-${appId}-${dark ? 'dark' : 'light'}.png`);
      const original = await win.elementHandle();
      const content = await win.locator(':scope > .frame > .content').elementHandle();
      await min.click();
      await expect(win).toBeHidden();
      await expect(win).not.toHaveClass(/\bpui-window-shaded\b/);
      await page.locator('#blissosAppMenu').click();
      await page.locator(`#blissosAppMenuDrop [data-blissos-appmenu-app="${appId}"]`).click();
      await expect(win).toBeVisible();
      await expect(win).not.toHaveClass(/\bpui-window-shaded\b/);
      await expect(win.locator(':scope > .frame > .content')).toBeVisible();
      expect(await win.evaluate((element, prior) => element === prior, original)).toBe(true);
      expect(await win.locator(':scope > .frame > .content').evaluate((element, prior) => element === prior, content)).toBe(true);
    }

    const player = await openSystemApp(page, 'mediaplayer');
    await expect(player.locator('[data-action="shade"]')).toHaveCount(1);
    await expect(player.locator('[data-action="min"]')).toHaveCount(0);
    await player.locator('[data-action="shade"]').click();
    await expect(player).toHaveClass(/\bpui-window-shaded\b/);
    await page.locator('#blissosAppMenu').click();
    await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="mediaplayer"]').click();
    await expect(player).not.toHaveClass(/\bpui-window-shaded\b/);

    await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
    await page.locator('#blissosAppleMenu [data-blissos-open-app="games"]').click();
    const games = page.locator('#win_games');
    await expect(games).toBeVisible();
    await games.getByRole('tab', { name:'All Games', exact:true }).click();
    await games.locator('[data-games-library-kind="all-games"] button[data-game-id="minesweeper"]').click();
    const mine = page.locator('#win_minesweeper');
    await expect(mine).toBeVisible();
    await saveCapture(page, `windowshade-skeuomorphic-minesweeper-${dark ? 'dark' : 'light'}.png`);
    const mineInstance = await mine.elementHandle();
    const board = await mine.locator('#mineBoard').elementHandle();
    const mineMin = mine.locator('[data-action="min"]');
    await expect(mineMin).toHaveCount(1);
    await expect(mine).toHaveAttribute('data-window-shell-capability', 'skeuomorphic');
    await mineMin.click();
    await expect(mine).toBeHidden();
    await expect(mine).not.toHaveClass(/\bpui-window-shaded\b/);
    await expect(page.locator('#win_games')).toBeVisible();
    await expect(page.locator('#win_games')).not.toHaveClass(/\bpui-window-shaded\b/);
    await page.locator('#blissosAppMenu').click();
    await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="minesweeper"]').click();
    await expect(mine).toBeVisible();
    await expect(mine).not.toHaveClass(/\bpui-window-shaded\b/);
    expect(await mine.evaluate((element, prior) => element === prior, mineInstance)).toBe(true);
    expect(await mine.locator('#mineBoard').evaluate((element, prior) => element === prior, board)).toBe(true);
    await expect(mine.locator('#mineBoard')).toBeVisible();
  }
});

test('owned dialogs stay associated and a modal owner cannot be shaded', async ({ page }) => {
  await enter(page);
  const settings = await openSystemApp(page, 'settings');
  const shade = settings.locator('[data-action="shade"]');
  await page.evaluate(() => {
    window.__wsNonModal = window.BlissDialogs.open({
      type:'information', title:'WindowShade owner check', message:'This dialog remains available.',
      owner:document.querySelector('#win_settings .content'), modal:false,
    });
  });
  const nonModal = page.locator('dialog[open][data-owner-window-id="win_settings"]');
  await expect(nonModal).toBeVisible();
  await shade.click();
  await expect(settings).toHaveClass(/\bpui-window-shaded\b/);
  await expect(nonModal).toBeVisible();
  await expect(nonModal).toHaveAttribute('data-owner-window-id', 'win_settings');
  await nonModal.locator('footer button').click();
  await expect(nonModal).toHaveCount(0);
  const focusAfterDialog = await page.evaluate(() => ({
    insideHiddenContent:document.querySelector('#win_settings .content')?.contains(document.activeElement) || false,
    activeElement:document.activeElement?.tagName,
  }));
  expect(focusAfterDialog.insideHiddenContent, JSON.stringify(focusAfterDialog)).toBe(false);
  await page.locator('#blissosAppMenu').click();
  await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="settings"]').click();

  await page.evaluate(() => {
    window.__wsModal = window.BlissDialogs.open({
      type:'confirmation', title:'Modal owner check', message:'The owner remains expanded.',
      owner:document.querySelector('#win_settings .content'), modal:true,
    });
  });
  const modal = page.locator('dialog[open][aria-modal="true"][data-owner-window-id="win_settings"]');
  await expect(modal).toBeVisible();
  await shade.dispatchEvent('click');
  await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});

test('shaded File Seeker and Settings remain reachable across focus and theme changes', async ({ page }) => {
  await enter(page);
  const settings = await openSystemApp(page, 'settings');
  const settingsInstance = await settings.elementHandle();
  const settingsShade = settings.locator('[data-action="shade"]');
  await settingsShade.click();
  await expect(settings).toHaveClass(/\bpui-window-shaded\b/);

  const seeker = await openSystemApp(page, 'seeker');
  const seekerInstance = await seeker.elementHandle();
  const seekerShade = seeker.locator('[data-action="shade"]');
  await expect(seeker).toBeVisible();
  await seekerShade.click();
  await expect(seeker).toHaveClass(/\bpui-window-shaded\b/);
  await expect(settings).toHaveClass(/\bpui-window-shaded\b/);

  await page.locator('#blissosAppMenu').click();
  await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="settings"]').click();
  await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(settings.locator(':scope > .frame > .content')).toBeVisible();
  await expect(seeker).toHaveClass(/\bpui-window-shaded\b/);

  await page.evaluate(() => setOsTheme('bliss98'));
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'bliss98');
  await expect(settings).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(seeker).not.toHaveClass(/\bpui-window-shaded\b/);
  await expect(settings.locator('[data-action="min"]')).toHaveCount(1);
  await expect(seeker.locator('[data-action="min"]')).toHaveCount(1);
  await expect(settings.locator(':scope > .frame > .content')).toBeVisible();
  await expect(seeker.locator(':scope > .frame > .content')).toBeVisible();

  await page.evaluate(() => setOsTheme('blissos'));
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'blissos');
  await expect(settings.locator('[data-action="shade"]')).toHaveCount(1);
  await expect(seeker.locator('[data-action="shade"]')).toHaveCount(1);
  expect(await settings.evaluate((element, prior) => element === prior, settingsInstance)).toBe(true);
  expect(await seeker.evaluate((element, prior) => element === prior, seekerInstance)).toBe(true);

  await page.locator('#blissosAppMenu').click();
  await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="seeker"]').click();
  await seeker.locator('[data-action="shade"]').click();
  await expect(seeker).toHaveClass(/\bpui-window-shaded\b/);
  await seeker.locator('[data-action="close"]').click();
  await expect(page.locator('#win_seeker')).toHaveCount(0);
  await expect(settings).toBeVisible();
});

for (const system of ['bliss98', 'blissaqua']) {
  test(`${system} keeps conventional minimization and does not receive Platinum WindowShade`, async ({ page }) => {
    for (const dark of [false, true]) {
      await enter(page, { system, dark });
      const player = page.locator('#windows > #win_mediaplayer');
      await expect(player).toBeVisible();
      const min = player.locator('[data-action="min"]:visible').first();
      await expect(min).toHaveCount(1);
      await expect(player.locator('[data-action="shade"]')).toHaveCount(0);
      await min.click();
      await expect(player).toBeHidden();
      await expect(player).not.toHaveClass(/\bpui-window-shaded\b/);
      const restore = system === 'bliss98'
        ? page.locator('#taskButtons [data-task-id="mediaplayer"]')
        : page.locator('#blissosDock [data-dock-win-id="mediaplayer"]');
      await expect(restore).toBeVisible();
      await restore.click();
      await expect(player).toBeVisible();
    }
  });
}
