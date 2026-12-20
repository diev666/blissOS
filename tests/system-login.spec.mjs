import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const USER_PROFILE_KEY = 'bliss98_user_profile_v1';
const OS_THEME_KEY = 'bliss98_os_theme';
const OS_PROFILES_KEY = 'bliss98_os_profiles';
const PROFILE_ID = 'local-system-login-review';
const PROFILE_NAME = 'System Login Review';
const HISTORY_KEY = 'bliss98_games_play_stats_v1:profile:local-system-login-review';
const HISTORY = { snake:{ count:3, lastPlayedAt:'2026-12-16T12:00:00.000Z' } };
const CAPTURE_DIR = process.env.BLISS_LOGIN_CAPTURE_DIR || '/private/tmp/BLISS-U5.1-C-review';

await mkdir(CAPTURE_DIR, { recursive:true });

const variants = [
  { system:'bliss98', mode:'light', logo:'#systemLoginBliss98Logo', asset:'bliss98.png', startupAsset:'bliss98.png' },
  { system:'bliss98', mode:'dark', logo:'#systemLoginBliss98Logo', asset:'bliss98.png', startupAsset:'bliss98.png' },
  { system:'blissos', mode:'light', logo:'#systemLoginPlatinumLogo', asset:'blissplatinum.png', startupAsset:'blissplatinum.png' },
  { system:'blissos', mode:'dark', logo:'#systemLoginPlatinumLogo', asset:'blissplatinum.png', startupAsset:'blissplatinum.png' },
  { system:'blissaqua', mode:'light', logo:'#systemLoginXLogo', asset:'Bliss X Logo.png', startupAsset:'Bliss X rainbow logo.png' },
  { system:'blissaqua', mode:'dark', logo:'#systemLoginXLogo', asset:'Bliss X Logo.png', startupAsset:'Bliss X rainbow logo.png' },
];

async function blockExternalTraffic(context, baseURL){
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route=>{
    try{
      if(new URL(route.request().url()).origin !== origin) return route.abort();
    } catch { return route.abort(); }
    return route.continue();
  });
  await context.routeWebSocket('**/*', socket=>socket.close());
}

async function seedCompletedProfile(context, system, mode, language = 'en'){
  const dark = mode === 'dark';
  await context.addInitScript(({ system, dark, language, profileId, profileName, history })=>{
    if(localStorage.getItem('bliss98_user_profile_v1') !== null) return;
    localStorage.setItem('bliss98_user', profileName);
    localStorage.setItem('bliss98_user_profile_v1', JSON.stringify({
      version:1, id:profileId, displayName:profileName, profilePictureId:'eight-ball', installationComplete:true,
    }));
    localStorage.setItem('bliss98_os_theme', system);
    localStorage.setItem('bliss98_os_profiles', JSON.stringify({
      bliss98:{ darkMode:system === 'bliss98' ? dark : false, themePreset:system === 'bliss98' && dark ? 'custom' : 'default' },
      blissos:{ blissosDarkMode:system === 'blissos' ? dark : false, wallpaper:'bigcat' },
      blissaqua:{ blissosDarkMode:system === 'blissaqua' ? dark : false, wallpaper:'aqua' },
    }));
    localStorage.setItem('bliss98_lang', language);
    localStorage.setItem('bliss98_games_play_stats_v1:profile:' + encodeURIComponent(profileId), JSON.stringify(history));
  }, { system, dark, language, profileId:PROFILE_ID, profileName:PROFILE_NAME, history:HISTORY });
}

async function waitForLogin(page, expectedStartupAsset){
  await page.goto('/', { waitUntil:'domcontentloaded' });
  const boot = page.locator('#bootScreen');
  await expect(boot).toBeVisible();
  const bootLogo = page.locator('#bootLogo');
  if(expectedStartupAsset){
    await expect(bootLogo).toHaveAttribute('src', './assets/branding/logos/' + expectedStartupAsset);
  }
  await expectImageLoaded(bootLogo);
  await expect(boot).toHaveClass(/hidden/);
  await expect(page.locator('#bliss-installer')).toBeHidden();
  await expect(page.locator('#systemLogin')).toBeVisible();
}

async function expectImageLoaded(locator){
  await expect.poll(()=>locator.evaluate(image=>image.complete && image.naturalWidth > 0)).toBe(true);
}

test.beforeEach(async ({ context, baseURL })=>{
  await blockExternalTraffic(context, baseURL);
});

for(const variant of variants){
  test('renders ' + variant.system + ' ' + variant.mode + ' login with recovered identity and approved assets', async ({ page, context })=>{
    const pageErrors = [];
    page.on('pageerror', error=>pageErrors.push(String(error.stack || error)));
    await seedCompletedProfile(context, variant.system, variant.mode);
    await page.setViewportSize({ width:1280, height:900 });
    await waitForLogin(page, variant.startupAsset);

    const root = page.locator('#systemLogin');
    await expect(root).toHaveAttribute('data-system', variant.system);
    await expect(root).toHaveAttribute('data-mode', variant.mode);
    await expect(page.locator('#login')).toHaveClass(/hidden/);
    await expect(page.locator('#desktop')).toHaveClass(/hidden/);
    await expect(root.locator('input[type="password"]')).toHaveCount(0);
    await expect(root.locator('[data-profile-name]').first()).toHaveText(PROFILE_NAME);
    await expectImageLoaded(page.locator(variant.logo));
    await expect(page.locator(variant.logo)).toHaveAttribute('src', './assets/branding/logos/' + variant.asset);

    const stored = await page.evaluate(()=>({
      profile:JSON.parse(localStorage.getItem('bliss98_user_profile_v1')),
      theme:localStorage.getItem('bliss98_os_theme'),
      history:JSON.parse(localStorage.getItem('bliss98_games_play_stats_v1:profile:local-system-login-review')),
    }));
    expect(stored.profile).toMatchObject({ id:PROFILE_ID, displayName:PROFILE_NAME, profilePictureId:'eight-ball', installationComplete:true });
    expect(stored.theme).toBe(variant.system);
    expect(stored.history).toEqual(HISTORY);

    if(variant.system === 'blissos'){
      await expectImageLoaded(page.locator('.login-platinum-wallpaper'));
      await expect(page.locator('#systemLoginPlatinumClock')).not.toBeEmpty();
      await expect(page.locator('.login-platinum-indicator')).toContainText('Login');
      await expectImageLoaded(page.locator('#systemLoginSeekerIcon'));
      await expect(page.locator('#systemLoginHelp')).toHaveAttribute('aria-expanded', 'false');
      await page.locator('#systemLoginHelp').click();
      await expect(page.locator('#systemLoginHelpPanel')).toBeVisible();
      await expect(page.locator('#systemLoginHelp')).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(page.locator('#systemLoginHelpPanel')).toBeHidden();
    }
    if(variant.system === 'blissaqua'){
      const logoStyle = await page.locator('#systemLoginXLogo').evaluate(image=>getComputedStyle(image).opacity);
      expect(logoStyle).toBe('0.7');
      await expect(page.locator('#systemLoginXClock')).not.toBeEmpty();
      const network = page.locator('#systemLoginNetwork');
      await expect(network).toHaveAttribute('aria-label', 'Online');
      await context.setOffline(true);
      await expect(network).toHaveAttribute('aria-label', 'Offline');
      await context.setOffline(false);
      await expect(network).toHaveAttribute('aria-label', 'Online');
      await expect(page.locator('#systemLogin')).not.toContainText('Bliss X');
    }
    if(variant.system !== 'bliss98'){
      const avatar = page.locator('[data-login-avatar]').first();
      await expectImageLoaded(avatar.locator('img'));
      await expect(avatar).toHaveAttribute('data-picture-fit', 'contain');
      await expect(avatar.locator('img')).toHaveCSS('object-fit', 'contain');
    }

    await page.screenshot({ path:join(CAPTURE_DIR, variant.system + '-' + variant.mode + '.png') });
    await page.setViewportSize({ width:390, height:844 });
    const responsive = await root.evaluate(element=>{
      const visibleView = element.querySelector('[data-login-view]:not([hidden])');
      const rect = visibleView.getBoundingClientRect();
      return {
        viewportWidth:innerWidth,
        docWidth:document.documentElement.scrollWidth,
        rootWidth:element.getBoundingClientRect().width,
        viewLeft:rect.left,
        viewRight:rect.right,
        controls:[...element.querySelectorAll('button, a, input, [tabindex]')]
          .filter(control=>!control.hidden && control.getClientRects().length)
          .map(control=>{
            const box = control.getBoundingClientRect();
            return { left:box.left, right:box.right, top:box.top, bottom:box.bottom };
          }),
      };
    });
    expect(responsive.rootWidth).toBeGreaterThanOrEqual(389.9);
    expect(responsive.rootWidth).toBeLessThanOrEqual(390.1);
    expect(responsive.docWidth).toBeLessThanOrEqual(390);
    // The pre-existing CRT effect scales the app by .995/.992; its full-screen shell can
    // extend by a small subpixel amount, but interactive targets must remain in the viewport.
    expect(responsive.viewLeft).toBeGreaterThanOrEqual(-0.1);
    expect(responsive.viewRight).toBeLessThanOrEqual(390.1);
    for(const control of responsive.controls){
      expect(control.left).toBeGreaterThanOrEqual(0);
      expect(control.right).toBeLessThanOrEqual(390);
      expect(control.top).toBeGreaterThanOrEqual(0);
      expect(control.bottom).toBeLessThanOrEqual(844);
    }
    expect(pageErrors).toEqual([]);
  });
}

for(const variant of variants){
  test(variant.system + ' ' + variant.mode + ' login ignores a blank first click and accepts the later entry click once', async ({ page, context })=>{
    await seedCompletedProfile(context, variant.system, variant.mode);
    await page.setViewportSize({ width:1280, height:900 });
    await waitForLogin(page, variant.startupAsset);
    const root = page.locator('#systemLogin');
    const blankPoint = await page.evaluate(()=>{
      const root=document.getElementById('systemLogin');
      const rect=root.getBoundingClientRect();
      const left=Math.max(0,Math.ceil(rect.left+8));
      const right=Math.min(innerWidth-1,Math.floor(rect.right-8));
      const top=Math.max(0,Math.ceil(rect.top+8));
      const bottom=Math.min(innerHeight-1,Math.floor(rect.bottom-8));
      for(let y=top;y<=bottom;y+=12){
        for(let x=left;x<=right;x+=12){
          const target=document.elementFromPoint(x,y);
          const interactive=target?.closest('button,a,input,select,textarea,[role="button"],[tabindex]:not([tabindex="-1"])');
          if(target && root.contains(target) && !interactive) return {x,y};
        }
      }
      return null;
    });
    expect(blankPoint,'a hit-tested noninteractive Login surface exists').not.toBeNull();
    const blankHit = await page.evaluate(({x,y})=>{
      const target=document.elementFromPoint(x,y);
      return {
        inside:!!target && !!document.getElementById('systemLogin')?.contains(target),
        interactive:!!target?.closest('button,a,input,select,textarea,[role="button"],[tabindex]:not([tabindex="-1"])'),
        target:target?.tagName + (target?.id ? '#' + target.id : ''),
      };
    }, blankPoint);
    expect(blankHit.inside, JSON.stringify(blankHit)).toBe(true);
    expect(blankHit.interactive, JSON.stringify(blankHit)).toBe(false);
    await page.mouse.click(blankPoint.x, blankPoint.y);
    await expect(root).toBeVisible();
    await expect(page.locator('#systemLoginStartup')).toHaveCount(0);

    await page.evaluate(()=>{
      const enter=window.enterBlissDesktop;
      window.__r1DesktopStartCount=0;
      window.enterBlissDesktop=function(options){
        window.__r1DesktopStartCount++;
        return enter.call(window, options);
      };
    });
    const entry = variant.system === 'bliss98' ? page.locator('#systemLoginEnter98')
      : variant.system === 'blissos' ? page.locator('#systemLoginProfile') : page.locator('#systemLoginEnterX');
    await entry.click();
    await expect(page.locator('#systemLoginStartup')).toHaveCount(0);
    await expect(page.locator('#desktop')).toBeVisible();
    await page.screenshot({ path:join(CAPTURE_DIR,'U5.1-C-R3-Direct-Entry-'+variant.system+'-'+variant.mode+'.png'), animations:'disabled' });
    // A programmatic repeated activation after the Login is hidden remains idempotent.
    await entry.evaluate(button=>button.click());
    await expect(root).toHaveClass(/hidden/);
    expect(await page.evaluate(()=>window.__r1DesktopStartCount)).toBe(1);
  });
}

test('first boot uses neutral BLISS identity when no system has been selected', async ({ page })=>{
  await page.goto('/', { waitUntil:'domcontentloaded' });
  const bootLogo=page.locator('#bootLogo');
  await expect(page.locator('#bootScreen')).toBeVisible();
  await expect(bootLogo).toHaveAttribute('src', './assets/shared/icons/bliss.png');
  await expectImageLoaded(bootLogo);
  await expect(page.locator('#bliss-installer')).toBeVisible();
});

test('Bliss98 Enter label uses the central English and Portuguese translations', async ({ browser, baseURL })=>{
  for(const [language, expected] of [['en','Enter'],['pt','Entrar']]){
    const context=await browser.newContext({ serviceWorkers:'block' });
    try{
      await blockExternalTraffic(context, baseURL);
      await seedCompletedProfile(context, 'bliss98', 'light', language);
      const page=await context.newPage();
      await page.goto(baseURL + '/', { waitUntil:'domcontentloaded' });
      await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
      await expect(page.locator('#systemLoginEnter98')).toHaveText(expected);
    } finally {
      await context.close();
    }
  }
});

test('Bliss X login arrow is centered and restart uses the same tangent SVG in Platinum and Bliss X', async ({ browser, page, context, baseURL })=>{
  await seedCompletedProfile(context, 'blissaqua', 'light');
  await waitForLogin(page, 'Bliss X rainbow logo.png');
  const arrow=page.locator('#systemLoginEnterX .login-x-enter-arrow');
  await expect(arrow).toHaveAttribute('viewBox','0 0 20 16');
  await expect(arrow.locator('path')).toHaveAttribute('d','M2 8h15M11 2l6 6-6 6');
  const arrowGeometry=await arrow.locator('path').evaluate(path=>{
    const box=path.getBBox();
    return { x:box.x, y:box.y, width:box.width, height:box.height, stroke:getComputedStyle(path).stroke };
  });
  expect(arrowGeometry.x).toBe(2);
  expect(arrowGeometry.y).toBe(2);
  expect(arrowGeometry.height).toBe(12);
  expect(arrowGeometry.width).toBe(15);
  expect(arrowGeometry.stroke).not.toBe('none');
  await expect(page.locator('#systemLoginEnterX')).toHaveCSS('border-radius','50%');

  const xRestart=page.locator('#systemLoginXRestart .system-login__restart-icon');
  await expect(xRestart).toHaveAttribute('viewBox','0 0 24 24');
  const xPath=await xRestart.locator('path').getAttribute('d');
  expect(xPath).toBe('M16 5.072A8 8 0 1 1 8 5.072M6.15 7.87L8 5.072L4.65 5.27');
  const restartGeometry=await xRestart.locator('path').evaluate(path=>{const box=path.getBBox();return {x:box.x,y:box.y,width:box.width,height:box.height,length:path.getTotalLength()}});
  expect(restartGeometry.x).toBeLessThanOrEqual(4.1);
  expect(restartGeometry.x+restartGeometry.width).toBeGreaterThanOrEqual(19.9);
  expect(restartGeometry.y+restartGeometry.height).toBeGreaterThanOrEqual(19.9);
  expect(restartGeometry.length).toBeGreaterThan(43);
  await expect(xRestart).toHaveCSS('fill','none');
  expect(await xRestart.evaluate(element=>getComputedStyle(element).stroke)).not.toBe('none');

  const platinumContext=await browser.newContext({ serviceWorkers:'block' });
  try{
    await blockExternalTraffic(platinumContext, baseURL);
    await seedCompletedProfile(platinumContext, 'blissos', 'light');
    const platinumPage=await platinumContext.newPage();
    await platinumPage.goto(baseURL + '/', { waitUntil:'domcontentloaded' });
    await expect(platinumPage.locator('#systemLogin')).toHaveAttribute('data-system','blissos');
    const platinumRestart=platinumPage.locator('#systemLoginPlatinumRestart .system-login__restart-icon');
    await expect(platinumRestart).toHaveAttribute('viewBox','0 0 24 24');
    await expect(platinumRestart.locator('path')).toHaveAttribute('d',xPath);
  } finally {
    await platinumContext.close();
  }
});

test('U.5.1-C-R3 Bliss98 taskbar uses the dedicated logo within the established height', async ({ page, context })=>{
  await seedCompletedProfile(context, 'bliss98', 'light');
  await waitForLogin(page, 'bliss98.png');
  await page.locator('#systemLoginEnter98').click();
  await expect(page.locator('#desktop')).toBeVisible({ timeout:6000 });
  const image=page.locator('#startBtn img[data-bliss-identity="bliss98-start"]');
  await expectImageLoaded(image);
  await expect(image).toHaveAttribute('src', './assets/branding/logos/blisstaskbar.png');
  await expect(image).toHaveCSS('width','26px');
  const desktopMetrics=await page.evaluate(()=>({ taskbar:parseFloat(getComputedStyle(document.querySelector('#taskbar')).height), logoWidth:parseFloat(getComputedStyle(document.querySelector('#startBtn img')).width), logoHeight:parseFloat(getComputedStyle(document.querySelector('#startBtn img')).height) }));
  expect(desktopMetrics.taskbar).toBe(30);
  expect(desktopMetrics.logoWidth).toBe(26);
  expect(desktopMetrics.logoHeight).toBe(20);
  const visibleShare=await page.evaluate(async()=>{const image=document.querySelector('#startBtn img');const bitmap=await createImageBitmap(await (await fetch(image.currentSrc)).blob());const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;let top=canvas.height,bottom=-1;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]){top=Math.min(top,y);bottom=Math.max(bottom,y)}const button=document.querySelector('#startBtn');const style=getComputedStyle(button);const inner=button.getBoundingClientRect().height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);return ((bottom+1-top)/canvas.height*image.getBoundingClientRect().height)/inner});
  expect(visibleShare).toBeGreaterThan(0.77);
  expect(visibleShare).toBeLessThan(0.88);
  await page.screenshot({ path:join(CAPTURE_DIR,'U5.1-C-R3-Bliss98-Taskbar.png'), animations:'disabled' });
  await page.setViewportSize({ width:390, height:844 });
  await expect(image).toHaveCSS('width','26px');
  const mobileMetrics=await page.evaluate(()=>({ taskbar:parseFloat(getComputedStyle(document.querySelector('#taskbar')).height), logoWidth:parseFloat(getComputedStyle(document.querySelector('#startBtn img')).width), logoHeight:parseFloat(getComputedStyle(document.querySelector('#startBtn img')).height) }));
  expect(mobileMetrics.taskbar).toBe(30);
  expect(mobileMetrics.logoWidth).toBe(26);
  expect(mobileMetrics.logoHeight).toBe(20);
  const narrowVisibleShare=await page.evaluate(async()=>{const image=document.querySelector('#startBtn img');const bitmap=await createImageBitmap(await (await fetch(image.currentSrc)).blob());const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;let top=canvas.height,bottom=-1;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]){top=Math.min(top,y);bottom=Math.max(bottom,y)}const button=document.querySelector('#startBtn');const style=getComputedStyle(button);const inner=button.getBoundingClientRect().height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth)-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);return ((bottom+1-top)/canvas.height*image.getBoundingClientRect().height)/inner});
  expect(narrowVisibleShare).toBeGreaterThan(0.75);
  expect(narrowVisibleShare).toBeLessThan(0.9);
});

for(const system of ['bliss98','blissos','blissaqua']){
  test(system + ' startup logo is selected from the saved theme before boot and after reload', async ({ page, context })=>{
    const asset=system === 'bliss98' ? 'bliss98.png' : system === 'blissos' ? 'blissplatinum.png' : 'Bliss X rainbow logo.png';
    await seedCompletedProfile(context, system, 'light');
    await waitForLogin(page, asset);
    await page.reload({ waitUntil:'domcontentloaded' });
    const logo=page.locator('#bootLogo');
    await expect(page.locator('#bootScreen')).toBeVisible();
    await expect(logo).toHaveAttribute('src','./assets/branding/logos/' + asset);
    await expectImageLoaded(logo);
    await expect(page.locator('#systemLogin')).toBeVisible();
  });
}

for(const system of ['bliss98','blissos','blissaqua']){
  test(system + ' login enters the saved system and opens startup apps in the original stack', async ({ page, context })=>{
    await seedCompletedProfile(context, system, 'light');
    await waitForLogin(page);
    const before = await page.evaluate(()=>({
      profile:localStorage.getItem('bliss98_user_profile_v1'),
      preferences:localStorage.getItem('bliss98_os_profiles'),
      history:localStorage.getItem('bliss98_games_play_stats_v1:profile:local-system-login-review'),
    }));
    const entry = system === 'bliss98' ? page.locator('#systemLoginEnter98')
      : system === 'blissos' ? page.locator('#systemLoginProfile') : page.locator('#systemLoginEnterX');
    await page.evaluate(()=>{
      const enter=window.enterBlissDesktop;
      window.__r3DesktopEntryCount=0;
      window.enterBlissDesktop=function(options){
        window.__r3DesktopEntryCount++;
        return enter.call(window, options);
      };
    });
    await entry.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#systemLoginStartup')).toHaveCount(0);
    await expect(page.locator('#desktop')).toBeVisible();
    await entry.evaluate(button=>button.click());
    expect(await page.evaluate(()=>window.__r3DesktopEntryCount)).toBe(1);
    await expect(page.locator('#systemLogin')).toHaveClass(/hidden/);
    await expect(page.locator('#win_mediaplayer')).toBeVisible();
    await expect(page.locator('#win_music')).toBeVisible();
    await expect(page.locator('#windows > #win_mediaplayer')).toHaveCount(1);
    await expect(page.locator('#windows > #win_music')).toHaveCount(1);
    const stack = await page.evaluate(()=>({
      media:Number(getComputedStyle(document.getElementById('win_mediaplayer')).zIndex),
      music:Number(getComputedStyle(document.getElementById('win_music')).zIndex),
      active:document.querySelector('#windows > .window.active')?.id || null,
    }));
    expect(stack.music).toBeGreaterThan(stack.media);
    expect(stack.active).toBe('win_music');
    const after = await page.evaluate(()=>({
      profile:localStorage.getItem('bliss98_user_profile_v1'),
      preferences:localStorage.getItem('bliss98_os_profiles'),
      history:localStorage.getItem('bliss98_games_play_stats_v1:profile:local-system-login-review'),
      user:document.querySelector('#who')?.textContent,
      theme:localStorage.getItem('bliss98_os_theme'),
    }));
    expect(after.profile).toBe(before.profile);
    expect(after.preferences).toBe(before.preferences);
    expect(after.history).toBe(before.history);
    expect(after.user).toBe(PROFILE_NAME);
    expect(after.theme).toBe(system);
  });
}

for(const system of ['blissos','blissaqua']){
  test(system + ' power controls sleep, wake, restart and safe shutdown fallback', async ({ page, context })=>{
    await seedCompletedProfile(context, system, 'dark');
    await waitForLogin(page);
    const prefix = system === 'blissos' ? 'systemLoginPlatinum' : 'systemLoginX';
    await page.locator('#' + prefix + 'Sleep').click();
    const sleep = page.locator('#systemLoginSleepOverlay');
    await expect(sleep).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(sleep).toBeHidden();

    await page.locator('#' + prefix + 'Sleep').click();
    await expect(sleep).toBeVisible();
    await page.mouse.move(60, 60);
    await expect(sleep).toBeHidden();

    const before = await page.evaluate(()=>({
      profile:localStorage.getItem('bliss98_user_profile_v1'),
      preferences:localStorage.getItem('bliss98_os_profiles'),
      theme:localStorage.getItem('bliss98_os_theme'),
    }));
    await page.locator('#' + prefix + 'Restart').click();
    await expect(page.locator('#systemLogin')).toBeVisible({ timeout:8000 });
    await expect(page.locator('#systemLogin')).toHaveAttribute('data-system', system);
    const after = await page.evaluate(()=>({
      profile:localStorage.getItem('bliss98_user_profile_v1'),
      preferences:localStorage.getItem('bliss98_os_profiles'),
      theme:localStorage.getItem('bliss98_os_theme'),
    }));
    expect(after).toEqual(before);

    await page.locator('#' + prefix + 'Shutdown').click();
    await expect(page.locator('#systemLoginShutdownOverlay')).toBeVisible({ timeout:2000 });
    await page.locator('#systemLoginReturn').click();
    await expect(page.locator('#systemLoginShutdownOverlay')).toBeHidden();
    const returnFocus = system === 'blissos' ? page.locator('#systemLoginProfile') : page.locator('#systemLoginEnterX');
    await expect(returnFocus).toBeFocused();
  });
}

test('first visit stays on the Installer and boots with the neutral BLISS identity', async ({ page })=>{
  await page.goto('/', { waitUntil:'domcontentloaded' });
  await expect(page.locator('#bootScreen')).toBeVisible();
  await expect(page.locator('#bootLogo')).toHaveAttribute('src','./assets/shared/icons/bliss.png');
  await expectImageLoaded(page.locator('#bootLogo'));
  await expect(page.locator('#bliss-installer')).toBeVisible();
  await expect(page.locator('#systemLogin')).toHaveClass(/hidden/);
  await expect(page.locator('#desktop')).toHaveClass(/hidden/);
});

test('Bliss X Sleep wakes from touch input in an isolated mobile context', async ({ browser, baseURL })=>{
  const context = await browser.newContext({
    viewport:{ width:390, height:844 },
    isMobile:true,
    hasTouch:true,
    serviceWorkers:'block',
  });
  try{
    await blockExternalTraffic(context, baseURL);
    await seedCompletedProfile(context, 'blissaqua', 'light');
    const page = await context.newPage();
    await page.goto(baseURL + '/');
    await expect(page.locator('#bootScreen')).toHaveClass(/hidden/);
    await expect(page.locator('#systemLogin')).toBeVisible();
    await page.locator('#systemLoginXSleep').tap();
    const overlay = page.locator('#systemLoginSleepOverlay');
    await expect(overlay).toBeVisible();
    await overlay.tap({ position:{ x:120, y:120 } });
    await expect(overlay).toBeHidden();
  } finally {
    await context.close();
  }
});


test('U.5.1-C-R2 startup logos use half-size, equal visible globes for Platinum/X and retain Bliss98 sizing', async ({ browser, baseURL })=>{
  test.setTimeout(60_000);
  const diameters={ light:{}, dark:{} };
  for(const system of ['bliss98','blissos','blissaqua']){
    for(const mode of ['light','dark']){
      const context=await browser.newContext({ viewport:{ width:1280,height:800 }, serviceWorkers:'block' });
      try{
        await blockExternalTraffic(context,baseURL);
        await seedCompletedProfile(context,system,mode);
        const page=await context.newPage();
        await page.goto(baseURL+'/',{ waitUntil:'domcontentloaded' });
        const logo=page.locator('#bootLogo');
        await expect(page.locator('#bootScreen')).toBeVisible();
        await expectImageLoaded(logo);
        const metrics=await logo.evaluate(async image=>{
          const response=await fetch(image.currentSrc);
          const bitmap=await createImageBitmap(await response.blob());
          const canvas=document.createElement('canvas');
          canvas.width=bitmap.width; canvas.height=bitmap.height;
          const context=canvas.getContext('2d',{ willReadFrequently:true });
          context.drawImage(bitmap,0,0);
          const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
          let left=canvas.width, right=-1;
          for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++) if(pixels[(y*canvas.width+x)*4+3]){
            left=Math.min(left,x); right=Math.max(right,x);
          }
          const box=image.getBoundingClientRect();
          return { width:box.width, ratioX:(right+1-left)/canvas.width, visibleWidth:box.width*(right+1-left)/canvas.width };
        });
        expect(await logo.getAttribute('data-startup-system')).toBe(system);
        expect(Math.abs(metrics.width-(system==='bliss98'?360:180))).toBeLessThan(2);
        if(system==='bliss98') expect(Math.abs(metrics.width-360)).toBeLessThan(2);
        else expect(metrics.visibleWidth).toBeGreaterThan(165);
        diameters[mode][system]=metrics.visibleWidth;
        await page.screenshot({ path:join(CAPTURE_DIR,`U5.1-C-R2-Startup-${system}-${mode}.png`), animations:'disabled' });
      } finally { await context.close(); }
    }
  }
  for(const mode of ['light','dark']){
    const platinum=diameters[mode].blissos;
    const blissX=diameters[mode].blissaqua;
    expect(Math.abs(platinum-blissX)/Math.max(platinum,blissX)).toBeLessThan(0.03);
  }
});


for(const system of ['bliss98','blissos','blissaqua']){
  test('U.5.1-C-R3 desktop artwork scale remains theme-scoped for ' + system, async ({ page, context })=>{
    await seedCompletedProfile(context, system, 'light');
    await page.setViewportSize({ width:1280,height:800 });
    await waitForLogin(page);
    const entry=system==='bliss98'?page.locator('#systemLoginEnter98'):system==='blissos'?page.locator('#systemLoginProfile'):page.locator('#systemLoginEnterX');
    await entry.click();
    await expect(page.locator('#desktop')).toBeVisible();
    const measurements=await page.evaluate(async()=>{
      const ids=['mediaplayer','contact','videos'];
      const records=[];
      for(const id of ids){
        const cell=document.querySelector('#iconGrid .icon[data-app-id=\"'+id+'\"]');
        const image=cell?.querySelector('.desktop-icon-art img.pixel');
        if(!cell||!image||!image.complete||!image.naturalWidth) throw new Error('Desktop icon image did not load: '+id);
        const canvas=document.createElement('canvas'); canvas.width=image.naturalWidth; canvas.height=image.naturalHeight;
        const context=canvas.getContext('2d',{willReadFrequently:true}); context.drawImage(image,0,0);
        const pixels=context.getImageData(0,0,canvas.width,canvas.height).data; let minX=canvas.width,minY=canvas.height,maxX=-1,maxY=-1;
        for(let y=0;y<canvas.height;y++) for(let x=0;x<canvas.width;x++) if(pixels[(y*canvas.width+x)*4+3]>8){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
        const rect=image.getBoundingClientRect(), cellRect=cell.getBoundingClientRect();
        const transformedCell={left:cellRect.left,top:cellRect.top,width:cellRect.width,height:cellRect.height};
        const inlineTransform=image.style.transform;
        image.style.transform='none';
        const baseCellRect=cell.getBoundingClientRect();
        const baseCell={left:baseCellRect.left,top:baseCellRect.top,width:baseCellRect.width,height:baseCellRect.height};
        image.style.transform=inlineTransform;
        records.push({id,src:new URL(image.currentSrc).pathname,transform:getComputedStyle(image).transform,imageWidth:rect.width,imageHeight:rect.height,cellWidth:cellRect.width,cellHeight:cellRect.height,transformedCell,baseCell,visibleWidth:rect.width*(maxX-minX+1)/canvas.width,visibleHeight:rect.height*(maxY-minY+1)/canvas.height,alphaWidth:(maxX-minX+1)/canvas.width,alphaHeight:(maxY-minY+1)/canvas.height});
      }
      return {theme:document.body.dataset.theme,style:document.body.dataset.blissosStyle,records};
    });
    expect(measurements.records).toHaveLength(3);
    for(const icon of measurements.records){
      if(system==='blissos'){
        expect(measurements.style).toBe('classic');
        expect(icon.transform).toBe('matrix(1.25, 0, 0, 1.25, 0, 0)');
      } else expect(icon.transform).toBe('none');
      expect(icon.transformedCell.left).toBeCloseTo(icon.baseCell.left,2);
      expect(icon.transformedCell.top).toBeCloseTo(icon.baseCell.top,2);
      expect(icon.transformedCell.width).toBeCloseTo(icon.baseCell.width,2);
      expect(icon.transformedCell.height).toBeCloseTo(icon.baseCell.height,2);
      expect(icon.alphaWidth).toBeGreaterThan(0); expect(icon.alphaHeight).toBeGreaterThan(0);
    }
    if(system==='blissos') await page.screenshot({path:join(CAPTURE_DIR,'U5.1-C-R3-Platinum-Desktop-Icons.png'),animations:'disabled'});
  });
}
