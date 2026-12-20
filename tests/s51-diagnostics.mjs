import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const targetTitles = new Set([
  'all seven modules use existing Platinum settings, wallpaper, display and Settings flows in Light/Dark',
  'Platinum Settings controls Control Strip size and opacity while Bliss X keeps its Dock settings',
  'Monitor Colors preserves selected preferences while runtime stays at Millions of Colors',
  'sound master volume and Music controls preserve the player session',
  'Bliss X Game Center states remain intact and iCal Leather controls follow the same depth pattern',
  'Poetry icons and Media Player session survive live system theme changes',
]);

const selectors = [
  '#platinumControlStrip', '#pcsModulePanel', '[data-pcs-module]', '[data-pcs-depth="gray4"]',
  '[data-pcs-volume="master"]', '#settingsDockSize', '#settingsDockOpacity',
  '#blissosMenubar', '#blissosDock', '#startMenu', '#win_ical', '#win_games',
  '#win_mediaplayer', '#win_poetry', '#desktopArea .icon[data-app-id="ical"]',
  '#desktopArea .icon[data-app-id="poetry"]', '#win_mediaplayer .mp-right-tools',
];

export function installS51Diagnostics(test) {
  const eventsByPage = new WeakMap();

  test.beforeEach(async ({ page }, testInfo) => {
    if(!targetTitles.has(testInfo.title)) return;
    const events = { console:[], pageErrors:[], requestFailures:[] };
    eventsByPage.set(page, events);
    page.on('console', message => {
      if(message.type() === 'error' && events.console.length < 80) events.console.push(message.text());
    });
    page.on('pageerror', error => {
      if(events.pageErrors.length < 80) events.pageErrors.push(String(error.stack || error));
    });
    page.on('requestfailed', request => {
      if(events.requestFailures.length < 80) events.requestFailures.push({
        url:request.url(), failure:request.failure()?.errorText || 'unknown',
      });
    });
  });

  test.afterEach(async ({ page }, testInfo) => {
    if(!targetTitles.has(testInfo.title)) return;
    const events = eventsByPage.get(page) || { console:[], pageErrors:[], requestFailures:[] };
    let dom = null;
    let snapshotError = null;
    try {
      dom = await page.evaluate(targetSelectors => {
        const describe = element => {
          const rect = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const hitStack = rect.width && rect.height
            ? document.elementsFromPoint(x, y).slice(0, 6).map(node => ({
                tag:node.tagName, id:node.id || '', className:typeof node.className === 'string' ? node.className : '',
                pcsModule:node.getAttribute('data-pcs-module'), pcsDepth:node.getAttribute('data-pcs-depth'),
                appId:node.getAttribute('data-app-id'),
              }))
            : [];
          return {
            tag:element.tagName, id:element.id || '', className:typeof element.className === 'string' ? element.className : '',
            visible:!!(rect.width && rect.height && style.display !== 'none' && style.visibility !== 'hidden'),
            rect:{ x:rect.x, y:rect.y, width:rect.width, height:rect.height },
            disabled:!!element.disabled, hidden:!!element.hidden,
            ariaExpanded:element.getAttribute('aria-expanded'),
            ariaChecked:element.getAttribute('aria-checked'),
            dataset:{ module:element.dataset.pcsModule || '', depth:element.dataset.pcsDepth || '', action:element.dataset.pcsAction || '' },
            computed:{ display:style.display, visibility:style.visibility, opacity:style.opacity,
              pointerEvents:style.pointerEvents, transform:style.transform, transition:style.transition },
            hitStack,
          };
        };
        const targets = {};
        for(const selector of targetSelectors){
          try { targets[selector] = [...document.querySelectorAll(selector)].slice(0, 16).map(describe); }
          catch(error) { targets[selector] = { selectorError:String(error) }; }
        }
        const animations = document.getAnimations().filter(animation =>
          animation.playState === 'running' || animation.playState === 'pending'
        ).slice(0, 80).map(animation => {
          const target = animation.effect?.target;
          return { playState:animation.playState, currentTime:animation.currentTime,
            target:target ? `${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ''}.${typeof target.className === 'string' ? target.className.trim().replaceAll(' ', '.') : ''}` : null };
        });
        const active = document.activeElement;
        return {
          url:location.href, readyState:document.readyState,
          viewport:{ width:innerWidth, height:innerHeight },
          body:{ theme:document.body?.dataset.theme, style:document.body?.dataset.blissosStyle,
            mode:document.body?.dataset.blissosMode, language:document.documentElement.lang },
          activeElement:active ? { tag:active.tagName, id:active.id || '', className:typeof active.className === 'string' ? active.className : '' } : null,
          pendingAnimations:animations, targets,
        };
      }, selectors);
    } catch(error) {
      snapshotError = String(error.stack || error);
    }

    const evidence = {
      title:testInfo.title, status:testInfo.status, expectedStatus:testInfo.expectedStatus,
      lastStep:page.__s51DiagnosticStep || null,
      error:testInfo.error ? { message:testInfo.error.message, stack:testInfo.error.stack } : null,
      durationMs:testInfo.duration, snapshotError, dom, events,
    };
    try {
      const path = testInfo.outputPath('s51-diagnostics.json');
      await mkdir(dirname(path), { recursive:true });
      await writeFile(path, JSON.stringify(evidence, null, 2));
      await testInfo.attach('s51-diagnostics', { path, contentType:'application/json' });
    } catch {}
  });
}

export function markS51DiagnosticStep(page, step) {
  page.__s51DiagnosticStep = step;
}
