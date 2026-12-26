# Bliss98 UI Kit

**Estado:** P3 implementado; P4 foi validada e aprovada por DIEV no escopo de DEC-098. R7 e R8 do piloto File Seeker permanecem aprovados e encerrados em seus próprios escopos. Em U.4-I, Settings recebeu aceite visual final de DIEV 6/6 nos três sistemas em Light/Dark, conforme DEC-103. A suíte formal Settings Shell Integration passou 6/6; verificações direcionadas de pixels, junções, painel e rolagem passaram 18/18; esses grupos permanecem separados. A U.4-I e U.4 continuam abertas para os demais objetivos; TD-005 permanece inalterada. Capturas e histórico por revisão estão no Roadmap.

## Fontes e adoção

- Folha canônica: `assets/themes/bliss98/css/bliss98-ui-kit.css`.
- Galeria oficial: `dev/bliss98-ui-gallery.html`; layout e interações demonstrativas ficam em `dev/bliss98-ui-gallery.css` e `dev/bliss98-ui-gallery.js`.
- `index.html` carrega a folha. A galeria é a demonstração do kit e o File Seeker Bliss98 é o primeiro consumidor de produção, com adoção opt-in.
- A raiz opt-in é `.bliss98-ui`, limitada por `body[data-theme="bliss98"]`. `.bliss98-ui` é também o escopo dos tokens. O CSS não tem seletores de Platinum (`data-theme="blissos"`) ou Bliss X (`data-blissos-style="aqua"`).
- O CSS é somente de apresentação. Inputs nativos continuam sendo a fonte de valor, formulários, foco e entrada por teclado; comandos, navegação, persistência, seleção de arquivos, seleção real de abas e ações do Window Manager continuam pertencendo ao consumidor.
- O piloto mantém o sistema de arquivos virtual, estado de navegação/seleção, persistência e Window Manager existentes. Não cria chaves, dados ou handlers paralelos; Platinum e Bliss X continuam usando a apresentação legada do Seeker.

## API pública

O consumidor aplica `.bliss98-ui` ao contêiner temático e acrescenta somente as classes semânticas necessárias. Não reutilize classes `pui-*` ou `aqua-ui-*` no Bliss98.

| Família | Classes e estrutura pública | Contrato |
| --- | --- | --- |
| Buttons | `.b98-button`, `.b98-button-default`, `.b98-icon-button`, `.b98-toggle[aria-pressed]` | Botão HTML conserva evento e ação do consumidor. `:active` é transitório; `aria-pressed` representa estado latched. |
| Selection | `.b98-choice`, `.b98-choice-input`, `.b98-choice-mark`, `.b98-radio-mark`, `.b98-selected`, `[aria-selected]` | Checkboxes e radios nativos controlam valor e teclado. Labels associam o indicador ao input. |
| Navigation | `.b98-tabs`, `.b98-tab[role=tab]`, `.b98-tab-panel`, `.b98-disclosure`, `.b98-stepper` | Consumidor controla seleção/foco das abas; `details/summary` fornece disclosure nativo; stepper usa botões existentes. |
| Input | `.b98-input`, `.b98-textarea`, `.b98-select`, `.b98-popup` | Campos e select nativos permanecem editáveis e submetíveis. `.b98-popup` envolve um único select. |
| Menus | `.b98-menu` (`details`), `.b98-menu-list`, `.b98-menu-item`, `.b98-menu-separator` | Abertura/fechamento local usa o disclosure nativo; comandos e dismissal de menus de produção pertencem ao host. |
| Adjustment | `.b98-range` e `datalist` opcional | `input[type=range]` continua como valor e controle de teclado. A folha não liga sliders a áudio ou preferências. |
| Scrolling | `.b98-scroll-region` | Overflow e posição permanecem nativos; a folha apresenta a scrollbar clássica de 16 px no Chromium/WebKit. |
| Containers | `.b98-panel`, `.b98-group`, `.b98-well`, `.b98-separator`, `.b98-statusbar`, `.b98-status-cell` | Estrutura de conteúdo, legenda, separador e compartimentos de status; sem janela ou estado paralelo. |
| Collections | `.b98-listbox`, `[role=option]`, `.b98-table-wrap`, `.b98-table`, `tr[aria-selected]` | Seleção e foco pertencem ao consumidor. Overflow de tabela permanece local ao wrapper. |
| Indicators | `.b98-progress`, `.b98-indicator` | `progress` nativo comunica progresso determinado; o estado do indicador vem de `data-state`. |
| Window Controls | `.b98-window-controls`, `.b98-window-control[data-action="min|max|restore|close"]` | Aparência somente. Preservar os nós e handlers do Window Manager; o kit não minimiza, maximiza, restaura ou fecha janelas. |

Não há API JavaScript pública: não existe estado ou comportamento compartilhado a inicializar, destruir ou sincronizar. A galeria usa JavaScript somente para demonstrações locais de abas, stepper e seleção.

## Tokens e parâmetros

Os tokens vivem em `.bliss98-ui` e não são declarados em `:root` ou em `body` sem o tema Bliss98.

| Token / componente | Light | Dark |
| --- | --- | --- |
| `--b98-face` | `#C0C0C0` | `#2A2A2A` |
| `--b98-panel` | `#E9E9E9` | `#303030` |
| `--b98-well` | `#FFFFFF` | `#1B1B1B` |
| `--b98-ink` / `--b98-button-ink` / `--b98-check-ink` / `--b98-arrow-ink` / `--b98-window-ink` | `#111111` | `#E8E8E8` |
| `--b98-muted-ink` | `#505050` | `#B0B0B0` |
| `--b98-disabled-ink` | `#808080` | `#858585` |
| `--b98-border` | `#808080` | `#707070` |
| `--b98-selection` | `#000080` | `#7FA8FF` |
| `--b98-selected-ink` | `#FFFFFF` | `#10192A` |
| `--b98-focus` | `#111111` | `#E8E8E8` |
| `--b98-highlight` / `--b98-inner-highlight` | `#FFFFFF` / `#DFDFDF` | `#707070` / `#484848` |
| `--b98-shadow` / `--b98-deep-shadow` | `#808080` / `#202020` | `#171717` / `#000000` |
| `--b98-button-face` / `--b98-hover-face` / `--b98-pressed-face` | `#C0C0C0` / `#CCCCCC` / `#B0B0B0` | `#2A2A2A` / `#383838` / `#212121` |
| `--b98-check-well` | `#FFFFFF` | `#1B1B1B` |
| `--b98-tab-face` / `--b98-tab-active` | `#C0C0C0` / `#C0C0C0` | `#2A2A2A` / `#303030` |
| `--b98-menu-face` | `#C0C0C0` | `#2A2A2A` |
| `--b98-slider-track` / `--b98-slider-thumb` | `#B0B0B0` / `#C0C0C0` | `#474747` / `#404040` |
| `--b98-scroll-button` | `#C0C0C0` | `#343434` |
| `--b98-scroll-thumb` / `--b98-scroll-track` / `--b98-scroll-pattern` | `#C0C0C0` / `#FFFFFF` / `#C0C0C0` | `#424242` / `#202020` / `#393939` |
| `--b98-progress-fill` / `--b98-indicator-on` | `#000080` / `#22833B` | `#7FA8FF` / `#6FC984` |
| Typography | MS Sans Serif, Tahoma, Arial, sans-serif; 13 CSS px base | Same stack and size |
| Buttons | 24 px high; 10 px horizontal padding; 48 px minimum width; 2 px outer bevel; 1 px inner lines; square corners | Same geometry |
| Choice / tab / input | Choice 14 px with 1 px edge; check 8 × 5 px / 2 px stroke; radio dot 6 px. Tabs 24 px, 2 px lift, 7 px padding, 1 px gap, 2 px edge. Input 24 px / 2 px edge. | Same geometry |
| Range | 220 px reference width; 6 px track; 12 × 16 px thumb with 2 px bevel; 4 px ticks; square corners | Same geometry |
| Scrollbar | 16 px vertical and horizontal; 2 px bevel; triangular 8 px arrows; 18 px minimum thumb; 2 px checker pattern | Same geometry |
| Containers / status / progress | 1 px panel edge; status and row 23 px; progress 16 px with 8 px segments and 2 px gaps | Same geometry |
| Window controls | 17 × 16 px; 1 px normal gap plus 1 px before Close (2 px total); 8 px glyphs; 2 px stroke | Same geometry |

`scroll-demo-height: 180px` e `scroll-content-width: 500px` pertencem somente à demonstração da galeria. Não limitam a altura nem a largura do File Seeker. O CSS customiza a apresentação da scrollbar; o overflow nativo continua determinando alcance e posição em ambos os eixos.

Light/Dark vary surfaces, ink and selection colors without changing geometry. The CSS tokens and dimensions above map the supplied JSON values; the separate `--b98-border-dark` helper supports the drawn bevel and is not a JSON palette token.

Button press inverts the bevel. Minimize is a solid bar, Maximize an outlined square, Restore two overlapping squares, and Close a heavier cross. Buttons, fields, focus, disabled state, menus, collection selection and window controls are represented in both gallery modes.

## Validation and limits

The official gallery is a component sample, not a product application. It can exercise native checkbox/radio/select/range behavior, local tab/stepper/list demonstrations, focus and scrolling without owning runtime state. The Bliss98 File Seeker remains the first pilot for the Bliss98 kit. The later U.4-I Settings First Slice adopts only navigation and Language with the corresponding per-system kits; later Settings sections and other apps remain outside this slice and await separate scope/visual review.

## U.4-B98-I1 — File Seeker pilot

`renderBliss98SeekerContent()` supplies File, Edit, View, Go, Places, Tools and Help; grouped toolbar; address/breadcrumbs; search; contextual information; Icons/Details file area; and three status cells. `renderLegacySeekerContent()` remains the adapter for Platinum and Bliss X. The test exercises Computer/HD/Up, Back/Forward, search, Details, real TXT files, stored content and byte size, single/multiple selection, drag-and-drop into a folder, deletion, Trash and restore, plus window controls. The TXT editor keeps its own surface; the Seeker does not redesign it.

Generic Cut, Copy, Paste, Undo and Properties have no existing handler contract in Seeker. They remain unavailable in both menu and toolbar rather than being demo actions; the contextual panel projects available item metadata. This is a documented functional limitation, not an acceptance of those commands.

Automated results, runner limitations and capture locations are recorded in [ROADMAP.md](ROADMAP.md). The earlier focused I1 run passed 8/8. A later attempt after adding reload-persistence and horizontal-overflow assertions could not start the configured 4174 server (`listen EPERM`) and executed no tests; no I1 screenshots were produced in that attempt. Subsequent R5–R7 captures and validations are recorded below. R7 is now approved and closed within its own scope; P4 and the rest of U.4 remain open.

### U.4-B98-I1-R2 — visual correction implemented

The R1 review identified duplicated menu markup: the Window Manager already inserts the Seeker Menu Bar, while the first Bliss98 composition also rendered an inner copy. R2 uses only the Window Manager bar. The Toolbar has a distinct `b98-toolbar-button` family with grouped commands and local SVG icons; Views uses one dropdown. Address, breadcrumbs and compact search share the navigation row. Contextual information is integrated above the content and the status area has three compact cells. CSS rules are limited to `#win_seeker.b98-seeker-window` and Bliss98 tokens; Platinum and Bliss X keep their existing presentation.

VFS, history, selection, persistence and existing operations remain shared. Cut, Copy, Paste, Undo and Properties have no shared Seeker handler/contract and remain unavailable pending separate product decisions. The bundle was regenerated and module/bundle/test syntax checks passed. The single R2 Playwright attempt stopped before Chromium because the configured server could not listen on 4174 (`listen EPERM`). R2 interactions and requested captures were therefore not verified; implementation still awaits automated validation and DIEV's manual visual review.

### U.4-B98-I1-R3 — implementation and validation status

The Bliss98 Seeker keeps the single Window Manager Menu Bar and the R2 flat toolbar, grouped controls, shared Address/VFS, search, operations, history and persistence. R3 moves contextual information back to a left column beside the file area, keeps the current location visible, displays available selected-item details, and marks a known subtotal with `≥` when one or more sizes are unavailable. The 23 px status region remains three segments; the last segment places the location icon and label inline.

File > New, Views and Address popups are contained by a popup layer inside the owning Seeker window. Root popups and submenus are clamped to viewport edges and repositioned on resize; keyboard focus, Escape, arrow navigation, outside dismissal and app focus transfer are handled. Select All/Invert Selection and arrow/Space selection update the existing VFS-backed selection state. Cut, Copy, Paste, Undo and Properties remain unavailable without handlers. Window control dimensions and glyph presentation are locally scoped to `#win_seeker`; the Bliss98 Seeker alone receives the shared `3drotate.gif`, with animation preference and reduced-motion checks. The implementation does not introduce another VFS, selection store or Window Manager.

Static syntax checks passed for the four changed source modules, generated bundle and Seeker test; `git -c core.whitespace=cr-at-eol diff --check` passed. The official bundle script rebuilt the bundle from the 17 modules in `order.json`; CSS and bundle cache identifiers now end in `i1-r3`. The one directed Playwright attempt was stopped before Chromium because its configured server could not bind to `127.0.0.1:4174` (`listen EPERM`). No R3 tests or screenshots ran. The existing app registry/window store supports one Seeker window per app ID, so multiple simultaneous Seeker windows cannot be validated without a separate product/architecture change. R3 remains implemented with automated validation and visual acceptance pending; see the manual checklist and runner limitation in [ROADMAP.md](ROADMAP.md).

### U.4-B98-I1-R4 — route and menu refinements

The generic Bliss98 Seeker starts at Computer, derived from the current local profile name. HD presents the existing Applications, Documents, Recent Opened and Desktop locations as virtual references; item actions continue through the canonical app catalogue and VFS. The Address picker presents those real routes with the active destination selected, a full-well-width popup, themed icons and hierarchy indentation. File > New opens by pointer hover or explicit keyboard action; focus alone leaves it closed. The selected route, menu expansion, and focus states use the existing Seeker state and Window Manager. Its contextual well shares the content surface token in both modes; toolbar glyphs and location/status alignment are local `#win_seeker` refinements. No new UI Kit family or global selector is introduced. Syntax and bundle checks passed. Playwright could not resolve the missing local package because the npm registry name lookup returned `ENOTFOUND`; no browser test or screenshot ran. Automated and visual acceptance remain pending.

### U.4-B98-I1-R5 — views and Trash

The Bliss98 adapter now exposes Large Icons, Small Icons, List and Details through the existing `state.seeker` and keeps selection when switching modes. Details uses an explicit `colgroup`; each `<td>` remains a table cell so CSS cannot collapse browser column sizing. Name/Size/Type headers sort ordinary destinations; Trash uses Name/Original Location/Size/Type and only real VFS origin metadata. Long labels stay on one line and truncate; narrow windows scroll horizontally. The view menu and Toolbar use radio-style indicators and stay synchronized.

The Trash contextual panel replaces the wide Empty Trash action with a blue text link and translated guidance. The link disables when Trash is empty; restore guidance appears only for a selection accepted by the existing restore path. File > Restore uses the canonical VFS restore operation. New Trash moves add `trashOrigin` to the same VFS item; a known parent/folder location is restored with the existing ID/content, while missing legacy origin is Unknown and an unavailable parent is not redirected to Desktop. Empty Trash uses a confirmation rendered inside its owning window, initial No focus and once-only Yes handling; No, Escape and Close do not alter VFS data.

The confirmed Details sorting defect came from rubberband selection capturing pointerdown on non-file controls inside the file area. The helper now ignores interactive descendants, allowing table header buttons to sort. Focused Chromium tests passed 3/3 for all view modes, synchronization, sorting, Trash origin/restore and confirmation/cancel, plus 3/3 focused checks for the Details flow, TXT content/location after reload, and legacy Platinum/Bliss X templates in Light/Dark. Chromium 145 / Playwright 1.58.2 used isolated 4174 with a disposable context, external HTTP blocked and WebSockets closed. The initial server start returned `listen EPERM`; the authorized isolated run started successfully. The unfiltered 15-case spec run was stopped after R2/R4 assertions failed and was not a gate. The official bundle was generated from 17 modules; CSS and bundle cache IDs are `20261220-u4-b98-i1-r5`. Screenshots are outside the repository at `/private/tmp/bliss98-i1-r5-captures/`. No global gate was run. Visual acceptance by DIEV remains pending.

A separate retained R4 Light/Dark material check stopped at its animation-mark assertion: its DOM snapshot had an empty `.b98-seeker-brand` container. The renderer omits the image when animations are disabled or reduced motion is requested; the available artifact does not identify which condition applied. This leaves that R4 animation check inconclusive and is not evidence of an R5 regression. Retest it with the motion state explicit; it is not included in the passing 3/3 counts above.

### U.4-B98-I1-R6 — layout integrity and canonical dialog reuse

R6 corrects the list/details renderer split and restores native semantic table layout. Compact icon dimensions are scoped by view, and content remains inside the Seeker window during view, selection, search and sort changes. Empty Trash now uses the shared `BlissDialogs` lifecycle with an opt-in Bliss98 presentation; no parallel dialog markup/CSS remains. The R6 focused tests passed 4/4, covering view geometry and synchronization, Trash Details/restore, safe cancellation and confirmed emptying, and window containment. Related R3 tests passed 3/3; two R4 cases passed and two remain inconclusive. See the exact outcomes and captures in [ROADMAP.md](ROADMAP.md). DIEV visual acceptance is pending.

### U.4-B98-I1-R7 — view transitions and dialog finish — approved and closed

After each Seeker render, List geometry is recomputed only for List and removed for Details/icon modes. This keeps the modes independent while retaining shared view, selection and navigation state. The Bliss98 Empty Trash presentation uses the existing universal dialog service and canonical Bliss98 titlebar, window Close control and Push Buttons. It resets the generic dialog icon grid placement; a two-row icon span is limited to dialogs with input/progress. A dialog-scoped focus rule preserves the kit's dotted focus indicator over the default-button outline. Directed Chromium checks passed 2/2. DIEV approved the six manual R7 criteria (6/6), distinct from the automated result; R7 is approved and closed. The global gate was not run, and the full P3/U.4 remain open. See the measured scenarios and capture paths in [ROADMAP.md](ROADMAP.md).

### U.4-B98-I1-R8 — Pixel Classic Seeker toolbar — approved and closed

The ten Seeker toolbar controls use the approved Pixel Classic presentation: minimum width 56 px, height 46 px, 20 px icon area, 11 px label, 4 px icon/label gap, 1 px bevel and 5 px group spacing. `B98_SEEKER_TOOLBAR_ICON_REGISTRY` maps Back to `arrow-big-left.svg`, Forward to `arrow-big-right.svg`, Up to `folder-up.svg`, Cut to `scissors.svg`, Copy to `files.svg`, Paste to `clipboard-list.svg`, Undo to `undo-2.svg`, Delete to `x.svg` and Properties to `file-check-2.svg`. The nine local SVG files are under `assets/themes/bliss98/icons/seeker-toolbar/`; their supplied geometry is preserved in `#icon` groups, the manifest maps command/nodes, and `LUCIDE-LICENSE.txt` retains the Lucide 1.8.0 ISC and Feather MIT terms. The runtime references these files with inline `<use>` and `currentColor`, and preserves existing command IDs, handlers and disabled availability. Views remains four independent solid tiles with visible spacing and per-tile reflections. Its active accent fills only tile interiors/reflections; the chevron stays neutral and the diffuse grid halo is removed. Normal is transparent, hover/focus raised, pressed inverted with a 1 px inner shift, and disabled keeps transparent background/border with gray embossed glyph and label. Narrow windows keep the toolbar horizontally scrollable. No commands, persisted state or VFS data were added. Rules are scoped to the Bliss98 Seeker.

After DIEV rejected the nine legacy glyphs in the first runtime review, the correction group passed 5/5 in isolated headless Playwright 1.58.2 / Chromium 145.0.7632.6 on port 4174 with disposable session data; a final R8-only capture run passed 1/1. The R8 check compared each local SVG with its manifest, verified the rendered `<use>` references and bounds, and checked state styling. The group also covered accent from Settings, keyboard/menu, resize, four views, R7 transitions and Empty Trash, and unchanged Platinum/Aqua templates in Light/Dark. Capture evidence for Normal, Hover, Pressed and Disabled in both themes and enlarged Views details is in `/private/tmp/bliss98-i1-r8-correction-captures/`. DIEV then approved the six manual criteria (6/6), distinct from automation; R8 is approved and closed only in its scope. Syntax, bundle integrity and directed whitespace were approved; the global gate was not run. The dated M.5 asset snapshot remains historical and unchanged; this R8 subsection is the current inventory record for the nine SVGs, manifest and license. R7/DEC-096 remain closed. At the time of this R8 record, P4 had not started; U.4 remained open and TD-005 unchanged.

### U.4-B98-P4 — directed validation record

The confirmed mouse conflict was addressed by recording hover activation in the shared `state.menuOpen` record. Pointer hover transfers an open window menu to a different trigger; the first click on that trigger keeps it open, and a later click closes it. Keyboard opening, Escape, outside-click dismissal and submenu behavior retain their existing contracts. No temporary delay or click lock was introduced. The distributed bundle was rebuilt from 17 modules; cache token: `20261223-u4-b98-p4-menu-r1`.

The final focused checks passed: menu/keyboard regressions 7/7; the matching Bliss98 Dark Mode hover/click sequence 1/1; complete File Seeker suite 30/30; additional Platinum/Bliss X global-menu compatibility check 1/1 in Light/Dark; final Go → Places capture retest 1/1; and the complete UI Kit suite 5/5. Indicator coverage verifies the native progress value and max, plus active/neutral state tokens and computed colors in Light and Dark. Full-page gallery captures and Seeker Light/Dark/hover-open captures are in `/Users/dieverson/.codex/visualizations/2026/12/15/01a27b01-5bdb-7612-be0a-2bf19a89b7fd/BLISS-U4-B98-P4/`. Tests ran in isolated headless Chromium on 4174 with disposable data, external HTTP blocked and WebSockets closed; 4173 was preserved. No global gate was run. At that checkpoint, automation was complete while final P4 visual acceptance was still pending; DIEV later granted acceptance as recorded below.


### U.4-B98-P4 — final Address and Search refinement — APPROVED & CLOSED

The Bliss98 Seeker Address button retains its 21 × 21 px classic bevel and existing hit area/handler, with a centered 7 × 4 px solid down triangle. Search uses the supplied Lucide geometry as a local SVG `<use>` from `assets/themes/bliss98/icons/seeker-toolbar/search.svg`; the adjacent `LUCIDE-LICENSE.txt` applies. Its 16 × 16 px viewport inherits the Seeker's existing muted-ink Light/Dark token. Explicit symbol-group fill/stroke attributes are required so the external `<use>` preserves the thin magnifier rather than rendering a filled dot. Scope is limited to `#win_seeker` in Bliss98; Platinum and Bliss X remain unchanged.

The final directed Chromium check passed 1/1 on isolated 4174, using a disposable profile, external-request blocking and closed WebSockets. It checks triangle/button bounds, Search asset/geometry/bounds/color, dropdown open/close, and search filtering in Light and Dark. The JS bundle was regenerated from 17 modules; source and bundle syntax plus directed whitespace passed. DIEV concedeu aceite visual final e encerrou a P4 neste escopo. Os grupos automatizados permanecem separados: File Seeker 30/30, UI Kit 5/5, menus/teclado 7/7, matriz de animação 4/4 e refinamento Address/Search 1/1. Não houve gate global; compatibilidade Bliss98 Dark, Platinum e Bliss X consta no registro P4. Capturas close-up estão em `/Users/dieverson/.codex/visualizations/2026/12/15/01a27b01-5bdb-7612-be0a-2bf19a89b7fd/BLISS-U4-B98-P4-Address-Search/`. U.4 permanece aberta; U.4-I iniciou com a fatia de navegação/Language do Settings e aguarda revisão visual. R7/R8, DEC-096/097/098 e TD-005 permanecem preservadas.

## U.4-I — Settings Appearance consumer

A navegação das tabs e a área de conteúdo Appearance reutilizam `.b98-tabs`, `.b98-tab`, `.b98-tab-panel` e `.b98-scroll-region`. A tab ativa recebe elevação, compartilhando a superfície do painel e removendo a linha de separação sem alterar a altura do contêiner nem deslocar conteúdo. Os tokens de Light usam face/surface #C0C0C0, highlight #FFFFFF e shadow #0A0A0A; Dark permanece com a paleta anterior. Botões genéricos das opções recebem `.b98-button`; cards de preview de tema/wallpaper seguem específicos de Settings. Persistência imediata dos handlers permanece; Apply/Cancel não foi adicionado. Validação direta Chromium headless passou na variante Bliss98 Light e Dark; o resultado dos seis cenários e o estado de revisão estão em `ROADMAP.md`.

Na revisão R2, a baseline sob as tabs é um highlight retangular de 2 px desenhado pela tablist. A tab ativa fica acima da linha, usa a superfície do painel e cobre somente sua junção; strokes superiores e laterais usam as cores canônicas sem junções de borda diagonais. Tabs inativas não pintam sombra inferior, e o stroke direito da tab imediatamente anterior à selecionada fica transparente. O painel conserva uma única moldura estrutural. As medições de pixels Light/Dark e as capturas R2 estão em `ROADMAP.md`. A aprovação final de DIEV do Settings está registrada em DEC-103; esse aceite não encerra a integração cross-system restante.

#### U.4-I — Final pixel-level correction

A inspeção isolada da aba intermediária confirmou que `calc(100% - 1px)` ainda deixava um pixel de superfície sem highlight no encontro com a baseline. O stroke esquerdo da tab ativa agora preenche os 100% da caixa da própria tab, cujo limite termina na linha do painel. A primeira tab conserva sua regra explícita de altura integral; o stroke direito continua em `calc(100% - 2px)` e a geometria inativa não mudou. A verificação de pixel passou para General, Appearance e Performance em Light/Dark; o destaque inferior do painel e a ausência de relevo inferior nas tabs inativas permanecem.

## U.4-I — Settings Sounds consumer

Master Volume, Music e System Sounds usam o slider canônico `.b98-range` com os labels existentes ligados por `aria-labelledby`. System Sounds usa `.b98-button.b98-toggle` e mantém o estado persistente em `aria-pressed`; suas preferências e handlers continuam no Settings. A suíte focada `settings-sounds-kit.spec.mjs` passou em Bliss98 Light/Dark, comparando os estilos computados com a galeria e verificando teclado, mouse, persistência e valores mínimo, médio e máximo. DIEV concedeu o aceite visual definitivo de Sounds nos três sistemas em Light/Dark; a reprodução de áudio não foi validada auditivamente.


## U.4-I — Settings System & Animations: boolean latched controls

Fullscreen, Glow, Scanlines, Old CRT, Animations e App open animation no Settings Bliss98 usam o botão canônico `.b98-button.b98-toggle` com `aria-pressed`. Off usa o bevel elevado; On usa o relevo pressionado e texto em negrito conforme a regra da galeria. O controle conserva uma largura compacta de 84 CSS px somente dentro do Settings para evitar variação entre rótulos localizados. IDs, handlers e persistência permanecem no consumidor. System e Clock Format são seleções separadas, não controles booleanos. A folha global não altera outros consumidores Bliss98. Validação automatizada focada 6/6 nas seis combinações sistema/modo; DIEV posteriormente concedeu o aceite visual definitivo de System e Animations/Performance, registrado no Roadmap.
