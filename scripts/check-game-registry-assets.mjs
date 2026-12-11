import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = path.join(root, 'assets/js/modules/04-app-content.js');
const i18nPath = path.join(root, 'assets/js/modules/03-i18n-and-theme.js');
const source = fs.readFileSync(registryPath, 'utf8');
const i18nSource = fs.readFileSync(i18nPath, 'utf8');
const registry = source.match(/const APPS = \[\s*([\s\S]*?)^\s*\];/m);

if(!registry){
  console.error('Could not locate the APPS registry in assets/js/modules/04-app-content.js.');
  process.exitCode = 1;
} else {
  const references = new Map();
  const missingTranslations = [];
  const gameRows = registry[1].split(/\r?\n/).filter(line=>line.includes("category:'game'"));
  const englishStart = i18nSource.indexOf('        en: {');
  const portugueseStart = i18nSource.indexOf('        pt: {');
  const englishDictionary = englishStart >= 0 && portugueseStart > englishStart
    ? i18nSource.slice(englishStart, portugueseStart)
    : '';
  const portugueseDictionary = portugueseStart >= 0 ? i18nSource.slice(portugueseStart) : '';
  gameRows.forEach((row, index)=>{
    const keys = [...row.matchAll(/\b(?:titleKey|creditsKey|touchControlsKey|labelKey)\s*:\s*'([^']+)'/g)].map(item=>item[1]);
    keys.forEach(key=>{
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const keyPattern = new RegExp(`['"]${escapedKey}['"]\\s*:`);
      if(!keyPattern.test(englishDictionary)) missingTranslations.push(`Missing English game translation on APPS row ${index + 1}: ${key}`);
      if(!keyPattern.test(portugueseDictionary)) missingTranslations.push(`Missing Portuguese game translation on APPS row ${index + 1}: ${key}`);
    });
  });
  const assetPattern = /['"](\.\/assets\/[^'"]+)['"]/g;
  let match;
  while((match = assetPattern.exec(registry[1]))){
    const originalPath = match[1].split(/[?#]/, 1)[0];
    let decodedPath;
    try{ decodedPath = decodeURIComponent(originalPath); }
    catch{ decodedPath = originalPath; }
    const absolutePath = path.resolve(root, decodedPath.replace(/^\.\//, ''));
    const relativePath = path.relative(root, absolutePath);
    if(relativePath.startsWith('..') || path.isAbsolute(relativePath)) continue;
    const registryBodyOffset = registry.index + registry[0].indexOf(registry[1]);
    const line = source.slice(0, registryBodyOffset + match.index).split('\n').length;
    references.set(`${relativePath}:${line}`, { relativePath, line });
  }

  const missing = [...references.values()].filter(({ relativePath })=>!fs.existsSync(path.join(root, relativePath)));
  if(missingTranslations.length){
    missingTranslations.forEach(message=>console.error(message));
    process.exitCode = 1;
  }
  if(missing.length){
    missing.forEach(({ relativePath, line })=>console.error(`Missing catalog asset at registry line ${line}: ${relativePath}`));
    process.exitCode = 1;
  } else {
    if(!process.exitCode) console.log(`Game registry checks passed (${gameRows.length} game entries, ${references.size} local asset references, both translation dictionaries; no network requests made).`);
  }
}
