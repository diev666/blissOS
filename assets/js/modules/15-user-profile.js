const DEFAULT_PROFILE_PICTURE_PRESENTATION = Object.freeze({
  fit:'cover', scale:1, position:'50% 50%', offsetX:0, offsetY:0,
});

function profilePicture(id, name, asset, presentation={}){
  return Object.freeze({
    id,
    name,
    asset,
    presentation:Object.freeze({ ...DEFAULT_PROFILE_PICTURE_PRESENTATION, ...presentation }),
  });
}

const PROFILE_PICTURE_REGISTRY = Object.freeze([
  profilePicture('eight-ball', '8 Ball', './assets/shared/Profile Pictures/8ball.png', { fit:'contain', scale:1.364, offsetX:-.68, offsetY:.92 }),
  profilePicture('angry', 'Angry', './assets/shared/Profile Pictures/angry.jpg'),
  profilePicture('buddha', 'Buddha', './assets/shared/Profile Pictures/buddha.jpg'),
  profilePicture('cd', 'CD', './assets/shared/Profile Pictures/cd.png', { fit:'contain', scale:.935, offsetX:.03, offsetY:.06 }),
  profilePicture('doggo', 'Doggo', './assets/shared/Profile Pictures/doggo.jpg'),
  profilePicture('eye', 'Eye', './assets/shared/Profile Pictures/eye.png', { fit:'contain', scale:.994, offsetX:-.27, offsetY:.36 }),
  profilePicture('green-guy', 'Green Guy', './assets/shared/Profile Pictures/green guy.jpg'),
  profilePicture('grim-reaper', 'Grim Reaper', './assets/shared/Profile Pictures/grimreapper.png', { fit:'contain', scale:.82 }),
  profilePicture('kmenu-happy', 'K Menu Happy', './assets/shared/Profile Pictures/kmenu-happy.png', { fit:'contain', scale:.827, offsetX:.32, offsetY:.6 }),
  profilePicture('kpf', 'KPF', './assets/shared/Profile Pictures/kpf.png', { fit:'contain', scale:.905, offsetX:.3, offsetY:1.37 }),
  profilePicture('ksmiletris', 'K Smiletris', './assets/shared/Profile Pictures/ksmiletris.png', { fit:'contain', scale:.833, offsetX:.33 }),
  profilePicture('lego', 'Lego', './assets/shared/Profile Pictures/lego.jpg'),
  profilePicture('linux', 'Linux', './assets/shared/Profile Pictures/linux.jpg'),
  profilePicture('little-eyes', 'Little Eyes', './assets/shared/Profile Pictures/little eyes.jpg'),
  profilePicture('marble', 'Marble', './assets/shared/Profile Pictures/marble.jpg'),
  profilePicture('mcloving', 'McLoving', './assets/shared/Profile Pictures/mcloving.jpg'),
  profilePicture('sky', 'Sky', './assets/shared/Profile Pictures/sky.jpg'),
  profilePicture('spoon', 'Spoon', './assets/shared/Profile Pictures/spoon.jpg'),
  profilePicture('turtle', 'Turtle', './assets/shared/Profile Pictures/turtle.jpg'),
  profilePicture('vinyl', 'Vinyl', './assets/shared/Profile Pictures/vinyl.png', { fit:'contain', scale:1.071, offsetX:.53, offsetY:-.5 }),
]);

const USER_PROFILE_STORAGE_KEY = 'bliss98_user_profile_v1';
const INVALID_USER_PROFILE_BACKUP_KEY = 'bliss98_user_profile_invalid_backup_v1';
const USER_PROFILE_SCHEMA_VERSION = 1;
let userProfilePersistenceBlocked = false;

function cloneUserProfile(profile){
  return {
    version: USER_PROFILE_SCHEMA_VERSION,
    id: profile.id,
    displayName: profile.displayName,
    profilePictureId: profile.profilePictureId,
    installationComplete: profile.installationComplete,
  };
}

function isSafeProfileText(value, maxLength){
  return typeof value === 'string'
    && value.length <= maxLength
    && !/[\u0000-\u001f\u007f]/.test(value);
}

function normalizeProfileName(value, fallback=''){
  if(typeof value !== 'string') return fallback;
  const name = value.trim();
  return isSafeProfileText(name, 256) ? name : fallback;
}

function normalizeProfilePictureId(value){
  return typeof value === 'string' && value.trim().length > 0 && isSafeProfileText(value, 160)
    ? value
    : null;
}

function createLocalProfileId(){
  try{
    if(typeof crypto?.randomUUID === 'function') return `local-${crypto.randomUUID()}`;
    if(typeof crypto?.getRandomValues === 'function'){
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
      return `local-${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    }
  } catch {}
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function isValidLocalProfileId(value){
  return isSafeProfileText(value, 160) && value.trim().length > 0;
}

function normalizeStoredUserProfile(value, legacyName=''){
  if(!value || typeof value !== 'object' || Array.isArray(value) || value.version !== USER_PROFILE_SCHEMA_VERSION) return null;
  const id = isValidLocalProfileId(value.id) ? value.id : createLocalProfileId();
  const displayName = normalizeProfileName(value.displayName, normalizeProfileName(legacyName));
  const profilePictureId = normalizeProfilePictureId(value.profilePictureId);
  const installationComplete = typeof value.installationComplete === 'boolean' ? value.installationComplete : false;
  return { version: USER_PROFILE_SCHEMA_VERSION, id, displayName, profilePictureId, installationComplete };
}

function readLegacyProfileName(){
  try{ return normalizeProfileName(safeStorage.getItem('bliss98_user')); } catch { return ''; }
}

function persistUserProfile(profile){
  if(userProfilePersistenceBlocked) return false;
  try{
    safeStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(cloneUserProfile(profile)));
    return true;
  } catch {
    return false;
  }
}

function persistCompletedUserProfile(profile){
  if(userProfilePersistenceBlocked) return false;
  let previousRaw = null;
  let previousRead = false;
  try{
    previousRaw = window.localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    previousRead = true;
    const serialized = JSON.stringify(cloneUserProfile(profile));
    window.localStorage.setItem(USER_PROFILE_STORAGE_KEY, serialized);
    if(window.localStorage.getItem(USER_PROFILE_STORAGE_KEY) !== serialized) throw new Error('Profile persistence could not be verified.');
    return true;
  } catch {
    if(previousRead){
      try{
        if(previousRaw === null) window.localStorage.removeItem(USER_PROFILE_STORAGE_KEY);
        else window.localStorage.setItem(USER_PROFILE_STORAGE_KEY, previousRaw);
      } catch {}
    }
    return false;
  }
}

function applyUserProfileToRuntime(profile){
  const next = cloneUserProfile(profile);
  state.userProfile = next;
  state.user = next.displayName || null;
  const identity = document.getElementById('who');
  if(identity) identity.textContent = next.displayName;
  document.querySelectorAll('[data-user-profile-name]').forEach(label=>{
    label.textContent = next.displayName || (typeof t === 'function' ? t('settings.general.guest') : 'Guest');
  });
  return cloneUserProfile(next);
}

function initializeUserProfile(){
  let raw = null;
  let stored = null;
  try{
    raw = safeStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if(raw !== null) stored = JSON.parse(raw);
  } catch {}

  if(stored && typeof stored === 'object' && !Array.isArray(stored)
    && Number.isInteger(stored.version) && stored.version > USER_PROFILE_SCHEMA_VERSION){
    // A newer schema may contain fields this runtime cannot safely rewrite.
    userProfilePersistenceBlocked = true;
    const legacyName = readLegacyProfileName();
    const profile = {
      version: USER_PROFILE_SCHEMA_VERSION,
      id: isValidLocalProfileId(stored.id) ? stored.id : createLocalProfileId(),
      displayName: normalizeProfileName(stored.displayName, legacyName),
      profilePictureId: normalizeProfilePictureId(stored.profilePictureId),
      installationComplete: typeof stored.installationComplete === 'boolean' ? stored.installationComplete : false,
    };
    return applyUserProfileToRuntime(profile);
  }

  userProfilePersistenceBlocked = false;
  const legacyName = readLegacyProfileName();
  const normalized = normalizeStoredUserProfile(stored, legacyName);
  const profile = normalized || {
    version: USER_PROFILE_SCHEMA_VERSION,
    id: createLocalProfileId(),
    displayName: legacyName,
    profilePictureId: null,
    installationComplete: false,
  };
  if(raw !== null && !normalized && stored === null){
    try{
      if(safeStorage.getItem(INVALID_USER_PROFILE_BACKUP_KEY) === null){
        safeStorage.setItem(INVALID_USER_PROFILE_BACKUP_KEY, raw);
      }
      if(safeStorage.getItem(INVALID_USER_PROFILE_BACKUP_KEY) !== raw) userProfilePersistenceBlocked = true;
    } catch {
      userProfilePersistenceBlocked = true;
    }
  }
  if(raw === null || !normalized || JSON.stringify(stored) !== JSON.stringify(profile)) persistUserProfile(profile);
  const applied = applyUserProfileToRuntime(profile);
  if(!userProfilePersistenceBlocked && typeof getGamesPlayStats === 'function') getGamesPlayStats();
  return applied;
}

function getUserProfile(){
  if(!state.userProfile) return initializeUserProfile();
  return cloneUserProfile(state.userProfile);
}

function updateUserProfile(patch={}){
  const current = getUserProfile();
  const next = cloneUserProfile(current);
  if(Object.prototype.hasOwnProperty.call(patch, 'displayName') && typeof patch.displayName === 'string'){
    next.displayName = normalizeProfileName(patch.displayName, current.displayName);
  }
  if(Object.prototype.hasOwnProperty.call(patch, 'profilePictureId')){
    next.profilePictureId = normalizeProfilePictureId(patch.profilePictureId);
  }
  if(!persistUserProfile(next)) return cloneUserProfile(current);
  return applyUserProfileToRuntime(next);
}

function completeUserInstallation(patch={}){
  const current = getUserProfile();
  const next = cloneUserProfile(current);
  if(Object.prototype.hasOwnProperty.call(patch, 'displayName') && typeof patch.displayName === 'string'){
    next.displayName = normalizeProfileName(patch.displayName, current.displayName);
  }
  if(Object.prototype.hasOwnProperty.call(patch, 'profilePictureId')){
    next.profilePictureId = normalizeProfilePictureId(patch.profilePictureId);
  }
  next.installationComplete = true;
  if(!persistCompletedUserProfile(next)) return cloneUserProfile(current);
  return applyUserProfileToRuntime(next);
}

function clearUserProfileDisplayName(){
  const current = getUserProfile();
  const next = cloneUserProfile(current);
  next.displayName = '';
  if(!persistUserProfile(next)) return cloneUserProfile(current);
  try{ safeStorage.removeItem('bliss98_user'); } catch {}
  return applyUserProfileToRuntime(next);
}

function listProfilePictures(){
  return PROFILE_PICTURE_REGISTRY.map(picture => ({ ...picture, presentation:{ ...picture.presentation } }));
}

function resolveProfilePicture(id){
  const requested = typeof id === 'string' ? PROFILE_PICTURE_REGISTRY.find(picture => picture.id === id) : null;
  const picture = requested || PROFILE_PICTURE_REGISTRY[0] || null;
  return picture ? { ...picture, presentation:{ ...picture.presentation }, usedFallback: !requested } : null;
}

window.BlissUserProfile = Object.freeze({
  get: getUserProfile,
  update: updateUserProfile,
  completeInstallation: completeUserInstallation,
  clearDisplayName: clearUserProfileDisplayName,
  listPictures: listProfilePictures,
  resolvePicture: resolveProfilePicture,
});
