# BLISS Aqua UI Kit

**Estado:** B.3 e B.3.1 aprovadas por DIEV. Reteste manual B.3.1: **21/21** — Visual Corrections 6/6, Navigation & Interaction 4/4, Focus Ring 7/7, Non-Regression 4/4. Os **46 componentes** universais estão aprovados; o tamanho do Bevel Button foi confirmado e preservado.  
**Fonte visual aprovada:** Aqua UI Visual Lab v2.1 (`BLISS-Aqua-UI-Lab-Project (2).json`).  
**SHA-256 da fonte:** `b0b3c2cfb8098cab6593068aa88bc6111f40459ba24e4a2219b3ac3d09b3f6a4`  
**Cobertura:** 46 componentes aprovados, 161 partes editáveis, Light e Dark.

## Fonte canônica e escopo

- CSS canônico: `assets/themes/aqua/css/aqua-ui-kit.css`, baseado no campo `css` aprovado, sem reconstruir valores dos objetos `modes`. As declarações mantêm os valores do export; os seletores da regra de movimento reduzido receberam o ancestral Aqua exigido pelo isolamento entre temas.
- Comportamentos compartilhados: `assets/js/modules/11-aqua-ui-kit.js`, listado em `assets/js/modules/order.json` e incluído no bundle normal.
- Contrato de tema: `body[data-theme="blissos"][data-blissos-style="aqua"]`; Light é o modo base quando `data-blissos-mode` não é `dark`, e Dark usa `data-blissos-mode="dark"`.
- `index.html` carrega a folha canônica; o JSON do Visual Lab não é dependência de runtime.
- Os seis PNGs são referências visuais e não são distribuídos como superfícies de produção. Os 28 SVGs vetoriais aprovados embutidos nas regras do Directional Thumb permanecem no CSS.
- Revisões B.3.1 preservam o JSON v2.1 como histórico; os novos valores ficam registrados nesta documentação e no CSS canônico.
- B.3 disponibiliza componentes reutilizáveis e não migra os controles existentes de Game Center, iCal, Contacts, Media Player, Dock, Seeker ou Settings.

## Aprovação B.3.1

DIEV aprovou integralmente os refinamentos após validação manual de 21/21: Visual Corrections 6/6, Navigation & Interaction 4/4, Focus Ring 7/7 e Non-Regression 4/4. A validação cobre os 46 componentes do kit e confirma que o tamanho aprovado do Bevel Button foi preservado. As correções de Tick Marks, alinhamento Checkbox/Radio, seleção Breadcrumbs, estados Back/Forward independentes, Focus Ring condicionado à modalidade de entrada e Combo Box Light-only estão aprovadas; o acabamento Dark do Combo Box permanece como antes. O JSON v2.1 continua sendo o snapshot histórico da fonte visual.

## Contrato público

Use as classes semânticas `aqua-ui-*` abaixo com a estrutura de cada componente. Em consumidores reais, use `id`, `name` e `<label>` únicos e conecte dados e ações reais. Classes da galeria como `gallery-*`, `menu-fixture` e `range-fixture` são apenas de desenvolvimento.

| Família | Componente | Classe pública | Partes | Dependências |
| --- | --- | --- | ---: | --- |
| Buttons | Push Button | `aqua-ui-push` | 1 | — |
| Buttons | Default Button | `aqua-ui-default` | 1 | — |
| Buttons | Gradient Button | `aqua-ui-gradient` | 1 | — |
| Buttons | Textured Button | `aqua-ui-textured` | 1 | — |
| Buttons | Recessed Button | `aqua-ui-recessed` | 1 | — |
| Buttons | Round Rect | `aqua-ui-round-rect` | 1 | — |
| Buttons | Rounded Text | `aqua-ui-rounded-text` | 1 | — |
| Buttons | Square Button | `aqua-ui-square` | 1 | — |
| Buttons | Bevel Button | `aqua-ui-bevel` | 1 | — |
| Buttons | Icon Button | `aqua-ui-icon` | 1 | — |
| Buttons | Help Button | `aqua-ui-help` | 1 | — |
| Buttons | Disclosure Button | `aqua-ui-disclosure` | 1 | — |
| Navigation | Back / Forward | `aqua-ui-back-forward` | 3 | — |
| Navigation | Segmented Control | `aqua-ui-segmented` | 3 | — |
| Navigation | Tabs | `aqua-ui-tabs` | 3 | — |
| Navigation | Breadcrumbs | `aqua-ui-breadcrumbs` | 3 | — |
| Navigation | Toolbar Buttons | `aqua-ui-toolbar-buttons` | 3 | — |
| Menus | Pop-Up Menu | `aqua-ui-popup` | 11 | — |
| Menus | Pull-Down Menu | `aqua-ui-pulldown` | 11 | — |
| Menus | Dropdown | `aqua-ui-dropdown` | 11 | — |
| Menus | Settings Gear | `aqua-ui-settings-gear` | 11 | volume |
| Menus | Context Menu | `aqua-ui-context-menu` | 11 | — |
| Menus | Submenu / Items | `aqua-ui-submenu` | 11 | — |
| Sliders | Horizontal Slider | `aqua-ui-slider-horizontal` | 3 | — |
| Sliders | Vertical Slider | `aqua-ui-slider-vertical` | 3 | — |
| Sliders | Directional Thumb | `aqua-ui-slider-directional` | 3 | — |
| Sliders | Tick Marks | `aqua-ui-slider-ticks` | 3 | — |
| Sliders | Volume Slider | `aqua-ui-volume` | 3 | — |
| Scrollbars | Vertical Scrollbar | `aqua-ui-scroll-vertical` | 5 | — |
| Scrollbars | Horizontal Scrollbar | `aqua-ui-scroll-horizontal` | 5 | — |
| Scrollbars | Overlay Scrollbar | `aqua-ui-scroll-overlay` | 5 | — |
| Inputs | Text Field | `aqua-ui-text-field` | 1 | — |
| Inputs | Search Field | `aqua-ui-search-field` | 4 | — |
| Inputs | Combo Box | `aqua-ui-combo-box` | 7 | — |
| Inputs | Number Input | `aqua-ui-number` | 1 | — |
| Inputs | Stepper | `aqua-ui-stepper` | 3 | — |
| Inputs | Text Area | `aqua-ui-textarea` | 1 | — |
| Selection | Checkbox | `aqua-ui-checkbox` | 3 | — |
| Selection | Radio Button | `aqua-ui-radio` | 3 | — |
| Selection | Switch | `aqua-ui-switch` | 4 | — |
| Selection | List Selection | `aqua-ui-list-selection` | 3 | — |
| Selection | Focus Ring | `aqua-ui-focus-ring` | 1 | — |
| Indicators | Progress Bar | `aqua-ui-progress` | 2 | — |
| Indicators | Indeterminate Progress | `aqua-ui-indeterminate` | 2 | — |
| Indicators | Level Indicator | `aqua-ui-level` | 2 | — |
| Indicators | Loading Spinner | `aqua-ui-spinner` | 1 | — |

## Estruturas aprovadas e partes

O HTML abaixo reproduz a amostra `markup` aprovada no JSON. É uma estrutura de referência; conteúdos e valores de demonstração devem ser conectados ao consumidor.

### Buttons — Push Button

Classe: `aqua-ui-push`

```html
<button type="button" class="aqua-ui-push">Cancel</button>
```

Partes:
- **Button**

### Buttons — Default Button

Classe: `aqua-ui-default`

```html
<button type="button" class="aqua-ui-default">OK</button>
```

Partes:
- **Button**

### Buttons — Gradient Button

Classe: `aqua-ui-gradient`

```html
<button type="button" class="aqua-ui-gradient">Gradient Button</button>
```

Partes:
- **Button**

### Buttons — Textured Button

Classe: `aqua-ui-textured`

```html
<button type="button" class="aqua-ui-textured">Textured Button</button>
```

Partes:
- **Button**

### Buttons — Recessed Button

Classe: `aqua-ui-recessed`

```html
<button type="button" class="aqua-ui-recessed">Recessed Button</button>
```

Partes:
- **Button**

### Buttons — Round Rect

Classe: `aqua-ui-round-rect`

```html
<button type="button" class="aqua-ui-round-rect">Round Rect</button>
```

Partes:
- **Button**

### Buttons — Rounded Text

Classe: `aqua-ui-rounded-text`

```html
<button type="button" class="aqua-ui-rounded-text">Rounded Text</button>
```

Partes:
- **Button**

### Buttons — Square Button

Classe: `aqua-ui-square`

```html
<button type="button" class="aqua-ui-square">＋</button>
```

Partes:
- **Button**

### Buttons — Bevel Button

Classe: `aqua-ui-bevel`

```html
<button type="button" class="aqua-ui-bevel">★</button>
```

Partes:
- **Button**

### Buttons — Icon Button

Classe: `aqua-ui-icon`

```html
<button type="button" class="aqua-ui-icon">⚙</button>
```

Partes:
- **Button**

### Buttons — Help Button

Classe: `aqua-ui-help`

```html
<button type="button" class="aqua-ui-help">?</button>
```

Partes:
- **Button**

### Buttons — Disclosure Button

Classe: `aqua-ui-disclosure`

```html
<button type="button" class="aqua-ui-disclosure">▾</button>
```

Partes:
- **Button**

### Navigation — Back / Forward

Classe: `aqua-ui-back-forward`

```html
<div class="aqua-ui-back-forward" role="group"><button type="button" aria-pressed="false">◀</button><button type="button" aria-pressed="false">▶</button></div>
```

Partes:
- **Group**
- **Segment** — ` button`
- **Selected segment** — ` button[aria-pressed="true"]`

### Navigation — Segmented Control

Classe: `aqua-ui-segmented`

```html
<div class="aqua-ui-segmented" role="group"><button type="button" aria-pressed="false">1</button><button type="button" aria-pressed="true">2</button><button type="button" aria-pressed="false">3</button></div>
```

Partes:
- **Group**
- **Segment** — ` button`
- **Selected segment** — ` button[aria-pressed="true"]`

### Navigation — Tabs

Classe: `aqua-ui-tabs`

```html
<div class="aqua-ui-tabs" role="group"><button type="button" aria-pressed="true">General</button><button type="button" aria-pressed="false">Sound</button><button type="button" aria-pressed="false">View</button></div>
```

Partes:
- **Group**
- **Segment** — ` button`
- **Selected segment** — ` button[aria-pressed="true"]`

### Navigation — Breadcrumbs

Classe: `aqua-ui-breadcrumbs`

```html
<div class="aqua-ui-breadcrumbs" role="group"><button type="button" aria-pressed="true">Mac</button><button type="button" aria-pressed="false">Applications</button><button type="button" aria-pressed="false">Utilities</button></div>
```

Partes:
- **Group**
- **Segment** — ` button`
- **Selected segment** — ` button[aria-pressed="true"]`

### Navigation — Toolbar Buttons

Classe: `aqua-ui-toolbar-buttons`

```html
<div class="aqua-ui-toolbar-buttons" role="group"><button type="button" aria-pressed="false">＋</button><button type="button" aria-pressed="false">↻</button><button type="button" aria-pressed="false">★</button></div>
```

Partes:
- **Group**
- **Segment** — ` button`
- **Selected segment** — ` button[aria-pressed="true"]`

### Menus — Pop-Up Menu

Classe: `aqua-ui-popup`

```html
<div class="aqua-ui-popup menu-fixture"><button type="button" aria-expanded="true">Item 1 <span aria-hidden="true">▾</span></button><div class="menu-panel"><button class="menu-item" type="button">Item 1</button><button class="menu-item" type="button">Item 2</button><button class="menu-item" type="button">Item 3</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

### Menus — Pull-Down Menu

Classe: `aqua-ui-pulldown`

```html
<div class="aqua-ui-pulldown menu-fixture"><button type="button" aria-expanded="true">Actions <span aria-hidden="true">▾</span></button><div class="menu-panel"><button type="button" class="menu-item">✓ Show details <span>⌘1</span></button><button type="button" class="menu-item">Preferences…</button><hr><button type="button" class="menu-item" disabled>Unavailable</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

### Menus — Dropdown

Classe: `aqua-ui-dropdown`

```html
<div class="aqua-ui-dropdown menu-fixture"><button type="button" aria-expanded="true">Options <span aria-hidden="true">▾</span></button><div class="menu-panel"><button type="button" class="menu-item">✓ Show details <span>⌘1</span></button><button type="button" class="menu-item">Preferences…</button><hr><button type="button" class="menu-item" disabled>Unavailable</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

### Menus — Settings Gear

Classe: `aqua-ui-settings-gear`

```html
<div class="aqua-ui-settings-gear menu-fixture"><button type="button" aria-expanded="true">⚙ <span aria-hidden="true">▾</span></button><div class="menu-panel"><div class="lab-menu-volume">Volume <input class="aqua-ui-volume" name="demo-volume" type="range" min="0" max="100" value="50"></div><button class="menu-item" type="button" aria-pressed="false">Mute</button><hr><button class="menu-item" type="button">Credits…</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

Dependências: volume.

### Menus — Context Menu

Classe: `aqua-ui-context-menu`

```html
<div class="aqua-ui-context-menu menu-fixture"><button type="button" aria-expanded="true">Context <span aria-hidden="true">▾</span></button><div class="menu-panel"><button type="button" class="menu-item">✓ Show details <span>⌘1</span></button><button type="button" class="menu-item">Preferences…</button><hr><button type="button" class="menu-item" disabled>Unavailable</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

### Menus — Submenu / Items

Classe: `aqua-ui-submenu`

```html
<div class="aqua-ui-submenu menu-fixture"><button type="button" aria-expanded="true">View <span aria-hidden="true">▾</span></button><div class="menu-panel"><button class="menu-item" type="button">✓ Show details</button><button class="menu-item submenu-trigger" type="button">More <span>▸</span></button><div class="nested-menu" hidden><button class="menu-item" type="button">Item A</button><button class="menu-item" type="button">Item B</button></div><hr><button class="menu-item" disabled>Unavailable</button></div></div>
```

Partes:
- **Layout**
- **Trigger** — ` > button`
- **Menu panel** — ` .menu-panel`
- **Menu item** — ` .menu-item`
- **Highlighted item** — ` .menu-item:is(:hover,:focus-visible)`
- **Separator** — ` hr`
- **Disabled item** — ` .menu-item:disabled`
- **Nested menu** — ` .nested-menu`
- **Volume row** — ` .lab-menu-volume`
- **Volume range** — ` .lab-menu-volume input`
- **Hidden menu** — ` :is(.menu-panel,.nested-menu)[hidden]`

### Sliders — Horizontal Slider

Classe: `aqua-ui-slider-horizontal`

```html
<div class="range-fixture"><input class="aqua-ui-slider-horizontal" name="demo-range" type="range" min="0" max="100" value="50" aria-label="Horizontal Slider"><output>50%</output></div>
```

Partes:
- **Range input**
- **Track** — `::-webkit-slider-runnable-track`
- **Thumb** — `::-webkit-slider-thumb`

### Sliders — Vertical Slider

Classe: `aqua-ui-slider-vertical`

```html
<div class="range-fixture"><input class="aqua-ui-slider-vertical" name="demo-range" type="range" min="0" max="100" value="50" aria-label="Vertical Slider"><output>50%</output></div>
```

Partes:
- **Range input**
- **Track** — `::-webkit-slider-runnable-track`
- **Thumb** — `::-webkit-slider-thumb`

### Sliders — Directional Thumb

Classe: `aqua-ui-slider-directional`

```html
<div class="range-fixture"><input class="aqua-ui-slider-directional" name="demo-range" type="range" min="0" max="100" value="50" aria-label="Directional Thumb"><output>50%</output></div>
```

Partes:
- **Range input**
- **Track** — `::-webkit-slider-runnable-track`
- **Thumb** — `::-webkit-slider-thumb`

### Sliders — Tick Marks

Classe: `aqua-ui-slider-ticks`

```html
<div class="range-fixture"><input class="aqua-ui-slider-ticks" name="demo-range" type="range" min="0" max="100" value="50" aria-label="Tick Marks"><div class="tickmarks">│　│　│　│　│</div><output>50%</output></div>
```

Partes:
- **Range input**
- **Track** — `::-webkit-slider-runnable-track`
- **Thumb** — `::-webkit-slider-thumb`

### Sliders — Volume Slider

Classe: `aqua-ui-volume`

```html
<div class="range-fixture"><input class="aqua-ui-volume" name="demo-range" type="range" min="0" max="100" value="50" aria-label="Volume Slider"><output>50%</output></div>
```

Partes:
- **Range input**
- **Track** — `::-webkit-slider-runnable-track`
- **Thumb** — `::-webkit-slider-thumb`

### Scrollbars — Vertical Scrollbar

Classe: `aqua-ui-scroll-vertical`

```html
<div class="aqua-ui-scroll-vertical" tabindex="0" aria-label="Área rolável"><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 1</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 2</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 3</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 4</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 5</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 6</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 7</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 8</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 9</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 10</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 11</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 12</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 13</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 14</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 15</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 16</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 17</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 18</div></div>
```

Partes:
- **Scroll container**
- **Scrollbar** — `::-webkit-scrollbar`
- **Track** — `::-webkit-scrollbar-track`
- **Thumb** — `::-webkit-scrollbar-thumb`
- **Corner** — `::-webkit-scrollbar-corner`

### Scrollbars — Horizontal Scrollbar

Classe: `aqua-ui-scroll-horizontal`

```html
<div class="aqua-ui-scroll-horizontal" tabindex="0" aria-label="Área rolável"><div style="width:530px; padding:12px 8px;white-space:nowrap">Applications　 Documents　 Music　 Games　 Settings　 Wallpapers　 Videos</div></div>
```

Partes:
- **Scroll container**
- **Scrollbar** — `::-webkit-scrollbar`
- **Track** — `::-webkit-scrollbar-track`
- **Thumb** — `::-webkit-scrollbar-thumb`
- **Corner** — `::-webkit-scrollbar-corner`

### Scrollbars — Overlay Scrollbar

Classe: `aqua-ui-scroll-overlay`

```html
<div class="aqua-ui-scroll-overlay" tabindex="0" aria-label="Área rolável"><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 1</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 2</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 3</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 4</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 5</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 6</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 7</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 8</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 9</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 10</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 11</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 12</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 13</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 14</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 15</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 16</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 17</div><div style="padding:5px 10px;border-bottom:1px solid #8882">Item 18</div></div>
```

Partes:
- **Scroll container**
- **Scrollbar** — `::-webkit-scrollbar`
- **Track** — `::-webkit-scrollbar-track`
- **Thumb** — `::-webkit-scrollbar-thumb`
- **Corner** — `::-webkit-scrollbar-corner`

### Inputs — Text Field

Classe: `aqua-ui-text-field`

```html
<input class="aqua-ui-text-field" name="demo-text" type="text" value="This is a text field.">
```

Partes:
- **Field**

### Inputs — Search Field

Classe: `aqua-ui-search-field`

```html
<label class="aqua-ui-search-field"><svg class="search-glyph" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="5.5" r="4"/><path d="M7 8.5 2.5 13"/></svg><input type="search" name="demo-search" placeholder="Search" aria-label="Search"></label>
```

Partes:
- **Pill / container**
- **Input** — ` input`
- **Magnifier** — ` .search-glyph`
- **Placeholder** — ` input::placeholder`

### Inputs — Combo Box

Classe: `aqua-ui-combo-box`

```html
<div class="aqua-ui-combo-box"><input type="text" name="demo-combo" value="Item 1" aria-label="Combo Box" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="demo-combo-options"><button type="button" class="combo-trigger" aria-label="Show options" aria-expanded="false" aria-controls="demo-combo-options"><span class="combo-arrow" aria-hidden="true"></span></button><div class="combo-options" id="demo-combo-options" role="listbox" hidden><button type="button" role="option" data-combo-option="Item 1">Item 1</button><button type="button" role="option" data-combo-option="Item 2">Item 2</button><button type="button" role="option" data-combo-option="Item 3">Item 3</button></div></div>
```

Partes:
- **Field / container**
- **Input** — ` > input`
- **Arrow box** — ` > button`
- **Arrow** — ` > button .combo-arrow`
- **Options panel** — ` .combo-options`
- **Option** — ` .combo-options button`
- **Highlighted option** — ` .combo-options button:is(:hover,:focus-visible)`

### Inputs — Number Input

Classe: `aqua-ui-number`

```html
<input class="aqua-ui-number" type="number" name="demo-number" value="3" min="0" max="100">
```

Partes:
- **Field**

### Inputs — Stepper

Classe: `aqua-ui-stepper`

```html
<div class="aqua-ui-stepper"><input name="demo-step" type="number" min="0" max="100" value="5"><span class="step-buttons"><button type="button" data-step="1">▲</button><button type="button" data-step="-1">▼</button></span></div>
```

Partes:
- **Input** — ` input`
- **Stepper group** — ` .step-buttons`
- **Arrow button** — ` button`

### Inputs — Text Area

Classe: `aqua-ui-textarea`

```html
<textarea class="aqua-ui-textarea" name="demo-area" rows="4">This is a text view.
Edit this text.</textarea>
```

Partes:
- **Field**

### Selection — Checkbox

Classe: `aqua-ui-checkbox`

```html
<label class="check-fixture"><input class="aqua-ui-checkbox" type="checkbox" name="demo-check" checked> Checkbox</label>
```

Partes:
- **Checkbox**
- **Checked box** — `:checked`
- **Check mark** — `:checked::after`

### Selection — Radio Button

Classe: `aqua-ui-radio`

```html
<div class="radio-fixture"><label><input class="aqua-ui-radio" type="radio" name="demo-radio" checked> Option 1</label><label><input class="aqua-ui-radio" type="radio" name="demo-radio"> Option 2</label></div>
```

Partes:
- **Radio**
- **Checked radio** — `:checked`
- **Dot** — `:checked::after`

### Selection — Switch

Classe: `aqua-ui-switch`

```html
<label class="check-fixture"><input class="aqua-ui-switch" type="checkbox" role="switch" name="demo-switch" checked> Enabled</label>
```

Partes:
- **Switch**
- **Checked switch** — `:checked`
- **Thumb** — `::after`
- **Checked thumb** — `:checked::after`

### Selection — List Selection

Classe: `aqua-ui-list-selection`

```html
<div class="aqua-ui-list-selection" role="listbox"><button role="option" aria-selected="true">Selected item</button><button role="option" aria-selected="false">Other item</button><button role="option" aria-selected="false">Third item</button></div>
```

Partes:
- **List**
- **Row** — ` button`
- **Selected row** — ` button[aria-selected="true"]`

### Selection — Focus Ring

Classe: `aqua-ui-focus-ring`

```html
<button class="aqua-ui-focus-ring" type="button">Focus</button>
```

Partes:
- **Focused button**

### Indicators — Progress Bar

Classe: `aqua-ui-progress`

```html
<div class="aqua-ui-progress" role="progressbar" aria-valuenow="65" aria-valuemin="0" aria-valuemax="100" aria-label="Progress Bar"><div class="fill"></div></div>
```

Partes:
- **Track**
- **Fill** — ` .fill`

### Indicators — Indeterminate Progress

Classe: `aqua-ui-indeterminate`

```html
<div class="aqua-ui-indeterminate" role="progressbar"  aria-valuemin="0" aria-valuemax="100" aria-label="Indeterminate Progress"><div class="fill"></div></div>
```

Partes:
- **Track**
- **Fill** — ` .fill`

### Indicators — Level Indicator

Classe: `aqua-ui-level`

```html
<div class="aqua-ui-level" role="progressbar" aria-valuenow="65" aria-valuemin="0" aria-valuemax="100" aria-label="Level Indicator"><div class="fill"></div></div>
```

Partes:
- **Track**
- **Fill** — ` .fill`

### Indicators — Loading Spinner

Classe: `aqua-ui-spinner`

```html
<div class="aqua-ui-spinner" role="status" aria-label="Loading"></div>
```

Partes:
- **Spinner**

## Estados e modos

O CSS aprovado cobre, conforme cada componente, normal, hover, pressed, selected, foco visível, disabled e inativo; componentes aplicáveis também suportam checked/unchecked e expanded/collapsed. Use estados HTML reais (`:hover`, `:active`, `:focus-visible`, `:disabled`, `[aria-pressed]`, `[aria-selected]`, `[aria-expanded]`, `:checked`). Nem todo estado se aplica a todo componente. Para inativo, o kit reconhece `.window[data-active="0"]`.

Light usa o modo base sem `data-blissos-mode="dark"`; Dark é `data-blissos-mode="dark"`. A alternância deve usar o atributo existente do BlissOS, sem criar um sistema paralelo de temas.

## API de comportamento compartilhado

A API fica em `window.BlissAquaUIKit` e é fornecida pelo módulo `11-aqua-ui-kit.js`:

- `init(root = document)`: prepara relações ARIA/IDs auxiliares e instala handlers delegados; é idempotente por raiz e atende conteúdo inserido dinamicamente.
- `destroy(root = document)`: remove os handlers dessa raiz antes de descartá-la.
- `setValueIndicator(element, value)`: para `.aqua-ui-progress` ou `.aqua-ui-level`, atualiza `aria-valuenow` e a largura de `.fill`, limitando o valor por `aria-valuemin`/`aria-valuemax`; retorna `false` para entrada incompatível.

Eventos customizados borbulham e expõem dados em `event.detail`:

- `aqua-ui:change`: alterações de seleção em tabs/segmentos/listas/combo/stepper e mudanças em checkbox/radio/range.
- `aqua-ui:action`: ativação de item de menu e toggle da toolbar; o consumidor executa somente ações reais.
- `aqua-ui:navigate`: Back/Forward emite `direction: "back" | "forward"`; o consumidor conecta ao histórico real.
- `aqua-ui:toggle`: abertura/fechamento de menus, submenus e combo box.

O kit não executa ações de produto, não persiste preferências e não define valores reais de volume, navegação ou progresso. Componentes de menu/settings são genéricos; conecte apenas capabilities reais. O JSON define `native: inherit` para os dez casos aplicáveis e não cria skins raster.

A inicialização padrão delega eventos na raiz do documento. Para um subtree isolado e desmontável, chame `init(root)` uma vez e `destroy(root)` ao removê-lo. Relações ARIA recebem IDs somente quando o consumidor não fornece IDs.

## Aqua UI Gallery

- `dev/aqua-ui-gallery.html` mostra os 46 componentes agrupados por família e carrega CSS e comportamento canônicos.
- `dev/aqua-ui-gallery.css` e `.js` controlam apenas o layout e os controles da galeria; não duplicam os estilos dos componentes.
- A galeria oferece alternância Light/Dark, ativo/inativo, amostras disabled, controles interativos, redimensionamento da viewport e detalhes de nome, classe, marcação e partes.
- A galeria não é registrada no BLISS, não altera preferências e não acessa dados persistentes do usuário. Ações demonstrativas são rotuladas como demo.

## Regras para consumidores

1. Reutilize uma classe/estrutura existente antes de criar um controle Aqua novo.
2. Mantenha mudanças de aparência universal em `assets/themes/aqua/css/aqua-ui-kit.css`, restritas à superfície Aqua do Bliss X. Evite cópias em CSS de aplicativos.
3. Preserve controles específicos e seus materiais de Game Center, iCal, Contacts, Media Player, Dock, Seeker e Settings até uma migração aprovada.
4. Mudanças de valores aprovados exigem aprovação visual; compare Light/Dark, estados, dimensões fracionárias e todos os consumidores. Não reconstrua regras a partir de `modes` nem arredonde valores.
5. Mantenha a API genérica; o consumidor liga eventos a capabilities, dados e navegação verdadeiros.
6. Mudanças JS exigem `node scripts/build-js-bundle.mjs`, sintaxe de módulo e bundle, verificador do catálogo, cache atualizado e `git diff --check`. A matriz estrutural das revisões B.3.1 pode ser repetida com `node scripts/check-aqua-ui-kit-refinements.mjs`; ela não substitui testes no navegador.

## Revisão B.3.1 — correções e reteste

As correções ficam na biblioteca canônica. O Visual Lab original permanece inalterado.

- **Tick Marks:** a amostra substitui os caracteres Unicode e espaços ideográficos por cinco marcas semânticas/decorativas em uma grade alinhada ao intervalo útil do range. A largura acompanha o container até o limite de 170px; as marcas ocupam os centros de 0%, 25%, 50%, 75% e 100%. O thumb compartilha `--aqua-ui-slider-directional-thumb-shape` com Directional Thumb. Seu contorno é desenhado por `drop-shadow` após o recorte vetorial, para fechar o perímetro na ponta inferior.
- **Checkbox e Radio:** `vertical-align: middle` alinha os controles ao texto sem alterar 15×15px, dimensões do check/dot ou seus offsets aprovados. As regras de estado continuam mudando acabamento, não geometria.
- **Breadcrumbs:** a API delegada agora trata Breadcrumbs como grupo de seleção exclusiva. Clique e setas/Home/End atualizam `aria-pressed` e emitem `aqua-ui:change`; nenhuma navegação de Seeker é criada.
- **Combo Box:** somente Light Mode usa `linear-gradient(180deg, #77b6ed 0%, #317fd1 100%)` na opção destacada. O gradiente Dark aprovado permanece `linear-gradient(180deg, #a3c6e2 0%, #7aa7ca 45%, #4c81ac 50%, #85b1d2 100%)`.
- **Back / Forward:** causa anterior: `:hover` e `:active` no container aplicavam aparência aos dois filhos; Dark também alterava o fundo do container. Os estados agora selecionam cada botão diretamente. O container, borda, divisória e dimensões permanecem compartilhados; disabled é avaliado por segmento e clique continua emitindo apenas a direção de navegação.
- **Focus Ring:** o módulo compartilhado registra modalidade de entrada no `body[data-aqua-input-modality]`. `pointerdown` (incluindo ponteiro touch) marca `pointer`; Tab e teclas de navegação/ativação marcam `keyboard`. Digitação comum em campos não troca a modalidade; setas do Combo Box continuam sendo navegação de teclado. Um override estritamente limitado ao modo pointer remove outline de foco nos componentes Aqua. O Focus Ring de demonstração permanece visível como amostra aprovada; seus valores e o foco por teclado não foram removidos. A aparência fora do subtema Aqua não é afetada.

### Aprovação manual B.3.1

DIEV aprovou integralmente a revisão após **21/21 testes**: Visual Corrections 6/6, Navigation & Interaction 4/4, Focus Ring 7/7 e Non-Regression 4/4. Os **46 componentes universais** do kit estão aprovados. O tamanho do Bevel Button foi confirmado e preservado. A aprovação cobre os refinamentos descritos acima sem alterar os consumidores dos aplicativos.

### Matriz de validação manual B.3.1

| Caso | Light | Dark | Resultado desta execução |
| --- | --- | --- | --- |
| Tick Marks: cinco marcas centradas no intervalo útil, responsivas, proporcionais e com thumb contornado até a ponta | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Checkbox checked/unchecked mantém caixa e alinhamento; checkmark conserva offset aprovado | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Radio alterna seleção nativa sem mover os controles/dots | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Breadcrumbs sincroniza segmento e `aria-pressed` por clique e teclado | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Combo Box: gradiente novo somente Light; gradiente Dark aprovado preservado | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Back/Forward: hover/pressed afeta somente o segmento acionado; disabled independente; sem seleção persistente por clique | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Focus Ring: mouse/touch sem anel; Tab/Shift+Tab e navegação por teclado com anel; input mantém foco/cursor | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |
| Isolamento em Bliss98 e Bliss Platinum | Aprovado | N/A | Incluído na aprovação manual agregada B.3.1 |
| Preservação dos demais componentes do kit | Aprovado | Aprovado | Incluído na aprovação manual agregada B.3.1 |

A aprovação manual substitui o estado de reteste pendente registrado antes da validação. Build e verificações estáticas continuam distintos da aprovação visual/funcional manual.

## Mapa de adoção futura

| Área | Direção |
| --- | --- |
| Game Center / Games | Preservar madeira, feltro, ribbons e controles aprovados; avaliar controles genéricos somente em fase de adoção futura autorizada. |
| iCal, Contacts, Media Player | Preservar identidades e texturas; campos, botões, abas e indicadores são candidatos sujeitos a validação por aplicação. |
| Dock, Seeker e Settings | Avaliar botões, menus, pesquisa, seleção e sliders conforme comportamento real; não presumir compatibilidade automática. |
| Janelas de jogos | B.5 reutiliza Gear, Volume, Menu/Items e ícones do kit no Aqua Game Window Shell; outros aplicativos e temas não foram migrados. O shell foi aprovado por DIEV em 65/65 em 11/12/2026; detalhes e histórico estão em `docs/audits/B5_IMPLEMENTATION.md`. |

## Estado de verificação

Cobertura aprovada: 46 componentes/161 partes. A B.3.1 está aprovada por DIEV após 21/21 testes manuais; o tamanho do Bevel Button foi confirmado e preservado. Build e verificações estáticas não equivalem à validação visual/funcional manual.

## B.5 — Titlebar Chrome Variant

`aqua-ui-titlebar-chrome` é uma variante semântica reutilizável para controles colocados sobre a titlebar metálica de Bliss X no estilo Aqua. Ela não é um componente adicional e não muda a aparência padrão dos 46 componentes aprovados. A variante aplica tokens de superfície Light e Dark e estilos de hover/pressed a controles compatíveis; Back/Forward mantém o fundo único do grupo e os estados individuais já aprovados na B.3.1. Foco acionado por mouse/touch continua sem ring; foco de teclado permanece acessível pelo comportamento universal.

Use a classe no wrapper de Settings Gear ou no container de um Back/Forward e também nos seus botões, quando a estrutura exigir. A variante só entra em vigor dentro de `body[data-theme="blissos"][data-blissos-style="aqua"]`. Botões inseridos no conteúdo continuam usando a superfície Aqua normal.

O Aqua Game Window Shell B.5 é o primeiro consumidor de produção. Ele reutiliza:

- `aqua-ui-settings-gear` para o Gear condicional e seu painel.
- `aqua-ui-submenu`, `.menu-panel` e `.menu-item`, com os handlers delegados existentes para abrir/fechar, clique fora, Escape e navegação de teclado.
- `aqua-ui-volume` no input range já conectado ao estado de áudio da instância.
- `aqua-ui-icon` no Fullscreen plain.
- `aqua-ui-titlebar-chrome` na superfície do Gear.

Os tokens geométricos do shell ficam em `assets/themes/aqua/css/aqua-game-window.css`; superfícies e variante reutilizável ficam nesta folha canônica. Uma única definição geométrica se aplica a Light/Dark e Active/Inactive. O valor de superfície pode variar sem provocar layout shift.

O renderer deriva controles do `game.runtime.capabilities` e das ações do adapter, não da matriz de demonstração. O Gear contém áudio/Mute, créditos e ações especiais verdadeiras; Fullscreen é um controle separado. Back/Forward fica ausente nos 12 jogos atuais por não haver navegação declarada. O menu e os controles deslocados usam os mesmos nós existentes, listeners e estado por instância; alternar tema os devolve às posições originais sem remontar o runtime. A Phase C estava fora do escopo original de B.5 e foi posteriormente executada e aprovada como fase independente; ver o histórico e estado em [ROADMAP.md](ROADMAP.md).

Minesweeper é uma exceção autorizada à projeção por capabilities, pois seu controle de dificuldade e ação New Board já existem no runtime nativo. O menu Aqua cria opções de rádio a partir do select existente, sincroniza `aria-checked` com seu valor e usa o evento `change` original; move o botão New Board existente e oculta o select e Restart enquanto a apresentação Aqua está aplicada. Ao alternar para Bliss Platinum ou Bliss98, restaura a apresentação original sem reiniciar a partida. O submenu usa `.menu-item` e os handlers de teclado delegados existentes; não adiciona novos controles ao Aqua UI Kit.

O estado de implementação, valores geométricos, matriz das 12 capabilities e resultados B.5 ficam em [docs/audits/B5_IMPLEMENTATION.md](audits/B5_IMPLEMENTATION.md). DIEV aprovou a validação manual final B.5 em 65/65 em 11/12/2026; os resultados estáticos continuam identificados separadamente dos resultados manuais.

## U.4-X1 — Família aditiva de controles materiais

A família `aqua-ui-material-*` é aditiva e não altera os 46 controles universais aprovados nem sua contagem. É restrita a `body[data-theme="blissos"][data-blissos-style="aqua"]` e oferece variantes de superfície `aqua-ui-material-leather`, `aqua-ui-material-wood` e `aqua-ui-material-metal`, combináveis com os tipos `aqua-ui-material-button`, `-icon`, `-toggle`, `-segmented`, `-navigation` e `-popup`.

Tokens configuráveis por consumidor: `--aqua-ui-material-ink`, `-border`, `-surface`, `-hover`, `-selected`, `-pressed`, `-shadow`, `-hover-shadow`, `-selected-shadow`, `-pressed-shadow`, `-group-shadow`, `-text-shadow`, `-border-width` e `-radius`; as variantes também declaram textura, tamanho e posição quando aplicáveis. Hover e pressão são transitórios; estados persistentes continuam expostos por `aria-pressed`, `aria-selected`, `.is-selected` ou `.is-active`. `:focus-visible` mantém contorno acessível e controles desabilitados permanecem não acionáveis. A família só fornece aparência e estado semântico básico: não cria rotas, ações, persistência nem catálogo.

**Piloto U.4-X1:** Bliss X/Aqua iCal é o único consumidor de produção. Os controles Calendars/Add, Day/Week/Month/Year e navegação recebem as classes materiais sobre os nós e handlers existentes; o mês/visualização atual mantém `aria-selected`, e a busca branca permanece fora do seletor material. A textura de couro vem de `assets/apps/ical/textures/ical.png`; variantes wood e metal usam `assets/shared/textures/wood.jpg` e a superfície/gradiente existente do Aqua. R1 usa seleção Leather escura e translúcida com sombra interna afundada nos dois modos, mantendo a textura visível; normal permanece transparente, e Dark conserva seu contraste próprio. Regras de consumidor ficam limitadas a `#win_ical`. Estes valores são a implementação piloto, ainda sujeita à revisão visual final de DIEV; não migrar outros apps nem misturar com `.aqua-ui-segmented`/`.aqua-ui-back-forward` sem avaliar conflitos de acabamento.

O Visual Lab externo de U.4-X1 foi removido por determinação de DIEV em R1. `dev/aqua-ui-gallery.html` mantém amostras interativas e carrega a folha canônica; a família não é um componente universal adicional nem muda a aprovação B.3.1 dos 46 componentes. Evidências e estado de U.4-X1 ficam em `docs/ROADMAP.md`.
**U.4-X1-R2 —** os tokens da variante Leather reutilizam a forma de interação observada no Game Center Bliss X sem transportar sua paleta de madeira: hover leve sem sombra elevada, seleção escura e translúcida com sombra interna e realce superior, pressão interna temporária e distinta da seleção persistente. Light e Dark conservam contraste próprio e textura contínua sob os controles. A família compartilhada e os seletores semânticos não mudam; a busca branca e os nós/handlers do iCal permanecem. O Game Center não recebeu alterações. A implementação e os checks automatizados ainda aguardam revisão visual de DIEV.
**Aceite visual final U.4-X1 —** DIEV aprovou integralmente, sem observações, o X Kit Material Controls e a primeira adoção Leather no iCal após R5/R3. O registro encerra a revisão criativa deste piloto; a limitação dos testes dirigidos R5/R3 por ausência de Chromium naquela rodada permanece separada em `ROADMAP.md`. Não implica migração de outros aplicativos.

## U.4-I — Settings Appearance consumer

Appearance usa `.aqua-ui-bevel` e `.aqua-ui-checkbox` nos controles genéricos, preservando a toolbar Aqua com Back/Forward/Show All e Search à direita. Show All tem a mesma altura dos controles Back/Forward, os swatches de acento ficam circulares e os botões do carrossel de wallpaper usam o bevel canônico. Os ícones e o layout de navegação existentes permanecem; materiais personalizados e a apresentação Leather do iCal não são reutilizados nesta superfície. A validação focada Bliss X Light/Dark passou no conjunto 6/6 descrito no Roadmap, com preferência, teclado e reload. O aceite visual final do Settings, incluindo Bliss X Light/Dark, foi concedido por DIEV 6/6, conforme DEC-103; os grupos automatizados permanecem discriminados no Roadmap.

R2 remove a altura fixa herdada pelos swatches de accent no Settings, sem modificar `.aqua-ui-bevel` globalmente. Cada swatch usa altura intrínseca, padding vertical de 3/2 px, 5 px laterais e gap de 4 px; círculo permanece 20 × 20 px e label 13 px. A altura renderizada é 44 px, e larguras continuam dependendo do conteúdo e idioma. Os estados e materiais Aqua permanecem os mesmos; capturas e medições Light/Dark R2 estão em `/private/tmp/bliss-u4i-r2-validation/runtime/`. O encerramento cobre a janela Settings, sem migrar outros consumidores Bliss X da U.4-I.


## U.4-I — Settings System & Animations: Switch adoption

Fullscreen, Glow, Scanlines, Old CRT, Animations e App open animation usam no Settings Bliss X o Switch canônico `.aqua-ui-switch` em um `input[type=checkbox]` nativo com `role="switch"`. A apresentação mostra Enabled ou Disabled (Ativado/Desativado em português) conforme `checked` e `aria-checked`. Não se usa `.aqua-ui-bevel` para esses booleanos. A escolha de sistema e Clock Format continuam escolhas distintas e usam Push Button compacto do Aqua; o override de dimensão é restrito ao Settings. Os listeners e a persistência seguem no consumidor, sem duplicar o estado do kit. Validação automatizada focada 6/6 nas seis combinações sistema/modo; DIEV posteriormente concedeu o aceite visual definitivo de System e Animations/Performance, registrado no Roadmap.

Os comandos destrutivos `Erase all settings` e `Erase all content and settings` no Settings Bliss X usam o Push Button regular `.aqua-ui-push`. Não recebem `.aqua-ui-default` nem conservam os bevels legados `.btn.bevel`; o estilo local de largura mínima serve apenas para conter os rótulos longos. Ações e confirmações continuam no handler existente `confirmSystemErase()`. O reteste em Light e Dark abriu e cancelou as confirmações sem modificar perfil ou preferências; automatizado 2/2, com aceite visual pendente.

## U.4-I — Settings Sounds consumer

O Settings Bliss X usa `.aqua-ui-slider-horizontal` para Master Volume, Music e System Sounds, e `.aqua-ui-switch` para a preferência System Sounds. O switch preserva `checked`, `aria-checked`, os textos Enabled/Disabled e o estado real de áudio. Regras legadas de range foram excluídas especificamente do slider canônico para que não sobrescrevam sua geometria; os demais controles não adotados mantêm suas regras anteriores. `settings-sounds-kit.spec.mjs` passou em Bliss X Light/Dark, comparando estilos computados com a galeria e cobrindo mouse, teclado, persistência, reload e mudança de sistema. DIEV concedeu o aceite visual definitivo de Sounds nos três sistemas em Light/Dark; a reprodução de áudio não foi validada auditivamente.

## U.4-I — Dock Settings consumer — Visual Lab R3

Size, Magnification e Opacity usam `.aqua-ui-slider-directional`, correspondendo à amostra canônica Directional Thumb. Na geometria de referência, o trilho mede 253 CSS px, o thumb 19 × 20 px e o track 5 px. O layout do consumidor usa rótulos de 65 px, gap de 19 px, deslocamento horizontal de −37 px e ajuste vertical de −4 px entre controle e escala. A composição encolhe em viewports estreitas sem redesenhar o slider. As regras legadas de range excluem essa classe canônica, tanto em Light quanto em Dark.

As escalas mostram ticks verticais independentes de 1 × 4 CSS px, alinhados aos limites de movimento do centro do thumb. Marcadores fixos de valor padrão aparecem em Size 58% e Magnification 60%; Opacity não tem marcador. O checkbox Magnification e Automatically hide and show the Dock continuam `input.aqua-ui-checkbox`, não switches. IDs, labels, valores e handlers permanecem no consumidor. `settings-dock-control-strip-kit.spec.mjs` passou 4/4 nos cenários Platinum/Aqua Light/Dark. Capturas e medições finais estão em `/private/tmp/bliss-u4-i-dock-control-strip-r3-captures/`. Esse resultado automatizado não representa o aceite visual final do runtime, que permanece pendente de DIEV.

#### R3 — sincronização dos marcadores após troca de sistema

Depois de uma reconstrução do Settings, a view Aqua podia continuar em Home durante a medição inicial do painel Dock. O rail oculto informava largura zero, então a medição era descartada. O observador também podia conservar como alvos os wrappers da árvore anterior. A ativação agora muda a view antes de atualizar Dock e o observador mede a árvore vigente e recebe os wrappers atuais após cada reconstrução. A fórmula, geometria e marcadores R3 não mudaram. Teste direcionado falhava 2/2 antes e passou 2/2 depois em Light/Dark, incluindo X → Platinum/Bliss98 → X, repetição, fechar/reabrir, resize e movimento dos sliders. A suíte Dock/Control Strip completa passou 6/6. Aceite visual final da correção permanece pendente de DIEV.
