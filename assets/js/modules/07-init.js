      function maybeAutoLaunchGameFromQuery(){
        if(!window.BlissUserProfile?.get().installationComplete) return;
        let params = null;
        try{
          params = new URLSearchParams(window.location.search);
        } catch {
          return;
        }
        if(!params) return;
        const autoGame = (params.get('autogame') || '').trim().toLowerCase();
        if(!getGameById(autoGame)) return;
        const profileName = window.BlissUserProfile?.get().displayName || '';
        const rawUser = (params.get('user') || profileName || safeStorage.getItem('bliss98_user') || 'PLAYER').trim();
        const user = rawUser || 'PLAYER';
        setUser(user);
        if($('#username')) $('#username').value = user;
        showDesktop();
        openGameFromHub(autoGame);
        if(state.windows.has('games')) focusWindow('games');
      }

      (function init(){
        const userProfile = initializeUserProfile();
        const savedLang = safeStorage.getItem('bliss98_lang') || 'en';
        state.lang = (savedLang === 'pt') ? 'pt' : 'en';
        state.settings.largeDesktopIcons = loadLargeDesktopIcons();

        const saved = userProfile.displayName;
        if(saved) $('#username').value = saved;

        let osThemeChoice = getSavedOsTheme();
        if(!osThemeChoice){
          const autoOsTheme = detectDefaultOSForFirstVisit();
          if(autoOsTheme){
            osThemeChoice = autoOsTheme;
          } else {
            osThemeChoice = loadOsTheme();
          }
        }
        state.settings.osProfiles = loadOsProfiles();
        state.settings.bliss98Accent = loadBliss98Accent();
        state.settings.blissosAccent = loadBlissosAccent();
        mpLoadState();
        
        applyOsProfile(osThemeChoice);
        saveOsTheme();
        initMatrixEffect();

        state.gridSnap = loadGridSnap();
        state.animations = loadAnimations();
        state.settings.appOpenAnim = loadAppOpenAnim();
        
        state.games.layout = loadGamesLayout();
        state.games.bigIcons = loadGamesBigIcons();
        state.folders = loadFolders();
        if(state.games.view !== 'list' && !getGameById(state.games.view)){
          state.games.view = 'list';
          state.games.selectedId = null;
        }
        if(state.games.selectedId && !getGameById(state.games.selectedId)) state.games.selectedId = null;
        state.snake.highScore = loadSnakeHighScore();
        state.minesweeper.highScore = loadMinesweeperHighScore();
        state.dopeSkate.highScore = loadDopeSkateHighScore();
        recordGameScore('snake', state.snake.highScore);
        recordGameScore('minesweeper', state.minesweeper.highScore);
        recordGameScore('dopeSkate', state.dopeSkate.highScore);
        state.trash = new Set(loadTrash());
        state.iconLabels = loadIconLabels();
        state.trashSelection = new Set();
        const isFirstDesktopStart = Object.keys(loadDesktopFs()).length === 0;
        const hasPendingInitialArrange = safeStorage.getItem(INITIAL_DESKTOP_ARRANGE_KEY) === '1';
        if(isFirstDesktopStart) safeStorage.setItem(INITIAL_DESKTOP_ARRANGE_KEY, '1');
        state.arrangeDesktopOnFirstStart = isFirstDesktopStart || hasPendingInitialArrange;
        initDesktopFs();
        const savedDock = loadDockItems();
        const shouldUpgradeDockDefaults = savedDock == null || isLegacyDefaultDockItems(savedDock);
        state.dockItems = normalizeDockItems(shouldUpgradeDockDefaults ? getDefaultDockItems() : savedDock);
        saveDockItems();

        // Apply translations immediately (default is English)
        // Apply initial BlissOS accent color
        if (isBlissOS()) {
          applyBlissosAccent(state.settings.blissosAccent);
        }
        applyI18n();
        applyOsTheme();
        const gameRegistryIssues = getGameRegistryDiagnostics();
        if(gameRegistryIssues.length) console.error('Games registry configuration:', gameRegistryIssues);
        if(typeof syncLoginOsButtons === 'function') syncLoginOsButtons();
        updateTrashIconUI();
        initSfx();
        if(userProfile.installationComplete){
          window.hideBlissInstaller?.();
          showLogin(false);
          maybeAutoLaunchGameFromQuery();
        } else {
          window.hideSystemLogin?.();
          $('#login').classList.add('hidden');
          $('#desktop').classList.add('hidden');
          window.showBlissInstaller?.(userProfile);
        }
        window.addEventListener('resize', handleViewportRelayout, { passive:true });
        window.addEventListener('orientationchange', handleViewportRelayout, { passive:true });
        if(window.visualViewport){
          window.visualViewport.addEventListener('resize', handleViewportRelayout, { passive:true });
          window.visualViewport.addEventListener('scroll', handleViewportRelayout, { passive:true });
        }
        document.addEventListener('focusin', (e)=>{
          if(isMobileKeyboardEditTarget(e.target)){
            setTimeout(lockMobileKeyboardScroll, 0);
            setTimeout(lockMobileKeyboardScroll, 260);
          }
        });
        document.addEventListener('focusout', ()=>{
          setTimeout(()=>{
            if(!isMobileKeyboardEditTarget(document.activeElement)){
              releaseMobileKeyboardScroll();
              handleViewportRelayout();
            }
          }, 180);
        });
        document.addEventListener('pointerdown', (e)=>{
          const target = getEventTargetEl(e);
          const winEl = target && target.closest ? target.closest('.window') : null;
          if(!winEl) return;
          const appId = winEl.id ? winEl.id.replace('win_','') : null;
          if(appId && state.windows.has(appId)) focusWindow(appId);
        }, true);
        const cm = $('#ctxMenu');
        if(cm){
          cm.addEventListener('click', (ev)=>{
            const target = getEventTargetEl(ev);
            const btn = target && target.closest ? target.closest('[data-ctx-action]') : null;
            if(btn && btn.dataset && btn.dataset.ctxAction){
              if(btn.disabled || btn.classList.contains('disabled')) return;
              ev.preventDefault();
              ev.stopPropagation();
              handleCtxAction(btn.dataset.ctxAction);
              closeCtxMenu();
              return;
            }
            // Prevent clicks inside the menu from bubbling to the document closer
            ev.stopPropagation();
          });
        }

        // Mobile optimization: Native Pointer Events and Click handlers now work without suppression
        // IS_COARSE removed - all events handled via standard Pointer Events API
      })();
    
