import { test, expect } from '@playwright/test';
import { startInstalledSession } from './helpers/system-session.mjs';

test.use({
  hasTouch: true,
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
});

async function blockExternalTraffic(context, baseURL) {
  await context.route('**/*', route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  await context.routeWebSocket('**/*', socket => socket.close());
}

async function openSettingsTabFromSystemMenu(page, tabId) {
  await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
  await page.locator('#blissosAppleMenu .has-submenu').first().hover();
  const item = page.locator('#blissosAppleMenu [data-blissos-settings-tab="' + tabId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function focusAppFromApplicationMenu(page, appId) {
  await page.locator('#blissosAppMenu').click();
  const item = page.locator('#blissosAppMenuDrop [data-blissos-appmenu-app="' + appId + '"]');
  await expect(item).toBeVisible();
  await item.click();
}

async function openGameCenterFromSystemUI(page) {
  const body = page.locator('body');
  const theme = await body.getAttribute('data-theme');
  const style = await body.getAttribute('data-blissos-style');
  if(theme === 'blissos' && style === 'classic'){
    await page.locator('#blissosMenubar [data-blissos-menu="apple"]').click();
    await page.locator('#blissosAppleMenu [data-blissos-open-app="games"]').click();
  } else if(theme === 'bliss98'){
    await page.locator('#startBtn').click();
    await page.locator('#startMenu [data-start-main="games"] > span:nth-child(2)').click();
  } else {
    await page.locator('#blissosDock [data-dock-win-id="games"]').click();
  }
  const gameCenter = page.locator('#win_games');
  await expect(gameCenter).toBeVisible();
  return gameCenter;
}

test.describe('SkiFree local integration', () => {
  for (const [system, key] of [['Bliss98','98'], ['Bliss Platinum','platinum'], ['Bliss X','x']]) {
    test(`boots and keeps one SkiFree session in ${system}`, async ({ page, context, baseURL }, testInfo) => {
      test.setTimeout(90000);
      await blockExternalTraffic(context, baseURL);
      const systemId = key === '98' ? 'bliss98' : key === 'platinum' ? 'blissos' : 'blissaqua';
      await startInstalledSession(page, { system:systemId, displayName:'SkiFree Fixture' });
      if (key === '98') {
        await page.locator('#startBtn').click();
        const row = page.locator('#startMenu [data-start-main="games"]');
        await row.locator('.start-sub-trigger').click();
        await row.locator('[data-start-game-id="skifree"]').click();
      } else if (key === 'x') {
        await page.locator('#blissosDock [data-aqua-launchpad="1"]').click();
        const tile = page.locator('[data-lp-id="skifree"]');
        const launchPage = await tile.evaluate(node => node.closest('[data-lp-page]').dataset.lpPage);
        const pageButton = page.locator(`[data-lp-page-go="${launchPage}"]`);
        if (await pageButton.count() && await pageButton.getAttribute('aria-current') !== 'page') await pageButton.click();
        await tile.click();
      } else {
        const games = await openGameCenterFromSystemUI(page);
        await games.getByRole('tab', {name:'All Games', exact:true}).click();
        await games.locator('[data-games-library-kind="all-games"]').getByRole('button', { name:'SkiFree', exact:true }).click();
      }
      const win = page.locator('#windows #win_skifree');
      const shell = win.locator('[data-iframe-runtime="skifree"]');
      const iframe = win.locator('iframe');
      const frame = win.frameLocator('iframe');
      await expect(shell).toHaveAttribute('data-runtime-state', /^(ready|running|paused)$/, { timeout:25000 });
      await expect(frame.locator('#load-card')).toBeHidden();
      await expect(frame.locator('canvas')).toBeVisible();
      await expect(iframe).toHaveAttribute('src', './assets/games/skifree/index.html');
      await expect(frame.locator('html')).toHaveAttribute('lang','en-US');
      const canvas = await frame.locator('canvas').elementHandle();
      const pause = frame.locator('#pause-card');
      await expect(shell).toHaveAttribute('data-input-authorized', 'true');
      const playSurface = frame.locator('canvas');
      if (key === 'x') await playSurface.tap({ position:{x:100,y:180} });
      else await playSurface.click({ position:{x:100,y:180} });
      await expect(pause).toBeHidden();
      await page.keyboard.press('ArrowDown');
      await expect.poll(async () => parseInt(await frame.locator('#distance-value').textContent(), 10)).toBeGreaterThan(0);
      await win.screenshot({ path: testInfo.outputPath(`skifree-${key}.png`) });
      await page.keyboard.press('F3');
      await expect(pause).toBeVisible();
      const distance = await frame.locator('#distance-value').textContent();
      if (key === 'platinum') {
        await openSettingsTabFromSystemMenu(page, 'language');
        await page.locator('#win_settings [data-set-lang="pt"]').click();
        await expect(frame.locator('html')).toHaveAttribute('lang', 'pt-BR');
        // Hide Application acts on the active app; return focus to SkiFree after Settings.
        await focusAppFromApplicationMenu(page, 'skifree');
        await page.locator('#blissosAppMenu').click();
        await page.locator('#blissosAppMenuDrop [data-blissos-appmenu-action="hide-app"]').click();
        await expect(win).toBeHidden();
        await focusAppFromApplicationMenu(page, 'skifree');
        await expect(win).toBeVisible();
        await expect(pause).toBeVisible();
        await expect(frame.locator('#distance-value')).toHaveText(distance);
        expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
        const fullscreen = win.locator('[data-game-runtime-action="fullscreen"]');
        await fullscreen.click();
        await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
        const viewport = await frame.locator('canvas').boundingBox();
        expect(viewport.width).toBeGreaterThan(640);
        await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
        await fullscreen.press('Enter');
        await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement)), { timeout:12000 }).toBe(false);
        await page.setViewportSize({ width:900, height:670 });
        await expect(frame.locator('canvas')).toBeVisible();
        expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
        const maximize = win.locator('[data-action="max"]').first();
        await maximize.click();
        await maximize.click();
        expect(await canvas.evaluate(node => node.isConnected)).toBe(true);

        await openSettingsTabFromSystemMenu(page, 'system');
        await page.locator('#settingsOsTheme').getByRole('button', {name:'Bliss X',exact:true}).click();
        await expect(page.locator('body')).toHaveAttribute('data-blissos-style','aqua');
        await expect(frame.locator('#distance-value')).toHaveText(distance);
        await expect(frame.locator('html')).toHaveAttribute('lang','pt-BR');
        expect(await canvas.evaluate(node => node.isConnected)).toBe(true);
        await page.locator('#win_settings [data-action="close"]').first().click({ timeout:8000 });
      }
      await win.locator('[data-action="close"]').first().click({ timeout:8000 });
      await expect(win).toHaveCount(0);
      if (key === 'platinum') {
        const gameCenter = page.locator('#win_games');
        if (!await gameCenter.isVisible()) await openGameCenterFromSystemUI(page);
        await gameCenter.getByRole('tab', {name:/Jogados recentemente/i}).click();
        await expect(gameCenter.locator('[data-games-library-kind="recently-played"] [data-game-id="skifree"]')).toHaveCount(1);
      }
    });
  }
});
