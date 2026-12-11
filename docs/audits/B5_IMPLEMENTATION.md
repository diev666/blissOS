# BLISS — B.5 Aqua Game Window Shell Implementation

**Estado atual:** B.5 foi concluída e aprovada por DIEV em **11/12/2026**, com validação consolidada de **65/65**, sem falhas, N/A ou pendências. B.5.1–B.5.7 estão encerradas; a aprovação final e o baseline estão registrados abaixo. Os placares de cada rodada abaixo são históricos e permanecem inalterados; status antigos de “aguardando validação” descrevem somente o momento daquela rodada e foram supersedidos pelo encerramento final. A aprovação da B.4.3 permanece registrada separadamente.

## Fontes aprovadas

Os arquivos fornecidos para implementação foram conferidos por SHA-256: Visual Lab v1.1 `165fdec6e848bce7bd465b83a67ddfc03d37895cff74290ede73c40bbdcd667a`; projeto final JSON `2243be3a2a7806b10272ef1a3eaa8e9e10d9667058360d29c788dd24ea37e7df`. O verificador estrutural confere os 28 tokens de geometria listados abaixo contra os valores aprovados e exige uma declaração única por token.

## Encerramento oficial e baseline estável — 11/12/2026

DIEV aprovou a validação manual consolidada da B.5: **65/65 aprovados, 0 falhas, 0 N/A e 0 pendências** — Visual Fidelity 10/10; Geometry Invariance 5/5; Games 12/12; Dynamic Controls 10/10; Window Management 11/11; Theme Switching & Non-Regression 11/11; Additional Approved Features 6/6. A B.5.7 R2 foi aprovada em **8/8**. Essa aprovação encerra B.5.1 a B.5.7 e confirma a aprovação visual e funcional do Aqua Game Window Shell, incluindo as funcionalidades adicionais entregues durante as correções. Os resultados mais antigos abaixo não foram substituídos nem recalculados.

Os 12 jogos abrangidos são Minesweeper, Snake, DOOM, GTA Vice City, NZ Portable, Alien Hominid, Antbuster, Bowman 2, Happy Wheels Demo, Line Rider Beta 2, Sewer Skater e Dope Skate (beta). A validação final não deixou pendências.

### Referências aprovadas e integridade

Os arquivos de referência abaixo são externos ao repositório.

- B.4.3: `BLISS-Aqua-Game-Window-Project-Final.json` — 58.188 bytes; SHA-256 `2243be3a2a7806b10272ef1a3eaa8e9e10d9667058360d29c788dd24ea37e7df`.
- B.4.3: `BLISS-Aqua-Game-Window-Visual-Lab-v1.1 (1).html` — 2.069.460 bytes; SHA-256 `165fdec6e848bce7bd465b83a67ddfc03d37895cff74290ede73c40bbdcd667a`.
- B.2.2/B.3: `BLISS-Aqua-UI-Lab-Project (2).json` — 609.686 bytes; SHA-256 `b0b3c2cfb8098cab6593068aa88bc6111f40459ba24e4a2219b3ac3d09b3f6a4`.

Os dois arquivos B.4.3 foram verificados contra os hashes já registrados neste relatório; a referência do UI Lab foi verificada por existência, tamanho e hash nesta reconciliação. Nenhuma screenshot de referência foi criada.

### Componentes aprovados e limites conhecidos

Aprovação funcional e visual abrange os 12 jogos, shell Aqua, controles derivados de capabilities, áudio por instância quando suportado, Active/Inactive, troca de tema, foco/first-click, resize e letterboxing, fullscreen imersivo, Settings/Minesweeper, Floating Dialogs, navegação por teclado/focus ring, Genie, minimizar/restaurar e demais casos nas categorias consolidadas. Os tokens definitivos de fullscreen permanecem reveal `500ms`, hide `500ms`, auto-hide `500ms`, reveal delay `0ms` e `cubic-bezier(.22,.61,.36,1)`; `prefers-reduced-motion` continua respeitado. DIEV confirmou que habilitar animações no Windows restaura a animação quando a preferência efetiva é `reduce`; isso resolveu o diagnóstico anterior sem alterar os tokens.

Limites externos registrados: diálogos nativos do navegador, diálogos internos de SWFs/Ruffle e prompts de serviços terceiros não pertencem ao Window Manager do BLISS; jogos iframe sem API de áudio não recebem controles fictícios. O comportamento de SWFs depende da versão/origem/path; DIEV aceitou em M.3.5 que Antbuster e Line Rider Beta 2 podem não reconhecer SharedObjects do caminho antigo, sem migração ou exclusão deliberada dos saves. A falha de carregamento Flash observada localmente no Sewer Skater é uma diferença conhecida do ambiente local, não uma regressão da centralização, e foi reportada como funcional no site publicado. Referências externas antigas do Happy Wheels/Mochi e a depreciação `ScriptProcessorNode` permanecem documentadas como limites/avisos de runtime, sem bloquear a aprovação manual de 65/65.

### Princípios permanentes preservados

SSOT, DRY, Non-Regression, Evidence-Based Debugging, Simulation Method, Browser Testing Policy, Context Verification Policy e Universal Floating Dialog Policy permanecem em [AGENTS.md](../../AGENTS.md) e [DEVELOPMENT_STANDARDS.md](../DEVELOPMENT_STANDARDS.md). Semantic Asset Ownership permanece em [ASSET_GUIDELINES.md](../ASSET_GUIDELINES.md); Geometry Invariance e Titlebar Chrome Variant em [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md); Focus Ring Policy em [AQUA_UI_KIT.md](../AQUA_UI_KIT.md). A migração de outros diálogos bloqueantes permanece para planejamento posterior à Phase T. As dívidas TD-001 a TD-004 permanecem preservadas em [TECHNICAL_DEBT.md](../TECHNICAL_DEBT.md).

### Inventário Git no momento da preparação do checkpoint

O cache ativo do bundle em `index.html` é `20261211-b5-7-alignment-link-contrast-r2`. O branch é `main`, HEAD é `cef352a30597454aaa8f228b71ba620d66a73741`. O working tree está **não limpo** e não há arquivos staged: 676 entradas — 19 arquivos rastreados modificados, 391 rastreados removidos e 266 não rastreados.

Os 19 rastreados modificados são: `assets/games/doom/doom.png`, `assets/games/doom/player/index.html`, `assets/games/nzp.png`, `assets/games/vc/vc.png`; `assets/js/bliss98.bundle.js`; `assets/js/modules/01-core.js` a `10-ical.js` (os dez módulos), `assets/js/modules/order.json`; `index.html`; `scripts/serve-local.mjs` e `scripts/serve-local.py`. As 391 remoções agrupam-se em 278 caminhos sob `assets/`, 112 artefatos sob `.playwright-cli/` e `.DS_Store` na raiz. Os 266 não rastreados agrupam-se em 236 arquivos sob `assets/`, 21 sob `docs/`, 3 sob `dev/`, 3 sob `scripts/`, além de `.gitignore`, `AGENTS.md` e `aqua.png` na raiz. `git status --short --untracked-files=all` fornece os caminhos individuais completos.

Os arquivos diretamente ligados à implementação B.5 são `index.html`, `assets/themes/aqua/css/aqua-game-window.css`, `assets/js/modules/02-games-and-ui.js`, `assets/js/modules/05-media-player.js`, `assets/js/modules/06-shell-and-windowing.js` e o bundle gerado `assets/js/bliss98.bundle.js`; os verificadores B.5 estão em `scripts/check-aqua-game-window-shell.mjs` e `scripts/check-aqua-ui-kit-refinements.mjs`. Esses arquivos de aplicação também contêm alterações de outras fases, portanto o estado atual não representa um diff B.5 isolado. As mudanças de organização de assets, documentação geral, módulos 01/03/04/07/08/09/10, imagens dos jogos e scripts do servidor, além das remoções `.playwright-cli`, estão fora do escopo B.5 ou têm escopo misto e exigem revisão individual antes de qualquer staging. Nenhum arquivo foi descartado ou restaurado para este relatório.

**Preparação do checkpoint:** não foi criado commit nem tag. Mensagem candidata para um commit revisado do baseline: `feat(aqua): finalize approved game window shell`. Tag candidata: `b5-approved-2026-12-11`. Não aplicar a tag ao HEAD atual sem antes selecionar e revisar o conjunto completo de código/documentação aprovado, pois o HEAD informado antecede as alterações presentes no working tree.

Phase T — Testing & Regression Safety é a próxima fase autorizada, com ordem T.1 Test Environment, T.2 Smoke Tests & Baseline, T.3 Functional Regression Suite, T.4 Visual & Geometry Regression e T.5 Test Gates & Git Checkpoints. Phase T ainda não começou. Phase U permanece proposta com posição definitiva a aprovar; C, D.1, D.2 e E só retomam após T.

## Escopo e arquitetura

B.5 apresenta as janelas independentes do Game Window Shell com chrome Aqua somente quando o tema ativo é BlissOS com o subtema Aqua. O Window Manager, os adapters, o ciclo de vida e o conteúdo dos jogos continuam compartilhados. `refreshAquaGameWindowShellPresentation()` em `assets/js/modules/02-games-and-ui.js` adiciona a apresentação Aqua sem remontar o runtime. `refreshOpenAquaGameWindowShells()` é chamada por `applyOsTheme()` para também reconciliar janelas que já estavam abertas ao alternar o tema.

As ações e os controles são os nós já renderizados pelos adapters e pelo binding compartilhado. A transição move esses nós com comentários âncora e os devolve às posições originais ao sair do Aqua. Isso preserva handlers, estado de áudio, foco e a instância do jogo; não cria uma segunda toolbar nem uma segunda fonte de estado. O Settings Gear só aparece quando o menu resultante contém ações reais. Volume/mute só aparecem quando o runtime declara e fornece controles de áudio. Ações especiais e créditos continuam nos callbacks existentes. Não há navegação Back/Forward nos registros atuais.

O Fullscreen usa `context.requestFullscreen()` e a capability do runtime. No Aqua, o alvo passa a ser a janela independente inteira para manter a titlebar e a saída de fullscreen disponíveis; os outros temas continuam usando o alvo legado do runtime. Snake recebe um controle genérico de fullscreen a partir de sua capability real e um toolbar slot; esse controle é exclusivo da apresentação Aqua. Nenhum controle de áudio é criado para runtimes que não o suportam.

## Projeção das capabilities atuais

| Jogo | Gear/menu | Fullscreen | Áudio | Ações adicionais no menu |
| --- | --- | --- | --- | --- |
| Minesweeper | Sim | Não | Não | Difficulty (Beginner/Intermediate/Expert), New Board |
| Snake | Oculto | Sim | Não | Nenhuma |
| DOOM | Sim | Sim | Sim | Touch Controls, Credits & Sources |
| GTA Vice City | Sim | Sim | Não | Credits & Sources |
| NZ Portable | Sim | Sim | Não | Credits & Sources |
| Alien Hominid | Sim | Sim | Sim | Nenhuma |
| Antbuster | Sim | Sim | Sim | Nenhuma |
| Bowman 2 | Sim | Sim | Sim | Nenhuma |
| Happy Wheels Demo | Sim | Sim | Sim | Nenhuma |
| Line Rider Beta 2 | Sim | Sim | Sim | Nenhuma |
| Sewer Skater | Sim | Sim | Sim | Nenhuma |
| Dope Skate (beta) | Sim | Sim | Sim | Menu do jogo |

Resumo derivado de `APPS` e dos actions dos adapters: 11 menus Gear, 11 controles de fullscreen, 8 runtimes com áudio, 3 ações de créditos, 1 ação Touch Controls e 1 ação Menu do Dope Skate; zero jogos com navegação. Minesweeper é a exceção declarativa autorizada: as opções derivam do select real e New Board é o botão original movido para o Gear; Restart e o seletor nativo são ocultados apenas em Aqua. A contagem é configuração atual, não uma lista paralela de capabilities.

## Geometria B.4.3

Os valores abaixo são declarações CSS aprovadas e residem uma única vez no bloco Aqua do shell, em `assets/themes/aqua/css/aqua-game-window.css`. São valores declarados, não medidas obtidas de um navegador. Light/Dark e Active/Inactive compartilham esse conjunto; acabamento superficial pode variar na Titlebar Chrome Variant, sem alterar estas dimensões.

| Token | Valor CSS |
| --- | --- |
| `--aqua-game-titlebar-height` | `28.5px` |
| `--aqua-game-edge-spacing` | `9.5px` |
| `--aqua-game-traffic-light-size` | `14px` |
| `--aqua-game-traffic-light-gap` | `4px` |
| `--aqua-game-navigation-gap` | `9px` |
| `--aqua-game-navigation-height` | `24px` |
| `--aqua-game-navigation-segment-width` | `31px` |
| `--aqua-game-title-size` | `15px` |
| `--aqua-game-title-weight` | `400` |
| `--aqua-game-title-icon-size` | `20px` |
| `--aqua-game-title-icon-gap` | `5px` |
| `--aqua-game-right-controls-gap` | `8.5px` |
| `--aqua-game-settings-width` | `40.5px` |
| `--aqua-game-settings-height` | `22px` |
| `--aqua-game-settings-icon-size` | `17px` |
| `--aqua-game-fullscreen-size` | `17.5px` |
| `--aqua-game-fullscreen-icon-size` | `16px` |
| `--aqua-game-frame-radius` | `7px` |
| `--aqua-game-frame-border` | `1px` |
| `--aqua-game-settings-menu-width` | `205px` |
| `--aqua-game-settings-menu-gap` | `5px` |
| `--aqua-game-settings-menu-padding` | `5px` |
| `--aqua-game-settings-menu-row-height` | `23px` |
| `--aqua-game-settings-menu-font-size` | `12px` |
| `--aqua-game-settings-menu-radius` | `6px` |
| `--aqua-game-volume-width` | `105px` |
| `--aqua-game-viewport-padding` | `0px` |
| `--aqua-game-letterbox` | `#000000` |

O espaço seguro horizontal do título tem um valor CSS inicial de `84px`, mas é atualizado em runtime como `ceil(max(largura dos traffic lights, largura dos controles à direita) + 18px)`. Ele não é um dos tokens geométricos sincronizados do JSON. O shell usa flex para que o conteúdo ocupe a área restante; o frame mantém a borda/raio aprovados, e a área do jogo usa letterbox preto sem padding. Os wrappers Ruffle, iframe e DOOM ocupam a área útil disponível. O CSS do shell é limitado ao seletor `body[data-theme="blissos"][data-blissos-style="aqua"]` e a janelas independentes que receberam a classe de apresentação.

## Titlebar Chrome Variant

A variante reutilizável `aqua-ui-titlebar-chrome` foi adicionada ao CSS canônico `assets/themes/aqua/css/aqua-ui-kit.css`, como opt-in e escopada ao subtema Aqua. O Gear aplica essa classe sobre o componente canônico `aqua-ui-settings-gear`; o menu usa a estrutura e os comportamentos delegados existentes do Aqua UI Kit; o slider usa `aqua-ui-volume`. Controles no conteúdo não recebem essa variante. A variante estabelece acabamento metálico Light/Dark e interações sem alterar os defaults dos componentes existentes.

O botão Mute é apresentado como `menuitemcheckbox`; seu estado usa `aria-checked` enquanto está no menu, evitando conflito com o estado `aria-pressed` do botão de áudio original. Ao restaurar o tema anterior, o nó e seus atributos originais são restituídos.

## Arquivos desta implementação

- Fonte: `assets/js/modules/02-games-and-ui.js`, `03-i18n-and-theme.js`, `04-app-content.js` e `06-shell-and-windowing.js`.
- Estilos: `assets/themes/aqua/css/aqua-game-window.css` (novo) e `assets/themes/aqua/css/aqua-ui-kit.css`.
- Consumidor de desenvolvimento: `dev/aqua-ui-gallery.html` usa o novo identificador de cache do CSS canônico.
- Integração/build: `index.html` referencia as folhas B.5 e o bundle atualizado; `assets/js/bliss98.bundle.js` foi gerado pelo script de build. O CSS do shell e o bundle usam cache `20261210-b5-3-active-fullscreen-r4`; a folha canônica do kit mantém `20261210-b5-titlebar-chrome-r1`.
- Documentação: `AGENTS.md`, `docs/ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/AQUA_UI_KIT.md`, `docs/ADDING_GAMES.md`, `docs/DECISIONS.md` e este relatório.
- Verificadores: `scripts/check-aqua-game-window-shell.mjs` (novo) verifica estrutura CSS, unicidade/valores dos 28 tokens, escopo temático e ligações de capabilities, fullscreen, áudio, troca de tema e cache. O verificador existente `scripts/check-aqua-ui-kit-refinements.mjs` foi alinhado aos identificadores de cache atuais.

Não foram adicionados assets de imagem. O bundle contém os 11 módulos fonte. Não houve commit ou push.

## Verificações executadas na B.5.2

- `node scripts/check-aqua-game-window-shell.mjs` — passou; 28 tokens geométricos únicos, estados dos controles de Minesweeper, permissões iframe e referências de cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou; regressões cobertas do kit Aqua e referências de cache.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e os dois dicionários; sem requisições de rede.
- `node --check` nos módulos `02-games-and-ui.js`, `03-i18n-and-theme.js`, `04-app-content.js`, `06-shell-and-windowing.js` e `11-aqua-ui-kit.js` — passou.
- `node scripts/build-js-bundle.mjs` — passou; bundle gerado a partir de 11 módulos.
- `node --check assets/js/bliss98.bundle.js` — passou.
- `git diff --check` — passou, sem erros de whitespace. Git emitiu somente avisos de conversão LF/CRLF para alguns arquivos já modificados no working tree.

Não foi executado navegador ou validação visual. Os verificadores de fonte não demonstram dimensões computadas, aparência, interação real, fullscreen, resize, áudio ou ausência de erros em runtime.

## B.5.3 — regressões, fullscreen e sincronização Active/Inactive

**Correções aplicadas:** a troca de tema reconcilia as janelas de jogo abertas sem remontar runtimes; a apresentação de Minesweeper preserva e restaura os próprios nós nativos e oculta a faixa de controles quando vazia. O seletor da legenda de volume agora exclui o `label` do slider, impedindo que a largura fixa de 42px da legenda reduza o controle de 105px. O menu medido no navegador headless ficou em 205×63px, com linha de volume de 28px e linha de mute de 23px.

No fullscreen Ruffle, o adapter solicitava fullscreen da janela independente do Window Manager, enquanto o ajuste de aspecto reconhecia apenas o shell interno. `fitMaximizedViewport()` agora reconhece a contenção em ambas as direções entre a janela e o elemento fullscreen e aplica letterboxing ao host do player depois da transição. O mesmo player permanece montado.

Para Active/Inactive, o estado canônico continua sendo o do Window Manager: `focusWindow()` sincroniza a classe `.active` e `data-active`, e limpa filtro inline residual da titlebar. O CSS Aqua deriva a aparência dos seletores `[data-active="0"]` e `[data-active="1"]`. O Window Manager emite `bliss:game-window-focus-change` nas transições relevantes; o shield compartilhado relê o estado canônico para não deixar input liberado por causa de uma notificação `blur` redundante suprimida pelo cache do adapter. Isso mantém a política do primeiro clique: numa janela de jogo inativa o clique apenas restaura foco, sem chegar ao gameplay.

O fullscreen imersivo Aqua recolhe a titlebar com `transform`, sem retirar espaço do conteúdo; ponteiro na borda superior, menu/foco de teclado e toque podem revelá-la. Escape encerra fullscreen, exceto quando pointer lock ou um menu aberto exige conservar a interação atual. A preferência de movimento reduzido é respeitada. A apresentação Active/Inactive e os estados Light/Dark não alteram a geometria.

**Verificação funcional em Chromium headless isolado:** troca repetida Bliss98/BlissOS/Aqua com Minesweeper, Alien Hominid e Settings abertos não produziu exceções; o tabuleiro manteve 81 células, os controles/Gear apareceram e foram restaurados, e a janela Settings Bliss98 voltou ao conteúdo próprio. Alternâncias repetidas entre jogos e aplicativo comum mantiveram `.active`/`data-active` alinhados; após estabilizar as transições, os estilos computados Active retornaram aos valores anteriores em Light e Dark e as caixas medidas permaneceram iguais nos dois estados. A sequência real de primeiro clique confirmou que o shield recebeu o evento, ativou Alien Hominid e registrou zero eventos de gameplay nesse primeiro clique. Minimizar/restaurar Ruffle manteve o mesmo nó de player.

Fullscreen e aspecto foram medidos após a estabilização de `fullscreenchange` e layout. Em viewport headless de 800×600, os seis jogos Flash atingiram fullscreen e o host respeitou a proporção registrada:

| Jogo | Aspect ratio registrado | Host medido em fullscreen | Resultado |
| --- | ---: | ---: | --- |
| Sewer Skater | 1.285714 | 771.422×600 | Passou |
| Antbuster | 1.000000 | 600×600 | Passou |
| Bowman 2 | 1.333333 | 800×600 | Passou |
| Alien Hominid | 1.375000 | 800×581.813 | Passou |
| Happy Wheels Demo | 1.800000 | 800×444.438 | Passou |
| Line Rider Beta 2 | 1.333333 | 800×600 | Passou |

O primeiro lote de leituras de Sewer Skater e Antbuster foi feito antes do layout pós-`fullscreenchange` e não é considerado resultado; ambos passaram na repetição com o layout estabilizado. A validação headless cobre execução e medições, mas não substitui inspeção visual nem o reteste manual de DIEV.

**Build e verificações finais:** cache `20261210-b5-3-active-fullscreen-r4`.

- `node scripts/build-js-bundle.mjs` — passou; bundle gerado dos 11 módulos-fonte.
- `node scripts/check-aqua-game-window-shell.mjs` — passou; 28 tokens geométricos únicos, escopo, capabilities, fullscreen/áudio, troca de tema, sincronização de foco e referências de cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou; contrato dos controles canônicos, Light/Dark e cache.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e dois dicionários.
- `node --check` nos módulos `02-games-and-ui.js`, `06-shell-and-windowing.js`, no bundle e nos dois verificadores — passou.
- `git diff --check` — passou sem erro de whitespace; Git reportou apenas avisos de conversão LF/CRLF em arquivos modificados no working tree.

Nenhum desktop físico, CUA, screenshot do desktop local ou servidor do usuário foi utilizado. As medições vieram do Chromium headless isolado; inspeção e aprovação manual de DIEV permanecem necessárias.

## B.5.4 — fidelidade do slider e animação de fullscreen

**Fontes consultadas para a comparação:** Aqua UI Kit canônico em `docs/AQUA_UI_KIT.md`, `assets/themes/aqua/css/aqua-ui-kit.css` e `dev/aqua-ui-gallery.html`; projeto de referência aprovado da B.3.1 (`BLISS-Aqua-UI-Lab-Project (2).json`, SHA-256 `b0b3c2cfb8098cab6593068aa88bc6111f40459ba24e4a2219b3ac3d09b3f6a4`); Visual Lab do Game Window v1.1 (`BLISS-Aqua-Game-Window-Visual-Lab-v1.1 (1).html`, SHA-256 `43352145879aa7a7093bbbf9bc6629bd29666275962d27fe788973eebbd8e22c`); e projeto final aprovado (`BLISS-Aqua-Game-Window-Project-Final.json`, SHA-256 `2243be3a2a7806b10272ef1a3eaa8e9e10d9667058360d29c788dd24ea37e7df`). As três referências fornecidas foram encontradas e seus hashes conferidos; a Gallery não foi modificada.

**Parâmetros de animação aprovados por DIEV:** reveal `500ms`, hide `500ms`, auto-hide delay `500ms`, reveal delay `0ms`, easing `cubic-bezier(.22,.61,.36,1)`. Os valores estão centralizados em tokens reutilizáveis em `assets/themes/aqua/css/aqua-game-window.css`; a lógica de fullscreen em `assets/js/modules/02-games-and-ui.js` consome o token de auto-hide. A causa da ausência de movimento na primeira revelação era o estado visível ser aplicado antes do browser confirmar o estado transformado oculto; o navegador coalescia ambas as mudanças no mesmo frame. O controlador agora confirma o estado oculto e revela no frame seguinte, permitindo a transição CSS de `transform`. A titlebar continua montada e a transição pode ser redirecionada/revertida sem salto; o conteúdo e o viewport não mudam de geometria. `prefers-reduced-motion` continua removendo a transição.

**Causa comprovada da divergência do Volume Slider:** o consumidor declarava altura de `18px`, enquanto o controle canônico do Aqua UI Kit usa `22px`; a linha de controles usava gap `6px`, em vez dos `5px` aprovados; e o flex-grow do wrapper/input fazia o campo renderizar `107px`, apesar do token de `105px`. Além disso, regras globais legadas para `input[type="range"]` no Light Aqua usavam declarações `!important` e aplicavam trilho espesso em cápsula/thumb azul ao controle `.aqua-ui-volume`, sobrepondo o acabamento canônico. A correção exclui apenas `.aqua-ui-volume` dessas regras genéricas de Light Aqua e deixa que a biblioteca canônica defina seu track, thumb e estados; os demais sliders mantêm as regras antigas. O estado azul `:active` continua sendo interação intencional, não o estado ocioso.

**Ajustes do consumidor e evidência headless:** a altura local foi delegada ao kit (22px), gap ajustado para 5px e flex-grow removido, mantendo encolhimento responsivo e largura efetiva de 105px. O Settings foi medido em Light e Dark: largura `205px`, raio `6px`, linha total `32px`, gap `5px`, slider `105×22px`, linha de item `23px`; o percentual permanece visível. Capturas inspecionadas no Chromium isolado mostram o trilho fino e thumb prateado do componente canônico. Não foram alterados os estados de áudio, listeners, volume independente por instância, mute nem volume inicial de 50%.

**Evidência da animação:** em Chromium headless, a transição computada é `transform 0.5s cubic-bezier(0.22, 0.61, 0.36, 1)`, com delay `0s`. Amostras intermediárias confirmaram movimento real ao revelar e ocultar, auto-hide iniciado após `500ms`, reversão suave ao reinteragir, Settings mantendo a barra visível e nenhuma mudança na caixa do conteúdo durante reveal/reversal. Com `prefers-reduced-motion`, a transição computada fica desativada. O ensaio usou viewport `1280×800` e servidor estático isolado em `127.0.0.1:4198`; nenhum servidor ou desktop do usuário foi acessado.

**Happy Wheels Demo / `BlockedHost("*.mochiads.com")`:** a inspeção do SWF confirma referências embutidas a serviços/anúncios Mochi (`games.mochiads.com`, `cdn.mochiads.com`, `mochimedia.com`) e classes `MochiAd`/`MochiServices`. O arquivo canônico mantém os `4.404.697` bytes e o SHA-256 `53a4939e8d0b94c5f46036a45ab97a784995c61570d8462e60304e5276b1331f` do inventário M.1; M.3.5 registra sua movimentação para o diretório atual. O runtime local é Ruffle 0.6.0 e nenhuma política de host ou conteúdo Flash foi alterada na B.5.4. Um probe headless carregou o SWF sem reproduzir `BlockedHost` ou erro Ruffle por 13 segundos, inclusive após clique sintético; o carregamento resolveu, mas isso não comprovou gameplay completo. Assim, as evidências apontam para chamadas externas legadas de publicidade bloqueadas, sem regressão da política do shell demonstrada. Não há captura de Console anterior à B.5 que prove a data de início do aviso, nem evidência suficiente para afirmar que o gameplay inteiro é imune ao bloqueio. MochiAds não foi desbloqueado, o SWF não foi alterado e o aviso não foi suprimido.


### Build e verificações B.5.4

- `node scripts/build-js-bundle.mjs` — passou; bundle recompilado a partir dos 11 módulos-fonte.
- `node scripts/check-aqua-game-window-shell.mjs` — passou; tokens de geometria, motion, consumo do kit, escopo, capabilities, fullscreen/áudio, refresh de tema e cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou após atualizar sua expectativa de cache para a versão B.5.4; contrato canônico do kit e demais refinamentos B.3.1.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e dois dicionários.
- `node --check` em `assets/js/modules/02-games-and-ui.js`, `assets/js/modules/06-shell-and-windowing.js`, `assets/js/bliss98.bundle.js` e nos dois verificadores Aqua — passou.
- `git diff --check` — passou sem erros de whitespace; Git emitiu apenas avisos de conversão LF/CRLF em arquivos já modificados no working tree.
- Cache do CSS do shell e do bundle: `20261210-b5-4-fullscreen-motion-r1`.

A verificação headless cobriu transições, Settings, geometria, Light/Dark, movimento reduzido e inspeção das capturas descritas acima. Continuam pendentes para DIEV: comparar e usar o slider na janela real com diferentes jogos/estados, retestar os itens reprovados da B.5.3 sem alterar o placar histórico 40/47, e confirmar se o bloqueio Mochi afeta algum fluxo de gameplay.

## B.5.5 — animação no Chrome, foco do slider e diálogos flutuantes

**Resultado manual recebido para B.5.4:** DIEV reportou 16/24 aprovados, 5 falhas, 3 pendentes e 0 N/A. Foram aprovados: slider canônico, alinhamento do thumb, apresentação/dimensões de Settings Light, volume/mute, Active/Inactive, fullscreen/saída, letterboxing Flash, troca de tema, Minimize/Restore/Genie, gameplay de Happy Wheels, ausência de novas exceções JavaScript e de erros de carregamento local. Esse placar e o resultado anterior de B.5.3 (40/47, 7 falhas) permanecem históricos; a descrição enviada não associa individualmente todos os casos às cinco falhas e três pendências, portanto não reclassifico casos além do que DIEV informou.

**Dark Mode — causa no código e limite de confirmação:** a regra de foco do range Aqua correspondia também a `:focus-within`, que é acionado quando o input recebe foco por clique/mouse; o outline com offset podia então produzir o contorno residual observado sem navegação por teclado. A fonte canônica agora mantém `:focus-visible` apenas para os seletores `.aqua-ui-volume`, nos modos Light e Dark, preservando a indicação de teclado e removendo a correspondência específica de foco por ponteiro. Isso não altera a geometria nem os acabamentos normais do slider. Não houve navegador isolado funcional disponível nesta rodada para comparar a renderização real do Settings com a Gallery; a eliminação visual dos riscos permanece pendente de reteste manual.

**Fullscreen no Chrome real — causa e resolução confirmadas por DIEV:** o diagnóstico no Chrome indicou `prefers-reduced-motion: reduce` ativo. O CSS desativa as transições nessa preferência, como projetado. DIEV ativou os efeitos de animação nas configurações de acessibilidade do Windows 11 e confirmou que a animação voltou a funcionar e que sua qualidade visual está aprovada. A ausência anterior era consequência da preferência do sistema, não uma regressão do BLISS. O Immersive Fullscreen está aprovado por DIEV. Mantivemos reveal/hide `500ms`, auto-hide `500ms`, reveal delay `0ms`, easing `cubic-bezier(.22,.61,.36,1)` e o suporte a movimento reduzido; não alteramos controlador, alvo, preferência ou CSS de fullscreen. Os placares manuais históricos de B.5.5 não foram reclassificados.

**DOOM Touch Controls — causa confirmada e correção aplicada:** o botão movido ao Gear Aqua recebia `role="menuitem"` e mantinha `aria-pressed`. O listener do adapter enviava uma inversão e o listener delegado do Aqua UI Kit, no mesmo evento de click, invertia `aria-pressed` novamente e encerrava o tratamento como toggle genérico. Como a segunda ação era decidida a partir de um estado que voltava ao valor anterior, o runtime recebia sempre `enabled:true`. O item agora usa `role="menuitemcheckbox"` e `aria-checked`; o clique pede `{toggle:true}` ao DOOM. O runtime DOOM é a fonte de verdade: alterna a visibilidade, responde com `touchControlsEnabled` no estado compartilhado, e o adapter sincroniza o indicador a partir dessa resposta. A entrada inicial também sincroniza o estado. O Aqua UI Kit não trata `aria-checked` como `aria-pressed` genérico, então o clique apenas fecha o menu após enviar a ação. Nenhum runtime é reiniciado. Reteste de alternâncias, gameplay e troca de tema continua necessário.

**Credits & Sources — migração do escopo de jogos:** DOOM, GTA Vice City e NZ Portable declaram créditos no Game Registry. `openGameCredits()` agora usa `createGameFloatingDialog()`, a mesma infraestrutura usada pelos erros de runtime e o mesmo helper Window Manager de arraste. O painel é não modal (`aria-modal=false`), fica diretamente no documento sem backdrop/camada global, acompanha o tema do `body`, aceita seleção do texto, mantém todos os links HTTP(S) do registro, abre links externos com `noopener noreferrer`, fecha por Escape, X ou OK e permite interação com outros aplicativos. Nenhum texto, referência ou licença foi substituído. `showModal()` global e confirmações de outros aplicativos não foram migrados nesta B.5.

**Inventário de outros bloqueios e fronteiras:**

| Fonte / consumidor | Tipo atual | Decisão ou limite |
| --- | --- | --- |
| `showModal()` em `assets/js/modules/03-i18n-and-theme.js` e o elemento global `#modal` | Mensagem, seleção, entrada e confirmação que bloqueiam a interface por overlay | Fora do escopo imediato B.5. Migração gradual após Phase T, com auditoria e autorização próprias; preservar confirmações explícitas. |
| Contacts, `window.confirm()` no fluxo de apagar contato | Confirmação destrutiva nativa do browser | Deve continuar pedindo decisão explícita; migração posterior pode usar dialog compartilhado. |
| iCal, `alert()`/`prompt()`/`confirm()` no módulo `10-ical.js` | Validação, criar/renomear calendário e confirmações de apagar calendário/evento e mover eventos | Bloqueios nativos do browser; classificar por semântica antes de migração posterior. A janela `.ical-modal` é conteúdo local do app, não overlay global. |
| Diálogos internos de jogos em iframes/Ruffle e prompts próprios de serviços externos | Runtime externo | BLISS não controla a implementação; não prometer substituição via dialog do OS. |
| Menus, tooltips, seletores de arquivo e ações do context menu | Componentes com outra função | Não são dialogs e permanecem fora desta política. |

**Happy Wheels / Console:** o usuário confirmou gameplay funcional. O SWF mantém o hash canônico documentado em B.5.4 e contém referências externas a Mochi (`games.mochiads.com`, `cdn.mochiads.com`, `mochimedia.com`, `MochiAd`/`MochiServices`); o bloqueio de host permanece ativo. Registra-se `BlockedHost` como chamada legada externa bloqueada, sem impacto observado no gameplay confirmado por DIEV. Não há evidência que determine quando a mensagem começou. O aviso `ScriptProcessorNode` é separado: a busca nos assets ativos encontrou o uso de `AudioContext.createScriptProcessor()` no código Emscripten/SDL do DOOM, em `assets/games/doom/player/websockets-doom.js` (caminhos de áudio e captura, linhas 684 e 719). Isso é uma origem compatível e provável da depreciação; sem o initiator/stack do Console não é possível provar qual caminho executou no momento do aviso. A ocorrência não foi atribuída ao Ruffle nem aos serviços Mochi. Não foi feita migração para AudioWorklet.

**Ambiente e validação da rodada B.5.5:** Playwright/Selenium/Puppeteer não estavam disponíveis como automação funcional; as tentativas de abrir Chromium headless/CDP isolado não forneceram uma sessão controlável. Nenhum navegador físico, CUA, desktop ou servidor do usuário foi acessado. Portanto, aquela rodada não contém validação funcional nem visual de browser. A aprovação posterior do Immersive Fullscreen e a causa do diagnóstico real estão registradas acima; Dark slider, toggle repetido e créditos não modais continuaram aguardando reteste manual.

### B.5.6 — correções compartilhadas restantes e diagnóstico de Console

**Slider Dark:** a causa do filete de contorno era uma regra global antiga de `index.html` para todos os `input`, que aplicava borda e sombra inset também a `input[type=range].aqua-ui-volume`. A folha canônica define o acabamento Dark do range e de sua track, mas não removia a borda/sombra do próprio input. A regra específica do kit em Dark agora zera somente `border`, `border-radius` e `box-shadow` do input; track, thumb, estados, foco e Light Mode permanecem como estavam.

**DOOM Touch Controls:** o item transformado em `menu-item` herdava `justify-content:space-between`, que afastava o texto do marcador `::before` e o empurrava para a direita. O estilo específico de Touch Controls agora usa alinhamento inicial, `gap` de 8px e texto à esquerda, seguindo a mesma organização do item de opção do Minesweeper. Sem mudança de handlers, protocolo de toggle, runtime ou estado confirmado pelo DOOM.

**Seleção nos diálogos flutuantes:** `body.dragging *` desativa seleção globalmente com `!important`. Os corpos compartilhados de Credits & Sources e de erros agora têm regra específica de restauração de seleção durante esse estado. A infraestrutura continua atribuindo `data-drag="1"` somente à titlebar e o Window Manager inicia o arraste nesse handle; o conteúdo, links e detalhes técnicos continuam livres para seleção/cópia, sem fazer o corpo do diálogo virar superfície de arraste.

**Tema de Credits & Sources e erros:** os diálogos compartilhados guardavam o tema de criação em `data-theme` e `data-blissos-style`, embora as folhas de estilo já sejam governadas pelo tema atual no `body`. Esses snapshots foram removidos. O fundo, texto e detalhes usam tokens de superfície/texto/borda; a titlebar opta pela variante canônica `aqua-ui-titlebar-chrome`, cujos tokens Light/Dark atualizam quando o tema Aqua muda. Bliss98 e BlissOS clássico mantêm seus acabamentos específicos. Como o helper é compartilhado, isso cobre tanto Credits & Sources quanto diálogos de erro sem listeners ou resolvedores paralelos.

**Leitura do log fornecido por DIEV:**

- `ERR_BLOCKED_BY_CLIENT` ocorre no beacon externo Cloudflare e no contador externo `hits.sh` do NZP. São requisições de analytics bloqueadas pelo navegador/extensão, não arquivos locais do BLISS; nenhuma regra de bloqueio foi relaxada.
- As violações de `screen-wake-lock` e `xr-spatial-tracking`, seguidas de `SecurityError` em `XRSystem.isSessionSupported`, vêm do código externo de NZP (`ftewebgl.js`) e da Permissions Policy do documento. O log também registra a inicialização “Nazi Zombies Portable Initialized”. Não foram concedidas permissões nem alteradas as políticas de iframe.
- A depreciação `ScriptProcessorNode` aponta para `websockets-doom.js:719`, caminho legado de áudio DOOM. Não é evidência de falha de áudio nesta interação; não foi migrado para AudioWorklet.
- Após o usuário sair do Pointer Lock, o log mostra a segunda solicitação do DOOM rejeitada com `NotAllowedError: A user gesture is required`. O handler classifica corretamente essa rejeição pós-saída como recuperável e aguarda um novo clique no canvas. O arquivo não registra uma solicitação posterior bem-sucedida; a recuperação por gesto novo segue sem confirmação observável neste log. Não foi alterado o código do pointer lock.
- Referências MochiAds permanecem classificadas como chamadas externas legadas conforme a investigação B.5.5. O log desta rodada não demonstra uma nova falha atribuível a elas; não se desbloqueou host nem se alterou o SWF.

**Verificação nesta rodada:** a inspeção da fonte confirmou que Playwright/Selenium/Puppeteer e uma sessão Chromium isolada controlável continuam indisponíveis. Não houve validação visual ou funcional em navegador e nenhum uso do desktop físico. Permanecem para reteste manual o slider Dark, alinhamento de Touch Controls, selecionar/copiar conteúdo e links dos diálogos, alternar tema com os diálogos abertos e a recuperação real do Pointer Lock após novo clique. O Immersive Fullscreen, especificamente, foi aprovado por DIEV conforme resolução acima.

### Build e verificações estáticas B.5.5

- `node scripts/build-js-bundle.mjs` — passou; bundle compilado a partir dos 11 módulos.
- `node scripts/check-aqua-game-window-shell.mjs` — passou; 28 tokens de geometria e contratos de fullscreen, Touch Controls, diálogo flutuante, links, arraste e cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou; regras do kit e seletor Focus Ring `:focus-visible` em Light/Dark.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e dois dicionários.
- `node --check` para `02-games-and-ui.js`, os dois verificadores Aqua e `assets/js/bliss98.bundle.js` — passou. Os scripts inline do HTML do DOOM foram compilados com `vm.Script` (1 bloco) — passou.
- `git diff --check` — passou sem erros de whitespace; Git emitiu avisos de conversão LF/CRLF para arquivos que já estão modificados no working tree.
- Cache: bundle e `aqua-game-window.css` `20261210-b5-5-floating-dialogs-touch-toggle-r1`; `aqua-ui-kit.css` `20261210-b5-5-focus-visible-r1` (também atualizado na Aqua UI Gallery).
- Chromium/Playwright isolado não forneceu sessão controlável, então nenhuma interação ou captura foi executada. Resultados estáticos não validam animação, aparência ou gameplay.

### Build e verificações estáticas B.5.6

- `node scripts/build-js-bundle.mjs` — passou; bundle compilado a partir dos 11 módulos.
- `node scripts/check-aqua-game-window-shell.mjs` — passou; 28 tokens geométricos e contratos de acabamento Dark do slider, alinhamento de Touch Controls, seleção/arraste de diálogo, tema ao vivo, fullscreen, áudio, capabilities e cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou; regras canônicas do kit, estados Light/Dark e cache.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e dois dicionários.
- `node --check` para o módulo `02-games-and-ui.js`, os dois verificadores Aqua e `assets/js/bliss98.bundle.js` — passou. O script inline do HTML do DOOM foi compilado com `vm.Script` (1 bloco) — passou.
- `git diff --check` — passou; Git emitiu avisos de conversão LF/CRLF em arquivos já modificados no working tree.
- Cache dos dois CSS, bundle e referência da Aqua UI Gallery: `20261210-b5-6-shared-refinements-r1`.
- `playwright`, `puppeteer` e `selenium-webdriver` não estão instalados no workspace. Nenhum navegador ou desktop foi aberto; estes resultados são apenas estáticos e não validam aparência, seleção/cópia, troca de tema ou interação.

Nenhuma alteração foi feita ao controlador ou aos tokens de fullscreen nesta rodada. O Immersive Fullscreen permanece aprovado pelo usuário; as correções B.5.6 restantes aguardam reteste manual.

### B.5.6 — resultado manual informado por DIEV

DIEV reportou **19/21 testes aplicáveis aprovados, 2 falhas, 1 N/A e 0 pendentes, em 22 verificações**. Permanecem aprovados Volume Slider em Light/Dark, Focus Ring Policy, funcionalidade do DOOM Touch Controls, recuperação do Pointer Lock, Floating Dialogs integrados aos temas, Immersive Fullscreen, Active/Inactive, Geometry Invariance, Genie, Settings do Bliss98 e Non-Regression. Esse resultado não substitui nem apaga os placares históricos B.5.3–B.5.5. Os dois problemas que motivaram a B.5.7 são o alinhamento do texto Touch Controls e seleção/cópia nos diálogos; o usuário também apontou baixo contraste dos links no Dark Mode.

### B.5.7 — alinhamento, seleção de texto e contraste de links

**DOOM Touch Controls — causa e correção:** o item usa a classe canônica `.menu-item`, cujo conteúdo começa após `padding-left: 11px`. Antes deste ajuste, o marcador `::before` participava do flex layout com largura de 12px e `gap: 8px`, deslocando o texto do Touch Controls para a coordenada declarada de 31px a partir do início do item, contra 11px dos Credits & Sources. O CSS específico agora posiciona o marcador em uma camada absoluta de 11px dentro da área de padding reservada, sem espaço entre elementos; o texto permanece no início do conteúdo, igual ao item de Credits. O estado selecionado continua vindo do `aria-checked` e do mesmo indicador; handlers, toggle e estado do runtime não foram alterados. Isso é comparação das coordenadas declaradas no CSS, não medição renderizada no browser.

**Seleção nos Floating Dialogs — causa confirmada e correção:** o log enviado por DIEV mostrou `selectstart.defaultPrevented === true` no texto do diálogo, com `bodyDragging === false`, e os eventos atravessaram capture e bubble até `window`. A causa é o handler global `document.addEventListener('selectstart', ...)` em `assets/js/modules/05-media-player.js`: ele não condicionava o cancelamento a um drag ativo e chamava `preventDefault()` para todo alvo fora de `.content`, `input` e `textarea`. Como `createGameFloatingDialog()` anexa os diálogos diretamente ao `body`, seu conteúdo compartilhado não está dentro de `.content` e era cancelado pelo handler. `getEventTargetEl()` em `01-core.js` normaliza o target de texto para o elemento e permite conferir os ancestrais. A correção adiciona `.bliss-game-floating-dialog-content` à exceção da guarda global. Ela libera somente o corpo dos diálogos compartilhados, sem habilitar seleção no Desktop inteiro. A titlebar segue fora da exceção, marcada com `data-drag="1"`, preservando seu arraste e o Window Manager. O log comprova a causa antes da correção; a seleção funcional após a correção ainda requer reteste manual.

Para retestar a seleção após a correção sem modificar estado persistente, executar o snippet observador abaixo no Console do Chrome **com um diálogo aberto**; depois arrastar sobre algumas palavras do conteúdo, conferir `selectionchange`/`window.getSelection()` e executar `window.__b57DialogSelectionDiag.stop()`. Ele apenas lê estilos/eventos/seleção e registra listeners temporários que podem ser removidos pelo método `stop()`.

```js
(() => {
  window.__b57DialogSelectionDiag?.stop?.();
  const dialog = document.querySelector('.bliss-game-floating-dialog');
  const content = dialog?.querySelector('.bliss-game-floating-dialog-content');
  if (!dialog || !content) {
    console.warn('[B5.7] Abra um Floating Dialog e execute novamente.');
    return;
  }
  const label = node => {
    if (node === window) return 'window';
    if (node === document) return 'document';
    if (!(node instanceof Element)) return node?.nodeName || String(node);
    return node.tagName.toLowerCase()
      + (node.id ? `#${node.id}` : '')
      + [...node.classList].map(name => `.${name}`).join('');
  };
  const chain = [];
  for (let node = content; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    chain.push({
      element: label(node),
      userSelect: style.userSelect,
      webkitUserSelect: style.webkitUserSelect,
      pointerEvents: style.pointerEvents,
      dragHandle: node.dataset.drag || ''
    });
  }
  console.table(chain);
  const removers = [];
  const types = ['pointerdown', 'mousedown', 'selectstart', 'pointerup', 'mouseup', 'click'];
  for (const target of [window, document, dialog]) {
    for (const capture of [true, false]) {
      const handler = event => console.log('[B5.7]', {
        type: event.type,
        listenerAt: label(target),
        capture,
        phase: event.eventPhase,
        target: label(event.target),
        defaultPrevented: event.defaultPrevented,
        cancelable: event.cancelable,
        bodyDragging: document.body.classList.contains('dragging'),
        path: event.composedPath().slice(0, 8).map(label),
        selection: String(window.getSelection())
      });
      for (const type of types) {
        target.addEventListener(type, handler, capture);
        removers.push(() => target.removeEventListener(type, handler, capture));
      }
    }
  }
  const onSelectionChange = () => console.log('[B5.7] selectionchange', {
    selection: String(window.getSelection()),
    activeElement: label(document.activeElement),
    bodyDragging: document.body.classList.contains('dragging')
  });
  document.addEventListener('selectionchange', onSelectionChange);
  removers.push(() => document.removeEventListener('selectionchange', onSelectionChange));
  window.__b57DialogSelectionDiag = {
    stop() {
      removers.forEach(remove => remove());
      delete window.__b57DialogSelectionDiag;
      console.info('[B5.7] Observadores removidos.');
    }
  };
  console.info('[B5.7] Observando eventos. Arraste sobre texto no corpo do diálogo; depois execute window.__b57DialogSelectionDiag.stop().');
})();
```

**Evidência detalhada do log recebido de DIEV:** o target foi o parágrafo/texto dentro de `.bliss-game-floating-dialog-content`; `pointerdown`, `mousedown` e `selectstart` completaram capture e bubble até `window`, sem entrada em `body.dragging`. A tabela mostrou `user-select:text` no conteúdo, `none` no `section` e no `body`, e `pointer-events:auto`. O probe seguinte confirmou `selectstart.defaultPrevented:true`, `bodyDragging:false` e seleção vazia, comprovando o cancelamento no handler global descrito acima. A correção está implementada; falta o reteste de seleção/cópia após o fix.

Se o reteste ainda mostrar `defaultPrevented:true`, usar **DevTools → Sources → Event Listener Breakpoints → Control → selectstart** para verificar se outro listener continua cancelando o evento; a guarda compartilhada agora deve permitir o conteúdo do diálogo.

**Contraste dos links — causa e correção:** `.content a` não alcança os links de Credits & Sources porque o diálogo compartilhado é anexado diretamente ao `body`, fora de `.content`; sem regra própria, o navegador aplicava as cores padrão de link azul/roxo. Links dos Credits agora usam o token semântico `--link` nos estados normal e visited, sublinhado persistente, espessura maior em hover e outline `:focus-visible` de `--kbd-border`. Não foram adicionadas cores fixas nem alterada a geometria do diálogo. O resultado de contraste/renderização precisa de reteste manual; não foi medido em browser nesta rodada.

**Verificação e limitações:** não há Playwright, Puppeteer, Selenium WebDriver ou executável Chrome/Chromium/Edge isolado disponível neste ambiente; não foi usado CUA nem o desktop físico. O log de DIEV comprova o cancelamento antes da correção, mas não houve interação de browser após o fix, leitura funcional pós-fix de `window.getSelection()` nem medição renderizada. Alinhamento CSS e contraste dos links também aguardam validação manual. B.5.7 aguarda reteste; B.5 permanece sem aprovação e Phase T não foi iniciada.

### Build e verificações estáticas B.5.7

- `node scripts/build-js-bundle.mjs` — passou; bundle compilado a partir dos 11 módulos.
- `node scripts/check-aqua-game-window-shell.mjs` — passou; 28 tokens geométricos e contratos do shell, incluindo marcador/posição declarada do texto, links por tokens e referências de cache.
- `node scripts/check-aqua-ui-kit-refinements.mjs` — passou; verificações estruturais do Aqua UI Kit e cache do bundle.
- `node scripts/check-game-registry-assets.mjs` — passou; 12 jogos, 35 referências locais e os dois dicionários.
- `node --check` para `05-media-player.js`, `02-games-and-ui.js`, `06-shell-and-windowing.js`, os dois verificadores Aqua e `assets/js/bliss98.bundle.js` — passou.
- `git diff --check` — passou sem erros de whitespace; Git emitiu avisos LF/CRLF para arquivos já alterados no working tree.
- Cache do bundle: `20261211-b5-7-alignment-link-contrast-r2`; `aqua-game-window.css`: `20261211-b5-7-alignment-link-contrast-r1`; `aqua-ui-kit.css` permaneceu `20261210-b5-6-shared-refinements-r1`, pois não foi alterado.
- O log manual de DIEV localizou e comprovou o bloqueador: `selectstart.defaultPrevented:true`, `bodyDragging:false` e seleção vazia. O snippet acima permanece disponível para verificar o comportamento após a correção. O ambiente não tem Playwright, Puppeteer, Selenium WebDriver ou executável Chrome/Chromium/Edge isolado disponível; não houve interação pós-fix, leitura funcional de `window.getSelection()` após a correção nem medição renderizada. B.5.7 aguarda reteste manual.

## Registro histórico do reteste de visibilidade

### B.5.1 — reteste de visibilidade

DIEV reportou **12/13 testes aprovados** no reteste. Os cinco jogos indicados permaneceram visíveis; Genie e minimizar/restaurar funcionaram. O único item pendente foi a limpeza de dois avisos de permissão de iframe no Console (`Unrecognized feature: 'pointer-lock'` e a precedência de `allow` sobre `allowfullscreen`). Esse resultado substitui apenas o estado de reteste: o registro original de **0/59, 10 falhas e 49 pendentes** permanece no histórico abaixo.

## B.5.1 — regressão crítica de visibilidade e correção

O primeiro reteste manual reportou **0/59 aprovados, 10 falhas e 49 pendentes**. A revisão visual/funcional foi interrompida porque a janela do jogo não permanecia visível. Os dez itens visuais não foram avaliados individualmente; o resultado original permanece registrado sem ser reclassificado como aprovado.

**Causa raiz confirmada no CSS:** a regra raiz do shell B.5 em `assets/themes/aqua/css/aqua-game-window.css` declarava `position: relative` para `.window.game-window-independent.aqua-game-window-v2`. O Window Manager cria a janela como `.window`, não define `style.position` inline e a posiciona por `left`, `top`, `width` e `height`; a regra compartilhada em `index.html` estabelece `position:absolute`. O seletor Aqua, mais específico, substituía esse contrato e fazia a janela usar seu ponto estático de fluxo como origem, afetando a geometria consumida na abertura e nas animações do Dock/Genie. A rotina Genie compartilhada limpa `transform`, `opacity`, `pointer-events`, `will-change` e a classe ao terminar; o conflito identificado está na regra de posicionamento do elemento real, não na finalização da animação.

**Correção aplicada:** removida somente a declaração `position: relative` da regra raiz do shell, deixando o Window Manager manter `position:absolute`. O posicionamento relativo interno continua nos elementos que precisam dele, como titlebar e Gear. Nenhuma regra de Genie, persistência, runtime ou tema clássico foi alterada. O CSS do shell recebeu o identificador de cache `20261210-b5-1-window-position-r1`. O verificador estrutural agora confirma que a regra raiz do shell não declara `position` e que a regra global do Window Manager permanece presente.

**Limitação da implementação:** a inspeção estática não mede estilos computados nem prova o comportamento do Genie. No reteste manual posterior, DIEV confirmou que os cinco jogos citados permaneceram visíveis e que Genie e minimizar/restaurar funcionaram; o resultado agregado foi 12/13, com o aviso de iframe restante encaminhado à B.5.2.

O reteste manual da regressão de visibilidade foi realizado para os cinco jogos citados; os resultados agregados e o aviso remanescente estão registrados na atualização B.5.1 acima. Naquele momento, a aprovação geral ainda dependia da matriz ampliada; DIEV concluiu essa validação posteriormente com 65/65 em 11/12/2026, conforme o encerramento no início deste relatório.

### B.5.2 — correções de shell, controles e permissões

**Causas identificadas pelas capturas e pelo código:** o frame tinha raio de 7px, mas o titlebar filho não tinha os raios superiores; o overflow externo precisa permanecer visível para preservar as sombras do menu e os handles; o botão Fullscreen usava `aqua-ui-icon`, herdando superfície, dimensões mínimas e estado selecionado do ícone genérico; a legenda longa de volume ocupava uma coluna fixa de 42px; Minesweeper não possuía toolbar de runtime e seus controles ficavam apenas no conteúdo; os três runtimes iframe compartilhados declaravam `pointer-lock` dentro do atributo `allow`, que é uma diretiva Permissions Policy inválida. Além disso, os templates declaravam `allowfullscreen` redundante junto com `allow="fullscreen"`.

**Correções aplicadas:** o titlebar recebe apenas os raios superiores internos ao frame, mantendo `overflow: visible` para as sombras e a área de resize; o Fullscreen recebe dimensões aprovadas de 17,5px/ícone de 16px e neutraliza superfície/seleção sem remover o foco acessível por teclado; a legenda visível usa a tradução curta “Volume”, preservando o rótulo acessível integral e o slider canônico de 105px; o Gear de Minesweeper deriva Beginner/Intermediate/Expert das opções do select real, aciona o evento `change` existente, move o botão New Board original e oculta Difficulty/Restart apenas enquanto Aqua está aplicado; sair do Aqua restaura nós, atributos e estados originais sem remontar a partida. Removemos somente o token `pointer-lock` inválido das permissões iframe e os atributos `allowfullscreen` redundantes; mantivemos `fullscreen` em `allow`, sem adicionar sandbox ou mudar as demais permissões.

**Verificação B.5.2:** os verificadores estruturais, de geometria, de permissões, do catálogo, a sintaxe dos módulos e bundle, build e `git diff --check` passaram. Cache atualizado para `20261210-b5-2-shell-controls-r1` no CSS do shell e bundle. Não foi feita validação visual ou funcional de navegador; os estilos computados, interação rádio, sincronização do runtime, troca de tema, fullscreen e ausência dos avisos precisam de validação manual. B.5 permanece não aprovada até esse reteste.

## Matriz histórica de reteste antes do encerramento

Esta era a matriz de reteste antes da aprovação final: quatro estados Light/Dark e Active/Inactive, alternâncias entre duas janelas de jogo e entre jogo/aplicativo comum, recuperação pelo Dock e após Minimize/Restore; acabamentos Active/Inactive sem mudança geométrica; primeiro clique sem input de gameplay; runtimes DOM, Canvas, Ruffle e iframe; slider Dark e Focus Ring por teclado; Touch Controls e toggle; seleção/cópia e links em diálogos, tema ao vivo, BlissOS clássico e Bliss98, arraste pela titlebar e interação com outros apps; letterboxing dos seis jogos Flash; Gear/Volume/Mute e áudio; Minesweeper; Menu do Dope Skate; drag, maximize, restore e resize; troca de tema sem remontagem; avisos iframe; Aqua UI Gallery e controles convencionais nos outros temas. DIEV concluiu a validação consolidada em **65/65**, sem pendências, em 11/12/2026; a B.5.7 R2 recebeu 8/8. O Immersive Fullscreen e `prefers-reduced-motion` também foram aprovados. Os resultados intermediários de B.5.3 (40/47), B.5.4 (16/24) e B.5.5 (31/38) permanecem históricos e inalterados.
