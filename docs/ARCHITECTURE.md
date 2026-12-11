# BLISS — Architecture

**Snapshot:** 2026-12-11 · A.8.1 e a arquitetura consolidada aprovadas em 34/34; manutenção M concluída; B.3.1 aprovada em 21/21; B.4.3 aprovada; B.5 concluída e aprovada por DIEV em 65/65. A matriz final e o baseline Git estão em `docs/audits/B5_IMPLEMENTATION.md`.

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

O desenho é conceitual e representa responsabilidades, não uma lista literal de classes. O catálogo de jogos foi centralizado; os domínios mais amplos do BLISS ainda serão auditados conforme [ROADMAP.md](ROADMAP.md).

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

Ícones exclusivos do Bliss98, BlissOS e Aqua ficam em `assets/themes/{bliss98,blissos,aqua}/icons/`; ícones realmente compartilhados por identidade e bytes ficam em `assets/shared/icons/`. A textura Aqua do Launchpad fica em `assets/themes/aqua/textures/`, e os trays exclusivos do Dock BlissOS em `assets/themes/blissos/dock/`. `getMigratedIconAssetPath()`, `getBlissOSAssetPath()`, `getBlissOSFallbackPath()` e `getAquaIconPath()` mantêm compatibilidade com caminhos de ícones antigos, inclusive os construídos dinamicamente por Settings, enquanto novos caminhos de código usam os destinos organizados. Para jogos, um caminho declarado explicitamente para o tema solicitado pelo consumidor é autoritativo e não passa por uma segunda reescrita; a seleção desse override usa `state.settings.theme`, não o modo visual efetivo retornado por `getCurrentOsThemeChoice()` (por exemplo, BlissOS com estilo Aqua continua escolhendo `icons.blissos`). Sem override explícito, os resolvers temáticos compartilhados continuam aplicando os fallbacks existentes. A compatibilidade é de resolução em runtime; não reescreve valores persistidos.

## 3. Registro e projeções

`APPS` é a fonte central do catálogo. `getRegisteredGames()`, `getGameById()`, `getGameRuntime()`, `getRegisteredGameIconFile()` e `getGamesHubIds()` são funções observadas na auditoria que derivam registros, runtime, ícones e IDs. `getThemedIconHtml()` passa o tema solicitado a `getRegisteredGameIconFile(id, themeChoice)` e respeita somente o override declarado para esse tema; caminhos sem override seguem para `getIconFor()`. O tema visual efetivo pode diferir do tema solicitado em BlissOS com estilo Aqua, mas não substitui um override explícito de BlissOS.

O ID estável do jogo identifica janela, tracking e associação ao histórico. O nome traduzido não é ID. Games, busca, Top Games, Recently Played, Seeker e Launchpad devem consultar o catálogo derivado. A Home tem até 12 itens decorativos em seis grupos; All Games e busca não herdam esse limite.

Adicionar um jogo não cria atalho automaticamente. Remover um jogo o retira das listas derivadas, preservando histórico e atalhos pessoais; atalhos antigos informam indisponibilidade. Reintroduzir o mesmo ID recupera histórico correspondente. Dock/taskbar refletem janelas em execução e pins quando aplicáveis.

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

O shell gerencia janela, título, botões, statusbar, foco, dimensões, tracking, Dock/taskbar e integração de lifecycle. Adapters gerenciam conteúdo, APIs do motor e ações específicas. O contrato inclui montagem/ready, foco/blur, minimize/restore, resize, fullscreen e destroy conforme suporte. Consultar nomes e assinaturas reais antes de implementar; os termos aqui são conceituais.

- A inicialização bem-sucedida registra uma sessão; foco, resize, maximize, restore e fullscreen não registram sessões adicionais.
- Ruffle usa uma biblioteca compartilhada, mas cada janela possui player próprio (`renderRuffleGameMarkup()`, `mountRuffleGameRuntime()`). A resolução de `load()` é o sinal observado; não prova toda a compatibilidade do SWF.
- Iframes usam `renderIframeGameMarkup()` e `mountIframeGameRuntime()`. O DOOM usa handshake específico; iframes externos têm apenas `document-loaded`/`document-load`, que pode ocorrer em páginas de erro. Não confundir com gameplay pronto.
- Fechar deve destruir runtime, limpar listeners, referências, timers e áudio; descartar callbacks atrasados. Não recriar uma instância em transições de janela.
- Falha antes do ready confiável não contabiliza sessão; retry legítimo limpa instância inválida e cria nova tentativa sem recarregar o site.

### Aqua Game Window Shell — B.5

O shell funcional continua compartilhado. `refreshAquaGameWindowShellPresentation()` projeta a apresentação apenas nas janelas `.game-window-independent` quando o subtema Aqua está ativo; ao trocar de tema, restaura os nós originais nos pontos marcados por comentários, sem recriar o runtime. Os controles de áudio e ações são os mesmos elementos/listeners que os adapters e bindings já usam. `applyOsTheme()` reconcilia a apresentação das janelas abertas.

Em Aqua, a titlebar contém os traffic lights do Window Manager, título/ícone do registry, Settings Gear opcional e Fullscreen opcional. Ação de menu e áudio vêm de capabilities e da instância do adapter; o Gear fica oculto sem ações reais, exceto Minesweeper, cuja configuração autorizada reutiliza opções e ações nativas já renderizadas. O menu de dificuldade deriva suas opções do select real, dispara o mesmo evento `change`, move o botão New Board original e oculta o controle duplicado e Restart somente no subtema Aqua; ao sair do subtema, os elementos e estados originais são restaurados sem remontar o runtime. Back/Forward não é renderizado porque nenhum dos 12 registros declara navegação. Um controle genérico de fullscreen pode ser projetado para a titlebar quando uma capability real existe; o callback usa `context.requestFullscreen()` compartilhado. Em Aqua, esse método pede fullscreen da janela do jogo para preservar chrome e uma saída visível; nos outros temas o alvo legado do runtime permanece.

`assets/themes/aqua/css/aqua-game-window.css` contém uma única definição dos tokens geométricos B.4.3 e regras de composição do shell. A variante universal `aqua-ui-titlebar-chrome` fica na folha canônica `aqua-ui-kit.css`; ela só altera acabamento quando explicitamente aplicada e não modifica os 46 componentes padrão. As regras são limitadas a BlissOS com estilo Aqua. O Window Manager é a fonte canônica de Active/Inactive: atualiza `.active` e `data-active`, limpa filtros inline residuais e emite `bliss:game-window-focus-change` para sincronizar o input shield compartilhado. O CSS deriva o acabamento dos atributos da janela, sem depender apenas de `:focus-within`. O Ruffle reconhece fullscreen na janela externa do Window Manager ou no shell e ajusta o host à proporção registrada após a mudança de viewport. O fullscreen imersivo recolhe/revela a titlebar por transformação para preservar a geometria; os tokens B.5.4 mantêm 500ms em ambas as direções, espera de 500ms, atraso de reveal 0ms e easing aprovado. A divergência observada no Chrome foi diagnosticada como `prefers-reduced-motion: reduce`; DIEV ativou animações do Windows e confirmou o funcionamento e a qualidade visual, mantendo-se o suporte à preferência. Os iframes declaram `fullscreen` em `allow`; não usam token Permissions Policy `pointer-lock` nem atributo `allowfullscreen` redundante. A inspeção headless dos seis jogos Flash e o reteste manual final estão documentados no relatório B.5; a B.5 foi aprovada por DIEV em 65/65.

No menu da engrenagem Aqua, os nós já renderizados são agrupados em áudio (volume e mute), ações do jogo e créditos, nessa ordem. Um separador aparece apenas entre grupos presentes. O grupo nativo do Minesweeper conserva o seletor de dificuldade e a ação de novo tabuleiro. Fullscreen permanece na titlebar e a autopausa segue no lifecycle do runtime.

### Game Window Shell Platinum — D.1

Uma folha de estilo limitada a `blissos/classic` e `.game-window-independent` aplica o chrome Platinum ao frame, à titlebar e aos controles reais dos jogos. Fechar, Minimizar e Maximizar mantêm os nós e handlers do Window Manager. DOOM mantém a ordem do renderer e encaixa seu iframe no palco pela proporção do registro, exposta no host como `--game-runtime-aspect-ratio`. Minesweeper move dificuldade, reiniciar e novo tabuleiro para uma barra Platinum; Snake põe a ação nativa Start/Pause/Resume na barra junto do fullscreen já declarado. Platinum e Bliss98 usam a mesma projeção reversível de controles nativos, sem novos handlers; os nós voltam às posições originais antes da projeção Aqua. Nos três temas, a abertura de Snake e Minesweeper usa métricas preferidas do tabuleiro e do chrome ativo, não a janela esticada. A grade do Minesweeper se ajusta à área livre com base em suas linhas e colunas atuais. O Snake dimensiona visualmente o tabuleiro quadrado pelo espaço abaixo da barra; o ResizeObserver do runtime ajusta o canvas sem alterar a grade lógica ou o estado da partida. O auto-fit não substitui o tamanho escolhido manualmente durante a sessão. O slider Platinum usa o estado de áudio já existente.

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

**Política de diálogos:** interfaces de diálogo pertencentes ao BLISS devem migrar gradualmente para superfícies flutuantes não modais para que outros aplicativos permaneçam interativos. A B.5.5 converteu somente Credits & Sources dos jogos declarados no registry e reutiliza o helper de erros. `showModal()` e diálogos de outros aplicativos não foram migrados; a auditoria está no relatório B.5.5. Confirmações destrutivas continuam explícitas. `alert`/`confirm`/`prompt` nativos, diálogos de navegador e interfaces de runtimes externos não são controlados pelo Window Manager do BLISS.

Limites aceitos: movimento residual pequeno do DOOM no estado aprovado; auto-pause indisponível nos motores sem integração segura; GTA/NZ cross-origin sem API parental confirmada para áudio/pausa/readiness real; Sewer Skater tem limitação local conhecida, não tratada como nova regressão. Não contornar política de segurança do navegador; validar origem e instância de mensagens se houver ponte documentada.

## 9. Aqua UI Kit universal

`assets/themes/aqua/css/aqua-ui-kit.css` é a folha canônica dos controles genéricos aprovados pelo Aqua UI Visual Lab v2.1. Seu contrato `aqua-ui-*` é restrito a `body[data-theme="blissos"][data-blissos-style="aqua"]`; Light é o modo base e Dark usa `data-blissos-mode="dark"`. O CSS foi extraído do campo aprovado `css`, e o JSON de projeto não é dependência do navegador.

`assets/js/modules/11-aqua-ui-kit.js` está no `order.json` e expõe `window.BlissAquaUIKit.init(root)`, `destroy(root)` e `setValueIndicator(element, value)`, com eventos delegados `aqua-ui:change`, `:action`, `:navigate` e `:toggle`. A lógica genérica de componentes permanece separada das ações e dados dos aplicativos. `dev/aqua-ui-gallery.html` consome a folha e o módulo canônicos; não é registrado como aplicativo nem acessa dados persistentes do usuário. A referência de estruturas e estados fica em [AQUA_UI_KIT.md](AQUA_UI_KIT.md).

A B.3 disponibiliza a biblioteca universal, mas não substitui os controles específicos de Game Center, iCal, Contacts, Media Player, Dock, Seeker ou Settings. B.5 reutiliza a biblioteca no Game Window Shell Aqua sem migrar outros aplicativos. B.4.3 e B.5 foram aprovadas; B.5 encerrou com 65/65. Phase T é a próxima fase autorizada e ainda não começou; seguir T.1–T.5 na ordem de `ROADMAP.md`. Phase U continua proposta, com posição definitiva a aprovar. C, D.1, D.2 e E aguardam a conclusão de T.

## 10. Preparação para as próximas fases

A.8 encerrou a auditoria estática READY WITH MINOR DEBT; A.8.1 e toda Phase A foram aprovadas. M.1–M.5 e reconciliação iCloud foram concluídas; M.5.1 recebeu aprovação manual 16/16, preservando no histórico o 6/7 original da M.5. M.3.2.2 R3 foi aprovada em 9/9 e o refresh ao vivo integra o fluxo de tema. B.1–B.4.3 estão aprovadas; B.5 recebeu aprovação manual final 65/65 em 11/12/2026, com B.5.1–B.5.7 encerradas e histórico preservado no relatório. Phase T é a próxima etapa autorizada, ainda não iniciada; Phase U permanece proposta. C, D.1, D.2 e E aguardam T. A manutenção M não substitui Phase 13 — Architecture Cleanup. Ver [DEVELOPMENT_STANDARDS.md](DEVELOPMENT_STANDARDS.md), [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), [AQUA_UI_KIT.md](AQUA_UI_KIT.md), [ADDING_GAMES.md](ADDING_GAMES.md) e [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md).
