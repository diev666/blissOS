import { test, expect } from '@playwright/test';

const origin = 'http://127.0.0.1:4174';

test.beforeEach(async ({ page, context }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    return url.hostname === '127.0.0.1' && url.port === '4174' ? route.continue() : route.abort();
  });
  if (context.routeWebSocket) await context.routeWebSocket('**/*', socket => socket.close());
  await page.goto('/dev/platinum-ui-gallery.html', { waitUntil:'networkidle' });
  await expect(page.getByRole('heading', { name:'Platinum UI Kit', level:1 })).toBeVisible();
  await expect(page.locator('.pui-scroll-region')).toHaveCount(4);
});

test('Platinum push and default buttons have independent bevel and focus cues', async ({ page }) => {
  const push = page.getByRole('button', { name:'Push Button' });
  const defaultButton = page.getByRole('button', { name:'Default Button' });
  const normal = await push.evaluate(element => ({
    borderWidth:getComputedStyle(element).borderTopWidth,
    shadow:getComputedStyle(element).boxShadow
  }));
  expect(normal.borderWidth).toBe('2px');
  await push.hover();
  await page.mouse.down();
  const pressed = await push.evaluate(element => getComputedStyle(element).boxShadow);
  await page.mouse.up();
  expect(pressed).not.toBe(normal.shadow);

  const defaultState = await defaultButton.evaluate(element => ({
    outerBorder:getComputedStyle(element, '::after').borderTopWidth, ringToken:getComputedStyle(element.closest('.platinum-ui')).getPropertyValue('--pui-r2-default-ring').trim(),
    borderRadius:getComputedStyle(element, '::after').borderRadius
  }));
  expect(defaultState.outerBorder).toBe('1px');
  expect(defaultState.ringToken).toBe('1.5px');
  expect(defaultState.borderRadius).not.toBe('0px');
  await defaultButton.focus();
  await page.keyboard.press('Enter');
  const focus = await defaultButton.evaluate(element => ({
    outline:getComputedStyle(element).outlineWidth,
    offset:getComputedStyle(element).outlineOffset
  }));
  expect(focus).toEqual({ outline:'2px', offset:'6px' });
});

test('custom pop-up preserves select value, form submission, keyboard and dismissal', async ({ page }) => {
  const source = page.locator('#sample-popup');
  const trigger = page.getByRole('combobox', { name:'Sort by' });
  const list = page.getByRole('listbox', { name:'Sort by options' });
  await expect(trigger).toHaveText('by Name');
  await expect(source).toHaveAttribute('aria-hidden', 'true');
  await page.evaluate(() => {
    window.__popupEvents = [];
    const select = document.querySelector('#sample-popup');
    select.addEventListener('input', () => window.__popupEvents.push('input'));
    select.addEventListener('change', () => window.__popupEvents.push('change'));
  });

  await trigger.click();
  await expect(list).toBeVisible();
  await expect(list.getByRole('option', { name:'by Name' })).toHaveAttribute('aria-selected', 'true');
  await trigger.press('ArrowDown');
  const activeId = await trigger.getAttribute('aria-activedescendant');
  await expect(page.locator(`#${activeId}`)).toHaveText('by Date Modified');
  const viewport = await page.evaluate(() => ({ width:innerWidth, height:innerHeight }));
  const menuBox = await list.boundingBox();
  const triggerBox = await trigger.boundingBox();
  expect(menuBox.x).toBeGreaterThanOrEqual(0);
  expect(menuBox.y).toBeGreaterThanOrEqual(0);
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(viewport.height + 1);
  const activeBox = await page.locator(`#${activeId}`).boundingBox();
  expect(Math.abs(activeBox.y - triggerBox.y)).toBeLessThanOrEqual(2);

  await trigger.press('Enter');
  await expect(source).toHaveValue('modified');
  await expect(trigger).toHaveText('by Date Modified');
  expect(await page.evaluate(() => window.__popupEvents)).toEqual(['input', 'change']);
  expect(await page.locator('#popup-form').evaluate(form => new FormData(form).get('sort'))).toBe('modified');
  await page.locator('#popup-form').evaluate(form => form.reset());
  await expect.poll(() => trigger.textContent()).toBe('by Name');
  await expect(source).toHaveValue('name');

  await page.setViewportSize({ width:390, height:560 });
  await trigger.press('End');
  await expect(list).toBeVisible();
  const lastActiveId = await trigger.getAttribute('aria-activedescendant');
  await expect(page.locator(`#${lastActiveId}`)).toHaveText('by Label');
  const narrowViewport = await page.evaluate(() => ({ width:innerWidth, height:innerHeight }));
  const narrowList = await list.boundingBox();
  const narrowActive = await page.locator(`#${lastActiveId}`).boundingBox();
  expect(narrowList.x).toBeGreaterThanOrEqual(0);
  expect(narrowList.y).toBeGreaterThanOrEqual(0);
  expect(narrowList.x + narrowList.width).toBeLessThanOrEqual(narrowViewport.width + 1);
  expect(narrowList.y + narrowList.height).toBeLessThanOrEqual(narrowViewport.height + 1);
  expect(narrowActive.y).toBeGreaterThanOrEqual(narrowList.y);
  expect(narrowActive.y + narrowActive.height).toBeLessThanOrEqual(narrowList.y + narrowList.height + 1);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width:1280, height:720 });
  await expect(list).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole('heading', { name:'Buttons', level:2 }).click();
  await expect(list).toBeHidden();

  await trigger.focus();
  await trigger.click();
  await page.keyboard.press('Tab');
  await expect(list).toBeHidden();
  await expect(page.locator('.pui-menu > summary')).toBeFocused();
});

test('dropdown shares classic menu surface and keeps command semantics', async ({ page }) => {
  const menu = page.locator('.pui-menu');
  const summary = menu.locator(':scope > summary');
  const items = menu.locator('.pui-menu-list [role="menuitem"]');
  await expect(items.nth(2)).toBeDisabled();
  await summary.focus();
  await page.keyboard.press('ArrowDown');
  await expect(menu).toHaveJSProperty('open', true);
  await expect(items.nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  const highlight = await items.nth(1).evaluate(element => ({
    background:getComputedStyle(element).backgroundColor,
    selection:getComputedStyle(element.closest('.platinum-ui')).getPropertyValue('--pui-r2-accent').trim()
  }));
  expect(highlight.background).toBe('rgb(155, 151, 255)');
  expect(highlight.selection).toContain('#9b97ff');
  await page.keyboard.press('End');
  await expect(items.nth(3)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();

  await summary.click();
  await items.nth(1).click();
  await expect(menu).toHaveJSProperty('open', false);
  await expect(summary).toBeFocused();
  await expect(page.locator('#gallery-status')).toContainText('Menu item selected: Open.');
});

test('custom scrollbars mirror native scrolling, arrows, drag, repeat, resize and disabled state', async ({ page }) => {
  const vertical = page.getByRole('region', { name:'Scrollable file list' });
  const verticalBar = page.locator('.pui-scrollbar-vertical').first();
  const verticalTrack = verticalBar.getByRole('scrollbar');
  const verticalDown = verticalBar.getByRole('button', { name:'Scroll down Scrollable file list' });
  await expect(verticalTrack).toHaveAttribute('aria-disabled', 'false');
  await verticalDown.click();
  await expect.poll(() => vertical.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  const once = await vertical.evaluate(element => element.scrollTop);
  const downBox = await verticalDown.boundingBox();
  await page.mouse.move(downBox.x + downBox.width / 2, downBox.y + downBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(470);
  await page.mouse.up();
  await expect.poll(() => vertical.evaluate(element => element.scrollTop)).toBeGreaterThan(once + 24);

  await vertical.evaluate(element => { element.scrollTop = 0; });
  await expect(verticalTrack).toHaveAttribute('aria-valuenow', '0');
  const trackBox = await verticalTrack.boundingBox();
  await page.mouse.click(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height - 5);
  await expect.poll(() => vertical.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await vertical.evaluate(element => { element.scrollTop = 0; });
  const thumb = verticalBar.locator('.pui-scrollbar-thumb');
  const thumbBox = await thumb.boundingBox();
  await page.mouse.move(thumbBox.x + thumbBox.width / 2, thumbBox.y + thumbBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(trackBox.x + trackBox.width / 2, trackBox.y + trackBox.height - 8, { steps:5 });
  await page.mouse.up();
  await expect.poll(() => vertical.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await vertical.hover();
  await page.mouse.wheel(0, 120);
  await expect.poll(() => vertical.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  await vertical.focus();
  await page.keyboard.press('End');
  await expect.poll(() => vertical.evaluate(element => Math.round(element.scrollTop))).toBeGreaterThan(0);
  await verticalTrack.focus();
  await page.keyboard.press('End');
  await expect(verticalTrack).toHaveAttribute('aria-valuenow', await verticalTrack.getAttribute('aria-valuemax'));

  const horizontal = page.getByRole('region', { name:'Scrollable column headers' });
  const horizontalBar = page.locator('.pui-scrollbar-horizontal').first();
  const right = horizontalBar.getByRole('button', { name:'Scroll right Scrollable column headers' });
  await right.click();
  await expect.poll(() => horizontal.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await horizontal.focus();
  await page.keyboard.press('End');
  await expect.poll(() => horizontal.evaluate(element => Math.round(element.scrollLeft))).toBeGreaterThan(0);

  const both = page.getByRole('region', { name:'Scrollable table' });
  const bothRegion = both.locator('xpath=..');
  await expect(bothRegion.locator('.pui-scrollbar')).toHaveCount(2);
  await expect(bothRegion.locator('.pui-scrollbar-corner')).toBeVisible();
  const bothTrack = bothRegion.locator('.pui-scrollbar-vertical [role="scrollbar"]');
  const maxBefore = Number(await bothTrack.getAttribute('aria-valuemax'));
  await both.evaluate(element => { element.style.height = '72px'; });
  await expect.poll(async () => Number(await bothTrack.getAttribute('aria-valuemax'))).toBeGreaterThan(maxBefore);

  const short = page.getByRole('region', { name:'Static short list' });
  const shortRegion = short.locator('xpath=..');
  await expect(shortRegion.locator('.pui-scrollbar')).toHaveCount(2);
  await expect(shortRegion.locator('.pui-scrollbar-vertical')).toHaveAttribute('aria-disabled', 'true');
  await expect(shortRegion.locator('.pui-scrollbar-arrow').first()).toBeDisabled();
  await short.evaluate(element => {
    for(let i=0;i<16;i++) element.appendChild(document.createElement('p')).textContent = `Added item ${i}`;
  });
  await expect.poll(() => shortRegion.locator('.pui-scrollbar-vertical').getAttribute('aria-disabled')).toBe('false');
  await expect(shortRegion.locator('.pui-scrollbar-arrow').first()).toBeEnabled();
});

test('R2 approved button, popup, selection and accent tokens retain their exact mapped geometry', async ({ page }) => {
  const push = page.getByRole('button', { name:'Push Button' });
  const pushMetrics = await push.evaluate(element => {
    const style = getComputedStyle(element);
    return { border:style.borderTopWidth, radius:style.borderRadius, height:style.minHeight, background:style.backgroundColor };
  });
  expect(pushMetrics).toEqual({ border:'2px', radius:'5.5px', height:'18px', background:'rgb(221, 221, 221)' });

  const trigger = page.getByRole('combobox', { name:'Sort by' });
  await trigger.click();
  const list = page.getByRole('listbox', { name:'Sort by options' });
  const popupMetrics = await page.evaluate(() => {
    const trigger = document.querySelector('.pui-popup-trigger');
    const list = document.querySelector('.pui-popup-list');
    const option = list.querySelector('.pui-popup-option');
    const arrows = trigger.querySelector('.pui-popup-arrows');
    return {
      width:getComputedStyle(trigger).width,
      borderToken:getComputedStyle(list).getPropertyValue('--pui-r2-menu-border').trim(),
      menuWidth:getComputedStyle(list).width,
      rowHeight:getComputedStyle(option).height,
      arrowWidth:getComputedStyle(arrows).width
    };
  });
  expect(popupMetrics).toEqual({ width:'177px', borderToken:'1.75px', menuWidth:'177px', rowHeight:'16px', arrowWidth:'25px' });
  await page.keyboard.press('Escape');

  const checkbox = page.locator('.pui-checkbox').first();
  const checkMetrics = await checkbox.evaluate(element => ({
    width:getComputedStyle(element).width,
    border:getComputedStyle(element).borderTopWidth,
    markWidth:getComputedStyle(element, '::after').width,
    markHeight:getComputedStyle(element, '::after').height
  }));
  expect(checkMetrics).toEqual({ width:'13px', border:'1px', markWidth:'11.5px', markHeight:'13px' });
  expect(await page.locator('.pui-radio').first().evaluate(element => getComputedStyle(element, '::after').width)).toBe('6px');

  await page.locator('.pui-menu > summary').click();
  const item = page.locator('.pui-menu-item').first();
  await item.hover();
  await expect.poll(() => item.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(155, 151, 255)');
  await page.locator('.platinum-ui').evaluate(element => element.style.setProperty('--blissos-accent', '#123456'));
  await expect.poll(() => item.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(18, 52, 86)');
  await page.keyboard.press('Escape');

  const mode = page.locator('#mode-toggle');
  await mode.click();
  const dark = await push.evaluate(element => ({ border:getComputedStyle(element).borderTopWidth, background:getComputedStyle(element).backgroundColor }));
  expect(dark.border).toBe('2px');
  expect(dark.background).not.toBe('rgb(221, 221, 221)');
  expect(await item.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  await page.locator('.pui-menu > summary').click();
  await item.hover();
  await expect.poll(() => item.evaluate(element => getComputedStyle(element).backgroundColor)).toBe('rgb(18, 52, 86)');
});

test('R2 sliders, vertical volume, scrollbar dimensions and visual-only resize handle use the canonical assets', async ({ page }) => {
  const range = page.locator('#sample-slider');
  const rangeTrack = page.locator('.pui-range-track');
  const rangeThumb = page.locator('.pui-range-thumb');
  const initialThumb = await rangeThumb.evaluate(element => ({
    width:getComputedStyle(element).width,
    height:getComputedStyle(element).height,
    mask:getComputedStyle(element, '::before').webkitMaskImage,
    offset:element.parentElement.style.getPropertyValue('--pui-range-thumb-offset')
  }));
  expect(initialThumb.width).toBe('21px');
  expect(initialThumb.height).toBe('22px');
  expect(initialThumb.mask).toContain('data:image/svg+xml');
  expect(Number.parseFloat(initialThumb.offset)).toBeGreaterThan(0);
  expect(await rangeTrack.evaluate(element => getComputedStyle(element).height)).toBe('9px');
  await range.focus();
  await page.keyboard.press('ArrowRight');
  await expect(range).toHaveValue('61');
  await expect.poll(() => rangeThumb.evaluate(element => Number.parseFloat(element.parentElement.style.getPropertyValue('--pui-range-thumb-offset')))).toBeGreaterThan(Number.parseFloat(initialThumb.offset));

  const volumeButton = page.getByRole('button', { name:'Volume controls' });
  const volumePanel = page.locator('#sample-volume-panel');
  const volumeInput = page.getByRole('slider', { name:'Volume' });
  await expect(volumeButton).toHaveAttribute('aria-expanded', 'true');
  await expect(volumePanel).toBeVisible();
  expect(await volumeInput.evaluate(element => getComputedStyle(element).writingMode)).toBe('vertical-lr');
  expect(Number.parseFloat(await page.locator('.pui-volume-slider').evaluate(element => element.style.getPropertyValue('--pui-volume-thumb-offset')))).toBeCloseTo(9.6, 3);

  await volumeButton.click();
  await expect(volumeButton).toHaveAttribute('aria-expanded', 'false');
  await expect(volumePanel).toBeHidden();
  await volumeButton.click();
  await volumeButton.press('Tab');
  await expect(volumeInput).toBeFocused();
  await page.keyboard.press('End');
  await expect(volumeInput).toHaveValue('100');
  await expect.poll(() => page.locator('.pui-volume-slider').evaluate(element => element.style.getPropertyValue('--pui-volume-thumb-offset'))).toBe('0px');
  await page.keyboard.press('Escape');
  await expect(volumePanel).toBeHidden();
  await expect(volumeButton).toBeFocused();
  await volumeButton.click();
  const volumeMetrics = await page.locator('.pui-volume-panel').evaluate(element => ({
    width:getComputedStyle(element).width,
    border:getComputedStyle(element).borderTopWidth,
    borderToken:getComputedStyle(element.closest('.platinum-ui')).getPropertyValue('--pui-r2-volume-panel-border').trim(),
    thumb:getComputedStyle(element.querySelector('.pui-volume-thumb')).backgroundImage,
    trackWidth:getComputedStyle(element.querySelector('.pui-volume-track')).width
  }));
  expect(volumeMetrics.width).toBe('27.5px');
  expect(volumeMetrics.borderToken).toBe('1.5px');
  expect(volumeMetrics.thumb).toContain('data:image/svg+xml');
  expect(volumeMetrics.trackWidth).toBe('6px');
  const volumeHintOverlap = await page.evaluate(() => {
    const panel = document.querySelector('#sample-volume-panel').getBoundingClientRect();
    const hint = [...document.querySelectorAll('.gallery-hint')].find(element => element.textContent.includes('Native range demo')).getBoundingClientRect();
    return panel.left < hint.right && panel.right > hint.left && panel.top < hint.bottom && panel.bottom > hint.top;
  });
  expect(volumeHintOverlap).toBe(false);

  const scrollbar = page.locator('.pui-scrollbar-vertical').first();
  expect(await scrollbar.evaluate(element => getComputedStyle(element).width)).toBe('18px');
  expect(await scrollbar.locator('.pui-scrollbar-thumb').evaluate(element => getComputedStyle(element).minHeight)).toBe('18px');
  const handle = page.locator('.pui-resize-handle');
  const handleStyle = await handle.evaluate(element => ({
    width:getComputedStyle(element).width,
    height:getComputedStyle(element).height,
    pointerEvents:getComputedStyle(element).pointerEvents,
    art:getComputedStyle(element, '::after').backgroundImage
  }));
  expect(handleStyle).toEqual({ width:'18px', height:'18px', pointerEvents:'none', art:expect.stringContaining('data:image/svg+xml') });

  await page.locator('#mode-toggle').click();
  const darkPanel = await volumePanel.evaluate(element => getComputedStyle(element).backgroundColor);
  expect(darkPanel).not.toBe('rgb(221, 221, 221)');
  await page.locator('body').evaluate(element => element.setAttribute('data-blissos-style', 'aqua'));
  const aquaScope = await page.locator('.platinum-ui').evaluate(element => ({
    token:getComputedStyle(element).getPropertyValue('--pui-r2-scroll-size').trim(),
    handleWidth:getComputedStyle(element.querySelector('.pui-resize-handle')).width
  }));
  expect(aquaScope.token).toBe('');
  expect(aquaScope.handleWidth).not.toBe('18px');
});

test('Platinum styles stay isolated and component enhancement can be destroyed and remounted', async ({ page }) => {
  const root = page.locator('.platinum-ui');
  const button = page.getByRole('button', { name:'Push Button' });
  const lightPanel = await root.evaluate(element => getComputedStyle(element).getPropertyValue('--pui-panel').trim());
  await page.locator('#mode-toggle').click();
  const darkPanel = await root.evaluate(element => getComputedStyle(element).getPropertyValue('--pui-panel').trim());
  expect(darkPanel).not.toBe(lightPanel);
  await page.locator('body').evaluate(element => element.setAttribute('data-blissos-style', 'aqua'));
  expect(await root.evaluate(element => getComputedStyle(element).getPropertyValue('--pui-panel').trim())).toBe('');
  await page.locator('body').evaluate(element => element.setAttribute('data-blissos-style', 'classic'));
  expect(await root.evaluate(element => getComputedStyle(element).getPropertyValue('--pui-panel').trim())).toBe(darkPanel);

  const selection = await page.evaluate(() => {
    const element = document.querySelector('.pui-scrollbox');
    element.scrollTop = 28;
    return { scrollTop:element.scrollTop, clientHeight:element.clientHeight, scrollHeight:element.scrollHeight, width:element.clientWidth };
  });
  await page.evaluate(() => window.BlissPlatinumUIKit.destroy(document.querySelector('.platinum-ui')));
  await expect(page.locator('.pui-popup-control')).toHaveCount(0);
  await expect(page.locator('.pui-scroll-region')).toHaveCount(0);
  await expect(page.locator('#sample-popup')).not.toHaveAttribute('aria-hidden');
  const afterDestroy = await page.getByRole('region', { name:'Scrollable file list' }).evaluate(element => ({ scrollTop:element.scrollTop, clientHeight:element.clientHeight, scrollHeight:element.scrollHeight, width:element.clientWidth }));
  expect(afterDestroy.scrollTop).toBe(selection.scrollTop);
  await page.evaluate(() => window.BlissPlatinumUIKit.init(document.querySelector('.platinum-ui')));
  await page.evaluate(() => window.BlissPlatinumUIKit.init(document.querySelector('.platinum-ui')));
  await expect(page.locator('.pui-popup-control')).toHaveCount(1);
  await expect(page.locator('.pui-scroll-region')).toHaveCount(4);
  await expect(page.locator('.pui-popup-control .pui-popup-trigger')).toHaveCount(1);
  await page.evaluate(() => window.BlissPlatinumUIKit.destroy(document.querySelector('.platinum-ui')));
});

test('R3 scrollbar arrows retain complete one-pixel borders and single shared seams on both axes', async ({ page }) => {
  const metrics = await page.evaluate(() => {
    const sides = element => {
      const style = getComputedStyle(element);
      return {
        top: style.borderTopWidth,
        right: style.borderRightWidth,
        bottom: style.borderBottomWidth,
        left: style.borderLeftWidth,
        color: style.borderTopColor
      };
    };
    const vertical = document.querySelector('.pui-scrollbar-vertical');
    const horizontal = document.querySelector('.pui-scrollbar-horizontal');
    const bothCorner = document.querySelector('.pui-scrollbox-both')?.parentElement?.querySelector('.pui-scrollbar-corner');
    return {
      vertical: Array.from(vertical.querySelectorAll('.pui-scrollbar-arrow'), sides),
      horizontal: Array.from(horizontal.querySelectorAll('.pui-scrollbar-arrow'), sides),
      corner: bothCorner ? sides(bothCorner) : null
    };
  });
  expect(metrics.vertical).toHaveLength(2);
  expect(metrics.horizontal).toHaveLength(2);
  expect(metrics.vertical[0]).toEqual({ top:'1px', right:'1px', bottom:'1px', left:'1px', color:'rgb(23, 23, 23)' });
  expect(metrics.vertical[1]).toEqual({ top:'0px', right:'1px', bottom:'1px', left:'1px', color:'rgb(23, 23, 23)' });
  expect(metrics.horizontal[0]).toEqual({ top:'1px', right:'1px', bottom:'1px', left:'1px', color:'rgb(23, 23, 23)' });
  expect(metrics.horizontal[1]).toEqual({ top:'1px', right:'1px', bottom:'1px', left:'0px', color:'rgb(23, 23, 23)' });
  expect(metrics.corner).toEqual({ top:'1px', right:'1px', bottom:'1px', left:'1px', color:'rgb(23, 23, 23)' });
});

test('R3 checkbox mark follows the approved short-down, long-up geometry without changing native state or radio', async ({ page }) => {
  const metrics = await page.evaluate(() => {
    const root = document.querySelector('.platinum-ui');
    const checked = document.getElementById('sample-check-checked');
    const mixed = document.getElementById('sample-indeterminate');
    const disabled = document.getElementById('sample-check-disabled');
    const radio = document.querySelector('.pui-radio');
    const checkStyle = getComputedStyle(checked, '::after');
    const cssArt = getComputedStyle(root).getPropertyValue('--pui-r4-checkmark').trim();
    const url = cssArt.match(/url\(["']?(.*?)["']?\)/)?.[1] || '';
    const svg = decodeURIComponent(url.replace(/^data:image\/svg\+xml,/, ''));
    const path = svg.match(/<path[^>]*d="([^"]+)"/)?.[1] || '';
    const transform = new DOMMatrixReadOnly(checkStyle.transform);
    return {
      checked: checked.checked,
      checkedBox: { width:getComputedStyle(checked).width, height:getComputedStyle(checked).height, border:getComputedStyle(checked).borderTopWidth },
      mark: { width:checkStyle.width, height:checkStyle.height, a:transform.a, b:transform.b, c:transform.c, d:transform.d, x:transform.e, y:transform.f, path },
      mixed: { checked:mixed.checked, indeterminate:mixed.indeterminate, display:getComputedStyle(mixed).display, placeContent:getComputedStyle(mixed).placeContent, width:getComputedStyle(mixed, '::after').width, height:getComputedStyle(mixed, '::after').height, transform:getComputedStyle(mixed, '::after').transform },
      disabled: { disabled:disabled.disabled, opacity:getComputedStyle(disabled).opacity, background:getComputedStyle(disabled).backgroundColor, shadow:getComputedStyle(disabled).boxShadow },
      radio: { width:getComputedStyle(radio).width, height:getComputedStyle(radio).height, border:getComputedStyle(radio).borderTopWidth, markWidth:getComputedStyle(radio, '::after').width, markHeight:getComputedStyle(radio, '::after').height }
    };
  });
  expect(metrics.checked).toBe(true);
  expect(metrics.checkedBox).toEqual({ width:'13px', height:'13px', border:'1px' });
  expect(metrics.mark).toEqual({ width:'11.5px', height:'13px', a:1, b:0, c:0, d:1, x:0.5, y:-1, path:'M1.25 6.4 4 9.15 10.5 2.65' });
  expect(metrics.mixed).toEqual({ checked:false, indeterminate:true, display:'grid', placeContent:'center', width:'7px', height:'1.75px', transform:'none' });
  expect(metrics.disabled.disabled).toBe(true);
  expect(metrics.disabled.opacity).toBe('0.56');
  expect(metrics.disabled.background).toBe('rgb(212, 212, 212)');
  expect(metrics.disabled.shadow).toContain('255, 255, 255');
  expect(metrics.disabled.shadow).toContain('140, 140, 140');
  expect(metrics.radio).toEqual({ width:'13px', height:'13px', border:'1px', markWidth:'6px', markHeight:'6px' });
});

test('R3 navigation toolbar is reusable, keyboard accessible and isolated to Platinum Light/Dark', async ({ page }) => {
  const back = page.locator('#sample-nav-back');
  const forward = page.locator('#sample-nav-forward');
  const home = page.locator('#sample-nav-home');
  const search = page.getByRole('searchbox', { name:'Search current location' });
  const submit = page.getByRole('button', { name:'Search', exact:true });
  const buttonMetrics = await back.evaluate(element => {
    const style = getComputedStyle(element);
    const icon = getComputedStyle(element.querySelector('.pui-nav-icon'));
    const face = getComputedStyle(element.querySelector('.pui-nav-icon'), '::after');
    return {
      width:style.width, height:style.height, border:style.borderTopWidth,
      radius:style.borderRadius, shadow:style.boxShadow,
      iconWidth:icon.width, iconColor:face.backgroundImage,
      iconMask:face.maskImage
    };
  });
  expect(buttonMetrics.width).toBe('28px');
  expect(buttonMetrics.height).toBe('28px');
  expect(buttonMetrics.border).toBe('1px');
  expect(buttonMetrics.radius).toBe('0px');
  expect(buttonMetrics.shadow).toContain('255, 255, 255');
  expect(buttonMetrics.shadow).toContain('140, 140, 140');
  expect(buttonMetrics.iconWidth).toBe('18px');
  expect(buttonMetrics.iconColor).toContain('rgb(155, 151, 255)');
  expect(buttonMetrics.iconMask).toContain('data:image/svg+xml');
  await expect(back).toBeEnabled();
  await expect(forward).toBeDisabled();
  await expect(home).toBeEnabled();
  await expect(page.getByRole('button', { name:'Disabled Back' })).toBeDisabled();
  expect(await forward.evaluate(element => getComputedStyle(element).opacity)).toBe('0.55');

  await back.focus();
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  expect(await home.evaluate(element => getComputedStyle(element).outlineWidth)).toBe('2px');
  await page.keyboard.press('Tab');
  await expect(search).toBeFocused();
  const normalShadow = await home.evaluate(element => getComputedStyle(element).boxShadow);
  await home.hover();
  expect(await home.evaluate(element => getComputedStyle(element).backgroundImage)).not.toBe('none');
  const homeBox = await home.boundingBox();
  await page.mouse.move(homeBox.x + homeBox.width / 2, homeBox.y + homeBox.height / 2);
  await page.mouse.down();
  const pressedShadow = await home.evaluate(element => getComputedStyle(element).boxShadow);
  await page.mouse.move(homeBox.x - 5, homeBox.y - 5);
  await page.mouse.up();
  expect(pressedShadow).not.toBe(normalShadow);
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Documents');

  await back.click();
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Home');
  await expect(forward).toBeEnabled();
  await forward.click();
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Documents');
  await home.click();
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Home');
  await search.fill('Archive');
  await page.keyboard.press('Enter');
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Search results for “Archive”');
  await search.fill('Documents');
  await submit.click();
  await expect(page.locator('#sample-nav-location')).toHaveText('Current location: Search results for “Documents”');
  expect(await submit.evaluate(element => element.classList.contains('pui-button-default'))).toBe(true);

  const referenceDefault = page.getByRole('button', { name:'Default Button' });
  const searchMetrics = await submit.evaluate(element => {
    const style = getComputedStyle(element);
    return { border:style.borderTopWidth, radius:style.borderRadius, background:style.backgroundColor, shadow:style.boxShadow };
  });
  const defaultMetrics = await referenceDefault.evaluate(element => {
    const style = getComputedStyle(element);
    return { border:style.borderTopWidth, radius:style.borderRadius, background:style.backgroundColor, shadow:style.boxShadow };
  });
  expect(searchMetrics).toEqual(defaultMetrics);

  await page.locator('.platinum-ui').evaluate(element => element.style.setProperty('--blissos-accent', '#123456'));
  const focusButton = page.locator('#sample-focus-search');
  await focusButton.click();
  const focusedField = page.locator('#sample-focused-search');
  await expect(focusedField).toBeFocused();
  const focusStyle = await focusedField.evaluate(element => ({ width:getComputedStyle(element).outlineWidth, color:getComputedStyle(element).outlineColor }));
  expect(focusStyle).toEqual({ width:'2px', color:'rgb(18, 52, 86)' });

  await page.locator('#mode-toggle').click();
  const darkField = await search.evaluate(element => ({ background:getComputedStyle(element).backgroundColor, color:getComputedStyle(element).color }));
  expect(darkField.background).toBe('rgb(37, 39, 42)');
  expect(darkField.color).toBe('rgb(240, 240, 240)');
  expect(await back.evaluate(element => getComputedStyle(element).width)).toBe('28px');

  await page.locator('body').evaluate(element => element.setAttribute('data-theme', 'blissaqua'));
  const isolatedIcon = await back.locator('.pui-nav-icon').evaluate(element => ({ width:getComputedStyle(element).width, color:getComputedStyle(element).backgroundColor }));
  expect(isolatedIcon.width).not.toBe('18px');
  expect(isolatedIcon.color).not.toBe('rgb(155, 151, 255)');
});


test('Platinum tabs use outlined trapezoids and keep selected panel, focus, and keyboard behavior in Light/Dark', async ({ page }) => {
  const tabs = page.getByRole('tab');
  const general = page.getByRole('tab', { name:'General' });
  const options = page.getByRole('tab', { name:'Options' });
  const shortcuts = page.getByRole('tab', { name:'Shortcuts' });
  const panel = page.getByRole('tabpanel', { name:'General' });

  const readTabGeometry = () => page.evaluate(() => {
    const list = document.querySelector('.pui-tablist');
    const selected = list.querySelector('[role="tab"][aria-selected="true"]');
    const inactive = list.querySelector('[role="tab"][aria-selected="false"]');
    const content = document.querySelector('.pui-tabpanel:not([hidden])');
    const selectedStyle = getComputedStyle(selected);
    const selectedEdge = getComputedStyle(selected, '::before');
    const selectedFace = getComputedStyle(selected, '::after');
    const inactiveFace = getComputedStyle(inactive, '::after');
    const panelStyle = getComputedStyle(content);
    return {
      weights: Array.from(list.querySelectorAll('[role="tab"]'), tab => getComputedStyle(tab).fontWeight),
      silhouette: `${selectedEdge.maskImage} ${selectedEdge.webkitMaskImage}`,
      edge: selectedEdge.backgroundColor,
      selectedFace: selectedFace.backgroundColor,
      panelFace: panelStyle.backgroundColor,
      inactiveFace: inactiveFace.backgroundColor,
      inactiveInsetBottom: inactiveFace.bottom,
      selectedInsetBottom: selectedFace.bottom,
      selectedBorderBottom: selectedStyle.borderBottomWidth,
      listPanelSeam: content.getBoundingClientRect().top - list.getBoundingClientRect().bottom,
      selectedOverlap: selected.getBoundingClientRect().bottom - content.getBoundingClientRect().top,
      selectedHeight: selectedStyle.height
    };
  });

  await expect(tabs).toHaveCount(3);
  await expect(general).toHaveAttribute('aria-selected', 'true');
  await expect(panel).toBeVisible();
  const light = await readTabGeometry();
  expect(light.weights).toEqual(['700', '700', '700']);
  expect(light.silhouette).toContain('data:image/svg+xml');
  expect(light.edge).toBe('rgb(23, 23, 23)');
  expect(light.selectedFace).toBe(light.panelFace);
  expect(light.inactiveFace).not.toBe(light.panelFace);
  expect(light.inactiveInsetBottom).toBe('1px');
  expect(light.selectedInsetBottom).toBe('-1px');
  expect(light.selectedBorderBottom).toBe('0px');
  expect(Math.abs(light.listPanelSeam)).toBeLessThanOrEqual(0.5);
  expect(light.selectedOverlap).toBeGreaterThanOrEqual(0);
  expect(light.selectedOverlap).toBeLessThanOrEqual(1.5);

  await options.click();
  await expect(options).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name:'Options' })).toBeVisible();
  await options.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(general).toBeFocused();
  await expect(general).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('End');
  await expect(shortcuts).toBeFocused();
  await expect(shortcuts).toHaveAttribute('aria-selected', 'true');
  expect(await shortcuts.evaluate(element => getComputedStyle(element).outlineWidth)).toBe('2px');

  await page.locator('#mode-toggle').click();
  const dark = await readTabGeometry();
  expect(dark.weights).toEqual(light.weights);
  expect(dark.silhouette).toBe(light.silhouette);
  expect(dark.selectedHeight).toBe(light.selectedHeight);
  expect(dark.selectedFace).toBe(dark.panelFace);
  expect(dark.inactiveFace).not.toBe(dark.panelFace);
  expect(dark.listPanelSeam).toBe(light.listPanelSeam);
});

test('Universal Dialogs demonstrate all nine families, modality, focus and safe results', async ({ page }) => {
  const samples = page.locator('#dialog-samples');
  const result = page.locator('#dialog-result');
  const dialog = page.locator('.bliss-universal-dialog');
  const names = ['Information', 'Error', 'Warning', 'Confirmation', 'Destructive Confirmation',
    'Save / Don’t Save / Cancel', 'Input', 'Progress', 'About & Credits'];
  for (const name of names) {
    const launch = samples.getByRole('button', { name, exact: true });
    await launch.click();
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(node => node.matches(':modal'))).toBe(
      ['Confirmation', 'Destructive Confirmation', 'Save / Don’t Save / Cancel', 'Input'].includes(name));
    if (name === 'Destructive Confirmation') {
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await dialog.getByRole('button', { name: 'Delete' }).press('Enter');
      await expect(result).toHaveText('Result: cancel');
    } else if (name === 'Input') {
      await dialog.getByRole('textbox').fill('Disposable');
      await dialog.getByRole('textbox').press('Enter');
      await expect(result).toHaveText('Result: ok (Disposable)');
    } else {
      if (name === 'Progress') await expect(dialog.getByRole('progressbar')).toHaveAttribute('value', '62');
      await page.keyboard.press('Escape');
    }
    await expect(dialog).toHaveCount(0);
    await expect(launch).toBeFocused();
  }

  await page.setViewportSize({ width: 320, height: 300 });
  await page.locator('#mode-toggle').click();
  await samples.getByRole('button', { name: 'Warning' }).click();
  const bounds = await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(300);
  await samples.evaluate(owner => owner.remove());
  await expect(result).toHaveText('Result: owner-unavailable');
  await expect(dialog).toHaveCount(0);
});
