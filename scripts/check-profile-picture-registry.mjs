import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modulePath = path.join(root, 'assets/js/modules/15-user-profile.js');
const pictureDirectory = path.join(root, 'assets/shared/Profile Pictures');
const source = fs.readFileSync(modulePath, 'utf8');
const start = source.indexOf('const PROFILE_PICTURE_REGISTRY = Object.freeze([');
const end = source.indexOf('\n]);', start);
if(start < 0 || end < 0){
  console.error('Profile picture registry could not be located in 15-user-profile.js.');
  process.exit(1);
}

const registrySource = source.slice(start, end);
if(/\b(?:fetch|XMLHttpRequest|WebSocket)\b|\breaddir(?:Sync)?\s*\(/.test(source)){
  console.error('Profile runtime must not use network APIs or enumerate the asset directory.');
  process.exit(1);
}
const entryPattern = /profilePicture\('([^']+)',\s*'([^']+)',\s*'([^']+)'(?:,\s*\{([^}]*)\})?\)/g;
const entries = Array.from(registrySource.matchAll(entryPattern), match => ({
  id: match[1],
  name: match[2],
  asset: match[3],
  presentation: match[4] || '',
}));
const entryCount = (registrySource.match(/profilePicture\(/g) || []).length;
const errors = [];
if(!entries.length || entries.length !== entryCount){
  errors.push(`Registry entries parsed ${entries.length}/${entryCount}; check the static registry syntax.`);
}

const ids = new Set();
const assetNames = new Set();
for(const entry of entries){
  if(ids.has(entry.id)) errors.push(`Duplicate profile picture ID: ${entry.id}`);
  ids.add(entry.id);
  if(!entry.name.trim()) errors.push(`Missing display name for profile picture ${entry.id}.`);
  const fit = /\bfit:'(cover|contain)'/.exec(entry.presentation)?.[1] || 'cover';
  const scaleMatch = /\bscale:([0-9.]+)/.exec(entry.presentation);
  const scale = scaleMatch ? Number(scaleMatch[1]) : 1;
  const positionMatch = /\bposition:'([^']+)'/.exec(entry.presentation);
  if(!['cover', 'contain'].includes(fit)) errors.push(`${entry.id}: unsupported presentation fit ${fit}.`);
  if(!Number.isFinite(scale) || scale <= 0 || scale > 3) errors.push(`${entry.id}: presentation scale must be a positive number no greater than 3.`);
  if(positionMatch && !/^\d{1,3}%\s+\d{1,3}%$/.test(positionMatch[1])) errors.push(`${entry.id}: presentation position must be two percentages.`);
  const prefix = './assets/shared/Profile Pictures/';
  if(!entry.asset.startsWith(prefix)){
    errors.push(`${entry.id}: asset must use the canonical Profile Pictures directory (${entry.asset}).`);
    continue;
  }
  const fileName = entry.asset.slice(prefix.length);
  if(!fileName || fileName.includes('/') || fileName === '.' || fileName === '..'){
    errors.push(`${entry.id}: expected a direct asset filename, received ${entry.asset}.`);
    continue;
  }
  if(assetNames.has(fileName)) errors.push(`Duplicate profile picture asset path: ${fileName}`);
  assetNames.add(fileName);
  if(!/\.(?:png|jpe?g|webp|gif)$/i.test(fileName)) errors.push(`${entry.id}: unsupported image extension in ${fileName}.`);
}

let actualNames = [];
try{
  actualNames = fs.readdirSync(pictureDirectory, { withFileTypes:true })
    .filter(item => item.isFile() && !item.name.startsWith('._') && item.name !== '.DS_Store')
    .map(item => item.name)
    .filter(name => /\.(?:png|jpe?g|webp|gif)$/i.test(name));
} catch(error){
  errors.push(`Could not read the canonical picture directory: ${error.message}`);
}

const actualSet = new Set(actualNames);
for(const name of assetNames){
  if(!actualSet.has(name)) errors.push(`Registered asset is missing or has different capitalization: ${name}`);
}
for(const name of actualSet){
  if(!assetNames.has(name)) errors.push(`Image is not registered: ${name}`);
}

const order = JSON.parse(fs.readFileSync(path.join(root, 'assets/js/modules/order.json'), 'utf8'));
const profileIndex = order.indexOf('15-user-profile.js');
const initIndex = order.indexOf('07-init.js');
if(profileIndex < 0 || initIndex < 0 || profileIndex >= initIndex){
  errors.push('15-user-profile.js must be loaded before 07-init.js.');
}

if(errors.length){
  console.error('Profile picture registry check failed:');
  errors.forEach(error => console.error(`- ${error}`));
  process.exit(1);
}

console.log(`Profile picture registry OK: ${entries.length} IDs match ${actualNames.length} exact-case local image paths.`);
