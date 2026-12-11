import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootFlag = process.argv.indexOf('--root');
const root = rootFlag >= 0 ? path.resolve(process.argv[rootFlag + 1] || '') : projectRoot;
const paths = {
  registry: 'assets/js/modules/04-app-content.js',
  i18n: 'assets/js/modules/03-i18n-and-theme.js',
  core: 'assets/js/modules/01-core.js',
  games: 'assets/js/modules/02-games-and-ui.js',
  windows: 'assets/js/modules/06-shell-and-windowing.js',
  ical: 'assets/js/modules/10-ical.js',
};
const files = {};
try{
  for(const [name, relative] of Object.entries(paths)) files[name] = fs.readFileSync(path.join(root, relative), 'utf8');
} catch(error){
  console.error(`Application registry check could not read required source: ${error.message}`);
  process.exit(1);
}

function findBalancedEnd(source, start, open, close){
  let depth = 0;
  let quote = '';
  let lineComment = false;
  let blockComment = false;
  for(let i = start; i < source.length; i += 1){
    const ch = source[i];
    const next = source[i + 1];
    if(lineComment){ if(ch === '\n') lineComment = false; continue; }
    if(blockComment){ if(ch === '*' && next === '/') { blockComment = false; i += 1; } continue; }
    if(quote){
      if(ch === '\\'){ i += 1; continue; }
      if(ch === quote) quote = '';
      continue;
    }
    if(ch === '/' && next === '/') { lineComment = true; i += 1; continue; }
    if(ch === '/' && next === '*') { blockComment = true; i += 1; continue; }
    if(ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if(ch === open) depth += 1;
    else if(ch === close && --depth === 0) return i;
  }
  return -1;
}

function splitTopLevel(source){
  const parts = [];
  let start = 0;
  const stack = [];
  let quote = '';
  let lineComment = false;
  let blockComment = false;
  for(let i = 0; i < source.length; i += 1){
    const ch = source[i];
    const next = source[i + 1];
    if(lineComment){ if(ch === '\n') lineComment = false; continue; }
    if(blockComment){ if(ch === '*' && next === '/') { blockComment = false; i += 1; } continue; }
    if(quote){
      if(ch === '\\'){ i += 1; continue; }
      if(ch === quote) quote = '';
      continue;
    }
    if(ch === '/' && next === '/') { lineComment = true; i += 1; continue; }
    if(ch === '/' && next === '*') { blockComment = true; i += 1; continue; }
    if(ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if(ch === '{' || ch === '[' || ch === '(') stack.push(ch);
    else if(ch === '}' || ch === ']' || ch === ')') stack.pop();
    else if(ch === ',' && stack.length === 0){
      parts.push(source.slice(start, i));
      start = i + 1;
    }
  }
  if(source.slice(start).trim()) parts.push(source.slice(start));
  return parts;
}

function extractArray(source, marker){
  const markerIndex = source.indexOf(marker);
  if(markerIndex < 0) return null;
  const open = source.indexOf('[', markerIndex + marker.length);
  const end = open >= 0 ? findBalancedEnd(source, open, '[', ']') : -1;
  return end < 0 ? null : source.slice(open + 1, end);
}

function extractObject(source, marker){
  const markerIndex = source.indexOf(marker);
  if(markerIndex < 0) return null;
  const open = source.indexOf('{', markerIndex + marker.length);
  const end = open >= 0 ? findBalancedEnd(source, open, '{', '}') : -1;
  return end < 0 ? null : source.slice(open + 1, end);
}

function extractFunction(source, name){
  const match = new RegExp(`function\\s+${name}\\s*\\(`).exec(source);
  if(!match) return '';
  const open = source.indexOf('{', match.index + match[0].length);
  const end = open >= 0 ? findBalancedEnd(source, open, '{', '}') : -1;
  return end < 0 ? '' : source.slice(match.index, end + 1);
}

function firstProperty(row, name){
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = row.match(new RegExp(`(?:^|[,\\s])${escaped}\\s*:\\s*(['"])(.*?)\\1`));
  return match ? match[2] : '';
}

const diagnostics = [];
const registryBody = extractArray(files.registry, 'const APPS =');
if(!registryBody){
  console.error('Could not locate the APPS array in assets/js/modules/04-app-content.js.');
  process.exit(1);
}
const records = splitTopLevel(registryBody)
  .map(row => row.trim())
  .filter(row => row.startsWith('{'))
  .map(row => ({
    row,
    id: firstProperty(row, 'id'),
    titleKey: firstProperty(row, 'titleKey'),
    category: firstProperty(row, 'category'),
  }));
const seen = new Map();
for(const record of records){
  if(!record.id){ diagnostics.push('APPS record is missing a literal id.'); continue; }
  if(seen.has(record.id)){
    const previous = seen.get(record.id);
    diagnostics.push(`ID collision for "${record.id}" between ${previous.category || 'app'} and ${record.category || 'app'} APPS records.`);
  } else seen.set(record.id, record);
}

const i18nBody = extractObject(files.i18n, 'const I18N =');
function extractDictionary(source, language){
  if(!source) return '';
  const match = new RegExp(`(?:^|[,\\s])${language}\\s*:`).exec(source);
  if(!match) return '';
  const open = source.indexOf('{', match.index + match[0].length);
  const end = open >= 0 ? findBalancedEnd(source, open, '{', '}') : -1;
  return end < 0 ? '' : source.slice(open + 1, end);
}
const englishDictionary = extractDictionary(i18nBody, 'en');
const portugueseDictionary = extractDictionary(i18nBody, 'pt');
const hasKey = (dictionary, key)=>new RegExp(`['"]${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]\\s*:`).test(dictionary);
const contentBody = extractObject(files.registry, 'const CONTENT =');
const contentKeys = new Set((contentBody || '').split(/\r?\n/).map(line => line.match(/^\s*([a-z][\w-]*)\s*:/)?.[1]).filter(Boolean));
const moduleSource = Object.values(files).join('\n');
const declaredFunction = name => new RegExp(`(?:function\\s+${name}\\s*\\(|(?:const|let|var)\\s+${name}\\s*=)`).test(moduleSource);
const appRecords = records.filter(record => record.category !== 'game');
const assetReferences = new Set();

function checkLocalAsset(rawPath, appId){
  const clean = rawPath.split(/[?#]/, 1)[0];
  let decoded = clean;
  try{ decoded = decodeURIComponent(clean); } catch {}
  const absolute = path.resolve(root, decoded.replace(/^\.\//, ''));
  const relative = path.relative(root, absolute);
  if(relative.startsWith('..') || path.isAbsolute(relative)){
    diagnostics.push(`App "${appId}": icon path escapes the project root (${rawPath}).`);
    return;
  }
  assetReferences.add(relative);
  if(!fs.existsSync(absolute)) diagnostics.push(`App "${appId}": missing local icon asset ${relative}.`);
}

for(const app of appRecords){
  if(!app.titleKey) diagnostics.push(`App "${app.id || '(unknown)'}": missing literal titleKey.`);
  else {
    if(!hasKey(englishDictionary, app.titleKey)) diagnostics.push(`App "${app.id}": titleKey "${app.titleKey}" is missing from English translations.`);
    if(!hasKey(portugueseDictionary, app.titleKey)) diagnostics.push(`App "${app.id}": titleKey "${app.titleKey}" is missing from Portuguese translations.`);
  }

  const iconMatch = app.row.match(/\biconFile\s*:\s*(?:'([^']+)'|"([^"]+)"|([A-Za-z_$][\w$]*)|\(\)\s*=>\s*\{([\s\S]*?)\})/);
  if(!iconMatch){
    diagnostics.push(`App "${app.id}": no statically recognizable iconFile path or resolver.`);
  } else {
    const directPath = iconMatch[1] || iconMatch[2];
    const resolverName = iconMatch[3];
    const resolverBody = iconMatch[4] || '';
    if(directPath){
      if(directPath.startsWith('./assets/')) checkLocalAsset(directPath, app.id);
      else if(!directPath.startsWith('<svg')) diagnostics.push(`App "${app.id}": iconFile is not a local asset (${directPath}).`);
    } else {
      if(resolverName && !declaredFunction(resolverName)) diagnostics.push(`App "${app.id}": icon resolver "${resolverName}" is not declared in source modules.`);
      const expression = resolverBody || app.row;
      const localPaths = [...expression.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)].map(match => match[1]);
      localPaths.forEach(asset => checkLocalAsset(asset, app.id));
      if(!localPaths.length && !resolverName) diagnostics.push(`App "${app.id}": icon resolver contains no verifiable local icon path.`);
      const helperCalls = [...expression.matchAll(/\b(get[A-Z]\w*)\s*\(/g)].map(match => match[1]);
      helperCalls.forEach(name=>{
        if(!declaredFunction(name)) diagnostics.push(`App "${app.id}": referenced icon helper "${name}" is not declared in source modules.`);
      });
      if(resolverName === 'getTrashIconFile'){
        const helper = files.core.match(/function getTrashIconFile\s*\([^)]*\)\s*\{[\s\S]*?\n\}/)?.[0] || '';
        const helperPaths = [...helper.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)].map(match => match[1]);
        if(!helperPaths.length) diagnostics.push(`App "${app.id}": getTrashIconFile has no statically verifiable local asset branches.`);
        helperPaths.forEach(asset=>checkLocalAsset(asset, app.id));
      }
    }
  }

  if(!app.id) continue;
  const isTrash = app.id === 'trash';
  const isICal = app.id === 'ical';
  if(!contentKeys.has(app.id)) diagnostics.push(`App "${app.id}": no CONTENT renderer key is declared.`);
  if(isTrash && !/if\(appId === 'trash'\)[\s\S]*?openSeekerSection\('trash'/.test(files.windows)){
    diagnostics.push('App "trash": expected Trash → Seeker opening route was not found.');
  }
  if(isICal && !declaredFunction('renderICalApp')) diagnostics.push('App "ical": CONTENT renderer refers to missing renderICalApp resolver.');
  if(app.id === 'settings'){
    const themedIconResolver = extractFunction(files.core, 'getThemedIconHtml');
    if(!/item\s*&&\s*item\.id\s*===\s*'settings'/.test(themedIconResolver)){
      diagnostics.push('App "settings": theme-specific icon selection is not present in getThemedIconHtml.');
    }
    [...themedIconResolver.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)].forEach(match=>checkLocalAsset(match[1], app.id));
  }
}

if(!/function\s+openApp\s*\([^)]*\)[\s\S]*?APPS\.find\(a\s*=>\s*a\.id\s*===\s*appId\)/.test(files.windows)){
  diagnostics.push('No static APPS-backed openApp(appId) route was found in the window manager.');
}
if(!/CONTENT\[appId\]\s*\?\s*CONTENT\[appId\]\(\)/.test(files.windows)){
  diagnostics.push('Window creation does not statically resolve app content through CONTENT[appId].');
}
if(appRecords.some(app=>app.id === 'ical') && !/function\s+getICalDynamicIconHtml\s*\(/.test(files.ical)){
  diagnostics.push('App "ical": dynamic calendar icon renderer getICalDynamicIconHtml was not found.');
} else if(appRecords.some(app=>app.id === 'ical')){
  const dynamicIconResolver = extractFunction(files.ical, 'getICalDynamicIconHtml');
  const dynamicIconPaths = [...dynamicIconResolver.matchAll(/['"](\.\/assets\/[^'"]+)['"]/g)].map(match=>match[1]);
  if(!dynamicIconPaths.length) diagnostics.push('App "ical": dynamic icon has no statically verifiable local asset.');
  dynamicIconPaths.forEach(asset=>checkLocalAsset(asset, 'ical'));
}

if(diagnostics.length){
  diagnostics.forEach(message=>console.error(message));
  process.exitCode = 1;
} else {
  console.log(`Application registry checks passed (${appRecords.length} non-game records, ${assetReferences.size} verified local icon paths, unique IDs including game records, EN/PT title keys, content/open routes; source-only).`);
}
