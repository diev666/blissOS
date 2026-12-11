import { expect, test } from '@playwright/test';

test('BLISS loads its home page', async ({ page, baseURL }) => {
  await page.context().route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('BLISS 98');
  await expect(page.locator('#login')).toBeVisible();
});

test('a local login opens Game Center Home from the desktop', async ({ page, context, baseURL }) => {
  const playerName = 'BLISS Smoke Test';

  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill(playerName);
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const desktop = page.locator('#desktop');
  await expect(desktop).toBeVisible();
  await expect(login).toBeHidden();
  await desktop.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = desktop.locator('#win_games');
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  await expect(gameCenter.getByRole('tab', { name: 'Home', selected: true })).toBeVisible();
  await expect(home.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await expect(home.getByText('No games played yet', { exact: true })).toBeVisible();
});

test('All Games shows the baseline catalog and opens Minesweeper in its own window', async ({ page, context, baseURL }) => {
  const expectedGameIds = [
    'alien-hominid', 'antbuster', 'bowman-2', 'doom', 'dope-skate', 'happy-wheels-demo',
    'line-rider-beta-2', 'minesweeper', 'nz-portable', 'sewer-skater', 'snake', 'vice-city',
  ];

  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Smoke Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = page.locator('#win_games');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  await expect(catalog.getByRole('button')).toHaveCount(expectedGameIds.length);
  for (const id of expectedGameIds) {
    await expect(catalog.locator(`button[data-game-id="${id}"]`)).toBeVisible();
  }

  await catalog.getByRole('button', { name: 'Minesweeper', exact: true }).click();
  await expect(page.locator('#win_minesweeper.game-window-independent')).toBeVisible();
});

test('Games opens after switching the desktop between BlissOS, Bliss98 and Aqua', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Smoke Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const desktop = page.locator('#desktop');
  const body = page.locator('body');
  const gameCenter = desktop.locator('#win_games');
  const dockGames = desktop.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true });
  const closeGameCenter = gameCenter.locator('[data-action="close"]');

  await expect(desktop).toBeVisible();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'classic');
  await dockGames.click();
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await desktop.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="system"]').click();

  const osSettings = desktop.locator('#settingsOsTheme');
  await osSettings.getByRole('button', { name: 'Bliss 98', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'bliss98');
  await expect(desktop).toBeVisible();
  await desktop.locator('#startBtn').click();
  await page.locator('#startMenu').getByText('Games', { exact: true }).click();
  await expect(gameCenter).toBeVisible();
  await closeGameCenter.click();
  await expect(gameCenter).toHaveCount(0);

  await osSettings.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await expect(body).toHaveAttribute('data-theme', 'blissos');
  await expect(body).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(desktop).toBeVisible();
  await dockGames.click();
  await expect(gameCenter).toBeVisible();
});

test('Aqua restores the same Minesweeper window from the Dock', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Functional Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const desktop = page.locator('#desktop');
  const dock = desktop.getByRole('toolbar', { name: 'BlissOS Dock' });
  await dock.getByRole('button', { name: 'Games', exact: true }).click();
  const gameCenter = desktop.locator('#win_games');
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();

  const window = desktop.locator('#win_minesweeper.game-window-independent');
  const dockItem = dock.locator('button[data-dock-win-id="minesweeper"]');
  await expect(window).toBeVisible();
  const originalWindow = await window.elementHandle();

  await window.locator('[data-action="min"]').click();
  await expect(window).toBeHidden();
  await expect(window).toHaveCount(1);
  await expect(dockItem).toHaveClass(/\bminimized\b/);

  await dockItem.click();
  await expect(window).toBeVisible();
  await expect(window).toHaveAttribute('data-active', '1');
  await expect(dockItem).not.toHaveClass(/\bminimized\b/);
  await expect(page.locator('#win_minesweeper')).toHaveCount(1);
  expect(await window.evaluate((element, original) => element === original, originalWindow)).toBe(true);
});

test('Game Center filters All Games by name and restores the catalog when cleared', async ({ page, context, baseURL }) => {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());

  await page.goto('/');
  const login = page.locator('#login');
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Functional Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();

  const gameCenter = page.locator('#win_games');
  const home = gameCenter.getByRole('region', { name: 'Home', exact: true });
  const allGames = gameCenter.getByRole('tab', { name: 'All Games', exact: true });
  const catalog = gameCenter.locator('[data-games-library-kind="all-games"]');
  const entries = catalog.getByRole('button');
  await expect(home).toBeVisible();
  await allGames.click();
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries).toHaveCount(12);
  const originalTitles = await entries.locator('strong').allTextContents();

  const search = gameCenter.getByRole('searchbox', { name: 'Search Games', exact: true });
  await search.fill('Snake');
  const results = gameCenter.locator('[data-games-library-kind="search"]');
  await expect(results.getByRole('button')).toHaveCount(1);
  await expect(results.getByRole('button', { name: 'Snake', exact: true })).toBeVisible();

  await search.clear();
  await expect(results).toHaveCount(0);
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries.locator('strong')).toHaveText(originalTitles);

  await gameCenter.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(home).toBeVisible();
  await gameCenter.getByRole('button', { name: 'Forward', exact: true }).click();
  await expect(allGames).toHaveAttribute('aria-selected', 'true');
  await expect(entries.locator('strong')).toHaveText(originalTitles);
});

async function blockExternalTraffic(context, baseURL) {
  await context.route('**/*', route => {
    const origin = new URL(route.request().url()).origin;
    return origin === baseURL ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => socket.close());
}

async function openGameCenterFromDock(page) {
  await page.getByRole('toolbar', { name: 'BlissOS Dock' })
    .getByRole('button', { name: 'Games', exact: true }).click();
  const gameCenter = page.locator('#win_games');
  await expect(gameCenter).toBeVisible();
  return gameCenter;
}

test('Aqua closes Minesweeper and reopens one active window', async ({ page, context, baseURL }) => {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Window Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromDock(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  const launchMinesweeper = gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true });
  const windows = page.locator('#win_minesweeper');
  const gameWindow = page.locator('#desktop #win_minesweeper.game-window-independent');

  await launchMinesweeper.click();
  await expect(gameWindow).toBeVisible();
  const originalWindow = await gameWindow.elementHandle();
  await gameWindow.locator('[data-action="close"]').click();
  await expect(windows).toHaveCount(0);

  await launchMinesweeper.click();
  await expect(windows).toHaveCount(1);
  await expect(gameWindow).toBeVisible();
  await expect(gameWindow).toHaveAttribute('data-active', '1');
  expect(await gameWindow.evaluate((element, original) => element !== original, originalWindow)).toBe(true);
});

test('Recently Played keeps a new game after reload for the same user', async ({ page, context, baseURL }) => {
  const playerName = 'BLISS History Test';
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  const username = login.getByLabel('Name:', { exact: true });
  const enter = login.getByRole('button', { name: 'Enter', exact: true });
  await login.getByRole('button', { name: 'BlissOS', exact: true }).click();
  await username.fill(playerName);
  await enter.click();

  const gameCenter = await openGameCenterFromDock(page);
  const recentTab = gameCenter.getByRole('tab', { name: 'Recently Played', exact: true });
  const recent = gameCenter.locator('[data-games-library-kind="recently-played"]');
  const recentMinesweeper = recent.getByRole('button', { name: 'Minesweeper', exact: true });
  await recentTab.click();
  await expect(recent.getByText('No games played yet.', { exact: true })).toBeVisible();
  await expect(recent.getByRole('button')).toHaveCount(0);

  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();
  const gameWindow = page.locator('#win_minesweeper.game-window-independent');
  await expect(gameWindow).toBeVisible();
  await gameWindow.locator('[data-action="close"]').click();
  await expect(gameWindow).toHaveCount(0);
  await recentTab.click();
  await expect(recentMinesweeper).toBeVisible();

  await page.reload();
  await expect(username).toHaveValue(playerName);
  await enter.click();
  await openGameCenterFromDock(page);
  await expect(gameCenter.getByRole('heading', { name: playerName, exact: true })).toBeVisible();
  await recentTab.click();
  await expect(recent.getByRole('button')).toHaveCount(1);
  await expect(recentMinesweeper).toBeVisible();
});

test('Aqua Minesweeper geometry stays invariant across color and focus states', async ({ page, context, baseURL }) => {
  const tolerance = 0.1; // CSS px. Allow subpixel rounding while detecting layout changes.
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Geometry Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();

  const gameCenter = await openGameCenterFromDock(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();

  const body = page.locator('body');
  const shell = page.locator('#desktop #win_minesweeper.aqua-game-window-v2');
  const measurements = [];
  await expect(body).toHaveAttribute('data-blissos-style', 'aqua');
  await expect(shell).toBeVisible();
  await expect(shell).not.toHaveClass(/\banim-open\b/);

  async function measure(mode, active) {
    await expect(body).toHaveAttribute('data-blissos-mode', mode === 'Light' ? 'classic' : 'dark');
    await expect(shell).toHaveAttribute('data-active', active ? '1' : '0');
    await expect(shell).toBeVisible();
    let dimensions;
    await expect.poll(async () => {
      const frames = await shell.evaluate(async element => {
        const titlebar = element.querySelector(':scope > .frame > .titlebar');
        const gameArea = element.querySelector(':scope > .frame > .content');
        const size = node => {
          const { width, height } = node.getBoundingClientRect();
          return { width, height };
        };
        const samples = [];
        for (let frame = 0; frame < 3; frame++) {
          await new Promise(resolve => requestAnimationFrame(resolve));
          samples.push({
            viewport: { width: innerWidth, height: innerHeight },
            fullscreen: Boolean(document.fullscreenElement),
            window: size(element),
            titlebar: size(titlebar),
            gameArea: size(gameArea),
          });
        }
        return samples;
      });
      dimensions = frames[0];
      return frames.every(frame => JSON.stringify(frame) === JSON.stringify(dimensions));
    }, { message: `Geometry should settle in ${mode} ${active ? 'Active' : 'Inactive'}` }).toBe(true);
    measurements.push({ state: `${mode} ${active ? 'Active' : 'Inactive'}`, ...dimensions });
  }

  await measure('Light', true);
  await page.getByRole('button', { name: 'BlissOS', exact: true }).click();
  const appleMenu = page.locator('#blissosAppleMenu');
  await appleMenu.locator('.has-submenu').hover();
  await appleMenu.locator('[data-blissos-settings-tab="appearance"]').click();
  const darkMode = page.locator('#win_settings [data-toggle-blissos-darkmode]');
  await measure('Light', false);
  await darkMode.check();
  await measure('Dark', false);
  await page.locator('#blissosDock button[data-dock-win-id="minesweeper"]').click();
  await measure('Dark', true);

  const details = JSON.stringify(measurements);
  console.log(`Aqua Minesweeper dimensions in CSS px: ${details}`);
  const viewport = measurements[0].viewport;
  for (const sample of measurements) {
    expect(sample.viewport, details).toEqual(viewport);
    expect(sample.fullscreen, details).toBe(false);
  }
  for (const part of ['window', 'titlebar', 'gameArea']) {
    for (const axis of ['width', 'height']) {
      const values = measurements.map(sample => sample[part][axis]);
      expect(Math.min(...values), `${part} ${axis}: ${details}`).toBeGreaterThan(0);
      expect(Math.max(...values) - Math.min(...values), `${part} ${axis}: ${details}`)
        .toBeLessThanOrEqual(tolerance);
    }
  }
});

async function openAquaMinesweeper(page, context, baseURL) {
  await blockExternalTraffic(context, baseURL);
  await page.goto('/');
  const login = page.locator('#login');
  await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
  await login.getByLabel('Name:', { exact: true }).fill('BLISS Geometry Test');
  await login.getByRole('button', { name: 'Enter', exact: true }).click();
  await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');

  const gameCenter = await openGameCenterFromDock(page);
  await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
  await gameCenter.locator('[data-games-library-kind="all-games"]')
    .getByRole('button', { name: 'Minesweeper', exact: true }).click();
  const shell = page.locator('#desktop #win_minesweeper.aqua-game-window-v2');
  await expect(shell).toBeVisible();
  await expect(shell).not.toHaveClass(/\banim-open\b|\bfit\b/);
  return shell;
}

test('Aqua Minesweeper resizes and restores its resized window after maximizing', async ({ page, context, baseURL }) => {
  const tolerance = 0.1; // CSS px, as in the color and focus geometry test.
  const shell = await openAquaMinesweeper(page, context, baseURL);
  const before = await shell.boundingBox();
  const titlebar = shell.locator(':scope > .frame > .titlebar');
  const titlebarHeight = (await titlebar.boundingBox()).height;

  // Drag the inside of the southeast resize edge, within the existing 6px hit zone.
  const delta = { x: -64, y: -48 };
  const x = Math.floor(before.x + before.width - 4);
  const y = Math.floor(before.y + before.height - 4);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + delta.x, y + delta.y);
  await page.mouse.up();

  async function expectRect(expected, state) {
    await expect.poll(async () => {
      const actual = await shell.boundingBox();
      return Object.fromEntries(Object.entries(expected).map(([key, value]) => [
        key, Math.abs(actual[key] - value) <= tolerance ? value : actual[key],
      ]));
    }, { message: `${state} rectangle in CSS px` }).toEqual(expected);
  }

  const resized = { ...before, width: before.width + delta.x, height: before.height + delta.y };
  await expectRect(resized, 'Manually resized');
  const zoom = shell.locator('[data-action="max"]');
  await zoom.click();
  await expect(shell).toHaveClass(/\bfit\b/);
  const desktop = await page.locator('#desktopArea').boundingBox();
  const dock = await page.locator('#blissosDock').boundingBox();
  // The window manager fits the desktop width and reserves 2px above the Dock.
  const maximized = {
    x: desktop.x,
    y: desktop.y,
    width: Math.floor(desktop.width),
    height: Math.floor(Math.min(desktop.height, dock.y - desktop.y)) - 2,
  };
  await expectRect(maximized, 'Maximized');
  await zoom.click();
  await expect(shell).not.toHaveClass(/\bfit\b/);
  await expectRect(resized, 'Restored');
  expect(Math.abs((await titlebar.boundingBox()).height - titlebarHeight)).toBeLessThanOrEqual(tolerance);
});

test('Aqua Minesweeper fits a smaller desktop viewport', async ({ page, context, baseURL }) => {
  const viewport = { width: 800, height: 600 };
  await page.setViewportSize(viewport);
  const shell = await openAquaMinesweeper(page, context, baseURL);
  const titlebar = shell.locator(':scope > .frame > .titlebar');
  const content = shell.locator(':scope > .frame > .content');
  await expect(titlebar).toBeInViewport({ ratio: 1 });
  await expect(content).toBeInViewport({ ratio: 1 });
  const layout = await shell.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const desktop = document.querySelector('#desktopArea').getBoundingClientRect();
    return {
      window: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
      desktop: { left: desktop.left, top: desktop.top, right: desktop.right, bottom: desktop.bottom },
      fullscreen: Boolean(document.fullscreenElement),
    };
  });
  const details = `${viewport.width} × ${viewport.height}: ${JSON.stringify(layout)}`;
  expect(layout.fullscreen, details).toBe(false);
  expect(layout.window.left, details).toBeGreaterThanOrEqual(layout.desktop.left);
  expect(layout.window.top, details).toBeGreaterThanOrEqual(layout.desktop.top);
  expect(layout.window.right, details).toBeLessThanOrEqual(layout.desktop.right);
  expect(layout.window.bottom, details).toBeLessThanOrEqual(layout.desktop.bottom);
});

test('the Aqua game bodies use the same green felt with Game Center closed', async ({ page, context, baseURL }) => {
  test.setTimeout(60_000);
  await blockExternalTraffic(context, baseURL);
  const feltUrl = new URL('/assets/shared/textures/feltro.jpg', baseURL).href;
  let referenceBackground;

  for (const { mode, dark } of [{ mode: 'classic', dark: false }, { mode: 'dark', dark: true }]) {
    await page.goto('/');
    const login = page.locator('#login');
    await login.getByRole('button', { name: 'Bliss Aqua', exact: true }).click();
    const darkMode = login.locator('#loginDarkMode');
    if ((await darkMode.getAttribute('aria-pressed')) !== String(dark)) await darkMode.click();
    await expect(darkMode).toHaveAttribute('aria-pressed', String(dark));
    await login.getByLabel('Name:', { exact: true }).fill('BLISS Felt Test');
    await login.getByRole('button', { name: 'Enter', exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute('data-blissos-style', 'aqua');
    await expect(page.locator('body')).toHaveAttribute('data-blissos-mode', mode);

    for (const { id, title } of [{ id: 'minesweeper', title: 'Minesweeper' }, { id: 'snake', title: 'Snake' }]) {
      const gameCenter = await openGameCenterFromDock(page);
      await gameCenter.getByRole('tab', { name: 'All Games', exact: true }).click();
      await gameCenter.locator('[data-games-library-kind="all-games"]')
        .getByRole('button', { name: title, exact: true }).click();
      const shell = page.locator(`#win_${id}.aqua-game-window-v2`);
      const content = shell.locator(':scope > .frame > .content');
      await expect(content).toBeVisible();
      const backgroundWithGameCenter = await content.evaluate(element => getComputedStyle(element).background);

      await openGameCenterFromDock(page);
      await gameCenter.locator('[data-action="close"]').click();
      await expect(gameCenter).toHaveCount(0);
      await expect(content).toBeVisible();
      const background = await content.evaluate(element => getComputedStyle(element).background);
      const state = `${title}, Aqua ${dark ? 'Dark' : 'Light'}`;
      expect(background, state).toBe(backgroundWithGameCenter);
      expect(background, state).toContain(`url("${feltUrl}")`);
      referenceBackground ??= background;
      expect(background, state).toBe(referenceBackground);
      const decodedWidth = await content.evaluate(async element => {
        const url = getComputedStyle(element).backgroundImage.match(/url\("([^"]+)"\)/)[1];
        const image = new Image();
        image.src = url;
        await image.decode();
        return image.naturalWidth;
      });
      expect(decodedWidth, state).toBeGreaterThan(0);
      await shell.locator('[data-action="close"]').click();
      await expect(shell).toHaveCount(0);
    }
  }
});
