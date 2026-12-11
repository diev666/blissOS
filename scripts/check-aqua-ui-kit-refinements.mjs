import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const css = read('assets/themes/aqua/css/aqua-ui-kit.css');
const moduleSource = read('assets/js/modules/11-aqua-ui-kit.js');
const gallery = read('dev/aqua-ui-gallery.html');
const index = read('index.html');

function balancedCss(source){
  const stack = [];
  let quote = '';
  let escaped = false;
  let comment = false;
  for(let i = 0; i < source.length; i++){
    const char = source[i];
    const next = source[i + 1];
    if(comment){
      if(char === '*' && next === '/') { comment = false; i++; }
      continue;
    }
    if(quote){
      if(escaped) escaped = false;
      else if(char === '\\') escaped = true;
      else if(char === quote) quote = '';
      continue;
    }
    if(char === '/' && next === '*') { comment = true; i++; continue; }
    if(char === '"' || char === "'") { quote = char; continue; }
    if(char === '{' || char === '(' || char === '[') stack.push(char);
    if(char === '}' || char === ')' || char === ']'){
      const open = stack.pop();
      assert.equal(open, ({ '}':'{', ')':'(', ']':'[' })[char], `Unbalanced CSS delimiter ${char} at ${i}`);
    }
  }
  assert.equal(comment, false, 'CSS comment must close');
  assert.equal(quote, '', 'CSS string must close');
  assert.equal(stack.length, 0, 'CSS block/function delimiters must close');
}

balancedCss(css);

const lightComboSelector = /body\[data-theme="blissos"\]\[data-blissos-style="aqua"\]:not\(\[data-blissos-mode="dark"\]\) \.aqua-ui-combo-box \.combo-options button:is\(:hover,:focus-visible\)\s*\{\s*background: linear-gradient\(180deg, #77b6ed 0%, #317fd1 100%\);/;
const darkComboSelector = /body\[data-theme="blissos"\]\[data-blissos-style="aqua"\]\[data-blissos-mode="dark"\] \.aqua-ui-combo-box \.combo-options button:is\(:hover,:focus-visible\)\s*\{\s*background: linear-gradient\(180deg, #a3c6e2 0%, #7aa7ca 45%, #4c81ac 50%, #85b1d2 100%\);/;
assert.match(css, lightComboSelector, 'Light Combo Box must use the approved B.3.1 highlight');
assert.match(css, darkComboSelector, 'Dark Combo Box highlight must remain approved');
const comboStart = css.indexOf('/* Combo Box');
const comboEnd = css.indexOf('/* Number Input', comboStart);
assert.ok(comboStart >= 0 && comboEnd > comboStart, 'Combo Box CSS section must be present');
const comboCss = css.slice(comboStart, comboEnd);
assert.equal(comboCss.split('linear-gradient(180deg, #77b6ed 0%, #317fd1 100%)').length - 1, 1, 'New Combo Box gradient must occur once in the Combo Box section (Light only)');

assert.doesNotMatch(css, /\.aqua-ui-back-forward:hover button\b|\.aqua-ui-back-forward:active(?:\s+button)?\b/, 'Back/Forward states must not be applied from the shared container');
assert.match(css, /\.aqua-ui-back-forward > button[^,{]*:hover/);
assert.match(css, /\.aqua-ui-back-forward > button[^,{]*:active/);
assert.match(css, /\.aqua-ui-back-forward > button:is\(:disabled,\[aria-disabled="true"\]\)/);
assert.match(moduleSource, /\.aqua-ui-breadcrumbs > button/);
assert.match(moduleSource, /\.aqua-ui-segmented, \.aqua-ui-tabs, \.aqua-ui-breadcrumbs/);

assert.match(moduleSource, /setInputModality\(event\.currentTarget, 'pointer'\)/);
assert.match(moduleSource, /setInputModality\(event\.currentTarget, 'keyboard'\)/);
assert.match(moduleSource, /function shouldSetKeyboardModality/);
assert.match(css, /data-aqua-input-modality="pointer"[\s\S]*?outline: none !important/);
assert.match(css, /:focus-visible/);
assert.match(css, /body\[data-theme="blissos"\]\[data-blissos-style="aqua"\]:not\(\[data-blissos-mode="dark"\]\) \.aqua-ui-volume:focus-visible/);
assert.match(css, /body\[data-theme="blissos"\]\[data-blissos-style="aqua"\]\[data-blissos-mode="dark"\] \.aqua-ui-volume:focus-visible/);
assert.doesNotMatch(css, /\.aqua-ui-volume[^{}]*:focus-within/, 'Volume Slider focus ring must not appear for pointer focus in Light or Dark Aqua');
assert.equal((css.match(/\.aqua-ui-checkbox \{\s*appearance:/g) || []).length, 2);
assert.equal((css.match(/\.aqua-ui-radio \{\s*appearance:/g) || []).length, 2);
assert.equal((css.match(/vertical-align: middle;/g) || []).length, 4);

assert.match(css, /--aqua-ui-slider-directional-thumb-shape:\s*polygon\(0 0,100% 0,100% 65%,50% 100%,0 65%\)/);
assert.ok((css.match(/clip-path: var\(--aqua-ui-slider-directional-thumb-shape\)/g) || []).length >= 8, 'Directional and Tick Marks must share the approved thumb geometry');
assert.match(css, /\.aqua-ui-slider-tick-marks\s*\{[\s\S]*?grid-template-columns: repeat\(5,minmax\(0,1fr\)\)/);
assert.match(css, /\.aqua-ui-slider-tick-marks > span\s*\{[\s\S]*?width: 1px;[\s\S]*?height: 4px/);
const marks = gallery.match(/class="aqua-ui-slider-tick-marks"[^>]*>(.*?)<\/div>/)?.[1] || '';
assert.equal((marks.match(/<span><\/span>/g) || []).length, 5, 'Gallery Tick Marks sample must contain five aligned marks');

assert.match(index, /bliss98\.bundle\.js\?v=20261211-b5-7-alignment-link-contrast-r2/);
assert.match(gallery, /aqua-ui-kit\.css\?v=20261210-b5-6-shared-refinements-r1/);

console.log('Aqua UI Kit refinement source checks passed (CSS structure, Light/Dark Combo Box, Back/Forward, modality, Breadcrumbs, checkbox/radio, Tick Marks and cache references).');
