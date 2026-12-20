# BlissOS — Architecture

**Snapshot:** 2026-12-12 · A.8.1 e a arquitetura consolidada aprovadas em 34/34; manutenção M concluída; B.3.1 aprovada em 21/21; B.4.3 aprovada; B.5 concluída e aprovada por DIEV em 65/65. A matriz final e o baseline Git estão em `docs/audits/B5_IMPLEMENTATION.md`.

**Limite:** esta atualização documental registra o resultado informado pelo usuário; não é uma nova auditoria do código. Referências de linha da auditoria são aproximadas e podem mudar.

## 1. Visão estrutural

```mermaid
flowchart TD
  APPS[APPS: registro central] --> LIB[Games: Home, All, Search, Top, Recent]
  APPS --> PROJ[Seeker, Launchpad e atalhos pessoais]
  APPS --> SHELL[Game Window Shell]
  APPS --> TRACK[Tracking por game ID]
  SHELL --> R[Ruffle adapter]
  SHELL --> I[Iframe adapter]
  SHELL --> C[Custom runtimes]
  R --> R6[6 instâncias SWF independentes]
  I --> I3[DOOM / GTA / NZ]
  C --> C3[Minesweeper / Snake / Dope Skate]
  SHELL --> WM[Window manager / Dock / Taskbar]
```

O desenho é conceitual e representa responsabilidades, não uma lista literal de classes. O catálogo de jogos foi centralizado; os domínios mais amplos da plataforma ainda serão auditados conforme [ROADMAP.md](ROADMAP.md).

BlissOS é o nome da plataforma; os nomes oficiais de exibição são Bliss98 (`bliss98`), Bliss Platinum (`blissos`) e Bliss X (`blissaqua`), conforme [PROJECT_VISION.md](PROJECT_VISION.md) e [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). A constante `BLISS_IDENTITY_NAMES` em `assets/js/modules/03-i18n-and-theme.js` é a fonte única dos nomes exibidos; aliases preservam as chaves de tradução já usadas por login, Settings e wallpaper. Os identificadores de tema, app, armazenamento e assets permanecem estáveis.

## 2. Mapa do código conhecido

| Local | Responsabilidade conhecida |
| --- | --- |
| `assets/js/modules/01-core.js` | Estado e estruturas centrais; contém `state.folders.games` potencialmente legado. |
| `assets/js/modules/02-games-and-ui.js` | Adapters, lógica dos jogos, tracking, diagnósticos, áudio, shield e catálogo derivado. |
| `assets/js/modules/03-i18n-and-theme.js` | Traduções e temas. |
| `assets/js/modules/04-app-content.js` | Registro `APPS`, metadados e renderers de conteúdo. |
| `assets/js/modules/06-shell-and-windowing.js` | Criação de janelas, foco, Desktop, lifecycle e integração do shell. |
| `assets/js/modules/08-launchpad-aqua.js` | Projeção Launchpad Aqua. |
| `assets/games/doom/player/index.html` | Integração local do player DOOM, cursor, áudio e saves. |
| `index.html` | Estilos, estrutura da página e referência/cache do bundle. |
| `scripts/build-js-bundle.mjs` | Compilação do bundle. |
| `assets/js/bliss98.bundle.js` | Bundle gerado; editar módulos-fonte em vez de alterar apenas o bundle. |
| `docs/ADDING_GAMES.md` | Guia de integração e remoção. |

### Assets por tema

Ícones exclusivos de Bliss98, Bliss Platinum e Bliss X/Aqua ficam em `assets/themes/{bliss98,blissos,aqua}/icons/`; ícones realmente compartilhados por identidade e bytes ficam em `assets/shared/icons/`. A textura Aqua do Launchpad fica em `assets/themes/aqua/textures/`, e os trays exclusivos do Dock BlissOS em `assets/themes/blissos/dock/`. `getMigratedIconAssetPath()`, `getBlissOSAssetPath()`, `getBlissOSFallbackPath()` e `getAquaIconPath()` mantêm compatibilidade com caminhos de ícones antigos, inclusive os construídos dinamicamente por Settings, enquanto novos caminhos de código usam os destinos organizados. Para jogos, um caminho declarado explicitamente para o tema solicitado pelo consumidor é autoritativo e não passa por uma segunda reescrita; a seleção desse override usa `state.settings.theme`, não o modo visual efetivo retornado por `getCurrentOsThemeChoice()` (por exemplo, Bliss X mantém o tema interno `blissos` e continua escolhendo `icons.blissos`). Sem override explícito, os resolvers temáticos compartilhados continuam aplicando os fallbacks existentes. A compatibilidade é de resolução em runtime; não reescreve valores persistidos.

## 3. Registro e projeções

`APPS` é a fonte central do catálogo. `getRegisteredGames()`, `getGameById()`, `getGameRuntime()`, `getRegisteredGameIconFile()` e `getGamesHubIds()` são funções observadas na auditoria que derivam registros, runtime, ícones e IDs. `getThemedIconHtml()` passa o tema solicitado a `getRegisteredGameIconFile(id, themeChoice)` e respeita somente o override declarado para esse tema; caminhos sem override seguem para `getIconFor()`. O tema visual efetivo pode diferir do tema solicitado em BlissOS com estilo Aqua, mas não substitui um override explícito do tema interno `blissos`.

O ID estável do jogo identifica janela, tracking e associação ao histórico. O nome traduzido não é ID. Games, busca, Top Games, Recently Played, Seeker e Launchpad devem consultar o catálogo derivado. A Home tem até 12 itens decorativos em seis grupos; All Games e busca não herdam esse limite.

Adicionar um jogo não cria atalho automaticamente. Remover um jogo o retira das listas derivadas, preservando histórico e atalhos pessoais; atalhos antigos informam indisponibilidade. Reintroduzir o mesmo ID recupera histórico correspondente. Dock/taskbar refletem janelas em execução e pins quando aplicáveis.

No Desktop, `arrangeIcons()` registra somente a ordem estável dos IDs por tema; `renderIcons()` projeta essa ordem na área útil atual sem gravar coordenadas de resize. O arraste explícito troca para layout manual e salva posições por tema em `bliss98_icon_positions_<tema>`. Coordenadas antigas do filesystem e a chave legada de Bliss98 permanecem como fallback de leitura; mudanças de viewport ou de tema não as sobrescrevem. Quando a grade visível não comporta todos os ícones, o grid do Desktop permite rolagem vertical. Essa regra é local ao Desktop e não altera pins ou projeções de Dock/Launchpad.

Dock e Launchpad Aqua conservam nas preferências os IDs de apps temporariamente ausentes do catálogo; a projeção visível omite esses apps e restaura pin, ordem e pasta quando o mesmo ID volta. Alterações explícitas feitas enquanto um app está ausente continuam sendo salvas sem descartar os IDs ocultos não relacionados. A Trash Platinum é uma projeção Desktop do registro e do VFS central: fica oculta apenas para Aqua, drop usa hit-test compartilhado e abrir usa navegação Seeker. Os ícones derivam de state.trash; não há armazenamento ou implementação duplicados.

No Dock Aqua de Bliss X em viewport desktop compacta, `renderBlissOSDock()` calcula um fator temporário de ajuste com `getAquaMobileDockFitScale()` a partir da largura útil e da geometria dos itens, espaçamentos, separador e sobra do tray. Quando o conteúdo não cabe, remove o limite de largura do trilho interno para manter a base de vidro centralizada com a largura intrínseca do grupo e aplica o mesmo fator ao Dock. `dockSize` continua sendo a preferência solicitada; a renderização compacta não a substitui e recalcula o tamanho normal quando há espaço. A rota específica de Dock móvel permanece separada.

No sistema de arquivos virtual, `state.fs.items` é indexado por ID estável e cada item usa `parentId` para relacionar-se a uma pasta; `getFsChildren()` deriva filhos não enviados à Lixeira. A Lixeira é uma coleção separada de IDs (`bliss98_trash`): `moveIconsToTrash()` e `restoreFromTrash()` alternam essa marca e persistem o filesystem, preservando o ID, o conteúdo e o `parentId` do item. Ao mover uma pasta para a Lixeira, seus documentos continuam ligados à pasta; restaurar a pasta torna a hierarquia existente acessível novamente, sem recriar os filhos. `createFolder()`/`createTxtFile()` e `openFolderWindow()`/`openSeekerSection()` alimentam a mesma navegação do Seeker, inclusive quando a pasta é aberta pelo Desktop, Start ou Dock. Foram adicionados casos permanentes de Playwright para TXT salvo enviado à Lixeira, recarga e restauração, e para uma pasta com três TXT restaurada com hierarquia e conteúdos. Eles foram verificados sintaticamente, mas a execução funcional aguarda Chromium headless gerenciado disponível; a validação manual anterior após reinício cobre um TXT avulso e uma pasta com três TXT. Ver estado e limites da fase em [ROADMAP.md](ROADMAP.md).

No menu Start clássico, `positionStartSubmenu()` limita o painel à área útil acima da barra de tarefas e permite rolagem interna quando a lista excede esse espaço. O recálculo após resize preserva a rolagem; se um item do submenu continua focado, o reposicionamento mantém esse item visível e atingível.

As mudanças de idioma atualizam a apresentação dos apps sem desmontar a instância nos casos corrigidos de iCal, Media Player e Videos. No Media Player, busca, fontes, cabeçalhos e contagem da biblioteca usam `I18N`; `mpRender()` atualiza o texto dinâmico sem substituir o elemento `<audio>` nem traduzir metadados fornecidos pela faixa. Em Videos, preservar os elementos locais `<video>` mantém a reprodução ativa; o link do canal é traduzido in-place por `applyI18nTo()`. Conservar a sessão não equivale a declarar consolidado o lifecycle de todos os aplicativos. Os escopos e evidências delimitados estão em [ROADMAP.md](ROADMAP.md).

A arquitetura de armazenamento do histórico ainda usa `state.user` como parte da chave; renomear o usuário pode mudar a chave. TD-001 planeja resolver esse risco na fase 11, sem apagar dados existentes.

## 4. Runtimes e capacidades auditadas

Dimensões abaixo são configurações conhecidas do registro, não medições de navegador. Mínimos incluem a janela, não necessariamente o stage. Para alterações, confirmar o código real.

| Jogo | Adapter | Viewport lógico / proporção | Mínimo desktop / mobile | Áudio BLISS | Fullscreen BLISS | Auto-pause compartilhada |
| --- | --- | --- | --- | --- | --- | --- |
| Minesweeper | Custom DOM | Sem proporção fixa confirmada | 930×780 / 300×340 | Não | Não declarado | Timer pausa ao minimizar; retoma ao restaurar |
| Snake | Custom canvas | Ver runtime | 500×620 / 280×280 | Não | Sim | Sim; retomada manual |
| DOOM | Iframe local | 4:3 | 960×680 / 320×420 | Sim | Sim | Não |
| Alien Hominid | Ruffle | 550×400 (11:8) | 640×480 / 320×240 | Sim | Sim | Não |
| Antbuster | Ruffle | 500×500 (1:1) | 640×480 / 320×240 | Sim | Sim | Não |
| Bowman 2 | Ruffle | 400×300 (4:3) | 640×480 / 320×240 | Sim | Sim | Não |
| Happy Wheels Demo | Ruffle | 900×500 (9:5) | 640×480 / 320×240 | Sim | Sim | Não |
| Line Rider Beta 2 | Ruffle | 800×600 (4:3) | 640×480 / 320×240 | Sim | Sim | Não |
| Sewer Skater | Ruffle | 450×350 (9:7) | 640×480 / 320×240 | Sim | Sim | Não |
| GTA Vice City | Iframe externo | Responsivo/livre, sem proporção fixa confirmada | 960×680 / 320×420 | Não | Sim | Não |
| NZ Portable | Iframe externo | Responsivo/livre, sem proporção fixa confirmada | 960×680 / 320×420 | Não | Sim | Não |
| Dope Skate | Custom canvas | 640×360 desktop; 640×640 mobile; janela responsiva | 1360×820 / 280×280 | Sim | Sim | Sim; retomada interna |

DOOM tem Touch Controls e créditos. GTA e NZ têm créditos e permissões de captura conforme configuração; não oferecer áudio externo fictício. Snake e Dope Skate têm controles mobile. Confirmar capabilities declaradas e métodos disponíveis antes de exibir um controle.

## 5. Contrato de janela e lifecycle

Uma janela independente por ID (`win_<appId>` no DOM; `appId` no estado). Reabrir uma janela existente recupera foco ou restaura sem criar outra instância. A biblioteca permanece independente, incluindo busca, filtros, scroll e navegação.

O Window Manager compartilhado é a autoridade de foco, z-order, geometria e estado das janelas. Os adapters gerenciam conteúdo, APIs do motor e ações específicas; montagem/ready, foco/blur, minimize/restore, resize, fullscreen e destroy dependem do runtime. Ao reabrir uma janela minimizada pelo Taskbar/Dock ou pela entrada principal do app, preserva a mesma instância e chama `applyViewportSafeWindowRect()` antes de revelá-la: `getViewportSafeRestoreRect()` mantém o retângulo se couber na área útil atual e, se não couber, ajusta-o. `openApp()`, `restoreWindow()` e `restoreFromDock()` compartilham esse caminho de aplicação, preservando animações específicas por tema. Os testes dirigidos do Seeker cobrem Taskbar/Dock e reabertura por menu do sistema em Bliss98, Platinum e Aqua, não todos os aplicativos. Ver progresso e limites por domínio em [ROADMAP.md](ROADMAP.md).

- A inicialização bem-sucedida registra uma sessão; foco, resize, maximize, restore e fullscreen não registram sessões adicionais.
- Ruffle usa uma biblioteca compartilhada, mas cada janela possui player próprio (`renderRuffleGameMarkup()`, `mountRuffleGameRuntime()`). A resolução de `load()` é o sinal observado; não prova toda a compatibilidade do SWF.
- Iframes usam `renderIframeGameMarkup()` e `mountIframeGameRuntime()`. O DOOM usa handshake específico; iframes externos têm apenas `document-loaded`/`document-load`, que pode ocorrer em páginas de erro. Não confundir com gameplay pronto.
- Fechar deve destruir runtime, limpar listeners, referências, timers e áudio; descartar callbacks atrasados. Não recriar uma instância em transições de janela.
- Falha antes do ready confiável não contabiliza sessão; retry legítimo limpa instância inválida e cria nova tentativa sem recarregar o site.

### Aqua Game Window Shell — B.5

O shell funcional continua compartilhado. `refreshAquaGameWindowShellPresentation()` projeta a apresentação apenas nas janelas `.game-window-independent` quando o subtema Aqua está ativo; ao trocar de tema, restaura os nós originais nos pontos marcados por comentários, sem recriar o runtime. Os controles de áudio e ações são os mesmos elementos/listeners que os adapters e bindings já usam. `applyOsTheme()` reconcilia a apresentação das janelas abertas.

Em Aqua, a titlebar contém os traffic lights do Window Manager, título/ícone do registry, Settings Gear opcional e Fullscreen opcional. Ação de menu e áudio vêm de capabilities e da instância do adapter; o Gear fica oculto sem ações reais, exceto Minesweeper, cuja configuração autorizada reutiliza opções e ações nativas já renderizadas. O menu de dificuldade deriva suas opções do select real, dispara o mesmo evento `change`, move o botão New Board original e oculta o controle duplicado e Restart somente no subtema Aqua; ao sair do subtema, os elementos e estados originais são restaurados sem remontar o runtime. Back/Forward não é renderizado porque nenhum dos 12 registros declara navegação. Um controle genérico de fullscreen pode ser projetado para a titlebar quando uma capability real existe; o callback usa `context.requestFullscreen()` compartilhado. Em Aqua, esse método pede fullscreen da janela do jogo para preservar chrome e uma saída visível; nos outros temas o alvo legado do runtime permanece.

`assets/themes/aqua/css/aqua-game-window.css` contém uma única definição dos tokens geométricos B.4.3 e regras de composição do shell. A variante universal `aqua-ui-titlebar-chrome` fica na folha canônica `aqua-ui-kit.css`; ela só altera acabamento quando explicitamente aplicada e não modifica os 46 componentes padrão. As regras são limitadas à apresentação Aqua de Bliss X, sob o tema interno `blissos`. O Window Manager é a fonte canônica de Active/Inactive: atualiza `.active` e `data-active`, limpa filtros inline residuais e emite `bliss:game-window-focus-change` para sincronizar o input shield compartilhado. O CSS deriva o acabamento dos atributos da janela, sem depender apenas de `:focus-within`. O Ruffle reconhece fullscreen na janela externa do Window Manager ou no shell e ajusta o host à proporção registrada após a mudança de viewport. O fullscreen imersivo recolhe/revela a titlebar por transformação para preservar a geometria; os tokens B.5.4 mantêm 500ms em ambas as direções, espera de 500ms, atraso de reveal 0ms e easing aprovado. A divergência observada no Chrome foi diagnosticada como `prefers-reduced-motion: reduce`; DIEV ativou animações do Windows e confirmou o funcionamento e a qualidade visual, mantendo-se o suporte à preferência. Os iframes declaram `fullscreen` em `allow`; não usam token Permissions Policy `pointer-lock` nem atributo `allowfullscreen` redundante. A inspeção headless dos seis jogos Flash e o reteste manual final estão documentados no relatório B.5; a B.5 foi aprovada por DIEV em 65/65.

No menu da engrenagem Aqua, os nós já renderizados são agrupados em áudio (volume e mute), ações do jogo e créditos, nessa ordem. Um separador aparece apenas entre grupos presentes. O grupo nativo do Minesweeper conserva o seletor de dificuldade e a ação de novo tabuleiro. Fullscreen permanece na titlebar e a autopausa segue no lifecycle do runtime.

### Game Window Shell Platinum — D.1

O shell Platinum aplica-se às janelas independentes em `blissos/classic`; Fechar, Minimizar e Maximizar mantêm os nós e handlers do Window Manager. DOOM preserva a ordem do renderer e encaixa o iframe segundo a proporção registrada (`--game-runtime-aspect-ratio`). A revisão final aprovada deixou Snake e Minesweeper sem barra de controles nos três sistemas; não documentar a barra Platinum intermediária como contrato vigente. A projeção de controles nativos permanece reversível nas apresentações que a utilizam. A abertura compacta, o ajuste da grade do Minesweeper e o canvas responsivo do Snake preservam estado lógico e tamanho manual durante a sessão. O slider Platinum usa estado de áudio existente. Parâmetros visuais aprovados estão em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md); progresso e resultados estão em [ROADMAP.md](ROADMAP.md).

### Platinum Universal Window Shell — U.3-P1

`assets/themes/blissos/css/platinum-window-shell.css` é a fonte única do chrome externo D.1 aplicado a janelas do tema interno `blissos` no estilo `classic`. Ele consome o mesmo `.window > .frame > .titlebar` e os mesmos nós `.wctl` criados por `createWindowElement()`; não adiciona listeners, remonta aplicações nem altera o estado do Window Manager. `platinum-game-window.css` conserva apenas as regras de conteúdo/runtime dos jogos, como toolbars, áreas 4:3, painel compacto e fullscreen. A variante padrão recebe a moldura compartilhada; uma variante estrutural detecta `.ical-app`, `.contact-book` e `.games-header` e deixa os contêineres externos desses apps sob as regras próprias, preservando, por exemplo, o livro de Contacts, a sombra e os cantos do iCal e as texturas do Game Center. Desde R3, o Media Player usa o chrome externo compartilhado e mantém seus controles de reprodução internos. Títulos convencionais revelam o nó de ícone já resolvido por `getThemedIconHtml()`; `updateOpenWindowTitleIcons()` e `setWindowTitle()` continuam responsáveis por atualizá-lo, enquanto o ícone contextual de localização do Seeker permanece no próprio conteúdo. R1 ajusta apenas CSS, sem alterar handlers, runtimes ou ações. A implementação não se aplica a Bliss98, Bliss X/Aqua, diálogos ou superfícies especiais e ainda aguarda aprovação visual de DIEV.

R2 mantém esse contrato: `platinum-window-shell.css` também é a fonte dos tokens de titlebar e opacidade dos controles, inclusive para jogos; `platinum-game-window.css` consome o token de superfície de conteúdo dos jogos sem duplicar os valores do shell. Statusbars genéricos são renderizados por `createWindowElement()` como Ready/©/plataforma e são ocultados somente no nível direto `.frame > .statusbar`; elementos internos e toolbars de app não correspondem a esse seletor.

R3 reforça a moldura e a sombra rígida por tokens do shell e substitui o mecanismo de estrias para que ambos os lados do título sejam preenchidos. `#win_mediaplayer` deixa de ser uma exceção estrutural no Platinum; seu cabeçalho próprio é oculto nesse estilo, enquanto a delegação de drag aceita o título do Window Manager sem remontar a sessão. `applyOsTheme()` atualiza também a janela de Poesias por `renderPoetryWindow()`, que usa o resolver temático existente e conserva o elemento de janela e o estado de seleção/navegação. A mudança fica restrita ao caminho de troca de tema e não altera armazenamento.

### Controles materiais Aqua — U.4-X1

`aqua-ui-kit.css` define a família aditiva `aqua-ui-material-*` e tokens de materiais/estados. `renderICalApp()` atribui classes aos controles já existentes; `icalRender()` mantém o estado selecionado e expõe `aria-selected`, e os handlers de iCal continuam executando calendário, navegação e busca. O acabamento de produção é escopado a `#win_ical` sob Bliss X/Aqua; header usa textura local e a busca não recebe as regras materiais. R1 corrige na família compartilhada o estado Leather: normal transparente sobre a textura contínua, seleção escura/translúcida com sombra interna e pressão temporária; estilos antigos de seleção clara do iCal não devem inverter a profundidade. A família não altera os 46 controles universais nem autoriza a migração de outros consumidores.

## 6. Foco e input

Separar janela ativa, DOM focus, autorização de input e captura do mouse. A política aprovada exige que o primeiro gesto completo em janela inativa apenas recupere foco; o seguinte interage. O shield compartilhado também cobre Snake e Minesweeper através de `mountNativeGameRuntimeInputShield()` em `assets/js/modules/02-games-and-ui.js`. DIEV reportou a validação manual do First-Click Policy aprovada em 7/7 como parte dos 34/34 da A.8.1.

Eventos de Shadow DOM devem ser reconhecidos através de `event.composedPath()` nos handlers do Desktop (clique, context menu, rubber-band). Não usar apenas `.closest('.window')` no alvo interno. A correção A.5.5 evitou captura de ponteiro pelo Desktop e perda indevida de foco do Ruffle.

Pointer Lock pertence ao runtime/navegador; não confundir liberação com perda de janela ativa. DOOM possui proteção específica do canvas e cursor visível quando desbloqueado (`data-pointer-locked`). Não recapturar automaticamente. Uma tentativa recuperável de captura não deve gerar erro fatal. Não introduzir atalho universal alternativo a ESC.

Auto-pause somente se seguro; recuperação de foco não retoma gameplay automaticamente. Retomada via interface interna. Minesweeper mantém a exceção aprovada de retomada do timer ao restaurar. Não chamar externamente `pauseMainLoop()`/`resumeMainLoop()` do DOOM, devido ao risco de conflito com Asyncify. Suspender Ruffle não equivale a menu nativo do SWF.

## 7. Áudio, viewport e interface externa

`DEFAULT_GAME_AUDIO_VOLUME` é a referência central (50%). Cada nova instância compatível inicia sem mute; ajustes são locais. Mute/unmute preservam último volume escolhido durante a instância. Minimizar/restaurar/maximizar/foco não redefinem; fechar e reabrir cria 50%. Não alterar Media Player nem apagar storage global antigo.

A classe `.game-audio-controls` é compartilhada; não reintroduzir CSS de slider restrito a IDs individuais. O Ruffle aplica volume normalizado por player; DOOM utiliza integração própria de ganho. Não suspender áudio global para mutar uma janela. Iframes externos sem API documentada não recebem slider.

Jogos de proporção fixa: resize normal mantém proporção da área jogável, considerando chrome separadamente. Maximize/fullscreen centralizam área jogável com barras pretas conforme necessário. Para Ruffle, restringir o viewport real à proporção do SWF e clipar o excedente; não apenas esconder overflow do container externo. Jogos responsivos permanecem livres. Preservar coordenadas do mouse, partida e instância.

No resize compartilhado, `getGameRuntimeAspectForWindow()` retorna uma proporção positiva apenas para jogos do Window Shell com aspecto fixo; `0` significa que o caminho livre deve ser usado. `beginResize()` consulta `[data-runtime-playable-area]` somente para proporção positiva e só usa `getBoundingClientRect()` depois de confirmar que o resultado é um `Element`. Assim, janelas convencionais e jogos responsivos nunca tratam o sentinela numérico como DOM, enquanto jogos fixos mantêm a medição real do stage.

**A.8.1 e Phase A aprovadas:** `runtime.capabilities` é a fonte de verdade para áudio, fullscreen, touch controls e credits; flags booleanas duplicadas foram removidas do registro. `renderGameRuntimeToolbar()` compõe os controles padrão para Flash/iframe e as ações configuradas para Dope Skate; Snake e Minesweeper mantêm suas interfaces sem uma barra vazia. Ações específicas permanecem nos adapters. `getGameRegistryDiagnostics()` verifica IDs, traduções, capabilities, contratos de toolbar e configuração; `node scripts/check-game-registry-assets.mjs` verifica referências locais sem rede. DIEV reportou validação manual final de **34/34**, 0 falhas, 0 N/A e 0 pendências: First-Click 7/7, Shared Toolbar & Capabilities 8/8, Universal Audio 8/8 e Essential Regressions 11/11. Esta aprovação fecha a Phase A. O design visual final permanece nas fases B–D.

## 8. Persistência, erros e limites aceitos

| Domínio | Contrato |
| --- | --- |
| DOOM | `/savefiles` sincronizado com IndexedDB; fechamento aguarda gravação e não deve destruir dados em falha. Origem local e publicada podem ter storages independentes. |
| Ruffle | SharedObjects da versão web 0.6.0 ficam no `localStorage` da origem e usam uma chave com host e caminho do SWF. Trocar o diretório pode separar o save mesmo mantendo o ID do registro. Em M.3.5, DIEV aceitou explicitamente esse risco para Antbuster e Line Rider Beta 2; os dados antigos não foram apagados ou migrados e os jogos podem não reconhecê-los no novo caminho. Não impor o sistema de saves do DOOM. |
| Dope Skate | Preservar leaderboard, identificação, recordes, configuração e persistência existentes; não alterar produção para testar. |
| Histórico | Preservar registros de jogos removidos; TD-001 trata identidade de usuário no futuro. |
| Erros e créditos de jogos | `createGameFloatingDialog()` reutiliza a superfície de erro existente, o arraste do Window Manager e o estilo por tema. Dialogs não modais, sem backdrop, fora do registro de janelas; detalhes/textos selecionáveis e fechamento explícito. Erros são deduplicados enquanto o diálogo correspondente estiver aberto. Credits & Sources mantém links e metadados do Game Registry. |

### Settings & Preferences — estado atual auditado

`state.settings` é o modelo em memória. `bliss98_os_theme` guarda o sistema selecionado; `bliss98_os_profiles` guarda preferências de Bliss98, Bliss Platinum e Bliss X. `loadOsProfiles()` combina perfis salvos com defaults, `applyOsProfile()` aplica o perfil ativo e normaliza/clampa os campos numéricos suportados, e `syncOsProfile()` persiste as alterações feitas pelos controles. `01-core.js` também declara defaults de bootstrap antes da inicialização dos perfis em `07-init.js`; para valores alterados, a gravação e reativação passam pelos perfis.

Os perfis incluem wallpaper, preset/título, modo escuro, opções do Dock, visibilidade de ícones, efeitos, formato do relógio e volume/sons. Idioma (`bliss98_lang`), animações (`bliss98_animations`, `bliss98_app_open_anim`), tamanho dos ícones do Desktop (`bliss98_large_desktop_icons`), modo de exibição do wallpaper (`bliss98_wallpaper_mode`) e controles móveis são globais; fullscreen é estado do navegador, não preferência persistida. Chaves individuais antigas como `bliss98_wallpaper` e `bliss98_darkmode` permanecem como compatibilidade/mirror. A consolidação ou migração geral dessas chaves pertence à Fase 11.

### U.5.1 — Perfil local e fotos

`assets/js/modules/15-user-profile.js` é a fonte única do perfil local, exposta por `window.BlissUserProfile`. A estrutura v1 é `{ version, id, displayName, profilePictureId, installationComplete }`, persistida em `bliss98_user_profile_v1` por `safeStorage`. O ID é gerado localmente e não pode ser alterado por `update`; `completeInstallation()` é o único contrato que muda `installationComplete` para `true`, para ser chamado pelo Installer somente após confirmação explícita. `bliss98_user` permanece como entrada de migração de nome; System Login lê nome e foto do perfil concluído; “Clear Profile” permanece legado e limpa apenas o nome, mantendo ID/foto/histórico. Dados v1 inválidos recebem fallback validado; a carga inválida original é guardada em `bliss98_user_profile_invalid_backup_v1`, e versões futuras não são regravadas por runtime antigo.

Sistema selecionado (`bliss98_os_theme`) e preferências/Dark Mode por sistema (`bliss98_os_profiles`) permanecem em suas fontes atuais, fora do perfil de usuário. Histórico de jogos agora usa `bliss98_games_play_stats_v1:profile:<id-codificado>`; na primeira leitura, copia os dados da chave legada do nome atual, sem apagar nem reescrever a chave antiga. Saves e leaderboards com outros contratos permanecem inalterados. O modelo continua local ao navegador, sem conta, autenticação, backend ou envio pelo módulo.

`PROFILE_PICTURE_REGISTRY` no mesmo módulo é a lista estática de `{ id, name, asset, presentation }` sob `assets/shared/Profile Pictures/`. `presentation` centraliza `fit`, escala, posição e offsets por asset; `listPictures()` e `resolvePicture(id)` devolvem cópias dos metadados para que Installer, futuro Login e Settings possam reutilizar o enquadramento sem lista paralela. PNGs com alpha usam `contain` e preservam a transparência; imagens opacas usam `cover` sob máscara circular. O fallback continua devolvendo uma foto registrada quando o ID selecionado está ausente, e o ID persistido é preservado para permitir que uma foto removida volte sem perder a escolha. O runtime não lista diretórios; `scripts/check-profile-picture-registry.mjs` compara o registro com nomes/capitalização exatos e valida os metadados declarados para hospedagem estática. Logos de sistema continuam pertencendo ao resolver de branding `BLISS_IDENTITY_ASSETS`; não são fotos de perfil.

`assets/js/modules/16-installer.js` consome `window.BlissUserProfile` e o resolver de branding; a apresentação fica isolada em `assets/css/bliss-installer.css` e na raiz `#bliss-installer` de `index.html`. Nome, foto, sistema e Dark Mode existem como rascunho em memória entre etapas. Install reutiliza `setOsTheme`, `setDarkMode`/`setBlissOSDarkMode` e `completeInstallation()`; a tela só avança quando a gravação do perfil e das preferências é confirmada. O startup de 2 s reutiliza o som existente e depois chama `enterBlissDesktop({ openWelcomeApps:false })`, sem segunda confirmação de login ou abertura automática de Media Player/Music. O bootstrap de `07-init.js` usa `installationComplete` para escolher Installer ou System Login. Perfis concluídos abrem a raiz `#systemLogin`, renderizada por `assets/js/modules/17-system-login.js` e `assets/css/bliss-system-login.css`; a entrada usa o sistema e Dark Mode já salvos e volta ao Desktop pela mesma função de startup, sem limpar/recriar perfil ou preferências. A rota legada `#login` permanece como fallback quando o módulo novo não está disponível. Settings → User agora consome `BlissUserProfile.get()`, `listPictures()` e `update()` dentro da janela existente (`CONTENT.settings`); edição de nome e seleção de foto permanecem rascunho na interface até Apply. A validação segue o limite vigente do perfil, e `update()` preserva ID e histórico; o módulo do perfil atualiza as superfícies `data-user-profile-name`, e System Login relê o mesmo perfil em sua próxima apresentação. Tema e Dark Mode continuam nas preferências existentes. A galeria usa `PROFILE_PICTURE_REGISTRY` e seus metadados, sem lista ou armazenamento paralelo. O ícone User também usa o resolver de ícones por sistema: `user.png` no tema Bliss98, Platinum ou Aqua. O atalho Control Panels Platinum navega à aba User depois de General; Aqua inclui User na categoria System da própria janela Settings. Testes focados passaram 9/9; revisão visual/manual de DIEV permanece pendente. DIEV aprovou integralmente U.5.1-C-R3 e encerrou a etapa C; esta aprovação posterior preserva o registro histórico de testes e limitações.

U.5.1-C-R1 mantém os controles de entrada disponíveis após cliques em superfícies não interativas. O módulo não consome esses cliques como ação de login; o guard `entering` torna a entrada idempotente e é limpo ao ocultar/reabrir a tela, evitando carregar um estado transitório para a próxima apresentação. Não há listener de clique único na raiz do Login.

U.5.1-C-R3 separa o boot inicial do site da entrada do perfil: a marca do boot ainda é escolhida pela última preferência salva (ou BLISS neutro em primeira visita), mas System Login não apresenta uma segunda tela “Starting...”. `startSystem()` mantém o guard idempotente e chama `enterBlissDesktop({ openWelcomeApps:false })` uma vez para abrir o Desktop diretamente. A animação e espera de 2 s pertencem exclusivamente à confirmação de Install no módulo do Installer e continuam preservadas.

U.5.1-E.1 atualiza o comportamento corrente após a validação manual de D-R1 por DIEV em 7/7 critérios. `refreshBootScreenIdentity()` usa o resolver `BLISS_IDENTITY_ASSETS` toda vez que `showBootScreen()` apresenta o boot, inclusive em logout e Restart; a seleção segue a preferência de sistema existente e a primeira visita sem preferência continua neutra. Depois que Installer ou System Login são ocultados, `enterBlissDesktop()` abre Media Player e depois Music, deixando Music em primeiro plano. `state.startupAppsLaunched` limita essa rotina a uma vez por sessão de login; a tela de Login reinicia a trava para a sessão seguinte. A abertura reutiliza janelas existentes, sem duplicar instâncias, e uma aplicação fechada pelo usuário não é reaberta por uma entrada redundante no Desktop durante a mesma sessão. Esta atualização substitui o comportamento de `openWelcomeApps:false` descrito no registro histórico C-R3; não altera o fluxo de confirmação/espera do Installer. O manifesto de Music e o fallback do Media Player compartilham a lista dos arquivos de áudio locais presentes, com títulos de exibição sem o sufixo “(mastered)”.

U.5.1-E.2 confirmou a separação das fontes: `BlissUserProfile` mantém ID local, nome, foto e conclusão da instalação; `PROFILE_PICTURE_REGISTRY` lista os assets de perfil; `bliss98_os_theme` e `bliss98_os_profiles` continuam responsáveis por sistema e preferências por sistema, inclusive Dark Mode. Installer mantém escolhas provisórias até Install, System Login apresenta perfis concluídos, Settings → User confirma nome/foto por Apply, e Branding consulta o sistema pertinente em cada apresentação de boot. O histórico de jogos é associado ao ID local; a migração copia dados da chave legada sem removê-la. Inicialização dos aplicativos ocorre após a entrada efetiva no Desktop e é protegida por trava de sessão; estado de janela/foco/z-order é transitório e não é persistido como preferência.

E.2 também alinhou a preparação dos testes ao contrato: perfis já instalados entram pelo System Login real, enquanto a primeira visita permanece no Installer. `tests/helpers/system-session.mjs` cria somente perfil descartável no contexto headless. Essa reconciliação foi em testes/fixtures e não mudou o runtime. Um teste de histórico inicialmente reteve uma referência da fixture antiga após reload; a asserção passou a verificar o perfil no System Login e reentrar antes de conferir o histórico. Resultado: execução focada 26/27, seguida de reteste isolado 1/1 após a correção do teste; nenhum gate global foi executado. A leitura direta das preferências salvas pelo System Login é uma diferença de implementação sem divergência demonstrada nos testes; não demanda refatoração preventiva. A conclusão da etapa U.5.1 depende do gate E.3.


U.5.1-B-R1 restaura o mesmo asset do globo no chrome e no railmark, usa a variante rainbow do resolver de branding para Bliss X e normaliza logos pelo limite alfa visível. O registry fornece a apresentação de cada foto; Installer e System Login consomem `fit`, zoom, posição e deslocamento sem alterar os 20 arquivos originais. Settings poderá reutilizar os mesmos metadados sem copiar ajustes por foto.

Os recents de Seeker (`state.seeker.recent`) permanecem transitórios em memória, sem chave persistente ou migração nesta etapa; saves e leaderboards de jogos mantêm seus contratos globais.

O Dock mantém o valor solicitado em `state.settings.dockSize`/perfil. A adaptação de escala por viewport é uma projeção CSS temporária e não altera a preferência. Os testes dirigidos em [ROADMAP.md](ROADMAP.md) verificam aplicação imediata, isolamento de perfis, reload e retenção do valor solicitado após resize; outras combinações de controles ainda não têm uma matriz funcional exaustiva.

**Política de diálogos:** interfaces de diálogo pertencentes ao BLISS devem migrar gradualmente para superfícies flutuantes não modais para que outros aplicativos permaneçam interativos. A B.5.5 converteu somente Credits & Sources dos jogos declarados no registry e reutiliza o helper de erros. `showModal()` e diálogos de outros aplicativos não foram migrados; a auditoria está no relatório B.5.5. Confirmações destrutivas continuam explícitas. `alert`/`confirm`/`prompt` nativos, diálogos de navegador e interfaces de runtimes externos não são controlados pelo Window Manager do BLISS.

Limites aceitos: movimento residual pequeno do DOOM no estado aprovado; auto-pause indisponível nos motores sem integração segura; GTA/NZ cross-origin sem API parental confirmada para áudio/pausa/readiness real; Sewer Skater tem limitação local conhecida, não tratada como nova regressão. Não contornar política de segurança do navegador; validar origem e instância de mensagens se houver ponte documentada.

## 9. Aqua UI Kit universal

`assets/themes/aqua/css/aqua-ui-kit.css` é a folha canônica dos controles genéricos aprovados pelo Aqua UI Visual Lab v2.1. Seu contrato `aqua-ui-*` é restrito a `body[data-theme="blissos"][data-blissos-style="aqua"]`; Light é o modo base e Dark usa `data-blissos-mode="dark"`. O CSS foi extraído do campo aprovado `css`, e o JSON de projeto não é dependência do navegador.

`assets/js/modules/11-aqua-ui-kit.js` está no `order.json` e expõe `window.BlissAquaUIKit.init(root)`, `destroy(root)` e `setValueIndicator(element, value)`, com eventos delegados `aqua-ui:change`, `:action`, `:navigate` e `:toggle`. A lógica genérica de componentes permanece separada das ações e dados dos aplicativos. `dev/aqua-ui-gallery.html` consome a folha e o módulo canônicos; não é registrado como aplicativo nem acessa dados persistentes do usuário. A referência de estruturas e estados fica em [AQUA_UI_KIT.md](AQUA_UI_KIT.md).

A biblioteca universal não substitui os controles específicos de Game Center, iCal, Contacts, Media Player, Dock, Seeker ou Settings. B.5 reutiliza o kit no Game Window Shell Aqua sem migrar os demais aplicativos. Contratos dos componentes estão em [AQUA_UI_KIT.md](AQUA_UI_KIT.md); sequência e progresso, inclusive T, C, D.1, D.2 e E, pertencem ao [ROADMAP.md](ROADMAP.md). Após a conclusão das fases 08–10, DIEV autorizou U.3-P1 Platinum; essa entrega inicial não encerra a Phase U nem autoriza a migração das bibliotecas Bliss98/X.

### Platinum UI Kit — U.4-P1

`assets/themes/blissos/css/platinum-ui-kit.css` é a folha canônica opt-in do estilo Platinum (`data-theme="blissos"`, `data-blissos-style="classic"`). `index.html` carrega a folha, cujas regras ainda exigem a raiz explícita `.platinum-ui`; classes `pui-*` identificam componentes. `assets/js/modules/12-platinum-ui-kit.js`, antes de `07-init.js` em `order.json`, expõe `window.BlissPlatinumUIKit.init(root)`, `refresh(root)` e `destroy(root)`. A inclusão no bundle registra a API, mas não inicializa controles de apps nem altera consumidores sem adoção explícita.

O módulo aprimora pop-ups sobre um `select` nativo, que continua sendo a fonte do valor/formulário e recebe os eventos `input`/`change`; controles customizados implementam foco, listbox e navegação/dismissal por teclado. Nos scrollboxes, o elemento de overflow nativo permanece a fonte de `scrollTop`/`scrollLeft`; trilhos, thumbs e setas refletem a posição e delegam rolagem. Observadores de resize/conteúdo atualizam esses controles; `destroy(root)` remove a projeção, restaura a marcação original e conserva a posição alcançável. A galeria `dev/platinum-ui-gallery.html` carrega a folha e inicializa apenas sua raiz; `platinum-ui-gallery.js` liga os exemplos locais de abas, menu, valores e estados, sem armazenamento nem catálogo. Os componentes não substituem o Aqua UI Kit, controles especiais de apps/jogos ou o shell externo; nenhuma migração de consumidor foi realizada.

Na integração R2, os valores aplicáveis do JSON aprovado do Visual Lab v1.6 são centralizados em custom properties --pui-r2-* na mesma folha; os SVGs dos thumbs, grips e corner handle ficam como data URIs, sem assets duplicados. A galeria oficial apresenta o volume vertical e o handle de resize sem carregar CSS de protótipo. O CSS continua restrito ao opt-in .platinum-ui dentro do tema Bliss Platinum clássico; Dark Mode reutiliza superfícies existentes e o acento da preferência do sistema.

O módulo usa input type=range como fonte do valor. A projeção visual acompanha mudanças do range, interação por ponteiro/teclado e resize, sem assumir controle do dispositivo de áudio. O botão de volume expõe aria-expanded/aria-controls; Escape e clique fora fecham o painel, restaurando foco conforme o contexto. O corner handle é decorativo e não tem pointer events; a geometria continua sob responsabilidade do Window Manager existente. Nenhuma inicialização automática ou migração de aplicativo foi adicionada. index.html versiona a folha e o bundle foi regenerado a partir dos módulos ordenados.

### U.4-P1-R3 — família de navegação Platinum

A folha canônica adiciona componentes CSS opt-in .pui-nav-button, .pui-nav-icon, .pui-search-field e .pui-navigation-toolbar; máscara SVG em data URI evita cópia de assets. A semântica permanece em button e input nativos: disabled, foco, seleção de texto e teclado são mantidos pelo navegador. A composição não carrega rotas nem handlers de produto. Apenas a galeria liga Back/Forward/Home e a busca a um histórico local efêmero. O campo define o token de foco a partir de --pui-r2-accent, sem mudar foco dos demais componentes. O módulo 12-platinum-ui-kit.js e o bundle não mudaram, e nenhum app foi migrado; a revisão visual final de DIEV permanece pendente.

### U.2 — Identidade, Menu Bar e Application Menu

`BLISS_IDENTITY_NAMES`/`I18N_IDENTITY_KEYS` mantêm nomes de exibição separados dos IDs internos de tema. `assets/js/identity-assets.js` carrega o mapa `BLISS_IDENTITY_ASSETS` e `resolveBlissIdentityAssetBase(surface, options)` antes da tela de boot; `03-i18n-and-theme.js` expõe o adaptador contextual `resolveBlissIdentityAsset()` e `applyBlissSystemBranding()` projeta o asset do menu e favicon ao DOM, acompanhando as trocas de sistema/modo sem alterar imagens. A mesma fonte escolhe o logo de startup pelo sistema salvo e usa a marca neutra do BLISS quando ainda não há escolha; isso evita fixar Bliss98 no markup ou mostrar sua marca antes da preferência recuperada. O mapa distingue Bliss98, Platinum, Bliss X Menu Bar Light/Dark e variantes de logo integral/metálica. A seleção do Application Menu usa o ícone do Seeker quando Desktop/Seeker está ativo e, nos demais casos, o app e ícone registrados.

A marcação persistente da barra fica em `index.html`; `.pui-menubar` consome os tokens da folha canônica Platinum e sua regra está restrita ao Bliss Platinum clássico. `registerBlissOSMenuActionProvider(appId, provider)`/`getBlissOSMenuActionItems()` permitem que menus gerais consultem ações oferecidas pelo app real; o Media Player registra as ações que já possuía. Não há catálogo paralelo de comandos.

O Application Menu lê o app realmente ativo pelo Window Manager, identifica a instância atual e seleciona/restaura a janela existente. Ocultação via menu é mantida em `state.hiddenApps`; Show All atua somente nesses IDs, preservando janelas minimizadas manualmente. O menu é contido à viewport e expõe semântica de menu, foco e navegação por teclado. O Dock continua ativo e é uma rota de acesso a apps minimizados.

Antes da U.2-R1, `#blissosAppMenuDrop` era irmão da barra e ficava fora do escopo `.platinum-ui`. A regra clássica de maior especificidade aplicava `var(--pui-panel)` e os demais tokens de painel sem definições acessíveis. O Chromium computava fundo transparente, borda ausente e nenhuma sombra. O painel permanecia com `z-index: 1001` e recebia corretamente o hit-test. O diagnóstico do incidente foi de escopo dos tokens CSS.

A U.2-R1 aplica `.platinum-ui.pui-system-menu` às raízes dos dropdowns da barra, inclusive o Application Menu. Cada raiz resolve seus próprios tokens do kit. `positionPlatinumSystemMenu()` usa a borda inferior renderizada da barra como âncora e alinha o Application Menu à extremidade direita. O posicionamento considera a viewport ao abrir, redimensionar e expandir submenus. Os painéis abertos usam `body` como pai para que o efeito CRT de `#app` não recorte o posicionamento fixo. A área útil usa o mesmo token de altura da barra. Consulte [PLATINUM_UI_KIT.md](PLATINUM_UI_KIT.md#u2--system-menu-bar) para os valores.

Em viewport compacta, o Chromium isolado registrou `touchend` sem `click` ao alternar rapidamente entre menus. O bloqueio legado de ampliação por toque duplo cancelava o segundo evento dentro de 320 ms. A exceção fica restrita à barra e aos menus Platinum, que já usam `touch-action: manipulation`.

A U.2-R2 confirmou que o topo dos botões começava depois da borda superior de 1 CSS px da barra. A sombra de seleção estende o token do estado selecionado 1 CSS px para cima, deixando intactos o retângulo de layout e o limite inferior. O grupo esquerdo tem `overflow-x: auto`, que recorta esse desenho fora da caixa de rolagem; `margin-block-start: -1px` com `padding-block-start: 1px` estende o recorte até a borda sem deslocar os itens ou alterar sua ordem horizontal. O DOM manteve o centro vertical dos elementos na barra de 30 CSS px em Light e Dark; a medição visual considera a escala subpixel do efeito CRT.

## 10. Preparação para as próximas fases

Os resultados e estados das fases são mantidos no [ROADMAP.md](ROADMAP.md); este documento descreve contratos técnicos, não replica o status do projeto. Consulte também [DEVELOPMENT_STANDARDS.md](DEVELOPMENT_STANDARDS.md), [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [AQUA_UI_KIT.md](AQUA_UI_KIT.md), [ADDING_GAMES.md](ADDING_GAMES.md) e [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).

## Universal Dialogs — Platinum first

DIEV aprovou a apresentação Platinum, encerrada no escopo da galeria e do piloto iCal. O contrato compartilhado permanece disponível para as futuras apresentações de Bliss98 e Bliss X.

`13-universal-dialogs.js` expõe `BlissDialogs.open` para as nove famílias. O chamador fornece título, mensagem, ícone opcional, ações e tradução, modalidade, proprietário e controle de origem. A API devolve a janela, a Promise com a ação e eventual valor, e métodos para fechar e atualizar progresso real fornecido pelo chamador. O elemento HTML `dialog` fornece modalidade explícita via `showModal`; a apresentação Platinum é opt-in. O serviço observa o ciclo da janela existente, encerra quando o proprietário é removido ou ocultado, e descarta listeners e observador ao resolver o resultado. O piloto contextual encerra ao sair de Platinum.

O primeiro consumidor é a validação de horários do iCal em Platinum. O restante do iCal, Game Error e Game Credits continuam com seus contratos atuais. Configurações usa suas próprias funções de seleção, input e confirmação, enquanto iCal e Contacts ainda têm outras chamadas nativas. A infraestrutura comum não migra esses fluxos neste lote nem cria outro registro de janelas.


## U.5 — Bliss Platinum Control Strip

`assets/js/modules/14-platinum-control-strip.js` registra sete módulos e injeta `#platinumControlStrip` sob `#desktop` somente para Bliss Platinum clássico. O shell e os popovers usam os tokens e os componentes públicos de `platinum-ui-kit.css`. Appearance, Display, Desktop Pictures e Control Panels reutilizam o estado existente e `openSettingsAndTab()`. Music controla a sessão do Media Player existente. Sound mantém o volume lógico de cada elemento de mídia e aplica o nível mestre pelo adaptador; a cobertura de áudio não inclui WebAudio nem players de terceiros dentro de iframes cross-origin.

A projeção de Dock é ocultada apenas no sistema Platinum clássico. Os pins e as preferências continuam armazenados. A Trash permanece no Desktop Platinum, usa APPS/getDefaultIconLayout/resolver e o VFS comum; o drop usa isOverTrash/moveIconsToTrash e openIconById abre o Seeker na Lixeira. A posição do Desktop ocupa a área sem Dock, e o Application Menu continua oferecendo acesso a apps ativos, ocultos e minimizados. O `Game Registry`, o catálogo de apps e os dados de preferências de outros sistemas não são recriados pelo módulo.

`Monitor Colors` mantém no módulo a implementação de filtro SVG, quantização por canal e tile Bayer 4×4. Sob U.5-S1, um interruptor de runtime desativa esse processamento e força `#desktop` ao estado `millions`; mudanças na interface ainda podem atualizar preferências persistentes, mas não reativam o filtro. A implementação permanece disponível para investigação futura. Nenhuma medição de raster final foi aprovada.

O filtro é suspenso enquanto existe fullscreen nativo do navegador ou fullscreen móvel, e a barra é ocultada nesses estados. Não houve validação de fullscreen real de jogo, touch, WebKit, consumo de CPU/GPU ou estabilidade de tela longa. Esses limites não devem ser tratados como aprovados.

### U.5.1-E.3-R2 — diálogo de validação iCal

O diálogo não modal de validação do iCal permanece associado à janela que o originou. Sua camada segue o z-order do Window Manager: fica acima da janela proprietária quando ela está ativa e abaixo dela quando outra janela recebe foco. Assim, o aviso permanece no estado do iCal sem cobrir controles de outros aplicativos, reaparece sobre o iCal ao retornar e conserva o nó/formulário até uma ação explícita ou indisponibilidade real do proprietário. O CSS `z-index` aceita inteiros; o serviço usa a camada da janela ±1 e observa mudanças de classe/estilo nas janelas. A validação dirigida passou 1/1 em Chromium; não cobre diálogos de outros sistemas, que não foram migrados.

U.5.1-C-R1 aplica `zoom:2` à raiz Platinum, preservando a geometria neutra de Size (58) de 38,5 CSS px, ou cerca de 77 px visíveis. O módulo divide limites de viewport, gestos de resize e coordenadas dos popovers pela escala; uma regra de largura mínima zero e máximo de metade da viewport mantém a faixa acessível em 390 px sem escalar o Dock do Bliss X. O teste isolado passou 1/1: Size/Opacity persistiram, Sound ficou alcançável pela seta e o popover de volume permaneceu dentro da viewport.

U.5.1-C-R2 ajusta a escala para `1.428571` (referência visual de 55 px). R3 altera-a para `1.246753`; a geometria base de 38,5 px rende aproximadamente 48 px (DOM medido: 47,875 px) no Size neutro 58. A preferência existente `dockSize` continua escalando os componentes; `dockOpacity` continua aplicada uma só vez na raiz. O popover de volume usa 56 px CSS, que rende cerca de 70 px, e recentra o slider; o menu Monitor Colors usa largura intrínseca e mantém os rótulos EN/PT numa linha. O filtro e dithering não são reativados: o runtime permanece em Millions of Colors.

`platinum-desktop-icons.css` aplica `transform:scale(1.25)` somente à arte de `mediaplayer`, `contact` e `videos`, quando `data-theme="blissos"` e `data-blissos-style="classic"`; transformar a imagem não recalcula a célula de grid. Bliss98, Bliss X, outros IDs e o tamanho global persistido continuam sem esse override. A identidade do botão Bliss98 da Taskbar resolve `bliss98Taskbar` em `BLISS_IDENTITY_ASSETS` para `assets/branding/logos/blisstaskbar.png`; o uso é restrito a esse consumidor e não substitui o logo de outras superfícies.
