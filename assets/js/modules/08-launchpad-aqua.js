const AQUA_LAUNCHPAD_STORAGE_KEY = 'bliss98_aqua_launchpad_v1';
let aquaLaunchpadLayout = null;
let aquaLaunchpadStoredLayout = null;
let aquaLaunchpadPageChanged = false;
let aquaLaunchpadCatalog = [];
let aquaLaunchpadRoot = null;
let aquaLaunchpadPreviousFocus = null;
let aquaLaunchpadCloseTimer = null;
let aquaLaunchpadDrag = null;
let aquaLaunchpadSwipe = null;
let aquaLaunchpadSuppressClickUntil = 0;
let aquaLaunchpadSuppressBackgroundClickUntil = 0;
let aquaLaunchpadFolderClosePointerId = null;
let aquaLaunchpadFolderAnimationId = '';
let aquaLaunchpadFolderPageIndex = 0;
let aquaLaunchpadFolderClosingId = '';
let aquaLaunchpadSuppressClickIds = new Set();
let aquaLaunchpadSuppressClickFolderIds = new Set();
let aquaLaunchpadEdgeTimer = null;
let aquaLaunchpadEdgeDirection = 0;
let aquaLaunchpadFolderLeaveTimer = null;
let aquaLaunchpadEditingFolderId = '';
let aquaLaunchpadFolderCounter = 0;
let aquaLaunchpadDockResizeObserver = null;
let aquaLaunchpadDockMutationObserver = null;

function isAquaLaunchpadThemeActive(){
  return typeof getCurrentOsThemeChoice === 'function' && getCurrentOsThemeChoice() === 'blissaqua';
}

function getAquaLaunchpadText(key){
  const portuguese = state.lang === 'pt';
  const labels = {
    folder: portuguese ? 'Pasta' : 'Folder',
    renameFolder: portuguese ? 'Renomear pasta' : 'Rename folder',
    empty: portuguese ? 'Nenhum app disponível.' : 'No apps available.',
    page: portuguese ? 'Página' : 'Page',
    of: portuguese ? 'de' : 'of',
    previous: portuguese ? 'Anterior' : 'Previous',
    next: portuguese ? 'Próxima' : 'Next',
  };
  return labels[key] || key;
}

function getAquaLaunchpadGameIconFile(id){
  return typeof getRegisteredGameIconFile === 'function' ? getRegisteredGameIconFile(id) : './assets/shared/icons/games.png';
}

function getAquaLaunchpadCatalog(){
  const entries = [];
  const seen = new Set();
  APPS.forEach(app => {
    if(!app || !app.id || app.id === 'trash' || app.category === 'game' || app.launchpad === false || seen.has(app.id)) return;
    const label = getIconLabel(app);
    entries.push({ id:app.id, kind:'app', label, app });
    seen.add(app.id);
  });
  getGamesHubIds().forEach(id => {
    if(!id || seen.has(id)) return;
    entries.push({ id, kind:'game', label:getGameNameForSort(id), iconFile:getAquaLaunchpadGameIconFile(id) });
    seen.add(id);
  });
  const locale = state.lang === 'pt' ? 'pt-BR' : 'en';
  return entries.sort((a, b)=>
    a.label.localeCompare(b.label, locale, { sensitivity:'base', numeric:true }) || a.id.localeCompare(b.id)
  );
}

function getAquaLaunchpadEntryIcon(entry, size=104){
  if(!entry) return iconSVG('game', state.settings.theme);
  const label = escapeHTML(entry.label || entry.id);
  const html = entry.kind === 'app'
    ? getThemedIconHtml(entry.app, label, size)
    : getThemedIconHtml({ icon:'game', id:entry.id, iconFile:entry.iconFile }, label, size);
  return typeof html === 'string' ? html.replace(/<img\b[^>]*>/gi, image=>{
    const withoutDraggable = image.replace(/\sdraggable(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/i, '');
    return withoutDraggable.replace(/\s*\/?\s*>$/, ' draggable="false">');
  }) : html;
}

function getAquaLaunchpadFolderToken(id){
  return `folder:${id}`;
}

function getAquaLaunchpadFolderIdFromToken(token){
  return typeof token === 'string' && token.startsWith('folder:') ? token.slice(7) : '';
}

function readAquaLaunchpadRaw(){
  try{
    const value = safeStorage.getItem(AQUA_LAUNCHPAD_STORAGE_KEY);
    if(!value) return null;
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch { return null; }
}

function normalizeAquaLaunchpadLayout(raw, catalog){
  const catalogIds = new Set(catalog.map(entry => entry.id));
  const defaultOrder = catalog.map(entry => entry.id);
  if(!raw || !Array.isArray(raw.order)){
    return { version:1, order:defaultOrder, folders:[], page:0, openFolderId:'' };
  }

  const folders = [];
  const folderIds = new Set();
  const nestedIds = new Set();
  (Array.isArray(raw.folders) ? raw.folders : []).forEach(folder => {
    if(!folder || typeof folder.id !== 'string' || !folder.id || folderIds.has(folder.id)) return;
    const items = Array.from(new Set((Array.isArray(folder.items) ? folder.items : [])
      .filter(id => typeof id === 'string' && catalogIds.has(id) && !nestedIds.has(id))));
    if(items.length < 1) return;
    items.forEach(id => nestedIds.add(id));
    folderIds.add(folder.id);
    folders.push({
      id:folder.id,
      name:typeof folder.name === 'string' && folder.name.trim() ? folder.name.trim().slice(0, 32) : getAquaLaunchpadText('folder'),
      items,
    });
  });

  const validTokens = new Set(folders.map(folder => getAquaLaunchpadFolderToken(folder.id)));
  const order = [];
  const seenRoot = new Set();
  raw.order.forEach(token => {
    if(typeof token !== 'string') return;
    const folderId = getAquaLaunchpadFolderIdFromToken(token);
    const isValidFolder = folderId && validTokens.has(token);
    if(isValidFolder){
      if(!seenRoot.has(token)){
        order.push(token);
        seenRoot.add(token);
      }
      return;
    }
    if(catalogIds.has(token) && !nestedIds.has(token) && !seenRoot.has(token)){
      order.push(token);
      seenRoot.add(token);
    }
  });

  folders.forEach(folder => {
    const token = getAquaLaunchpadFolderToken(folder.id);
    if(!seenRoot.has(token)){
      order.push(token);
      seenRoot.add(token);
    }
  });

  const additions = catalog.filter(entry => !nestedIds.has(entry.id) && !seenRoot.has(entry.id));
  additions.forEach(entry => {
    order.push(entry.id);
    seenRoot.add(entry.id);
  });

  const validOpenFolderId = folders.some(folder => folder.id === raw.openFolderId) ? raw.openFolderId : '';
  return {
    version:1,
    order,
    folders,
    page:Number.isInteger(raw.page) && raw.page >= 0 ? raw.page : 0,
    openFolderId:validOpenFolderId,
  };
}

function saveAquaLaunchpadLayout(){
  if(!aquaLaunchpadLayout) return;
  try{
    const saved = mergeAquaLaunchpadUnavailable({
      version:1,
      order:aquaLaunchpadLayout.order,
      folders:aquaLaunchpadLayout.folders,
      page:aquaLaunchpadLayout.page,
      openFolderId:aquaLaunchpadLayout.openFolderId || '',
    });
    safeStorage.setItem(AQUA_LAUNCHPAD_STORAGE_KEY, JSON.stringify(saved));
    aquaLaunchpadStoredLayout = saved;
  } catch {}
}

function mergeAquaLaunchpadUnavailable(visible){
  const source = aquaLaunchpadStoredLayout;
  if(!source || !Array.isArray(source.order)) return visible;
  const available = new Set(aquaLaunchpadCatalog.map(entry => entry.id));
  const sourceFolders = Array.isArray(source.folders) ? source.folders : [];
  const visibleFolders = new Map(visible.folders.map(folder => [folder.id, folder]));
  const releasedHidden = [];
  const folders = visible.folders.map(folder => {
    const original = sourceFolders.find(item => item.id === folder.id);
    if(!original) return folder;
    const items = folder.items.slice();
    (original.items || []).forEach((id, index) => {
      if(!available.has(id) && !items.includes(id)) items.splice(Math.min(index, items.length), 0, id);
    });
    return { ...folder, items };
  });
  sourceFolders.forEach(folder => {
    if(!visibleFolders.has(folder.id) && Array.isArray(folder.items) && folder.items.length
      && folder.items.every(id => !available.has(id))) folders.push(folder);
    else if(!visibleFolders.has(folder.id)){
      (folder.items || []).forEach(id => { if(!available.has(id)) releasedHidden.push({ id, folderId:folder.id }); });
    }
  });
  const order = visible.order.slice();
  source.order.forEach((token, index) => {
    const folderId = getAquaLaunchpadFolderIdFromToken(token);
    const hiddenFolder = folderId && folders.some(folder => folder.id === folderId);
    if((hiddenFolder || (!folderId && !available.has(token))) && !order.includes(token)){
      order.splice(Math.min(index, order.length), 0, token);
    }
    if(folderId && !hiddenFolder){
      releasedHidden.filter(item => item.folderId === folderId).forEach(item => {
        if(!order.includes(item.id)) order.splice(Math.min(index, order.length), 0, item.id);
      });
    }
  });
  const hasUnavailable = source.order.some(token =>
    !getAquaLaunchpadFolderIdFromToken(token) && !available.has(token)) || sourceFolders.some(folder =>
    (folder.items || []).some(id => !available.has(id)));
  const page = !aquaLaunchpadPageChanged && hasUnavailable && source.page > visible.page ? source.page : visible.page;
  return { ...visible, order, folders, page };
}

function ensureAquaLaunchpadLayout(){
  aquaLaunchpadCatalog = getAquaLaunchpadCatalog();
  const raw = readAquaLaunchpadRaw();
  aquaLaunchpadStoredLayout = raw;
  aquaLaunchpadPageChanged = false;
  const before = raw ? JSON.stringify(raw) : '';
  aquaLaunchpadLayout = normalizeAquaLaunchpadLayout(raw, aquaLaunchpadCatalog);
  const after = JSON.stringify({
    version:aquaLaunchpadLayout.version,
    order:aquaLaunchpadLayout.order,
    folders:aquaLaunchpadLayout.folders,
    page:aquaLaunchpadLayout.page,
    openFolderId:aquaLaunchpadLayout.openFolderId,
  });
  if(raw && before !== after) saveAquaLaunchpadLayout();
}

function getAquaLaunchpadFolder(id){
  return aquaLaunchpadLayout && aquaLaunchpadLayout.folders.find(folder => folder.id === id) || null;
}

function getAquaLaunchpadEntry(id){
  return aquaLaunchpadCatalog.find(entry => entry.id === id) || null;
}

function getAquaLaunchpadTokenLabel(token){
  const folderId = getAquaLaunchpadFolderIdFromToken(token);
  if(folderId) return getAquaLaunchpadFolder(folderId)?.name || getAquaLaunchpadText('folder');
  return getAquaLaunchpadEntry(token)?.label || token;
}

function hideAquaLaunchpadContextMenu(root=aquaLaunchpadRoot, restoreFocus=false){
  const menu = root?.querySelector('.aqua-launchpad-context-menu');
  if(!menu || menu.hidden) return;
  menu.hidden = true;
  if(restoreFocus) root.querySelector('.aqua-launchpad-panel')?.focus({ preventScroll:true });
}

function showAquaLaunchpadContextMenu(root, x, y){
  const menu = root?.querySelector('.aqua-launchpad-context-menu');
  if(!menu) return;
  menu.hidden = false;
  menu.style.left = '0px';
  menu.style.top = '0px';
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - rect.width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - rect.height - 8))}px`;
  menu.querySelector('[data-lp-context-action]')?.focus({ preventScroll:true });
}

function arrangeAquaLaunchpadIconsAlphabetically(){
  if(!aquaLaunchpadLayout) return;
  const locale = state.lang === 'pt' ? 'pt-BR' : 'en';
  const compare = (a, b)=>getAquaLaunchpadTokenLabel(a).localeCompare(getAquaLaunchpadTokenLabel(b), locale, { sensitivity:'base', numeric:true }) || a.localeCompare(b);
  aquaLaunchpadLayout.order.sort(compare);
  aquaLaunchpadLayout.folders.forEach(folder=>{
    folder.items.sort((a, b)=>{
      const labelA = getAquaLaunchpadEntry(a)?.label || a;
      const labelB = getAquaLaunchpadEntry(b)?.label || b;
      return labelA.localeCompare(labelB, locale, { sensitivity:'base', numeric:true }) || a.localeCompare(b);
    });
  });
  aquaLaunchpadLayout.page = 0;
  aquaLaunchpadPageChanged = true;
  aquaLaunchpadLayout.openFolderId = '';
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad(true);
}

function getAquaLaunchpadColumns(){
  if(window.innerWidth <= 680) return 4;
  if(window.innerWidth <= 1120) return 6;
  return 8;
}

function getAquaLaunchpadLayoutMetrics(){
  const width = window.innerWidth;
  const mobile = width <= 680;
  const tablet = width > 680 && width <= 1120;
  const compactLandscape = window.innerHeight <= 620 && width > window.innerHeight;
  const stage = aquaLaunchpadRoot?.querySelector('[data-lp-stage]');
  const stageRect = stage?.getBoundingClientRect();
  const stageTop = stageRect && stageRect.height ? stageRect.top : 0;
  const stageBottom = stageRect && stageRect.height ? stageRect.bottom : window.innerHeight;
  const pageMain = aquaLaunchpadRoot?.querySelector('.aqua-launchpad-page-main');
  const pageMainStyle = pageMain ? getComputedStyle(pageMain) : null;
  const topPadding = pageMainStyle ? parseFloat(pageMainStyle.paddingTop) || 0 : compactLandscape ? 18 : (mobile ? 34 : tablet ? 40 : 44);
  const bottomPadding = pageMainStyle
    ? parseFloat(pageMainStyle.paddingBottom) || 0
    : compactLandscape ? 82 : mobile ? (parseFloat(getComputedStyle(aquaLaunchpadRoot || document.body).getPropertyValue('--mobile-desktop-bottom-inset')) || 96) + 48 : tablet ? 140 : 148;
  const dock = document.getElementById('blissosDock');
  const dockRect = dock?.getBoundingClientRect();
  const dockStyle = dock ? getComputedStyle(dock) : null;
  const dockVisible = dockRect && dockRect.height > 0 && !dock.hidden && !dock.classList.contains('hidden') && dockStyle?.display !== 'none' && dockStyle?.visibility !== 'hidden';
  const contentBottom = Math.min(stageBottom - bottomPadding, dockVisible ? dockRect.top - 16 : stageBottom - bottomPadding);
  const availableHeight = Math.max(0, Math.floor(contentBottom - (stageTop + topPadding) - 2));

  const existingTile = aquaLaunchpadRoot?.querySelector('.aqua-launchpad-grid-row .aqua-launchpad-tile');
  const measuredTileHeight = existingTile
    ? Array.from(aquaLaunchpadRoot.querySelectorAll('.aqua-launchpad-grid-row .aqua-launchpad-tile'))
      .reduce((maxHeight, tile)=>Math.max(maxHeight, tile.getBoundingClientRect().height || 0), 0)
    : 0;
  const iconSize = compactLandscape ? 44 : mobile ? 68 : tablet ? 88 : 104;
  const labelSize = compactLandscape ? 9 : mobile ? 10 : 12;
  const tileHeight = measuredTileHeight ? Math.ceil(measuredTileHeight) : Math.max(compactLandscape ? 68 : mobile ? 96 : tablet ? 118 : 100, iconSize + (compactLandscape ? 4 : mobile ? 6 : 8) + labelSize * 1.25 + 4);
  const basePageGap = pageMainStyle ? parseFloat(pageMainStyle.getPropertyValue('--lp-page-row-gap')) || (compactLandscape ? 32 : mobile ? 68 : tablet ? 80 : 88) : (compactLandscape ? 32 : mobile ? 68 : tablet ? 80 : 88);
  const baseRowExtraGap = pageMainStyle ? parseFloat(pageMainStyle.getPropertyValue('--lp-grid-row-extra-gap')) || 0 : 0;
  const rowSpacing = basePageGap + baseRowExtraGap;
  const itemRowGap = pageMainStyle ? parseFloat(pageMainStyle.getPropertyValue('--lp-folder-item-row-gap')) || (compactLandscape ? 6 : mobile ? 10 : tablet ? 12 : 14) : (compactLandscape ? 6 : mobile ? 10 : tablet ? 12 : 14);
  const drawerOverhead = pageMainStyle ? parseFloat(pageMainStyle.getPropertyValue('--lp-folder-body-overhead')) || (compactLandscape ? 55 : 69) : (compactLandscape ? 55 : 69);
  return { mobile, tablet, compactLandscape, columns:getAquaLaunchpadColumns(), availableHeight, tileHeight, rowSpacing, itemRowGap, drawerOverhead };
}

function getAquaLaunchpadPageCapacity(metrics=getAquaLaunchpadLayoutMetrics()){
  const baseRows = Math.floor((metrics.availableHeight + metrics.rowSpacing) / (metrics.tileHeight + metrics.rowSpacing));
  const rowsWithFolderRoom = Math.floor((metrics.availableHeight - metrics.drawerOverhead - metrics.tileHeight) / metrics.tileHeight);
  const rows = Math.max(1, Math.min(5, baseRows, rowsWithFolderRoom > 0 ? rowsWithFolderRoom : 1));
  return metrics.columns * rows;
}

function getAquaLaunchpadFolderLayout(folder, rootRowCount, metrics, itemIds=folder.items){
  const safeRows = Math.max(1, rootRowCount);
  const folderItems = Array.isArray(itemIds) ? itemIds : [];
  const itemCount = folderItems.length;
  const naturalRows = Math.max(1, Math.ceil(itemCount / metrics.columns));
  const naturalBodyHeight = metrics.drawerOverhead + naturalRows * metrics.tileHeight + (naturalRows - 1) * metrics.itemRowGap;
  const folderDrawerGap = Math.max(3, Math.min(7, metrics.tileHeight * 0.05));
  const rootRowGaps = Math.max(0, safeRows - 1);
  const roomForPageGap = metrics.availableHeight - safeRows * metrics.tileHeight - naturalBodyHeight - folderDrawerGap;
  const openRowGap = Math.max(0, Math.min(metrics.rowSpacing, roomForPageGap / Math.max(1, rootRowGaps)));
  const bodyMaxHeight = Math.max(0, metrics.availableHeight - safeRows * metrics.tileHeight - rootRowGaps * openRowGap - folderDrawerGap);
  const rowsPerDrawerPage = Math.max(1, Math.floor((bodyMaxHeight - metrics.drawerOverhead + metrics.itemRowGap) / (metrics.tileHeight + metrics.itemRowGap)));
  const itemsPerPage = Math.max(1, rowsPerDrawerPage * metrics.columns);
  const pageCount = Math.max(1, Math.ceil(itemCount / itemsPerPage));
  const pageIndex = Math.max(0, Math.min(pageCount - 1, aquaLaunchpadFolderPageIndex));
  aquaLaunchpadFolderPageIndex = pageIndex;
  const visibleItems = folderItems.slice(pageIndex * itemsPerPage, (pageIndex + 1) * itemsPerPage);
  const visibleRows = Math.max(1, Math.ceil(visibleItems.length / metrics.columns));
  const bodyHeight = Math.min(bodyMaxHeight, metrics.drawerOverhead + visibleRows * metrics.tileHeight + (visibleRows - 1) * metrics.itemRowGap);
  return { openRowGap, folderDrawerGap, bodyHeight, itemsPerPage, pageCount, pageIndex, visibleItems, columns:metrics.columns };
}

function getAquaLaunchpadItemMarkup(id, parentFolderId='', dimmed=false){
  const entry = getAquaLaunchpadEntry(id);
  if(!entry) return '';
  const label = escapeHTML(entry.label);
  const parentAttr = parentFolderId ? ` data-lp-folder-parent="${escapeHTML(parentFolderId)}"` : '';
  const dimmedClass = dimmed ? ' is-dimmed' : '';
  return `
    <button class="aqua-launchpad-tile${dimmedClass}" type="button" data-lp-id="${escapeHTML(id)}"${parentAttr} aria-label="${label}">
      <span class="aqua-launchpad-icon">${getAquaLaunchpadEntryIcon(entry)}</span>
      <span class="aqua-launchpad-label">${label}</span>
    </button>
  `;
}

function getAquaLaunchpadFolderMarkup(folder, dimmed=false){
  const label = escapeHTML(folder.name || getAquaLaunchpadText('folder'));
  const previews = folder.items.slice(0, 9).map(id => {
    const entry = getAquaLaunchpadEntry(id);
    return entry ? `<span class="aqua-launchpad-folder-preview-item">${getAquaLaunchpadEntryIcon(entry, 30)}</span>` : '';
  }).join('');
  const dimmedClass = dimmed ? ' is-dimmed' : '';
  return `
    <button class="aqua-launchpad-tile aqua-launchpad-folder-tile${dimmedClass}" type="button" data-lp-folder="${escapeHTML(folder.id)}" aria-label="${label}" aria-expanded="${aquaLaunchpadLayout.openFolderId === folder.id ? 'true' : 'false'}">
      <span class="aqua-launchpad-folder-preview">${previews}</span>
      <span class="aqua-launchpad-label">${label}</span>
    </button>
  `;
}

function getAquaLaunchpadFolderDrawerMarkup(folder, items=folder.items, animateOpening=false, pageLayout=null){
  const label = escapeHTML(folder.name || getAquaLaunchpadText('folder'));
  const editing = aquaLaunchpadEditingFolderId === folder.id;
  const heading = editing
    ? `<input class="aqua-launchpad-folder-name-input" type="text" maxlength="32" value="${label}" data-lp-folder-name="${escapeHTML(folder.id)}" aria-label="${escapeHTML(getAquaLaunchpadText('renameFolder'))}" />`
    : `<button class="aqua-launchpad-folder-name" type="button" data-lp-folder-edit="${escapeHTML(folder.id)}" aria-label="${escapeHTML(getAquaLaunchpadText('renameFolder'))}">${label}</button>`;
  const currentPage = pageLayout?.pageIndex || 0;
  const pageCount = pageLayout?.pageCount || 1;
  const pageControls = pageCount > 1 ? `
    <div class="aqua-launchpad-folder-pagination" aria-label="${escapeHTML(getAquaLaunchpadText('page'))} ${currentPage + 1} ${escapeHTML(getAquaLaunchpadText('of'))} ${pageCount}">
      <button type="button" data-lp-folder-page="-1" aria-label="${escapeHTML(getAquaLaunchpadText('previous'))}"${currentPage <= 0 ? ' disabled' : ''}>‹</button>
      <span>${currentPage + 1} / ${pageCount}</span>
      <button type="button" data-lp-folder-page="1" aria-label="${escapeHTML(getAquaLaunchpadText('next'))}"${currentPage >= pageCount - 1 ? ' disabled' : ''}>›</button>
    </div>` : '';
  const pageItems = pageLayout?.visibleItems || items;
  const columns = pageLayout?.columns || getAquaLaunchpadColumns();
  const bodyHeight = pageLayout?.bodyHeight || 0;
  return `
    <section class="aqua-launchpad-folder-drawer" data-lp-folder-drawer="${escapeHTML(folder.id)}" data-lp-page-size="${pageLayout?.itemsPerPage || items.length}" data-lp-page-count="${pageCount}" aria-label="${label}">
      <div class="aqua-launchpad-folder-drawer-body${animateOpening ? ' is-opening' : ''}" style="--lp-folder-drawer-height:${bodyHeight}px">
        <svg class="aqua-launchpad-folder-outline" viewBox="0 0 100 19" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18 H27 L50 0 L73 18 H100" /></svg>
        <div class="aqua-launchpad-folder-heading" style="--lp-columns:${columns}">${heading}${pageControls}</div>
        <div class="aqua-launchpad-folder-items" style="--lp-columns:${columns}">${pageItems.map(id => getAquaLaunchpadItemMarkup(id, folder.id)).join('')}</div>
      </div>
    </section>
  `;
}

function positionAquaLaunchpadFolderDrawer(folderId){
  if(!folderId || !aquaLaunchpadRoot) return;
  const drawer = Array.from(aquaLaunchpadRoot.querySelectorAll('[data-lp-folder-drawer]'))
    .find(element => element.dataset.lpFolderDrawer === folderId);
  const folderTile = Array.from(aquaLaunchpadRoot.querySelectorAll('[data-lp-folder]'))
    .find(element => element.dataset.lpFolder === folderId);
  const body = drawer?.querySelector('.aqua-launchpad-folder-drawer-body');
  if(!drawer || !folderTile || !body) return;

  const tileRect = folderTile.getBoundingClientRect();
  const bodyRect = body.getBoundingClientRect();
  const centerX = tileRect.left + tileRect.width / 2 - bodyRect.left;
  const centerPercent = Math.max(0, Math.min(100, centerX / Math.max(1, bodyRect.width) * 100));
  const halfWidthPercent = 23 / Math.max(1, bodyRect.width) * 100;
  body.style.setProperty('--lp-folder-arrow-left', `${centerX}px`);
  body.querySelector('.aqua-launchpad-folder-outline path')?.setAttribute('d', `M0 18 H${Math.max(0, centerPercent - halfWidthPercent)} L${centerPercent} 0 L${Math.min(100, centerPercent + halfWidthPercent)} 18 H100`);
  if(body.classList.contains('is-opening')){
    body.addEventListener('animationend', event=>{
      if(event.target !== body || event.animationName !== 'aquaLaunchpadDrawerExpand') return;
      body.classList.remove('is-opening');
    }, { once:true });
  }
}

function getAquaLaunchpadRootTokenMarkup(token){
  const folderId = getAquaLaunchpadFolderIdFromToken(token);
  const dimmed = !!aquaLaunchpadLayout.openFolderId && token !== getAquaLaunchpadFolderToken(aquaLaunchpadLayout.openFolderId);
  if(folderId){
    const folder = getAquaLaunchpadFolder(folderId);
    return folder ? getAquaLaunchpadFolderMarkup(folder, dimmed) : '';
  }
  return getAquaLaunchpadItemMarkup(token, '', dimmed);
}

function ensureAquaLaunchpadRoot(){
  if(aquaLaunchpadRoot) return aquaLaunchpadRoot;
  const root = document.createElement('div');
  root.id = 'aquaLaunchpad';
  root.className = 'aqua-launchpad';
  root.hidden = true;
  root.setAttribute('role', 'presentation');
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <section class="aqua-launchpad-panel" role="dialog" aria-modal="true" aria-label="Launchpad" tabindex="-1">
      <div class="aqua-launchpad-stage" data-lp-stage>
        <div class="aqua-launchpad-track" data-lp-track></div>
      </div>
      <nav class="aqua-launchpad-pages" data-lp-pages aria-label="${escapeHTML(getAquaLaunchpadText('page'))}"></nav>
      <div class="aqua-launchpad-page-status" data-lp-page-status aria-live="polite"></div>
      <div class="aqua-launchpad-context-menu" role="menu" aria-label="Launchpad options" hidden>
        <button type="button" role="menuitem" data-lp-context-action="arrange">Arrange Icons</button>
      </div>
    </section>
  `;
  const desktop = document.getElementById('desktop');
  (desktop || document.body).appendChild(root);
  bindAquaLaunchpadEvents(root);
  aquaLaunchpadRoot = root;
  const dock = document.getElementById('blissosDock');
  if(dock && typeof ResizeObserver === 'function'){
    aquaLaunchpadDockResizeObserver = new ResizeObserver(()=>updateAquaLaunchpadPageIndicatorPosition());
    aquaLaunchpadDockResizeObserver.observe(dock);
  }
  if(dock && typeof MutationObserver === 'function'){
    aquaLaunchpadDockMutationObserver = new MutationObserver(()=>updateAquaLaunchpadPageIndicatorPosition());
    aquaLaunchpadDockMutationObserver.observe(dock, { attributes:true, childList:true, subtree:true, attributeFilter:['class','style'] });
  }
  return root;
}

function renderAquaLaunchpad(animateReflow=false){
  if(!aquaLaunchpadRoot || !aquaLaunchpadLayout || !isAquaLaunchpadThemeActive()) return;
  const previousRects = new Map();
  const previousRowRects = new Map();
  const previousTrack = aquaLaunchpadRoot.querySelector('[data-lp-track]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const openingFolder = !!aquaLaunchpadFolderAnimationId && !reducedMotion;
  if(animateReflow && previousTrack && !reducedMotion){
    previousTrack.querySelectorAll('.aqua-launchpad-tile').forEach(tile=>{
      const key = getAquaLaunchpadTileMotionKey(tile);
      if(key) previousRects.set(key, tile.getBoundingClientRect());
    });
    previousTrack.querySelectorAll('.aqua-launchpad-row-group').forEach(group=>{
      previousRowRects.set(`${group.closest('[data-lp-page]')?.dataset.lpPage || 0}:${group.dataset.lpRowIndex}`, group.getBoundingClientRect());
    });
  }
  const displayOrder = aquaLaunchpadDrag?.active && Array.isArray(aquaLaunchpadDrag.previewRootOrder)
    ? aquaLaunchpadDrag.previewRootOrder
    : aquaLaunchpadLayout.order;
  const layoutMetrics = getAquaLaunchpadLayoutMetrics();
  const capacity = getAquaLaunchpadPageCapacity(layoutMetrics);
  const pageCount = Math.max(1, Math.ceil(displayOrder.length / capacity));
  aquaLaunchpadLayout.page = Math.min(Math.max(0, aquaLaunchpadLayout.page), pageCount - 1);
  if(aquaLaunchpadLayout.openFolderId){
    const folderIndex = displayOrder.indexOf(getAquaLaunchpadFolderToken(aquaLaunchpadLayout.openFolderId));
    if(folderIndex >= 0) aquaLaunchpadLayout.page = Math.floor(folderIndex / capacity);
  }
  const columns = getAquaLaunchpadColumns();
  const track = aquaLaunchpadRoot.querySelector('[data-lp-track]');
  const pages = aquaLaunchpadRoot.querySelector('[data-lp-pages]');
  const status = aquaLaunchpadRoot.querySelector('[data-lp-page-status]');
  if(!track || !pages || !status) return;

  track.style.transform = `translate3d(${-aquaLaunchpadLayout.page * 100}%, 0, 0)`;
  track.innerHTML = Array.from({ length:pageCount }, (_, pageIndex)=>{
    const pageTokens = displayOrder.slice(pageIndex * capacity, (pageIndex + 1) * capacity);
    let pageMarkup = '';
    const rootRowCount = Math.ceil(pageTokens.length / columns);
    const openFolderToken = aquaLaunchpadLayout.openFolderId ? getAquaLaunchpadFolderToken(aquaLaunchpadLayout.openFolderId) : '';
    const openFolderOnPage = !!openFolderToken && pageTokens.includes(openFolderToken);
    const openFolder = openFolderOnPage ? getAquaLaunchpadFolder(aquaLaunchpadLayout.openFolderId) : null;
    const previewFolderItems = aquaLaunchpadDrag?.active && openFolder && aquaLaunchpadDrag.previewFolderParent === openFolder.id && Array.isArray(aquaLaunchpadDrag.previewFolderItems)
      ? aquaLaunchpadDrag.previewFolderItems
      : openFolder?.items || [];
    const folderPageLayout = openFolder ? getAquaLaunchpadFolderLayout(openFolder, rootRowCount, layoutMetrics, previewFolderItems) : null;
    const pageMainClass = openFolderOnPage ? 'aqua-launchpad-page-main has-open-folder' : 'aqua-launchpad-page-main';
    const pageMainStyle = folderPageLayout ? ` style="--lp-open-row-gap:${folderPageLayout.openRowGap}px"` : '';
    for(let start = 0; start < pageTokens.length; start += columns){
      const rowTokens = pageTokens.slice(start, start + columns);
      const rowIndex = Math.floor(start / columns);
      const hasOpenFolder = rowTokens.some(token => getAquaLaunchpadFolderIdFromToken(token) === aquaLaunchpadLayout.openFolderId);
      const groupClass = hasOpenFolder ? 'aqua-launchpad-row-group has-open-folder' : 'aqua-launchpad-row-group';
      const groupStyle = hasOpenFolder && folderPageLayout ? ` style="--lp-folder-drawer-gap:${folderPageLayout.folderDrawerGap}px"` : '';
      pageMarkup += `<div class="${groupClass}" data-lp-row-index="${rowIndex}"${groupStyle}><div class="aqua-launchpad-grid-row" style="--lp-columns:${columns}">${rowTokens.map(getAquaLaunchpadRootTokenMarkup).join('')}</div>`;
      if(hasOpenFolder){
        const folder = getAquaLaunchpadFolder(aquaLaunchpadLayout.openFolderId);
        if(folder){
          pageMarkup += getAquaLaunchpadFolderDrawerMarkup(folder, previewFolderItems, aquaLaunchpadFolderAnimationId === folder.id, folderPageLayout);
        }
      }
      pageMarkup += '</div>';
    }
    if(!pageTokens.length) pageMarkup = `<p class="aqua-launchpad-empty">${escapeHTML(getAquaLaunchpadText('empty'))}</p>`;
    return `<section class="aqua-launchpad-page" data-lp-page="${pageIndex}" aria-label="${escapeHTML(getAquaLaunchpadText('page'))} ${pageIndex + 1}"><div class="${pageMainClass}"${pageMainStyle}>${pageMarkup}</div></section>`;
  }).join('');

  if(openingFolder){
    track.querySelectorAll('.aqua-launchpad-tile.is-dimmed').forEach(tile=>{
      if(typeof tile.animate !== 'function') return;
      tile.animate([{ opacity:1 },{ opacity:0.08 }], {
        duration:180,
        easing:'ease-out',
      });
    });
  }
  if(openingFolder && previousRowRects.size){
    track.querySelectorAll('.aqua-launchpad-row-group').forEach(group=>{
      const key = `${group.closest('[data-lp-page]')?.dataset.lpPage || 0}:${group.dataset.lpRowIndex}`;
      const oldRect = previousRowRects.get(key);
      if(!oldRect || typeof group.animate !== 'function') return;
      const nextRect = group.getBoundingClientRect();
      const dy = oldRect.top - nextRect.top;
      if(Math.abs(dy) < 1) return;
      group.animate([{ transform:`translateY(${dy}px)` },{ transform:'translateY(0)' }], {
        duration:300,
        easing:'cubic-bezier(.2,.72,.25,1)',
      });
    });
  } else if(previousRects.size){
    track.querySelectorAll('.aqua-launchpad-tile').forEach(tile=>{
      const oldRect = previousRects.get(getAquaLaunchpadTileMotionKey(tile));
      if(!oldRect || typeof tile.animate !== 'function') return;
      const nextRect = tile.getBoundingClientRect();
      const dx = oldRect.left - nextRect.left;
      const dy = oldRect.top - nextRect.top;
      if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      tile.animate([{ transform:`translate(${dx}px,${dy}px)` },{ transform:'translate(0,0)' }], {
        duration:180,
        easing:'cubic-bezier(.2,.7,.2,1)',
      });
    });
  }

  pages.innerHTML = Array.from({ length:pageCount }, (_, index)=>
    `<button type="button" class="aqua-launchpad-page-dot${index === aquaLaunchpadLayout.page ? ' active' : ''}" data-lp-page-go="${index}" aria-label="${escapeHTML(getAquaLaunchpadText('page'))} ${index + 1} ${escapeHTML(getAquaLaunchpadText('of'))} ${pageCount}" aria-current="${index === aquaLaunchpadLayout.page ? 'page' : 'false'}"></button>`
  ).join('');
  const openFolderId = aquaLaunchpadLayout.openFolderId;
  if(openFolderId){
    positionAquaLaunchpadFolderDrawer(openFolderId);
    aquaLaunchpadFolderAnimationId = '';
  } else {
    aquaLaunchpadFolderAnimationId = '';
  }
  if(aquaLaunchpadDrag?.active){
    const draggedTile = aquaLaunchpadDrag.folderId
      ? Array.from(track.querySelectorAll('[data-lp-folder]')).find(element => element.dataset.lpFolder === aquaLaunchpadDrag.folderId)
      : Array.from(track.querySelectorAll('[data-lp-id]')).find(element => element.dataset.lpId === aquaLaunchpadDrag.id && (element.dataset.lpFolderParent || '') === aquaLaunchpadDrag.folderParent);
    if(draggedTile){
      aquaLaunchpadDrag.sourceElement = draggedTile;
      draggedTile.classList.add('is-dragging', 'is-held');
    }
  }
  status.textContent = `${getAquaLaunchpadText('page')} ${aquaLaunchpadLayout.page + 1} ${getAquaLaunchpadText('of')} ${pageCount}`;
  updateAquaLaunchpadPageIndicatorPosition();
}

function getAquaLaunchpadTileMotionKey(tile){
  if(tile.hasAttribute('data-lp-folder')) return `folder:${tile.dataset.lpFolder}`;
  if(tile.hasAttribute('data-lp-id')) return `${tile.dataset.lpFolderParent ? `child:${tile.dataset.lpFolderParent}:` : 'app:'}${tile.dataset.lpId}`;
  return '';
}

function updateAquaLaunchpadPageIndicatorPosition(){
  if(!aquaLaunchpadRoot) return;
  const pages = aquaLaunchpadRoot.querySelector('[data-lp-pages]');
  const dock = document.getElementById('blissosDock');
  if(!pages || !dock || dock.classList.contains('hidden')) return;
  const dockRect = dock.getBoundingClientRect();
  if(!dockRect.height || dockRect.top >= window.innerHeight) return;
  pages.style.bottom = `${Math.max(8, window.innerHeight - dockRect.top + 8)}px`;
}

function openAquaLaunchpad(){
  if(!isAquaLaunchpadThemeActive()) return false;
  if(aquaLaunchpadCloseTimer){
    clearTimeout(aquaLaunchpadCloseTimer);
    aquaLaunchpadCloseTimer = null;
  }
  const root = ensureAquaLaunchpadRoot();
  if(root.classList.contains('is-open')) return true;
  aquaLaunchpadPreviousFocus = document.activeElement;
  ensureAquaLaunchpadLayout();
  document.body.classList.add('aqua-launchpad-open');
  root.hidden = false;
  root.inert = false;
  root.setAttribute('aria-hidden', 'false');
  root.classList.remove('is-closing');
  renderAquaLaunchpad();
  requestAnimationFrame(()=>{
    if(!root.hidden && isAquaLaunchpadThemeActive()){
      root.classList.add('is-open');
      root.querySelector('.aqua-launchpad-panel')?.focus({ preventScroll:true });
    }
  });
  return true;
}

function closeAquaLaunchpad(immediate=false){
  const root = aquaLaunchpadRoot;
  if(!root || root.hidden) return;
  hideAquaLaunchpadContextMenu(root);
  clearAquaLaunchpadDragState();
  if(aquaLaunchpadLayout?.openFolderId){
    aquaLaunchpadLayout.openFolderId = '';
    saveAquaLaunchpadLayout();
  }
  aquaLaunchpadFolderAnimationId = '';
  aquaLaunchpadFolderClosingId = '';
  aquaLaunchpadFolderPageIndex = 0;
  aquaLaunchpadEditingFolderId = '';
  root.classList.remove('is-open');
  root.setAttribute('aria-hidden', 'true');
  root.inert = true;
  const finish = ()=>{
    aquaLaunchpadCloseTimer = null;
    root.hidden = true;
    root.classList.remove('is-closing');
    document.body.classList.remove('aqua-launchpad-open');
    if(aquaLaunchpadPreviousFocus && aquaLaunchpadPreviousFocus.isConnected){
      aquaLaunchpadPreviousFocus.focus({ preventScroll:true });
    }
    aquaLaunchpadPreviousFocus = null;
  };
  if(immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    finish();
    return;
  }
  root.classList.add('is-closing');
  aquaLaunchpadCloseTimer = window.setTimeout(finish, 260);
}

function setAquaLaunchpadPage(pageIndex, persist=true){
  if(!aquaLaunchpadLayout || !aquaLaunchpadRoot) return;
  const capacity = getAquaLaunchpadPageCapacity();
  const pageCount = Math.max(1, Math.ceil(aquaLaunchpadLayout.order.length / capacity));
  const next = Math.max(0, Math.min(pageCount - 1, Number(pageIndex) || 0));
  if(next === aquaLaunchpadLayout.page) return;
  aquaLaunchpadLayout.page = next;
  aquaLaunchpadPageChanged = true;
  if(aquaLaunchpadLayout.openFolderId){
    aquaLaunchpadLayout.openFolderId = '';
    aquaLaunchpadEditingFolderId = '';
    aquaLaunchpadFolderAnimationId = '';
    aquaLaunchpadFolderClosingId = '';
    aquaLaunchpadFolderPageIndex = 0;
  }
  if(persist) saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
}

function closeAquaLaunchpadFolder(folderId=aquaLaunchpadLayout?.openFolderId, render=true){
  if(!folderId || !aquaLaunchpadLayout || aquaLaunchpadLayout.openFolderId !== folderId) return false;
  const existingDrawer = Array.from(aquaLaunchpadRoot?.querySelectorAll('[data-lp-folder-drawer]') || [])
    .find(element => element.dataset.lpFolderDrawer === folderId);
  const existingBody = existingDrawer?.querySelector('.aqua-launchpad-folder-drawer-body');
  if(render && existingBody && !existingBody.classList.contains('is-closing') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    aquaLaunchpadFolderClosingId = folderId;
    existingBody.classList.add('is-closing');
    const pageMain = existingDrawer.closest('.aqua-launchpad-page-main');
    pageMain?.classList.remove('has-open-folder');
    existingDrawer.closest('.aqua-launchpad-row-group')?.classList.remove('has-open-folder');
    aquaLaunchpadRoot?.querySelectorAll('.aqua-launchpad-tile.is-dimmed').forEach(tile=>tile.classList.remove('is-dimmed'));
    const finishFolderClose = event=>{
      if(event.target !== existingBody || event.animationName !== 'aquaLaunchpadDrawerCollapse') return;
      existingBody.removeEventListener('animationend', finishFolderClose);
      closeAquaLaunchpadFolder(folderId, true);
    };
    existingBody.addEventListener('animationend', finishFolderClose);
    return true;
  }
  aquaLaunchpadFolderAnimationId = '';
  aquaLaunchpadFolderClosingId = '';
  aquaLaunchpadFolderPageIndex = 0;
  aquaLaunchpadLayout.openFolderId = '';
  aquaLaunchpadEditingFolderId = '';
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad(!render);
  return true;
}

function getAquaLaunchpadDragGhostMarkup(drag){
  if(drag.folderId){
    const folder = getAquaLaunchpadFolder(drag.folderId);
    return folder ? `<span class="aqua-launchpad-folder-preview">${folder.items.slice(0, 9).map(id=>{
      const entry = getAquaLaunchpadEntry(id);
      return entry ? `<span class="aqua-launchpad-folder-preview-item">${getAquaLaunchpadEntryIcon(entry, 30)}</span>` : '';
    }).join('')}</span>` : '';
  }
  const entry = getAquaLaunchpadEntry(drag.id);
  return entry ? getAquaLaunchpadEntryIcon(entry) : '';
}

function startAquaLaunchpadDrag(x, y){
  if(!aquaLaunchpadDrag || aquaLaunchpadDrag.active) return;
  const drag = aquaLaunchpadDrag;
  drag.active = true;
  aquaLaunchpadSuppressClickUntil = Date.now() + 450;
  aquaLaunchpadSuppressBackgroundClickUntil = Date.now() + 180;
  const ghost = document.createElement('div');
  ghost.className = 'aqua-launchpad-drag-ghost is-held';
  ghost.innerHTML = getAquaLaunchpadDragGhostMarkup(drag);
  aquaLaunchpadRoot.appendChild(ghost);
  drag.ghost = ghost;
  updateAquaLaunchpadDragPosition(x, y);
  drag.sourceElement?.classList.add('is-dragging', 'is-held');
  if(drag.id) aquaLaunchpadSuppressClickIds.add(drag.id);
  if(drag.folderId) aquaLaunchpadSuppressClickFolderIds.add(drag.folderId);
}

function updateAquaLaunchpadDragPosition(x, y){
  if(!aquaLaunchpadDrag || !aquaLaunchpadDrag.active) return;
  const drag = aquaLaunchpadDrag;
  if(drag.ghost) drag.ghost.style.transform = `translate3d(${Math.round(x - 44)}px, ${Math.round(y - 44)}px, 0)`;
  let target = document.elementFromPoint(x, y);
  let targetTile = target && target.closest ? target.closest('[data-lp-id], [data-lp-folder]') : null;
  previewAquaLaunchpadDragOrder(drag, targetTile, x, y);
  if(drag.previewRendered){
    target = document.elementFromPoint(x, y);
    targetTile = target && target.closest ? target.closest('[data-lp-id], [data-lp-folder]') : null;
    drag.previewRendered = false;
  }
  aquaLaunchpadRoot?.querySelectorAll('.lp-drop-target').forEach(element => element.classList.remove('lp-drop-target'));
  if(targetTile && !(targetTile.hasAttribute('data-lp-id') && targetTile.dataset.lpId === drag.id) &&
    !(targetTile.hasAttribute('data-lp-folder') && targetTile.dataset.lpFolder === drag.folderId)) targetTile.classList.add('lp-drop-target');
}

function getAquaLaunchpadDropSide(tile, x, y){
  if(!tile) return null;
  const anchor = tile.querySelector('.aqua-launchpad-icon, .aqua-launchpad-folder-preview') || tile;
  const rect = anchor.getBoundingClientRect();
  if(!rect.width || !rect.height) return null;
  const horizontal = (x - rect.left) / rect.width;
  const vertical = (y - rect.top) / rect.height;
  if(horizontal < 0.24) return false;
  if(horizontal > 0.76) return true;
  if(vertical < 0.24) return false;
  if(vertical > 0.76) return true;
  return null;
}

function doesAquaLaunchpadDragOverlapTileIcon(drag, tile, x, y){
  if(!drag?.id || !tile?.hasAttribute('data-lp-id') || tile.dataset.lpId === drag.id) return false;
  const targetFolderParent = tile.dataset.lpFolderParent || '';
  if(targetFolderParent && targetFolderParent === drag.folderParent) return false;
  const targetIcon = tile.querySelector('.aqua-launchpad-icon');
  const rect = targetIcon?.getBoundingClientRect();
  if(!rect || !rect.width || !rect.height) return false;
  // The custom ghost is 88px wide with a centered 68px icon.
  const halfGhostIcon = 34;
  return x + halfGhostIcon > rect.left && x - halfGhostIcon < rect.right &&
    y + halfGhostIcon > rect.top && y - halfGhostIcon < rect.bottom;
}

function resetAquaLaunchpadDragPreview(drag, animateReflow=true){
  if(!drag) return;
  const rootOrder = drag.baseRootOrder || aquaLaunchpadLayout.order;
  const folderItems = drag.baseFolderItems || null;
  const changed = JSON.stringify(drag.previewRootOrder) !== JSON.stringify(rootOrder) ||
    JSON.stringify(drag.previewFolderItems) !== JSON.stringify(folderItems);
  drag.previewRootOrder = rootOrder.slice();
  drag.previewFolderItems = folderItems ? folderItems.slice() : null;
  drag.previewTargetKey = '';
  drag.previewTargetToken = '';
  drag.previewFolderParent = '';
  drag.previewAfter = false;
  if(changed && aquaLaunchpadDrag === drag && aquaLaunchpadRoot && !aquaLaunchpadRoot.hidden){
    drag.previewRendered = true;
    renderAquaLaunchpad(animateReflow);
  }
}

function previewAquaLaunchpadDragOrder(drag, targetTile, x, y){
  if(!drag?.sourceElement) return;
  if(!targetTile){
    const target = document.elementFromPoint(x, y);
    const pageIndex = Number(target?.closest?.('[data-lp-page]')?.dataset.lpPage);
    drag.previewPage = Number.isInteger(pageIndex) ? pageIndex : aquaLaunchpadLayout.page;
    resetAquaLaunchpadDragPreview(drag);
    return;
  }
  const targetIsFolder = targetTile.hasAttribute('data-lp-folder');
  const targetId = targetIsFolder ? targetTile.dataset.lpFolder : targetTile.dataset.lpId;
  const targetFolderParent = targetIsFolder ? '' : (targetTile.dataset.lpFolderParent || '');
  const sourceFolderParent = drag.folderParent || '';
  if((!targetIsFolder && targetId === drag.id) || (targetIsFolder && targetId === drag.folderId)) return;

  let group = '';
  let targetToken = '';
  let after = false;
  let nextRootOrder = null;
  let nextFolderItems = null;

  if(sourceFolderParent && sourceFolderParent === targetFolderParent && !targetIsFolder){
    group = `folder:${sourceFolderParent}`;
    targetToken = targetId;
    after = getAquaLaunchpadDropSide(targetTile, x, y) === true;
    nextFolderItems = (drag.baseFolderItems || []).filter(id => id !== drag.id);
    const targetIndex = nextFolderItems.indexOf(targetToken);
    nextFolderItems.splice(targetIndex < 0 ? nextFolderItems.length : targetIndex + (after ? 1 : 0), 0, drag.id);
  } else if(!sourceFolderParent && !targetFolderParent){
    if(!targetIsFolder && !drag.folderId){
      if(doesAquaLaunchpadDragOverlapTileIcon(drag, targetTile, x, y)){
        resetAquaLaunchpadDragPreview(drag);
        return;
      }
      const side = getAquaLaunchpadDropSide(targetTile, x, y);
      if(side === null){
        resetAquaLaunchpadDragPreview(drag);
        return;
      }
      after = side;
    } else {
      after = getAquaLaunchpadDropSide(targetTile, x, y) === true;
    }
    group = 'root';
    targetToken = targetIsFolder ? getAquaLaunchpadFolderToken(targetId) : targetId;
    if(!(targetIsFolder && !drag.folderId)){
      nextRootOrder = (drag.baseRootOrder || []).filter(token => token !== drag.sourceToken);
      const targetIndex = nextRootOrder.indexOf(targetToken);
      nextRootOrder.splice(targetIndex < 0 ? nextRootOrder.length : targetIndex + (after ? 1 : 0), 0, drag.sourceToken);
    }
  } else {
    resetAquaLaunchpadDragPreview(drag);
    return;
  }

  const targetKey = `${group}|${targetToken}|${after}`;
  const rootOrder = nextRootOrder || (drag.baseRootOrder || []).slice();
  const folderItems = nextFolderItems || (drag.baseFolderItems ? drag.baseFolderItems.slice() : null);
  const changed = JSON.stringify(drag.previewRootOrder) !== JSON.stringify(rootOrder) ||
    JSON.stringify(drag.previewFolderItems) !== JSON.stringify(folderItems);
  if(drag.previewTargetKey === targetKey && !changed) return;
  drag.previewRootOrder = rootOrder;
  drag.previewFolderItems = folderItems;
  drag.previewTargetKey = targetKey;
  drag.previewTargetToken = targetToken;
  drag.previewFolderParent = sourceFolderParent;
  drag.previewAfter = after;
  drag.previewPage = Number(targetTile.closest('[data-lp-page]')?.dataset.lpPage) || 0;
  if(changed){
    drag.previewRendered = true;
    renderAquaLaunchpad(true);
  }
}

function clearAquaLaunchpadDragState(){
  if(aquaLaunchpadEdgeTimer){
    clearTimeout(aquaLaunchpadEdgeTimer);
    aquaLaunchpadEdgeTimer = null;
  }
  if(aquaLaunchpadFolderLeaveTimer){
    clearTimeout(aquaLaunchpadFolderLeaveTimer);
    aquaLaunchpadFolderLeaveTimer = null;
  }
  aquaLaunchpadEdgeDirection = 0;
  if(aquaLaunchpadDrag && aquaLaunchpadDrag.holdTimer) clearTimeout(aquaLaunchpadDrag.holdTimer);
  if(aquaLaunchpadDrag){
    if(aquaLaunchpadDrag.ghost) aquaLaunchpadDrag.ghost.remove();
  }
  aquaLaunchpadRoot?.querySelectorAll('.lp-drop-target, .is-dragging, .is-held').forEach(element => element.classList.remove('lp-drop-target', 'is-dragging', 'is-held'));
  aquaLaunchpadDrag = null;
  aquaLaunchpadSwipe = null;
}

function removeAquaLaunchpadItemFromFolder(id, folderId){
  const folder = getAquaLaunchpadFolder(folderId);
  if(!folder) return;
  folder.items = folder.items.filter(itemId => itemId !== id);
  if(folder.items.length >= 2) return;
  const tokenIndex = aquaLaunchpadLayout.order.indexOf(getAquaLaunchpadFolderToken(folderId));
  aquaLaunchpadLayout.order.splice(tokenIndex < 0 ? aquaLaunchpadLayout.order.length : tokenIndex, tokenIndex < 0 ? 0 : 1, ...folder.items);
  aquaLaunchpadLayout.folders = aquaLaunchpadLayout.folders.filter(item => item.id !== folderId);
  if(aquaLaunchpadLayout.openFolderId === folderId) aquaLaunchpadLayout.openFolderId = '';
}

function removeAquaLaunchpadItemFromSource(drag){
  if(drag.folderParent){
    removeAquaLaunchpadItemFromFolder(drag.id, drag.folderParent);
    return;
  }
  aquaLaunchpadLayout.order = aquaLaunchpadLayout.order.filter(token => token !== drag.sourceToken);
}

function syncAquaLaunchpadDragPreviewToLayout(){
  const drag = aquaLaunchpadDrag;
  if(!drag?.active || !aquaLaunchpadLayout) return;
  drag.baseRootOrder = aquaLaunchpadLayout.order.slice();
  drag.previewRootOrder = aquaLaunchpadLayout.order.slice();
  const sourceFolder = drag.folderParent ? getAquaLaunchpadFolder(drag.folderParent) : null;
  drag.baseFolderItems = sourceFolder ? sourceFolder.items.slice() : null;
  drag.previewFolderItems = sourceFolder ? sourceFolder.items.slice() : null;
  drag.previewTargetKey = '';
  drag.previewTargetToken = '';
  drag.previewFolderParent = '';
  drag.previewAfter = false;
}

function moveAquaLaunchpadItemOutOfFolder(drag){
  if(!drag?.folderParent || !aquaLaunchpadLayout) return;
  const folderId = drag.folderParent;
  const folderToken = getAquaLaunchpadFolderToken(folderId);
  const originalIndex = aquaLaunchpadLayout.order.indexOf(folderToken);
  removeAquaLaunchpadItemFromSource(drag);
  const remainingFolderIndex = aquaLaunchpadLayout.order.indexOf(folderToken);
  const insertionIndex = remainingFolderIndex >= 0
    ? remainingFolderIndex + 1
    : Math.min(aquaLaunchpadLayout.order.length, originalIndex < 0 ? aquaLaunchpadLayout.order.length : originalIndex + 1);
  aquaLaunchpadLayout.order.splice(insertionIndex, 0, drag.id);
  aquaLaunchpadLayout.openFolderId = '';
  aquaLaunchpadEditingFolderId = '';
  drag.folderParent = '';
  drag.sourceToken = drag.id;
  drag.baseRootOrder = aquaLaunchpadLayout.order.slice();
  drag.baseFolderItems = null;
  drag.previewRootOrder = aquaLaunchpadLayout.order.slice();
  drag.previewFolderItems = null;
  drag.previewTargetKey = '';
  drag.previewTargetToken = '';
  drag.previewFolderParent = '';
  drag.lastDetachAt = Date.now();
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  drag.sourceElement = Array.from(aquaLaunchpadRoot.querySelectorAll('[data-lp-id]')).find(element => element.dataset.lpId === drag.id && !element.dataset.lpFolderParent) || null;
  drag.sourceElement?.classList.add('is-dragging');
  updateAquaLaunchpadDragPosition(drag.lastX, drag.lastY);
}

function updateAquaLaunchpadFolderLeaveTimer(drag){
  if(!drag?.active || !drag.folderParent) return;
  const drawer = Array.from(aquaLaunchpadRoot.querySelectorAll('[data-lp-folder-drawer]')).find(element => element.dataset.lpFolderDrawer === drag.folderParent);
  const rect = drawer?.getBoundingClientRect();
  const outsideVertical = !rect || drag.lastY < rect.top || drag.lastY > rect.bottom;
  if(!outsideVertical){
    if(aquaLaunchpadFolderLeaveTimer){
      clearTimeout(aquaLaunchpadFolderLeaveTimer);
      aquaLaunchpadFolderLeaveTimer = null;
    }
    return;
  }
  if(aquaLaunchpadFolderLeaveTimer) return;
  aquaLaunchpadFolderLeaveTimer = window.setTimeout(()=>{
    aquaLaunchpadFolderLeaveTimer = null;
    if(aquaLaunchpadDrag === drag && drag.active && drag.folderParent){
      const currentDrawer = Array.from(aquaLaunchpadRoot.querySelectorAll('[data-lp-folder-drawer]')).find(element => element.dataset.lpFolderDrawer === drag.folderParent);
      const currentRect = currentDrawer?.getBoundingClientRect();
      if(!currentRect || drag.lastY < currentRect.top || drag.lastY > currentRect.bottom) moveAquaLaunchpadItemOutOfFolder(drag);
    }
  }, 300);
}

function createAquaLaunchpadFolder(sourceId, targetId, sourceFolderId=''){
  if(!sourceId || !targetId || sourceId === targetId) return false;
  const targetToken = targetId;
  if(!aquaLaunchpadLayout.order.includes(targetToken)) return false;
  const folderId = `launchpad-folder-${Date.now().toString(36)}-${(++aquaLaunchpadFolderCounter).toString(36)}`;
  removeAquaLaunchpadItemFromSource({ id:sourceId, sourceToken:sourceId, folderParent:sourceFolderId });
  const targetIndex = aquaLaunchpadLayout.order.indexOf(targetToken);
  if(targetIndex < 0) return false;
  aquaLaunchpadLayout.order.splice(targetIndex, 1, getAquaLaunchpadFolderToken(folderId));
  aquaLaunchpadLayout.folders.push({ id:folderId, name:getAquaLaunchpadText('folder'), items:[targetId, sourceId] });
  aquaLaunchpadLayout.openFolderId = folderId;
  syncAquaLaunchpadDragPreviewToLayout();
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  return true;
}

function moveAquaLaunchpadItemToFolder(id, sourceFolderId, targetFolderId){
  const folder = getAquaLaunchpadFolder(targetFolderId);
  if(!folder || !id) return false;
  if(sourceFolderId === targetFolderId) return false;
  removeAquaLaunchpadItemFromSource({ id, sourceToken:id, folderParent:sourceFolderId || '' });
  const cleanTarget = getAquaLaunchpadFolder(targetFolderId);
  if(!cleanTarget) return false;
  if(!cleanTarget.items.includes(id)) cleanTarget.items.push(id);
  cleanTarget.items.sort((a, b)=>{
    const left = getAquaLaunchpadEntry(a)?.label || a;
    const right = getAquaLaunchpadEntry(b)?.label || b;
    return left.localeCompare(right, state.lang === 'pt' ? 'pt-BR' : 'en', { sensitivity:'base', numeric:true });
  });
  aquaLaunchpadLayout.openFolderId = targetFolderId;
  syncAquaLaunchpadDragPreviewToLayout();
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  return true;
}

function reorderAquaLaunchpadFolderItem(id, folderId, targetId, after=false){
  const folder = getAquaLaunchpadFolder(folderId);
  if(!folder || !id || !targetId || id === targetId) return false;
  folder.items = folder.items.filter(itemId => itemId !== id);
  const targetIndex = folder.items.indexOf(targetId);
  folder.items.splice(targetIndex < 0 ? folder.items.length : targetIndex + (after ? 1 : 0), 0, id);
  syncAquaLaunchpadDragPreviewToLayout();
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  return true;
}

function reorderAquaLaunchpadRootToken(sourceToken, targetToken, pageIndex, after=false){
  if(!sourceToken || sourceToken === targetToken) return false;
  if(!aquaLaunchpadLayout.order.includes(sourceToken)) return false;
  aquaLaunchpadLayout.order = aquaLaunchpadLayout.order.filter(token => token !== sourceToken);
  let targetIndex = targetToken ? aquaLaunchpadLayout.order.indexOf(targetToken) : -1;
  if(targetIndex >= 0 && after) targetIndex += 1;
  if(targetIndex < 0){
    const capacity = getAquaLaunchpadPageCapacity();
    targetIndex = Math.min(aquaLaunchpadLayout.order.length, (Math.max(0, pageIndex) + 1) * capacity);
  }
  aquaLaunchpadLayout.order.splice(targetIndex, 0, sourceToken);
  aquaLaunchpadLayout.page = Math.max(0, pageIndex);
  syncAquaLaunchpadDragPreviewToLayout();
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  return true;
}

function commitAquaLaunchpadPreview(drag){
  if(!drag?.previewTargetToken) return false;
  const nextOrder = drag.previewRootOrder;
  const nextFolderItems = drag.previewFolderItems;
  if(!Array.isArray(nextOrder)) return false;
  aquaLaunchpadLayout.order = nextOrder.slice();
  if(drag.previewFolderParent && Array.isArray(nextFolderItems)){
    const folder = getAquaLaunchpadFolder(drag.previewFolderParent);
    if(folder) folder.items = nextFolderItems.slice();
  }
  aquaLaunchpadLayout.page = Math.max(0, drag.previewPage || 0);
  saveAquaLaunchpadLayout();
  renderAquaLaunchpad();
  return true;
}

function commitAquaLaunchpadDrop(drag, target, x, y){
  const targetDrawer = target && target.closest ? target.closest('[data-lp-folder-drawer]') : null;
  const targetFolderTile = target && target.closest ? target.closest('[data-lp-folder]') : null;
  const targetItemTile = target && target.closest ? target.closest('[data-lp-id]') : null;
  const targetPage = target && target.closest ? target.closest('[data-lp-page]') : null;
  const pageIndex = targetPage ? Number(targetPage.dataset.lpPage) || 0 : aquaLaunchpadLayout.page;
  const sourceToken = drag.sourceToken;
  if(!targetDrawer && !targetFolderTile && (!targetItemTile || targetItemTile === drag.sourceElement) && drag.previewTargetToken){
    commitAquaLaunchpadPreview(drag);
    return;
  }

  if(targetDrawer){
    const folderId = targetDrawer.dataset.lpFolderDrawer;
    const targetChild = targetItemTile && targetItemTile.dataset.lpFolderParent === folderId ? targetItemTile.dataset.lpId : '';
    if(drag.folderParent === folderId){
      if(targetChild) reorderAquaLaunchpadFolderItem(drag.id, folderId, targetChild, getAquaLaunchpadDropSide(targetItemTile, x, y) === true);
      else commitAquaLaunchpadPreview(drag);
    } else {
      moveAquaLaunchpadItemToFolder(drag.id, drag.folderParent || '', folderId);
    }
    return;
  }

  if(targetFolderTile){
    const folderId = targetFolderTile.dataset.lpFolder;
    if(drag.folderParent || !sourceToken.startsWith('folder:')){
      moveAquaLaunchpadItemToFolder(drag.id, drag.folderParent || '', folderId);
    } else {
      reorderAquaLaunchpadRootToken(sourceToken, getAquaLaunchpadFolderToken(folderId), pageIndex, getAquaLaunchpadDropSide(targetFolderTile, x, y) === true);
    }
    return;
  }

  if(targetItemTile){
    const targetId = targetItemTile.dataset.lpId;
    if(targetItemTile.dataset.lpFolderParent){
      if(drag.folderParent === targetItemTile.dataset.lpFolderParent){
        reorderAquaLaunchpadFolderItem(drag.id, drag.folderParent, targetId, getAquaLaunchpadDropSide(targetItemTile, x, y) === true);
      } else {
        moveAquaLaunchpadItemToFolder(drag.id, drag.folderParent || '', targetItemTile.dataset.lpFolderParent);
      }
    } else if(drag.folderParent || !sourceToken.startsWith('folder:')){
      const side = getAquaLaunchpadDropSide(targetItemTile, x, y);
      const overlapsTargetIcon = doesAquaLaunchpadDragOverlapTileIcon(drag, targetItemTile, x, y);
      if(!drag.folderParent && !overlapsTargetIcon && side !== null){
        if(!commitAquaLaunchpadPreview(drag)) reorderAquaLaunchpadRootToken(sourceToken, targetId, pageIndex, side);
      } else {
        createAquaLaunchpadFolder(drag.id, targetId, drag.folderParent || '');
      }
    } else {
      reorderAquaLaunchpadRootToken(sourceToken, targetId, pageIndex, getAquaLaunchpadDropSide(targetItemTile, x, y) === true);
    }
    return;
  }

  const pageMain = target && target.closest ? target.closest('.aqua-launchpad-page-main') : null;
  if(pageMain){
    const token = drag.folderParent ? drag.id : sourceToken;
    if(drag.folderParent){
      removeAquaLaunchpadItemFromSource(drag);
      aquaLaunchpadLayout.order.splice(Math.min(aquaLaunchpadLayout.order.length, (pageIndex + 1) * getAquaLaunchpadPageCapacity()), 0, drag.id);
      aquaLaunchpadLayout.page = pageIndex;
      drag.folderParent = '';
      drag.sourceToken = drag.id;
      syncAquaLaunchpadDragPreviewToLayout();
      saveAquaLaunchpadLayout();
      renderAquaLaunchpad();
    } else if(drag.previewTargetToken){
      commitAquaLaunchpadPreview(drag);
    } else {
      reorderAquaLaunchpadRootToken(token, '', pageIndex);
    }
  }
}

function bindAquaLaunchpadEvents(root){
  root.addEventListener('contextmenu', event=>{
    if(!isAquaLaunchpadThemeActive() || !root.classList.contains('is-open')) return;
    if(event.target.closest('input, textarea, [contenteditable="true"]')) return;
    event.preventDefault();
    if(event.target.closest('.aqua-launchpad-context-menu')) return;
    showAquaLaunchpadContextMenu(root, event.clientX, event.clientY);
  });

  root.addEventListener('click', event=>{
    if(Date.now() < aquaLaunchpadSuppressClickUntil){
      const clickedTile = event.target.closest('[data-lp-id]');
      const clickedFolder = event.target.closest('[data-lp-folder]');
      if((clickedTile && aquaLaunchpadSuppressClickIds.has(clickedTile.dataset.lpId)) ||
        (clickedFolder && aquaLaunchpadSuppressClickFolderIds.has(clickedFolder.dataset.lpFolder))){
        aquaLaunchpadSuppressClickIds.clear();
        aquaLaunchpadSuppressClickFolderIds.clear();
        aquaLaunchpadSuppressClickUntil = 0;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    } else {
      aquaLaunchpadSuppressClickIds.clear();
      aquaLaunchpadSuppressClickFolderIds.clear();
    }
    if(event.detail > 0 && Date.now() < aquaLaunchpadSuppressBackgroundClickUntil){
      aquaLaunchpadSuppressBackgroundClickUntil = 0;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const target = event.target;
    if(aquaLaunchpadFolderClosingId) return;
    const contextAction = target.closest('[data-lp-context-action]');
    if(contextAction){
      const action = contextAction.dataset.lpContextAction;
      hideAquaLaunchpadContextMenu(root, true);
      if(action === 'arrange') arrangeAquaLaunchpadIconsAlphabetically();
      return;
    }
    if(!target.closest('.aqua-launchpad-context-menu')) hideAquaLaunchpadContextMenu(root);
    const pageButton = target.closest('[data-lp-page-go]');
    if(pageButton){
      setAquaLaunchpadPage(pageButton.dataset.lpPageGo);
      if(aquaLaunchpadLayout?.openFolderId) closeAquaLaunchpadFolder();
      aquaLaunchpadRoot.querySelector(`[data-lp-page-go="${aquaLaunchpadLayout.page}"]`)?.focus({ preventScroll:true });
      return;
    }
    const folderPageButton = target.closest('[data-lp-folder-page]');
    if(folderPageButton){
      const drawer = folderPageButton.closest('[data-lp-folder-drawer]');
      const pageCount = Math.max(1, Number(drawer?.dataset.lpPageCount) || 1);
      aquaLaunchpadFolderPageIndex = Math.max(0, Math.min(pageCount - 1, aquaLaunchpadFolderPageIndex + (Number(folderPageButton.dataset.lpFolderPage) || 0)));
      renderAquaLaunchpad(true);
      return;
    }
    if(aquaLaunchpadLayout?.openFolderId){
      const openFolderId = aquaLaunchpadLayout.openFolderId;
      const drawer = target.closest('[data-lp-folder-drawer]');
      const folderTrigger = target.closest('[data-lp-folder]');
      const clickedInsideDrawer = drawer?.dataset.lpFolderDrawer === openFolderId;
      const clickedOpenFolder = folderTrigger?.dataset.lpFolder === openFolderId;
      if(!clickedInsideDrawer && !clickedOpenFolder){
        closeAquaLaunchpadFolder(openFolderId);
        event.preventDefault();
        event.stopPropagation();
        return;
      }
    }
    const renameButton = target.closest('[data-lp-folder-edit]');
    if(renameButton){
      aquaLaunchpadEditingFolderId = renameButton.dataset.lpFolderEdit;
      renderAquaLaunchpad();
      const input = aquaLaunchpadRoot.querySelector(`[data-lp-folder-name="${aquaLaunchpadEditingFolderId}"]`);
      input?.focus({ preventScroll:true });
      input?.select();
      return;
    }
    const folderButton = target.closest('[data-lp-folder]');
    if(folderButton){
      const id = folderButton.dataset.lpFolder;
      if(aquaLaunchpadLayout.openFolderId === id) closeAquaLaunchpadFolder(id);
      else {
        aquaLaunchpadFolderPageIndex = 0;
        aquaLaunchpadFolderClosingId = '';
        aquaLaunchpadLayout.openFolderId = id;
        aquaLaunchpadFolderAnimationId = id;
        saveAquaLaunchpadLayout();
        renderAquaLaunchpad(true);
      }
      aquaLaunchpadEditingFolderId = '';
      return;
    }
    const itemButton = target.closest('[data-lp-id]');
    if(itemButton){
      const entry = getAquaLaunchpadEntry(itemButton.dataset.lpId);
      if(!entry) return;
      closeAquaLaunchpad();
      if(entry.kind === 'game'){
        const runtime = getGameRuntime(entry.id);
        if(!runtime?.windowShell && runtime?.type !== 'standalone' && getAppById('games')) openApp('games', { sourceEl:itemButton });
        openGameFromHub(entry.id);
      }
      else openApp(entry.id, { sourceEl:itemButton });
      return;
    }
    if(!target.closest('button, input, textarea, [contenteditable="true"], .aqua-launchpad-folder-drawer, .aqua-launchpad-pages')){
      closeAquaLaunchpad();
    }
  });

  root.addEventListener('input', event=>{
    const input = event.target.closest('[data-lp-folder-name]');
    if(!input || !aquaLaunchpadLayout) return;
    const folder = getAquaLaunchpadFolder(input.dataset.lpFolderName);
    if(!folder) return;
    folder.name = input.value.trim().slice(0, 32) || getAquaLaunchpadText('folder');
    saveAquaLaunchpadLayout();
  });

  root.addEventListener('focusout', event=>{
    const input = event.target.closest('[data-lp-folder-name]');
    if(!input || !aquaLaunchpadLayout) return;
    const folder = getAquaLaunchpadFolder(input.dataset.lpFolderName);
    if(!folder) return;
    folder.name = input.value.trim().slice(0, 32) || getAquaLaunchpadText('folder');
    aquaLaunchpadEditingFolderId = '';
    saveAquaLaunchpadLayout();
    renderAquaLaunchpad();
  });

  root.addEventListener('keydown', event=>{
    if(['PageDown','PageUp','Home','End'].includes(event.key) || (event.key === ' ' && !event.target.closest('button, input, textarea, [contenteditable="true"]'))){
      event.preventDefault();
    }
    if(event.key === 'Escape'){
      event.preventDefault();
      event.stopPropagation();
      const contextMenu = root.querySelector('.aqua-launchpad-context-menu');
      if(contextMenu && !contextMenu.hidden){
        hideAquaLaunchpadContextMenu(root, true);
        return;
      }
      if(aquaLaunchpadLayout?.openFolderId){
        closeAquaLaunchpadFolder();
        root.querySelector('.aqua-launchpad-panel')?.focus({ preventScroll:true });
        return;
      }
      closeAquaLaunchpad();
      return;
    }
    const contextMenu = event.target.closest('.aqua-launchpad-context-menu');
    if(contextMenu){
      if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
        const items = Array.from(contextMenu.querySelectorAll('[data-lp-context-action]'));
        const currentIndex = items.indexOf(event.target.closest('[data-lp-context-action]'));
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        event.preventDefault();
        items[(currentIndex + direction + items.length) % items.length]?.focus({ preventScroll:true });
      }
      return;
    }
    if(event.key === 'Enter' && event.target.matches('[data-lp-folder-name]')){
      event.preventDefault();
      event.target.blur();
      return;
    }
    if(event.target.matches('input, textarea, [contenteditable="true"]')) return;
    if(event.key === 'ArrowLeft' || event.key === 'ArrowRight'){
      event.preventDefault();
      event.stopPropagation();
      setAquaLaunchpadPage(aquaLaunchpadLayout.page + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });

  root.addEventListener('wheel', event=>{
    if(Math.abs(event.deltaX) >= 18 && Math.abs(event.deltaX) > Math.abs(event.deltaY)){
      event.preventDefault();
      setAquaLaunchpadPage(aquaLaunchpadLayout.page + (event.deltaX > 0 ? 1 : -1));
      return;
    }
    event.preventDefault();
  }, { passive:false });

  root.addEventListener('dragstart', event=>{
    event.preventDefault();
  });

  root.addEventListener('pointerdown', event=>{
    if(!isAquaLaunchpadThemeActive() || event.button !== 0) return;
    aquaLaunchpadSuppressClickUntil = 0;
    aquaLaunchpadSuppressBackgroundClickUntil = 0;
    aquaLaunchpadSuppressClickIds.clear();
    aquaLaunchpadSuppressClickFolderIds.clear();
    const tile = event.target.closest('[data-lp-id], [data-lp-folder]');
    if(tile){
      if(event.target.closest('input')) return;
      if(aquaLaunchpadLayout?.openFolderId && tile.dataset.lpFolderParent !== aquaLaunchpadLayout.openFolderId){
        const openFolderId = aquaLaunchpadLayout.openFolderId;
        aquaLaunchpadFolderClosePointerId = event.pointerId;
        aquaLaunchpadSuppressBackgroundClickUntil = Number.MAX_SAFE_INTEGER;
        event.preventDefault();
        closeAquaLaunchpadFolder(openFolderId, true);
        return;
      }
      event.preventDefault();
      const isFolder = tile.hasAttribute('data-lp-folder');
      const id = isFolder ? '' : tile.dataset.lpId;
      const folderId = isFolder ? tile.dataset.lpFolder : '';
      const folderParent = !isFolder ? tile.dataset.lpFolderParent || '' : '';
      const sourceToken = isFolder ? getAquaLaunchpadFolderToken(folderId) : id;
      tile.classList.add('is-held');
      aquaLaunchpadDrag = {
        pointerId:event.pointerId,
        pointerType:event.pointerType,
        startX:event.clientX,
        startY:event.clientY,
        lastX:event.clientX,
        lastY:event.clientY,
        id,
        folderId,
        folderParent,
        sourceToken,
        sourceElement:tile,
        baseRootOrder:aquaLaunchpadLayout.order.slice(),
        baseFolderItems:folderParent ? (getAquaLaunchpadFolder(folderParent)?.items || []).slice() : null,
        previewRootOrder:aquaLaunchpadLayout.order.slice(),
        previewFolderItems:folderParent ? (getAquaLaunchpadFolder(folderParent)?.items || []).slice() : null,
        active:false,
        holdTimer:null,
        previewTargetKey:'',
        previewTargetToken:'',
        previewFolderParent:'',
        previewAfter:false,
        previewPage:0,
      };
      if(event.pointerType === 'touch'){
        aquaLaunchpadDrag.holdTimer = window.setTimeout(()=>startAquaLaunchpadDrag(aquaLaunchpadDrag?.lastX ?? event.clientX, aquaLaunchpadDrag?.lastY ?? event.clientY), 300);
      }
      return;
    }
    const pageMain = event.target.closest('.aqua-launchpad-page-main');
    if(pageMain){
      aquaLaunchpadSwipe = { pointerId:event.pointerId, pointerType:event.pointerType, startX:event.clientX, startY:event.clientY, page: aquaLaunchpadLayout.page };
    }
  });

  document.addEventListener('pointermove', event=>{
    if(aquaLaunchpadDrag && event.pointerId === aquaLaunchpadDrag.pointerId){
      const drag = aquaLaunchpadDrag;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if(!drag.active && drag.pointerType === 'touch' && Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.35){
        if(drag.holdTimer) clearTimeout(drag.holdTimer);
        event.preventDefault();
        setAquaLaunchpadPage(aquaLaunchpadLayout.page + (dx < 0 ? 1 : -1));
        aquaLaunchpadSuppressClickUntil = Date.now() + 450;
        aquaLaunchpadSuppressBackgroundClickUntil = Date.now() + 180;
        if(drag.id) aquaLaunchpadSuppressClickIds.add(drag.id);
        if(drag.folderId) aquaLaunchpadSuppressClickFolderIds.add(drag.folderId);
        drag.sourceElement?.classList.remove('is-held');
        aquaLaunchpadDrag = null;
        return;
      }
      if(!drag.active && drag.pointerType !== 'touch' && Math.hypot(dx, dy) > 8){
        if(drag.holdTimer) clearTimeout(drag.holdTimer);
        event.preventDefault();
        startAquaLaunchpadDrag(event.clientX, event.clientY);
      }
      if(drag.active){
        event.preventDefault();
        updateAquaLaunchpadDragPosition(event.clientX, event.clientY);
        updateAquaLaunchpadFolderLeaveTimer(drag);
        const direction = event.clientX < 48 ? -1 : (event.clientX > window.innerWidth - 48 ? 1 : 0);
        if(direction && direction !== aquaLaunchpadEdgeDirection){
          if(aquaLaunchpadEdgeTimer) clearTimeout(aquaLaunchpadEdgeTimer);
          aquaLaunchpadEdgeTimer = null;
          aquaLaunchpadEdgeDirection = direction;
        }
        if(direction && !aquaLaunchpadEdgeTimer){
          const activePage = aquaLaunchpadLayout.page;
          aquaLaunchpadEdgeTimer = window.setTimeout(()=>{
            aquaLaunchpadEdgeTimer = null;
            aquaLaunchpadEdgeDirection = 0;
            if(aquaLaunchpadDrag && aquaLaunchpadDrag.active && aquaLaunchpadLayout.page === activePage){
              setAquaLaunchpadPage(activePage + direction);
            }
          }, 450);
        } else if(!direction && aquaLaunchpadEdgeTimer){
          clearTimeout(aquaLaunchpadEdgeTimer);
          aquaLaunchpadEdgeTimer = null;
          aquaLaunchpadEdgeDirection = 0;
        }
      }
      return;
    }
    if(aquaLaunchpadSwipe && event.pointerId === aquaLaunchpadSwipe.pointerId){
      const dx = event.clientX - aquaLaunchpadSwipe.startX;
      const dy = event.clientY - aquaLaunchpadSwipe.startY;
      if(Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) event.preventDefault();
    }
  }, { passive:false });

  document.addEventListener('pointerup', event=>{
    if(aquaLaunchpadFolderClosePointerId === event.pointerId){
      aquaLaunchpadFolderClosePointerId = null;
      aquaLaunchpadSuppressBackgroundClickUntil = Date.now() + 500;
    }
    if(aquaLaunchpadDrag && event.pointerId === aquaLaunchpadDrag.pointerId){
      const drag = aquaLaunchpadDrag;
      if(drag.active){
        const target = document.elementFromPoint(event.clientX, event.clientY);
        const dropTile = target && target.closest ? target.closest('[data-lp-id]') : null;
        const dropFolder = target && target.closest ? target.closest('[data-lp-folder]') : null;
        commitAquaLaunchpadDrop(drag, target, event.clientX, event.clientY);
        renderAquaLaunchpad();
        aquaLaunchpadSuppressClickUntil = Date.now() + 450;
        if(drag.id) aquaLaunchpadSuppressClickIds.add(drag.id);
        if(drag.folderId) aquaLaunchpadSuppressClickFolderIds.add(drag.folderId);
        if(dropTile) aquaLaunchpadSuppressClickIds.add(dropTile.dataset.lpId);
        if(dropFolder) aquaLaunchpadSuppressClickFolderIds.add(dropFolder.dataset.lpFolder);
      }
      clearAquaLaunchpadDragState();
      return;
    }
    if(aquaLaunchpadSwipe && event.pointerId === aquaLaunchpadSwipe.pointerId){
      const swipe = aquaLaunchpadSwipe;
      const dx = event.clientX - swipe.startX;
      const dy = event.clientY - swipe.startY;
      if(Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2){
        setAquaLaunchpadPage(swipe.page + (dx < 0 ? 1 : -1));
        aquaLaunchpadSuppressClickUntil = Date.now() + 300;
        aquaLaunchpadSuppressBackgroundClickUntil = Date.now() + 180;
      }
      aquaLaunchpadSwipe = null;
    }
    if(aquaLaunchpadDrag && event.pointerId === aquaLaunchpadDrag.pointerId){
      if(aquaLaunchpadDrag.holdTimer) clearTimeout(aquaLaunchpadDrag.holdTimer);
      aquaLaunchpadDrag = null;
    }
  });

  document.addEventListener('pointercancel', event=>{
    if(aquaLaunchpadFolderClosePointerId === event.pointerId){
      aquaLaunchpadFolderClosePointerId = null;
      aquaLaunchpadSuppressBackgroundClickUntil = 0;
    }
    if((aquaLaunchpadDrag && event.pointerId === aquaLaunchpadDrag.pointerId) ||
      (aquaLaunchpadSwipe && event.pointerId === aquaLaunchpadSwipe.pointerId)){
      clearAquaLaunchpadDragState();
      if(aquaLaunchpadRoot && !aquaLaunchpadRoot.hidden) renderAquaLaunchpad();
    }
  });
}

window.addEventListener('resize', ()=>{
  if(!aquaLaunchpadRoot || aquaLaunchpadRoot.hidden) return;
  if(aquaLaunchpadFolderClosingId){
    closeAquaLaunchpadFolder(aquaLaunchpadFolderClosingId, true);
    return;
  }
  renderAquaLaunchpad();
}, { passive:true });
