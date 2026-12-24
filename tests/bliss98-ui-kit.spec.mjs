import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

test.beforeEach(async ({ page, context }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' && url.port === '4174' ? route.continue() : route.abort();
  });
  if (context.routeWebSocket) await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/dev/bliss98-ui-gallery.html', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'Bliss98 UI Kit', level: 1 })).toBeVisible();
});

test('canonical gallery exposes all eleven opt-in component families', async ({ page }) => {
  await expect(page.locator('.b98-gallery-family > h2')).toHaveCount(11);
  await expect(page.locator('.b98-window-control')).toHaveCount(4);
  await expect(page.locator('.b98-tabs [role="tab"]')).toHaveCount(3);
  const tokens = await page.locator('.bliss98-ui').evaluate(root => {
    const style = getComputedStyle(root);
    const names = ['face','panel','well','ink','muted-ink','disabled-ink','border','selection','selected-ink','focus','highlight','inner-highlight','shadow','deep-shadow','button-face','hover-face','pressed-face','button-ink','check-well','check-ink','tab-face','tab-active','menu-face','slider-track','slider-thumb','scroll-button','arrow-ink','scroll-thumb','scroll-track','scroll-pattern','progress-fill','indicator-on','window-ink'];
    return Object.fromEntries(names.map(name => [name, style.getPropertyValue('--b98-' + name).trim()]).concat([['fontSize', style.fontSize]]));
  });
  expect(tokens).toEqual({
    face:'#C0C0C0', panel:'#E9E9E9', well:'#FFFFFF', ink:'#111111', 'muted-ink':'#505050',
    'disabled-ink':'#808080', border:'#808080', selection:'#000080', 'selected-ink':'#FFFFFF',
    focus:'#111111', highlight:'#FFFFFF', 'inner-highlight':'#DFDFDF', shadow:'#808080',
    'deep-shadow':'#202020', 'button-face':'#C0C0C0', 'hover-face':'#CCCCCC', 'pressed-face':'#B0B0B0',
    'button-ink':'#111111', 'check-well':'#FFFFFF', 'check-ink':'#111111', 'tab-face':'#C0C0C0',
    'tab-active':'#C0C0C0', 'menu-face':'#C0C0C0', 'slider-track':'#B0B0B0', 'slider-thumb':'#C0C0C0',
    'scroll-button':'#C0C0C0', 'arrow-ink':'#111111', 'scroll-thumb':'#C0C0C0', 'scroll-track':'#FFFFFF',
    'scroll-pattern':'#C0C0C0', 'progress-fill':'#000080', 'indicator-on':'#22833B', 'window-ink':'#111111',
    fontSize:'13px'
  });
  const geometry = await page.locator('.bliss98-ui').evaluate(root => {
    const tabs = root.querySelector('.b98-tabs');
    const tab = root.querySelector('.b98-tab');
    const choice = root.querySelector('.b98-choice-mark');
    const scroll = root.querySelector('.b98-scroll-region');
    const style = getComputedStyle(root);
    return {
      tabHeight:tab.getBoundingClientRect().height,
      tabGap:getComputedStyle(tabs).gap,
      choiceWidth:choice.getBoundingClientRect().width,
      choiceHeight:choice.getBoundingClientRect().height,
      inputHeight:style.getPropertyValue('--b98-input-height').trim(),
      sliderTrack:style.getPropertyValue('--b98-slider-track-height').trim(),
      sliderThumb:style.getPropertyValue('--b98-slider-thumb-width').trim()+' × '+style.getPropertyValue('--b98-slider-thumb-height').trim(),
      scrollbar:style.getPropertyValue('--b98-scrollbar-size').trim(),
      scrollMaxHeight:getComputedStyle(scroll).maxHeight,
      scrollContentWidth:scroll.scrollWidth,
    };
  });
  expect(geometry).toMatchObject({ tabHeight:24, tabGap:'1px', choiceWidth:14, choiceHeight:14, inputHeight:'24px', sliderTrack:'6px', sliderThumb:'12px × 16px', scrollbar:'16px', scrollMaxHeight:'none' });
  const button = await page.getByRole('button', { name: 'Push Button' }).evaluate(element => ({
    height: getComputedStyle(element).minHeight,
    paddingLeft: getComputedStyle(element).paddingLeft,
    borderTop: getComputedStyle(element).borderTopWidth,
  }));
  expect(button).toEqual({ height: '24px', paddingLeft: '10px', borderTop: '2px' });
  const controls = await page.getByRole('button', { name: 'Minimize' }).evaluate(element => {
    const style = getComputedStyle(element);
    return { width: style.width, height: style.height };
  });
  expect(controls).toEqual({ width: '17px', height: '16px' });
  const captureDir = process.env.BLISS_CAPTURE_DIR;
  if (captureDir) {
    mkdirSync(captureDir, { recursive:true });
    await page.screenshot({ path:join(captureDir,'U4-B98-P4-UI-Kit-Light.png'), animations:'disabled', fullPage:true });
    await page.getByRole('button', { name:'Dark Mode' }).click();
    await expect(page.locator('body')).toHaveClass(/dark/);
    await page.screenshot({ path:join(captureDir,'U4-B98-P4-UI-Kit-Dark.png'), animations:'disabled', fullPage:true });
  }
});

test('native selection, tabs, menu, adjustment and collection retain keyboard behavior', async ({ page }) => {
  const checkbox = page.getByRole('checkbox', { name: 'Show file extensions' });
  const checkboxLabel = page.locator('label.b98-choice').filter({ hasText: 'Show file extensions' });
  await checkboxLabel.click();
  await expect(checkbox).not.toBeChecked();
  await checkboxLabel.click();
  await expect(checkbox).toBeChecked();

  const general = page.getByRole('tab', { name: 'General' });
  await general.focus();
  await page.keyboard.press('ArrowRight');
  const view = page.getByRole('tab', { name: 'View' });
  await expect(view).toBeFocused();
  await expect(view).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'View' })).toBeVisible();

  const menu = page.getByText('File', { exact: true });
  await menu.click();
  const openItem = page.getByRole('menuitem', { name: 'Open…' });
  await expect(openItem).toBeVisible();
  await openItem.click();
  await expect(page.getByRole('menuitem', { name: 'Open…' })).toBeHidden();

  const range = page.getByRole('slider', { name: 'Volume' });
  await range.focus();
  await page.keyboard.press('ArrowRight');
  await expect(range).toHaveValue('41');

  const listbox = page.getByRole('listbox', { name: 'Sample files' });
  await listbox.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Schedule.txt' })).toHaveAttribute('aria-selected', 'true');
});

test('Dark Mode tokens switch while component geometry stays invariant', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Push Button' });
  const before = await button.boundingBox();
  await page.getByRole('button', { name: 'Dark Mode' }).click();
  await expect(page.locator('body')).toHaveClass(/dark/);
  const tokens = await page.locator('.bliss98-ui').evaluate(root => {
    const style = getComputedStyle(root);
    const names = ['face','panel','well','ink','muted-ink','disabled-ink','border','selection','selected-ink','focus','highlight','inner-highlight','shadow','deep-shadow','button-face','hover-face','pressed-face','button-ink','check-well','check-ink','tab-face','tab-active','menu-face','slider-track','slider-thumb','scroll-button','arrow-ink','scroll-thumb','scroll-track','scroll-pattern','progress-fill','indicator-on','window-ink'];
    return Object.fromEntries(names.map(name => [name, style.getPropertyValue('--b98-' + name).trim()]));
  });
  expect(tokens).toEqual({ face:'#2A2A2A', panel:'#303030', well:'#1B1B1B', ink:'#E8E8E8', 'muted-ink':'#B0B0B0', 'disabled-ink':'#858585', border:'#707070', selection:'#7FA8FF', 'selected-ink':'#10192A', focus:'#E8E8E8', highlight:'#707070', 'inner-highlight':'#484848', shadow:'#171717', 'deep-shadow':'#000000', 'button-face':'#2A2A2A', 'hover-face':'#383838', 'pressed-face':'#212121', 'button-ink':'#E8E8E8', 'check-well':'#1B1B1B', 'check-ink':'#E8E8E8', 'tab-face':'#2A2A2A', 'tab-active':'#303030', 'menu-face':'#2A2A2A', 'slider-track':'#474747', 'slider-thumb':'#404040', 'scroll-button':'#343434', 'arrow-ink':'#E8E8E8', 'scroll-thumb':'#424242', 'scroll-track':'#202020', 'scroll-pattern':'#393939', 'progress-fill':'#7FA8FF', 'indicator-on':'#6FC984', 'window-ink':'#E8E8E8' });
  const after = await button.boundingBox();
  expect(after.width).toBeCloseTo(before.width, 3);
  expect(after.height).toBeCloseTo(before.height, 3);
});

test('Indicators expose their progress value and resolve active/neutral states in Light and Dark', async ({ page }) => {
  const progress = page.locator('label.b98-gallery-field').filter({ hasText:'Copying files' }).locator('progress.b98-progress');
  const active = page.locator('.b98-indicator[data-state="on"]');
  const neutral = page.locator('.b98-indicator').filter({ hasText:'Unavailable' });
  await expect(page.getByRole('progressbar')).toHaveCount(1);
  await expect(progress).toHaveAttribute('value','62');
  await expect(progress).toHaveAttribute('max','100');
  await expect(progress).toHaveCSS('appearance','none');
  await expect(active).toHaveText('Ready');
  await expect(neutral).toHaveText('Unavailable');

  const light = await page.locator('.bliss98-ui').evaluate(root => {
    const active = root.querySelector('.b98-indicator[data-state="on"]');
    const neutral = root.querySelector('.b98-indicator:not([data-state="on"])');
    const style = getComputedStyle(root);
    return {
      activeBackground:getComputedStyle(active).backgroundColor,
      activeText:getComputedStyle(active).color,
      neutralBackground:getComputedStyle(neutral).backgroundColor,
      progressFill:style.getPropertyValue('--b98-progress-fill').trim(),
      indicatorOn:style.getPropertyValue('--b98-indicator-on').trim(),
    };
  });
  expect(light).toEqual({
    activeBackground:'rgb(34, 131, 59)', activeText:'rgb(255, 255, 255)',
    neutralBackground:'rgb(233, 233, 233)', progressFill:'#000080', indicatorOn:'#22833B',
  });

  await page.getByRole('button', { name:'Dark Mode' }).click();
  await expect(page.locator('body')).toHaveClass(/dark/);
  const dark = await page.locator('.bliss98-ui').evaluate(root => {
    const active = root.querySelector('.b98-indicator[data-state="on"]');
    const neutral = root.querySelector('.b98-indicator:not([data-state="on"])');
    const style = getComputedStyle(root);
    return {
      activeBackground:getComputedStyle(active).backgroundColor,
      activeText:getComputedStyle(active).color,
      neutralBackground:getComputedStyle(neutral).backgroundColor,
      progressFill:style.getPropertyValue('--b98-progress-fill').trim(),
      indicatorOn:style.getPropertyValue('--b98-indicator-on').trim(),
    };
  });
  expect(dark).toEqual({
    activeBackground:'rgb(111, 201, 132)', activeText:'rgb(16, 25, 42)',
    neutralBackground:'rgb(48, 48, 48)', progressFill:'#7FA8FF', indicatorOn:'#6FC984',
  });
});

test('narrow viewport has no horizontal overflow and scroll region remains operable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const dimensions = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
  await page.locator('.b98-scroll-region').focus();
  await page.locator('.b98-scroll-region').hover();
  await page.mouse.wheel(0, 220);
  await expect.poll(() => page.locator('.b98-scroll-region').evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await page.locator('.b98-scroll-region').evaluate(element => { element.scrollLeft = element.scrollWidth; });
  await expect.poll(() => page.locator('.b98-scroll-region').evaluate(element => element.scrollLeft)).toBeGreaterThan(0);

  const sample = page.getByRole('button', { name: 'Push Button' });
  await expect(sample).toHaveCSS('min-height', '24px');
  await page.locator('body').evaluate(body => body.setAttribute('data-theme', 'blissos'));
  await expect(sample).not.toHaveCSS('min-height', '24px');
});
