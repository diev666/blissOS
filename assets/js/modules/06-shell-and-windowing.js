
      function setUser(name){
        const profile = window.BlissUserProfile?.update({ displayName:String(name || '') });
        state.user = profile ? (profile.displayName || null) : (name || null);
        const identity = $('#who');
        if(identity) identity.textContent = state.user || '';
      }

      function showDesktop(){
        window.hideSystemLogin?.();
        $('#login').classList.add('hidden');
        $('#desktop').classList.remove('hidden');
        window.BlissPlatinumControlStrip?.render();
        $('#username').blur();
        themeApplying = true;
        applyWallpaper(state.wallpaper);
        themeApplying = false;
        renderIcons();
        if(state.arrangeDesktopOnFirstStart){
          state.arrangeDesktopOnFirstStart = false;
          requestAnimationFrame(()=>{
            const area = $('#desktopArea');
            const rect = area && area.getBoundingClientRect();
            if(!rect || rect.width <= 0 || rect.height <= 0){
              state.arrangeDesktopOnFirstStart = true;
              return;
            }
            arrangeIcons();
            safeStorage.removeItem(INITIAL_DESKTOP_ARRANGE_KEY);
          });
        }
        renderStartMenu();
        tickClock();
      }
      let logoffInProgress = false;

      function showLogin(playBoot = false){
        state.startupAppsLaunched = false;
        if(isPlatinumSystemMenu()){
          closeBlissOSMenu();
          closeBlissOSAppMenu();
        }
        $('#desktop').classList.add('hidden');
        $('#login').classList.add('hidden');
        const loginShown = window.showSystemLogin?.();
        if(!loginShown){
          $('#login').classList.remove('hidden');
          syncLoginOsButtons();
          $('#username').focus();
        }
        closeTaskbarCalendar();
        updateMatrixEffect();
        if(playBoot && areSystemSoundsEnabled() && SFX.boot && !SFX.boot.played){
          playSfxOnce('boot', { allowPending: true }).then((ok)=>{
            if(!ok && !SFX.boot.played) armBootUnlock();
          });
        }
      }

      function doLogoff(){
        if(logoffInProgress) return;
        logoffInProgress = true;
        if(state.autoPlayTimer){
          clearTimeout(state.autoPlayTimer);
          state.autoPlayTimer = null;
        }
        state.didAutoPlayThisSession = false;
        closeStartMenu();
        closeCtxMenu();
        closeWindowMenu();
        closeTaskbarCalendar();
        closeModal();
        const bootScreenWait = window.showBootScreen ? window.showBootScreen({ duration: 3000 }) : Promise.resolve();
        const logoffWait = playSfxAndWait('logoff');
        Promise.all([bootScreenWait, logoffWait]).finally(()=>{
          showLogin(false);
          if(window.hideBootScreen) window.hideBootScreen();
          logoffInProgress = false;
        });
      }

function getDesktopIconDisplayLabel(label, maxLength=28){
  const fullLabel = String(label || '');
  if(fullLabel.length <= maxLength) return fullLabel;
  const extensionMatch = fullLabel.match(/(\.[^./\\\s]{1,10})$/);
  const extension = extensionMatch ? extensionMatch[1] : '';
  const suffix = extension ? `…${extension}` : '…';
  const name = extension ? fullLabel.slice(0, -extension.length) : fullLabel;
  const prefixLength = Math.max(1, maxLength - suffix.length);
  return `${name.slice(0, prefixLength).trimEnd()}${suffix}`;
}

function eventPathMatchesSelector(event, selector){
  const path = typeof event?.composedPath === 'function' ? event.composedPath() : [];
  if(path.some(node=>node?.nodeType === 1 && node.matches?.(selector))) return true;
  const target = getEventTargetEl(event);
  return !!target?.closest?.(selector);
}

function getDesktopProjectionMetrics(width, height, count){
  const probe = document.createElement('div');
  probe.className = 'icon';
  probe.style.visibility = 'hidden';
  $('#iconGrid').appendChild(probe);
  const tileWidth = probe.offsetWidth;
  const tileHeight = probe.offsetHeight;
  probe.remove();
  const margin = 6;
  const theme = getCurrentOsThemeChoice();
  const gapX = theme === 'bliss98' ? 4 : (theme === 'blissaqua' ? 6 : 8);
  const gapY = theme === 'bliss98' ? 3 : (theme === 'blissaqua' ? 2 : 4);
  const stepX = tileWidth + gapX;
  const stepY = tileHeight + gapY;
  const cols = Math.max(1, Math.floor((width - tileWidth - margin * 2) / stepX) + 1);
  const visibleRows = Math.max(1, Math.floor((height - tileHeight - margin * 2) / stepY) + 1);
  const overflow = count > cols * visibleRows;
  const rows = overflow ? Math.max(visibleRows, Math.ceil(count / cols)) : visibleRows;
  return { width, height, tileWidth, tileHeight, margin, stepX, stepY, cols, rows, visibleRows, overflow };
}

function getOrganizedDesktopPosition(index, metrics){
  const col = Math.floor(index / metrics.rows);
  const row = index % metrics.rows;
  const x = shouldAlignDesktopIconsRight()
    ? metrics.width - metrics.margin - metrics.tileWidth - col * metrics.stepX
    : metrics.margin + col * metrics.stepX;
  return { x: Math.max(0, Math.floor(x)), y: metrics.margin + row * metrics.stepY };
}

function desktopPositionsOverlap(a, b, metrics){
  return a.x < b.x + metrics.tileWidth && a.x + metrics.tileWidth > b.x
    && a.y < b.y + metrics.tileHeight && a.y + metrics.tileHeight > b.y;
}

function getPlatinumTrashFallbackPosition(metrics, reserved){
  const cols = Math.max(1, metrics.cols);
  const rows = Math.max(1, Math.min(metrics.visibleRows || metrics.rows, metrics.rows));
  const margin = metrics.margin;
  for(let row = rows - 1; row >= 0; row--){
    for(let col = 0; col < cols; col++){
      const candidate = {
        x: metrics.width - margin - metrics.tileWidth - col * metrics.stepX,
        y: margin + row * metrics.stepY,
      };
      const fits = candidate.x >= 0 && candidate.y >= 0
        && candidate.x + metrics.tileWidth <= metrics.width
        && candidate.y + metrics.tileHeight <= metrics.height;
      if(fits && !reserved.some(other => desktopPositionsOverlap(candidate, other, metrics))){
        return candidate;
      }
    }
  }
  return null;
}

function renderIcons(){
  const grid = $('#iconGrid');
  if(!grid) return;
  while(grid.firstChild) grid.removeChild(grid.firstChild);

  APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).forEach(app => ensureFsItemForApp(app.id, { save: false }));
  const areaEl = $('#desktopArea');
  const areaRect = areaEl ? areaEl.getBoundingClientRect() : { width: 0, height: 0 };
  const iconPosCache = loadIconPositions();
  const defaultLayout = getDefaultIconLayout();

  const orderedIds = APPS.filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app)).map(app => app.id);
  const orderIndex = new Map(orderedIds.map((id, idx) => [id, idx]));

  const rootItems = Object.values(state.fs.items || {}).filter(isDesktopVisibleItem).sort((a, b) => {
    const ia = orderIndex.has(a.id) ? orderIndex.get(a.id) : 1e6;
    const ib = orderIndex.has(b.id) ? orderIndex.get(b.id) : 1e6;
    if(ia !== ib) return ia - ib;
    const ca = a.createdAt || 0;
    const cb = b.createdAt || 0;
    if(ca !== cb) return ca - cb;
    return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
  });

  let metrics = getDesktopProjectionMetrics(grid.clientWidth, grid.clientHeight, rootItems.length);
  grid.style.overflowY = metrics.overflow ? 'auto' : 'visible';
  grid.style.overflowX = 'hidden';
  if(metrics.overflow){
    metrics = getDesktopProjectionMetrics(grid.clientWidth, grid.clientHeight, rootItems.length);
  }
  const savedOrder = loadDesktopArrangeOrder();
  const currentIds = new Set(rootItems.map(item => item.id));
  const arrangedIds = savedOrder
    ? [...savedOrder.filter(id => currentIds.has(id)), ...rootItems.map(item => item.id).filter(id => !savedOrder.includes(id))]
    : null;
  const arrangedIndex = arrangedIds
    ? new Map(arrangedIds.map((id, index) => [id, index]))
    : null;
  const positions = new Map();
  const reserved = [];
  if(arrangedIndex){
    rootItems.forEach(item => positions.set(item.id, getOrganizedDesktopPosition(arrangedIndex.get(item.id), metrics)));
  } else {
    const pending = [];
    rootItems.forEach((item, index) => {
      const saved = iconPosCache[item.id];
      const legacy = Number.isFinite(item.x) && Number.isFinite(item.y) ? { x: item.x, y: item.y } : null;
      const base = saved || (getCurrentOsThemeChoice() === 'bliss98' || !isAppLikeItem(item) ? legacy : null)
        || defaultLayout[item.id] || legacyDefaultIconPos(index);
      const pos = { x: Math.floor(base.x), y: Math.floor(base.y) };
      const fits = pos.x >= 0 && pos.y >= 0
        && pos.x + metrics.tileWidth <= metrics.width
        && pos.y + metrics.tileHeight <= metrics.height;
      if(fits && !reserved.some(other => desktopPositionsOverlap(pos, other, metrics))){
        positions.set(item.id, pos);
        reserved.push(pos);
      } else {
        pending.push(item);
      }
    });
    pending.forEach(item => {
      let pos;
      if(item.id === 'trash' && getCurrentOsThemeChoice() === 'blissos'){
        pos = getPlatinumTrashFallbackPosition(metrics, reserved);
      }
      for(let index = 0; index < metrics.cols * metrics.rows; index++){
        if(pos) break;
        const candidate = getOrganizedDesktopPosition(index, metrics);
        if(!reserved.some(other => desktopPositionsOverlap(candidate, other, metrics))){
          pos = candidate;
          break;
        }
      }
      if(!pos){
        pos = getOrganizedDesktopPosition(reserved.length, metrics);
      }
      positions.set(item.id, pos);
      reserved.push(pos);
    });
  }
  const fragment = document.createDocumentFragment();

  rootItems.forEach((item, idx) => {
    const id = item.id;
    const el = document.createElement('div');
    el.className = 'icon';
    el.tabIndex = 0;
    el.dataset.appId = id;
    el.dataset.itemType = item.type || 'app';
    if(item.type === 'folder') el.dataset.folderId = id;

    const placed = positions.get(id);
    el.style.left = placed.x + 'px';
    el.style.top = placed.y + 'px';

    const label = getFsItemLabel(item);
    const displayLabel = getDesktopIconDisplayLabel(label);
    const iconSize = state.settings.largeDesktopIcons !== false ? 50 : 36;
    const iconBoxSize = iconSize + 2;
    const iconHtml = getFsIconHtml(item, label, iconSize);
    el.innerHTML = `
      <div class="desktop-icon-art" style="width:${iconBoxSize}px;height:${iconBoxSize}px;display:flex;align-items:center;justify-content:center;">${iconHtml}</div>
      <span>${escapeHTML(displayLabel)}</span>
    `;

    if(state.trash.has(id)) el.classList.add('trashed');

    el.addEventListener('click', (e)=>{
      e.stopPropagation();
      if(el.dataset.dragged === '1'){
        el.dataset.dragged = '0';
        return;
      }
      selectIcon(id);
    });

    el.addEventListener('focus', ()=>selectIcon(id));

    el.addEventListener('dblclick', (e)=>{
      e.stopPropagation();
      if(item.type === 'folder'){
        openFolderWindow(id, { sourceEl: el, fromDesktop: true });
        return;
      }
      if(item.type === 'txt'){
        openTxtFileWindow(id, { sourceEl: el, fromDesktop: true });
        return;
      }
      openIconById(id, { sourceEl: el, fromDesktop: true });
    });

    makeIconDraggable(el);
    el.addEventListener('contextmenu', (ev)=>{
      ev.preventDefault();
      ev.stopPropagation();
      const iconGrid = document.getElementById('iconGrid');
      if(!el.classList.contains('selected')){
        if(iconGrid) iconGrid.querySelectorAll('.icon.selected').forEach(selected => selected.classList.remove('selected'));
        el.classList.add('selected');
        state.selectedIconId = id;
      }
      const selectedIds = iconGrid
        ? Array.from(iconGrid.querySelectorAll('.icon.selected')).map(selected => selected.dataset.appId).filter(Boolean)
        : [id];
      openCtxMenu(ev.clientX, ev.clientY, 'icon', id, { itemType: item.type, parentId: null, selectedIds });
    });
    installLongPress(el, ()=>({ target:'icon', appId: id, itemType: item.type, parentId: null }));
    fragment.appendChild(el);
  });

  grid.appendChild(fragment);
  grid.dataset.layoutViewportWidth = String(Math.round(areaRect.width));
  grid.dataset.layoutViewportHeight = String(Math.round(areaRect.height));
  applyDesktopIconsVisibility();
}
      function clearIconSelectionExcept(containerEl){
        $$('.icon.selected').forEach(el => {
          if(!containerEl || !containerEl.contains(el)){
            el.classList.remove('selected');
          }
        });
      }

      function clearAllIconSelection(){
        state.selectedIconId = null;
        $$('.icon.selected').forEach(el => el.classList.remove('selected'));
      }

      function selectIcon(id, containerEl){
        if(containerEl) clearIconSelectionExcept(containerEl);
        state.selectedIconId = id;
        $$('.icon').forEach(i => {
          const inScope = !containerEl || containerEl.contains(i);
          i.classList.toggle('selected', inScope && i.dataset.appId === id);
        });
      }

      function makeIconDraggable(iconEl){
        let down = false;
        let dragging = false;
        let pointerId = null;
        let movedToLayer = false;
        let lastEvent = null;

        let startX = 0, startY = 0;
        let group = [];
        let startPositions = []; // { el, id, x, y }

        // group bounds + allowed delta range
        let dxMin = 0, dxMax = 0, dyMin = 0, dyMax = 0;

        const dragLayer = $('#dragLayer');
        const onWindowBlur = ()=>{
          endDrag(lastEvent, true);
        };
        const endDrag = (e, cancel)=>{
          if(!down) return;
          if(pointerId !== null && e && e.pointerId !== pointerId) return;

          down = false;
          if(pointerId !== null){
            try{ iconEl.releasePointerCapture(pointerId); } catch {}
          }
          document.removeEventListener('pointermove', onPointerMove);
          document.removeEventListener('pointerup', onPointerUp);
          document.removeEventListener('pointercancel', onPointerUp);
          window.removeEventListener('blur', onWindowBlur);

          document.body.classList.remove('dragging');

	          if(dragging && !cancel && e){
	            const ids = startPositions.map(p => p.id);
	            const dragEls = startPositions.map(p => p.el);
	            const iconPosCache = loadIconPositions();
	            ids.forEach(id => { ensureFsItemForApp(id, { save: false }); });

            const draggingTrashIcon = ids.includes('trash');
            if(!draggingTrashIcon && (
              isOverTrashWindow(e.clientX, e.clientY) ||
              isOverTrash(e.clientX, e.clientY) ||
              isOverDockTrashAt(e.clientX, e.clientY)
            )){
              restoreGroupLayer();
              moveIconsToTrash(ids);
	            } else if(isOverGamesWindow(e.clientX, e.clientY)){
	              addToFolder('games', ids);
	              ids.forEach(id => { delete iconPosCache[id]; });
	              debounceIconSave(()=> saveIconPositions(iconPosCache));
	              restoreGroupLayer();
	              renderIcons();
	              renderGamesWindow();
	            } else {
	              const dockTarget = getDockDropTargetAt(e.clientX, e.clientY);
	              if(dockTarget){
	                restoreGroupLayer();
	                const entries = ids.map(id => {
	                  if(id === 'trash') return { type:'trash', refId:'trash' };
	                  const fsItem = getFsItem(id);
	                  if(fsItem && (fsItem.type === 'folder' || fsItem.type === 'txt')) return { type: fsItem.type, refId: id };
	                  return { type:'app', refId: id };
	                });
	                addDockItemsAt(entries, dockTarget.index);
	              } else {
	                const seekerTarget = getSeekerDropTargetAt(e.clientX, e.clientY, dragEls, ids);
	                if(seekerTarget){
	                  restoreGroupLayer();
	                  if(seekerTarget.kind === 'trash'){
	                    moveIconsToTrash(ids);
	                  } else if(seekerTarget.kind === 'folder'){
	                    moveDraggedItemsToFolderTarget(ids, seekerTarget.folderId, {
	                      iconPosCache,
	                      preferredPos: { x: 20, y: 20 },
	                    });
	                  }
	                } else {
	                  const folderTarget = getFolderDropTargetAt(e.clientX, e.clientY, dragEls, ids);
	                  if(folderTarget){
	                    restoreGroupLayer();
	                    let moved = false;
	                    ids.forEach(id => {
	                      if(moveItemToFolder(id, folderTarget.id, { save: false, iconPosCache, preferredPos: { x: 0, y: 0 } })){
	                        moved = true;
	                      }
	                    });
	                    saveIconPositions(iconPosCache);
	                    saveDesktopFs();
	                    renderIcons();
	                    if(moved) refreshOpenFolderWindows();
	                  } else {
	                    restoreGroupLayer();
	                    const metrics = getGridMetrics();
	                    const occupied = state.gridSnap
	                      ? buildOccupiedFromFs(null, ids, metrics, { visibleOnly: true })
	                      : null;

	                    startPositions.forEach(p => {
	                      const dx = e.clientX - startX;
	                      const dy = e.clientY - startY;
	                      let x = p.x + dx;
	                      let y = p.y + dy;
	                      let placed;
	                      if(state.gridSnap){
	                        placed = placeOnFreeCell(x, y, occupied, metrics);
	                      } else {
	                        const clamped = clampIconPos(x, y);
	                        placed = { x: clamped.x, y: clamped.y };
	                      }
	                      p.el.style.left = placed.x + 'px';
	                      p.el.style.top = placed.y + 'px';
	                      p.el.style.transform = '';
	                      p.el.dataset.dragged = '1';
	                    });

	                    // A drag is an explicit manual layout. Snapshot this theme only;
	                    // viewport projections and the legacy filesystem remain untouched.
	                    $('#iconGrid').querySelectorAll('.icon').forEach(el => {
	                      iconPosCache[el.dataset.appId] = {
	                        x: parseInt(el.style.left || '0', 10),
	                        y: parseInt(el.style.top || '0', 10)
	                      };
	                    });
	                    clearDesktopArrangeOrder();
	                    saveIconPositions(iconPosCache);
	                  }
	                }
	              }
	            }
	          } else if(dragging){
	            restoreGroupLayer();
	          }

          if(dragging){
            startPositions.forEach(p => {
              p.el.style.transform = '';
              p.el.dataset.dragged = '1';
            });
          }
	          clearDockDropPreview();
	          setDockDropHighlight(false);
	          clearSeekerDropPreview();

	          dragging = false;
	          pointerId = null;
	        };
        const onPointerDown = (e)=>{
          if($('#desktop').classList.contains('hidden')) return;
          if(e.pointerType === 'mouse' && e.button !== 0) return;

          e.stopPropagation();
          closeStartMenu();
          closeCtxMenu();

          // If multiple icons are selected and the one we grabbed is selected, drag the whole group.
          const gridEl = $('#iconGrid');
          clearIconSelectionExcept(gridEl);
          const selectedEls = gridEl ? Array.from(gridEl.querySelectorAll('.icon.selected')) : [];
          const isSelected = iconEl.classList.contains('selected');
          if(selectedEls.length > 1 && isSelected){
            group = selectedEls;
          } else {
            // Otherwise, single-select the grabbed icon
            selectIcon(iconEl.dataset.appId, gridEl);
            group = [iconEl];
          }

          down = true;
          dragging = false;
          pointerId = e.pointerId;
          try{ iconEl.setPointerCapture(pointerId); } catch {}
          startX = e.clientX;
          startY = e.clientY;
          movedToLayer = false;

          // Snapshot starting positions
          startPositions = group.map(el => ({
            el,
            id: el.dataset.appId,
            x: parseInt(el.style.left || '0', 10),
            y: parseInt(el.style.top || '0', 10)
          }));

          // Compute bounds in desktop coordinates (relative to desktopArea)
          const area = $('#desktopArea').getBoundingClientRect();
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          startPositions.forEach(p => {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x + ICON_SIZE.w);
            maxY = Math.max(maxY, p.y + ICON_SIZE.h);
          });

          // Keep desktop icons inside the work area horizontally. The BlissOS Dock overlaps
          // the reserved bottom inset, so dragging there needs the full desktop height.
          dxMin = -minX;
          dxMax = (Math.floor(area.width - 6) - maxX);
          dyMin = -minY;
          const desktopBottom = isBlissOS()
            ? Math.min(window.innerHeight, $('#desktop').getBoundingClientRect().bottom)
            : area.bottom;
          dyMax = Math.floor(desktopBottom - area.top - 6) - maxY;

          // Prevent accidental post-drag clicks
          group.forEach(el => (el.dataset.dragged = '0'));

          document.body.classList.add('dragging');
          document.addEventListener('pointermove', onPointerMove);
          document.addEventListener('pointerup', onPointerUp);
          document.addEventListener('pointercancel', onPointerUp);
          window.addEventListener('blur', onWindowBlur);

          e.preventDefault();
        };

        const moveGroupToLayer = ()=>{
          if(movedToLayer || !dragLayer) return;
          dragLayer.classList.add('active');
          group.forEach(el => {
            dragLayer.appendChild(el);
            el.style.zIndex = '9999';
          });
          movedToLayer = true;
        };

        const restoreGroupLayer = ()=>{
          if(!movedToLayer) return;
          const grid = $('#iconGrid');
          group.forEach(el => {
            grid.appendChild(el);
            el.style.zIndex = '';
          });
          if(dragLayer) dragLayer.classList.remove('active');
          movedToLayer = false;
        };

        const onPointerMove = (e)=>{
          if(!down) return;
          if(pointerId !== null && e.pointerId !== pointerId) return;
          lastEvent = e;

          const dxRaw = e.clientX - startX;
          const dyRaw = e.clientY - startY;

          if(!dragging && (Math.abs(dxRaw) + Math.abs(dyRaw) > 4)){
            dragging = true;
            moveGroupToLayer();
          }
          if(!dragging) return;

          // Clamp movement so the whole group stays within the desktop
          const dx = clamp(dxRaw, dxMin, dxMax);
          const dy = clamp(dyRaw, dyMin, dyMax);

          // Use transform for smooth GPU-accelerated movement during drag
          startPositions.forEach(p => {
            p.el.style.transform = `translate(${dx}px, ${dy}px)`;
          });
	          if(isBlissOS()){
	            const overDockTrash = isOverDockTrashAt(e.clientX, e.clientY);
	            const dockTarget = overDockTrash ? null : getDockDropTargetAt(e.clientX, e.clientY);
	            if(dockTarget){
	              setDockDropPreview(dockTarget.index);
	              setDockDropHighlight(true);
	            } else {
	              clearDockDropPreview();
	              setDockDropHighlight(false);
	            }
	          }
	          const seekerTarget = getSeekerDropTargetAt(e.clientX, e.clientY, group, startPositions.map(p => p.id));
	          setSeekerDropPreview(seekerTarget);

	          e.preventDefault();
	        };

        const onPointerUp = (e)=>{
          endDrag(e, false);
        };

        // Pointer events handle mouse + touch + pen
        iconEl.addEventListener('pointerdown', onPointerDown);
      }

      $('#desktopArea').addEventListener('click', (e)=>{
        // If a selection drag just happened, do not treat it as a click
        if($('#desktopArea').dataset.selDragged === '1'){
          $('#desktopArea').dataset.selDragged = '0';
          return;
        }
        if(eventPathMatchesSelector(e, '.window')) return;
        state.selectedIconId = null;
        $$('.icon').forEach(i=>i.classList.remove('selected'));
        closeStartMenu();
        closeCtxMenu();
        const previouslyActiveWindowId = state.activeWindowId;
        if(previouslyActiveWindowId) setGameRuntimeFocused(previouslyActiveWindowId, false, 'desktop');
        state.activeWindowId = null;
        notifyGameRuntimeWindowFocusChange();
        $$('.window').forEach(winEl=>{
          winEl.classList.remove('active');
          winEl.dataset.active = '0';
          const tb = winEl.querySelector('.titlebar');
          if(tb){
            if(winEl.classList.contains('aqua-game-window-v2')) tb.style.removeProperty('filter');
            else tb.style.filter = 'grayscale(0.35) brightness(0.9)';
          }
        });
        $$('.task-item.active, .task-item.pressed').forEach(task=>task.classList.remove('active','pressed'));
        state.activeAppId = 'bliss';
        updateBlissOSActiveApp();
      });

      // Right-click / two-finger click on desktop
      $('#desktopArea').addEventListener('contextmenu', (e)=>{
        if($('#desktop').classList.contains('hidden')) return;
        if(eventPathMatchesSelector(e, '.icon, .window')) return;
        e.preventDefault();
        openCtxMenu(e.clientX, e.clientY, 'desktop', null);
      });

      // Long-press on desktop (mobile/touch)
      installLongPress($('#desktopArea'), ()=>({ target:'desktop', appId:null }));

      // Rubber-band selection (Windows 98 style)
      (function installRubberbandSelection(){
        const areaEl = $('#desktopArea');
        const rb = $('#rubberband');
        if(!areaEl || !rb) return;

        let down = false;
        let active = false;
        let pointerId = null;
        let startX = 0, startY = 0;
        let lastRect = null;

        function rectFrom(aX, aY, bX, bY){
          const x1 = Math.min(aX, bX);
          const y1 = Math.min(aY, bY);
          const x2 = Math.max(aX, bX);
          const y2 = Math.max(aY, bY);
          return { x:x1, y:y1, w:(x2-x1), h:(y2-y1) };
        }

        function intersects(r, elRect){
          return !(elRect.right < r.x || elRect.left > (r.x + r.w) || elRect.bottom < r.y || elRect.top > (r.y + r.h));
        }

        function updateRubberband(r){
          rb.style.left = r.x + 'px';
          rb.style.top = r.y + 'px';
          rb.style.width = r.w + 'px';
          rb.style.height = r.h + 'px';
        }

        function clearRubberband(){
          rb.classList.add('hidden');
          rb.style.width = '0px';
          rb.style.height = '0px';
          lastRect = null;
          document.body.classList.remove('dragging');
        }

        function selectByRect(r){
          // Select icons whose bounding boxes intersect with the rubberband rect
          const icons = $$('.icon');
          icons.forEach(icon => {
            const rect = icon.getBoundingClientRect();
            const area = areaEl.getBoundingClientRect();
            const rel = {
              left: rect.left - area.left,
              right: rect.right - area.left,
              top: rect.top - area.top,
              bottom: rect.bottom - area.top,
            };
            const hit = intersects(r, rel);
            icon.classList.toggle('selected', hit);
          });
        }

        const onPointerDown = (e)=>{
          if($('#desktop').classList.contains('hidden')) return;
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          // Don't start a box if user is interacting with icons/windows/menus
          if(eventPathMatchesSelector(e, '.icon, .window, #startMenu, #ctxMenu')) return;

          down = true;
          active = false;
          pointerId = e.pointerId;

          const area = areaEl.getBoundingClientRect();
          startX = e.clientX - area.left;
          startY = e.clientY - area.top;

          try{ areaEl.setPointerCapture(pointerId); } catch {}
        };

        const onPointerMove = (e)=>{
          if(!down) return;
          if(pointerId !== null && e.pointerId !== pointerId) return;

          const area = areaEl.getBoundingClientRect();
          const curX = e.clientX - area.left;
          const curY = e.clientY - area.top;

          const dx = curX - startX;
          const dy = curY - startY;

          // Activate after small movement threshold
          if(!active && (Math.abs(dx) + Math.abs(dy) > 6)){
            active = true;
            rb.classList.remove('hidden');
            document.body.classList.add('dragging');
            // Close menus
            closeStartMenu();
            closeCtxMenu();
            // Clear single selection
            state.selectedIconId = null;
          }
          if(!active) return;

          e.preventDefault();

          const r = rectFrom(startX, startY, curX, curY);
          lastRect = r;
          updateRubberband(r);
          selectByRect(r);
        };

        const onPointerUp = (e)=>{
          if(!down) return;
          if(pointerId !== null && e.pointerId !== pointerId) return;

          down = false;
          try{ areaEl.releasePointerCapture(e.pointerId); } catch {}

          if(active){
            // Prevent click clear right after box select
            areaEl.dataset.selDragged = '1';
            active = false;
            clearRubberband();
          }
          pointerId = null;
        };

        areaEl.addEventListener('pointerdown', onPointerDown);
        areaEl.addEventListener('pointermove', onPointerMove);
        areaEl.addEventListener('pointerup', onPointerUp);
        areaEl.addEventListener('pointercancel', onPointerUp);
      })();

      function renderStartMenu(){
        const list = $('#startList');
        if(!list) return;
        list.textContent = '';
        const fragment = document.createDocumentFragment();
        const dockSettingsLabelKey = state.settings.theme === 'blissos' && !state.settings.blissosAqua
          ? 'settings.tab.controlStrip'
          : 'settings.tab.dock';

        const settingsTabsAll = [
          { id:'general', icon:'./assets/themes/bliss98/icons/computer.png', labelKey:'settings.tab.general' },
          { id:'language', icon:'./assets/themes/bliss98/icons/language.png', labelKey:'settings.tab.language' },
          { id:'appearance', icon:'./assets/themes/bliss98/icons/appearance.png', labelKey:'settings.tab.appearance' },
          { id:'dock', icon:'./assets/themes/blissos/icons/dock.png', labelKey:dockSettingsLabelKey },
          { id:'sound', icon:'./assets/themes/bliss98/icons/sound.png', labelKey:'settings.tab.sound' },
          { id:'system', icon:'./assets/themes/bliss98/icons/system.png', labelKey:'settings.tab.system' },
          { id:'performance', icon:'./assets/shared/icons/performance.png', labelKey:'settings.tab.performance' },
        ];
        const settingsTabs = (state.settings.theme === 'blissos')
          ? settingsTabsAll
          : settingsTabsAll.filter(tab => tab.id !== 'dock');

        const makeAppItem = (appId)=>{
          const app = getAppById(appId);
          if(!app) return null;
          const label = getIconLabel(app);
          const item = document.createElement('div');
          item.className = 'menu-item';
          item.innerHTML = `
            <div style="width:18px;height:18px;display:flex;align-items:center;justify-content:center;">${getThemedIconHtml(app, label, 16)}</div>
            <div>${escapeHTML(label)}</div>
          `;
          item.addEventListener('click', ()=>{
            openApp(app.id);
            closeStartMenu();
          });
          return item;
        };

        const makeSeparator = ()=>{
          const sep = document.createElement('div');
          sep.className = 'menu-sep';
          return sep;
        };

        const makeSettingsItem = ()=>{
          const settingsApp = getAppById('settings') || { id:'settings', icon:'settings', iconFile:'./assets/themes/bliss98/icons/settings.png' };
          const settingsLabel = getIconLabel(settingsApp) || t('app.settings');
          const settingsItem = document.createElement('div');
          settingsItem.className = 'menu-item has-sub start-menu-has-sub';
          settingsItem.tabIndex = 0;
          settingsItem.dataset.startMain = 'settings';
          const settingsSubmenu = settingsTabs.map(tab => {
            const tabLabel = t(tab.labelKey);
            return `
              <div class="menu-item start-sub-item" data-start-settings-tab="${tab.id}" role="menuitem" tabindex="-1">
                <span style="width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;">${getThemedIconHtml({ icon:'settings', id:`start-settings-${tab.id}`, iconFile:tab.icon }, tabLabel, 16)}</span>
                <span>${escapeHTML(tabLabel)}</span>
              </div>
            `;
          }).join('');
          settingsItem.innerHTML = `
            <span style="width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;">${getThemedIconHtml(settingsApp, settingsLabel, 16)}</span>
            <span>${escapeHTML(settingsLabel)}</span>
            <button class="menu-arrow start-sub-trigger" type="button" aria-label="${escapeHTML(settingsLabel)} submenu" aria-expanded="false">▶</button>
            <div class="menu-sub start-submenu" role="menu" aria-label="${escapeHTML(settingsLabel)}">
              ${settingsSubmenu}
            </div>
          `;
          settingsItem.addEventListener('click', (e)=>{
            const subItem = e.target && e.target.closest ? e.target.closest('[data-start-settings-tab]') : null;
            if(subItem && subItem.dataset && subItem.dataset.startSettingsTab){
              e.stopPropagation();
              openSettingsAndTab(subItem.dataset.startSettingsTab);
              closeStartMenu();
              return;
            }
            if(e.target.closest('.start-sub-trigger')){ e.stopPropagation(); const open = settingsItem.classList.toggle('submenu-open'); e.target.closest('.start-sub-trigger').setAttribute('aria-expanded', String(open)); return; }
            e.stopPropagation();
            openApp('settings');
            closeStartMenu();
          });
          return settingsItem;
        };

        const makeDocumentsItem = ()=>{
          const docsLabel = t('seeker.section.documents');
          const docsIcon = getThemedIconHtml(
            { id:'start-docs-menu', icon:'folder', iconFile:'./assets/themes/bliss98/icons/documents.png' },
            docsLabel,
            16
          );
          const txtDocs = Object.values(state.fs.items || {})
            .filter(item => item && item.type === 'txt' && !state.trash.has(item.id))
            .map(item => {
              const label = getFsItemLabel(item);
              return {
                kind: 'txt',
                id: item.id,
                label,
                iconHtml: getThemedIconHtml(
                  { id:`start-txt-${item.id}`, icon:'file', iconFile:getTxtIconPath },
                  label,
                  16
                ),
              };
            });
          const poemDocs = POEMS.map(poem => ({
            kind: 'poem',
            id: poem.id,
            label: getPoemTitle(poem),
            iconHtml: getThemedIconHtml(
              { id:`start-poem-${poem.id}`, icon:'file', iconFile:'./assets/themes/bliss98/icons/poetry2.png' },
              getPoemTitle(poem),
              16
            ),
          }));
          const entries = txtDocs
            .concat(poemDocs)
            .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity:'base' }));
          const docsSubmenu = entries.length
            ? entries.map(entry => `
                <div class="menu-item start-sub-item" data-start-doc-kind="${entry.kind}" data-start-doc-id="${entry.id}" role="menuitem" tabindex="-1">
                  <span style="width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;">${entry.iconHtml}</span>
                  <span>${escapeHTML(entry.label)}</span>
                </div>
              `).join('')
            : `<div class="menu-item start-sub-item disabled" role="menuitem" tabindex="-1"><span>${escapeHTML(t('seeker.empty'))}</span></div>`;
          const docsItem = document.createElement('div');
          docsItem.className = 'menu-item has-sub start-menu-has-sub';
          docsItem.tabIndex = 0;
          docsItem.dataset.startMain = 'documents';
          docsItem.innerHTML = `
            <span style="width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;">${docsIcon}</span>
            <span>${escapeHTML(docsLabel)}</span>
            <button class="menu-arrow start-sub-trigger" type="button" aria-label="${escapeHTML(docsLabel)} submenu" aria-expanded="false">▶</button>
            <div class="menu-sub start-submenu" role="menu" aria-label="${escapeHTML(docsLabel)}">
              ${docsSubmenu}
            </div>
          `;
          docsItem.addEventListener('click', (e)=>{
            const subItem = e.target && e.target.closest ? e.target.closest('[data-start-doc-kind]') : null;
            if(!subItem || !subItem.dataset){
              if(e.target.closest('.start-sub-trigger')){ e.stopPropagation(); const open = docsItem.classList.toggle('submenu-open'); e.target.closest('.start-sub-trigger').setAttribute('aria-expanded', String(open)); return; }
              openApp('seeker'); closeStartMenu(); return;
            }
            const kind = subItem.dataset.startDocKind;
            const id = subItem.dataset.startDocId;
            if(kind === 'txt' && id){
              openIconById(id);
              closeStartMenu();
              return;
            }
            if(kind === 'poem' && id){
              const poem = getPoemById(id);
              if(!poem) return;
              state.poetry.view = 'read';
              state.poetry.currentId = id;
              state.poetry.readLang = state.lang;
              if(typeof rememberSeekerRecent === 'function'){
                rememberSeekerRecent({ kind:'poem', id }, { refresh:false });
              }
              if(!state.windows.has('poetry')){
                openApp('poetry');
              }
              renderPoetryWindow();
              closeStartMenu();
              return;
            }
          });
          return docsItem;
        };

        const makeGamesItem = ()=>{
          const app = getAppById('games');
          const label = getIconLabel(app);
          const item = document.createElement('div');
          item.className = 'menu-item has-sub start-menu-has-sub';
          item.tabIndex = 0;
          item.dataset.startMain = 'games';
          item.innerHTML = `
            <span style="width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;">${getThemedIconHtml(app, label, 16)}</span>
            <span>${escapeHTML(label)}</span>
            <button class="menu-arrow start-sub-trigger" type="button" aria-label="${escapeHTML(label)} submenu" aria-expanded="false">▶</button>
            <div class="menu-sub start-submenu" role="menu" aria-label="${escapeHTML(label)}">
              ${getRegisteredGames().map(game => `<div class="menu-item start-sub-item" data-start-game-id="${escapeHTML(game.id)}" role="menuitem" tabindex="-1"><span style="width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;">${getThemedIconHtml({ ...game, iconFile:getRegisteredGameIconFile(game.id) }, getIconLabel(game), 16)}</span><span>${escapeHTML(getIconLabel(game))}</span></div>`).join('')}
            </div>`;
          item.addEventListener('click', e=>{
            const game = e.target.closest('[data-start-game-id]');
            if(game){ e.stopPropagation(); openGameFromHub(game.dataset.startGameId); closeStartMenu(); return; }
            if(e.target.closest('.start-sub-trigger')){ e.stopPropagation(); const open = item.classList.toggle('submenu-open'); e.target.closest('.start-sub-trigger').setAttribute('aria-expanded', String(open)); return; }
            openApp('games'); closeStartMenu();
          });
          return item;
        };

        const orderedEntries = [
          { type:'app', id:'about' },
          { type:'app', id:'contact' },
          { type:'sep' },
          { type:'app', id:'seeker' },
          { type:'documents' },
          { type:'settings' },
          { type:'games' },
          { type:'app', id:'mediaplayer' },
          { type:'app', id:'music' },
          { type:'app', id:'videos' },
          { type:'app', id:'clothes' },
          { type:'app', id:'poetry' },
          { type:'app', id:'art' },
          { type:'app', id:'diev' },
          { type:'sep' },
          { type:'logoff' },
        ];

        orderedEntries.forEach(entry => {
          if(entry.type === 'sep'){
            fragment.appendChild(makeSeparator());
            return;
          }
          if(entry.type === 'documents'){
            fragment.appendChild(makeDocumentsItem());
            return;
          }
          if(entry.type === 'settings'){
            fragment.appendChild(makeSettingsItem());
            return;
          }
          if(entry.type === 'games'){
            fragment.appendChild(makeGamesItem());
            return;
          }
          if(entry.type === 'logoff'){
            const logout = document.createElement('div');
            logout.className = 'menu-item';
            logout.innerHTML = `<div style="width:18px;height:18px;display:flex;align-items:center;justify-content:center;">${getThemedIconHtml({ icon: 'user', id: 'logout', iconFile: './assets/themes/bliss98/icons/logout.png' }, t('menu.logoff'), 16)}</div><div>${escapeHTML(t('menu.logoff'))}</div>`;
            logout.addEventListener('click', ()=>{ closeStartMenu(); doLogoff(); });
            fragment.appendChild(logout);
            return;
          }
          if(entry.type === 'app' && entry.id){
            const item = makeAppItem(entry.id);
            if(item) fragment.appendChild(item);
          }
        });
        list.appendChild(fragment);
        window.removeEventListener('resize', positionOpenStartSubmenus);
        window.addEventListener('resize', positionOpenStartSubmenus, { passive:true });
        list.onpointerover = e=>{
          const branch = e.target.closest('.start-menu-has-sub');
          if(branch && branch.parentElement === list) positionStartSubmenu(branch);
        };
        if(list._startMenuFocusInHandler){
          list.removeEventListener('focusin', list._startMenuFocusInHandler);
        }
        list._startMenuFocusInHandler = e=>{
          const branch = e.target.closest('.start-menu-has-sub');
          if(branch && branch.parentElement === list) positionStartSubmenu(branch);
          if(e.target.classList.contains('start-sub-item')){
            const panel = e.target.closest('.start-submenu');
            const itemRect = e.target.getBoundingClientRect();
            const panelRect = panel.getBoundingClientRect();
            const scale = panelRect.width / panel.offsetWidth || 1;
            if(itemRect.bottom > panelRect.bottom) panel.scrollTop += (itemRect.bottom - panelRect.bottom) / scale;
            if(itemRect.top < panelRect.top) panel.scrollTop -= (panelRect.top - itemRect.top) / scale;
          }
        };
        list.addEventListener('focusin', list._startMenuFocusInHandler);
        list.onkeydown = e=>{
          const main = e.target.closest('[data-start-main]');
          if(!main) return;
          const submenuItems = Array.from(main.querySelectorAll('.start-sub-item:not(.disabled)'));
          const subIndex = submenuItems.indexOf(e.target);
          if((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.target.classList.contains('start-sub-trigger') || subIndex >= 0)){
            e.preventDefault();
            const next = e.key === 'ArrowDown' ? subIndex + 1 : (subIndex < 0 ? submenuItems.length - 1 : subIndex - 1);
            submenuItems[Math.max(0, Math.min(submenuItems.length - 1, next))]?.focus();
            return;
          }
          if(e.key === 'ArrowRight' && e.target === main){
            e.preventDefault();
            const trigger = main.querySelector('.start-sub-trigger');
            main.classList.add('submenu-open');
            trigger.setAttribute('aria-expanded', 'true');
            trigger.focus();
          } else if(e.key === 'Enter' && e.target === main){
            e.preventDefault();
            main.click();
          } else if(e.key === 'Escape' && main.classList.contains('submenu-open')){
            main.classList.remove('submenu-open');
            main.querySelector('.start-sub-trigger').setAttribute('aria-expanded', 'false');
            main.focus();
            e.stopPropagation();
          }
        };
      }

      function positionOpenStartSubmenus(){
        requestAnimationFrame(()=>{
          if($('#startMenu')?.classList.contains('hidden')) return;
          $$('#startList > .start-menu-has-sub').forEach(branch => positionStartSubmenu(branch));
        });
      }

      function positionStartSubmenu(branch){
        const panel = branch.querySelector(':scope > .start-submenu');
        if(!panel || !$('#startMenu') || $('#startMenu').classList.contains('hidden')) return;
        const previousScrollTop = panel.scrollTop;
        const focusedSubItem = panel.contains(document.activeElement) && document.activeElement.classList.contains('start-sub-item')
          ? document.activeElement
          : null;
        panel.style.setProperty('display', 'block');
        panel.style.setProperty('visibility', 'hidden');
        panel.style.setProperty('max-height', 'none', 'important');
        const parent = branch.getBoundingClientRect();
        const scale = parent.width / branch.offsetWidth || 1;
        panel.style.setProperty('max-width', `${Math.max(1, window.innerWidth - 8) / scale}px`, 'important');
        const taskbar = $('#taskbar');
        const barTop = taskbar && getComputedStyle(taskbar).display !== 'none'
          ? taskbar.getBoundingClientRect().top : window.innerHeight;
        const margin = 4;
        const topLimit = margin;
        const bottomLimit = Math.max(topLimit + 1, Math.min(window.innerHeight, barTop) - margin);
        const usableHeight = bottomLimit - topLimit;
        const width = panel.getBoundingClientRect().width;
        const height = Math.min(panel.getBoundingClientRect().height, usableHeight);
        const right = parent.right - 2;
        const left = parent.left - width + 2;
        const availableRight = window.innerWidth - margin - right;
        const availableLeft = parent.left - margin;
        const preferredLeft = availableRight >= width || availableRight >= availableLeft ? right : left;
        const x = Math.max(margin, Math.min(preferredLeft, window.innerWidth - margin - width));
        const y = Math.max(topLimit, Math.min(parent.top - 2, bottomLimit - height));
        panel.style.setProperty('left', `${(x - parent.left) / scale}px`, 'important');
        panel.style.setProperty('top', `${(y - parent.top) / scale}px`, 'important');
        panel.style.setProperty('max-height', `${usableHeight / scale}px`, 'important');
        panel.style.setProperty('overflow-y', 'auto');
        panel.scrollTop = previousScrollTop;
        if(focusedSubItem){
          const itemRect = focusedSubItem.getBoundingClientRect();
          const panelRect = panel.getBoundingClientRect();
          const panelScale = panelRect.width / panel.offsetWidth || 1;
          if(itemRect.bottom > panelRect.bottom) panel.scrollTop += (itemRect.bottom - panelRect.bottom) / panelScale;
          if(itemRect.top < panelRect.top) panel.scrollTop -= (panelRect.top - itemRect.top) / panelScale;
        }
        panel.style.removeProperty('visibility');
        panel.style.removeProperty('display');
      }

      function openStartMenu(){
        const menu = $('#startMenu');
        const btn = $('#startBtn');
        if(!menu || !btn) return;
        if(!menu.classList.contains('hidden')) return;
        menu.classList.remove('hidden');
        menu.classList.remove('closing');
        menu.classList.add('opening');
        btn.classList.add('pressed');
        if(!state.animations || window.matchMedia('(prefers-reduced-motion: reduce)').matches){
          menu.classList.remove('opening');
          return;
        }
        requestAnimationFrame(()=>{
          requestAnimationFrame(()=>{
            menu.classList.remove('opening');
          });
        });
      }

      function closeStartMenu(force = false){
        const menu = $('#startMenu');
        const btn = $('#startBtn');
        if(!menu || !btn) return;
        btn.classList.remove('pressed');
        if(menu.classList.contains('hidden')) return;
        if(force || !state.animations || window.matchMedia('(prefers-reduced-motion: reduce)').matches){
          menu.classList.add('hidden');
          menu.classList.remove('opening', 'closing');
          return;
        }
        if(menu.classList.contains('closing')) return;
        menu.classList.add('closing');
        menu.classList.remove('opening');
        const done = ()=>{
          menu.classList.add('hidden');
          menu.classList.remove('closing');
        };
        const onEnd = (e)=>{
          if(e && e.target !== menu) return;
          menu.removeEventListener('transitionend', onEnd);
          done();
        };
        menu.addEventListener('transitionend', onEnd);
        setTimeout(()=>{
          if(menu.classList.contains('closing')){
            menu.removeEventListener('transitionend', onEnd);
            done();
          }
        }, 200);
      }

      function toggleStartMenu(){
        const menu = $('#startMenu');
        if(!menu) return;
        const isOpen = !menu.classList.contains('hidden');
        if(isOpen) closeStartMenu();
        else openStartMenu();
      }
      $('#startBtn').addEventListener('click', (e)=>{
        e.stopPropagation();
        closeTaskbarCalendar();
        toggleStartMenu();
      });

      let taskbarCalendarAnchorId = 'clock';

      function getTaskbarCalendarAnchor(){
        if(taskbarCalendarAnchorId){
          const byId = document.getElementById(taskbarCalendarAnchorId);
          if(byId) return byId;
        }
        return document.getElementById('clock') || document.getElementById('blissosClock') || null;
      }

      function clearTaskbarCalendarClockState(){
        const clock = $('#clock');
        if(clock) clock.classList.remove('calendar-open');
        const blissClock = $('#blissosClock');
        if(blissClock) blissClock.classList.remove('calendar-open');
      }

      function ensureTaskbarCalendar(){
        const calendar = $('#taskbarCalendar');
        if(!calendar) return null;
        if(calendar.dataset.ready === '1') return calendar;
        calendar.innerHTML = `
          <div class="taskbar-calendar-shell">
            <div class="taskbar-calendar-header">
              <div class="taskbar-calendar-month" data-calendar-month></div>
              <div class="taskbar-calendar-date" data-calendar-date></div>
            </div>
            <div class="taskbar-calendar-weekdays" data-calendar-weekdays></div>
            <div class="taskbar-calendar-days" data-calendar-days></div>
          </div>
        `;
        calendar.dataset.ready = '1';
        return calendar;
      }

      function getTaskbarCalendarLocale(){
        const locale = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language : '';
        if(locale && locale.trim()) return locale;
        return state.lang === 'pt' ? 'pt-BR' : 'en-US';
      }

      function isTaskbarCalendarOpen(){
        const calendar = $('#taskbarCalendar');
        return !!calendar && !calendar.classList.contains('hidden');
      }

      function renderTaskbarCalendar(){
        const calendar = ensureTaskbarCalendar();
        if(!calendar) return;
        const monthEl = calendar.querySelector('[data-calendar-month]');
        const dateEl = calendar.querySelector('[data-calendar-date]');
        const weekdaysEl = calendar.querySelector('[data-calendar-weekdays]');
        const daysEl = calendar.querySelector('[data-calendar-days]');
        if(!monthEl || !dateEl || !weekdaysEl || !daysEl) return;

        const locale = getTaskbarCalendarLocale();
        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();
        const firstOfMonth = new Date(year, month, 1);
        const firstWeekday = firstOfMonth.getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        monthEl.textContent = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(firstOfMonth);
        dateEl.textContent = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(today);

        weekdaysEl.textContent = '';
        const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
        for(let i = 0; i < 7; i++){
          const weekday = document.createElement('div');
          weekday.className = 'taskbar-calendar-weekday';
          weekday.textContent = weekdayFmt.format(new Date(2024, 0, 7 + i, 12)).replace(/\.$/, '');
          weekdaysEl.appendChild(weekday);
        }

        daysEl.textContent = '';
        for(let i = 0; i < 42; i++){
          const day = document.createElement('div');
          day.className = 'taskbar-calendar-day';

          const current = i - firstWeekday + 1;
          let cellDay = current;
          let cellMonth = month;
          let cellYear = year;

          if(current < 1){
            cellDay = daysInPrevMonth + current;
            cellMonth = month - 1;
            if(cellMonth < 0){
              cellMonth = 11;
              cellYear -= 1;
            }
            day.classList.add('is-muted');
          } else if(current > daysInMonth){
            cellDay = current - daysInMonth;
            cellMonth = month + 1;
            if(cellMonth > 11){
              cellMonth = 0;
              cellYear += 1;
            }
            day.classList.add('is-muted');
          }

          if(cellDay === today.getDate() && cellMonth === today.getMonth() && cellYear === today.getFullYear()){
            day.classList.add('is-today');
          }
          day.textContent = String(cellDay);
          daysEl.appendChild(day);
        }
      }

      function positionTaskbarCalendar(anchorEl = null){
        const calendar = ensureTaskbarCalendar();
        if(!calendar || calendar.classList.contains('hidden')) return;
        const anchor = anchorEl || getTaskbarCalendarAnchor();
        if(!anchor || !anchor.getBoundingClientRect){
          const fallbackWidth = calendar.offsetWidth || 304;
          const fallbackHeight = calendar.offsetHeight || 320;
          const fallbackLeft = Math.max(8, window.innerWidth - fallbackWidth - 8);
          const fallbackTop = Math.max(8, window.innerHeight - fallbackHeight - 44);
          calendar.style.left = `${fallbackLeft}px`;
          calendar.style.top = `${fallbackTop}px`;
          return;
        }
        const rect = anchor.getBoundingClientRect();
        const width = calendar.offsetWidth || 304;
        const height = calendar.offsetHeight || 320;
        const pad = 8;
        let left = Math.round(rect.right - width);
        left = clamp(left, pad, Math.max(pad, window.innerWidth - width - pad));
        let top = Math.round(rect.top - height - 8);
        if(top < pad){
          const below = Math.round(rect.bottom + 8);
          top = clamp(below, pad, Math.max(pad, window.innerHeight - height - pad));
        }
        calendar.style.left = `${left}px`;
        calendar.style.top = `${top}px`;
      }

      function closeTaskbarCalendar(){
        const calendar = $('#taskbarCalendar');
        if(!calendar) return;
        calendar.classList.add('hidden');
        clearTaskbarCalendarClockState();
      }

      function openTaskbarCalendar(anchorEl = null){
        const calendar = ensureTaskbarCalendar();
        if(!calendar) return;
        if(anchorEl && anchorEl.id) taskbarCalendarAnchorId = anchorEl.id;
        closeStartMenu();
        closeCtxMenu();
        closeWindowMenu();
        closeBlissOSMenu();
        closeBlissOSAppMenu();
        renderTaskbarCalendar();
        calendar.classList.remove('hidden');
        clearTaskbarCalendarClockState();
        const activeAnchor = getTaskbarCalendarAnchor();
        if(activeAnchor) activeAnchor.classList.add('calendar-open');
        positionTaskbarCalendar(activeAnchor);
      }

      function toggleTaskbarCalendar(anchorEl = null){
        const calendar = ensureTaskbarCalendar();
        if(!calendar) return;
        if(anchorEl && anchorEl.id) taskbarCalendarAnchorId = anchorEl.id;
        const activeAnchor = getTaskbarCalendarAnchor();
        const clickingActiveAnchor = !!anchorEl && !!activeAnchor && anchorEl.id === activeAnchor.id;
        if(isTaskbarCalendarOpen() && clickingActiveAnchor){
          closeTaskbarCalendar();
          return;
        }
        openTaskbarCalendar(anchorEl || activeAnchor);
      }

      function refreshTaskbarCalendarLayout(){
        if(!isTaskbarCalendarOpen()) return;
        positionTaskbarCalendar();
      }

      window.addEventListener('resize', refreshTaskbarCalendarLayout, { passive:true });
      window.addEventListener('orientationchange', refreshTaskbarCalendarLayout, { passive:true });
      if(window.visualViewport){
        window.visualViewport.addEventListener('resize', refreshTaskbarCalendarLayout, { passive:true });
      }

      function defaultWindowRect(){
        const area = $('#desktopArea').getBoundingClientRect();
        const side = clamp(Math.round(Math.min(area.width, area.height) * 0.58), 320, 680);
        const width = side;
        const height = side;
        const left = Math.round((area.width - width) / 2 + (Math.random() - 0.5) * 40);
        const top = Math.round((area.height - height) / 2 + (Math.random() - 0.5) * 40);
        return { left, top, width, height };
      }

      function defaultAquaSettingsWindowRect(area){
        // Aqua Settings is an icon-organized workspace. Its first-open geometry
        // follows the approved landscape proportion and uses the same safe margin
        // as later viewport relayouts, so the first relayout cannot shrink it.
        const margin = Math.max(16, Math.min(32, Math.floor(Math.min(area.width, area.height) * 0.05)));
        const maxWidth = Math.max(120, area.width - margin * 2);
        const maxHeight = Math.max(110, area.height - margin * 2);
        const referenceWidth = 1263;
        const referenceHeight = 970;
        const scale = Math.min(1, maxWidth / referenceWidth, maxHeight / referenceHeight);
        const width = Math.max(Math.min(240, maxWidth), Math.floor(referenceWidth * scale));
        const height = Math.max(Math.min(200, maxHeight), Math.floor(referenceHeight * scale));
        return normalizeWindowRect({
          left:(area.width - width) / 2,
          top:(area.height - height) / 2,
          width,
          height,
        }, area, margin);
      }

      function getSavedWindowRect(appId){
        try{
          const raw = safeStorage.getItem(`bliss98_window_${appId}`);
          if(!raw) return null;
          const parsed = JSON.parse(raw);
          if(!parsed) return null;
          const { left, top, width, height } = parsed;
          if(!Number.isFinite(left) || !Number.isFinite(top) || !Number.isFinite(width) || !Number.isFinite(height)) return null;
          return { left, top, width, height };
        } catch {
          return null;
        }
      }

      function normalizeWindowRect(rect, area, margin = 16){
        const maxW = Math.max(120, Math.floor(area.width - margin * 2));
        const maxH = Math.max(110, Math.floor(area.height - margin * 2));
        const minW = Math.min(240, maxW);
        const minH = Math.min(200, maxH);
        const width = clamp(rect.width, minW, maxW);
        const height = clamp(rect.height, minH, maxH);
        const left = clamp(rect.left, margin, Math.max(margin, area.width - width - margin));
        const top = clamp(rect.top, margin, Math.max(margin, area.height - height - margin));
        return { left, top, width, height };
      }

      function getGamesHubWindowRect(area, preferredRect = null){
        const aspect = 1140 / 788;
        const margin = state.isMobile ? 12 : 16;
        const maxWidth = Math.max(1, Math.floor(area.width - margin * 2));
        const maxHeight = Math.max(1, Math.floor(area.height - margin * 2));
        const widthLimit = Math.max(1, Math.min(maxWidth, maxHeight * aspect));
        const minWidth = Math.min(state.isMobile ? 280 : 1140, widthLimit);
        let preferredWidth = state.isMobile ? widthLimit : minWidth;
        if(preferredRect && Number.isFinite(preferredRect.width) && Number.isFinite(preferredRect.height)){
          preferredWidth = Math.min(preferredRect.width, preferredRect.height * aspect);
        }
        const width = clamp(preferredWidth, minWidth, widthLimit);
        const height = width / aspect;
        const preferredLeft = Number.isFinite(preferredRect?.left) ? preferredRect.left : (area.width - width) / 2;
        const preferredTop = Number.isFinite(preferredRect?.top) ? preferredRect.top : (area.height - height) / 2;
        const left = clamp(preferredLeft, margin, Math.max(margin, area.width - width - margin));
        const top = clamp(preferredTop, margin, Math.max(margin, area.height - height - margin));
        return { left, top, width, height };
      }

      function getContentOverflow(contentEl){
  if(!contentEl){
    return { x: 0, y: 0, hasOverflow: false };
  }
  const overflowX = Math.max(0, Math.ceil(contentEl.scrollWidth - contentEl.clientWidth));
  const overflowY = Math.max(0, Math.ceil(contentEl.scrollHeight - contentEl.clientHeight));
  return {
    x: overflowX,
    y: overflowY,
    hasOverflow: overflowX > 1 || overflowY > 1,
  };
}

function smartFitWindowIfOverflow(winEl, mode = 'tabChange'){
  if(!winEl || winEl.classList.contains('hidden') || winEl.classList.contains('mobile-game')){
    return Promise.resolve(null);
  }
  const appId = getWindowId(winEl);
  const w = appId ? state.windows.get(appId) : null;
  if(!appId || !w){
    return Promise.resolve(null);
  }
  if(w.shaded) return Promise.resolve(getWindowRectFromState(w));
  if(appId === 'seeker' && document.body.dataset.theme === 'bliss98' && winEl.classList.contains('b98-seeker-window')){
    return Promise.resolve(getWindowRectFromState(w));
  }
  const content = winEl.querySelector('.content');
  const overflow = getContentOverflow(content);
  if(!overflow.hasOverflow){
    return Promise.resolve(getWindowRectFromState(w));
  }
  return smartFitWindow(winEl, mode).catch(()=> getWindowRectFromState(w));
}

function scheduleOverflowFitPasses(winEl, mode = 'tabChange', delays = [0]){
  const runPass = (delayMs)=>{
    return new Promise(resolve => {
      if(delayMs > 0){
        setTimeout(resolve, delayMs);
        return;
      }
      resolve();
    }).then(()=> smartFitWindowIfOverflow(winEl, mode));
  };
  return new Promise(resolve => {
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        let chain = Promise.resolve();
        delays.forEach(delayMs => {
          chain = chain.then(()=> runPass(delayMs));
        });
        chain.finally(()=>{
          const appId = getWindowId(winEl);
          const w = appId ? state.windows.get(appId) : null;
          resolve(getWindowRectFromState(w));
        });
      });
    });
  });
}

      // Auto-fit windows only when the content actually overflows.
function installAutoFitObserver(winEl, appId){
  if(!winEl || winEl.dataset.autoFitObserver) return;
  // Settings changes its visible panel without changing the user's window geometry.
  // Its content scrolls inside the existing window instead of triggering auto-fit.
  if(appId === 'settings') return;
  if(appId === 'seeker' && document.body.dataset.theme === 'bliss98' && winEl.classList.contains('b98-seeker-window')) return;
  const content = winEl.querySelector('.content');
  if(!content) return;
  const w = state.windows.get(appId);
  const observer = new MutationObserver(()=>{
    if(winEl.classList.contains('mobile-game')) return;
    smartFitWindowIfOverflow(winEl, 'tabChange');
  });
  observer.observe(content, { childList: true, subtree: true, characterData: true });
  winEl.dataset.autoFitObserver = '1';
  if(w) w.autoFitObserver = observer;
}

const SMART_WINDOW = {
  minWidth: 260,
  minHeight: 220,
  ratio: 1.25,
  margin: 16,
  threshold: 6,
};

function getSmartFitBounds(){
  const area = $('#desktopArea').getBoundingClientRect();
  const margin = Math.max(SMART_WINDOW.margin, Math.min(32, Math.floor(Math.min(area.width, area.height) * 0.05)));
  const maxWidth = Math.max(120, area.width - margin * 2);
  const maxHeight = Math.max(110, area.height - margin * 2);
  return { area, maxWidth, maxHeight, margin };
}

function assignWindowRect(winEl, wstate, rect){
  wstate.left = rect.left;
  wstate.top = rect.top;
  wstate.width = rect.width;
  wstate.height = rect.height;
  winEl.style.left = rect.left + 'px';
  winEl.style.top = rect.top + 'px';
  winEl.style.width = rect.width + 'px';
  winEl.style.height = rect.height + 'px';
}

function getWindowRectFromState(wstate){
  if(!wstate) return null;
  return { left: wstate.left, top: wstate.top, width: wstate.width, height: wstate.height };
}

function getMobileMaximizedRect(){
  const area = $('#desktopArea').getBoundingClientRect();
  const topInset = 0;
  let bottomLimit = area.height;

  if(state.settings.theme === 'blissos'){
    const dock = $('#blissosDock');
    if(dock && !dock.classList.contains('hidden')){
      const dockRect = dock.getBoundingClientRect();
      const dockTop = dockRect.top - area.top;
      if(Number.isFinite(dockTop)){
        bottomLimit = Math.min(bottomLimit, Math.floor(dockTop));
      }
    }
  } else {
    const taskbar = $('#taskbar');
    if(taskbar){
      const taskbarRect = taskbar.getBoundingClientRect();
      const taskbarTop = taskbarRect.top - area.top;
      if(Number.isFinite(taskbarTop)){
        bottomLimit = Math.min(bottomLimit, Math.floor(taskbarTop));
      }
    }
  }

  const bottomPadding = (state.settings.theme === 'blissos') ? 2 : 4;
  bottomLimit = Math.max(0, bottomLimit - bottomPadding);
  const safeHeight = Math.max(110, Math.floor(bottomLimit - topInset));
  return {
    left: 0,
    top: topInset,
    width: Math.max(120, Math.floor(area.width)),
    height: safeHeight,
  };
}

function getContactBookFitRect(){
  const area = $('#desktopArea').getBoundingClientRect();
  const available = state.isMobile
    ? getMobileMaximizedRect()
    : { left:16, top:16, width:Math.max(1, area.width - 32), height:Math.max(1, area.height - 32) };
  const aspect = 1536 / 1024;
  const width = Math.min(available.width, available.height * aspect);
  const height = width / aspect;
  return {
    left:available.left + (available.width - width) / 2,
    top:available.top + (available.height - height) / 2,
    width,
    height,
  };
}

function getICalFitRect(){
  const area = $('#desktopArea').getBoundingClientRect();
  if(state.isMobile) return getMobileMaximizedRect();
  const available = state.isMobile
    ? getMobileMaximizedRect()
    : { left:16, top:16, width:Math.max(1, area.width - 32), height:Math.max(1, area.height - 32) };
  const aspect = 2400 / 1500;
  const width = Math.min(available.width, available.height * aspect);
  const height = width / aspect;
  return {
    left:available.left + (available.width - width) / 2,
    top:available.top + (available.height - height) / 2,
    width,
    height,
  };
}

function getFixedAspectForWindow(appId){
  if(appId === 'contact') return 1536 / 1024;
  if(appId === 'ical') return 2400 / 1500;
  return 0;
}

function getGameRuntimeAspectForWindow(appId){
  const runtime = typeof getGameRuntime === 'function' ? getGameRuntime(appId) : null;
  const aspect = Number(runtime?.aspectRatio);
  return runtime?.windowShell && Number.isFinite(aspect) && aspect > 0 ? aspect : 0;
}

function getFixedAspectMinWidth(appId){
  if(appId === 'contact') return state.isMobile ? 280 : 560;
  if(appId === 'ical') return state.isMobile ? 420 : 900;
  return 0;
}

function constrainFixedAspectWindowRect(appId, rect, area, margin = 16){
  const aspect = getFixedAspectForWindow(appId);
  if(!aspect || !rect || !area) return rect;
  const maxWidth = Math.max(1, Math.min(area.width - margin * 2, (area.height - margin * 2) * aspect));
  const minWidth = Math.min(getFixedAspectMinWidth(appId), maxWidth);
  const width = clamp(Number(rect.width) || minWidth, minWidth, maxWidth);
  const height = width / aspect;
  const centerX = (Number(rect.left) || 0) + (Number(rect.width) || width) / 2;
  const centerY = (Number(rect.top) || 0) + (Number(rect.height) || height) / 2;
  return {
    left:clamp(centerX - width / 2, margin, Math.max(margin, area.width - width - margin)),
    top:clamp(centerY - height / 2, margin, Math.max(margin, area.height - height - margin)),
    width,
    height,
  };
}

function resolveScrollOverflowForDesktopMaximize(winEl, content, rect, bounds, minW, minH){
  if(!winEl || !content || !rect) return rect;
  let candidate = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  for(let pass = 0; pass < 4; pass++){
    winEl.style.left = candidate.left + 'px';
    winEl.style.top = candidate.top + 'px';
    winEl.style.width = candidate.width + 'px';
    winEl.style.height = candidate.height + 'px';
    const overflowX = Math.max(0, Math.ceil(content.scrollWidth - content.clientWidth));
    const overflowY = Math.max(0, Math.ceil(content.scrollHeight - content.clientHeight));
    if(overflowX <= 1 && overflowY <= 1) break;
    const nextWidth = clamp(candidate.width + overflowX + 2, minW, bounds.maxWidth);
    const nextHeight = clamp(candidate.height + overflowY + 2, minH, bounds.maxHeight);
    const next = normalizeWindowRect({
      left: candidate.left,
      top: candidate.top,
      width: nextWidth,
      height: nextHeight,
    }, bounds.area, bounds.margin);
    if(next.width === candidate.width && next.height === candidate.height) break;
    candidate = next;
  }
  return candidate;
}

function smartFitWindow(winEl, mode = 'auto', opts = {}){
  const appId = winEl ? getWindowId(winEl) : null;
  const w = appId ? state.windows.get(appId) : null;
  const onDone = (typeof opts.onDone === 'function') ? opts.onDone : null;
  const finish = (rect)=>{
    const out = rect || getWindowRectFromState(w);
    if(onDone && out) onDone(out, { appId, wstate: w, mode });
    return out;
  };

  if(!winEl || winEl.classList.contains('hidden') || !appId || !w || appId === 'mediaplayer'){
    return Promise.resolve(finish(getWindowRectFromState(w)));
  }
  if(w.userSized && !['maximize','restore'].includes(mode)){
    return Promise.resolve(finish(getWindowRectFromState(w)));
  }
  if(state.isMobile && w.fit && mode !== 'restore'){
    return Promise.resolve(finish(getWindowRectFromState(w)));
  }
  if(winEl.classList.contains('mobile-game')){
    return Promise.resolve(finish(getWindowRectFromState(w)));
  }
  if(winEl.dataset.smartFitLock === '1' && w.smartFitPromise){
    return w.smartFitPromise.then(rect => finish(rect)).catch(()=> finish(getWindowRectFromState(w)));
  }
  const content = winEl.querySelector('.content');
  if(!content){
    return Promise.resolve(finish(getWindowRectFromState(w)));
  }

  const promise = new Promise(resolve => {
    winEl.dataset.smartFitLock = '1';
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        const bounds = getSmartFitBounds();
        const configuredMaxW = Number(content.dataset.fitMaxW);
        const configuredMaxH = Number(content.dataset.fitMaxH);
        const maxWidth = Math.min(bounds.maxWidth, Number.isFinite(configuredMaxW) && configuredMaxW > 0 ? configuredMaxW : bounds.maxWidth);
        const maxHeight = Math.min(bounds.maxHeight, Number.isFinite(configuredMaxH) && configuredMaxH > 0 ? configuredMaxH : bounds.maxHeight);
        const hasMovieSizeLimit = maxWidth < bounds.maxWidth || maxHeight < bounds.maxHeight;
        const desktopMaximizeMode = (mode === 'maximize' && !state.isMobile && !hasMovieSizeLimit);
        const softMinW = Math.min(SMART_WINDOW.minWidth, maxWidth);
        const softMinH = Math.min(SMART_WINDOW.minHeight, maxHeight);
        const compactGame = hasCompactNativeGameFit(winEl);
        const dataMinW = compactGame ? softMinW : parseInt(content.dataset.fitMinW || '0', 10) || softMinW;
        const dataMinH = compactGame ? softMinH : parseInt(content.dataset.fitMinH || '0', 10) || softMinH;
        const fitMinW = clamp(dataMinW, softMinW, maxWidth);
        const fitMinH = clamp(dataMinH, softMinH, maxHeight);
        let { targetW, targetH } = getWindowContentTargetSize(winEl, appId, maxWidth);
        const gamesHub = appId === 'games' && content.dataset.gamesView === 'list';
        if(!desktopMaximizeMode && !gamesHub && !compactGame){
          ({ targetW, targetH } = applyNiceSquareish(targetW, targetH));
        }
        let width = Math.max(targetW, fitMinW);
        let height = Math.max(targetH, fitMinH);

        width = clamp(width, fitMinW, maxWidth);
        height = clamp(height, fitMinH, maxHeight);
        if(!desktopMaximizeMode && !gamesHub && !compactGame){
          const ratio = width / Math.max(1, height);
          const inverse = 1 / SMART_WINDOW.ratio;
          if(ratio > SMART_WINDOW.ratio){
            width = Math.min(width, height * SMART_WINDOW.ratio);
          } else if(ratio < inverse){
            height = Math.min(height, width * SMART_WINDOW.ratio);
          }
        }
        width = clamp(width, fitMinW, maxWidth);
        height = clamp(height, fitMinH, maxHeight);

        let normalized = normalizeWindowRect({ left: w.left, top: w.top, width, height }, bounds.area, bounds.margin);
        normalized.width = Math.min(normalized.width, maxWidth);
        normalized.height = Math.min(normalized.height, maxHeight);
        const fitKey = content.dataset.fitKey || '';
        if(fitKey && !gamesHub && !compactGame){
          if(!w.fitCache) w.fitCache = {};
          const cached = w.fitCache[fitKey];
          if(cached){
            normalized.width = Math.max(normalized.width, cached.width);
            normalized.height = Math.max(normalized.height, cached.height);
          }
          normalized.width = Math.min(normalized.width, maxWidth);
          normalized.height = Math.min(normalized.height, maxHeight);
          w.fitCache[fitKey] = { width: normalized.width, height: normalized.height };
          normalized = normalizeWindowRect({ left: normalized.left, top: normalized.top, width: normalized.width, height: normalized.height }, bounds.area, bounds.margin);
        }
        if(desktopMaximizeMode){
          normalized = resolveScrollOverflowForDesktopMaximize(winEl, content, normalized, bounds, fitMinW, fitMinH);
        }
        const widthDiff = Math.abs((w.width || 0) - normalized.width);
        const heightDiff = Math.abs((w.height || 0) - normalized.height);
        const leftDiff = Math.abs((w.left || 0) - normalized.left);
        const topDiff = Math.abs((w.top || 0) - normalized.top);
        if(widthDiff < SMART_WINDOW.threshold && heightDiff < SMART_WINDOW.threshold && leftDiff < SMART_WINDOW.threshold && topDiff < SMART_WINDOW.threshold){
          delete winEl.dataset.smartFitLock;
          resolve(finish(normalized));
          return;
        }
        assignWindowRect(winEl, w, normalized);
        w.lastSmartFit = { width: normalized.width, height: normalized.height, mode };
        delete winEl.dataset.smartFitLock;
        resolve(finish(normalized));
      });
    });
  });

  w.smartFitPromise = promise;
  return promise;
}

function getMediaPlayerRect(){
  const area = $('#desktopArea').getBoundingClientRect();
  const margin = state.isMobile ? 10 : 24;
  const maxWidth = Math.max(260, area.width - margin * 2);
  const maxHeight = Math.max(220, area.height - margin * 2);
  const targetWidth = state.isMobile
    ? Math.max(260, area.width - 12)
    : Math.max(860, Math.floor(area.width * 0.62));
  const targetHeight = state.isMobile
    ? Math.max(240, area.height - 18)
    : Math.max(520, Math.floor(area.height * 0.68));
  const width = clamp(targetWidth, state.isMobile ? 260 : 820, Math.min(maxWidth, state.isMobile ? maxWidth : 1150));
  const height = clamp(targetHeight, state.isMobile ? 240 : 480, Math.min(maxHeight, state.isMobile ? maxHeight : 640));
  const left = Math.round(clamp((area.width - width) / 2, 0, Math.max(0, area.width - width)));
  const top = Math.round(clamp((area.height - height) / 2, 0, Math.max(0, area.height - height)));
  return { left, top, width, height };
}

function getSeekerRect(areaRect = null){
  const area = areaRect || $('#desktopArea').getBoundingClientRect();
  const margin = state.isMobile ? 10 : 18;
  const maxWidth = Math.max(320, area.width - margin * 2);
  const maxHeight = Math.max(260, area.height - margin * 2);
  const targetWidth = state.isMobile
    ? Math.max(230, Math.floor(area.width * 0.82))
    : Math.max(980, Math.floor(area.width * 0.58));
  const targetHeight = state.isMobile
    ? Math.max(220, Math.floor(area.height * 0.50))
    : Math.max(700, Math.floor(area.height * 0.70));
  const width = clamp(
    targetWidth,
    state.isMobile ? 220 : 860,
    Math.min(maxWidth, state.isMobile ? maxWidth : 1380)
  );
  const height = clamp(
    targetHeight,
    state.isMobile ? 210 : 560,
    Math.min(maxHeight, state.isMobile ? maxHeight : 920)
  );
  const left = Math.round(clamp((area.width - width) / 2, margin, Math.max(margin, area.width - width - margin)));
  const topSeed = state.isMobile ? ((area.height - height) / 2) : ((area.height - height) / 2 - 10);
  const top = Math.round(clamp(topSeed, margin, Math.max(margin, area.height - height - margin)));
  return { left, top, width, height };
}

function applySeekerMinimumRect(rect, areaRect = null){
  if(!rect) return rect;
  const area = areaRect || $('#desktopArea').getBoundingClientRect();
  const preferred = getSeekerRect(area);
  const minWidth = Math.min(preferred.width, Math.max(760, Math.floor(area.width * 0.46)));
  const minHeight = Math.min(preferred.height, Math.max(500, Math.floor(area.height * 0.50)));
  return {
    ...rect,
    width: Math.max(rect.width, minWidth),
    height: Math.max(rect.height, minHeight),
  };
}

function getViewportRectForWindow(appId){
  const w = state.windows.get(appId);
  if(!w) return null;
  const area = $('#desktopArea').getBoundingClientRect();
  return {
    left: area.left + w.left,
    top: area.top + w.top,
    width: w.width,
    height: w.height,
  };
}

function waitForSmartFitCompletion(appId){
  const w = state.windows.get(appId);
  if(!w) return Promise.resolve(null);
  const fallback = getViewportRectForWindow(appId);
  return new Promise(resolve => {
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        const latest = w.smartFitPromise || Promise.resolve(getWindowRectFromState(w));
        Promise.resolve(latest)
          .then(()=> resolve(getViewportRectForWindow(appId) || fallback))
          .catch(()=> resolve(fallback));
      });
    });
  });
}

let windowRelayoutRaf = null;
function relayoutWindowsToViewport(){
  const area = $('#desktopArea');
  if(!area) return;
  const bounds = getSmartFitBounds();
  state.windows.forEach((w, appId) => {
    if(!w) return;
    const winEl = document.getElementById(`win_${appId}`);
    if(!winEl || winEl.classList.contains('mobile-game')) return;

    const gamesHub = appId === 'games' && winEl.querySelector('.content')?.dataset.gamesView === 'list';

    if(w.fit && !w.minimized && !winEl.classList.contains('hidden')){
      const fitRect = gamesHub
        ? getGamesHubWindowRect(bounds.area)
        : appId === 'contact'
        ? getContactBookFitRect()
        : (appId === 'ical' ? getICalFitRect() : getMobileMaximizedRect());
      assignWindowRect(winEl, w, fitRect);
      return;
    }

    if(gamesHub){
      const rect = getGamesHubWindowRect(bounds.area, state.isMobile ? null : w);
      assignWindowRect(winEl, w, rect);
      return;
    }

    if(appId === 'contact' || appId === 'ical'){
      const rect = state.isMobile && appId === 'ical'
        ? getMobileMaximizedRect()
        : constrainFixedAspectWindowRect(appId, w, bounds.area, bounds.margin);
      w.left = rect.left;
      w.top = rect.top;
      w.width = rect.width;
      w.height = rect.height;
      if(!winEl.classList.contains('hidden')){
        winEl.style.left = rect.left + 'px';
        winEl.style.top = rect.top + 'px';
        winEl.style.width = rect.width + 'px';
        winEl.style.height = rect.height + 'px';
      }
      return;
    }

    const normalized = normalizeWindowRect({
      left: w.left,
      top: w.top,
      width: w.width,
      height: w.height,
    }, bounds.area, bounds.margin);
    w.left = normalized.left;
    w.top = normalized.top;
    w.width = normalized.width;
    w.height = normalized.height;
    if(!winEl.classList.contains('hidden')){
      winEl.style.left = normalized.left + 'px';
      winEl.style.top = normalized.top + 'px';
      winEl.style.width = normalized.width + 'px';
      winEl.style.height = normalized.height + 'px';
    }
  });
}

function isMobileKeyboardEditTarget(el){
  if(!el || !el.matches) return false;
  const selector = 'input, textarea, select, [data-txt-editor="1"], [contenteditable]:not([contenteditable="false"])';
  return !!(
    el.matches(selector) ||
    (el.closest && el.closest(selector))
  );
}

function isMobileKeyboardViewportOpen(){
  if(!state.isMobile || !window.visualViewport) return false;
  if(!isMobileKeyboardEditTarget(document.activeElement)) return false;
  const layoutHeight = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
  return (layoutHeight - window.visualViewport.height) > 120;
}

function lockMobileKeyboardScroll(){
  if(!state.isMobile) return;
  document.documentElement.classList.add('mobile-keyboard-lock');
  try{ window.scrollTo(0, 0); } catch {}
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function releaseMobileKeyboardScroll(){
  document.documentElement.classList.remove('mobile-keyboard-lock');
}

function handleViewportRelayout(){
  if(!$('#startMenu')?.classList.contains('hidden')){
    $$('#startList > .start-menu-has-sub').forEach(branch => positionStartSubmenu(branch));
  }
  if(isMobileKeyboardViewportOpen()){
    lockMobileKeyboardScroll();
    return;
  }
  if(!isMobileKeyboardEditTarget(document.activeElement)){
    releaseMobileKeyboardScroll();
  }
  const desktopArea = $('#desktopArea');
  const iconGrid = $('#iconGrid');
  const desktop = $('#desktop');
  if(desktopArea && iconGrid && desktop && !desktop.classList.contains('hidden')){
    const width = Math.round(desktopArea.getBoundingClientRect().width);
    const height = Math.round(desktopArea.getBoundingClientRect().height);
    const previousWidth = Number(iconGrid.dataset.layoutViewportWidth);
    const previousHeight = Number(iconGrid.dataset.layoutViewportHeight);
    if(width > 0 && height > 0 && (
      (Number.isFinite(previousWidth) && width !== previousWidth)
      || (Number.isFinite(previousHeight) && height !== previousHeight)
    )){
      renderIcons();
    }
  }
  scheduleWindowRelayout();
  if(typeof renderBlissOSDock === 'function') renderBlissOSDock();
}

function scheduleWindowRelayout(){
  if(windowRelayoutRaf) return;
  windowRelayoutRaf = requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      windowRelayoutRaf = null;
      relayoutWindowsToViewport();
    });
  });
}

function usesClassicWindowAnimation(){
  return !document.body.matches('[data-theme="blissos"][data-blissos-style="aqua"]');
}

function shouldAnimateWindowIconTransition(){
  return !!state.animations && !!state.settings.appOpenAnim && usesClassicWindowAnimation();
}

function revealWindowElement(winEl, wstate, opts = {}){
  if(!winEl || !wstate) return;
  const animationEnabled = usesClassicWindowAnimation() ? shouldAnimateWindowIconTransition() : !!state.animations;
  const skipAnim = !!opts.skipAnim || !!wstate.skipAnimOpen || !animationEnabled;
  wstate.deferReveal = false;
  winEl.style.visibility = 'visible';
  if(skipAnim){
    winEl.classList.remove('anim-open');
    return;
  }
  winEl.addEventListener('animationend', ()=>{ winEl.classList.remove('anim-open'); }, { once:true });
}

function revealWindow(appId, opts = {}){
  const winEl = document.getElementById(`win_${appId}`);
  const wstate = state.windows.get(appId);
  if(!winEl || !wstate) return;
  revealWindowElement(winEl, wstate, opts);
  if(opts.renderTasks) renderTaskButtons();
  if(opts.focus) focusWindow(appId);
}

const appOpenAnimState = {
  overlay: null,
  animation: null,
  animationFrame: 0,
  token: 0,
  appId: null,
};

function cancelAppOpenAnimation(opts = {}){
  const pendingAppId = appOpenAnimState.appId;
  if(appOpenAnimState.animation){
    try{ appOpenAnimState.animation.cancel(); } catch {}
  }
  if(appOpenAnimState.animationFrame) cancelAnimationFrame(appOpenAnimState.animationFrame);
  document.querySelectorAll('.app-open-selection[data-transition-token="' + appOpenAnimState.token + '"]').forEach(el=>el.remove());
  if(appOpenAnimState.overlay) appOpenAnimState.overlay.remove();
  appOpenAnimState.overlay = null;
  appOpenAnimState.animation = null;
  appOpenAnimState.animationFrame = 0;
  appOpenAnimState.appId = null;
  if(opts.revealPending && pendingAppId && state.windows.has(pendingAppId)){
    revealWindow(pendingAppId, { skipAnim: true, renderTasks: true });
  }
}

function animateWindowOutline(fromRect, toRect, opts = {}){
  const duration = opts.duration || 460;
  const trails = [
    { lag:0.08, opacity:0.34, scale:0.97 },
    { lag:0.16, opacity:0.22, scale:0.94 },
    { lag:0.24, opacity:0.12, scale:0.91 },
  ];
  const token = opts.token == null ? '' : String(opts.token);
  const boxes = trails.map(()=>{
    const box = document.createElement('div');
    box.className = 'app-open-selection trail';
    if(token) box.dataset.transitionToken = token;
    document.body.appendChild(box);
    return box;
  });
  const main = document.createElement('div');
  main.className = 'app-open-selection';
  if(token) main.dataset.transitionToken = token;
  document.body.appendChild(main);
  const allBoxes = boxes.concat(main);
  const setRect = (el, p, opacity=1, scale=1)=>{
    const left = fromRect.left + (toRect.left - fromRect.left) * p;
    const top = fromRect.top + (toRect.top - fromRect.top) * p;
    const width = fromRect.width + (toRect.width - fromRect.width) * p;
    const height = fromRect.height + (toRect.height - fromRect.height) * p;
    const insetX = width * (1-scale) / 2;
    const insetY = height * (1-scale) / 2;
    el.style.left = `${left + insetX}px`;
    el.style.top = `${top + insetY}px`;
    el.style.width = `${width * scale}px`;
    el.style.height = `${height * scale}px`;
    el.style.opacity = String(opacity);
  };
  let raf = 0;
  let startTime = 0;
  let finished = false;
  const finish = ()=>{
    if(finished) return;
    finished = true;
    if(raf) cancelAnimationFrame(raf);
    allBoxes.forEach(el=>el.remove());
    if(typeof opts.onFinish === 'function') opts.onFinish();
  };
  const step = now=>{
    if(finished) return;
    if(!startTime) startTime = now;
    const raw = Math.min(1, (now - startTime) / duration);
    const progress = 1 - Math.pow(1 - raw, 2.2);
    trails.forEach((trail, index)=>{
      const trailProgress = Math.max(0, progress - trail.lag);
      setRect(boxes[index], trailProgress, trail.opacity * Math.min(1, progress * 5), trail.scale);
    });
    setRect(main, progress);
    if(raw >= 1){ finish(); return; }
    raf = requestAnimationFrame(step);
    if(typeof opts.onFrame === 'function') opts.onFrame(raf);
  };
  raf = requestAnimationFrame(step);
  if(typeof opts.onFrame === 'function') opts.onFrame(raf);
  return {
    cancel(){
      if(finished) return;
      finished = true;
      if(raf) cancelAnimationFrame(raf);
      allBoxes.forEach(el=>el.remove());
    }
  };
}

function animateAppOpenFromIcon(iconEl, targetRect, onDone, appId){
  if(!iconEl || !targetRect){
    if(typeof onDone === 'function') onDone();
    return;
  }
  if(!state.animations || !usesClassicWindowAnimation()){
    if(typeof onDone === 'function') onDone();
    return;
  }
  cancelAppOpenAnimation({ revealPending: true });
  const startRect = iconEl.getBoundingClientRect();
  if(!startRect.width || !startRect.height){
    if(typeof onDone === 'function') onDone();
    return;
  }

  const token = ++appOpenAnimState.token;
  appOpenAnimState.overlay = null;
  appOpenAnimState.appId = appId || null;
  const finish = ()=>{
    if(token !== appOpenAnimState.token) return;
    cancelAppOpenAnimation();
    if(typeof onDone === 'function') onDone();
  };
  appOpenAnimState.animation = animateWindowOutline(startRect, targetRect, {
    duration:460,
    token,
    onFinish:finish,
    onFrame:raf=>{ appOpenAnimState.animationFrame = raf; }
  });
}

      function animateAppLaunch(iconEl, winEl, capturedRect, opts = {}){
        if ((!iconEl && !capturedRect) || !winEl) return;
        // Capture the final geometry before hiding the window
        const finalRect = winEl.getBoundingClientRect();
        // Starting geometry from the icon
        const startRect = capturedRect || iconEl.getBoundingClientRect();
        if(!startRect.width || !startRect.height) return;
        // Keep only the Media Player's floating-edge controls out of view
        // while its existing window outline animation runs.
        const isMediaPlayer = winEl.id === 'win_mediaplayer';
        const hideSeekerControls = winEl.id === 'win_seeker' && !!opts.hideSeekerControlsUntilOpen;
        if(isMediaPlayer) winEl.classList.add('mp-controls-opening');
        if(hideSeekerControls) winEl.classList.add('seeker-controls-opening');
        const prevVisibility = winEl.style.visibility;
        winEl.style.visibility = 'hidden';
        animateWindowOutline(startRect, finalRect, {
          duration:460,
          onFinish:()=>{
            winEl.style.visibility = prevVisibility || '';
            if(isMediaPlayer) winEl.classList.remove('mp-controls-opening');
            if(hideSeekerControls) winEl.classList.remove('seeker-controls-opening');
          }
        });
      }

      function openApp(appId, opts = {}){
        const app = APPS.find(a=>a.id===appId);
        if(!app || !isAppAvailableInCurrentTheme(app)) return null;
        if(app.category === 'game' && !opts.skipGameDispatch){
          return openGameFromHub(appId, { sourceEl:opts.sourceEl || null });
        }
        const sourceRect = opts.sourceRect || (opts.sourceEl && opts.sourceEl.getBoundingClientRect());
        const sourceKind = opts.sourceKind || (opts.sourceEl && (opts.sourceEl.closest('#blissosDock') ? 'dock' : opts.sourceEl.closest('#taskQuickLaunch') ? 'quicklaunch' : opts.sourceEl.closest('#taskButtons') ? 'taskbar' : 'desktop'));
        if(appId === 'trash'){
          if(state.windows.has('trash')) closeApp('trash');
          if(typeof openSeekerSection === 'function'){
            return openSeekerSection('trash', opts);
          }
          return openApp('seeker', opts);
        }
        if(appId !== 'seeker' && typeof rememberSeekerRecent === 'function'){
          rememberSeekerRecent({ kind:app.category === 'game' ? 'game' : 'app', id:appId });
        }
        if(appId === 'seeker' && document.body.dataset.theme === 'bliss98' && !state.windows.has('seeker') && !opts.seekerSection && typeof ensureSeekerState === 'function'){
          const seekerState=ensureSeekerState();
          seekerState.section=SEEKER_COMPUTER_SECTION;
          seekerState.history=[SEEKER_COMPUTER_SECTION];
          seekerState.historyIndex=0;
          seekerState.search='';
          seekerState.selectedKeys=[];
          seekerState.selectedKey='';
        }
        const deferReveal = !!opts.deferReveal;
        const mobileMusic = appId === 'music' && state.isMobile;

        if(state.windows.has(appId)){
          const w = state.windows.get(appId);
          if(app.game?.runtime?.windowShell && w.gameRuntimeFailed){
            closeApp(appId);
            return openApp(appId, opts);
          }
          const wasMinimized = !!w.minimized;
          const wasShaded = !!w.shaded;
          const el = document.getElementById(`win_${appId}`);
          if(wasMinimized && el){
            applyViewportSafeWindowRect(appId, w, el, w.lastRect || getWindowRectFromState(w));
            if(state.hiddenApps) state.hiddenApps.delete(appId);
          }
          w.minimized = false;
          if(wasShaded){
            if(state.hiddenApps) state.hiddenApps.delete(appId);
            setWindowShade(appId, false, { focus:false });
          }
          if(el){
            if(appId === 'contact' && typeof resetContactBookToDIEV === 'function') resetContactBookToDIEV(el);
            el.classList.remove('hidden');
            if(el.style.visibility === 'hidden') revealWindow(appId, { skipAnim: true });
          }
          if(wasMinimized) notifyGameRuntimeLifecycle(appId, 'restore');
          focusWindowAndRefreshTaskbar(appId);
          return el;
        }

        playSfx('fileOpen');

        let rect = defaultWindowRect();
        const area = $('#desktopArea').getBoundingClientRect();
        const gameRuntime = app.category === 'game' ? app.game?.runtime : null;
        const mobileStandaloneGame = !!gameRuntime?.mobileFullscreen && typeof isMobileGameMode === 'function' && isMobileGameMode();
        const savedRectRaw = (appId === 'about' || mobileStandaloneGame) ? null : getSavedWindowRect(appId);
        let savedRect = (appId === 'seeker' && savedRectRaw)
          ? applySeekerMinimumRect(savedRectRaw, area)
          : savedRectRaw;
        if(mobileMusic){
          const preferredWidth = Math.max(240, area.width - 32);
          const preferredHeight = Math.max(280, Math.floor(area.height * 0.72));
          if(savedRect){
            savedRect = normalizeWindowRect({
              ...savedRect,
              width: Math.max(savedRect.width, preferredWidth),
              height: Math.max(savedRect.height, preferredHeight),
            }, area, 16);
          }
        }
        if(mobileStandaloneGame){
          rect = normalizeWindowRect({
            left: 0,
            top: 0,
            width: Math.max(gameRuntime.mobileMinWidth || 240, Math.floor(area.width)),
            height: Math.max(gameRuntime.mobileMinHeight || 200, Math.floor(area.height)),
          }, area, 0);
        } else if(appId === 'games' && state.games.view === 'list'){
          rect = getGamesHubWindowRect(area, savedRect);
        } else if(appId === 'mediaplayer'){
          rect = normalizeWindowRect(getMediaPlayerRect(), area, 16);
        } else if(appId === 'contact' && !savedRect){
          const width = Math.min(state.isMobile ? area.width - 32 : 940, area.width - 32);
          const height = Math.min(state.isMobile ? area.height - 32 : 620, area.height - 32);
          rect = normalizeWindowRect({
            left:(area.width - width) / 2,
            top:(area.height - height) / 2,
            width,
            height,
          }, area, 16);
        } else if(appId === 'ical' && !savedRect){
          const width = Math.min(state.isMobile ? area.width - 20 : 1120, area.width - 24);
          const height = Math.min(state.isMobile ? area.height - 20 : 760, area.height - 24);
          rect = normalizeWindowRect({
            left:(area.width - width) / 2,
            top:(area.height - height) / 2,
            width,
            height,
          }, area, 12);
        } else if(mobileMusic && !savedRect){
          const width = Math.max(240, area.width - 32);
          const height = Math.max(280, Math.floor(area.height * 0.72));
          rect = normalizeWindowRect({
            left: (area.width - width) / 2,
            top: (area.height - height) / 2,
            width,
            height,
          }, area, 16);
        } else if(appId === 'seeker' && !savedRect){
          rect = normalizeWindowRect(getSeekerRect(area), area, 16);
        } else if(appId === 'settings' && state.settings.theme === 'blissos' && state.settings.blissosAqua && !savedRect){
          rect = defaultAquaSettingsWindowRect(area);
        } else if(savedRect){
          rect = normalizeWindowRect(savedRect, area, 16);
        } else {
          rect = normalizeWindowRect(rect, area, 16);
        }
        if(state.isMobile && appId === 'contact'){
          // Keep the mobile Contacts window fitted to the illustrated book.
          rect = getContactBookFitRect();
        } else if(state.isMobile && appId === 'ical'){
          rect = getMobileMaximizedRect();
        } else if(appId === 'contact' || appId === 'ical'){
          // Keep illustrated windows at their artwork ratio, including restored rectangles.
          rect = constrainFixedAspectWindowRect(appId, rect, area, 16);
        }
        const iconFile = app.category === 'game' && typeof getRegisteredGameIconFile === 'function'
          ? getRegisteredGameIconFile(appId)
          : (typeof app.iconFile === 'function' ? app.iconFile() : app.iconFile);
        const wstate = {
          id: appId,
          title: getIconLabel(app),
          titleKey: app.titleKey,
          icon: app.icon,
          iconFile: iconFile || null,
          minimized: false,
          shaded: false,
          fit: false,
          prevRect: null,
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          z: ++state.zTop,
          savedRect: Boolean(savedRect),
          userSized: appId === 'mediaplayer' || mobileMusic,
          autoFitObserver: null,
          lastFitKey: '',
          lastFitW: 0,
          lastFitH: 0,
          fitCache: null,
          lastSmartFit: null,
          mediaplayerFixed: appId === 'mediaplayer',
          deferReveal,
          skipAnimOpen: !!opts.skipAnimOpen,
          animationOriginEl: opts.sourceEl || null,
          animationOriginKind: sourceKind || 'desktop',
          animationOriginRect: sourceRect || null,
          smartFitPromise: Promise.resolve(getWindowRectFromState({ left: rect.left, top: rect.top, width: rect.width, height: rect.height })),
        };
        state.windows.set(appId, wstate);
        createWindowElement(wstate);
        const winEl = document.getElementById(`win_${appId}`);
        if(!deferReveal){
          focusWindowAndRefreshTaskbar(appId);
        }
        
        // Apply launch animation if enabled
        if(!deferReveal && winEl && state.animations){
          const iconEl = (opts.sourceEl && opts.sourceEl.isConnected && opts.sourceEl) || document.querySelector(`#iconGrid [data-app-id="${appId}"]`) || document.querySelector(`#blissosDock [data-dock-win-id="${appId}"]`) || document.querySelector(`#taskButtons [data-task-id="${appId}"]`);
          wstate.animationOriginEl = iconEl || null;
          wstate.animationOriginRect = sourceRect || null;
          animateAppLaunch(iconEl, winEl, usesClassicWindowAnimation() ? sourceRect : null, opts);
        }
        return winEl;
      }

      function closeApp(appId, runtimePrepared = false){
        const w = state.windows.get(appId);
        if(!w) return;
        const runtime = getGameRuntime(appId);
        if(w.gameRuntimeClosing && !runtimePrepared) return;
        const el = document.getElementById(`win_${appId}`);
        if(!runtimePrepared) playSfx('windowClose');

        if(runtime?.windowShell && !runtimePrepared){
          w.gameRuntimeClosing = true;
          w.gameRuntimeClosed = true;
          setGameRuntimeFocused(appId, false, 'window-close');
          const instance = w.gameRuntimeInstance;
          if(typeof instance?.beforeDestroy === 'function'){
            el?.classList.add('game-runtime-closing');
            Promise.resolve().then(()=>instance.beforeDestroy(w.gameRuntimeContext)).then(()=>{
              if(state.windows.get(appId) === w) closeApp(appId, true);
            }).catch(error=>{
              if(state.windows.get(appId) !== w) return;
              w.gameRuntimeClosed = false;
              w.gameRuntimeClosing = false;
              el?.classList.remove('game-runtime-closing');
              try{ instance.cancelDestroy?.(w.gameRuntimeContext); }catch{}
              const message = 'The game could not finish saving. Its window was kept open; try closing it again after the save completes.';
              try{ instance.reportError?.(message, w.gameRuntimeContext); }catch{}
              console.error(`Game runtime save flush failed (${appId}):`, error);
            });
            return;
          }
        }
        
        // Cleanup: wrap in try...catch to ensure window closes even if cleanup fails
        try {
          if(appId === 'games'){
            getGameRuntime(state.games.view)?.onClose?.(el);
            state.games.view = 'list';
            state.games.selectedId = null;
          } else if(getGameRuntime(appId)?.windowShell){
            w.gameRuntimeClosed = true;
            setGameRuntimeFocused(appId, false);
            destroyGameRuntimeInstance(w);
          } else if(getGameRuntime(appId)?.onClose){
            getGameRuntime(appId).onClose(el);
          }
        } catch(err){
          console.error('Error during game cleanup:', err);
        }
        if(w.gameRuntimeFullscreenListener){
          document.removeEventListener('fullscreenchange', w.gameRuntimeFullscreenListener);
          w.gameRuntimeFullscreenListener = null;
        }
        cleanupGameRuntimeWindowBindings(w);
        if(w.txtSaveTimer){
          clearTimeout(w.txtSaveTimer);
          w.txtSaveTimer = null;
        }
        if(appId === 'ical' && typeof disposeICalWindow === 'function') disposeICalWindow(document.getElementById('win_ical'));
        
        state.windows.delete(appId);
        try {
          if(w.autoFitObserver) w.autoFitObserver.disconnect();
        } catch(err){
          console.error('Error disconnecting autoFitObserver:', err);
        }
        
        if(state.activeWindowId === appId){
          state.activeWindowId = null;
          notifyGameRuntimeWindowFocusChange();
        }
        if(state.activeAppId === appId) state.activeAppId = 'bliss';
        renderTaskButtons();
        
        if(el){
          el._puiWindowControlObserver?.disconnect();
          delete el._puiWindowControlObserver;
          const origin = w.animationOriginEl && w.animationOriginEl.isConnected
            ? w.animationOriginEl
            : (w.animationOriginKind === 'dock' ? document.querySelector(`#blissosDock [data-dock-win-id="${appId}"]`)
              : w.animationOriginKind === 'quicklaunch' ? document.querySelector(`#taskQuickLaunch [data-app-id="${appId}"]`)
              : w.animationOriginKind === 'taskbar' ? document.querySelector(`#taskButtons [data-task-id="${appId}"]`)
              : document.querySelector(`#iconGrid [data-app-id="${appId}"]`)) || document.querySelector(`#taskButtons [data-task-id="${appId}"]`);
          const originRect = origin ? origin.getBoundingClientRect() : w.animationOriginRect;
          if(shouldAnimateWindowIconTransition() && originRect && originRect.width && originRect.height){
            animateAppCloseToIcon(el, originRect, ()=>el.remove());
          } else if(shouldAnimateWindowIconTransition() || (!usesClassicWindowAnimation() && state.animations)){
            el.classList.add('anim-close');
            el.addEventListener('animationend', ()=>{ el.remove(); }, { once:true });
          } else {
            el.remove();
          }
        }
        updateBlissOSActiveApp();
      }

      function animateAppCloseToIcon(winEl, to, onDone){
        const from = winEl.getBoundingClientRect();
        if(!from.width || !from.height || !to.width || !to.height){ onDone(); return; }
        winEl.style.visibility = 'hidden';
        animateWindowOutline(from, to, { duration:460, onFinish:onDone });
      }
      function minimizeApp(appId){
        const w = state.windows.get(appId);
        if(!w) return;
        if(isPlatinumSystemMenu()){
          if(getPlatinumWindowShellCapability(appId) === 'skeuomorphic'){
            minimizePlatinumSkeuomorphicWindow(appId);
          } else {
            setWindowShade(appId);
          }
          return;
        }
        playSfx('windowMinimize');
        // BlissOS specific minimise: use genie animation to dock
        // Use state.settings.theme rather than checking the DOM attribute, as
        // the body may not yet have the data-theme attribute applied when
        // this function runs. The BlissOS theme is stored in state.settings.theme.
        if(state && state.settings && state.settings.theme === 'blissos'){
          minimizeToDock(appId);
          setGameRuntimeFocused(appId, false);
          notifyGameRuntimeLifecycle(appId, 'minimize');
          return;
        }
        w.minimized = true;
        setGameRuntimeFocused(appId, false);
        notifyGameRuntimeLifecycle(appId, 'minimize');
        const el = document.getElementById(`win_${appId}`);
        if(el){
          if(shouldReduceMotion()){
            el.classList.add('hidden');
          } else {
            animateWindowToTaskbar(el, appId).then(()=>{
              if(w.minimized) el.classList.add('hidden');
            });
          }
        }
        if(state.activeWindowId === appId){
          state.activeWindowId = null;
          notifyGameRuntimeWindowFocusChange();
        }
        if(state.activeAppId === appId) state.activeAppId = 'bliss';
        renderTaskButtons();
        updateBlissOSActiveApp();
      }

function getPlatinumWindowShadeHeight(winEl){
  if(!winEl) return 24;
  const winRect = winEl.getBoundingClientRect();
  const selectors = ['> .frame > .titlebar'];
  let bottom = 0;
  for(const selector of selectors){
    const element = selector.startsWith('>')
      ? winEl.querySelector(`:scope ${selector}`)
      : winEl.querySelector(selector);
    const rect = element?.getBoundingClientRect();
    if(rect?.height) bottom = Math.max(bottom, rect.bottom - winRect.top);
  }
  const frame = winEl.querySelector(':scope > .frame');
  const trailingFrameSpace = selectors[0].startsWith('>')
    ? Number.parseFloat(getComputedStyle(frame || winEl).paddingBottom) || 0
    : 0;
  return Math.max(22, Math.ceil(bottom + trailingFrameSpace + 1));
}

function markWindowShadeHidden(element){
  if(!element) return;
  element.dataset.puiShadeHidden = '1';
  element.setAttribute('aria-hidden', 'true');
}

function clearWindowShadeHidden(winEl){
  winEl?.querySelectorAll('[data-pui-shade-hidden="1"]').forEach(element=>{
    if(element.getAttribute('aria-hidden') === 'true') element.removeAttribute('aria-hidden');
    delete element.dataset.puiShadeHidden;
  });
}

function getPlatinumWindowShellCapability(appId, winEl = document.getElementById(`win_${appId}`)){
  const app = APPS.find(candidate=>candidate.id === appId);
  if(app?.windowShellCapability === 'skeuomorphic' || app?.game?.runtime?.windowShell === true) return 'skeuomorphic';
  if(winEl?.dataset?.windowShellCapability === 'skeuomorphic') return 'skeuomorphic';
  return 'conventional';
}

function minimizePlatinumSkeuomorphicWindow(appId){
  const w = state.windows.get(appId);
  const winEl = document.getElementById(`win_${appId}`);
  if(!w || !winEl || w.minimized) return false;

  playSfx('windowMinimize');
  w.lastRect = getWindowRectFromState(w);
  w.minimized = true;
  winEl.classList.add('hidden');
  setGameRuntimeFocused(appId, false);
  notifyGameRuntimeLifecycle(appId, 'minimize');

  if(state.activeWindowId === appId){
    winEl.classList.remove('active');
    winEl.dataset.active = '0';
    state.activeWindowId = null;
    if(state.activeAppId === appId) state.activeAppId = 'bliss';
    const next = Array.from(state.windows.values())
      .filter(candidate=>candidate.id !== appId && !candidate.minimized && !candidate.shaded && !document.getElementById(`win_${candidate.id}`)?.classList.contains('hidden'))
      .sort((a,b)=>b.z - a.z)[0];
    if(next) focusWindow(next.id);
    else notifyGameRuntimeWindowFocusChange();
  }

  renderTaskButtons();
  updateBlissOSActiveApp();
  return true;
}

function syncPlatinumWindowControls(winEl){
  if(!winEl?.matches?.('.window')) return;
  window.syncPlatinumWindowControls = syncPlatinumWindowControls;
  if(!document.body._puiWindowShadeThemeObserver){
    const observer = new MutationObserver(()=>{
      document.querySelectorAll('.window').forEach(syncPlatinumWindowControls);
    });
    observer.observe(document.body, { attributes:true, attributeFilter:['data-theme', 'data-blissos-style'] });
    document.body._puiWindowShadeThemeObserver = observer;
  }
  const classic = document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]');
  const appId = winEl.id.replace(/^win_/, '');
  const wstate = state.windows.get(appId);
  const shadeControls = winEl.querySelectorAll('[data-action="shade"]');
  if(!classic){
    winEl.classList.remove('pui-window-shell', 'pui-window-shaded');
    winEl.style.removeProperty('--pui-window-shaded-height');
    clearWindowShadeHidden(winEl);
    winEl.querySelectorAll('.title-controls').forEach(group=>{
      const max = group.querySelector('[data-action="max"]');
      if(!max || group.querySelector('[data-action="min"]')) return;
      const min = document.createElement(max.tagName.toLowerCase());
      if(min instanceof HTMLButtonElement) min.type = 'button';
      min.className = 'wctl bevel';
      min.dataset.action = 'min';
      min.title = t('win.minimize');
      min.setAttribute('aria-label', t('win.minimize'));
      min.textContent = '_';
      group.insertBefore(min, max);
    });
    shadeControls.forEach(control=>control.remove());
    winEl.querySelectorAll('.pui-window-controls').forEach(group=>group.classList.remove('pui-window-controls'));
    if(wstate?.shaded){
      wstate.shaded = false;
      applyViewportSafeWindowRect(wstate.id, wstate, winEl, getWindowRectFromState(wstate));
      if(!state.activeWindowId) focusWindow(wstate.id);
    }
    return;
  }

  if(getPlatinumWindowShellCapability(appId, winEl) === 'skeuomorphic'){
    winEl.classList.remove('pui-window-shell', 'pui-window-shaded');
    winEl.style.removeProperty('--pui-window-shaded-height');
    clearWindowShadeHidden(winEl);
    shadeControls.forEach(control=>control.remove());
    winEl.querySelectorAll('.pui-window-controls').forEach(group=>group.classList.remove('pui-window-controls'));
    if(wstate?.shaded){
      wstate.shaded = false;
      applyViewportSafeWindowRect(wstate.id, wstate, winEl, getWindowRectFromState(wstate));
      if(!state.activeWindowId) focusWindow(wstate.id);
    }
    return;
  }

  winEl.classList.add('pui-window-shell');
  const primary = winEl.querySelector(':scope > .frame > .titlebar > .title-controls')
    || winEl.querySelector('.title-controls');
  const groups = primary ? [primary] : [];

  const title = winEl.querySelector(':scope > .frame > .titlebar .title-left strong')?.textContent?.trim() || winEl.id;
  for(const group of groups){
    group.classList.add('pui-window-controls');
    group.querySelectorAll('[data-action="close"], [data-action="max"], [data-action="shade"]').forEach(control=>{
      control.setAttribute('role', 'button');
      control.tabIndex = 0;
      if(control.dataset.action !== 'shade'){
        control.setAttribute('aria-label', control.dataset.action === 'close' ? t('win.close') : t('win.maximize'));
      }
    });
    let shade = group.querySelector('[data-action="shade"]');
    if(!shade){
      shade = group.querySelector('[data-action="min"]');
      if(shade){
        shade.dataset.action = 'shade';
        shade.dataset.windowNoDrag = '1';
        shade.classList.add('pui-window-control');
        shade.removeAttribute('role');
        shade.removeAttribute('tabindex');
      }
    }
    if(!shade) continue;
    const shaded = !!wstate?.shaded;
    const label = t(shaded ? 'win.restoreShade' : 'win.shade');
    shade.title = label;
    shade.setAttribute('role', 'button');
    shade.tabIndex = 0;
    shade.setAttribute('aria-label', `${label} — ${title}`);
    shade.setAttribute('aria-pressed', shaded ? 'true' : 'false');
  }

  winEl.querySelectorAll('[data-action="min"]').forEach(control=>control.remove());

  if(!winEl._puiWindowControlObserver){
    const observer = new MutationObserver(()=>syncPlatinumWindowControls(winEl));
    observer.observe(winEl, { childList:true, subtree:true });
    winEl._puiWindowControlObserver = observer;
  }
}

function setWindowShade(appId, force = undefined, opts = {}){
  const w = state.windows.get(appId);
  const winEl = document.getElementById(`win_${appId}`);
  if(!w || !winEl || !document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]') || getPlatinumWindowShellCapability(appId, winEl) === 'skeuomorphic') return false;
  const shaded = force === undefined ? !w.shaded : !!force;
  if(shaded === !!w.shaded) return true;
  if(shaded){
    const hasOwnedModal = Array.from(document.querySelectorAll('dialog[open][aria-modal="true"]'))
      .some(dialog=>dialog.dataset.ownerWindowId === winEl.id);
    if(hasOwnedModal) return false;
    w.shaded = true;
    winEl.classList.add('pui-window-shaded');
    winEl.style.setProperty('--pui-window-shaded-height', `${getPlatinumWindowShadeHeight(winEl)}px`);
    markWindowShadeHidden(winEl.querySelector('.content'));
    markWindowShadeHidden(winEl.querySelector('.menubar'));
    markWindowShadeHidden(winEl.querySelector('.menu-drop'));
    if(state.activeWindowId === appId){
      setGameRuntimeFocused(appId, false, 'window-shade');
      winEl.classList.remove('active');
      winEl.dataset.active = '0';
      state.activeWindowId = null;
      if(state.activeAppId === appId) state.activeAppId = 'bliss';
      const next = Array.from(state.windows.values())
        .filter(candidate=>candidate.id !== appId && !candidate.minimized && !candidate.shaded && !document.getElementById(`win_${candidate.id}`)?.classList.contains('hidden'))
        .sort((a,b)=>b.z - a.z)[0];
      if(next) focusWindow(next.id);
      else notifyGameRuntimeWindowFocusChange();
      const activeElement = document.activeElement;
      if(activeElement && winEl.contains(activeElement)) activeElement.blur?.();
    }
  } else {
    w.shaded = false;
    winEl.classList.remove('pui-window-shaded');
    winEl.style.removeProperty('--pui-window-shaded-height');
    clearWindowShadeHidden(winEl);
    applyViewportSafeWindowRect(appId, w, winEl, getWindowRectFromState(w));
    if(opts.focus !== false) focusWindow(appId);
  }
  syncPlatinumWindowControls(winEl);
  renderTaskButtons();
  updateBlissOSActiveApp();
  return true;
}

function hasCompactNativeGameFit(winEl){
  return Boolean(winEl?.matches('.game-window-independent:is(#win_snake, #win_minesweeper):not(.mobile-game)'));
}

      function getWindowContentTargetSize(winEl, appId, maxWidth){
  if(!winEl) return { targetW: 500, targetH: 500 };

  const content = winEl.querySelector('.content');
  if(!content) return { targetW: 500, targetH: 500 };

  if(winEl.classList.contains('platinum-game-compact')){
    const toolbar = content.querySelector(':scope > .game-runtime-toolbar');
    const body = content.querySelector(':scope > :is(.snake-layout, .mine-shell)');
    const board = body?.querySelector('#mineBoard');
    if(toolbar && body){
      // Fit around the native play area instead of measuring the stretching scroll container.
      if(appId === 'snake'){
        const layout = getComputedStyle(body);
        const px = value => parseFloat(value) || 0;
        const side = px(layout.getPropertyValue('--platinum-snake-board-size'));
        const scoreH = px(layout.getPropertyValue('--platinum-snake-score-height'));
        const panelEdge = 2 * px(layout.getPropertyValue('--platinum-snake-panel-border'));
        if(side > 0){
          return {
            targetW:side + panelEdge + px(layout.paddingLeft) + px(layout.paddingRight)
              + winEl.offsetWidth - content.offsetWidth + 2,
            targetH:side + scoreH + panelEdge + px(layout.paddingTop) + px(layout.paddingBottom)
              + toolbar.offsetHeight + winEl.offsetHeight - content.offsetHeight + 2,
          };
        }
      }
      if(board){
        const preferred = parseFloat(board.style.getPropertyValue('--mine-cell-size')) || 30;
        const cols = parseInt(board.style.getPropertyValue('--mine-cols'), 10) || 9;
        const rows = parseInt(board.style.getPropertyValue('--mine-rows'), 10) || 9;
        const statsH = body.querySelector('.mine-stats')?.offsetHeight || 0;
        return {
          targetW:Math.max(420, cols * (preferred + 2) + 26) + winEl.offsetWidth - content.offsetWidth,
          targetH:toolbar.offsetHeight + statsH + rows * (preferred + 2) + 20
            + winEl.offsetHeight - content.offsetHeight,
        };
      }
    }
  }

  if(hasCompactNativeGameFit(winEl)){
    const px = value => parseFloat(value) || 0;
    const box = node=>{
      if(!node) return { x:0, y:0, outerHeight:0 };
      const style = getComputedStyle(node);
      const marginsY = px(style.marginTop) + px(style.marginBottom);
      return {
        x:px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth),
        y:px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth),
        outerHeight:node.offsetHeight ? node.offsetHeight + marginsY : 0,
      };
    };
    const edge = box(content);
    const extraW = winEl.offsetWidth - content.offsetWidth + edge.x;
    const extraH = winEl.offsetHeight - content.offsetHeight + edge.y;
    const toolbarEl = content.querySelector(':scope > .native-game-toolbar');
    const toolbar = box(toolbarEl);
    if(appId === 'snake'){
      const layout = getComputedStyle(content.querySelector('.snake-layout'));
      const side = px(layout.getPropertyValue('--snake-preferred-side')) || 336;
      const reserve = px(layout.getPropertyValue('--snake-score-height')) +
        px(layout.getPropertyValue('--snake-action-reserve'));
      return { targetW:side + extraW, targetH:side + reserve + toolbar.outerHeight + extraH + 2 };
    }
    const board = content.querySelector('#mineBoard');
    if(board){
      const preferred = px(board.style.getPropertyValue('--mine-cell-size')) || 30;
      const cols = px(board.style.getPropertyValue('--mine-cols')) || 9;
      const rows = px(board.style.getPropertyValue('--mine-rows')) || 9;
      const boardShell = box(content.querySelector('.mine-board-shell'));
      const boardWrap = box(content.querySelector('.mine-board-wrap'));
      const header = box(content.querySelector('.mine-header'));
      const paddingW = extraW + boardShell.x + boardWrap.x;
      const controls = toolbarEl ? [...toolbarEl.children].filter(node => node.offsetWidth) : [];
      const controlsW = controls.length
        ? controls.reduce((sum, node) => sum + node.offsetWidth, 0)
          + (controls.length - 1) * px(getComputedStyle(toolbarEl).columnGap) + toolbar.x + extraW
        : 0;
      const step = Math.min(preferred + 2, (maxWidth - paddingW + 1) / cols);
      return {
        targetW:Math.min(maxWidth, Math.max(controlsW + 2, 326, cols * step + paddingW)),
        targetH:rows * step + extraH + boardShell.y + boardWrap.y + header.outerHeight + toolbar.outerHeight + 2,
      };
    }
  }

  const frameRect = winEl.getBoundingClientRect();
  const contentRect = content.getBoundingClientRect();
  
  const extraW = frameRect.width - contentRect.width;
  const extraH = frameRect.height - contentRect.height;

  let intrinsicW = 0;
  let intrinsicH = 0;

  // Check for direct child with explicit size
  if (content.firstElementChild) {
    const child = content.firstElementChild;
    const style = getComputedStyle(child);
    if (style.width !== 'auto' && style.width.endsWith('px')) {
      intrinsicW = Math.max(intrinsicW, child.scrollWidth);
    }
     if (style.height !== 'auto' && style.height.endsWith('px')) {
      intrinsicH = Math.max(intrinsicH, child.scrollHeight);
    }
  }

  intrinsicW = Math.max(intrinsicW, content.scrollWidth);
  intrinsicH = Math.max(intrinsicH, content.scrollHeight);

  // Respect minimum dimensions from data attributes
  const minW = parseInt(content.dataset.fitMinW || '0', 10);
  const minH = parseInt(content.dataset.fitMinH || '0', 10);
  
  let targetW = Math.max(intrinsicW, minW) + extraW;
  let targetH = Math.max(intrinsicH, minH) + extraH;

  return { targetW, targetH };
}

function applyNiceSquareish(targetW, targetH, opts = {}){
  const { maxAspect = 1.3, maxGrowth = 1.25 } = opts;
  const aspect = targetW / targetH;

  if(aspect > maxAspect){
    const newH = Math.ceil(targetW / maxAspect);
    if(newH <= targetH * maxGrowth){
      targetH = newH;
    }
  } else if((1/aspect) > maxAspect){
    const newW = Math.ceil(targetH / maxAspect);
    if(newW <= targetW * maxGrowth){
      targetW = newW;
    }
  }
  return { targetW, targetH };
}

function suppressNextSyntheticClick(){
  let cleaned = false;
  let timerId = null;
  const cleanup = ()=>{
    if(cleaned) return;
    cleaned = true;
    document.removeEventListener('click', onClickCapture, true);
    if(timerId){
      clearTimeout(timerId);
      timerId = null;
    }
  };
  const onClickCapture = (e)=>{
    cleanup();
    e.preventDefault();
    e.stopPropagation();
    if(typeof e.stopImmediatePropagation === 'function'){
      e.stopImmediatePropagation();
    }
  };
  document.addEventListener('click', onClickCapture, true);
  timerId = setTimeout(cleanup, 450);
}

function toggleFitWindow(appId) {
  const w = state.windows.get(appId);
  if(!w) return;
  if(w.shaded) setWindowShade(appId, false);
  const winEl = document.getElementById(`win_${appId}`);
  if(!winEl) return;
  const btn = winEl.querySelector('.wctl[data-action="max"]');
  const fromRect = winEl.getBoundingClientRect();
  const allowGenie = state.settings.theme !== 'blissos' && !shouldReduceMotion();
  const fitDuration = state.isMobile ? Math.round(TASKBAR_GENIE.duration * 0.85) : TASKBAR_GENIE.duration;
  let targetRect;
  if(w.fit){
    w.fit = false;
    winEl.classList.remove('fit');
    if(btn) btn.textContent = '□';
    if(w.prevRect){
      const area = $('#desktopArea').getBoundingClientRect();
      targetRect = normalizeWindowRect(w.prevRect, area, 16);
      w.prevRect = null;
    }
  } else {
    w.prevRect = { left:w.left, top:w.top, width:w.width, height:w.height };
    w.fit = true;
    winEl.classList.add('fit');
    if(btn) btn.textContent = '❐';
    if(appId === 'contact'){
      targetRect = getContactBookFitRect();
    } else if(appId === 'ical'){
      targetRect = getICalFitRect();
    } else {
      targetRect = getMobileMaximizedRect();
    }
  }

  if(targetRect){
    assignWindowRect(winEl, w, targetRect);
  } else {
    smartFitWindow(winEl, 'restore').then(()=>{
      if(!allowGenie) return;
      const toRect = winEl.getBoundingClientRect();
      if(Math.abs(toRect.width - fromRect.width) > 1 || Math.abs(toRect.height - fromRect.height) > 1 || Math.abs(toRect.left - fromRect.left) > 1 || Math.abs(toRect.top - fromRect.top) > 1){
        animateWindowRectTransition(winEl, fromRect, toRect, { duration:fitDuration });
      }
    });
    return;
  }
  if(!allowGenie) return;
  const toRect = winEl.getBoundingClientRect();
  if(Math.abs(toRect.width - fromRect.width) > 1 || Math.abs(toRect.height - fromRect.height) > 1 || Math.abs(toRect.left - fromRect.left) > 1 || Math.abs(toRect.top - fromRect.top) > 1){
    animateWindowRectTransition(winEl, fromRect, toRect, { duration:fitDuration });
  }
}


      function focusWindow(appId) {
        if (!state.windows.has(appId)) return;
        if(document.body.dataset.theme === 'bliss98' && appId !== 'seeker'){
          if(state.menuOpen?.winId === 'seeker') closeWindowMenu();
          if(state.activeWindowId === 'seeker'){
            const seekerShell=document.querySelector('#win_seeker [data-seeker-shell="1"]');
            seekerShell?.querySelector('[data-seeker-address-menu="1"]')?.classList.add('hidden');
            seekerShell?.querySelector('[data-seeker-address-toggle]')?.setAttribute('aria-expanded','false');
            seekerShell?.querySelector('.b98-seeker-view-menu')?.classList.add('hidden');
            seekerShell?.querySelector('[data-seeker-views-toggle]')?.setAttribute('aria-expanded','false');
          }
        }
        const w = state.windows.get(appId);
        const winEl = document.getElementById('win_' + appId);
        
        if (!winEl) return;

        // z-index controls stacking; keep the DOM node in place so changing
        // focus cannot interrupt the pointer sequence that will produce click.
        w.z = ++state.zTop;
        winEl.style.zIndex = w.z;

        const prevActiveId = state.activeWindowId;
        if(prevActiveId && prevActiveId !== appId){
          setGameRuntimeFocused(prevActiveId, false);
          const prevWin = document.getElementById('win_' + prevActiveId);
          if(prevWin){
            prevWin.classList.remove('active');
            prevWin.dataset.active = '0';
          }
          const prevTask = document.getElementById('task_' + prevActiveId) || document.querySelector(`[data-task-id="${prevActiveId}"]`);
          if(prevTask) prevTask.classList.remove('pressed', 'active');
        }
        document.querySelectorAll('.window').forEach(el => {
          if(el === winEl) return;
          el.classList.remove('active');
          el.dataset.active = '0';
        });
        document.querySelectorAll('.task-item.active').forEach(t => t.classList.remove('active'));
        winEl.classList.add('active');
        winEl.dataset.active = '1';
        winEl.querySelector('.titlebar')?.style.removeProperty('filter');

        // Atualiza Taskbar
        const taskItem = document.getElementById('task_' + appId) || document.querySelector(`[data-task-id="${appId}"]`);
        document.querySelectorAll('.task-item.pressed').forEach(t => {
          if(t !== taskItem) t.classList.remove('pressed');
        });
        if (taskItem) taskItem.classList.add('pressed');

        state.activeWindowId = appId;
        // Reconcile runtime focus even when this window is already active.
        // A runtime can have lost its own focus while the active window id
        // stayed unchanged (for example, after the input shield took a gesture).
        if(!w.shaded) setGameRuntimeFocused(appId, true);
        notifyGameRuntimeWindowFocusChange();

        // BlissOS: atualizar app ativo no menu bar
        updateBlissOSActiveApp();
        closeBlissOSAppMenu();
      }

      function focusWindowAndRefreshTaskbar(appId){
        focusWindow(appId);
        renderTaskButtons();
      }

      let gameRuntimeLifecycleListenersInstalled = false;
      let gameRuntimeBrowserUnavailable = !!document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());

      function pauseGameRuntimeForShell(appId, reason){
        const wstate = state.windows.get(appId);
        const runtime = getGameRuntime(appId);
        const instance = wstate?.gameRuntimeInstance;
        if(runtime?.capabilities?.pause !== true || !instance || !wstate.gameRuntimeReady) return false;
        if(typeof instance.autoPause !== 'function') return false;
        try{
          instance.autoPause.call(instance, reason, wstate.gameRuntimeContext);
          return true;
        } catch(error){
          console.error(`Game runtime auto-pause failed (${appId}, ${reason}):`, error);
          return false;
        }
      }

      function pausePausableGameRuntimes(reason){
        if(!state?.windows) return;
        state.windows.forEach((wstate, appId)=>{
          if(wstate.minimized) return;
          pauseGameRuntimeForShell(appId, reason);
        });
      }

      function syncGameRuntimeFocusAfterBrowserReturn(){
        if(document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus())) return;
        gameRuntimeBrowserUnavailable = false;
        const appId = state.activeWindowId;
        if(!appId) return;
        const wstate = state.windows.get(appId);
        if(wstate && !wstate.minimized && wstate.gameRuntimeReady) setGameRuntimeFocused(appId, true);
      }

      function ensureGameRuntimeLifecycleListeners(){
        if(gameRuntimeLifecycleListenersInstalled) return;
        gameRuntimeLifecycleListenersInstalled = true;
        gameRuntimeBrowserUnavailable = !!document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
        let browserLossToken = 0;
        const isFocusedInsideGameIframe = ()=>{
          const active = document.activeElement;
          if(!active?.matches?.('iframe[data-iframe-runtime-frame]')) return false;
          return !document.hidden && (typeof document.hasFocus !== 'function' || document.hasFocus());
        };
        const pauseForBrowserLoss = reason=>{
          if(gameRuntimeBrowserUnavailable) return;
          const token = ++browserLossToken;
          window.setTimeout(()=>{
            if(token !== browserLossToken) return;
            // A transient window blur while focus moves inside a Ruffle
            // player is not loss of the browser document. Only blur runtimes
            // when the page is actually hidden or the document lost focus.
            if(!document.hidden && typeof document.hasFocus === 'function' && document.hasFocus()) return;
            // Focusing an embedded game can blur the parent browsing context
            // while BLISS itself remains the focused browser document.
            if(isFocusedInsideGameIframe()) return;
            if(gameRuntimeBrowserUnavailable) return;
            gameRuntimeBrowserUnavailable = true;
            if(state.activeWindowId) setGameRuntimeFocused(state.activeWindowId, false, reason);
            pausePausableGameRuntimes(reason);
          }, 0);
        };
        window.addEventListener('blur', ()=>pauseForBrowserLoss('browser-blur'));
        window.addEventListener('focus', ()=>{
          browserLossToken += 1;
          syncGameRuntimeFocusAfterBrowserReturn();
        });
        document.addEventListener('visibilitychange', ()=>{
          if(document.hidden) pauseForBrowserLoss('page-hidden');
          else {
            browserLossToken += 1;
            syncGameRuntimeFocusAfterBrowserReturn();
          }
        });
      }

      function notifyGameRuntimeWindowFocusChange(){
        document.dispatchEvent(new Event('bliss:game-window-focus-change'));
      }

      function setGameRuntimeFocused(appId, focused, pauseReason = 'focus-lost'){
        const wstate = state.windows.get(appId);
        const runtime = getGameRuntime(appId);
        const instance = wstate?.gameRuntimeInstance;
        if(!runtime?.windowShell || !instance || !wstate.gameRuntimeReady) return;
        const runtimeFocused = focused && !gameRuntimeBrowserUnavailable;
        if(wstate.gameRuntimeFocused === runtimeFocused) return;
        wstate.gameRuntimeFocused = runtimeFocused;
        const callback = instance[runtimeFocused ? 'focus' : 'blur'];
        if(typeof callback === 'function'){
          try{ callback.call(instance, wstate.gameRuntimeContext); }
          catch(error){ console.error(`Game runtime ${focused ? 'focus' : 'blur'} failed (${appId}):`, error); }
        }
        if(runtime.capabilities?.pause === true){
          if(!runtimeFocused) pauseGameRuntimeForShell(appId, pauseReason);
          return;
        }
      }

      function notifyGameRuntimeLifecycle(appId, phase, ...args){
        const wstate = state.windows.get(appId);
        const runtime = getGameRuntime(appId);
        const instance = wstate?.gameRuntimeInstance;
        if(!runtime?.windowShell || !instance || !wstate.gameRuntimeReady) return;
        if(runtime.capabilities?.pause === true && (phase === 'minimize' || phase === 'restore')) return;
        const callback = instance[phase];
        if(typeof callback !== 'function') return;
        try{ callback.call(instance, wstate.gameRuntimeContext, ...args); }
        catch(error){ console.error(`Game runtime ${phase} failed (${appId}):`, error); }
      }

      function destroyGameRuntimeInstance(wstate, instance = wstate?.gameRuntimeInstance){
        if(!wstate || !instance || wstate.gameRuntimeDestroyedInstance === instance) return;
        wstate.gameRuntimeDestroyedInstance = instance;
        if(wstate.gameRuntimeInstance === instance) wstate.gameRuntimeInstance = null;
        const callback = instance.destroy;
        if(typeof callback === 'function'){
          try{ callback.call(instance, wstate.gameRuntimeContext); }
          catch(error){ console.error(`Game runtime destroy failed (${wstate.id}):`, error); }
        }
        cleanupGameRuntimeWindowBindings(wstate);
      }

      function cleanupGameRuntimeWindowBindings(wstate){
        if(!wstate) return;
        const host = wstate.gameRuntimeContext?.host;
        const eventRoot = wstate.gameRuntimeContext?.windowElement || host;
        if(eventRoot && wstate.gameRuntimeToolbarListener){
          eventRoot.removeEventListener('click', wstate.gameRuntimeToolbarListener);
          wstate.gameRuntimeToolbarListener = null;
        }
        if(typeof wstate.gameAudioControlsCleanup === 'function'){
          try{ wstate.gameAudioControlsCleanup(); }
          catch(error){ console.error(`Game audio control cleanup failed (${wstate.id}):`, error); }
          wstate.gameAudioControlsCleanup = null;
        }
        wstate.gameRuntimeAudioSettings = null;
      }

      function mountGameWindowRuntime(appDefinition, winEl, wstate){
        const runtime = appDefinition?.game?.runtime;
        const host = winEl?.querySelector('.content');
        if(!runtime?.windowShell || !host || typeof runtime.mount !== 'function') return;
        ensureGameRuntimeLifecycleListeners();
        host.dataset.gameRuntimeHost = appDefinition.id;
        const aspect = getGameRuntimeAspectForWindow(appDefinition.id);
        if(aspect > 0) host.style.setProperty('--game-runtime-aspect-ratio', String(aspect));
        const audioSettings = runtime.capabilities?.audio === true ? createGameAudioInstanceSettings() : null;
        const context = Object.freeze({
          appId:appDefinition.id,
          windowId:appDefinition.id,
          app:appDefinition,
          windowElement:winEl,
          host,
          audioSettings,
          isFocused:()=>state.activeWindowId === appDefinition.id && !state.windows.get(appDefinition.id)?.minimized,
          focus:()=>focusWindow(appDefinition.id),
          requestFullscreen:(target=host)=>{
            if(!runtime.capabilities?.fullscreen || !target || (target !== winEl && target !== host && !host.contains(target))) return Promise.resolve(false);
            const requestTarget = winEl.classList.contains('aqua-game-window-v2') ? winEl : target;
            const currentFullscreenElement = document.fullscreenElement;
            if(currentFullscreenElement && (currentFullscreenElement === requestTarget || winEl.contains(currentFullscreenElement))){
              if(typeof document.exitFullscreen !== 'function') return Promise.resolve(false);
              return Promise.resolve(document.exitFullscreen()).then(()=>true).catch(()=>false);
            }
            if(typeof requestTarget.requestFullscreen !== 'function') return Promise.resolve(false);
            return requestTarget.requestFullscreen({ navigationUI:'hide' }).then(()=>true).catch(()=>false);
          },
        });
        wstate.gameRuntimeContext = context;
        wstate.gameRuntimeAudioSettings = audioSettings;
        if(audioSettings) wstate.gameAudioControlsCleanup = bindGameAudioControls(winEl, { settings:audioSettings, persist:false });
        const onToolbarAction = event=>{
          const target = getEventTargetEl(event)?.closest?.('[data-game-runtime-action]');
          if(!target || !winEl.contains(target)) return;
          const action = target.dataset.gameRuntimeAction;
          if(action === 'credits'){
            event.preventDefault();
            openGameCredits(appDefinition.id);
            return;
          }
          const callback = wstate.gameRuntimeInstance?.toolbarActions?.[action];
          if(typeof callback !== 'function'){
            if(action === 'fullscreen' && runtime.capabilities?.fullscreen === true){
              event.preventDefault();
              Promise.resolve(context.requestFullscreen(host)).catch(error=>console.error(`Game fullscreen request failed (${appDefinition.id}):`, error));
            }
            return;
          }
          event.preventDefault();
          try{
            Promise.resolve(callback.call(wstate.gameRuntimeInstance, event, context)).catch(error=>{
              console.error(`Game runtime toolbar action failed (${appDefinition.id}/${action}):`, error);
            });
          } catch(error){
            console.error(`Game runtime toolbar action failed (${appDefinition.id}/${action}):`, error);
          }
        };
        wstate.gameRuntimeToolbarListener = onToolbarAction;
        winEl.addEventListener('click', onToolbarAction);
        const isCurrent = ()=>state.windows.get(appDefinition.id) === wstate && !wstate.gameRuntimeClosed;
        const onFullscreenChange = ()=>{
          if(!runtime.capabilities?.fullscreen) return;
          const fullscreenElement = document.fullscreenElement;
          const active = !!fullscreenElement && (fullscreenElement === winEl || fullscreenElement === host || host.contains(fullscreenElement));
          const button = winEl.querySelector('[data-game-runtime-action="fullscreen"]');
          if(button) setGameFullscreenButtonState(button, active);
          notifyGameRuntimeLifecycle(appDefinition.id, 'fullscreen', active);
        };
        wstate.gameRuntimeFullscreenListener = onFullscreenChange;
        document.addEventListener('fullscreenchange', onFullscreenChange);
        const fail = error=>{
          if(wstate.gameRuntimeInstance) destroyGameRuntimeInstance(wstate);
          cleanupGameRuntimeWindowBindings(wstate);
          if(wstate.gameRuntimeFullscreenListener){
            document.removeEventListener('fullscreenchange', wstate.gameRuntimeFullscreenListener);
            wstate.gameRuntimeFullscreenListener = null;
          }
          if(!isCurrent()) return;
          wstate.gameRuntimeFailed = true;
          wstate.gameRuntimeReady = false;
          console.error(`Game runtime failed to initialize (${appDefinition.id}):`, error);
          showGameRuntimeErrorDialog(appDefinition.id, appDefinition.titleKey, error?.message || t('games.runtime.failed'));
          host.replaceChildren();
        };
        let mountResult;
        try{
          mountResult = runtime.mount(host, context);
        } catch(error){
          fail(error);
          return;
        }
        Promise.resolve(mountResult).then(instance=>{
          if(!instance) throw new Error('A windowed game runtime must return an instance.');
          if(!isCurrent()){
            destroyGameRuntimeInstance(wstate, instance);
            return null;
          }
          wstate.gameRuntimeInstance = instance;
          for(const action of Array.isArray(runtime.toolbarActions) ? runtime.toolbarActions : []){
            if(action && typeof action === 'object' && typeof instance.toolbarActions?.[action.id] !== 'function'){
              throw new Error(`The runtime did not provide the configured toolbar action "${action.id}".`);
            }
          }
          if(runtime.capabilities?.pause === true && typeof instance.autoPause !== 'function'){
            throw new Error('A pausable game runtime must return an instance with an autoPause method.');
          }
          if(!instance.ready || typeof instance.ready.then !== 'function'){
            throw new Error('A windowed game runtime must return an instance with a ready promise.');
          }
          return Promise.resolve(instance.ready).then(()=>instance);
        }).then(instance=>{
          if(!instance) return;
          if(!isCurrent()){
            destroyGameRuntimeInstance(wstate, instance);
            return;
          }
          wstate.gameRuntimeReady = true;
          if(wstate.minimized){
            pauseGameRuntimeForShell(appDefinition.id, 'minimize');
            notifyGameRuntimeLifecycle(appDefinition.id, 'minimize');
          }
          else if(wstate.shaded){
            setGameRuntimeFocused(appDefinition.id, false, 'window-shade');
          }
          else if(gameRuntimeBrowserUnavailable){
            setGameRuntimeFocused(appDefinition.id, false, 'browser-unavailable');
            pauseGameRuntimeForShell(appDefinition.id, 'browser-unavailable');
          }
          else if(state.activeWindowId === appDefinition.id){
            setGameRuntimeFocused(appDefinition.id, true);
          }
          else {
            pauseGameRuntimeForShell(appDefinition.id, 'focus-lost');
          }
          if(!wstate.gameSessionRecorded){
            wstate.gameSessionRecorded = true;
            recordGameLaunch(appDefinition.id);
          }
        }).catch(fail);
      }

      function createWindowElement(wstate){
        const appId = wstate.id;
        const appDefinition = APPS.find(app => app.id === appId);
        const bliss98Seeker = appId === 'seeker' && document.body.dataset.theme === 'bliss98';
        const showSeekerBrandAnimation = bliss98Seeker && state.animations !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
        const mobileStandaloneGame = !!appDefinition?.game?.runtime?.mobileFullscreen && typeof isMobileGameMode === 'function' && isMobileGameMode();
        if(appId === 'games' && state.games.view === 'list'){
          state.games.page = 'home';
          state.games.pageHistory = ['home'];
          state.games.pageHistoryIndex = 0;
          state.games.searchQuery = '';
        }
        const el = document.createElement('div');
        el.className = 'window';
        el.dataset.windowControls = wstate.windowControls || appDefinition?.windowControls || 'default';
        el.dataset.windowShellCapability = appDefinition?.windowShellCapability === 'skeuomorphic' || appDefinition?.game?.runtime?.windowShell === true
          ? 'skeuomorphic'
          : 'conventional';
        if(appDefinition?.game?.runtime?.windowShell) el.classList.add('game-window-independent');
        if(appId === 'music' && state.isMobile) el.classList.add('music-mobile-window');
        if(wstate.kind) el.classList.add(`win-${wstate.kind}`);
        el.id = `win_${appId}`;
        el.style.left = wstate.left + 'px';
        el.style.top = wstate.top + 'px';
        el.style.width = wstate.width + 'px';
        el.style.height = wstate.height + 'px';
        el.style.zIndex = String(wstate.z);
        el.style.visibility = 'hidden';
        if(state.animations && !wstate.skipAnimOpen) el.classList.add('anim-open');

        const renderedBodyHTML = typeof wstate.contentHTML === 'function'
          ? wstate.contentHTML()
          : (appDefinition?.game?.runtime?.windowShell && typeof appDefinition.game.runtime.renderMarkup === 'function'
            ? appDefinition.game.runtime.renderMarkup(appDefinition)
            : (CONTENT[appId] ? CONTENT[appId]() : `<h2>${wstate.title}</h2><p>Sem conteúdo.</p>`));
        const bodyHTML = appDefinition?.game?.runtime?.windowShell
          ? composeGameRuntimeMarkup(appDefinition, renderedBodyHTML)
          : renderedBodyHTML;
        const titleIconSize = appDefinition?.game?.runtime?.windowShell ? 20 : 16;

        el.innerHTML = `
          <div class="frame bevel">
            ${appId === 'games' ? '<div class="games-header">' : ''}
            <div class="titlebar${appId === 'games' ? ' games-window-titlebar' : ''}"${appId === 'contact' || appId === 'ical' ? '' : ' data-drag="1"'}>
              <div class="title-left">
                <span class="win-title-icon" data-win-title-icon="1" style="width:${titleIconSize}px;height:${titleIconSize}px;display:inline-flex;">${getThemedIconHtml(wstate, wstate.title, titleIconSize)}</span>
                <strong>${wstate.title}</strong>
              </div>
              <div class="title-controls">
                <div class="wctl bevel" title="${t('win.minimize')}" data-action="min">_</div>
                <div class="wctl bevel" title="${t('win.maximize')}" data-action="max">&#x25A1;</div>
                <div class="wctl bevel" title="${t('win.close')}" data-action="close">×</div>
              </div>
            </div>
            ${appId === 'games' ? `<nav class="games-toolbar" aria-label="${t('games.nav.label')}" data-games-toolbar>
                <div class="games-toolbar-nav">
                  <button class="games-history-button" type="button" data-games-history="back" data-i18n-title="games.nav.back" data-i18n-aria="games.nav.back" disabled>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5 5 8l5.5 5.5" /></svg>
                  </button>
                  <button class="games-history-button" type="button" data-games-history="forward" data-i18n-title="games.nav.forward" data-i18n-aria="games.nav.forward" disabled>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5.5 2.5 5.5 5.5-5.5 5.5" /></svg>
                  </button>
                </div>
                <div class="games-segment-control" role="tablist" data-i18n-aria="games.nav.pages">
                  <button class="games-nav-tab active" type="button" role="tab" data-games-page="home" aria-selected="true" aria-current="page" data-i18n="games.page.home">Home</button>
                  <button class="games-nav-tab" type="button" role="tab" data-games-page="all-games" aria-selected="false" data-i18n="games.page.allGames">All Games</button>
                  <button class="games-nav-tab" type="button" role="tab" data-games-page="top-games" aria-selected="false" data-i18n="games.page.topGames">Top Games</button>
                  <button class="games-nav-tab" type="button" role="tab" data-games-page="recently-played" aria-selected="false" data-i18n="games.page.recentlyPlayed">Recently Played</button>
                </div>
                <label class="games-search">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m12.5 12.5 4 4" /></svg>
                  <input type="search" name="games-search" data-games-search data-i18n-placeholder="games.search.placeholder" placeholder="Search Games" data-i18n-aria="games.search.placeholder" />
                </label>
              </nav>`
              : appId === 'trash'
              ? `<div class="trash-actions">
                  <button class="btn bevel" type="button" data-trash-action="empty">${t('dialog.trash.emptyAction')}</button>
                </div>`
              : bliss98Seeker
              ? `<div class="menubar b98-seeker-menubar" role="menubar" aria-label="${t('seeker.menuBar')}">
                  <span data-menu="file" data-i18n="seeker.menu.file" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.file')}</span>
                  <span data-menu="edit" data-i18n="seeker.menu.edit" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.edit')}</span>
                  <span data-menu="view" data-i18n="seeker.menu.view" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.view')}</span>
                  <span data-menu="go" data-i18n="seeker.menu.go" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.go')}</span>
                  <span data-menu="places" data-i18n="seeker.menu.places" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.places')}</span>
                  <span data-menu="tools" data-i18n="seeker.menu.tools" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.tools')}</span>
                  <span data-menu="help" data-i18n="seeker.menu.help" role="menuitem" tabindex="0" aria-haspopup="menu">${t('seeker.menu.help')}</span>
                  <span class="b98-seeker-brand" aria-hidden="true">${showSeekerBrandAnimation ? '<img src="./assets/shared/animations/3drotate.gif" alt="" width="18" height="18" />' : ''}</span>
                </div>
                <div class="menu-drop hidden" role="menu"></div>`
              : `<div class="menubar">
                  <span data-menu="file" data-i18n="menubar.file">${t('menubar.file')}</span>
                  <span data-menu="edit" data-i18n="menubar.edit">${t('menubar.edit')}</span>
                  <span data-menu="view" data-i18n="menubar.view">${t('menubar.view')}</span>
                  <span data-menu="help" data-i18n="menubar.help">${t('menubar.help')}</span>
                </div>
                <div class="menu-drop hidden"></div>`}
            ${appId === 'games' ? '</div>' : ''}
            <div class="content">${bodyHTML}</div>
            ${appId === 'games' ? '' : `<div class="statusbar">
              <span data-i18n="status.ready">${t('status.ready')}</span>
              <span class="status-center" data-i18n="about.footer">${t('about.footer')}</span>
              <span data-i18n="brand.platform">${t('brand.platform')}</span>
            </div>`}
          </div>
          <div class="resize" title="${t('win.resize')}"></div>
        `;

        if(appId === 'about'){
          const aboutContent = el.querySelector('.content');
          if(aboutContent){
            aboutContent.dataset.fitMinW = state.isMobile ? '280' : '360';
            aboutContent.dataset.fitMinH = state.isMobile ? '340' : '420';
            aboutContent.dataset.fitKey = `about-${state.isMobile ? 'mobile' : 'desktop'}`;
          }
        }
        if(appId === 'seeker'){
          const seekerContent = el.querySelector('.content');
          if(seekerContent){
            seekerContent.dataset.fitMinW = state.isMobile ? '220' : '980';
            seekerContent.dataset.fitMinH = state.isMobile ? '210' : '700';
            seekerContent.dataset.fitKey = `seeker-${state.isMobile ? 'mobile' : 'desktop'}`;
          }
        }
        if(appDefinition?.game?.runtime?.windowShell){
          const gameContent = el.querySelector('.content');
          const runtime = appDefinition.game.runtime;
          if(gameContent){
            gameContent.dataset.fitKey = `${appId}:runtime`;
            gameContent.dataset.fitMinW = String(state.isMobile ? (runtime.mobileMinWidth || runtime.minWidth || 320) : (runtime.minWidth || 640));
            gameContent.dataset.fitMinH = String(state.isMobile ? (runtime.mobileMinHeight || runtime.minHeight || 360) : (runtime.minHeight || 480));
          }
        }
        if(appId === 'contact') bindContactBookWindow(el);
        syncPlatinumWindowControls(el);

        // Focus at pointerdown, including on window controls. Capture phase lets
        // the window activate even if an inner control handles pointerdown itself.
        el.addEventListener('pointerdown', (e)=>{
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          const pointerTarget = getEventTargetEl(e);
          if(pointerTarget?.closest?.('[data-game-runtime-input-shield]')){
            if(state.activeWindowId !== appId || !el.classList.contains('active')) focusWindow(appId);
            closeStartMenu();
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
          }
          if(state.activeWindowId !== appId || !el.classList.contains('active')) focusWindow(appId);
          closeStartMenu();
        }, true);
        el.addEventListener('contextmenu', (e)=>{
          e.preventDefault();
          e.stopPropagation();
        });
        el.addEventListener('click', (e)=>{
          const actTarget = getEventTargetEl(e);
          const act = actTarget?.closest?.('[data-action]')?.dataset?.action || null;
          if(!act) return;
          if(el.dataset.touchActionHandled === '1'){
            delete el.dataset.touchActionHandled;
            return;
          }
          e.stopPropagation();
          if(state.activeWindowId !== appId || !el.classList.contains('active')) focusWindow(appId);
          closeStartMenu();
          if(act==='close') closeApp(appId);
          if(act==='min') minimizeApp(appId);
          if(act==='max') toggleFitWindow(appId);
          if(act==='shade') setWindowShade(appId);
        });
        el.addEventListener('pointerup', (e)=>{
          if(e.pointerType !== 'touch') return;
          const actTarget = getEventTargetEl(e);
          const act = actTarget?.closest?.('[data-action]')?.dataset?.action || null;
          if(!act) return;
          e.preventDefault();
          e.stopPropagation();
          suppressNextSyntheticClick();
          el.dataset.touchActionHandled = '1';
          if(state.activeWindowId !== appId || !el.classList.contains('active')) focusWindow(appId);
          closeStartMenu();
          if(act==='close') closeApp(appId);
          if(act==='min') minimizeApp(appId);
          if(act==='max') toggleFitWindow(appId);
          if(act==='shade') setWindowShade(appId);
        });
        el.addEventListener('keydown', event=>{
          const control = event.target?.closest?.('.wctl[role="button"]:not(button)');
          if(!control || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
          event.preventDefault();
          control.click();
        });

        makeDraggable(el, appId);
        if(appId !== 'mediaplayer'){
          makeResizable(el, appId);
        } else {
          const resizeHandle = el.querySelector('.resize');
          if(resizeHandle) resizeHandle.style.display = 'none';
        }

        if(appId === 'mediaplayer') { setTimeout(mpInitInWindow, 0); }
        if(appId === 'trash') { updateTrashIconUI(); }
        if(appId === 'clothes') { setTimeout(()=>initClothesWindow(el), 0); }
        if(appId === 'diev') { setTimeout(()=>initDievInstagramWindow(el), 0); }
        if(appId === 'settings') {
          setTimeout(()=>{
            initSettingsTabs(el);
            applySettingsIcons(el);
          }, 0);
        }
        if(appId === 'games') { setTimeout(()=>initGamesWindow(el), 0); }
        if(typeof appDefinition?.game?.runtime?.windowInit === 'function') { setTimeout(()=>appDefinition.game.runtime.windowInit(el), 0); }
        if(appId === 'videos') { setTimeout(()=>initVideosWindow(el), 0); }
        if(appId === 'seeker') { setTimeout(()=>initSeekerWindow(el), 0); }
        if(appId === 'ical') { setTimeout(()=>initICalWindow(el), 0); }
        if(wstate.kind === 'txt') { setTimeout(()=>renderTxtFileWindow(appId), 0); }

        $('#windows').appendChild(el);
        applyI18nTo(el);
        applyWindowState(el, appId);
        if(appDefinition?.game?.runtime?.windowShell){
          if(appDefinition.game.runtime.mobileFullscreen) enterMobileFullscreen(appId, el);
          mountGameWindowRuntime(appDefinition, el, wstate);
          refreshGameWindowThemePresentation(el);
        }
        
        // Auto-fit after content + i18n and keep correcting only when overflow appears.
        // Illustrated windows own a fixed-ratio canvas; generic content fitting
        // must not squeeze their artwork into a different shape.
        const skipOpenAutoFit = appId === 'contact' || appId === 'ical' || (appId === 'games' && state.isMobile && state.games.view === 'list') || mobileStandaloneGame
          || (appId === 'settings' && state.settings.theme === 'blissos' && state.settings.blissosAqua);
        if(!skipOpenAutoFit){
          installAutoFitObserver(el, appId);
        }
        let fitPromise = Promise.resolve(getWindowRectFromState(wstate));
        if((!wstate.savedRect || hasCompactNativeGameFit(el)) && !skipOpenAutoFit){
          fitPromise = smartFitWindow(el, 'open');
        } else {
          // Saved rects can become stale after UI changes (new bars/buttons/text scale).
          fitPromise = skipOpenAutoFit
            ? Promise.resolve(getWindowRectFromState(wstate))
            : scheduleOverflowFitPasses(el, 'tabChange', [0, 180, 260]);
        }
        wstate.smartFitPromise = fitPromise.catch(()=> getWindowRectFromState(wstate));
        
        if(!wstate.deferReveal){
          revealWindowElement(el, wstate);
        }
        if(appId === 'trash') updateTrashIconUI();
      }

      function makeDraggable(winEl, appId){
        // Contacts redraws its book DOM, and Media Player switches visible titlebars.
        // Delegate their drag gestures from the persistent window.
        const isRuntimeErrorDialog = appId === 'runtime-error-dialog';
        const isBlissUniversalDialog = appId === 'bliss-universal-dialog';
        const dragSurface = appId === 'contact' || appId === 'mediaplayer'
          ? winEl : winEl.querySelector('[data-drag="1"]');
        const artworkDragHandle = appId === 'contact'
          ? '.contact-book-window-drag-handle'
          : (appId === 'ical' ? '.ical-window-drag-handle' : '');
        if(!dragSurface) return;

        let dragging = false;
        let pointerId = null;
        let startX = 0, startY = 0, startL = 0, startT = 0;

        const onPointerDown = (e)=>{
          // Ignore non-primary mouse buttons
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          const dragTarget = getEventTargetEl(e);
          if(appId === 'contact' && (!dragTarget || !dragTarget.closest || !dragTarget.closest('.contact-book-window-drag-handle'))) return;
          if(appId === 'mediaplayer' && !dragTarget?.closest?.('.frame > .titlebar, .mp-app-titlebar')) return;
          if(dragTarget?.closest?.('[data-window-no-drag]')) return;
          if(artworkDragHandle && dragTarget && dragTarget.closest && dragTarget.closest(artworkDragHandle)){
            const rect = winEl.getBoundingClientRect();
            const edge = e.pointerType === 'touch' ? 18 : 12;
            const nearLeftOrRight = e.clientX <= rect.left + edge || e.clientX >= rect.right - edge;
            if(nearLeftOrRight && e.clientY <= rect.top + edge) return;
          }
          // Ignore clicks on window control buttons
          if(dragTarget && dragTarget.dataset && dragTarget.dataset.action) return;

          e.preventDefault();
          dragging = true;
          document.body.classList.add('dragging');
          pointerId = e.pointerId;

          // Focus regular app windows through the manager. Floating runtime
          // dialogs stay outside its registry and only raise their own layer.
          if(isRuntimeErrorDialog){
            winEl.style.zIndex = String(Math.max(2147483646, Number(winEl.style.zIndex) || 0));
            if(winEl.parentNode) winEl.parentNode.appendChild(winEl);
            try{ winEl.focus({ preventScroll:true }); }catch{}
          } else if(!isBlissUniversalDialog) {
            try{ focusWindow(appId); } catch {}
          }

          const rect = winEl.getBoundingClientRect();
          startX = e.clientX;
          startY = e.clientY;
          startL = rect.left;
          startT = rect.top;

          // Capture pointer so drag continues even if the finger leaves the titlebar
          try{ dragSurface.setPointerCapture(pointerId); } catch {}

          dragSurface.addEventListener('pointermove', onPointerMove);
          dragSurface.addEventListener('pointerup', onPointerUp);
          dragSurface.addEventListener('pointercancel', onPointerUp);
        };

        const onPointerMove = (e)=>{
          if(!dragging) return;
          if(pointerId !== null && e.pointerId !== pointerId) return;

          e.preventDefault();

          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if(isRuntimeErrorDialog || isBlissUniversalDialog){
            const desktopArea = document.getElementById('desktopArea')?.getBoundingClientRect();
            const area = desktopArea || { left:0, top:0, right:window.innerWidth, bottom:window.innerHeight };
            const rect = winEl.getBoundingClientRect();
            const maxLeft = Math.max(area.left, area.right - rect.width);
            const maxTop = Math.max(area.top, area.bottom - rect.height);
            winEl.style.transform = 'none';
            winEl.style.left = clamp(startL + dx, area.left, maxLeft) + 'px';
            winEl.style.top = clamp(startT + dy, area.top, maxTop) + 'px';
          } else {
            const area = $('#desktopArea').getBoundingClientRect();
            const newL = clamp(startL + dx - area.left, 0, area.width - 80);
            const newT = clamp(startT + dy - area.top, 0, area.height - 60);

            winEl.style.left = newL + 'px';
            winEl.style.top = newT + 'px';

            const w = state.windows.get(appId);
            if(w){ w.left = newL; w.top = newT; }
          }
        };

        const onPointerUp = (e)=>{
          if(pointerId !== null && e.pointerId !== pointerId) return;

          dragging = false;
          pointerId = null;
          document.body.classList.remove('dragging');

          try{ dragSurface.releasePointerCapture(e.pointerId); } catch {}

          dragSurface.removeEventListener('pointermove', onPointerMove);
          dragSurface.removeEventListener('pointerup', onPointerUp);
          dragSurface.removeEventListener('pointercancel', onPointerUp);
        };

        const cleanup = ()=>{
          dragSurface.removeEventListener('pointerdown', onPointerDown);
          if(dragging){
            try{ if(pointerId !== null) dragSurface.releasePointerCapture(pointerId); }catch{}
            dragging = false;
            pointerId = null;
            document.body.classList.remove('dragging');
          }
          dragSurface.removeEventListener('pointermove', onPointerMove);
          dragSurface.removeEventListener('pointerup', onPointerUp);
          dragSurface.removeEventListener('pointercancel', onPointerUp);
        };

        // Pointer events handle mouse + touch + pen
        dragSurface.addEventListener('pointerdown', onPointerDown);
        return cleanup;
      }

      window.makeBlissRuntimeErrorDialogDraggable = dialog=>makeDraggable(dialog, 'runtime-error-dialog');
      window.makeBlissUniversalDialogDraggable = dialog=>makeDraggable(dialog, 'bliss-universal-dialog');

      function makeResizable(winEl, appId){
        if(appId === 'ical' && state.isMobile) return;
        const handle = winEl.querySelector('.resize');
        const artworkWindow = appId === 'contact' || appId === 'ical';
        const dragHandleSelector = appId === 'contact'
          ? '.contact-book-window-drag-handle'
          : (appId === 'ical' ? '.ical-window-drag-handle' : '');
        const EDGE = artworkWindow ? 12 : 6; // px
        const TOUCH_EDGE = artworkWindow ? 18 : 12; // px

        let resizing = false;
        let pointerId = null;
        let startX = 0, startY = 0;
        let startW = 0, startH = 0;
        let startL = 0, startT = 0;
        let dir = '';
        let runtimeResizeMetrics = null;

        function getDir(clientX, clientY, edge = EDGE){
          const r = winEl.getBoundingClientRect();
          const left = (clientX - r.left) <= edge;
          const right = (r.right - clientX) <= edge;
          const top = (clientY - r.top) <= edge;
          const bottom = (r.bottom - clientY) <= edge;

          let d = '';
          if(top) d += 'n';
          else if(bottom) d += 's';
          if(left) d += 'w';
          else if(right) d += 'e';
          return d;
        }

        function cursorFor(d){
          if(d === 'n' || d === 's') return 'ns-resize';
          if(d === 'e' || d === 'w') return 'ew-resize';
          if(d === 'ne' || d === 'sw') return 'nesw-resize';
          if(d === 'nw' || d === 'se') return 'nwse-resize';
          return '';
        }

        function beginResize(e, resizeDir){
          if(state.windows.get(appId)?.shaded) return;
          if(appId === 'ical' && state.isMobile) return;
          if(e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault();

          resizing = true;
          pointerId = e.pointerId;
          dir = resizeDir;
          document.body.classList.add('dragging');
          const w = state.windows.get(appId);
          if(w && w.fit){
            w.fit = false;
            w.prevRect = null;
            winEl.classList.remove('fit');
            const btn = winEl.querySelector('.wctl[data-action="max"]');
            if(btn) btn.textContent = '□';
          }

          const rect = winEl.getBoundingClientRect();
          startX = e.clientX;
          startY = e.clientY;
          startW = rect.width;
          startH = rect.height;
          startL = rect.left;
          startT = rect.top;
          const runtimeAspect = getGameRuntimeAspectForWindow(appId);
          const playableArea = runtimeAspect > 0
            ? winEl.querySelector('[data-runtime-playable-area]')
            : null;
          const playableRect = playableArea instanceof Element
            ? playableArea.getBoundingClientRect()
            : null;
          runtimeResizeMetrics = runtimeAspect && playableRect?.width > 0 && playableRect?.height > 0
            ? {
                aspect:runtimeAspect,
                width:playableRect.width,
                height:playableRect.height,
                chromeWidth:Math.max(0, rect.width - playableRect.width),
                chromeHeight:Math.max(0, rect.height - playableRect.height),
              }
            : null;

          try{ winEl.setPointerCapture(pointerId); } catch {}

          winEl.addEventListener('pointermove', onPointerMove);
          winEl.addEventListener('pointerup', onPointerUp);
          winEl.addEventListener('pointercancel', onPointerUp);
        }

        function onPointerMove(e){
          if(!resizing) return;
          if(state.windows.get(appId)?.shaded){
            resizing = false;
            document.body.classList.remove('dragging');
            winEl.removeEventListener('pointermove', onPointerMove);
            winEl.removeEventListener('pointerup', onPointerUp);
            winEl.removeEventListener('pointercancel', onPointerUp);
            return;
          }
          if(pointerId !== null && e.pointerId !== pointerId) return;
          e.preventDefault();

          const area = $('#desktopArea').getBoundingClientRect();
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;

          const content = winEl.querySelector('.content');
          const gamesHub = appId === 'games' && content?.dataset.gamesView === 'list';
          if(gamesHub){
            const aspect = 1140 / 788;
            const margin = state.isMobile ? 12 : 16;
            const maxW = Math.max(1, Math.min(area.width - margin * 2, (area.height - margin * 2) * aspect));
            const minW = Math.min(state.isMobile ? 280 : 1140, maxW);
            const xDirection = dir.includes('e') ? 1 : (dir.includes('w') ? -1 : 0);
            const yDirection = dir.includes('s') ? 1 : (dir.includes('n') ? -1 : 0);
            const deltaFromX = dx * xDirection;
            const deltaFromY = dy * yDirection * aspect;
            let deltaW = xDirection && yDirection
              ? (Math.abs(deltaFromX) >= Math.abs(deltaFromY) ? deltaFromX : deltaFromY)
              : (xDirection ? deltaFromX : deltaFromY);
            if(!Number.isFinite(deltaW)) deltaW = 0;

            const newW = clamp(startW + deltaW, minW, maxW);
            const newH = newW / aspect;
            const startLRel = startL - area.left;
            const startTRel = startT - area.top;
            let newL = dir.includes('w')
              ? startLRel + startW - newW
              : (dir.includes('e') ? startLRel : startLRel + (startW - newW) / 2);
            let newT = dir.includes('n')
              ? startTRel + startH - newH
              : (dir.includes('s') ? startTRel : startTRel + (startH - newH) / 2);
            newL = clamp(newL, margin, Math.max(margin, area.width - newW - margin));
            newT = clamp(newT, margin, Math.max(margin, area.height - newH - margin));

            winEl.style.width = newW + 'px';
            winEl.style.height = newH + 'px';
            winEl.style.left = newL + 'px';
            winEl.style.top = newT + 'px';
            const w = state.windows.get(appId);
            if(w){
              w.width = newW;
              w.height = newH;
              w.left = newL;
              w.top = newT;
            }
            return;
          }

          if(appId === 'contact' || (appId === 'ical' && !state.isMobile)){
            const aspect = getFixedAspectForWindow(appId);
            const maxW = Math.max(1, Math.min(area.width, area.height * aspect));
            const minW = Math.min(getFixedAspectMinWidth(appId), maxW);
            const xDirection = dir.includes('e') ? 1 : (dir.includes('w') ? -1 : 0);
            const yDirection = dir.includes('s') ? 1 : (dir.includes('n') ? -1 : 0);
            const deltaFromX = dx * xDirection;
            const deltaFromY = dy * yDirection * aspect;
            let deltaW = xDirection && yDirection
              ? (Math.abs(deltaFromX) >= Math.abs(deltaFromY) ? deltaFromX : deltaFromY)
              : (xDirection ? deltaFromX : deltaFromY);
            if(!Number.isFinite(deltaW)) deltaW = 0;

            const newW = clamp(startW + deltaW, minW, maxW);
            const newH = newW / aspect;
            const startLRel = startL - area.left;
            const startTRel = startT - area.top;
            let newL = dir.includes('w')
              ? startLRel + startW - newW
              : (dir.includes('e') ? startLRel : startLRel + (startW - newW) / 2);
            let newT = dir.includes('n')
              ? startTRel + startH - newH
              : (dir.includes('s') ? startTRel : startTRel + (startH - newH) / 2);
            newL = clamp(newL, 0, Math.max(0, area.width - newW));
            newT = clamp(newT, 0, Math.max(0, area.height - newH));

            winEl.style.width = newW + 'px';
            winEl.style.height = newH + 'px';
            winEl.style.left = newL + 'px';
            winEl.style.top = newT + 'px';
            const w = state.windows.get(appId);
            if(w){
              w.width = newW;
              w.height = newH;
              w.left = newL;
              w.top = newT;
            }
            return;
          }

          const runtime = getGameRuntime(appId);
          if(runtimeResizeMetrics && runtime?.windowShell){
            const { aspect, width:playableW, chromeWidth, chromeHeight } = runtimeResizeMetrics;
            const margin = 0;
            const startLRel = startL - area.left;
            const startTRel = startT - area.top;
            const centerX = startLRel + startW / 2;
            const centerY = startTRel + startH / 2;
            const maxOuterWByPosition = dir.includes('e')
              ? area.width - startLRel - margin
              : (dir.includes('w') ? startLRel + startW - margin : 2 * Math.max(0, Math.min(centerX - margin, area.width - margin - centerX)));
            const maxOuterHByPosition = dir.includes('s')
              ? area.height - startTRel - margin
              : (dir.includes('n') ? startTRel + startH - margin : 2 * Math.max(0, Math.min(centerY - margin, area.height - margin - centerY)));
            const configuredMaxW = Number(runtime.maxWidth);
            const configuredMaxH = Number(runtime.maxHeight);
            const maxOuterW = Math.min(maxOuterWByPosition, Number.isFinite(configuredMaxW) && configuredMaxW > 0 ? configuredMaxW : Infinity);
            const maxOuterH = Math.min(maxOuterHByPosition, Number.isFinite(configuredMaxH) && configuredMaxH > 0 ? configuredMaxH : Infinity);
            const maxPlayableW = Math.max(1, Math.min(maxOuterW - chromeWidth, (maxOuterH - chromeHeight) * aspect));
            const configuredMinW = Number(state.isMobile ? (runtime.mobileMinWidth || runtime.minWidth) : runtime.minWidth);
            const configuredMinH = Number(state.isMobile ? (runtime.mobileMinHeight || runtime.minHeight) : runtime.minHeight);
            const minOuterW = Number.isFinite(configuredMinW) && configuredMinW > 0 ? configuredMinW : 120;
            const minOuterH = Number.isFinite(configuredMinH) && configuredMinH > 0 ? configuredMinH : 110;
            const minPlayableW = Math.min(maxPlayableW, Math.max(1, minOuterW - chromeWidth, (minOuterH - chromeHeight) * aspect));
            const xDirection = dir.includes('e') ? 1 : (dir.includes('w') ? -1 : 0);
            const yDirection = dir.includes('s') ? 1 : (dir.includes('n') ? -1 : 0);
            const deltaFromX = dx * xDirection;
            const deltaFromY = dy * yDirection * aspect;
            let deltaPlayableW = xDirection && yDirection
              ? (Math.abs(deltaFromX) >= Math.abs(deltaFromY) ? deltaFromX : deltaFromY)
              : (xDirection ? deltaFromX : deltaFromY);
            if(!Number.isFinite(deltaPlayableW)) deltaPlayableW = 0;

            const newPlayableW = clamp(playableW + deltaPlayableW, minPlayableW, maxPlayableW);
            const newW = newPlayableW + chromeWidth;
            const newH = newPlayableW / aspect + chromeHeight;
            let newL = dir.includes('w')
              ? startLRel + startW - newW
              : (dir.includes('e') ? startLRel : centerX - newW / 2);
            let newT = dir.includes('n')
              ? startTRel + startH - newH
              : (dir.includes('s') ? startTRel : centerY - newH / 2);
            newL = clamp(newL, margin, Math.max(margin, area.width - newW - margin));
            newT = clamp(newT, margin, Math.max(margin, area.height - newH - margin));

            winEl.style.width = newW + 'px';
            winEl.style.height = newH + 'px';
            winEl.style.left = newL + 'px';
            winEl.style.top = newT + 'px';
            const w = state.windows.get(appId);
            if(w){
              w.width = newW;
              w.height = newH;
              w.left = newL;
              w.top = newT;
            }
            return;
          }

          const MIN_W = appId === 'ical' ? (state.isMobile ? 300 : 420) : (state.isMobile ? 240 : 280);
          const MIN_H = appId === 'ical' ? 300 : (state.isMobile ? 180 : 200);
          const areaW = Math.max(0, area.width);
          const areaH = Math.max(0, area.height);
          const configuredMaxW = Number(content && content.dataset.fitMaxW);
          const configuredMaxH = Number(content && content.dataset.fitMaxH);
          const maxMovieW = Number.isFinite(configuredMaxW) && configuredMaxW > 0 ? configuredMaxW : Infinity;
          const maxMovieH = Number.isFinite(configuredMaxH) && configuredMaxH > 0 ? configuredMaxH : Infinity;
          const startLRel = startL - area.left;
          const startTRel = startT - area.top;
          const minW = Math.max(120, Math.min(MIN_W, areaW, maxMovieW));
          const minH = Math.max(110, Math.min(MIN_H, areaH, maxMovieH));

          let newW = startW;
          let newH = startH;
          let newL = startLRel;
          let newT = startTRel;

          if(dir.includes('e')){
            const maxW = Math.max(minW, Math.min(areaW - newL, maxMovieW));
            newW = clamp(startW + dx, minW, maxW);
          }
          if(dir.includes('s')){
            const maxH = Math.max(minH, Math.min(areaH - newT, maxMovieH));
            newH = clamp(startH + dy, minH, maxH);
          }

          if(dir.includes('w')){
            const maxL = Math.max(0, startLRel + startW - minW);
            newL = clamp(startLRel + dx, 0, maxL);
            newW = startW + (startLRel - newL);
          }
          if(dir.includes('n')){
            const maxT = Math.max(0, startTRel + startH - minH);
            newT = clamp(startTRel + dy, 0, maxT);
            newH = startH + (startTRel - newT);
          }

          const maxWAtPosition = Math.max(minW, Math.min(areaW - newL, maxMovieW));
          if(newW > maxWAtPosition){
            newW = maxWAtPosition;
            if(dir.includes('w')) newL = startLRel + startW - newW;
          }
          const maxHAtPosition = Math.max(minH, Math.min(areaH - newT, maxMovieH));
          if(newH > maxHAtPosition){
            newH = maxHAtPosition;
            if(dir.includes('n')) newT = startTRel + startH - newH;
          }

          newL = clamp(newL, 0, Math.max(0, areaW - minW));
          newT = clamp(newT, 0, Math.max(0, areaH - minH));
          newW = clamp(newW, minW, Math.max(minW, Math.min(areaW - newL, maxMovieW)));
          newH = clamp(newH, minH, Math.max(minH, Math.min(areaH - newT, maxMovieH)));

          winEl.style.width = newW + 'px';
          winEl.style.height = newH + 'px';
          winEl.style.left = newL + 'px';
          winEl.style.top = newT + 'px';

          const w = state.windows.get(appId);
          if(w){
            w.width = newW;
            w.height = newH;
            w.left = newL;
            w.top = newT;
          }
        }

        function onPointerUp(e){
          if(pointerId !== null && e.pointerId !== pointerId) return;
          resizing = false;
          pointerId = null;
          dir = '';
          document.body.classList.remove('dragging');

          try{ winEl.releasePointerCapture(e.pointerId); } catch {}

          winEl.removeEventListener('pointermove', onPointerMove);
          winEl.removeEventListener('pointerup', onPointerUp);
          winEl.removeEventListener('pointercancel', onPointerUp);
          const w = state.windows.get(appId);
          if(w) w.userSized = true;
        }

        // Mouse hover cursor change near edges
        winEl.addEventListener('mousemove', (e)=>{
          if(resizing) return;
          if(state.windows.get(appId)?.shaded){ winEl.style.cursor = ''; return; }
          if(appId === 'ical' && state.isMobile){ winEl.style.cursor = ''; return; }
          // don't override cursor on controls/titlebar
          const cursorTarget = getEventTargetEl(e);
          if(cursorTarget && cursorTarget.closest && (cursorTarget.closest('.titlebar') || cursorTarget.closest('.wctl'))) return;
          const d = getDir(e.clientX, e.clientY);
          if(dragHandleSelector && cursorTarget && cursorTarget.closest && cursorTarget.closest(dragHandleSelector)){
            cursorTarget.style.cursor = d === 'nw' || d === 'se' ? 'nwse-resize' : (d === 'ne' || d === 'sw' ? 'nesw-resize' : 'move');
            winEl.style.cursor = '';
            return;
          }
          const c = cursorFor(d);
          winEl.style.cursor = c || '';
        });
        winEl.addEventListener('mouseleave', ()=>{
          if(!resizing) winEl.style.cursor = '';
        });

        // Edge/corner resize start
        winEl.addEventListener('pointerdown', (e)=>{
          if(resizing) return;
          if(state.windows.get(appId)?.shaded) return;
          // ignore titlebar drag and window control clicks
          const cursorTarget = getEventTargetEl(e);
          if(cursorTarget && cursorTarget.closest && (cursorTarget.closest('.titlebar') || cursorTarget.closest('.wctl'))) return;
          const edge = e.pointerType === 'touch' ? TOUCH_EDGE : EDGE;
          const d = getDir(e.clientX, e.clientY, edge);
          if(dragHandleSelector && cursorTarget && cursorTarget.closest && cursorTarget.closest(dragHandleSelector) && d !== 'nw' && d !== 'ne') return;
          if(!d) return;
          beginResize(e, d);
        });

        // Keep the existing bottom-right handle resize too
        if(handle){
          handle.addEventListener('pointerdown', (e)=>{
            if(state.windows.get(appId)?.shaded) return;
            // If we already started edge resize, ignore
            if(resizing) return;
            beginResize(e, 'se');
          });
        }
      }

      let taskButtonsRenderSignature = '';
      let taskQuickLaunchSignature = '';
      let blissosDockRenderSignature = '';
      const AL_DOCK_MAX_ICON_SCALE = 128 / 48;
      const AL_DOCK_NEIGHBOR_ICON_SCALE = 96 / 48;
      const AL_DOCK_OUTER_ICON_SCALE = 72 / 48;
      const AL_DOCK_TRAY_OVERHANG_X = 44;
      const LEOPARD_DOCK_MAX_LIFT = 4;
      const AL_DOCK_REFLECTION_CLIP_TOP = 39;
      const AL_DOCK_REFLECTION_DROP_MULTIPLIER = 3;
      const DOCK_DEFAULT_SIZE = 58;
      const AQUA_DOCK_SCALE_MULTIPLIER = 47 / 38;
      const AQUA_DOCK_TRAY_ASSET = './assets/themes/aqua/dock/dock.png';
      const AQUA_DOCK_TRAY_CAP_WIDTH = 21;
      const DOCK_MOBILE_RENDER_SCALE = 0.62;
      const DOCK_MOBILE_MAX_RENDER_SIZE = 62;
      const DOCK_DEFAULT_MAGNIFICATION = 60;
      const DOCK_AUTOHIDE_EDGE = 36;
      const DOCK_AUTOHIDE_HIDE_DELAY = 520;
      const dockBounceTimers = new WeakMap();
      const dockBounceHandlers = new WeakMap();
      let pendingDockBounceKey = '';
      let pendingDockBounceUntil = 0;
      let dockAutoHideFxBound = false;
      let dockAutoHideHideTimer = 0;
      let dockAutoHideVisible = true;
      let aquaDockTrayRenderFrame = 0;
      let aquaDockTrayRenderInner = null;
      let aquaDockTrayImage = null;
      let aquaDockTrayImageLoading = false;
      let aquaDockTrayResizeObserver = null;
      let aquaDockViewportResizeFrame = 0;

      function getDockRenderSizePercent(){
        const pct = getDockSizePercent();
        if(isMobileDock()){
          return clamp(Math.round(pct * DOCK_MOBILE_RENDER_SCALE), 0, DOCK_MOBILE_MAX_RENDER_SIZE);
        }
        return pct;
      }

      function getDockSizePercent(){
        const raw = Number(state.settings.dockSize);
        return Number.isFinite(raw) ? clamp(Math.round(raw), 0, 100) : DOCK_DEFAULT_SIZE;
      }

      function getAquaDockScaleForSize(sizePercent){
        const pct = clamp(Math.round(Number(sizePercent) || 0), 0, 100);
        const pivot = DOCK_DEFAULT_SIZE;
        if(pct <= pivot){
          const t = pivot > 0 ? (pct / pivot) : 1;
          return 0.62 + (0.38 * t);
        }
        const t = (pct - pivot) / Math.max(1, 100 - pivot);
        return 1 + (0.42 * t);
      }

      function getDockViewportWidth(){
        const vvWidth = window.visualViewport && Number(window.visualViewport.width);
        const viewportWidth = Number.isFinite(vvWidth) && vvWidth > 0
          ? vvWidth
          : (window.innerWidth || document.documentElement.clientWidth || 0);
        return Math.max(0, viewportWidth);
      }

      function getAquaMobileDockFitScale(metrics){
        if(!metrics) return 1;
        const viewportInset = Number.isFinite(Number(metrics.viewportInset))
          ? Math.max(0, Number(metrics.viewportInset))
          : 12;
        const availableWidth = Math.max(0, getDockViewportWidth() - viewportInset);
        if(!availableWidth) return 1;
        const normalCount = Math.max(0, Number(metrics.normalCount) || 0);
        const hasTrash = !!metrics.hasTrash;
        const itemWidth = Math.max(0, Number(metrics.itemWidth) || 0);
        const itemGap = Math.max(0, Number(metrics.itemGap) || 0);
        const padX = Math.max(0, Number(metrics.padX) || 0);
        const rightGap = Math.max(0, Number(metrics.rightGap) || 0);
        const separatorWidth = Math.max(0, Number(metrics.separatorWidth) || 0);
        const trayOverhangX = Math.max(0, Number(metrics.trayOverhangX) || 0);
        const baseScale = Math.max(0.01, Number(metrics.baseScale) || 1);
        const midWidth = normalCount > 0
          ? (normalCount * itemWidth) + (Math.max(0, normalCount - 1) * itemGap)
          : 0;
        const rightWidth = hasTrash
          ? ((normalCount > 0 ? (separatorWidth + itemGap) : 0) + itemWidth)
          : 0;
        const neededWidth = (padX * 2) + midWidth + (hasTrash ? rightGap + rightWidth : 0) + trayOverhangX;
        const scaledNeededWidth = neededWidth * baseScale;
        if(neededWidth <= 0 || scaledNeededWidth <= availableWidth) return 1;
        return Math.min(1, availableWidth / scaledNeededWidth);
      }

      function isDockRenderMagnificationEnabled(){
        return state.settings.dockMagnification !== false;
      }

      function getDockRenderMagnificationStrength(){
        const raw = Number(state.settings.dockMagnificationStrength);
        if(!Number.isFinite(raw)) return DOCK_DEFAULT_MAGNIFICATION;
        return clamp(Math.round(raw), 0, 100);
      }

      function getDockRenderOpacityPercent(){
        const raw = Number(state.settings.dockOpacity);
        if(!Number.isFinite(raw)) return 100;
        return clamp(Math.round(raw), 0, 100);
      }

      function isDockRenderAutoHideEnabled(){
        return !!state.settings.dockAutoHide && !isMobileDock() && state.settings.theme === 'blissos';
      }

      function clearDockAutoHideTimer(){
        if(dockAutoHideHideTimer){
          clearTimeout(dockAutoHideHideTimer);
          dockAutoHideHideTimer = 0;
        }
      }

      function setDockAutoHideVisible(dock, visible){
        if(!dock) return;
        dockAutoHideVisible = !!visible;
        const autoHideOn = dock.classList.contains('dock-autohide');
        dock.classList.toggle('dock-visible', !autoHideOn || dockAutoHideVisible);
      }

      function scheduleDockAutoHide(dock, delay = DOCK_AUTOHIDE_HIDE_DELAY){
        if(!dock || !dock.classList.contains('dock-autohide')) return;
        clearDockAutoHideTimer();
        dockAutoHideHideTimer = setTimeout(() => {
          if(!dock.classList.contains('dock-autohide')) return;
          setDockAutoHideVisible(dock, false);
        }, Math.max(0, delay));
      }

      function revealDockAutoHide(dock, opts = {}){
        if(!dock || !dock.classList.contains('dock-autohide')) return;
        clearDockAutoHideTimer();
        setDockAutoHideVisible(dock, true);
        if(opts.hold) return;
        scheduleDockAutoHide(dock, DOCK_AUTOHIDE_HIDE_DELAY + 160);
      }

      function bindDockAutoHideFx(dock){
        if(!dock || dock.dataset.dockAutoHideBound === '1') return;
        dock.dataset.dockAutoHideBound = '1';
        dock.addEventListener('pointerenter', ()=>{
          revealDockAutoHide(dock, { hold: true });
        });
        dock.addEventListener('pointerleave', ()=>{
          scheduleDockAutoHide(dock, 300);
        });
        if(dockAutoHideFxBound) return;
        dockAutoHideFxBound = true;
        document.addEventListener('pointermove', (e)=>{
          const activeDock = $('#blissosDock');
          if(!activeDock || activeDock.classList.contains('hidden') || !activeDock.classList.contains('dock-autohide')){
            return;
          }
          const target = getEventTargetEl(e);
          const overDock = !!(target && target.closest && target.closest('#blissosDock'));
          if(overDock){
            revealDockAutoHide(activeDock, { hold: true });
            return;
          }
          const nearBottom = (window.innerHeight - e.clientY) <= DOCK_AUTOHIDE_EDGE;
          if(nearBottom){
            revealDockAutoHide(activeDock);
          } else if(dockAutoHideVisible){
            scheduleDockAutoHide(activeDock, 260);
          }
        }, { passive:true });
      }

      function isLeopardDockActive(){
        return state.settings.theme === 'blissos' && !!state.settings.blissosAqua && !isMobileDock() && isDockRenderMagnificationEnabled();
      }

      function isAquaMobileDockBounceActive(){
        return state.settings.theme === 'blissos' && !!state.settings.blissosAqua && isMobileDock();
      }

      function getDockBounceKey(btn){
        if(!btn || !btn.dataset) return '';
        const type = btn.dataset.dockType || '';
        const ref = btn.dataset.refId || btn.dataset.dockWinId || '';
        return `${type}:${ref}`;
      }

      function getLeopardDockItems(inner){
        if(!inner) return [];
        return Array.from(inner.querySelectorAll('.blissos-dock-item')).filter(item =>
          !item.classList.contains('dock-preview-slot') &&
          !item.classList.contains('dock-dragging') &&
          !item.classList.contains('dock-removing')
        );
      }

      function ensureAquaDockTrayImage(){
        if(aquaDockTrayImage && aquaDockTrayImage.complete && aquaDockTrayImage.naturalWidth > 0){
          return aquaDockTrayImage;
        }
        if(!aquaDockTrayImageLoading){
          aquaDockTrayImageLoading = true;
          const image = new Image();
          image.onload = ()=>{
            aquaDockTrayImage = image;
            aquaDockTrayImageLoading = false;
            scheduleAquaDockTrayRender(aquaDockTrayRenderInner);
          };
          image.onerror = ()=>{ aquaDockTrayImageLoading = false; };
          image.src = AQUA_DOCK_TRAY_ASSET;
        }
        return null;
      }

      function scheduleAquaDockTrayRender(inner, immediate = false){
        if(inner) aquaDockTrayRenderInner = inner;
        if(immediate && aquaDockTrayRenderFrame){
          cancelAnimationFrame(aquaDockTrayRenderFrame);
          aquaDockTrayRenderFrame = 0;
        } else if(aquaDockTrayRenderFrame){
          return;
        }
        const render = ()=>{
          aquaDockTrayRenderFrame = 0;
          const activeInner = aquaDockTrayRenderInner;
          const dock = $('#blissosDock');
          if(!dock || !activeInner || !activeInner.isConnected) return;
          const canvas = activeInner.querySelector('.aqua-dock-tray-canvas');
          if(!canvas) return;
          if(state.settings.theme !== 'blissos' || !state.settings.blissosAqua){
            canvas.style.display = 'none';
            return;
          }

          const image = ensureAquaDockTrayImage();
          if(!image) return;
          const dockStyle = getComputedStyle(dock);
          let dockScale = Number.parseFloat(dockStyle.getPropertyValue('--blissos-dock-scale')) || 1;
          try{
            const matrix = new DOMMatrixReadOnly(dockStyle.transform);
            const transformedScale = Math.hypot(matrix.a, matrix.b);
            if(Number.isFinite(transformedScale) && transformedScale > 0) dockScale = transformedScale;
          }catch(_){ }

          const deviceScale = Math.max(0.01, Number(window.devicePixelRatio) || 1) * dockScale;
          const rect = activeInner.getBoundingClientRect();
          const leftInset = Number.parseFloat(dockStyle.getPropertyValue('--aqua-dock-tray-left'));
          const rightInset = Number.parseFloat(dockStyle.getPropertyValue('--aqua-dock-tray-right'));
          const bottomInset = Number.parseFloat(dockStyle.getPropertyValue('--aqua-dock-tray-bottom'));
          const trayLeft = Number.isFinite(leftInset) ? leftInset : -5;
          const trayRight = Number.isFinite(rightInset) ? rightInset : -5;
          const trayBottom = Number.isFinite(bottomInset) ? bottomInset : 0;
          const sourceHeight = image.naturalHeight;
          const sourceCap = Math.min(AQUA_DOCK_TRAY_CAP_WIDTH, Math.floor(image.naturalWidth / 2));
          const sourceCenterWidth = image.naturalWidth - (sourceCap * 2);
          const localInnerWidth = rect.width / dockScale;
          const localTrayWidth = localInnerWidth - trayLeft - trayRight;
          const localTrayHeight = Number.parseFloat(dockStyle.getPropertyValue('--aqua-dock-tray-h')) || sourceHeight;
          const pixelWidth = Math.max(2, Math.round(localTrayWidth * deviceScale));
          const pixelHeight = Math.max(1, Math.round(localTrayHeight * deviceScale));
          const pixelCap = Math.min(Math.floor(pixelWidth / 2), Math.max(1, Math.round(sourceCap * deviceScale)));
          const pixelCenter = pixelWidth - (pixelCap * 2);

          const tileWidth = Math.max(1, Math.round(sourceCenterWidth * deviceScale));
          const paintSignature = `${pixelWidth}x${pixelHeight}:${pixelCap}:${tileWidth}:${sourceHeight}`;
          if(canvas.dataset.trayPaintSignature !== paintSignature){
            if(canvas.width !== pixelWidth) canvas.width = pixelWidth;
            if(canvas.height !== pixelHeight) canvas.height = pixelHeight;
            const context = canvas.getContext('2d');
            if(!context) return;
            context.imageSmoothingEnabled = true;
            context.imageSmoothingQuality = 'high';
            context.clearRect(0, 0, pixelWidth, pixelHeight);
            context.drawImage(image, 0, 0, sourceCap, sourceHeight, 0, 0, pixelCap, pixelHeight);

            if(sourceCenterWidth > 0 && pixelCenter > 0){
              const centerEnd = pixelCap + pixelCenter;
              for(let x = pixelCap; x < centerEnd;){
                const drawWidth = Math.min(tileWidth, centerEnd - x);
                const sourceWidth = sourceCenterWidth * (drawWidth / tileWidth);
                context.drawImage(image, sourceCap, 0, sourceWidth, sourceHeight, x, 0, drawWidth, pixelHeight);
                x += drawWidth;
              }
            }

            context.drawImage(image, image.naturalWidth - sourceCap, 0, sourceCap, sourceHeight, pixelWidth - pixelCap, 0, pixelCap, pixelHeight);
            canvas.dataset.trayPaintSignature = paintSignature;
          }

          const dpr = Math.max(0.01, Number(window.devicePixelRatio) || 1);
          const scaleToCss = Math.max(0.01, deviceScale);
          const rawLeft = rect.left + (trayLeft * dockScale);
          const snappedLeft = Math.round(rawLeft * dpr) / dpr;
          const rawBottom = rect.bottom - (trayBottom * dockScale);
          const snappedBottom = Math.round(rawBottom * dpr) / dpr;
          const setCanvasStyle = (property, value)=>{
            if(canvas.style[property] !== value) canvas.style[property] = value;
          };
          setCanvasStyle('display', 'block');
          setCanvasStyle('left', `${(trayLeft + ((snappedLeft - rawLeft) / dockScale)).toFixed(4)}px`);
          setCanvasStyle('right', 'auto');
          setCanvasStyle('bottom', `${(trayBottom + ((rawBottom - snappedBottom) / dockScale)).toFixed(4)}px`);
          setCanvasStyle('width', `${(pixelWidth / scaleToCss).toFixed(4)}px`);
          setCanvasStyle('height', `${(pixelHeight / scaleToCss).toFixed(4)}px`);
        };
        if(immediate) render();
        else aquaDockTrayRenderFrame = requestAnimationFrame(render);
      }

      function bindAquaDockTrayRender(dock, inner){
        if(!dock || !inner) return;
        if(aquaDockTrayResizeObserver){
          aquaDockTrayResizeObserver.disconnect();
          aquaDockTrayResizeObserver = null;
        }
        if(dock.dataset.aquaDockTrayRenderBound !== '1'){
          dock.dataset.aquaDockTrayRenderBound = '1';
          dock.addEventListener('transitionend', event=>{
            if(event.target === dock && event.propertyName === 'transform'){
              scheduleAquaDockTrayRender(dock.querySelector('.blissos-dock-inner'));
            }
          });
          window.addEventListener('resize', ()=>{
            if(aquaDockViewportResizeFrame) return;
            aquaDockViewportResizeFrame = requestAnimationFrame(()=>{
              aquaDockViewportResizeFrame = 0;
              if(state.settings.theme !== 'blissos' || !state.settings.blissosAqua) return;
              renderBlissOSDock();
              scheduleAquaDockTrayRender(dock.querySelector('.blissos-dock-inner'), true);
            });
          }, { passive:true });
        }
        if(typeof ResizeObserver === 'function'){
          aquaDockTrayResizeObserver = new ResizeObserver(()=>scheduleAquaDockTrayRender(inner, true));
          aquaDockTrayResizeObserver.observe(inner);
          const mid = inner.querySelector('.blissos-dock-mid');
          const right = inner.querySelector('.blissos-dock-right');
          if(mid) aquaDockTrayResizeObserver.observe(mid);
          if(right) aquaDockTrayResizeObserver.observe(right);
        }
        scheduleAquaDockTrayRender(inner);
      }

      function resetLeopardDockMagnification(inner){
        getLeopardDockItems(inner).forEach(item => {
          item.style.removeProperty('--dock-scale');
          item.style.removeProperty('--dock-lift');
          item.style.removeProperty('--dock-reflection-drop');
          item.style.removeProperty('--dock-reflection-fade-start');
          item.style.removeProperty('--dock-bright');
          item.style.removeProperty('--dock-reflect');
          item.style.removeProperty('--dock-tooltip-bottom');
          const baseWidth = Number(item.dataset.dockBaseWidth);
          if(Number.isFinite(baseWidth) && baseWidth > 0){
            item.style.width = `${baseWidth}px`;
          }
          item.style.removeProperty('z-index');
        });
        scheduleAquaDockTrayRender(inner);
      }

      function applyLeopardDockMagnification(inner, event){
        if(!inner || !event || typeof event.clientX !== 'number') return;
        if(!isDockRenderMagnificationEnabled()){
          resetLeopardDockMagnification(inner);
          return;
        }
        if(inner.classList.contains('dock-reorder-active') || inner.classList.contains('dock-drop-preview')){
          resetLeopardDockMagnification(inner);
          return;
        }
        const items = getLeopardDockItems(inner);
        const target = event.target && event.target.closest
          ? event.target.closest('.blissos-dock-item')
          : null;
        const targetIndex = target && inner.contains(target) ? items.indexOf(target) : -1;
        if(!items.length || targetIndex < 0){
          resetLeopardDockMagnification(inner);
          return;
        }

        const intensity = getDockRenderMagnificationStrength() / 100;
        const targetScaleForDistance = (distance)=>{
          if(distance === 0) return AL_DOCK_MAX_ICON_SCALE;
          if(distance === 1) return AL_DOCK_NEIGHBOR_ICON_SCALE;
          if(distance === 2) return AL_DOCK_OUTER_ICON_SCALE;
          return 1;
        };
        const requestedExtraWidth = items.reduce((total, item, index)=>{
          const scaleAtFullStrength = targetScaleForDistance(Math.abs(index - targetIndex));
          const iconSize = Number(item.dataset.dockBaseIconSize) || 48;
          return total + (iconSize * (scaleAtFullStrength - 1) * intensity);
        }, 0);
        const dock = $('#blissosDock');
        const dockScale = dock
          ? (Number.parseFloat(getComputedStyle(dock).getPropertyValue('--blissos-dock-scale')) || 1)
          : 1;
        const baseInnerWidth = Number(inner.dataset.leopardDockBaseWidth) || inner.clientWidth;
        const maxVisibleWidth = Math.max(0, (window.innerWidth || document.documentElement.clientWidth || 0) - 12);
        const availableExtraWidth = Math.max(0, (maxVisibleWidth / dockScale) - baseInnerWidth - AL_DOCK_TRAY_OVERHANG_X);
        const fitScale = requestedExtraWidth > 0
          ? Math.min(1, availableExtraWidth / requestedExtraWidth)
          : 1;
        const effectiveIntensity = intensity * fitScale;

        items.forEach((item, index) => {
          const distance = Math.abs(index - targetIndex);
          const targetScale = targetScaleForDistance(distance);
          const scale = 1 + ((targetScale - 1) * effectiveIntensity);
          const peak = AL_DOCK_MAX_ICON_SCALE > 1
            ? (targetScale - 1) / (AL_DOCK_MAX_ICON_SCALE - 1)
            : 0;
          const baseWidth = Number(item.dataset.dockBaseWidth) || 58;
          const iconSize = Number(item.dataset.dockBaseIconSize) || 48;
          const iconBox = Number(item.dataset.dockBaseIconBox) || 56;
          const width = baseWidth + (iconSize * (scale - 1));
          const lift = LEOPARD_DOCK_MAX_LIFT * peak * effectiveIntensity;
          const reflectionDrop = lift * AL_DOCK_REFLECTION_DROP_MULTIPLIER;
          const reflectionFadeStart = clamp(((AL_DOCK_REFLECTION_CLIP_TOP + reflectionDrop) / iconBox) * 100, 0, 98);
          const bright = 1 + ((0.08 + (0.16 * effectiveIntensity)) * peak);
          const reflect = (0.06 + (0.08 * effectiveIntensity)) + ((0.14 + (0.24 * effectiveIntensity)) * peak);
          const tooltipBottom = 14 + lift + (iconBox * scale) + 8;
          item.style.width = `${width.toFixed(2)}px`;
          if(distance < 3){
            item.style.zIndex = String(8 - (distance * 2));
          } else {
            item.style.removeProperty('z-index');
          }
          item.style.setProperty('--dock-scale', scale.toFixed(3));
          item.style.setProperty('--dock-lift', `${lift.toFixed(2)}px`);
          item.style.setProperty('--dock-reflection-drop', `${reflectionDrop.toFixed(2)}px`);
          item.style.setProperty('--dock-reflection-fade-start', `${reflectionFadeStart.toFixed(2)}%`);
          item.style.setProperty('--dock-bright', bright.toFixed(3));
          item.style.setProperty('--dock-reflect', reflect.toFixed(3));
          item.style.setProperty('--dock-tooltip-bottom', `${tooltipBottom.toFixed(2)}px`);
        });
        scheduleAquaDockTrayRender(inner);
      }

      function bindLeopardDockFx(inner){
        if(!inner || inner.dataset.leopardDockFxBound === '1') return;
        inner.dataset.leopardDockFxBound = '1';
        inner.dataset.leopardDockBaseWidth = String(inner.clientWidth || 0);
        const handleMove = (e)=>{
          if(!isLeopardDockActive()){
            resetLeopardDockMagnification(inner);
            return;
          }
          applyLeopardDockMagnification(inner, e);
        };
        const handleLeave = ()=>{
          resetLeopardDockMagnification(inner);
        };
        inner.addEventListener('pointermove', handleMove);
        inner.addEventListener('pointerdown', handleMove);
        inner.addEventListener('pointerleave', handleLeave);
        inner.addEventListener('pointercancel', handleLeave);
      }

      function runLeopardDockBounce(btn){
        const prevTimer = dockBounceTimers.get(btn);
        if(prevTimer) clearTimeout(prevTimer);
        const prevHandler = dockBounceHandlers.get(btn);
        if(prevHandler) btn.removeEventListener('animationend', prevHandler);
        btn.classList.remove('dock-launching');
        void btn.offsetWidth;
        const cleanup = (event) => {
          if(event && event.animationName && event.animationName !== 'leopardDockBounce') return;
          btn.classList.remove('dock-launching');
          const timer = dockBounceTimers.get(btn);
          if(timer) clearTimeout(timer);
          btn.removeEventListener('animationend', cleanup);
          dockBounceTimers.delete(btn);
          dockBounceHandlers.delete(btn);
        };
        dockBounceHandlers.set(btn, cleanup);
        btn.addEventListener('animationend', cleanup);
        btn.classList.add('dock-launching');
        dockBounceTimers.set(btn, setTimeout(cleanup, 1300));
      }

      function replayPendingDockBounce(inner){
        if(!pendingDockBounceKey) return;
        if(Date.now() > pendingDockBounceUntil){
          pendingDockBounceKey = '';
          pendingDockBounceUntil = 0;
          return;
        }
        const btn = getLeopardDockItems(inner).find(item => getDockBounceKey(item) === pendingDockBounceKey);
        if(!btn) return;
        pendingDockBounceKey = '';
        pendingDockBounceUntil = 0;
        requestAnimationFrame(() => runLeopardDockBounce(btn));
      }

      function queueLeopardDockBounce(btn){
        if(!btn || (!isLeopardDockActive() && !isAquaMobileDockBounceActive())) return;
        pendingDockBounceKey = getDockBounceKey(btn);
        pendingDockBounceUntil = Date.now() + 1500;
      }

      function triggerLeopardDockBounce(btn){
        if(!btn || (!isLeopardDockActive() && !isAquaMobileDockBounceActive())) return;
        if(isAquaMobileDockBounceActive()){
          queueLeopardDockBounce(btn);
        }
        runLeopardDockBounce(btn);
      }

      function buildTaskButtonsSignature(wins){
        const parts = wins.map(w => {
          const active = (state.activeWindowId === w.id && !w.minimized && !w.shaded) ? 1 : 0;
          return `${w.id}~${w.title}~${active}~${w.minimized ? 1 : 0}~${w.shaded ? 1 : 0}~${w.icon || ''}~${w.iconFile || ''}`;
        });
        return `${state.settings.theme}|${state.lang}|${parts.join('||')}`;
      }

      function buildTaskQuickLaunchSignature(){
        return `${state.settings.theme}|${state.lang}|${state.settings.blissosAqua ? 1 : 0}|${state.settings.blissosDarkMode ? 1 : 0}`;
      }

      function renderTaskQuickLaunch(){
        const host = $('#taskQuickLaunch');
        if(!host) return;
        if(state.isMobile && state.settings.theme === 'bliss98'){
          if(host.childElementCount){
            host.innerHTML = '';
          }
          taskQuickLaunchSignature = 'mobile-hidden';
          return;
        }
        const quickApps = ['mediaplayer', 'music', 'clothes', 'videos']
          .map(id => getAppById(id))
          .filter(Boolean);
        const signature = buildTaskQuickLaunchSignature();
        if(signature === taskQuickLaunchSignature && host.childElementCount === quickApps.length){
          return;
        }
        taskQuickLaunchSignature = signature;
        host.innerHTML = '';
        quickApps.forEach(app => {
          const label = getIconLabel(app);
          const btn = document.createElement('button');
          btn.className = 'btn bevel task-quick-btn';
          btn.type = 'button';
          btn.title = label;
          btn.setAttribute('aria-label', label);
          btn.dataset.appId = app.id;
          btn.innerHTML = `<span style="width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;">${getThemedIconHtml(app, label, 16)}</span>`;
          btn.addEventListener('click', (e)=>{
            e.stopPropagation();
            closeStartMenu();
            openIconById(app.id, { sourceEl: btn });
          });
          host.appendChild(btn);
        });
      }

      function renderTaskButtons(){
        const host = $('#taskButtons');
        if(!host) return;
        renderTaskQuickLaunch();
        const wins = Array.from(state.windows.values()).sort((a,b)=>a.title.localeCompare(b.title));
        const signature = buildTaskButtonsSignature(wins);
        if(signature === taskButtonsRenderSignature && host.childElementCount === wins.length){
          // focusWindow updates the pressed class directly for responsiveness,
          // while minimized state can later return to the same cached signature.
          // Reconcile the visual state even when the button markup is reused.
          host.querySelectorAll('.task-item').forEach(btn => {
            const win = state.windows.get(btn.dataset.taskId);
            const isActive = !!win && !win.minimized && !win.shaded && state.activeWindowId === win.id;
            btn.classList.toggle('pressed', isActive);
          });
          renderBlissOSDock();
          return;
        }
        taskButtonsRenderSignature = signature;
        host.innerHTML = '';
        wins.forEach(w => {
          const b = document.createElement('div');
          b.className = 'btn bevel task-item';
          b.id = `task_${w.id}`;
          b.dataset.taskId = w.id;
          const isActive = (state.activeWindowId === w.id && !w.minimized && !w.shaded);
          if(isActive) b.classList.add('pressed');
          b.style.maxWidth = '240px';
          b.style.overflow = 'hidden';
          b.style.whiteSpace = 'nowrap';
          b.style.textOverflow = 'ellipsis';
          b.innerHTML = `
            <span style="width:16px;height:16px;display:inline-flex;">${getThemedIconHtml(w, w.title, 16)}</span>
            <span>${w.title}</span>
          `;
          b.addEventListener('click', (e)=>{
            e.stopPropagation();
            closeStartMenu();
            if(w.minimized || w.shaded){
              restoreWindow(w.id);
              focusWindow(w.id);
            } else if(state.activeWindowId === w.id){
              minimizeApp(w.id);
            } else {
              focusWindow(w.id);
            }
          });
          host.appendChild(b);
        });
        renderBlissOSDock();
      }

function renderBlissOSDock(){
  const dock = $('#blissosDock');
  if(!dock) return;
  const clearClassicMobileDockVars = ()=>{
    dock.style.removeProperty('--classic-mobile-inner-h');
    dock.style.removeProperty('--classic-mobile-pad-y');
    dock.style.removeProperty('--classic-mobile-pad-x');
    dock.style.removeProperty('--classic-mobile-gap');
    dock.style.removeProperty('--classic-mobile-cap-h');
    dock.style.removeProperty('--classic-mobile-separator-h');
    dock.style.removeProperty('--classic-mobile-item');
  };
  const clearMobileDesktopInset = ()=>{
    if(document.body){
      document.body.style.removeProperty('--mobile-desktop-bottom-inset');
    }
  };
  const blissos = state.settings.theme === 'blissos';
  const showDock = blissos && !!state.settings.blissosAqua;
  window.BlissPlatinumControlStrip?.render();
  dock.classList.toggle('hidden', !showDock);
  if(!showDock){
    dock.style.removeProperty('--blissos-dock-scale');
    dock.style.removeProperty('--aqua-dock-inner-max-w');
    dock.style.removeProperty('--blissos-dock-opacity');
    clearClassicMobileDockVars();
    clearMobileDesktopInset();
    clearDockAutoHideTimer();
    dock.classList.remove('dock-autohide');
    dock.classList.remove('dock-visible');
    dockAutoHideVisible = true;
    if(blissosDockRenderSignature !== 'hidden'){
      dock.innerHTML = '';
      blissosDockRenderSignature = 'hidden';
    }
    return;
  }
        const isAquaDock = !!state.settings.blissosAqua;
        const mobileDock = isMobileDock();
        const dockSize = isAquaDock && mobileDock ? getDockSizePercent() : getDockRenderSizePercent();
        const sizeT = dockSize / 100;
        const dockOpacity = getDockRenderOpacityPercent();
        const dockAutoHide = isDockRenderAutoHideEnabled();
        dock.style.setProperty('--blissos-dock-opacity', String(clamp(dockOpacity / 100, 0, 1)));
        const wasAutoHide = dock.classList.contains('dock-autohide');
        dock.classList.toggle('dock-autohide', dockAutoHide);
        if(dockAutoHide){
          bindDockAutoHideFx(dock);
          if(!wasAutoHide){
            setDockAutoHideVisible(dock, false);
            scheduleDockAutoHide(dock, 240);
          } else {
            setDockAutoHideVisible(dock, dockAutoHideVisible);
          }
        } else {
          clearDockAutoHideTimer();
          setDockAutoHideVisible(dock, true);
        }
        const buildDockItemMarkup = (iconHtml, dockIconBox) => {
          const iconSpan = `<span class="dock-icon pixel" style="width:${dockIconBox}px;height:${dockIconBox}px;display:flex;align-items:center;justify-content:center;">${iconHtml}</span>`;
          if(!isAquaDock){
            return `${iconSpan}<span class="dock-indicator"></span>`;
          }
          return `
            ${iconSpan}
            <span class="dock-reflection pixel" aria-hidden="true" style="width:${dockIconBox}px;height:${dockIconBox}px;display:flex;align-items:center;justify-content:center;">${iconHtml}</span>
            <span class="dock-tooltip" aria-hidden="true"></span>
            <span class="dock-indicator"></span>
          `;
        };
        const openIds = new Set(Array.from(state.windows.values()).map(w => w.id));
        const normalized = normalizeDockItems(state.dockItems || []);
        const dockChanged = normalized.length !== state.dockItems.length || normalized.some((item, idx) => {
          const cur = state.dockItems[idx];
          return !cur || cur.id !== item.id || cur.iconPath !== item.iconPath;
        });
        if(dockChanged){
          state.dockItems = normalized;
          saveDockItems();
        }
        const pinnedDockKeys = new Set(normalized.map(item=>getDockItemKey(item.type, item.refId)));
        const runningGameDockItems = Array.from(state.windows.values())
          .filter(win=>getGameRuntime(win.id)?.windowShell && !pinnedDockKeys.has(getDockItemKey('app', win.id)))
          .map(win=>({
            id:getDockItemKey('app', win.id),
            type:'app',
            refId:win.id,
            iconPath:getDockItemIconPath('app', win.id),
            ephemeral:true,
          }));
        const dockItemsForRender = normalized.filter(item=>!isTrashDockItem(item) && isDockItemAvailable(item))
          .concat(runningGameDockItems, normalized.filter(isTrashDockItem));
        const inner = document.createElement('div');
        inner.className = 'blissos-dock-inner';
        inner.innerHTML = `
          <canvas class="aqua-dock-tray-canvas" aria-hidden="true"></canvas>
          <span class="blissos-dock-cap left" aria-hidden="true"></span>
          <span class="blissos-dock-mid"></span>
          <span class="blissos-dock-right"></span>
          <span class="blissos-dock-cap right" aria-hidden="true"></span>
        `;
        const mid = inner.querySelector('.blissos-dock-mid');
        const right = inner.querySelector('.blissos-dock-right');
        let normalItems = dockItemsForRender.filter(item => !isTrashDockItem(item));
        const trashItem = dockItemsForRender.find(isTrashDockItem);
        const renderItems = trashItem ? normalItems.concat(trashItem) : normalItems.slice();
        const dockStateSig = renderItems.map(item => {
          const winId = getDockWindowIdForItem(item);
          const win = winId ? state.windows.get(winId) : null;
          const label = getDockItemLabel(item);
          return `${item.id}|${item.type}|${item.refId}|${item.iconPath || ''}|${label}|${winId}|${openIds.has(winId) ? 1 : 0}|${win && win.minimized ? 1 : 0}|${state.activeWindowId === winId ? 1 : 0}|${item.ephemeral ? 1 : 0}`;
        }).join('||');
        const aquaSizeScale = isAquaDock ? getAquaDockScaleForSize(dockSize) * AQUA_DOCK_SCALE_MULTIPLIER : 1;
        const aquaFitMetrics = {
          normalCount:normalItems.length + (isAquaDock ? 1 : 0),
          hasTrash:!!trashItem,
          itemWidth:58,
          itemGap:2,
          padX:16,
          rightGap:0,
          separatorWidth:18,
          trayOverhangX:40,
          baseScale:aquaSizeScale,
        };
        const compactAquaDock = isAquaDock && !mobileDock && getAquaMobileDockFitScale(aquaFitMetrics) < 1;
        const fitAquaDock = mobileDock || compactAquaDock;
        const finalAquaFitMetrics = compactAquaDock
          ? { ...aquaFitMetrics, viewportInset:28 }
          : aquaFitMetrics;
        const dockViewportSig = fitAquaDock ? Math.round(getDockViewportWidth()) : 0;
        let aquaDockScale = 1;
        if(isAquaDock){
          if(compactAquaDock){
            // Let the centered tray retain its full content width; scaling a capped box leaves overflowing icons uncentered.
            dock.style.setProperty('--aqua-dock-inner-max-w', 'none');
          } else {
            dock.style.removeProperty('--aqua-dock-inner-max-w');
          }
          if(fitAquaDock){
            const fitScale = getAquaMobileDockFitScale(finalAquaFitMetrics);
            aquaDockScale = aquaSizeScale * fitScale;
          } else {
            aquaDockScale = aquaSizeScale;
          }
          dock.style.setProperty('--blissos-dock-scale', aquaDockScale.toFixed(3));
          if(mobileDock && document.body){
            document.body.style.setProperty('--mobile-desktop-bottom-inset', `${Math.round(((54 + 16) * aquaDockScale) + 22)}px`);
          }
        } else {
          dock.style.removeProperty('--aqua-dock-inner-max-w');
          dock.style.removeProperty('--blissos-dock-scale');
        }
        const dockSizeSignature = isAquaDock ? 'aqua-scaled' : dockSize;
        const dockSignature = `${state.settings.theme}|${state.settings.blissosAqua ? 'aqua' : 'classic'}|${state.settings.blissosDarkMode ? 'dark' : 'light'}|${state.lang}|${mobileDock ? 'mobile' : 'desktop'}|aqua-fit:${fitAquaDock ? 1 : 0}|vw:${dockViewportSig}|size:${dockSizeSignature}|mag:${isDockRenderMagnificationEnabled() ? 1 : 0}|magp:${getDockRenderMagnificationStrength()}|op:${dockOpacity}|autoh:${dockAutoHide ? 1 : 0}|${dockStateSig}`;
        if(dockSignature === blissosDockRenderSignature && dock.firstElementChild){
          return;
        }
        let dockIconSize = 28;
        let dockIconBox = 32;
        let dockItemWidth = 40;
        let dockItemHeight = 40;
        if(isAquaDock){
          dockIconSize = 50;
          dockIconBox = 58;
          dockItemWidth = 58;
          dockItemHeight = 54;
        } else {
          if(mobileDock){
            const minIcon = 20;
            const maxIcon = 30;
            dockIconSize = Math.round(minIcon + ((maxIcon - minIcon) * sizeT));
            dockIconBox = Math.round(dockIconSize + 2);
            dockItemWidth = dockIconBox + 4;
            dockItemHeight = dockItemWidth;
          } else {
            const minIcon = 30;
            const maxIcon = 46;
            dockIconSize = Math.round(minIcon + ((maxIcon - minIcon) * sizeT));
            dockIconBox = Math.round(dockIconSize + 8);
            dockItemWidth = dockIconBox + 8;
            dockItemHeight = dockIconBox + 6;
          }
        }
        if(!isAquaDock && mobileDock){
          const innerHeight = dockItemHeight + 4;
          const padY = Math.max(2, Math.round(2 + sizeT));
          const padX = Math.max(4, Math.round(4 + (2 * sizeT)));
          const itemGap = Math.max(3, Math.round(3 + (2 * sizeT)));
          const separatorHeight = Math.max(20, dockItemHeight - 8);
          dock.style.setProperty('--classic-mobile-inner-h', `${innerHeight}px`);
          dock.style.setProperty('--classic-mobile-pad-y', `${padY}px`);
          dock.style.setProperty('--classic-mobile-pad-x', `${padX}px`);
          dock.style.setProperty('--classic-mobile-gap', `${itemGap}px`);
          dock.style.setProperty('--classic-mobile-cap-h', `${dockItemHeight}px`);
          dock.style.setProperty('--classic-mobile-separator-h', `${separatorHeight}px`);
          dock.style.setProperty('--classic-mobile-item', `${dockItemWidth}px`);
        } else {
          clearClassicMobileDockVars();
        }
        if(mobileDock && document.body){
          const mobileBottomInset = isAquaDock
            ? Math.round(((dockItemHeight + 16) * aquaDockScale) + 22)
            : Math.round((dockItemHeight + 4) + 14);
          document.body.style.setProperty('--mobile-desktop-bottom-inset', `${mobileBottomInset}px`);
        } else {
          clearMobileDesktopInset();
        }
        blissosDockRenderSignature = dockSignature;
        const appendAquaLaunchpadButton = (seekerButton=null)=>{
          if(!isAquaDock || !mid || mid.querySelector('[data-aqua-launchpad="1"]')) return;
          const launchpadBtn = document.createElement('button');
          launchpadBtn.className = 'blissos-dock-item aqua-launchpad-dock-button';
          launchpadBtn.style.width = `${dockItemWidth}px`;
          launchpadBtn.style.height = `${dockItemHeight}px`;
          launchpadBtn.type = 'button';
          launchpadBtn.dataset.dockBaseWidth = String(dockItemWidth);
          launchpadBtn.dataset.dockBaseIconSize = String(dockIconSize);
          launchpadBtn.dataset.dockBaseIconBox = String(dockIconBox);
          launchpadBtn.dataset.dockWinId = '';
          launchpadBtn.dataset.dockType = 'launchpad';
          launchpadBtn.dataset.aquaLaunchpad = '1';
          launchpadBtn.title = 'Launchpad';
          launchpadBtn.setAttribute('aria-label', 'Launchpad');
          const launchpadIcon = `<img src="./assets/themes/aqua/icons/launchpad.ico" width="${dockIconSize}" height="${dockIconSize}" alt="" draggable="false" />`;
          launchpadBtn.innerHTML = buildDockItemMarkup(launchpadIcon, dockIconBox);
          const tooltip = launchpadBtn.querySelector('.dock-tooltip');
          if(tooltip) tooltip.textContent = 'Launchpad';
          bindDockPressFeedback(launchpadBtn);
          launchpadBtn.addEventListener('click', event=>{
            event.stopPropagation();
            if(document.getElementById('aquaLaunchpad')?.classList.contains('is-open')) closeAquaLaunchpad();
            else openAquaLaunchpad();
          });
          if(seekerButton?.parentElement === mid) seekerButton.after(launchpadBtn);
          else if(mid.querySelector('[data-ref-id="seeker"]')) mid.querySelector('[data-ref-id="seeker"]').after(launchpadBtn);
          else mid.prepend(launchpadBtn);
        };
        normalItems.forEach(item => {
          const winId = getDockWindowIdForItem(item);
          const win = winId ? state.windows.get(winId) : null;
          const btn = document.createElement('button');
          btn.className = 'blissos-dock-item';
          btn.style.width = `${dockItemWidth}px`;
          btn.style.height = `${dockItemHeight}px`;
          btn.type = 'button';
          btn.dataset.dockBaseWidth = String(dockItemWidth);
          btn.dataset.dockBaseIconSize = String(dockIconSize);
          btn.dataset.dockBaseIconBox = String(dockIconBox);
          btn.dataset.dockWinId = winId || '';
          btn.dataset.dockType = item.type;
          btn.dataset.refId = item.refId;
          if(item.ephemeral) btn.dataset.dockEphemeral = '1';
          if(openIds.has(winId)) btn.classList.add('open');
          if(win && win.minimized) btn.classList.add('minimized');
          const label = getDockItemLabel(item);
          btn.title = label;
          const iconHtml = getDockItemIconHtml(item, dockIconSize);
          btn.innerHTML = buildDockItemMarkup(iconHtml, dockIconBox);
          const tooltip = btn.querySelector('.dock-tooltip');
          if(tooltip) tooltip.textContent = label;
          bindDockPressFeedback(btn);
          btn.addEventListener('click', (e)=>{
            e.stopPropagation();
            if(btn.dataset.dragged === '1'){
              btn.dataset.dragged = '0';
              return;
            }
            if(document.body.classList.contains('aqua-launchpad-open') && typeof closeAquaLaunchpad === 'function'){
              closeAquaLaunchpad(true);
            }
            if(item.type === 'folder'){
              openFolderWindow(item.refId, { sourceEl: btn });
              return;
            }
            if(win){
              if(win.minimized){
                restoreWindow(winId);
              } else if(state.activeWindowId === winId){
                minimizeApp(winId);
              } else {
                focusWindow(winId);
              }
            } else if(item.refId){
              queueLeopardDockBounce(btn);
              openIconById(item.refId, { sourceEl: btn });
            }
          });
          btn.addEventListener('contextmenu', (e)=>{
            e.preventDefault();
            e.stopPropagation();
            if(item.ephemeral) return;
            openCtxMenu(e.clientX, e.clientY, 'dock', item.refId, { itemType: item.type, dockId: item.id });
          });
          if(!item.ephemeral) bindDockDrag(btn, item, mid, inner);
          mid.appendChild(btn);
          if(isAquaDock && isSeekerDockItem(item)) appendAquaLaunchpadButton(btn);
        });
        appendAquaLaunchpadButton();
        if(trashItem && right){
          if(mid && mid.childElementCount > 0){
            const separator = document.createElement('span');
            separator.className = 'blissos-dock-separator';
            separator.setAttribute('aria-hidden', 'true');
            right.appendChild(separator);
          }
          const winId = getDockWindowIdForItem(trashItem);
          const win = winId ? state.windows.get(winId) : null;
          const btn = document.createElement('button');
          btn.className = 'blissos-dock-item';
          btn.style.width = `${dockItemWidth}px`;
          btn.style.height = `${dockItemHeight}px`;
          btn.type = 'button';
          btn.dataset.dockBaseWidth = String(dockItemWidth);
          btn.dataset.dockBaseIconSize = String(dockIconSize);
          btn.dataset.dockBaseIconBox = String(dockIconBox);
          btn.dataset.dockWinId = winId || '';
          btn.dataset.dockType = 'trash';
          btn.dataset.refId = 'trash';
          if(openIds.has(winId)) btn.classList.add('open');
          if(win && win.minimized) btn.classList.add('minimized');
          const label = getDockItemLabel(trashItem);
          btn.title = label;
          const trashIconHtml = getDockItemIconHtml(trashItem, dockIconSize);
          btn.innerHTML = buildDockItemMarkup(trashIconHtml, dockIconBox);
          const trashTooltip = btn.querySelector('.dock-tooltip');
          if(trashTooltip) trashTooltip.textContent = label;
          bindDockPressFeedback(btn);
          btn.addEventListener('click', (e)=>{
            e.stopPropagation();
            if(btn.dataset.dragged === '1'){
              btn.dataset.dragged = '0';
              return;
            }
            triggerLeopardDockBounce(btn);
            openIconById('trash', { sourceEl: btn });
          });
          btn.addEventListener('contextmenu', (e)=>{
            e.preventDefault();
            e.stopPropagation();
            openCtxMenu(e.clientX, e.clientY, 'dock', 'trash', { itemType: 'trash', dockId: trashItem.id });
          });
          right.appendChild(btn);
        }
        dock.innerHTML = '';
        dock.appendChild(inner);
        replayPendingDockBounce(inner);
        bindLeopardDockFx(inner);
        bindAquaDockTrayRender(dock, inner);
        bindDockAutoHideFx(dock);
      }

function closeBlissOSMenu(){
  const menu = $('#blissosAppleMenu');
  const brand = document.querySelector('.blissos-menu-brand');
  if(menu){
    menu.classList.add('hidden');
    clearPlatinumSystemMenuPosition(menu, true);
  }
  if(brand) brand.classList.remove('active');
}

function toggleBlissOSMenu(forceOpen){
  const menu = $('#blissosAppleMenu');
  const brand = document.querySelector('.blissos-menu-brand');
  if(!menu) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
  closeWindowMenu();
  closeBlissOSAppMenu();
  if(!willOpen){
    closeBlissOSMenu();
    return;
  }
  renderBlissOSAppleMenu();
  menu.classList.remove('hidden');
  if(brand) brand.classList.add('active');
  if(isPlatinumSystemMenu()) positionPlatinumSystemMenu(menu, brand);
}

function renderBlissOSAppleMenu(){
  const menu = $('#blissosAppleMenu');
  if(!menu) return;
  const apps = APPS.filter(app => app.id !== 'trash' && app.id !== 'settings' && app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app));
  const dockSettingsLabelKey = state.settings.theme === 'blissos' && !state.settings.blissosAqua
    ? 'settings.tab.controlStrip'
    : 'settings.tab.dock';
  const settingsTabs = [
    { id:'general', icon:'./assets/themes/bliss98/icons/computer.png', labelKey:'settings.tab.general' },
    { id:'user', icon:'./assets/themes/bliss98/icons/user.png', labelKey:'settings.tab.user' },
    { id:'language', icon:'./assets/themes/bliss98/icons/language.png', labelKey:'settings.tab.language' },
    { id:'appearance', icon:'./assets/themes/bliss98/icons/appearance.png', labelKey:'settings.tab.appearance' },
    { id:'dock', icon:'./assets/themes/blissos/icons/dock.png', labelKey:dockSettingsLabelKey },
    { id:'sound', icon:'./assets/themes/bliss98/icons/sound.png', labelKey:'settings.tab.sound' },
    { id:'system', icon:'./assets/themes/bliss98/icons/computer.png', labelKey:'settings.tab.system' },
    { id:'performance', icon:'./assets/shared/icons/performance.png', labelKey:'settings.tab.performance' },
  ];
  const settingsLabel = t('blissos.menu.settings');
  const settingsIcon = getThemedIconHtml({ icon:'settings', id:'settings', iconFile:'./assets/themes/bliss98/icons/settings.png' }, settingsLabel, 16);
  const settingsItems = settingsTabs.map(tab => `
    <button class="menu-item" type="button" data-blissos-settings-tab="${tab.id}">
      <span class="menu-icon">${getThemedIconHtml({ icon:'settings', id:`settings-${tab.id}`, iconFile:tab.icon }, t(tab.labelKey), 16)}</span>
      <span class="menu-label">${t(tab.labelKey)}</span>
    </button>
  `).join('');

  const appItems = apps.map(app => {
    const label = getIconLabel(app);
    const icon = getThemedIconHtml(app, label, 16);
    return `
      <button class="menu-item" type="button" data-blissos-open-app="${app.id}">
        <span class="menu-icon">${icon}</span>
        <span class="menu-label">${label}</span>
      </button>
    `;
  }).join('');

  menu.innerHTML = `
    <button class="menu-item" type="button" data-blissos-action="about">
      <span class="menu-icon">${getThemedIconHtml({ icon:'info', id:'about', iconFile:'./assets/themes/bliss98/icons/about.png' }, t('blissos.menu.about'), 16)}</span>
      <span class="menu-label" data-i18n="blissos.menu.about">${t('blissos.menu.about')}</span>
    </button>
    <div class="menu-sep" role="separator"></div>
    <div class="menu-item has-submenu" tabindex="-1">
      <span class="menu-icon">${settingsIcon}</span>
      <span class="menu-label">${settingsLabel}</span>
      <span class="menu-arrow">▶</span>
      <div class="submenu" role="menu" aria-label="${settingsLabel}">
        ${settingsItems}
      </div>
    </div>
    <div class="menu-sep" role="separator"></div>
    ${appItems}
    <div class="menu-sep" role="separator"></div>
    <button class="menu-item" type="button" data-blissos-action="logoff">
      <span class="menu-icon">${getThemedIconHtml({ icon:'user', id:'logoff', iconFile:'./assets/themes/bliss98/icons/logout.png' }, t('menu.logoff'), 16)}</span>
      <span class="menu-label" data-i18n="menu.logoff">${t('menu.logoff')}</span>
    </button>
  `;
}

function getActiveAppId(){
  const winId = state.activeWindowId;
  if(winId && state.windows.has(winId)){
    const w = state.windows.get(winId);
    if(!w.minimized) return winId;
  }
  return 'bliss';
}

function getAppDisplay(appId){
  const platinumClassic = document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]');
  if(platinumClassic && (appId === 'bliss' || appId === 'seeker')){
    const seeker = getAppById('seeker');
    const label = seeker ? getIconLabel(seeker) : 'Seeker';
    const iconPath = resolveBlissIdentityAsset('applicationMenuSeeker', { system:'blissos' });
    const iconHtml = '<img class="pixel pui-menu-seeker-icon" src="' + escapeHTML(iconPath) + '" width="16" height="16" alt="" aria-hidden="true" />';
    return { label, iconHtml };
  }
  if(appId === 'bliss'){
    const iconHtml = getThemedIconHtml({ icon:'app', id:'bliss', iconFile:'./assets/shared/icons/bliss.png' }, 'Bliss', 16);
    return { label:'Bliss', iconHtml };
  }
  const app = getAppById(appId);
  if(!app){
    const win = state.windows.get(appId);
    if(win){
      const label = (typeof win.title === 'string' && win.title.trim()) ? win.title.trim() : appId;
      return { label, iconHtml: getThemedIconHtml(win, label, 16) };
    }
    return { label: appId, iconHtml: iconSVG('file', state.settings.theme) };
  }
  const label = getIconLabel(app);
  const iconHtml = getThemedIconHtml(app, label, 16);
  return { label, iconHtml };
}

function updateBlissOSActiveApp(){
  if(state.settings.theme !== 'blissos') return;
  const appId = getActiveAppId();
  const iconEl = $('#blissosAppMenuIcon');
  const labelEl = $('#blissosAppMenuLabel');
  const specialBtn = $('#blissosSpecialBtn');
  if(!iconEl || !labelEl) return;
  const { label, iconHtml } = getAppDisplay(appId);
  iconEl.innerHTML = iconHtml;
  labelEl.textContent = label;
  if(specialBtn) specialBtn.style.display = (appId === 'bliss') ? 'inline-flex' : 'none';
  const appMenu = $('#blissosAppMenuDrop');
  if(appMenu && !appMenu.classList.contains('hidden')){
    appMenu.querySelectorAll('[data-blissos-appmenu-app]').forEach(item => {
      const active = item.dataset.blissosAppmenuApp === appId;
      item.classList.toggle('is-active', active);
      if(active) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
      item.setAttribute('aria-checked', String(active));
      const marker = item.querySelector('.menu-check');
      if(marker) marker.textContent = active ? '✓' : '';
    });
  }
}

function closeBlissOSAppMenu(){
  const menu = $('#blissosAppMenuDrop');
  if(menu){
    menu.classList.add('hidden');
    clearPlatinumSystemMenuPosition(menu, true);
  }
  const btn = $('#blissosAppMenu');
  if(btn){
    btn.classList.remove('active');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function toggleBlissOSAppMenu(forceOpen){
  const menu = $('#blissosAppMenuDrop');
  const btn = $('#blissosAppMenu');
  if(!menu || !btn) return;
  const willOpen = typeof forceOpen === 'boolean' ? forceOpen : menu.classList.contains('hidden');
  closeBlissOSMenu();
  closeWindowMenu();
  if(!willOpen){
    closeBlissOSAppMenu();
    return;
  }
  renderBlissOSAppMenu();
  menu.classList.remove('hidden');
  btn.classList.add('active');
  btn.setAttribute('aria-expanded', 'true');
  positionBlissOSAppMenu();
  const first = menu.querySelector('.menu-item:not(:disabled)');
  if(first) first.focus();
}

function getViewportSafeRestoreRect(appId, w, winEl, preferredRect = null){
  if(winEl.classList.contains('mobile-game')) return preferredRect || getWindowRectFromState(w);
  const styledRect = {
    left: parseFloat(winEl.style.left),
    top: parseFloat(winEl.style.top),
    width: parseFloat(winEl.style.width),
    height: parseFloat(winEl.style.height),
  };
  const rect = preferredRect || (Object.values(styledRect).every(Number.isFinite)
    ? styledRect
    : getWindowRectFromState(w));
  const area = $('#desktopArea')?.getBoundingClientRect();
  if(!rect || !area || area.width <= 0 || area.height <= 0) return rect;
  if(rect.left >= 0 && rect.top >= 0 &&
      rect.left + rect.width <= area.width && rect.top + rect.height <= area.height) return rect;

  const gamesHub = appId === 'games' && winEl.querySelector('.content')?.dataset.gamesView === 'list';
  if(w.fit){
    if(gamesHub) return getGamesHubWindowRect(area);
    if(appId === 'contact') return getContactBookFitRect();
    if(appId === 'ical') return getICalFitRect();
    return getMobileMaximizedRect();
  }
  if(gamesHub) return getGamesHubWindowRect(area, rect);
  if(appId === 'contact' || appId === 'ical'){
    return constrainFixedAspectWindowRect(appId, rect, area, 16);
  }
  return normalizeWindowRect(rect, area, 16);
}

function applyViewportSafeWindowRect(appId, w, winEl, preferredRect = null){
  const rect = getViewportSafeRestoreRect(appId, w, winEl, preferredRect);
  if(!rect) return null;
  assignWindowRect(winEl, w, rect);
  return rect;
}

function restoreWindow(appId){
  const w = state.windows.get(appId);
  if(!w) return;
  if(w.shaded){
    setWindowShade(appId, false);
    return;
  }
  if(!w.minimized) return;
  playSfx('windowRestore');
  // BlissOS specific restore: use genie animation from dock
  // Check state.settings.theme instead of DOM attribute for reliability
  if(state && state.settings && state.settings.theme === 'blissos'){
    restoreFromDock(appId);
    return;
  }
  w.minimized = false;
  notifyGameRuntimeLifecycle(appId, 'restore');
  const el = document.getElementById(`win_${appId}`);
  if(el){
    applyViewportSafeWindowRect(appId, w, el);
    el.classList.remove('hidden');
    animateWindowFromTaskbar(el, appId);
  }
  state.hiddenApps.delete(appId);
}

// ---------------------------------------------------------------------
// Bliss98 genie helpers for taskbar minimise/restore/maximize

const TASKBAR_GENIE = {
  duration: 480,
  easing: 'cubic-bezier(0.16, 0.74, 0.2, 1)',
};
const TASKBAR_MINIMIZE_GENIE = {
  duration: 760,
  easing: 'cubic-bezier(0.12, 0.78, 0.18, 1)',
};

function shouldReduceMotion(){
  return !state.animations;
}

function getTaskbarButtonRect(appId){
  const btn = document.getElementById(`task_${appId}`) || document.querySelector(`[data-task-id="${appId}"]`);
  if(btn) return btn.getBoundingClientRect();
  const taskbar = document.getElementById('taskbar');
  if(taskbar){
    const rect = taskbar.getBoundingClientRect();
    return { left: rect.left + 10, top: rect.top + 6, width: 28, height: 20 };
  }
  const vh = window.innerHeight || document.documentElement.clientHeight || 0;
  return { left: 10, top: Math.max(0, vh - 30), width: 28, height: 20 };
}

function getGenieParams(fromRect, toRect){
  const fromCx = fromRect.left + fromRect.width / 2;
  const fromCy = fromRect.top + fromRect.height / 2;
  const toCx = toRect.left + toRect.width / 2;
  const toCy = toRect.top + toRect.height / 2;
  const dx = toCx - fromCx;
  const dy = toCy - fromCy;
  const scaleX = clamp(toRect.width / Math.max(1, fromRect.width), 0.08, 0.4);
  const scaleY = clamp(toRect.height / Math.max(1, fromRect.height), 0.06, 0.35);
  const skew = clamp(dx / Math.max(1, fromRect.width) * 10, -10, 10);
  const origin = dx < 0 ? 'bottom left' : 'bottom right';
  return { dx, dy, scaleX, scaleY, skew, origin };
}

function buildGenieTransform(params){
  return `translate(${params.dx}px, ${params.dy}px) scale(${params.scaleX}, ${params.scaleY}) skewY(${params.skew}deg)`;
}

function cancelWindowGenie(winEl){
  if(winEl && typeof winEl._genieCancel === 'function'){
    winEl._genieCancel(true);
  }
}

function runWindowGenieTransition(winEl, opts = {}){
  if(!winEl) return Promise.resolve();
  cancelWindowGenie(winEl);
  const duration = opts.duration || TASKBAR_GENIE.duration;
  const easing = opts.easing || TASKBAR_GENIE.easing;
  return new Promise(resolve => {
    let done = false;
    const finish = ()=>{
      if(done) return;
      done = true;
      winEl.removeEventListener('transitionend', onEnd);
      if(winEl._genieTimer){
        clearTimeout(winEl._genieTimer);
        winEl._genieTimer = null;
      }
      winEl._genieCancel = null;
      winEl.style.transition = '';
      winEl.style.transform = '';
      winEl.style.transformOrigin = '';
      winEl.style.opacity = '';
      winEl.style.pointerEvents = '';
      winEl.style.willChange = '';
      winEl.classList.remove('genie-animating');
      if(typeof opts.onDone === 'function') opts.onDone();
      resolve();
    };
    const onEnd = (e)=>{
      if(e && e.target !== winEl) return;
      finish();
    };
    winEl._genieCancel = finish;
    winEl.addEventListener('transitionend', onEnd);
    winEl._genieTimer = setTimeout(finish, duration + 80);

    winEl.classList.add('genie-animating');
    winEl.style.pointerEvents = 'none';
    winEl.style.willChange = 'transform, opacity';
    winEl.style.transformOrigin = opts.origin || 'bottom left';
    winEl.style.transition = 'none';
    if(opts.from) winEl.style.transform = opts.from;
    if(typeof opts.fromOpacity === 'number') winEl.style.opacity = String(opts.fromOpacity);
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        winEl.style.transition = `transform ${duration}ms ${easing}, opacity ${duration}ms ${easing}`;
        if(opts.to) winEl.style.transform = opts.to;
        if(typeof opts.toOpacity === 'number') winEl.style.opacity = String(opts.toOpacity);
      });
    });
  });
}

function animateWindowToTaskbar(winEl, appId){
  if(shouldReduceMotion()) return Promise.resolve();
  const fromRect = winEl.getBoundingClientRect();
  const targetRect = getTaskbarButtonRect(appId);
  const params = getGenieParams(fromRect, targetRect);
  const transform = buildGenieTransform(params);
  const duration = state.isMobile
    ? Math.round(TASKBAR_MINIMIZE_GENIE.duration * 0.9)
    : TASKBAR_MINIMIZE_GENIE.duration;
  return runWindowGenieTransition(winEl, {
    from: 'translate(0px, 0px) scale(1) skewY(0deg)',
    to: transform,
    fromOpacity: 1,
    toOpacity: 0.15,
    origin: params.origin,
    duration,
    easing: TASKBAR_MINIMIZE_GENIE.easing,
  });
}

function animateWindowFromTaskbar(winEl, appId){
  if(shouldReduceMotion()) return Promise.resolve();
  const fromRect = winEl.getBoundingClientRect();
  const targetRect = getTaskbarButtonRect(appId);
  const params = getGenieParams(fromRect, targetRect);
  const transform = buildGenieTransform(params);
  return runWindowGenieTransition(winEl, {
    from: transform,
    to: 'translate(0px, 0px) scale(1) skewY(0deg)',
    fromOpacity: 0.15,
    toOpacity: 1,
    origin: params.origin,
  });
}

function animateWindowRectTransition(winEl, fromRect, toRect, opts = {}){
  if(shouldReduceMotion() || !fromRect || !toRect) return Promise.resolve();
  if(!toRect.width || !toRect.height) return Promise.resolve();
  const dx = fromRect.left - toRect.left;
  const dy = fromRect.top - toRect.top;
  const scaleX = fromRect.width / toRect.width;
  const scaleY = fromRect.height / toRect.height;
  if(!Number.isFinite(scaleX) || !Number.isFinite(scaleY)) return Promise.resolve();
  const skew = clamp(dx / Math.max(1, toRect.width) * 6, -6, 6);
  const transform = `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY}) skewY(${skew}deg)`;
  return runWindowGenieTransition(winEl, {
    from: transform,
    to: 'translate(0px, 0px) scale(1) skewY(0deg)',
    fromOpacity: 0.96,
    toOpacity: 1,
    origin: 'top left',
    duration: opts.duration || TASKBAR_GENIE.duration,
  });
}

// ---------------------------------------------------------------------
// Genie animation helpers for BlissOS minimise/restore
// These functions implement Mac-like "genie" animations to send windows
// into the BlissOS dock and back. They are only invoked when the
// current theme is BlissOS.

function getDockItemEl(appId){
  return document.querySelector(`#blissosDock [data-dock-win-id="${appId}"]`);
}

const DEFAULT_DOCK_ORDER = ['seeker','music','clothes','videos','art','poetry','mediaplayer','diev','settings','trash'];
const LEGACY_DEFAULT_DOCK_ORDER = DEFAULT_DOCK_ORDER.slice();

function isTrashDockItem(item){
  return !!item && (item.type === 'trash' || (item.type === 'app' && item.refId === 'trash'));
}

function isSeekerDockItem(item){
  return !!item && item.type === 'app' && item.refId === 'seeker';
}

function isDockItemLocked(item){
  return !!item && (
    isTrashDockItem(item) ||
    isSeekerDockItem(item) ||
    item.nonRemovable === true ||
    item.nonReorderable === true ||
    item.pinned === 'left' ||
    item.pinned === 'right'
  );
}

function getDockMinInsertIndex(items){
  const list = Array.isArray(items) ? items : [];
  return (list.length > 0 && isSeekerDockItem(list[0])) ? 1 : 0;
}

function createSeekerDockItem(){
  return {
    id: getDockItemKey('app', 'seeker'),
    type: 'app',
    refId: 'seeker',
    pinned: 'left',
    nonRemovable: true,
    nonReorderable: true,
    iconPath: getDockItemIconPath('app', 'seeker'),
  };
}

function createTrashDockItem(){
  return {
    id: getDockItemKey('trash', 'trash'),
    type: 'trash',
    refId: 'trash',
    pinned: 'right',
    nonRemovable: true,
    nonReorderable: true,
    iconPath: getDockItemIconPath('trash', 'trash'),
  };
}

function ensureTrashDockItem(items){
  const source = Array.isArray(items) ? items : [];
  const list = source.filter(it => !isTrashDockItem(it) && !isSeekerDockItem(it));
  let seeker = source.find(isSeekerDockItem);
  if(getAppById('seeker')){
    if(!seeker) seeker = createSeekerDockItem();
    seeker = {
      ...seeker,
      id: getDockItemKey('app', 'seeker'),
      type: 'app',
      refId: 'seeker',
      pinned: 'left',
      nonRemovable: true,
      nonReorderable: true,
      iconPath: getDockItemIconPath('app', 'seeker'),
    };
    list.unshift(seeker);
  }
  let trash = source.find(isTrashDockItem);
  if(!trash) trash = createTrashDockItem();
  trash = {
    ...trash,
    id: trash.id || getDockItemKey('trash', 'trash'),
    type: 'trash',
    refId: 'trash',
    pinned: 'right',
    nonRemovable: true,
    nonReorderable: true,
    iconPath: getDockItemIconPath('trash', 'trash'),
  };
  return list.concat(trash);
}

function getDefaultDockItems(){
  const locale = state.lang === 'pt' ? 'pt-BR' : 'en';
  const appIds = APPS
    .filter(app => app.showOnDesktop !== false && isAppAvailableInCurrentTheme(app) && app.id !== 'seeker' && app.id !== 'trash')
    .slice()
    .sort((a, b)=>getIconLabel(a).localeCompare(getIconLabel(b), locale, { sensitivity:'base', numeric:true }) || a.id.localeCompare(b.id))
    .map(app => app.id);
  const base = appIds.map(id => ({
      id: getDockItemKey('app', id),
      type: 'app',
      refId: id,
      iconPath: getDockItemIconPath('app', id),
    }));
  return ensureTrashDockItem(base);
}

function isLegacyDefaultDockItems(items){
  if(!Array.isArray(items)) return false;
  const expected = LEGACY_DEFAULT_DOCK_ORDER
    .filter(id => id === 'trash' || !!getAppById(id))
    .map(id => id === 'trash' ? 'trash:trash' : `app:${id}`);
  const actual = items
    .filter(item => item && item.refId)
    .map(item => item.type === 'trash' || item.refId === 'trash' ? 'trash:trash' : `${item.type}:${item.refId}`);
  return actual.length === expected.length && actual.every((key, index)=>key === expected[index]);
}

function getDockWindowIdForItem(item){
  if(!item) return '';
  if(isTrashDockItem(item)) return 'seeker';
  if(item.type === 'folder') return 'seeker';
  if(item.type === 'txt') return getTxtWindowId(item.refId);
  return item.refId || '';
}

function getDockItemKey(type, refId){
  return `${type}:${refId}`;
}

function getDockItemIconPath(type, refId){
  if(type === 'trash' || refId === 'trash') return getTrashIconFile();
  if(type === 'folder') return getFolderIconPath();
  if(type === 'txt') return getTxtIconPath();
  const app = getAppById(refId);
  if(!app || !app.iconFile) return '';
  const iconFile = typeof app.iconFile === 'function' ? app.iconFile() : app.iconFile;
  return getIconFor(iconFile, state.settings.theme);
}

function getDockItemLabel(item){
  if(!item) return '';
  if(isTrashDockItem(item)){
    const app = getAppById('trash');
    return app ? getIconLabel(app) : 'Trash';
  }
  if(item.type === 'folder' || item.type === 'txt'){
    const fsItem = getFsItem(item.refId);
    return fsItem ? getFsItemLabel(fsItem) : '';
  }
  const app = getAppById(item.refId);
  return app ? getIconLabel(app) : item.refId;
}

function getDockItemIconHtml(item, size = 28){
  if(!item) return iconSVG('file', state.settings.theme);
  if(isTrashDockItem(item)){
    const label = getDockItemLabel(item);
    const src = getTrashIconFile();
    const fallback = isBlissOS() ? getBlissOSFallbackPath(src) : '';
    const fbAttr = fallback ? ` data-fallback-src="${fallback}"` : '';
    return `<img class="pixel" src="${src}"${fbAttr} width="${size}" height="${size}" alt="${label}" style="display:block;" />`;
  }
  if(item.type === 'folder' || item.type === 'txt'){
    const fsItem = getFsItem(item.refId);
    const label = getDockItemLabel(item);
    return fsItem ? getFsIconHtml(fsItem, label, size) : iconSVG('file', state.settings.theme);
  }
  const app = getAppById(item.refId);
  if(!app) return iconSVG('file', state.settings.theme);
  const label = getDockItemLabel(item);
  return getThemedIconHtml(app, label, size);
}

function normalizeDockItems(items){
  const source = Array.isArray(items) ? items : [];
  const out = [];
  const seen = new Set();
  let trash = null;
  source.forEach(raw => {
    if(!raw || !raw.type || !raw.refId) return;
    const type = raw.type === 'trash' ? 'trash' : raw.type;
    const refId = raw.refId || '';
    if(type === 'trash' || refId === 'trash'){
      if(trash) return;
      trash = createTrashDockItem();
      return;
    }
    const key = getDockItemKey(type, refId);
    if(seen.has(key)) return;
    // Keep an unavailable app pin in storage; only the Dock projection hides it.
    if((type === 'folder' || type === 'txt')){
      const fsItem = getFsItem(refId);
      if(!fsItem || fsItem.type !== type || state.trash.has(refId)) return;
    }
    seen.add(key);
    out.push({
      id: raw.id || key,
      type,
      refId,
      iconPath: getDockItemIconPath(type, refId),
    });
  });
  return ensureTrashDockItem(trash ? out.concat(trash) : out);
}

function isDockItemAvailable(item){
  return item?.type !== 'app' || !!getAppById(item.refId);
}

function getDockStoredInsertIndex(items, visibleIndex){
  let visible = 0;
  for(let index = 0; index < items.length; index++){
    if(!isDockItemAvailable(items[index])) continue;
    if(visible === visibleIndex) return index;
    visible += 1;
  }
  return items.length;
}

function isDockableItem(type, refId){
  if(type === 'trash' || refId === 'trash') return true;
  if(type === 'folder' || type === 'txt') return true;
  if(type === 'app') return !!getAppById(refId);
  return false;
}

function isDockItemPresent(type, refId){
  const key = getDockItemKey(type === 'trash' || refId === 'trash' ? 'trash' : type, refId === 'trash' ? 'trash' : refId);
  return (state.dockItems || []).some(item => (item.id || getDockItemKey(item.type, item.refId)) === key);
}

function getDockItemsWithoutTrash(){
  return (state.dockItems || []).filter(item => !isTrashDockItem(item));
}

function isMobileDock(){
  return !!state.isMobile;
}

function addDockItem(type, refId){
  const targetType = (type === 'trash' || refId === 'trash') ? 'trash' : type;
  const targetRef = (refId === 'trash') ? 'trash' : refId;
  if(!isDockableItem(targetType, targetRef)) return false;
  if(!Array.isArray(state.dockItems)) state.dockItems = [];
  if(isDockItemPresent(targetType, targetRef)) return false;
  if(targetType === 'trash'){
    state.dockItems = ensureTrashDockItem(state.dockItems);
  } else {
    const normal = getDockItemsWithoutTrash();
    const item = {
      id: getDockItemKey(targetType, targetRef),
      type: targetType,
      refId: targetRef,
      iconPath: getDockItemIconPath(targetType, targetRef),
    };
    normal.push(item);
    state.dockItems = ensureTrashDockItem(normal);
  }
  saveDockItems();
  renderBlissOSDock();
  return true;
}

function removeDockItem(type, refId){
  if(type === 'app' && refId === 'seeker') return false;
  if(type === 'trash' || refId === 'trash') return false;
  const key = getDockItemKey(type, refId);
  const before = state.dockItems.length;
  state.dockItems = state.dockItems.filter(item => (item.id || getDockItemKey(item.type, item.refId)) !== key);
  if(state.dockItems.length !== before){
    state.dockItems = ensureTrashDockItem(state.dockItems);
    saveDockItems();
    renderBlissOSDock();
    return true;
  }
  return false;
}

function getDockInnerEl(){
  const dock = $('#blissosDock');
  return dock ? dock.querySelector('.blissos-dock-inner') : null;
}

function getDockMidEl(){
  const inner = getDockInnerEl();
  return inner ? inner.querySelector('.blissos-dock-mid') : null;
}

function isPointInRect(x, y, rect){
  if(!rect) return false;
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

let dockDropPreviewEl = null;

function setDockDropHighlight(active){
  const inner = getDockInnerEl();
  if(!inner) return;
  inner.classList.toggle('dock-drop-active', !!active);
}

function getDockDropPreviewItems(mid = getDockMidEl()){
  if(!mid) return [];
  return Array.from(mid.querySelectorAll('.blissos-dock-item'))
    .filter(el =>
      el.dataset.dockType !== 'trash' &&
      el.dataset.dockType !== 'launchpad' &&
      !el.classList.contains('dock-dragging') &&
      !el.classList.contains('dock-removing') &&
      !el.classList.contains('dock-preview-slot')
    );
}

const dockDropLayoutMotions = new WeakMap();

function captureDockItemRects(items){
  return new Map(items.map(el => [el, el.getBoundingClientRect()]));
}

function cancelDockItemLayoutMotion(el){
  const motion = dockDropLayoutMotions.get(el);
  if(!motion) return;
  if(motion.frame) cancelAnimationFrame(motion.frame);
  el.removeEventListener('transitionend', motion.onTransitionEnd);
  el.style.transition = 'none';
  el.style.left = motion.originalLeft;
  el.style.top = motion.originalTop;
  el.getBoundingClientRect();
  el.style.transition = motion.originalTransition;
  dockDropLayoutMotions.delete(el);
}

function animateDockItemLayout(items, beforeRects){
  if(!items.length || typeof window === 'undefined') return;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slideDuration = reduceMotion ? 160 : 320;

  items.forEach(el => {
    cancelDockItemLayoutMotion(el);
    const before = beforeRects.get(el);
    if(!before) return;

    const after = el.getBoundingClientRect();
    const dx = before.left - after.left;
    const dy = before.top - after.top;
    if(Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

    const motion = {
      frame: 0,
      originalLeft: el.style.left,
      originalTop: el.style.top,
      originalTransition: el.style.transition,
      onTransitionEnd: null,
    };
    const computedTransition = getComputedStyle(el).transition;
    el.style.transition = 'none';
    el.style.left = `${dx}px`;
    el.style.top = `${dy}px`;
    el.getBoundingClientRect();

    const finishMotion = (event)=>{
      if(event && (event.target !== el || (event.propertyName !== 'left' && event.propertyName !== 'top'))) return;
      if(dockDropLayoutMotions.get(el) !== motion) return;
      el.removeEventListener('transitionend', motion.onTransitionEnd);
      el.style.transition = motion.originalTransition;
      el.style.left = motion.originalLeft;
      el.style.top = motion.originalTop;
      dockDropLayoutMotions.delete(el);
    };
    motion.onTransitionEnd = finishMotion;
    dockDropLayoutMotions.set(el, motion);
    el.addEventListener('transitionend', motion.onTransitionEnd);
    motion.frame = requestAnimationFrame(()=>{
      if(dockDropLayoutMotions.get(el) !== motion) return;
      const slideTransition = `left ${slideDuration}ms cubic-bezier(.22,.68,.2,1), top ${slideDuration}ms cubic-bezier(.22,.68,.2,1)`;
      el.style.transition = computedTransition && computedTransition !== 'all 0s ease 0s'
        ? `${computedTransition}, ${slideTransition}`
        : slideTransition;
      el.style.left = motion.originalLeft || '0px';
      el.style.top = motion.originalTop || '0px';
    });
  });
}

function clearDockDropPreview(){
  const inner = getDockInnerEl();
  const mid = getDockMidEl();
  const hadPreview = !!dockDropPreviewEl || !!(inner && inner.classList.contains('dock-drop-preview'));
  const items = hadPreview ? getDockDropPreviewItems(mid) : [];
  const beforeRects = captureDockItemRects(items);
  if(dockDropPreviewEl && dockDropPreviewEl.parentNode) dockDropPreviewEl.remove();
  if(dockDropPreviewEl){
    dockDropPreviewEl.style.removeProperty('width');
    dockDropPreviewEl.style.removeProperty('min-width');
    dockDropPreviewEl.style.removeProperty('flex');
    dockDropPreviewEl.style.removeProperty('height');
  }
  dockDropPreviewEl = null;
  if(inner) inner.classList.remove('dock-drop-preview');
  if(hadPreview) animateDockItemLayout(items, beforeRects);
}

function setDockDropPreview(index, slotSize = null, beforeRectsOverride = null){
  const inner = getDockInnerEl();
  const mid = getDockMidEl();
  if(!inner || !mid) return;
  const items = getDockDropPreviewItems(mid);
  const insertAt = clamp(index, 0, items.length);
  const nextItem = items[insertAt] || null;
  if(!dockDropPreviewEl){
    dockDropPreviewEl = document.createElement('span');
    dockDropPreviewEl.className = 'blissos-dock-item dock-preview-slot';
    dockDropPreviewEl.setAttribute('aria-hidden', 'true');
  }
  if(slotSize && Number.isFinite(slotSize.width) && slotSize.width > 0){
    dockDropPreviewEl.style.width = `${slotSize.width}px`;
    dockDropPreviewEl.style.minWidth = `${slotSize.width}px`;
    dockDropPreviewEl.style.flex = `0 0 ${slotSize.width}px`;
    if(Number.isFinite(slotSize.height) && slotSize.height > 0){
      dockDropPreviewEl.style.height = `${slotSize.height}px`;
    }
  } else {
    dockDropPreviewEl.style.removeProperty('width');
    dockDropPreviewEl.style.removeProperty('min-width');
    dockDropPreviewEl.style.removeProperty('flex');
    dockDropPreviewEl.style.removeProperty('height');
  }
  const alreadyInPosition = dockDropPreviewEl.parentNode === mid && (
    nextItem ? dockDropPreviewEl.nextElementSibling === nextItem : dockDropPreviewEl === mid.lastElementChild
  );
  if(alreadyInPosition && inner.classList.contains('dock-drop-preview')) return;

  const beforeRects = beforeRectsOverride || captureDockItemRects(items);
  if(!alreadyInPosition){
    if(nextItem) mid.insertBefore(dockDropPreviewEl, nextItem);
    else mid.appendChild(dockDropPreviewEl);
  }
  inner.classList.add('dock-drop-preview');
  animateDockItemLayout(items, beforeRects);
}

function getDockItemStableRect(el){
  const rect = el.getBoundingClientRect();
  const motion = dockDropLayoutMotions.get(el);
  if(!motion) return rect;
  const style = getComputedStyle(el);
  const currentLeft = Number.parseFloat(style.left);
  const currentTop = Number.parseFloat(style.top);
  const originalLeft = Number.parseFloat(motion.originalLeft) || 0;
  const originalTop = Number.parseFloat(motion.originalTop) || 0;
  const scaleX = el.offsetWidth ? rect.width / el.offsetWidth : 1;
  const scaleY = el.offsetHeight ? rect.height / el.offsetHeight : 1;
  const offsetX = ((Number.isFinite(currentLeft) ? currentLeft : 0) - originalLeft) * scaleX;
  const offsetY = ((Number.isFinite(currentTop) ? currentTop : 0) - originalTop) * scaleY;
  return {
    left:rect.left - offsetX,
    width:rect.width,
  };
}

function getDockInsertIndexFromClientX(clientX, excludeEl, currentIndex = null){
  const mid = getDockMidEl();
  if(!mid) return 0;
  const items = Array.from(mid.querySelectorAll('.blissos-dock-item'))
    .filter(el =>
      el !== excludeEl &&
      el.dataset.dockType !== 'trash' &&
      el.dataset.dockType !== 'launchpad' &&
      !el.classList.contains('dock-preview-slot') &&
      !el.classList.contains('dock-dragging') &&
      !el.classList.contains('dock-removing')
    );
  const minInsertIndex = getDockMinInsertIndex(items.map(el => ({ type: el.dataset.dockType, refId: el.dataset.refId })));
  let insertAt = items.length;
  for(let i = 0; i < items.length; i++){
    const rect = getDockItemStableRect(items[i]);
    if(clientX < rect.left + rect.width / 2){
      insertAt = i;
      break;
    }
  }
  insertAt = clamp(insertAt, minInsertIndex, items.length);

  const hysteresis = 8;
  if(Number.isInteger(currentIndex) && currentIndex >= minInsertIndex && currentIndex <= items.length && insertAt !== currentIndex){
    if(insertAt > currentIndex && currentIndex < items.length){
      const boundary = getDockItemStableRect(items[currentIndex]);
      if(clientX < boundary.left + boundary.width / 2 + hysteresis) return currentIndex;
    } else if(insertAt < currentIndex && currentIndex > minInsertIndex){
      const boundary = getDockItemStableRect(items[currentIndex - 1]);
      if(clientX > boundary.left + boundary.width / 2 - hysteresis) return currentIndex;
    }
  }
  return insertAt;
}

function getDockDropTargetAt(x, y){
  if(!isBlissOS()) return null;
  const inner = getDockInnerEl();
  if(!inner) return null;
  const rect = inner.getBoundingClientRect();
  if(!isPointInRect(x, y, rect)) return null;
  const index = getDockInsertIndexFromClientX(x, null);
  return { index, inner };
}

function isOverDockTrashAt(x, y){
  if(!isBlissOS()) return false;
  const trashItem = document.querySelector('.blissos-dock-item[data-dock-type="trash"]');
  return !!(trashItem && isPointInRect(x, y, trashItem.getBoundingClientRect()));
}

function addDockItemsAt(entries, index){
  if(!Array.isArray(entries) || entries.length === 0) return false;
  let changed = false;
  let normal = getDockItemsWithoutTrash();
  const minInsertIndex = getDockMinInsertIndex(normal);
  let insertAt = getDockStoredInsertIndex(normal, clamp(index, minInsertIndex, normal.filter(isDockItemAvailable).length));
  entries.forEach(entry => {
    if(!entry) return;
    const type = entry.type === 'trash' || entry.refId === 'trash' ? 'trash' : entry.type;
    const refId = entry.refId === 'trash' ? 'trash' : entry.refId;
    if(type === 'trash'){
      if(!isDockItemPresent('trash', 'trash')){
        state.dockItems = ensureTrashDockItem(normal);
        changed = true;
      }
      return;
    }
    if(type === 'app' && refId === 'seeker') return;
    if(isDockItemPresent(type, refId)) return;
    if(!isDockableItem(type, refId)) return;
    const item = {
      id: getDockItemKey(type, refId),
      type,
      refId,
      iconPath: getDockItemIconPath(type, refId),
    };
    normal.splice(insertAt, 0, item);
    insertAt += 1;
    changed = true;
  });
  if(changed){
    clearDockDropPreview();
    setDockDropHighlight(false);
    state.dockItems = ensureTrashDockItem(normal);
    saveDockItems();
    renderBlissOSDock();
  }
  return changed;
}

function bindDockPressFeedback(btn){
  if(!btn || btn.dataset.dockPressFeedbackBound === '1') return;
  btn.dataset.dockPressFeedbackBound = '1';
  btn.querySelectorAll('img').forEach(image=>{ image.draggable = false; });
  btn.addEventListener('dragstart', event=>event.preventDefault());
  let activePointerId = null;
  const release = event=>{
    if(activePointerId === null) return;
    if(event && event.pointerId != null && event.pointerId !== activePointerId) return;
    btn.classList.remove('dock-pressed');
    activePointerId = null;
    document.removeEventListener('pointerup', release);
    document.removeEventListener('pointercancel', release);
    window.removeEventListener('blur', release);
  };
  btn.addEventListener('pointerdown', event=>{
    if(event.pointerType === 'mouse' && event.button !== 0) return;
    if(activePointerId !== null) release();
    activePointerId = event.pointerId;
    btn.classList.add('dock-pressed');
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
  });
}

function bindDockDrag(btn, item, midEl, innerEl){
  if(!btn || !midEl || !innerEl) return;
  let down = false;
  let dragging = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let targetIndex = -1;
  let ghostEl = null;
  let dragSlotSize = null;
  let originalInlineDisplay = '';
  let pressedButtonRect = null;
  let pressedIconRect = null;
  let pressedIconSource = null;

  const cleanup = ()=>{
    if(ghostEl && ghostEl.parentNode) ghostEl.remove();
    ghostEl = null;
    if(btn) btn.classList.remove('dock-dragging', 'dock-removing');
    if(btn) btn.style.display = originalInlineDisplay;
    originalInlineDisplay = '';
    pressedButtonRect = null;
    pressedIconRect = null;
    pressedIconSource = null;
    dragSlotSize = null;
    if(innerEl) innerEl.classList.remove('dock-reorder-active');
    resetLeopardDockMagnification(innerEl);
    clearDockDropPreview();
    setDockDropHighlight(false);
  };

  const updateGhostPos = (clientX, clientY)=>{
    if(!ghostEl) return;
    ghostEl.style.left = clientX + 'px';
    ghostEl.style.top = clientY + 'px';
  };

  const beginDrag = (e)=>{
    const visible = Array.from(midEl.querySelectorAll('.blissos-dock-item'))
      .filter(el => el.dataset.dockType !== 'trash' && el.dataset.dockType !== 'launchpad' && !el.classList.contains('dock-preview-slot') && !el.classList.contains('dock-removing'));
    const currentIndex = visible.indexOf(btn);
    dragSlotSize = {
      width:Number(btn.dataset.dockBaseWidth) || Number.parseFloat(btn.style.width) || 42,
      height:Number.parseFloat(btn.style.height) || 42,
    };
    const beforeRects = captureDockItemRects(visible.filter(el => el !== btn));
    targetIndex = currentIndex >= 0 ? currentIndex : getDockInsertIndexFromClientX(e.clientX, btn);
    dragging = true;
    btn.classList.add('dock-dragging');
    originalInlineDisplay = btn.style.display;
    btn.style.display = 'none';
    innerEl.classList.add('dock-reorder-active');
    resetLeopardDockMagnification(innerEl);
    btn.dataset.dragged = '1';
    setDockDropPreview(targetIndex, dragSlotSize, beforeRects);
    setDockDropHighlight(true);

    const aquaDock = document.body.matches('[data-theme="blissos"][data-blissos-style="aqua"]');
    if(aquaDock && pressedIconSource && pressedIconRect){
      ghostEl = document.createElement('div');
      ghostEl.className = 'blissos-dock-item dock-drag-ghost aqua-dock-drag-ghost is-held';
      ghostEl.style.width = `${pressedIconRect.width}px`;
      ghostEl.style.height = `${pressedIconRect.height}px`;
      const iconClone = pressedIconSource.cloneNode(true);
      iconClone.removeAttribute('width');
      iconClone.removeAttribute('height');
      iconClone.draggable = false;
      iconClone.style.setProperty('width', '100%', 'important');
      iconClone.style.setProperty('height', '100%', 'important');
      iconClone.style.setProperty('max-width', '100%', 'important');
      iconClone.style.setProperty('max-height', '100%', 'important');
      iconClone.style.setProperty('object-fit', 'contain', 'important');
      ghostEl.appendChild(iconClone);
    } else {
      const rect = pressedButtonRect || btn.getBoundingClientRect();
      ghostEl = btn.cloneNode(true);
      ghostEl.classList.add('dock-drag-ghost');
      ghostEl.classList.remove('dock-dragging', 'dock-removing', 'open', 'minimized', 'dock-pressed');
      ghostEl.style.width = rect.width + 'px';
      ghostEl.style.height = rect.height + 'px';
    }
    document.body.appendChild(ghostEl);
    updateGhostPos(e.clientX, e.clientY);
  };

  const onPointerMove = (e)=>{
    if(!down || (pointerId !== null && e.pointerId !== pointerId)) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if(!dragging && (Math.abs(dx) + Math.abs(dy)) > 4){
      beginDrag(e);
    }
    if(!dragging) return;
    updateGhostPos(e.clientX, e.clientY);
    const inDock = isPointInRect(e.clientX, e.clientY, innerEl.getBoundingClientRect());
    if(inDock){
      btn.classList.remove('dock-removing');
      targetIndex = getDockInsertIndexFromClientX(e.clientX, btn, targetIndex);
      setDockDropPreview(targetIndex, dragSlotSize);
      setDockDropHighlight(true);
    } else {
      targetIndex = -1;
      btn.classList.add('dock-removing');
      clearDockDropPreview();
      setDockDropHighlight(false);
    }
    e.preventDefault();
  };

  const onPointerUp = (e)=>{
    if(!down || (pointerId !== null && e.pointerId !== pointerId)) return;
    down = false;
    try{ btn.releasePointerCapture(pointerId); } catch {}
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('pointercancel', onPointerUp);
    if(!dragging){
      cleanup();
      pointerId = null;
      return;
    }
    const dockRect = innerEl.getBoundingClientRect();
    const inDock = isPointInRect(e.clientX, e.clientY, dockRect);
    if(!inDock){
      cleanup();
      removeDockItem(item.type, item.refId);
      pointerId = null;
      return;
    }
    const key = getDockItemKey(item.type, item.refId);
    const normal = getDockItemsWithoutTrash();
    const minInsertIndex = getDockMinInsertIndex(normal);
    const fromIndex = normal.findIndex(it => (it.id || getDockItemKey(it.type, it.refId)) === key);
    if(fromIndex !== -1){
      const moved = normal.splice(fromIndex, 1)[0];
      const dropIndex = targetIndex >= 0 ? targetIndex : getDockInsertIndexFromClientX(e.clientX, btn);
      const insertAt = getDockStoredInsertIndex(normal, clamp(dropIndex, minInsertIndex, normal.filter(isDockItemAvailable).length));
      normal.splice(insertAt, 0, moved);
      state.dockItems = ensureTrashDockItem(normal);
      saveDockItems();
      cleanup();
      renderBlissOSDock();
    } else {
      cleanup();
    }
    pointerId = null;
  };

  btn.addEventListener('pointerdown', (e)=>{
    if(e.pointerType === 'mouse' && e.button !== 0) return;
    if(isDockItemLocked(item)) return;
    down = true;
    dragging = false;
    pointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    targetIndex = -1;
    pressedButtonRect = btn.getBoundingClientRect();
    const dockIcon = btn.querySelector('.dock-icon');
    if(dockIcon && document.body.matches('[data-theme="blissos"][data-blissos-style="aqua"]')){
      const dock = $('#blissosDock');
      const dockStyle = dock ? getComputedStyle(dock) : null;
      let dockScale = Number.parseFloat(dockStyle?.getPropertyValue('--blissos-dock-scale')) || 1;
      try{
        if(dockStyle){
          const matrix = new DOMMatrixReadOnly(dockStyle.transform);
          const transformedScale = Math.hypot(matrix.a, matrix.b);
          if(Number.isFinite(transformedScale) && transformedScale > 0) dockScale = transformedScale;
        }
      }catch(_){ }
      const baseIconSize = Number(btn.dataset.dockBaseIconSize) || 50;
      pressedIconRect = { width:baseIconSize * dockScale, height:baseIconSize * dockScale };
    } else {
      pressedIconRect = dockIcon ? dockIcon.getBoundingClientRect() : null;
    }
    const sourceIcon = dockIcon && dockIcon.querySelector('img, svg');
    pressedIconSource = sourceIcon ? sourceIcon.cloneNode(true) : null;
    try{ btn.setPointerCapture(pointerId); } catch {}
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerUp);
  });
}

const GENIE_CURVE_STEPS = 20;

function sampleGenieLine(start, end, steps = GENIE_CURVE_STEPS){
  return Array.from({ length:steps + 1 }, (_, index)=>{
    const t = index / steps;
    return {
      x:start.x + (end.x - start.x) * t,
      y:start.y + (end.y - start.y) * t,
    };
  });
}

function sampleGenieBezier(p0, p1, p2, p3, steps = GENIE_CURVE_STEPS){
  return Array.from({ length:steps + 1 }, (_, index)=>{
    const t = index / steps;
    const inverse = 1 - t;
    const inverse2 = inverse * inverse;
    const t2 = t * t;
    return {
      x:(inverse2 * inverse * p0.x) + (3 * inverse2 * t * p1.x) + (3 * inverse * t2 * p2.x) + (t2 * t * p3.x),
      y:(inverse2 * inverse * p0.y) + (3 * inverse2 * t * p1.y) + (3 * inverse * t2 * p2.y) + (t2 * t * p3.y),
    };
  });
}

function genieShapeToPolygon(shape){
  const topLeft = { x:shape.topLeft, y:0 };
  const topRight = { x:shape.topRight, y:0 };
  const bottomRight = { x:shape.bottomRight, y:1 };
  const bottomLeft = { x:shape.bottomLeft, y:1 };
  const points = [
    ...sampleGenieLine(topLeft, topRight),
    ...sampleGenieBezier(topRight, shape.rightControl1, shape.rightControl2, bottomRight).slice(1),
    ...sampleGenieLine(bottomRight, bottomLeft).slice(1),
    ...sampleGenieBezier(bottomLeft, shape.leftControl1, shape.leftControl2, topLeft).slice(1),
  ];
  return `polygon(${points.map(point=>`${(point.x * 100).toFixed(2)}% ${(point.y * 100).toFixed(2)}%`).join(',')})`;
}

function animateGenie(ghost, fromRect, toRect, opts = {}){
  const toCx = toRect.left + toRect.width / 2;
  const toCy = toRect.top + toRect.height / 2;
  const fromCx = fromRect.left + fromRect.width / 2;
  const fromCy = fromRect.top + fromRect.height / 2;
  const dx = toCx - fromCx;
  const dy = toCy - fromCy;
  const duration = opts.duration || 900;
  const easing = opts.easing || 'cubic-bezier(0.18, 0.72, 0.18, 1)';
  const reverse = opts.direction === 'reverse';

  // Bézier-sampled curves keep the same WAAPI polygon workflow while making
  // the taper read as a continuous, liquid shape rather than angular edges.
  const shapes = [
    {
      topLeft:0, topRight:1, bottomRight:1, bottomLeft:0,
      rightControl1:{ x:1, y:0.32 }, rightControl2:{ x:1, y:0.68 },
      leftControl1:{ x:0, y:0.68 }, leftControl2:{ x:0, y:0.32 },
    },
    {
      topLeft:0, topRight:1, bottomRight:0.60, bottomLeft:0.40,
      rightControl1:{ x:0.98, y:0.28 }, rightControl2:{ x:0.84, y:0.72 },
      leftControl1:{ x:0.16, y:0.72 }, leftControl2:{ x:0.02, y:0.28 },
    },
    {
      topLeft:0.08, topRight:0.92, bottomRight:0.56, bottomLeft:0.44,
      rightControl1:{ x:0.86, y:0.24 }, rightControl2:{ x:0.68, y:0.72 },
      leftControl1:{ x:0.32, y:0.72 }, leftControl2:{ x:0.14, y:0.24 },
    },
    {
      topLeft:0.47, topRight:0.53, bottomRight:0.54, bottomLeft:0.46,
      rightControl1:{ x:0.53, y:0.25 }, rightControl2:{ x:0.53, y:0.72 },
      leftControl1:{ x:0.47, y:0.72 }, leftControl2:{ x:0.47, y:0.25 },
    },
  ].map(genieShapeToPolygon);
  const scales = [1, 0.84, 0.55, 0.12];
  const offsets = [0, 0.18, 0.56, 1];
  const keyframes = shapes.map((clipPath, index) => {
    const p = offsets[index];
    const scale = scales[index];
    return {
      transform: `translate(${dx * p}px, ${dy * p}px) scale(${scale})`,
      clipPath,
      opacity: 1 - p * 0.72,
      offset: p,
    };
  });
  if(reverse) keyframes.reverse().forEach(frame => { frame.offset = 1 - frame.offset; });
  return ghost.animate(keyframes, { duration, easing, fill: 'forwards' });
}

function cancelDockAnimation(appId){
  if(!state || !state.dockAnimations) return;
  const entry = state.dockAnimations.get(appId);
  if(!entry) return;
  try{ entry.anim.cancel(); } catch {}
  if(entry.ghost && entry.ghost.remove) entry.ghost.remove();
  state.dockAnimations.delete(appId);
}

function minimizeToDock(appId){
  const w = state.windows.get(appId);
  if (!w) return;
  const el = document.getElementById(`win_${appId}`);
  if (!el) return;
  cancelDockAnimation(appId);
  // Record last rect for restore
  w.lastRect = { left: w.left, top: w.top, width: w.width, height: w.height };
  // The BlissOS/Aqua animation toggle is the user's explicit choice for this
  // shell, so it takes precedence over the browser's reduced-motion setting.
  const reduceMotion = !state.animations;
  // Mark minimized
  w.minimized = true;
  // Update active states
  if (state.activeWindowId === appId){
    state.activeWindowId = null;
    notifyGameRuntimeWindowFocusChange();
  }
  if (state.activeAppId === appId) state.activeAppId = 'bliss';
  renderTaskButtons();
  updateBlissOSActiveApp();
  const dockItem = getDockItemEl(appId);
  if (dockItem) dockItem.classList.add('minimized');
  if (reduceMotion) {
    el.classList.add('hidden');
    return;
  }
  const fromRect = el.getBoundingClientRect();
  let toRect;
  if (dockItem) {
    const iconRect = dockItem.getBoundingClientRect();
    toRect = {
      left: iconRect.left + (iconRect.width / 2) - (fromRect.width / 2),
      top: iconRect.top + (iconRect.height / 2) - (fromRect.height / 2),
      width: fromRect.width,
      height: fromRect.height
    };
  } else {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    toRect = {
      left: 10,
      top: vh - fromRect.height - 10,
      width: fromRect.width,
      height: fromRect.height
    };
  }
  const ghost = el.cloneNode(true);
  ghost.classList.add('dock-genie-ghost');
  ghost.style.left = fromRect.left + 'px';
  ghost.style.top = fromRect.top + 'px';
  ghost.style.width = fromRect.width + 'px';
  ghost.style.height = fromRect.height + 'px';
  ghost.style.opacity = '1';
  document.body.appendChild(ghost);
  el.classList.add('hidden');
  const anim = animateGenie(ghost, fromRect, toRect);
  state.dockAnimations.set(appId, { anim, ghost });
  anim.onfinish = () => {
    ghost.remove();
    state.dockAnimations.delete(appId);
  };
}

function restoreFromDock(appId){
  const w = state.windows.get(appId);
  if (!w) return;
  if (!w.minimized) {
    focusWindow(appId);
    return;
  }
  const el = document.getElementById(`win_${appId}`);
  if (!el) return;
  cancelDockAnimation(appId);
  const dockItem = getDockItemEl(appId);
  if (dockItem) dockItem.classList.remove('minimized');
  const last = applyViewportSafeWindowRect(appId, w, el, w.lastRect || getWindowRectFromState(w));
  if(!last) return;
  w.minimized = false;
  notifyGameRuntimeLifecycle(appId, 'restore');
  // Match minimize behavior: when the BlissOS/Aqua animations toggle is on,
  // always play the reverse Genie even if the OS requests reduced motion.
  const reduceMotion = !state.animations;
  el.classList.remove('hidden');
  if (reduceMotion) {
    if (state && state.hiddenApps) state.hiddenApps.delete(appId);
    focusWindow(appId);
    return;
  }
  const toRect = { left: w.left, top: w.top, width: w.width, height: w.height };
  if(!dockItem){
    if (state && state.hiddenApps) state.hiddenApps.delete(appId);
    focusWindow(appId);
    return;
  }
  const iconRect = dockItem.getBoundingClientRect();
  const dockCx = iconRect.left + iconRect.width / 2;
  const dockCy = iconRect.top + iconRect.height / 2;
  const dockTargetRect = { left:dockCx - iconRect.width / 2, top:dockCy - iconRect.height / 2, width:iconRect.width, height:iconRect.height };
  const ghost = el.cloneNode(true);
  ghost.classList.add('dock-genie-ghost');
  ghost.style.left = toRect.left + 'px';
  ghost.style.top = toRect.top + 'px';
  ghost.style.width = toRect.width + 'px';
  ghost.style.height = toRect.height + 'px';
  ghost.style.opacity = '0.9';
  ghost.style.transformOrigin = 'center center';
  document.body.appendChild(ghost);
  el.style.opacity = '0';
  const anim = animateGenie(ghost, toRect, dockTargetRect, { direction:'reverse', duration:900 });
  state.dockAnimations.set(appId, { anim, ghost });
  anim.onfinish = () => {
    ghost.remove();
    el.style.opacity = '';
    state.dockAnimations.delete(appId);
    if (state && state.hiddenApps) state.hiddenApps.delete(appId);
    focusWindow(appId);
  };
  anim.oncancel = () => {
    if(ghost.parentNode) ghost.remove();
    el.style.opacity = '';
    state.dockAnimations.delete(appId);
  };
}

function hideAppWindows(appId){
  const w = state.windows.get(appId);
  if(!w || w.minimized || w.shaded) return;
  state.hiddenApps.add(appId);
  minimizeApp(appId);
}

function hideOtherApps(activeAppId){
  state.windows.forEach((w, id)=>{
    if(id === activeAppId) return;
    if(!w.minimized && !w.shaded){
      state.hiddenApps.add(id);
      minimizeApp(id);
    }
  });
}

function showHiddenApps(){
  Array.from(state.hiddenApps).forEach(appId => {
    const w = state.windows.get(appId);
    if(!w || (!w.minimized && !w.shaded)){
      state.hiddenApps.delete(appId);
      return;
    }
    restoreWindow(appId);
  });
}

function renderBlissOSAppMenu(){
  const menu = $('#blissosAppMenuDrop');
  if(!menu) return;
  const activeId = getActiveAppId();
  const activeDisplay = getAppDisplay(activeId);
  const openApps = Array.from(state.windows.values())
    .sort((a,b)=>b.z - a.z)
    .map(w => w.id);
  if(!openApps.includes('bliss')) openApps.push('bliss');
  const uniqueApps = Array.from(new Set(openApps));
  const hideDisabled = activeId === 'bliss' || !state.windows.has(activeId);
  const hideOthersDisabled = uniqueApps.filter(id => id !== activeId && id !== 'bliss').length === 0;
  const showAllDisabled = state.hiddenApps.size === 0;
  const actionLabel = (key, fallback) => escapeHTML(typeof t === 'function' ? t(key) : fallback);
  const activeLabel = escapeHTML(activeDisplay.label);

  const actionHtml = `
    <button class="menu-item ${hideDisabled ? 'disabled' : ''}" role="menuitem" type="button" data-blissos-appmenu-action="hide-app" ${hideDisabled ? 'disabled' : ''}>
      <span class="menu-check" aria-hidden="true"></span>
      <span class="menu-icon" aria-hidden="true"></span>
      <span class="menu-label">${actionLabel('blissos.appmenu.hide', 'Hide')} ${activeLabel}</span>
    </button>
    <button class="menu-item ${hideOthersDisabled ? 'disabled' : ''}" role="menuitem" type="button" data-blissos-appmenu-action="hide-others" ${hideOthersDisabled ? 'disabled' : ''}>
      <span class="menu-check" aria-hidden="true"></span>
      <span class="menu-icon" aria-hidden="true"></span>
      <span class="menu-label">${actionLabel('blissos.appmenu.hideOthers', 'Hide Others')}</span>
    </button>
    <button class="menu-item ${showAllDisabled ? 'disabled' : ''}" role="menuitem" type="button" data-blissos-appmenu-action="show-all" ${showAllDisabled ? 'disabled' : ''}>
      <span class="menu-check" aria-hidden="true"></span>
      <span class="menu-icon" aria-hidden="true"></span>
      <span class="menu-label">${actionLabel('blissos.appmenu.showAll', 'Show All')}</span>
    </button>
  `;

  const appItems = uniqueApps.map(appId => {
    const { label, iconHtml } = getAppDisplay(appId);
    const active = appId === activeId;
    const check = active ? '✓' : '';
    return `
      <button class="menu-item ${active ? 'is-active' : ''}" role="menuitemradio" aria-checked="${active}" ${active ? 'aria-current="true"' : ''} type="button" data-blissos-appmenu-app="${escapeHTML(appId)}">
        <span class="menu-check" aria-hidden="true">${check}</span>
        <span class="menu-icon" aria-hidden="true">${iconHtml}</span>
        <span class="menu-label">${escapeHTML(label)}</span>
      </button>
    `;
  }).join('');

  menu.innerHTML = `
    ${actionHtml}
    <div class="menu-sep" role="separator"></div>
    ${appItems}
  `;
}

function isPlatinumSystemMenu(){
  return document.body.matches('[data-theme="blissos"][data-blissos-style="classic"]');
}

function clearPlatinumSystemMenuPosition(menu, returnToDesktop = false){
  if(!menu?.hasAttribute('data-platinum-positioned')) return;
  menu.removeAttribute('data-platinum-positioned');
  for(const property of ['left', 'right', 'top', 'min-width', 'max-width', 'max-height', 'overflow-y']){
    menu.style.removeProperty(property);
  }
  if(returnToDesktop) $('#desktop').appendChild(menu);
}

function positionPlatinumSystemMenu(menu, anchor, placement = 'left'){
  const bar = $('#blissosMenubar');
  if(!menu || !anchor || !bar?.getClientRects().length || !menu.getClientRects().length) return;

  const submenu = placement === 'submenu';
  if(submenu){
    // Use the viewport even when the parent list is scrollable.
    menu.style.position = 'fixed';
  } else {
    // The CRT effect can turn #app into a clipped fixed-position containing block.
    if(menu.parentElement !== document.body) document.body.appendChild(menu);
    menu.setAttribute('data-platinum-positioned', '');
  }

  const barRect = bar.getBoundingClientRect();
  const anchorRect = anchor.getBoundingClientRect();
  const edgeInset = 2;
  const bottom = window.innerHeight - edgeInset;
  const maxWidth = Math.max(0, window.innerWidth - edgeInset * 2);

  menu.style.left = edgeInset + 'px';
  menu.style.right = 'auto';
  menu.style.top = barRect.bottom + 'px';
  menu.style.minWidth = '';
  menu.style.maxWidth = maxWidth + 'px';
  if(parseFloat(getComputedStyle(menu).minWidth) > maxWidth) menu.style.minWidth = maxWidth + 'px';
  menu.style.maxHeight = Math.max(0, bottom - barRect.bottom) + 'px';
  menu.style.overflowY = 'auto';

  const { width, height } = menu.getBoundingClientRect();
  let left = anchorRect.left;
  if(placement === 'right') left = barRect.right - width;
  if(submenu){
    const rightSpace = window.innerWidth - edgeInset - anchorRect.right;
    const leftSpace = anchorRect.left - edgeInset;
    left = width > rightSpace && leftSpace > rightSpace ? anchorRect.left - width : anchorRect.right;
    const top = clamp(anchorRect.top, barRect.bottom, Math.max(barRect.bottom, bottom - height));
    menu.style.top = top + 'px';
  }
  const rightLimit = Math.max(edgeInset, window.innerWidth - edgeInset - width);
  menu.style.left = clamp(left, edgeInset, rightLimit) + 'px';
}

function positionBlissOSAppMenu(){
  const menu = $('#blissosAppMenuDrop');
  const btn = $('#blissosAppMenu');
  if(!menu || !btn || menu.classList.contains('hidden')) return;
  if(isPlatinumSystemMenu()){
    positionPlatinumSystemMenu(menu, btn, 'right');
    return;
  }
  clearPlatinumSystemMenuPosition(menu, true);
  const inset = 8;
  const maxWidth = Math.max(0, window.innerWidth - inset * 2);
  const maxHeight = Math.max(0, window.innerHeight - inset * 2);
  const anchor = btn.getBoundingClientRect();
  menu.style.minWidth = Math.min(200, maxWidth) + 'px';
  menu.style.maxWidth = maxWidth + 'px';
  menu.style.maxHeight = maxHeight + 'px';
  menu.style.overflowY = menu.scrollHeight > maxHeight ? 'auto' : '';
  const measured = menu.getBoundingClientRect();
  const isAqua = document.body.dataset.theme === 'blissos' && document.body.dataset.blissosStyle === 'aqua';
  const preferredLeft = isAqua ? anchor.left : anchor.right - measured.width;
  const left = clamp(preferredLeft, inset, Math.max(inset, window.innerWidth - measured.width - inset));
  let top = anchor.bottom;
  if(top + measured.height > window.innerHeight - inset) top = anchor.top - measured.height;
  top = clamp(top, inset, Math.max(inset, window.innerHeight - measured.height - inset));
  menu.style.left = left + 'px';
  menu.style.right = 'auto';
  menu.style.top = top + 'px';
}

function positionOpenPlatinumSubmenus(menu){
  menu?.querySelectorAll('.has-sub > .menu-sub, .has-submenu > .submenu').forEach(submenu => {
    positionPlatinumSystemMenu(submenu, submenu.parentElement, 'submenu');
  });
}

function positionBlissOSSystemMenus(){
  positionBlissOSAppMenu();
  const appleMenu = $('#blissosAppleMenu');
  const windowMenu = $('#blissosMenuDrop');
  if(!isPlatinumSystemMenu()){
    if(appleMenu?.hasAttribute('data-platinum-positioned')) closeBlissOSMenu();
    if(windowMenu?.hasAttribute('data-platinum-positioned')) closeWindowMenu();
    return;
  }
  positionPlatinumSystemMenu(appleMenu, document.querySelector('.blissos-menu-brand'));
  if(state.menuOpen?.isTop){
    const trigger = $$('.blissos-menu-item[data-blissos-menu]').find(button => button.dataset.blissosMenu === state.menuOpen.menuKey);
    positionPlatinumSystemMenu(windowMenu, trigger);
  }
  positionOpenPlatinumSubmenus(appleMenu);
  positionOpenPlatinumSubmenus(windowMenu);
}

function positionPlatinumSubmenuOnInteraction(event){
  if(!isPlatinumSystemMenu()) return;
  const row = event.target.closest?.('.pui-system-menu .has-sub, .pui-system-menu .has-submenu');
  if(row){
    const submenu = row.querySelector(':scope > .menu-sub, :scope > .submenu');
    positionPlatinumSystemMenu(submenu, row, 'submenu');
  }
}

window.addEventListener('resize', positionBlissOSSystemMenus);
document.addEventListener('pointerover', positionPlatinumSubmenuOnInteraction);
document.addEventListener('focusin', positionPlatinumSubmenuOnInteraction);
document.addEventListener('scroll', event => {
  if(isPlatinumSystemMenu() && event.target.matches?.('.pui-system-menu')){
    positionOpenPlatinumSubmenus(event.target);
  }
}, true);

      function tickClock(){
        const displayTime = getDisplayTime();
        const clock = $('#clock');
        if(clock) clock.textContent = displayTime;
        const blissClock = $('#blissosClock');
        if(blissClock){
          const aquaWeekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
          const isAquaMenu = document.body && document.body.dataset.theme === 'blissos' && document.body.dataset.blissosStyle === 'aqua';
          blissClock.textContent = isAquaMenu
            ? `${aquaWeekdays[new Date().getDay()]} ${displayTime}`
            : displayTime;
        }
        if(isTaskbarCalendarOpen()){
          renderTaskbarCalendar();
          positionTaskbarCalendar();
        }
        setTimeout(tickClock, 1000);
      }

      function syncLoginOsButtons(){
        const current = getCurrentOsThemeChoice();
        const startLogo = document.querySelector('#startBtn img[data-bliss-identity="bliss98-start"]');
        const startAsset = window.resolveBlissIdentityAssetBase?.('bliss98Taskbar', { system:'bliss98' });
        if(startLogo && startAsset && startLogo.getAttribute('src') !== startAsset){
          startLogo.setAttribute('src', startAsset);
        }
        $$('[data-login-os]').forEach(btn => {
          const btnOs = normalizeOsThemeChoice(btn.dataset.loginOs || 'bliss98');
          btn.classList.toggle('pressed', btnOs === current);
          btn.classList.toggle('login-os-btn--dark', isLoginOsDarkModeEnabled(btnOs));
        });
        updateLoginDarkModeButton();
      }

      function isLoginOsDarkModeEnabled(osTheme){
        const normalized = normalizeOsThemeChoice(osTheme || getCurrentOsThemeChoice());
        if(normalized === getCurrentOsThemeChoice()){
          return normalized === 'bliss98' ? !!state.settings.darkMode : !!state.settings.blissosDarkMode;
        }
        const profiles = state.settings.osProfiles || {};
        const profile = profiles[normalized] || {};
        return normalized === 'bliss98' ? !!profile.darkMode : !!profile.blissosDarkMode;
      }

      function isLoginDarkModeEnabled(){
        return isLoginOsDarkModeEnabled(getCurrentOsThemeChoice());
      }

      function updateLoginDarkModeButton(){
        const btn = $('#loginDarkMode');
        if(!btn) return;
        const current = getCurrentOsThemeChoice();
        const enabled = isLoginDarkModeEnabled();
        btn.dataset.loginDarkOs = current;
        btn.textContent = `Dark: ${enabled ? 'ON' : 'OFF'}`;
        btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        btn.classList.toggle('pressed', enabled);
      }

      function toggleLoginDarkMode(){
        const enabled = !isLoginDarkModeEnabled();
        if(getCurrentOsThemeChoice() === 'bliss98'){
          setDarkMode(enabled);
        } else {
          setBlissOSDarkMode(enabled);
        }
        syncLoginOsButtons();
      }

      function selectLoginOs(theme){
        const selectedTheme = normalizeOsThemeChoice(theme);
        setOsTheme(selectedTheme);
        syncLoginOsButtons();
      }

      function enter(options={}){
        const name = $('#username').value.trim() || 'Anonymous';
        $('#username').value = name;
        setUser(name);
        showDesktop();
        if(options.openWelcomeApps !== false && !state.startupAppsLaunched){
          state.startupAppsLaunched = true;
          state.didAutoPlayThisSession = false;
          // Reuse existing windows after Log out, restoring the approved stack;
          // this guard runs once per login session, so closing either app during
          // the active session will not cause it to reopen on a later entry call.
          openApp('mediaplayer');
          openApp('music');
          schedulePlayerAutoplay();
        }
      }

      window.enterBlissDesktop = function(options={}){ enter(options); };

      $('#enter').addEventListener('click', enter);
      $('#username').addEventListener('keydown', (e)=>{ if(e.key==='Enter') enter(); });
      $('#langBtn').addEventListener('click', (e)=>{ e.preventDefault(); toggleLang(); });
      $$('[data-login-os]').forEach(btn => {
        btn.addEventListener('click', ()=>selectLoginOs(btn.dataset.loginOs || 'bliss98'));
      });
      $('#loginDarkMode').addEventListener('click', (e)=>{
        e.preventDefault();
        toggleLoginDarkMode();
      });
      syncLoginOsButtons();

      $('#clearProfile').addEventListener('click', ()=>{
        window.BlissUserProfile?.clearDisplayName();
        $('#username').value = '';
        $('#username').focus();
      });

      document.addEventListener('keydown', (e)=>{
        const appMenu = $('#blissosAppMenuDrop');
        const appMenuOpen = appMenu && !appMenu.classList.contains('hidden');
        if(e.key === 'Escape' && appMenuOpen){
          e.preventDefault();
          closeStartMenu();
          closeCtxMenu();
          closeWindowMenu();
          closeModal();
          closeBlissOSMenu();
          closeBlissOSAppMenu();
          closeTaskbarCalendar();
          $('#blissosAppMenu')?.focus();
          return;
        }
        if(e.key==='Escape'){
          closeStartMenu();
          closeCtxMenu();
          closeWindowMenu();
          closeModal();
          closeBlissOSMenu();
          closeBlissOSAppMenu();
          closeTaskbarCalendar();
        }
        if(appMenuOpen){
          const items = Array.from(appMenu.querySelectorAll('.menu-item:not(:disabled)'));
          const idx = items.indexOf(document.activeElement);
          let next = null;
          if(e.key === 'ArrowDown') next = items[(idx + 1 + items.length) % items.length];
          if(e.key === 'ArrowUp') next = items[(idx - 1 + items.length) % items.length];
          if(e.key === 'Home') next = items[0];
          if(e.key === 'End') next = items[items.length - 1];
          if(next){
            e.preventDefault();
            next.focus();
            next.scrollIntoView({ block:'nearest' });
            return;
          }
          if(e.key === 'Enter' && idx >= 0){
            e.preventDefault();
            items[idx].click();
            return;
          }
        }
        if(!snake.windowElement && snakeHandleKey(e)) return;
        if(!minesweeper.windowElement && minesweeperHandleKey(e)) return;
        if(dopeSkateHandleKey(e)) return;
        const activeEl = document.activeElement;
        if((e.key === 'Enter' || e.key === ' ') && activeEl && (activeEl.id === 'clock' || activeEl.id === 'blissosClock')){
          e.preventDefault();
          toggleTaskbarCalendar(activeEl);
          return;
        }
        if(e.key === 'Enter' && state.activeWindowId === 'poetry' && state.poetry.view === 'list' && state.poetry.selectedId){
          state.poetry.view = 'read';
          state.poetry.currentId = state.poetry.selectedId;
          state.poetry.readLang = state.lang;
          renderPoetryWindow();
        }
        // Keyboard context menu (Shift+F10)
        if(e.shiftKey && e.key === 'F10'){
          if($('#desktop').classList.contains('hidden')) return;
          e.preventDefault();
          const area = $('#desktopArea').getBoundingClientRect();
          openCtxMenu(area.left + area.width/2, area.top + area.height/2, 'desktop', null);
        }

        // Basic keyboard navigation inside context menu
        const menu = $('#ctxMenu');
        if(menu && !menu.classList.contains('hidden')){
          const items = Array.from(menu.querySelectorAll('.ctx-item'));
          const idx = items.indexOf(document.activeElement);
          if(e.key === 'ArrowDown'){
            e.preventDefault();
            const next = items[Math.min(items.length-1, Math.max(0, idx+1))] || items[0];
            if(next) next.focus();
          }
          if(e.key === 'ArrowUp'){
            e.preventDefault();
            const prev = items[Math.max(0, idx-1)] || items[items.length-1];
            if(prev) prev.focus();
          }
        }

      });
      document.addEventListener('keyup', (e)=>{
        if(dopeSkateHandleKeyUp(e)) return;
      });
      document.addEventListener('input', (e)=>{
        const target = getEventTargetEl(e);
        const soundSlider = target && target.closest ? target.closest('[data-sound-slider]') : null;
        if(soundSlider && soundSlider.dataset && soundSlider.dataset.soundSlider){
          const val = clamp(parseFloat(soundSlider.value) / 100, 0, 1);
          if(soundSlider.dataset.soundSlider === 'master') setMasterVolume(val);
          if(soundSlider.dataset.soundSlider === 'system') setSystemVolume(val);
          if(soundSlider.dataset.soundSlider === 'music') setMusicVolume(val);
        }
        const dockSlider = target && target.closest ? target.closest('[data-dock-slider]') : null;
        if(dockSlider && dockSlider.dataset && dockSlider.dataset.dockSlider){
          const val = clamp(parseFloat(dockSlider.value), 0, 100);
          if(dockSlider.dataset.dockSlider === 'size') setDockSize(val);
          if(dockSlider.dataset.dockSlider === 'magnification') setDockMagnificationStrength(val);
          if(dockSlider.dataset.dockSlider === 'opacity') setDockOpacity(val);
        }
      });
      document.addEventListener('change', (e)=>{
        const target = getEventTargetEl(e);
        const dockToggle = target && target.closest ? target.closest('[data-dock-toggle]') : null;
        if(dockToggle && dockToggle.dataset){
          if(dockToggle.dataset.dockToggle === 'magnification'){
            setDockMagnification(!!dockToggle.checked);
            return;
          }
          if(dockToggle.dataset.dockToggle === 'autohide'){
            setDockAutoHide(!!dockToggle.checked);
            return;
          }
        }
        const blissOsDarkToggle = target && target.closest ? target.closest('[data-toggle-blissos-darkmode]') : null;
        if(blissOsDarkToggle){
          setBlissOSDarkMode(!!blissOsDarkToggle.checked);
          return;
        }
        const blissOsAquaToggle = target && target.closest ? target.closest('[data-toggle-blissos-aqua]') : null;
        if(blissOsAquaToggle){
          setBlissOSAqua(!!blissOsAquaToggle.checked);
          return;
        }
        const fullscreenToggle = target && target.closest ? target.closest('[data-toggle-fullscreen]') : null;
        if(fullscreenToggle){
          setFullscreen(!!fullscreenToggle.checked);
        }
      });
      document.addEventListener('fullscreenchange', ()=>{
        updateFullscreenButtons();
      });

      function slideStripBy(strip, delta){
        if(!strip || !Number.isFinite(delta) || delta === 0) return;
        const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
        const start = strip.scrollLeft;
        const target = clamp(start + delta, 0, max);
        if(Math.abs(target - start) < 1) return;
        const animate = state.animations && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(!animate){
          strip.scrollLeft = target;
          return;
        }
        const duration = 220;
        const t0 = performance.now();
        const step = (now)=>{
          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          strip.scrollLeft = Math.round(start + (target - start) * eased);
          if(p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }

      document.addEventListener('click', (e)=>{
        const target = getEventTargetEl(e);
        if(!target || !target.closest){
          closeStartMenu();
          closeCtxMenu();
          closeBlissOSMenu();
          closeBlissOSAppMenu();
          closeTaskbarCalendar();
          return;
        }
        const calendarClock = target.closest('#clock') || target.closest('#blissosClock');
        if(calendarClock){
          e.preventDefault();
          e.stopPropagation();
          toggleTaskbarCalendar(calendarClock);
          return;
        }
        const inTaskbarCalendar = target.closest('#taskbarCalendar');
        if(!inTaskbarCalendar) closeTaskbarCalendar();
        const startArea = target.closest('#startMenu') || target.closest('#startBtn');
        if(!startArea) closeStartMenu();
        const ctxArea = target.closest('#ctxMenu');
        if(!ctxArea) closeCtxMenu();
        const inAppleMenu = target.closest('#blissosAppleMenu') || target.closest('[data-blissos-menu="apple"]');
        if(!inAppleMenu) closeBlissOSMenu();
        const inAppMenu = target.closest('#blissosAppMenuDrop') || target.closest('#blissosAppMenu');
        if(!inAppMenu) closeBlissOSAppMenu();
        const poemItem = target.closest('[data-poem-id]');
        if(poemItem){
          const id = poemItem.dataset.poemId;
          state.poetry.selectedId = id;
          state.poetry.view = 'read';
          state.poetry.currentId = id;
          state.poetry.readLang = state.lang;
          if(typeof rememberSeekerRecent === 'function') rememberSeekerRecent({ kind:'poem', id }, { refresh:false });
          renderPoetryWindow();
          return;
        }
        const poemAction = target.closest('[data-poetry-action]');
        if(poemAction && poemAction.dataset && poemAction.dataset.poetryAction){
          if(poemAction.dataset.poetryAction === 'back'){
            state.poetry.view = 'list';
            state.poetry.currentId = null;
            renderPoetryWindow();
          }
          if(poemAction.dataset.poetryAction === 'toggleLang'){
            state.poetry.readLang = (state.poetry.readLang === 'en') ? 'pt' : 'en';
            renderPoetryWindow();
          }
          return;
        }

        const trashBtn = target.closest('[data-trash-action]');
        if(trashBtn && trashBtn.dataset){
          const action = trashBtn.dataset.trashAction;
          if(action === 'empty'){
            requestEmptyTrashConfirmation(trashBtn.closest('.window'));
          }
          return;
        }

        const modalAction = target.closest('[data-modal-action]');
        if(modalAction && modalAction.dataset && modalAction.dataset.modalAction){
          const act = modalAction.dataset.modalAction;
          if(act === 'confirm' && typeof modalState.onConfirm === 'function'){
            const select = $('#modalSelect');
            const input = $('#modalInput');
            const value = input ? input.value : (select ? select.value : null);
            modalState.onConfirm(value);
          }
          closeModal();
          return;
        }
        if(e.target && e.target.id === 'modal'){
          closeModal();
          return;
        }
        if(e.target && e.target.id === 'modalClose'){
          closeModal();
          return;
        }

        const menuItem = target.closest('[data-menu-action]');
        if(menuItem && menuItem.dataset && menuItem.dataset.menuAction){
          e.preventDefault();
          e.stopPropagation();
          handleMenuAction(menuItem.dataset.menuAction);
          closeWindowMenu();
          return;
        }
        const blissItem = target.closest('[data-blissos-action]');
        if(blissItem && blissItem.dataset && blissItem.dataset.blissosAction){
          e.preventDefault();
          e.stopPropagation();
          if(blissItem.dataset.blissosAction === 'about') openApp('about');
          if(blissItem.dataset.blissosAction === 'logoff') doLogoff();
          closeBlissOSMenu();
          return;
        }
        const blissOpenApp = target.closest('[data-blissos-open-app]');
        if(blissOpenApp && blissOpenApp.dataset && blissOpenApp.dataset.blissosOpenApp){
          e.preventDefault();
          e.stopPropagation();
          openApp(blissOpenApp.dataset.blissosOpenApp);
          closeBlissOSMenu();
          return;
        }
        const blissSettingsTab = target.closest('[data-blissos-settings-tab]');
        if(blissSettingsTab && blissSettingsTab.dataset && blissSettingsTab.dataset.blissosSettingsTab){
          e.preventDefault();
          e.stopPropagation();
          openSettingsAndTab(blissSettingsTab.dataset.blissosSettingsTab);
          closeBlissOSMenu();
          return;
        }
        const blissAppMenuBtn = target.closest('#blissosAppMenu');
        if(blissAppMenuBtn){
          e.preventDefault();
          e.stopPropagation();
          playSfx('tabChange');
          toggleBlissOSAppMenu();
          return;
        }
        const blissAppMenuAction = target.closest('[data-blissos-appmenu-action]');
        if(blissAppMenuAction && blissAppMenuAction.dataset && blissAppMenuAction.dataset.blissosAppmenuAction){
          e.preventDefault();
          e.stopPropagation();
          const action = blissAppMenuAction.dataset.blissosAppmenuAction;
          const activeId = getActiveAppId();
          if(action === 'hide-app') hideAppWindows(activeId);
          if(action === 'hide-others') hideOtherApps(activeId);
          if(action === 'show-all') showHiddenApps();
          closeBlissOSAppMenu();
          return;
        }
        const blissAppMenuApp = target.closest('[data-blissos-appmenu-app]');
        if(blissAppMenuApp && blissAppMenuApp.dataset && blissAppMenuApp.dataset.blissosAppmenuApp){
          e.preventDefault();
          e.stopPropagation();
          const appId = blissAppMenuApp.dataset.blissosAppmenuApp;
          if(state.windows.has(appId)){
            restoreWindow(appId);
            focusWindow(appId);
          } else if(appId === 'bliss'){
            const previouslyActiveWindowId = state.activeWindowId;
            if(previouslyActiveWindowId) setGameRuntimeFocused(previouslyActiveWindowId, false, 'desktop');
            state.activeWindowId = null;
            notifyGameRuntimeWindowFocusChange();
            state.activeAppId = 'bliss';
            $$('.window').forEach(winEl=>{
              winEl.classList.remove('active');
              winEl.dataset.active = '0';
              const tb = winEl.querySelector('.titlebar');
              if(tb){
                if(winEl.classList.contains('aqua-game-window-v2')) tb.style.removeProperty('filter');
                else tb.style.filter = 'grayscale(0.35) brightness(0.9)';
              }
            });
            $$('.task-item.active, .task-item.pressed').forEach(task=>task.classList.remove('active','pressed'));
            updateBlissOSActiveApp();
          } else {
            openApp(appId);
          }
          closeBlissOSAppMenu();
          return;
        }
        const blissBrand = target.closest('[data-blissos-menu="apple"]');
        if(blissBrand){
          e.preventDefault();
          e.stopPropagation();
          playSfx('tabChange');
          toggleBlissOSMenu();
          return;
        }
        const blissMenuItem = target.closest('.blissos-menu-item[data-blissos-menu]');
        if(blissMenuItem && state.settings.theme === 'blissos'){
          e.preventDefault();
          e.stopPropagation();
          playSfx('tabChange');
          const winEl = state.activeWindowId ? document.getElementById(`win_${state.activeWindowId}`) : null;
          const menuKey = blissMenuItem.dataset.blissosMenu;
          closeBlissOSAppMenu();
          if(state.menuOpen && state.menuOpen.winId === getWindowId(winEl) && state.menuOpen.menuKey === menuKey){
            closeWindowMenu();
          } else {
            openWindowMenu(winEl, menuKey, blissMenuItem);
          }
          return;
        }
        const menuToggle = target.closest('.menubar span[data-menu]');
        if(menuToggle){
          e.preventDefault();
          e.stopPropagation();
          const winEl = menuToggle.closest('.window');
          const menuKey = menuToggle.dataset.menu;
          if(state.menuOpen && state.menuOpen.winId === getWindowId(winEl) && state.menuOpen.menuKey === menuKey){
            if(state.menuOpen.openedByHover) state.menuOpen.openedByHover = false;
            else closeWindowMenu();
          } else {
            openWindowMenu(winEl, menuKey, menuToggle);
          }
          return;
        }

        const btn = target.closest('[data-set-lang]');
        if(btn && btn.dataset && btn.dataset.setLang){
          setLang(btn.dataset.setLang);
        }
        const wallpaperNav = target.closest('[data-wallpaper-nav]');
        if(wallpaperNav && wallpaperNav.dataset){
          const dir = Number(wallpaperNav.dataset.wallpaperNav);
          const shell = wallpaperNav.closest('[data-wallpaper-slider]');
          const strip = shell ? shell.querySelector('[data-wallpaper-strip]') : null;
          if(strip){
            const firstCard = strip.querySelector('.wallpaper-card');
            let distance = Math.max(120, Math.floor(strip.clientWidth * 0.75));
            if(firstCard){
              const stripStyles = window.getComputedStyle(strip);
              const gapRaw = parseFloat(stripStyles.columnGap || stripStyles.gap || '0');
              const gap = Number.isFinite(gapRaw) ? gapRaw : 0;
              const cardW = Math.max(0, Math.round(firstCard.getBoundingClientRect().width + gap));
              if(cardW > 0){
                distance = cardW * 2;
              }
            }
            slideStripBy(strip, (dir < 0 ? -1 : 1) * distance);
          }
        }
        const wpBtn = target.closest('[data-set-wallpaper]');
        if(wpBtn && wpBtn.dataset && wpBtn.dataset.setWallpaper){
          applyWallpaper(wpBtn.dataset.setWallpaper);
        }
        const wallpaperModeBtn = target.closest('[data-set-wallpaper-mode]');
        if(wallpaperModeBtn && wallpaperModeBtn.dataset && wallpaperModeBtn.dataset.setWallpaperMode){
          setWallpaperMode(wallpaperModeBtn.dataset.setWallpaperMode);
        }
        const requestedBooleanSetting = (control, attribute, currentValue)=>{
          if(control.matches('input[type="checkbox"]')) return control.checked;
          const value = control.getAttribute(attribute);
          return value === 'toggle' ? !currentValue : value === 'on';
        };
        const animBtn = target.closest('[data-set-animations]');
        if(animBtn && animBtn.dataset && animBtn.dataset.setAnimations){
          setAnimations(requestedBooleanSetting(animBtn, 'data-set-animations', state.animations));
        }
        const openAnimBtn = target.closest('[data-set-appopenanim]');
        if(openAnimBtn && openAnimBtn.dataset && openAnimBtn.dataset.setAppopenanim){
          setAppOpenAnim(requestedBooleanSetting(openAnimBtn, 'data-set-appopenanim', state.settings.appOpenAnim));
        }
        const scanBtn = target.closest('[data-set-scanlines]');
        if(scanBtn && scanBtn.dataset && scanBtn.dataset.setScanlines){
          setScanlines(requestedBooleanSetting(scanBtn, 'data-set-scanlines', state.settings.scanlines));
        }
        const darkBtn = target.closest('[data-set-darkmode]');
        if(darkBtn && darkBtn.dataset && darkBtn.dataset.setDarkmode){
          setDarkMode(darkBtn.dataset.setDarkmode === 'on');
        }
        const fullscreenBtn = target.closest('[data-set-fullscreen]');
        if(fullscreenBtn && fullscreenBtn.dataset && fullscreenBtn.dataset.setFullscreen){
          setFullscreen(requestedBooleanSetting(fullscreenBtn, 'data-set-fullscreen', isFullscreenEnabled()));
        }
        const blissosDarkBtn = target.closest('[data-set-blissos-darkmode]');
        if(blissosDarkBtn && blissosDarkBtn.dataset && blissosDarkBtn.dataset.setBlissosDarkmode){
          setBlissOSDarkMode(blissosDarkBtn.dataset.setBlissosDarkmode === 'on');
        }
        const blissosAquaBtn = target.closest('[data-set-blissos-aqua]');
        if(blissosAquaBtn && blissosAquaBtn.dataset && blissosAquaBtn.dataset.setBlissosAqua){
          setBlissOSAqua(blissosAquaBtn.dataset.setBlissosAqua === 'on');
        }
        const bliss98AccentBtn = target.closest('[data-set-bliss98-accent]');
        if(bliss98AccentBtn && bliss98AccentBtn.dataset && bliss98AccentBtn.dataset.setBliss98Accent){
          setBliss98Accent(bliss98AccentBtn.dataset.setBliss98Accent);
        }
        const retroBtn = target.closest('[data-set-retro]');
        if(retroBtn && retroBtn.dataset && retroBtn.dataset.setRetro){
          setRetroGlow(requestedBooleanSetting(retroBtn, 'data-set-retro', state.settings.retroGlow));
        }
        const soundSlider = target.closest('[data-sound-slider]');
        if(soundSlider && soundSlider.dataset && soundSlider.dataset.soundSlider){
          const val = clamp(parseFloat(soundSlider.value) / 100, 0, 1);
          if(soundSlider.dataset.soundSlider === 'master') setMasterVolume(val);
          if(soundSlider.dataset.soundSlider === 'system') setSystemVolume(val);
          if(soundSlider.dataset.soundSlider === 'music') setMusicVolume(val);
        }
        const systemSoundsToggle = target.closest('[data-toggle-system-sounds]');
        if(systemSoundsToggle){
          setSystemSoundsEnabled(!areSystemSoundsEnabled());
        }
        const clockBtn = target.closest('[data-set-clock]');
        if(clockBtn && clockBtn.dataset && clockBtn.dataset.setClock){
          setClockFormat(clockBtn.dataset.setClock === '24');
        }
        const crtBtn = target.closest('[data-set-oldcrt]');
        if(crtBtn && crtBtn.dataset && crtBtn.dataset.setOldcrt){
          setOldCrt(requestedBooleanSetting(crtBtn, 'data-set-oldcrt', state.settings.oldCrt));
        }
        const systemEraseBtn = target.closest('[data-system-erase]');
        if(systemEraseBtn && systemEraseBtn.dataset && systemEraseBtn.dataset.systemErase){
          confirmSystemErase(systemEraseBtn.dataset.systemErase);
          return;
        }
        const osThemeBtn = target.closest('[data-set-os-theme]');
        if(osThemeBtn && osThemeBtn.dataset && osThemeBtn.dataset.setOsTheme){
          setOsTheme(osThemeBtn.dataset.setOsTheme);
        }
        const titleBtn = target.closest('[data-set-titlebar]');
        if(titleBtn && titleBtn.dataset && titleBtn.dataset.setTitlebar){
          setTitlebarTheme(titleBtn.dataset.setTitlebar);
        }
        const themeBtn = target.closest('[data-set-theme]');
        if(themeBtn && themeBtn.dataset && themeBtn.dataset.setTheme){
          setThemePreset(themeBtn.dataset.setTheme);
        }
        const themeCustomBtn = target.closest('[data-theme-custom]');
        if(themeCustomBtn && themeCustomBtn.dataset && themeCustomBtn.dataset.themeCustom){
          const act = themeCustomBtn.dataset.themeCustom;
          if(act === 'save'){
            saveCustomThemeFromState();
          }
          if(act === 'load'){
            if(!themeCustomBtn.classList.contains('disabled')) applyCustomTheme();
          }
        }
        const videosAction = target.closest('[data-videos-action]');
        if(videosAction && videosAction.dataset && videosAction.dataset.videosAction){
          const act = videosAction.dataset.videosAction;
          if(act === 'openChannel'){
            openLink(VIDEO_CHANNEL_URL, 'videos');
          }
        }
        const musicCard = target.closest('[data-music-id]');
        if(musicCard){
          if(musicCard.dataset && musicCard.dataset.touchOpened === '1'){
            delete musicCard.dataset.touchOpened;
            return;
          }
          const id = musicCard.dataset.musicId;
          if(e.ctrlKey || e.metaKey){
            if(state.music.selected.has(id)) state.music.selected.delete(id);
            else state.music.selected.add(id);
          } else {
            state.music.selected = new Set([id]);
          }
          applyMusicState();
          return;
        }

        const ctxBtn = target.closest('[data-ctx-action]');
        if(ctxBtn && ctxBtn.dataset && ctxBtn.dataset.ctxAction){
          if(ctxBtn.disabled || ctxBtn.classList.contains('disabled')) return;
          e.preventDefault();
          e.stopPropagation();
          handleCtxAction(ctxBtn.dataset.ctxAction);
          closeCtxMenu();
        }
        if(!target.closest('.menu-drop') && !target.closest('.menubar') && !target.closest('#blissosMenuDrop') && !target.closest('#blissosMenubar')){
          closeWindowMenu();
        }
      });

      document.addEventListener('error', (e)=>{
        const img = e.target;
        if(!img || img.tagName !== 'IMG') return;
        const fallback = img.dataset ? img.dataset.fallbackSrc : null;
        if(!fallback) return;
        if(img.dataset.failed === '1') return;
        img.dataset.failed = '1';
        img.src = fallback;
      }, true);
