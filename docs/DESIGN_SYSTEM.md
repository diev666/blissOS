# BlissOS — Design System

**Snapshot:** 2026-12-12. Direção visual e decisões aprovadas; não é uma especificação completa de todos os valores CSS. Antes de alterar o design, extrair valores reais conforme o Simulation Method. Estados das fases e resultados de validação ficam em [ROADMAP.md](ROADMAP.md); este documento registra contratos visuais, não progresso.

**Classificação da evidência visual:** APPROVED = aprovação visual explícita de DIEV; IMPLEMENTED = presente no código, sem implicar aceite visual; HISTORICAL = estado ou decisão anterior; PROPOSED = não aprovado; UNVERIFIED = evidência insuficiente. Automação funcional/geométrica não prova aprovação estética.

## 1. Princípio central

Um comportamento funcional pode ter três expressões visuais. Compartilhar estrutura, ações e estado; separar aparência por tema. Não usar os estilos de um aplicativo decorativo como chrome de todos os jogos. O design interno de um jogo é independente da janela externa do BLISS.

### Geometry Invariance

Nos componentes cuja geometria foi sincronizada e aprovada, Light/Dark e Active/Inactive mudam somente a superfície e o acabamento. Dimensões, posições, espaçamentos e tipografia permanecem estáveis, salvo adaptação funcional explícita. A B.5 aplica essa regra ao Aqua Game Window Shell por um conjunto único de tokens geométricos em `assets/themes/aqua/css/aqua-game-window.css`.

DIEV aprova mudanças visuais. Referências históricas são guias de linguagem e detalhe, não autorização para inventar parâmetros ou substituir assets já aprovados.

## 2. Identidade por tema

| Identidade oficial | Direção | Nome/identificador atual no runtime | Evitar |
| --- | --- | --- | --- |
| Bliss98 | Windows 98, aparência clássica, relevo e contornos nítidos, controles tradicionais e taskbar. | Bliss98 (`bliss98`). | Importar efeitos Aqua ou modernos sem aprovação. |
| Bliss Platinum | Mac OS clássico / Platinum, controles e superfícies coerentes com a referência; validar as variantes existentes no código. | Bliss Platinum (`blissos`). | Glassmorphism, blur excessivo e arredondamento moderno sem justificativa. |
| Bliss X | OS X Lion e Mountain Lion; superfícies materiais, gradientes, profundidade, traffic lights, Dock tridimensional, skeuomorphism. | Bliss X (`blissaqua`). | Flat design genérico e alterar texturas aprovadas por conveniência. |

Os nomes oficiais de exibição são Bliss98, Bliss Platinum e Bliss X; o seletor de login e Settings usam esses nomes em EN/PT. Os IDs internos `bliss98`, `blissos` e `blissaqua`, chaves, classes, caminhos e valores visuais permanecem estáveis. Não reescrever registros históricos.

Não assumir que todos os aplicativos de um tema precisam da mesma textura: a biblioteca Games tem madeira/feltro, mas suas janelas de execução usam chrome padrão do tema.

### U.2 — Branding e menus do sistema

Os nomes visíveis permanecem BlissOS, Bliss98, Bliss Platinum e Bliss X; os IDs existentes não mudam. `assets/js/identity-assets.js` é o mapa e resolver canônico, carregado antes da tela de boot; `assets/js/modules/03-i18n-and-theme.js` expõe `resolveBlissIdentityAsset()` como adaptador para os módulos. Não duplicar caminhos em novos consumidores.

| Superfície | Asset efetivo | Regra / estado |
| --- | --- | --- |
| Favicon do site | `assets/branding/favicons/bliss favicon.png` | Universal; atualizado pelo branding central. |
| Boot/startup | Bliss98 `assets/branding/logos/bliss98.png`; Bliss Platinum `assets/branding/logos/blissplatinum.png`; Bliss X `assets/branding/logos/Bliss X rainbow logo.png`; primeira visita `assets/shared/icons/bliss.png` | O resolver lê a preferência salva antes de revelar o logo de boot; a primeira visita sem sistema usa a identidade neutra do BLISS. |
| Menu Bliss98 e botão Start | `assets/branding/logos/bliss98.png` | Asset escolhido pelo resolver; no Bliss98 o logo Start usa 22 × 22 px em desktop e 20 × 20 px em viewport estreita, medido pela área útil do botão e pelo alpha do asset; a Taskbar mantém sua altura. |
| Menu Bliss Platinum | `assets/branding/logos/blissplatinum.png` | Marca própria, distinta da Bliss98. |
| Menu do sistema Bliss X — Light | `assets/branding/logos/Bliss X top menu bar icon.png` | Acompanhado pelo modo efetivo Bliss X. |
| Menu do sistema Bliss X — Dark | `assets/branding/logos/Bliss X rainbow logo.png` | Troca automática; sem filtro ou alteração da arte. |
| Application Menu quando Desktop/Seeker ativo | `assets/themes/blissos/icons/seeker e blissOS application menu icon.png` | Ícone clássico do Seeker; outro app usa o ícone canônico e título localizado do registry. |
| Variantes Bliss X preservadas | `assets/branding/logos/Bliss X Logo.png`; `assets/branding/logos/bliss X metallic logo.png` | Mantidas no mapa central para superfícies futuras; não atribuídas ao menu atual. |

DIEV aprovou o favicon, as marcas Bliss98 e Platinum, a identidade Bliss X em Light e Dark e os 11 critérios da System Identity & Menu Bar. A U.2 foi encerrada após a correção da seleção Platinum, que cobre a borda superior da barra sem alterar a borda inferior, e a confirmação de que os elementos permanecem centralizados verticalmente. Consulte o [Platinum UI Kit](PLATINUM_UI_KIT.md#u2--system-menu-bar) para os valores e estados implementados.

## 3. Universal UI Kits por sistema

O Aqua UI Kit, implementado na B.3 a partir dos 46 componentes aprovados do Visual Lab v2.1, é a fonte reutilizável de controles genéricos da apresentação Aqua do Bliss X. Consultar [AQUA_UI_KIT.md](AQUA_UI_KIT.md) para as classes públicas `aqua-ui-*`, estruturas, estados, modos Light/Dark, API e galeria. Seus estilos são limitados a `body[data-theme="blissos"][data-blissos-style="aqua"]`. O nome, arquivo e API atuais permanecem Aqua UI Kit nesta etapa; a Phase U planeja sua função futura como X Kit, sem renomeação agora.

O kit disponibiliza controles para adoção futura. Não substitua automaticamente Game Center, iCal, Contacts, Media Player, Dock, Seeker ou Settings: preserve madeira, feltro, couro, papel, texturas e outros materiais específicos até uma fase de integração autorizada. Os valores visuais do kit vêm do CSS exportado aprovado; não os aproximar nem reconstruir dos objetos de modo.

### U.4-B98-P3 / I1 — Bliss98 UI Kit e piloto File Seeker

DIEV aprovou a referência JSON do Visual Lab v0.1 (SHA-256 `ad5045391dc60d2f2b529c410d8bd7a15fe726cdc0cf961867a9a2b4c72e0104`) e autorizou o primeiro piloto de integração, o File Seeker do Bliss98. O kit e o piloto Seeker receberam validação automatizada P4 e aceite visual final de DIEV; a P4 está aprovada e encerrada em seu escopo. A U.4 continua aberta para integração cross-system e validação final. A folha canônica `assets/themes/bliss98/css/bliss98-ui-kit.css` é opt-in sob `.bliss98-ui` em `body[data-theme="bliss98"]`; suas 11 famílias e contratos estão em [BLISS98_UI_KIT.md](BLISS98_UI_KIT.md).

Os parâmetros geométricos correspondem ao JSON: base MS Sans Serif/fallbacks 13 px; botões 24 px/10 px de padding/2 px bevel/1 px linhas internas; escolha 14 px; tabs 24 px com elevação 2 px e gap 1 px; input 24 px; range 220 px, trilho 6 px e thumb 12 × 16 px; scrollbar vertical/horizontal 16 px, setas triangulares 8 px e thumb mínimo 18 px; status/linhas 23 px; progress 16 px; controles de janela 17 × 16 px e 2 px de separação total antes de Close. A paleta Light/Dark está registrada no guia. `scroll-demo-height` e `scroll-content-width` aplicam-se somente à galeria.

O piloto muda somente a apresentação Bliss98 do File Seeker. VFS, navegação/histórico, seleção, operações existentes, persistência e Window Manager continuam compartilhados; Platinum e Bliss X preservam a apresentação legada. Cut/Copy/Paste/Undo e a ação genérica Properties continuam desabilitados porque não há contrato/handler correspondente no Seeker; o painel contextual apresenta os dados disponíveis. Uma execução anterior passou 8/8 testes dirigidos. O reteste ampliado, incluindo persistência após reload e overflow horizontal, não começou porque o servidor headless na porta 4174 falhou com `listen EPERM`; não foram produzidas capturas atuais de I1. Nenhum resultado automatizado constitui aceite visual manual.

**I1-R2:** o refinamento Bliss98 separa Menu Bar, Toolbar, Address/search, informação contextual e conteúdo, usando o API opt-in do Bliss98 sem alterar os outros dois sistemas. O bundle foi regenerado e verificações de sintaxe passaram. A tentativa Playwright na porta 4174 foi bloqueada antes dos testes (`listen EPERM`), então não há captura comparativa atual nem aceite visual/manual; a revisão por DIEV permanece pendente.

**I1-R3:** no File Seeker Bliss98, a informação contextual fica numa coluna lateral integrada ao well da área de arquivos; a localização continua visível com seleção. A Status Bar tem três compartimentos e 23 CSS px, com o último contendo ícone e nome numa linha. Seleções múltiplas mostram subtotal conhecido com prefixo `≥` quando há tamanhos indisponíveis. Menus e submenus usam a camada da janela proprietária, adaptam a posição ao viewport e mantêm foco/teclado; comandos Select All e Invert Selection reutilizam a seleção do Seeker. Os controles de janela são escopados à janela Seeker. A marca animada compartilhada fica na extremidade direita da Menu Bar e respeita a preferência de animação e reduced motion. Bundle e cache foram atualizados; checks estáticos passaram. A única tentativa Playwright R3 foi bloqueada antes do Chromium por `listen EPERM` na porta 4174. Nenhuma captura After ou aprovação visual foi produzida. A revisão de DIEV continua pendente.

**I1-R4:** Computer is the generic Bliss98 Seeker landing location and derives its label from the active profile. HD projects four virtual references—Applications, Documents, Recent Opened and Desktop—using their existing Bliss98 icons and canonical data projections. These references do not duplicate stored objects or IDs. Address opens an elevated square list aligned to the full address well, with hierarchical indentation and the current destination selected. Keyboard navigation, Enter, Escape, outside dismissal and resize repositioning are part of the control. File > New stays closed on menu open and focus alone does not expand it; deliberate pointer hover or explicit keyboard activation opens it. The contextual panel shares the content well token in Light/Dark; toolbar glyphs use an 18 px drawing area, the 3drotate image uses a 28 px box inside the existing 24 px Menu Bar, and the three-segment Status Bar remains 23 px with the location aligned left and translated singular/plural counts. This is Bliss98-only presentation. Syntax, whitespace and bundle checks passed. Playwright did not reach the test server because the package is absent locally and `npx` could not resolve it (`ENOTFOUND`); automated validation and visual acceptance are pending.

**I1-R5:** the Bliss98 Seeker presents four views—Large Icons, Small Icons, vertical multi-column List and Details—through the shared View menu/Toolbar state. Details has compact raised headers, aligned fixed table columns, one-line truncation, small item icons, right-aligned sizes and horizontal overflow when the window is narrow; Trash adds Original Location. Trash guidance and the textual Empty Trash action live in the contextual panel; the action is disabled when empty. A Bliss98 owner-window confirmation keeps the destructive choice local, focuses No first and cancels on No/Escape/Close. These styles and behaviors are scoped to Bliss98; Platinum and Bliss X retain their prior Seeker presentation. The R5 functional tests passed 3/3 and three focused compatibility checks passed, including legacy templates for both other systems in Light/Dark. This is implementation evidence only; DIEV visual acceptance remains pending.

**I1-R6:** List is a compact vertical-fill grid, separate from Details; Details retains native table row/cell layout, aligned columns and internal horizontal scrolling. View-specific icon sizing prevents the legacy 54 px icon rule from leaking into compact modes. The Seeker window remains stable during content changes, and Empty Trash uses the canonical universal dialog service with Bliss98-only presentation. The R6 focused group passed 4/4; relevant R3 checks passed 3/3. Two R4 assertions remain inconclusive and are documented in the [Roadmap](ROADMAP.md). Captures are in `/private/tmp/bliss98-i1-r6-captures/`; manual visual acceptance by DIEV remains pending.

**I1-R7:** List grid rows are cleared when switching into Details or icon modes and recalculated only while List is active, preventing view-specific inline geometry from persisting across transitions. Empty Trash keeps the shared `BlissDialogs` lifecycle but uses the canonical Bliss98 titlebar, window Close control, compact centered buttons and dotted focused action. Its icon placement overrides the shared Platinum grid rule only within the Bliss98 dialog. Chromium headless checks passed 2/2 for the reported view sequences and the Empty Trash dialog in Light/Dark, including unchanged Platinum/Aqua dialog presentation. DIEV approved the six manual R7 criteria (6/6); R7 is approved and closed within this scope. Captures are in `/private/tmp/bliss98-i1-r7-captures/`. The global gate was not run and the full P3/U.4 remain open.

**I1-R8:** a toolbar do Seeker Bliss98 usa Pixel Classic com dez controles e valores de referência de 56 px mínimos, 46 px de altura, ícones de 20 px, texto de 11 px, gap de 4 px, bevel de 1 px e espaçamento de grupo de 5 px. Back, Forward, Up, Cut, Copy, Paste, Undo, Delete e Properties usam os nove SVGs locais licenciados do `B98_SEEKER_TOOLBAR_ICON_REGISTRY`, com `currentColor`; o clique e disponibilidade continuam no handler existente. Views usa quatro tiles sólidos independentes com reflexos por peça. O accent ocupa apenas interior/reflexo dos tiles; o chevron é neutro e não há halo difuso ao redor da grade. Normal é transparente; hover/focus é elevado; pressed é invertido com deslocamento de 1 px; disabled mantém superfície e borda transparentes, símbolo/label cinza e emboss discreto. A barra continua horizontalmente rolável em janela estreita. A geometria dos nove SVGs foi comparada com `glyph-manifest.json` e os elementos `<use>` renderizados em Chromium; a validação corretiva passou 5/5, incluindo Light/Dark, accent de Settings, teclado, menu Views, quatro visualizações, Trash R7 e templates Platinum/Aqua inalterados. O reteste R8 isolado passou 1/1. Capturas corretivas em `/private/tmp/bliss98-i1-r8-correction-captures/`. Após a rejeição visual inicial dos nove glyphs antigos e sua correção, DIEV aprovou os seis critérios visuais finais (6/6), separadamente dos testes automatizados. R8 está aprovado e encerrado em seu escopo; R7/DEC-096 permanecem fechados. Naquele registro histórico, U.4/P3 estavam abertas, P4 ainda não havia iniciado e TD-005 permanecia inalterada. O gate global não foi executado.


**U.4-B98-P4 — estado atual:** revisão manual final de Address/Search aprovada por DIEV e P4 encerrada. Resultados automatizados são registrados separadamente no Roadmap: File Seeker 30/30, UI Kit 5/5, menus/teclado 7/7, animação 4/4 e refinamento final 1/1; verificações de compatibilidade incluíram Bliss98 Dark, Platinum e Bliss X. Não houve gate global. R7, R8, DEC-096/097 e TD-005 permanecem preservadas; U.4 não está encerrada.

### U.4-I — Settings First Slice

A primeira fatia cross-system migra exclusivamente a navegação do Settings e os dois controles de seleção de idioma. Bliss98 usa sua família Navigation (`.b98-tabs`/`.b98-tab`) e Buttons (`.b98-button`); Platinum usa Navigation, Input/Search e Buttons do Platinum UI Kit; Bliss X usa os componentes de navegação, busca e bevel do Aqua UI Kit. As classes semânticas `settings-*`, os handlers de navegação, `setLang()`, a chave `bliss98_lang` e o restante do estado/preferências permanecem no consumidor. A seção User e as outras seções não foram redesenhadas nem migradas.

A mudança de idioma reconstrói o conteúdo da janela Settings. A causa confirmada de a aba ativa se perder era uma segunda chamada a `initSettingsTabs()` depois da primeira restauração; ela devolvia o shell Aqua à tela inicial. A rotina passa a guardar a aba visível antes da reconstrução e inicializar uma única vez preservando esse destino. Testes dirigidos em Chromium headless isolado passaram 6/6 em Bliss98, Platinum e Bliss X, Light/Dark, cobrindo navegação, teclado/foco, busca, persistência de idioma após reload, preferências e layout em viewport estreita. Capturas de Settings e Language antes/depois estão em `/private/tmp/bliss-u4-i-settings-first-slice/{before,after}/`. DIEV aprovou manualmente e encerrou esta primeira fatia; os grupos automatizados estão discriminados em `ROADMAP.md`. U.4-I continua aberta.

Na correção visual, a tab ativa Bliss98 se eleva sobre as inativas com a mesma superfície do painel; sua geometria visual não altera o espaço ocupado pela linha nem move o painel. A toolbar Aqua alinha Back, Forward e Show All na mesma altura e mantém Search na extremidade direita, também em largura estreita. A toolbar Platinum segue Back, Forward, Home, campo vazio e Search. O campo não exibe placeholder nem lupa interna, mantém seu nome acessível, e a pesquisa só é executada ao clicar Search; digitação e Enter não acionam resultados. Home limpa o campo e remove filtros, inclusive quando já está na tela inicial, sem mover ou redimensionar a janela. Bliss X preserva sua pesquisa por digitação e Enter. O Settings não recebe auto-fit por mutações de painel: mantém a geometria definida pelo usuário, com rolagem interna quando necessária. A bateria anterior da fatia passou 6/6; os retestes Search Platinum e Home Platinum em Light/Dark passaram 2/2 cada. Capturas em `/private/tmp/bliss-u4-i-settings-correction/captures/`. DIEV concedeu aceite manual final desta fatia; U.4-I segue aberta e não houve gate global.

#### Full-window Settings refinement — approved in U.4-I Settings scope

As regras de layout residem nos UI Kits temáticos e só se aplicam à janela Settings. As seções preenchem a altura útil sem imposição de altura máxima; a região de navegação é fixa e a área de conteúdo faz a rolagem necessária. Os tokens Bliss98 mantêm Light `#C0C0C0`, `#FFFFFF` e `#0A0A0A` e os valores já existentes de Dark. O painel elevado une sua superfície à tab ativa sem deslocar o painel. Platinum mantém os valores Light `#EEEEEE`, `#DDDDDD` e `#CCCCCC`, tab e painel contínuos e barra vertical canônica somente em overflow. As tabs ainda podem ser percorridas horizontalmente em janelas estreitas e continuam acessíveis por teclado. Aqua mantém materiais, foco e componentes próprios; os seletores de acento são compactos com círculos proporcionais e o campo Search não ganha contorno interno adicional.

Os ícones dos cabeçalhos aparecem sem moldura, fundo ou sombra adicionados pelo Settings; imagens de perfil, miniaturas e seleção funcional ficam intactas. Não há mudança no Window Manager ou no contrato de WindowShade. OK/Cancel/Apply não fazem parte desta revisão. A suíte dirigida `settings-full-window-layout.spec.mjs` passou 6/6 nas seis combinações de sistema e modo. `settings-first-slice-correction.spec.mjs` também passou 6/6, cobrindo resize manual, maximização e restauração. DIEV aprovou visualmente o Settings 6/6 nos três sistemas em Light/Dark, conforme DEC-103; o gate global não foi executado. Capturas comparáveis estão em `/Users/dieverson/.codex/visualizations/2026/12/15/01a27b01-5bdb-7612-be0a-2bf19a89b7fd/BLISS-U4-I-Settings-Full-Window/`.

#### Final pixel-level corrections

Settings Platinum zera o bevel inset e a moldura próprios do tabpanel; a moldura estrutural da janela permanece no shell. Sua baseline tem 2 CSS px e a tab selecionada interrompe os dois pixels, mantendo continuidade escura nas regiões inativas. Bliss98 usa highlight esquerdo integral até a borda inferior da caixa da tab ativa intermediária para fechar a junção de 1 px; a exceção explícita da primeira tab e o shadow direito ficam preservados. A evidência e as medições com tolerância de rasterização subpixel, em DPR 1, estão registradas em `ROADMAP.md`. DIEV concedeu o aceite visual final do Settings 6/6, nos três sistemas em Light/Dark, conforme DEC-103.

#### Progressive Design Manual — princípios reutilizáveis de U.4-I

Estas notas consolidam princípios aprovados que podem orientar futuras janelas e aplicativos. Os contratos completos e os tokens permanecem nos UI Kits de cada tema; esta seção não cria uma biblioteca paralela nem autoriza migrações.

- **Platinum:** distinguir sombra externa de contorno estrutural; manter superfícies contínuas e eliminar molduras internas concorrentes; desenhar uma baseline de espessura uniforme, interrompida em toda a altura sob a tab ativa; dar à região principal de rolagem e à scrollbar canônica um único proprietário, mantendo apenas áreas independentes quando o conteúdo realmente exigir.
- **Bliss98:** manter direção coerente entre highlights e shadows em cada estado; integrar a tab selecionada ao painel e colocá-la à frente da tab vizinha; evitar pixels residuais, strokes que ultrapassem a base e bevels duplicados.
- **Bliss X:** dimensionar controles pela geometria intrínseca do conteúdo, manter espaçamento interno real sem clipping e preservar a geometria nos modos Light e Dark.

Para decisões que dependem de inspeção de pixels, remover CRT, scanlines ou glow apenas quando esses efeitos interferirem na leitura; preservar os tratamentos aprovados no produto.

#### U.4-I — Settings shell integration & tabs correction

Na tablist Platinum, a linha de base termina em toda a largura e fica mascarada somente sob a tab ativa. A tab selecionada preserva o contorno canônico e compartilha sua superfície com o painel, sem borda superior no conteúdo. Painéis longos expandem a própria superfície, e o scrollbox usa o mesmo token de superfície, mantendo a scrollbar vertical do UI Kit.

No Bliss98, a tab selecionada usa `--b98-highlight` no topo e à esquerda, `--b98-shadow` à direita e nenhuma borda inferior; o painel não acrescenta uma linha sob a tab. No Bliss X, a região principal de Settings não recebe a moldura de demonstração da scrollbar nem o bevel genérico dos painéis. A rolagem horizontal permanece restrita ao carrossel de wallpapers. O menu File/Edit/View/Help fica oculto somente no Settings Bliss98; a ação existente Reset permanece disponível no painel System. Os três tratamentos continuam limitados à janela Settings e conservam seus próprios tokens Light/Dark.

## 4. Biblioteca Games — design aprovado

Referência: Game Center do OS X Mountain Lion. Preservar o visual aprovado no Games Visual Lab.

- Home padrão com feltro verde, composição ornamental, painel central bordô e ribbons dourados.
- Até 12 jogos decorativos, dispostos em seis grupos; molduras em arco. All Games e busca não têm esse limite.
- Cor dourada aprovada `#D8BD4C`.
- Toolbar de madeira unificada; botões Home, All Games, Top Games, Recently Played e campo Search Games. Back/Forward só aparecem quando necessários.
- Botões com aparência integrada ao material, seleção afundada e brilho de texto; hover com sensação de profundidade/elevação.
- Stats Games/Played/Sessions, Last played, Browse All Games e Recently Played integram a composição aprovada.
- Sem leaderboard geral da biblioteca; leaderboards internos permanecem.
- Não redesenhar a biblioteca durante a migração de runtimes.

### Assets conhecidos

Os assets compartilhados migrados na M.3.1 estão organizados por uso:

- Game Center: `assets/apps/game-center/{textures,frames,ribbons,ornaments}/`.
- iCal: `assets/apps/ical/{icons,textures}/`.
- Contacts: `assets/apps/contacts/textures/`.
- UI compartilhada: `assets/shared/ui/`, `assets/shared/textures/` e `assets/shared/animations/`.
- Dock Aqua: `assets/themes/aqua/dock/`.
- Branding e favicon: `assets/branding/logos/` e `assets/branding/favicons/`.
- Profile Pictures: `assets/shared/Profile Pictures/`, consumidas pelo registro estático `PROFILE_PICTURE_REGISTRY`; arquivos e IDs são dados de conteúdo, sem prescrever moldura, tamanho ou layout da futura galeria.
- Ícones exclusivos por tema: `assets/themes/{bliss98,blissos,aqua}/icons/`; cópias idênticas compartilhadas: `assets/shared/icons/`. A textura do Launchpad Aqua fica em `assets/themes/aqua/textures/`; os trays do Dock BlissOS ficam em `assets/themes/blissos/dock/`.

Preservar a grafia e a caixa dos novos caminhos; as migrações M.3.1 e M.3.2 atualizaram referências sem alterar o conteúdo dos assets. Os resolvers de tema mantêm compatibilidade com paths antigos que ainda possam existir em dados de runtime.

O catálogo de fotos de perfil mantém IDs estáveis, nomes e caminhos em `PROFILE_PICTURE_REGISTRY`; consultar `ASSET_GUIDELINES.md` para adicionar/remover fotos sem duplicar a lista ou depender de enumeração de diretório em produção.

### U.5.1 — BlissOS Installer v0.7

O Installer em `#bliss-installer` é um fluxo de primeira instalação isolado dos sistemas existentes. `assets/css/bliss-installer.css` mantém a apresentação no escopo dessa raiz. A implementação segue o Visual Lab v0.7: janela de 700 px, superfícies #5F5F5F/#444444 sobre fundo #57585C com trama, logos do Welcome a 56 px, escolhas de sistema em círculos de 110 px, fotos a 76 px, galeria de 270 px e texto base de 15 px. A galeria deriva do registry, usa quatro colunas no desktop, responde a telas estreitas e rola internamente; seleções por mouse e teclado atualizam uma única opção. O protótipo é referência de acabamento: controles demonstrativos e estado simulado não são carregados no produto.

Welcome, foto e sistema preservam as escolhas apenas em memória até Install. O Dark Mode On utiliza o tratamento do botão Install e representa a preferência do sistema escolhido. Na confirmação, tema/Dark Mode são gravados nas preferências por sistema e o perfil é concluído pelo contrato `completeInstallation()`; o startup por sistema dura 2 s e encaminha diretamente ao Desktop. Se a persistência falha, o Installer permanece aberto e `installationComplete` continua falso. A rota de perfis concluídos é o System Login v0.3 descrito abaixo. Os testes do Installer passaram 8/8 inicialmente e DIEV validou manualmente o Installer R1 em 7/7 critérios; essa aprovação não se estende ao Login.

**U.5.1-B-R1 — IMPLEMENTED; aceite manual de DIEV 7/7:** o globo colorido compartilhado aparece com “BlissOS Installer” e ao lado de BLISS no rail. Logos do Welcome têm máximo visível de 56 px, medido pelo alpha do asset; os discos dos sistemas continuam com 110 px, usando Platinum como referência de dimensão visível, Bliss98 ampliado e a logo rainbow para Bliss X. Texto sobre as superfícies escuras usa `#F0F3F8` e `#F2F3F5`. As fotos continuam em slots de 76 px sem disco branco: PNGs preservam alpha e recebem normalização individual; fotos retangulares/opacas usam `object-fit: cover` em máscara circular. Escala, enquadramento e offsets ficam em `PROFILE_PICTURE_REGISTRY`; os 20 assets permanecem inalterados. DIEV validou manualmente o Installer R1 em 7/7 critérios; System Login v0.3 aguarda sua própria revisão visual.

**U.5.1-C encerrada por DIEV; U.5.1-D implementada para revisão:** a direção aprovada de User usa coluna lateral de cerca de 148 px, intervalo de 19 px, moldura de foto de 100 × 100 px e imagem de 82 × 82 px, adaptados à janela Settings. Foto e Change Picture ficam à esquerda, Full name à direita e Apply ao fim. A galeria interna usa o registry, preserva transparência e enquadramento, usa cobertura em máscara circular apenas para imagens opacas e mantém seleções não confirmadas em rascunho. Bliss98 conserva moldura e controles retangulares; Platinum usa o tratamento clássico Light/Dark e moldura quadrada; Bliss X usa a moldura circular e controles Aqua. O ícone da aba User é o `user.png` próprio da pasta de ícones do tema ativo (Bliss98, Platinum ou Aqua). A galeria tem estilo limitado a `assets/css/bliss-user-settings.css`. Testes funcionais focados passaram 9/9; isso não constitui aceite visual. Revisão visual/manual da implementação de Settings → User continua pendente de DIEV.

### Parâmetros aprovados dos ribbons

Texto: `BLISS Game Center`.

```js
const curvePath = isBottom
  ? 'M210 159 Q500 243 790 159'
  : 'M210 117 Q500 35 790 117';
```

```css
font: 700 56px Georgia, 'Times New Roman', serif;
letter-spacing: .3px;
```

SVG: `textLength="580"`. Esses valores foram aprovados no processo de simulação dos ribbons; reconfirmar o código antes de transferi-los para outro componente. Não aplicá-los globalmente a outros textos.

## 5. Game Window Shell — Aqua B.5

O design final do shell Aqua foi aprovado por DIEV em B.4.3, com base no JSON Final e no Visual Lab v1.1. B.5 implementa essa apresentação apenas em janelas independentes de jogos quando `body[data-theme="blissos"][data-blissos-style="aqua"]` está ativo. DIEV aprovou a validação manual consolidada da B.5 em 65/65, sem falhas, N/A ou pendências em 11/12/2026; a matriz e o histórico permanecem em [B5_IMPLEMENTATION.md](audits/B5_IMPLEMENTATION.md).

Estrutura aprovada e implementada:

```text
[Close Minimize Maximize] [Back/Forward se necessário]
                [Ícone + nome centralizados]
                             [Settings] [Fullscreen]
-----------------------------------------------------
                  Área de gameplay
-----------------------------------------------------
```

Os tokens geométricos aprovados estão centralizados na folha do shell. Light/Dark e Active/Inactive não alteram a geometria (Geometry Invariance); cores, gradientes, sombras e acabamento podem variar. Active/Inactive acompanha `.active` e `data-active` mantidos pelo Window Manager; a titlebar deve restaurar integralmente o acabamento Active depois de cada mudança de foco. Não usar `:focus-within` sozinho como fonte do estado.

- Traffic lights, título e ícone reutilizam o Window Manager, Game Registry e resolvedores atuais. O grupo central usa centralização independente dos controles laterais; títulos longos são truncados.
- Back/Forward usa a variante semântica do Aqua UI Kit e só aparece quando houver navegação real. Os 12 jogos atuais não declaram navegação, portanto não reservam espaço.
- Settings Gear mostra apenas áudio, créditos e ações especiais reais declaradas em capabilities/adapters. Runtimes sem ações de menu não recebem uma engrenagem vazia.
- Fullscreen permanece independente no canto direito e usa o mecanismo compartilhado existente. Não confundir fullscreen com Maximize/Restore do Window Manager.
- Nunca apresentar Pause/Resume externos. O jogo controla seus menus internos.
- O shell Aqua não apresenta toolbar adicional, menubar genérica ou statusbar inferior. Interfaces internas do runtime e do próprio jogo permanecem intactas.
- **APPROVED — Game Center:** mantém o feltro verde da composição aprovada.
- **HISTORICAL — T.4:** DIEV aprovou aplicar o feltro original do Minesweeper ao corpo das janelas independentes de Minesweeper e Snake em Aqua Light/Dark; essa aprovação precedeu revisões posteriores da D.1.
- **APPROVED — revisão posterior D.1, conforme ROADMAP:** Snake e Minesweeper ficaram sem barras nos três sistemas; Minesweeper Platinum usa painel cinza sem feltro; Bliss98 e Aqua usam painéis próprios. **UNVERIFIED:** a evidência disponível não determina se o feltro Aqua aprovado em T.4 foi mantido ou substituído na revisão visual final D.1, nem especifica o material final dos painéis Bliss98/Aqua. CSS ou estado implementado, isoladamente, não resolve aprovação. Não inferir a textura final; requer recuperar evidência visual/aprovação da revisão D.1.
- Slider e Mute reutilizam os controles e o estado de áudio por instância; novas instâncias mantêm `DEFAULT_GAME_AUDIO_VOLUME` em 50%. Iframes externos sem API documentada não recebem áudio fictício.
- A área jogável de proporção fixa mantém proporção nativa; espaço excedente em preto. Responsivos mantêm comportamento legítimo.

**Parâmetros aprovados de fullscreen (B.5.4):** reveal `500ms`, hide `500ms`, auto-hide delay `500ms`, reveal delay `0ms` e easing `cubic-bezier(.22,.61,.36,1)`. São tokens CSS reutilizáveis centralizados em `assets/themes/aqua/css/aqua-game-window.css`; o controlador compartilhado consome o token de auto-hide. A titlebar permanece montada e usa transição de `transform`, que pode ser revertida sem descontinuidade. A geometria do viewport/letterboxing não muda, Settings mantém a barra disponível durante interação e `prefers-reduced-motion` desativa a animação. DIEV aprovou visual e funcionalmente a B.5 consolidada em 65/65; o diagnóstico confirmou que `prefers-reduced-motion: reduce` refletia a configuração do Windows, sem alteração dos parâmetros.

O Volume Slider do shell usa a classe e a aparência canônicas do Aqua UI Kit; regras legadas globais de `input[type="range"]` não devem sobrepor `.aqua-ui-volume`. A B.5.4 corrige somente esse conflito do consumidor e mantém inalterados os estilos aprovados da galeria. A B.5.5 mantém seu Focus Ring por `:focus-visible` nos dois modos; a remoção de `:focus-within` evita que foco por ponteiro acione o indicador reservado a teclado, sem mudar a geometria. Volume Slider, Focus Ring e demais itens visuais foram aprovados na validação final B.5 de DIEV; ver matriz no relatório.

A Titlebar Chrome Variant é a classe pública `aqua-ui-titlebar-chrome`, disponível na biblioteca canônica para controles metálicos inseridos em titlebars Aqua. É opt-in; controles de conteúdo mantêm o acabamento aprovado normal. B.5 reutiliza a biblioteca somente no Game Window Shell; outras aplicações não foram migradas. Contrato e valores do kit ficam em [AQUA_UI_KIT.md](AQUA_UI_KIT.md); histórico da B.5 em [B5_IMPLEMENTATION.md](audits/B5_IMPLEMENTATION.md). A adoção integral não ocorreu. DIEV autorizou U.3-P1 do shell Platinum após as fases 08–10; nenhuma migração ou renomeação do Aqua UI Kit, nem migração de outros componentes, foi autorizada. Progresso em [ROADMAP.md](ROADMAP.md).

### D.1 — Game Window Shell Platinum v1.5

Escopo aprovado por DIEV originalmente para as janelas independentes de jogos em Bliss Platinum, nos modos Light e Dark. Os valores da moldura/titlebar ficam agora compartilhados em `assets/themes/blissos/css/platinum-window-shell.css`; `assets/themes/blissos/css/platinum-game-window.css` conserva o tratamento de runtime e conteúdo de jogos. A moldura sem rodapé tem topo de 1 px, laterais e base de 3,5 px e contorno preto interno de 1 px. A titlebar tem 22 px. O título sólido e central tem 12 px e peso 600. As listras de 1,5 px começam 4 px após o botão Fechar, cujo inset é 3,5 px. Os botões são quadrados de 16 px. O grupo direito usa o recuo da borda interna do conteúdo, calculado como `max(0px, 3.5px - 1px)`.

Os PNGs originais verificados contra o manifesto v1.5 ficam em `assets/themes/blissos/icons/game-window-{close,minimize,maximize}.png`. A folha de referência do simulador serviu para extrair acabamento e fórmulas. Os seletores de produção usam o markup do Window Manager e dos runtimes. O fullscreen nativo e as janelas mobile de tela inteira preservam a apresentação existente.

**Regra BlissOS — ordem dos comandos:** barras de ações e grupos de botões começam à esquerda e seguem para a direita, sem espaçamento elástico entre os grupos. Os controles de janela na titlebar mantêm as posições próprias do chrome Platinum aprovado. A D.1 aplica a regra nas barras das janelas de jogos; não muda o Aqua nem migra os aplicativos comuns.

**Painéis compactos — contrato e evidência:** Snake e Minesweeper abrem compactos conforme tabuleiro; Minesweeper ajusta a grade à área disponível inclusive em Expert, Snake preserva tabuleiro quadrado. A orientação final registrada por DIEV deixa ambos sem barras nos três sistemas. **APPROVED:** painel cinza Platinum do Minesweeper sem feltro. Bliss98 e Aqua usam painéis próprios, mas o acabamento/material exato não está comprovado neste registro. O acabamento de madeira do Snake e a descrição anterior de controles em barras pertencem a estados intermediários; não tratá-los como contrato final. CSS atual é implementação e não substitui aceite visual. Ver progresso e validações em [ROADMAP.md](ROADMAP.md); a aprovação final visual específica dos painéis Aqua/Bliss98 permanece **UNVERIFIED** sem evidência recuperável.

### U.3-P1 — Platinum Universal Window Shell

A folha `platinum-window-shell.css` projeta os valores externos aprovados na D.1 sobre janelas Platinum no estilo classic, reutilizando o DOM e os controles do Window Manager. A folha de jogos permanece para toolbars, áreas de runtime, proporção e encaixe específicos. R1 conserva a titlebar de 22 px, botões de 16 px e moldura D.1 (topo 1 px, laterais/base 3,5 px, contorno interno 1 px), sem alterar os três PNGs: estrias com 12 px de altura em 6 pares de linhas de 1 px, pitch 2 px, bloco centralizado e segmento branco deslocado 1 px à esquerda. Opacidade dos controles: 0,76 inativo e 0,90 ativo; hover, foco e pressionado chegam a 1, e pressionado usa `brightness(.85)`. O título convencional usa peso 700, ícone existente do registry e gap de 4 px; títulos de jogos preservam peso 600 e não exibem esse ícone adicional. Media Player, iCal, Contacts e Game Center mantêm suas superfícies, controles, sombras/texturas e cabeçalhos internos: os marcadores estruturais `.mp-app-shell`, `.ical-app`, `.contact-book` e `.games-header` excluem apenas a moldura global. A adoção implementada aguarda aprovação visual final de DIEV e não representa a conclusão do Platinum Kit.

**R2 — valores preservados em R3:** o valor de titlebar inativa aprovado anteriormente como `#D5D6D7` foi substituído por `#CCCCCC`; a titlebar ativa `#C3C4C5` e os tokens Dark permanecem. Controles: opacidade ativa `0.70`, inativa `0.59` e hover/foco/pressionada `0.78`, com `brightness(.85)` preservado na pressão. A geometria D.1 e o layout R1 não mudam. O rodapé genérico Ready/©/nome da plataforma fica oculto no Bliss98 e no Platinum convencional; não equivale a ocultar elementos funcionais contidos nos apps. Teste automatizado não substitui a revisão visual pendente de DIEV.

**R3 — refinamento corretivo em revisão:** o shell Platinum mantém topo de 1 px, laterais/base de 3,5 px, titlebar inativa `#CCCCCC`, conteúdo genérico `#EEEEEE` e opacidade ativa 0,70. Contorno preto externo e contorno interno do conteúdo usam 2 CSS px como ponto de partida; a sombra rígida inferior/direita usa offset de 4 CSS px, sem blur, com relevos claros/escuros preservados. As espessuras não constituem aceite visual definitivo. A região disponível em cada lado do título deve mostrar seis linhas brancas completas e seis cinzas completas, de 1 CSS px e altura total de 12 CSS px, com o branco deslocado 1 CSS px à esquerda. A exceção externa do Media Player registrada no R1 foi substituída: em Platinum ele usa titlebar, controles, frame e conteúdo genérico do shell compartilhado; cabeçalhos e controles de reprodução internos permanecem. A aparência de Bliss98, Bliss X, iCal, Contacts e Game Center fora desse shell mantém seus contratos próprios. DIEV ainda precisa revisar as capturas do resultado.
**R4 — refinamento autorizado por DIEV:** substitui somente o offset da sombra rígida de 4 px por 3 px. Preserva contornos interno/externo de 2 px, sombra inicial em 1 px, titlebar de 22 px e demais geometria e comportamento. A faixa de listras cresce de 12 px para 14 px e permanece centralizada; são seis pares com 1 px por linha e pitch 2.333333 px, branco primeiro e cinza escuro depois, com a linha escura deslocada 1 px à direita. Cores efetivas: Light #fff e #96989a; Dark #73767b e #303237. O valor de 4 px e o deslocamento do branco à esquerda descritos em R3 são históricos e ficam substituídos por este refinamento; aceite visual permanece pendente.
**R5 — ajuste aprovado por DIEV:** reduz somente o offset da sombra rígida Platinum de 3 px para 2 px. As estrias R4 foram aprovadas e os demais valores permanecem.

**Contrato visual vigente de U.3-P1 — aprovado por DIEV:** a revisão criativa final R5 foi aceita integralmente, sem observações. O shell convencional Platinum conserva topo de 1 px, laterais/base de 3,5 px, contornos externo e interno de 2 px, sombra rígida sem blur com offset de 2 px, titlebar de 22 px (`#CCCCCC` inativa Light), controles ativos em opacidade 0,70 e as estrias R4 de 14 px, seis pares com branco primeiro e linha escura 1 px à direita. As cores das estrias são Light `#fff`/`#96989a` e Dark `#73767b`/`#303237`. As superfícies próprias e os outros sistemas conservam seus contratos. A rodada inicial R5/R3 ficou sem navegador; o Chromium foi recuperado depois e os testes dirigidos estão registrados no `ROADMAP.md`. Isso não altera nem substitui o aceite visual de DIEV.

### U.4-X1 — Controles materiais para Bliss X

A família aditiva `aqua-ui-material-*` vive na folha canônica `aqua-ui-kit.css`, com variantes `leather`, `wood` e `metal` e tipos Button, Icon, Toggle, Segmented, Navigation e Pop-Up. Superfície, borda, tinta, foco e estados usam tokens CSS; classes visuais não criam navegação nem comportamento de produto. Os 46 controles universais aprovados continuam intactos e a nova família não aumenta essa contagem.

O iCal em Bliss X/Aqua é o único piloto autorizado nesta etapa. Seus botões Calendars/Add, segmentos Dia/Semana/Mês/Ano e navegação real recebem a família sem trocar seus nós ou handlers. O segmento atual expõe `aria-selected`; a textura de couro local aparece sob os controles translúcidos, com o segmento selecionado identificado por `aria-selected` e busca branca preservada. Regras ficam limitadas ao tema Aqua e a `#win_ical`; as superfícies e Dark Mode próprios continuam. R1/R2 fixam a profundidade da variante Leather: normal transparente, com textura contínua e relevo discreto; selecionado escuro/translúcido e afundado por sombra interna, sem preenchimento branco; pressão temporária e hover sutil. DIEV aprovou integralmente o X Kit Material Controls e a primeira adoção Leather no iCal na revisão visual final R5/R3, sem observações. O aceite encerra a revisão criativa de U.4-X1, sem migrar outros apps nem encerrar toda a U.4.

### U.4-P1 — Platinum UI Kit (primeira implementação R1; histórico)

A folha canônica `assets/themes/blissos/css/platinum-ui-kit.css` define, por adoção explícita `.platinum-ui`/`pui-*`, famílias Buttons, Selection, Menus, Navigation, Input, Adjustment, Scrolling, Containers, Collections e Indicators. `index.html` carrega a folha, mas as regras exigem também `body[data-theme="blissos"][data-blissos-style="classic"]` e uma raiz `.platinum-ui`, sem mudar controles comuns por acidente. `data-blissos-mode="dark"` altera tokens de superfície/tinta sem mudar geometria. O estado inicial Light e os tokens do kit não são tokens do shell. `dev/platinum-ui-gallery.html` consome a folha canônica e inicializa o módulo compartilhado `12-platinum-ui-kit.js`, incluído no bundle mas sem auto-inicializar apps. Pop-ups preservam o `select` nativo como fonte de valor/formulário/eventos; scrollbars usam trilhos customizados sobre o overflow e a posição nativos. Nenhum consumidor de produção foi migrado. A linguagem usa relevo compacto, contornos definidos e superfícies neutras como primeira implementação apoiada no Mac OS 8 HIG e no contexto histórico do Appearance Manager; seleção, foco e progresso herdam os tokens `--blissos-accent*` existentes quando adotados no site; não reproduz APIs obsoletas. Valores locais atualmente implementados incluem contorno de botão de 2 px, pop-up com 30 px mínimos, faixa/sets de scrollbar de 16 px, polegar mínimo de 24 px e sombra dura de menu de 2 px; são parâmetros da primeira implementação, não do shell nem aceite estético. Os parâmetros desta biblioteca aguardam revisão visual de DIEV. O shell Platinum aprovado, incluindo titlebar, moldura, controles, estrias e sombra de 2 px, permanece intacto. Ver [PLATINUM_UI_KIT.md](PLATINUM_UI_KIT.md) para contratos e referências.

### U.4-P1-R2 — Platinum UI Kit

DIEV e Jony aprovaram os valores visuais do Visual Lab v1.6 como fonte criativa do R2. Os 172 parâmetros do JSON incluem configurações do próprio laboratório; o zoom de 180% é apenas uma escala de inspeção, não uma dimensão de interface. Os valores aplicáveis foram mapeados à folha Platinum canônica, sem importar seletores do protótipo.

A paleta Light usa superfície #EEEEEE, face #DDDDDD, tinta #111111, contorno #171717, highlight #FFFFFF, shade #8C8C8C e sombra #7D7D7D. A cor de destaque continua vinculada à preferência Platinum, com #9B97FF apenas como fallback. Dark Mode preserva as superfícies e a geometria já contratadas. Os botões R2 usam borda de 2 px, highlight de 1 px, shade de 1,25 px, sombra externa de 0,25 px, raio de 5,5 px, fonte de 12 px / peso 600 e altura de 18 px. O pop-up mede 177 px, sua coluna de seta 25 px; o menu usa linha de 16 px, borda de 1,75 px e sombra rígida de 2,75 px.

O slider horizontal tem trilho de 9 px e thumb pontudo de 21 × 22 px, com três pares de ranhuras. O volume vertical tem painel de 27,5 px, curso de 64 px, thumb de 22,5 × 17 px e três pares de ranhuras; seu range nativo continua como fonte do valor e não altera o áudio do sistema. Scrollbars medem 18 px e têm quatro pares de ranhuras; o canto de resize apresenta três pares a −45°. O handle é puramente visual e não substitui o redimensionamento do Window Manager. Valores fracionários e SVGs exportados são preservados na folha CSS; os detalhes por componente e as opacidades estão em [PLATINUM_UI_KIT.md](PLATINUM_UI_KIT.md).

A integração segue opt-in no tema Bliss Platinum clássico. Nenhum app ou jogo foi migrado e o shell Platinum aprovado não foi alterado. Os testes focados R2 passaram 7/7 em Chromium headless; capturas de comparação não constituem aceite estético da implementação. A revisão visual final de DIEV e o encerramento de U.4 permanecem pendentes.

### U.4-P1-R3 — correções finais do Platinum UI Kit

DIEV aprovou os ajustes de acabamento das referências R3. As setas de scrollbar mantêm as dimensões e o conteúdo de R2, com contorno completo de 1 px #171717, uma única divisória entre pares, face #DDDDDD, highlight #FFFFFF de 1 px e shade #8C8C8C de 1,25 px. O checkbox segue a caixa de 13 px já aprovada: checkmark SVG com traço de 1,75 px, área 9,5 × 3,75 px e deslocamento +0,5 / −1 px; o caminho forma um braço esquerdo curto descendente e um direito longo ascendente. Mixed usa linha central de 7 × 1,75 px. Relevo cinza preserva borda definida, highlight superior/esquerdo e sombra inferior/direita; disabled reduz opacidade a 0,56. O Radio Button permanece intacto.

A nova família reutilizável da biblioteca é restrita a Bliss Platinum clássico e adoção .platinum-ui: Back/Forward/Home são botões quadrados de 28 × 28 px com borda escura de 1 px, bevel superior/esquerdo e sombra inferior/direita; ícones SVG de 18 px usam o acento do sistema e reduzem contraste quando disabled. Search Field é retangular, 27 px de altura, branco em Light, com contorno definido, relevo interno e anel externo de 2 px / offset 2 px no acento Platinum ativo; Dark usa a superfície/tinta escura existente. Search reaproveita integralmente Default Button. A toolbar fornece só a composição visual; handlers e navegação continuam pertencendo a cada consumidor. A galeria usa estado demonstrativo local e não migra apps. A revisão visual final desta implementação por DIEV continua pendente.

**Tabs universais Platinum — U.4-P1-R3 Task E:** `.pui-tablist`/`.pui-tab`/`.pui-tabpanel` adotam abas compactas trapezoidais, com topo horizontal e cantos superiores discretamente arredondados. O contorno preto acompanha as laterais inclinadas por uma máscara SVG; a aba selecionada compartilha a face do painel e cobre 1 px da borda inferior para formar uma junção contínua. Inativas são ligeiramente mais escuras, mantêm a borda inferior e um relevo sutil. Tipografia em negrito em todos os estados. Os tokens `--pui-r3-tab-*` derivam dos tokens canônicos Platinum e adaptam superfícies no Dark Mode sem alterar a geometria. Comportamento ARIA, foco e navegação por teclado permanecem funcionais na galeria; nenhuma implementação foi restrita a Settings ou migrada para aplicativos. A revisão visual de DIEV continua pendente.

**Aceite visual final U.4-P1:** DIEV aprovou as abas da Task E, os refinamentos R4 de navegação e checkbox, os componentes v1.6, scrollbars, Resize Handle e Navigation Toolbar. Os valores vigentes e as diferenças em relação aos tokens históricos estão no [guia Platinum](PLATINUM_UI_KIT.md#aceite-visual-final-u4-p1).

**Reconciliação de status — DEC-072:** esse aceite encerra individualmente o Platinum UI Kit em U.4-P1. As notas anteriores desta seção que indicam revisão visual pendente registram o estado das respectivas entregas antes da aprovação final. A U.4 como fase geral continua aberta: o Bliss98 Kit ainda depende de Visual Lab e aprovação criativa, e a integração cross-system e a validação final U.3/U.4 seguem planejadas. Cada sistema adotará seu kit próprio antes de U.6, preservando tratamentos visuais e materiais específicos dos aplicativos.

**Universal Dialogs — apresentação Platinum:** superfície cinza por modo, contorno de 1 CSS px, relevo interno claro superior/esquerdo e escuro inferior/direito e sombra rígida de 2 CSS px. O cartão compacto tem largura de até 380 CSS px e reserva 12 CSS px nas bordas da viewport. Usa os botões, Default Button, campo e progress do kit. O piloto usa o ícone de alerta compartilhado. DIEV aprovou integralmente essa apresentação em Light/Dark, sem ajustes adicionais. O aceite cobre apenas Platinum; Bliss98 e Bliss X permanecem pendentes.

### D.2 — Janelas de jogos do Bliss98

Visual Lab v1.0 e JSON aprovados por DIEV (base `d10f71e`). Nas janelas independentes de jogos do Bliss98 desktop: moldura reta de 2 px, titlebar de 21 px e 2 px entre Minimizar, Maximizar/Restaurar e Fechar. A janela ativa mantém a cor do título da preferência Bliss98; na janela inativa o título fica branco sobre o degradê cinza: Light `#656a73 → #969da4`, Dark `#444a54 → #737c86`. Sem menu genérico nem rodapé de janela. Ações dos jogos ficam à esquerda na ordem já existente, com os mesmos nós e handlers. Não altera tabuleiro, canvas, runtime, menu próprio dos jogos, Game Center, outros apps, Aqua, Platinum ou o fullscreen nativo.

### Desktop — seleção e organização por tema

**APPROVED:** organização funcional por ordem estável e posições manuais preservadas por tema. Os gaps registrados para a grade do Desktop são 4×3 px Bliss98, 8×4 px Platinum e 6×2 px Aqua. Os passos de célula relatados pela auditoria de espaçamento são 106×101, 104×100 e 102×94 px, respectivamente; não são valores publicados no ROADMAP nem dimensões universais dos ícones. São medidas do tile/layout e devem ser tratadas como observação contextual, não como novo parâmetro aprovado ou evidência de aprovação estética integral. Mudanças de viewport reprojetam sem gravar coordenadas temporárias. A autorização específica para implementar o lote funcional sem Visual Lab não revoga o Simulation Method.

**APPROVED:** seleção Bliss98 com arte azul escurecida, rótulo branco sobre azul-marinho e pontilhado claro rente ao rótulo, sem contorno de célula. **IMPLEMENTED, visual approval unverified:** seleção Platinum e Aqua têm regras específicas no CSS; a auditoria não localizou aceite visual integral explícito desses acabamentos. Não apresentar o código como aprovação estética.

### Desktop Trash — Bliss Platinum

Com o Dock removido, a entrada canônica Trash de APPS aparece como ícone nativo no Desktop Platinum, inicialmente no canto inferior direito. A projeção usa geometria comum, reencaixe e colisão; seleção, rótulo, tamanho e Dark Mode seguem o sistema de ícones Platinum. O resolver escolhe os assets existentes de Lixeira vazia/cheia a partir do conteúdo da mesma Lixeira. Abrir usa o Seeker; não existe estado, janela nem implementação paralelos. Bliss98 e Bliss X preservam sua apresentação vigente.

## 6. Diálogos de erro — comportamento aprovado

Diálogo pequeno e não modal, arrastável pela titlebar, com mensagem legível, detalhes técnicos selecionáveis, botão OK e `assets/shared/ui/alert.png`. Preservar transparência e proporção do asset; não substituir por triângulo genérico ou emoji. O diálogo não cria ícone no Dock/taskbar e não bloqueia outros aplicativos. Estilo final por tema pode ser refinado em fase própria, sem alterar o lifecycle aprovado.

### Universal Floating Dialog Policy

Diálogos informativos pertencentes ao BLISS devem usar superfícies flutuantes reutilizáveis e não modais, sem backdrop global; outros aplicativos devem continuar interativos. Reutilizar a infraestrutura de diálogo flutuante aprovada, o arraste do Window Manager e o acabamento do tema atual. Texto e links precisam permanecer selecionáveis/usáveis, com título e ação de fechamento acessíveis. A B.5.5 migra Credits & Sources de DOOM, GTA Vice City e NZ Portable para essa superfície. Outros consumidores serão migrados gradualmente após Phase T, com escopo e autorização próprios. Confirmações destrutivas nunca perdem a decisão explícita do usuário. Diálogos nativos do browser ou de runtimes externos são limites externos, não componentes de design BLISS.

## 7. iCal e Contacts — decisões anteriores

### iCal

Referência: iCal do OS X Lion, aparência de agenda física, couro, costuras e camadas de papel. A textura consolidada está em `assets/apps/ical/textures/ical.png`; preferir esse asset à reconstrução por texturas separadas. O ícone `assets/apps/ical/icons/ical-icon.png` exibe dia e mês dinamicamente no Desktop e Dock e adapta-se a mudanças de tamanho. Não inventar tipografia ou posições aprovadas que não foram extraídas.

### Contacts

Referência: Address Book do OS X Lion, caderno físico, folhas, costura central e marcador vermelho. Preservar a relação entre textura, estrutura e conteúdo. Estado de implementação deve ser auditado antes de nova intervenção.

### Dock

Referência Aqua: Dock tridimensional e separador no estilo Lion. Animação Genie e retorno ao ícone são direções discutidas anteriormente. Reconfirmar implementação e preferências de performance/redução de movimento na auditoria do Dock. O Dock deve representar apps ativos e respeitar pins pessoais.

## 8. Diretrizes de implementação visual

- Extrair CSS, SVG, DOM, fontes, dimensões e precedência antes de construir simuladores; não aproximar quando o usuário precisa comparar valores precisos.
- Usar assets existentes e suas dimensões/transparência originais. Não enviar fontes ou assets externos sem verificar necessidade e permissões.
- Validar estados ativo/inativo, hover, pressed, disabled, foco de teclado, resize, maximize, fullscreen e mobile conforme aplicável.
- Evitar estilos externos específicos por game ID. Exceções internas legítimas podem permanecer no runtime.
- Compatibilidade entre temas é critério explícito de não regressão.

## 9. Manutenção

Registrar cada alteração estética aprovada em [DECISIONS.md](DECISIONS.md) com valores, referência, arquivo e escopo. Vincular o simulador aprovado ou commit quando disponível. Não substituir os valores do código real por estimativas deste documento. Ver [DEVELOPMENT_STANDARDS.md](DEVELOPMENT_STANDARDS.md).



## Bliss Platinum Control Strip — implementação sob validação

O Control Strip é exclusivo do Bliss Platinum clássico e adota `.platinum-ui` com os tokens de superfície, contorno, highlight, shade, acento e Dark Mode do Platinum UI Kit. Esta seção separa a regra-base legada, a especificação Visual Lab v1.1 e os refinamentos R3 do código atual; a aprovação do laboratório não equivale a aceite visual da implementação.

A regra-base legada mede 360 × 36 CSS px, com ancoragem a 6 px da esquerda e pelo menos 5 px da borda inferior; também define corpo de 34 px, recolhimento de 38 px, alvo de módulo 38 × 30 px e ícone de 24 × 24 px. Esses valores são substituídos pelo override U.5-S4 descrito abaixo. O popover mede 268 px antes do limite da viewport. Os controles mantêm foco de teclado e estados nativos, com rolagem horizontal dos módulos e resize da faixa.

A interface mantém Black & White, 4 Grays, 4 Colors, 16 Grays, 16 Colors, 256 Grays, 256 Colors, Thousands of Colors e Millions of Colors, além da preferência de dithering. Por decisão emergencial U.5-S1, o runtime atualmente força Millions of Colors e ignora essas seleções na renderização, preservando seus valores salvos. O código de quantização e da matriz Bayer 4 × 4 permanece no módulo para investigação futura. Esses algoritmos são aproximações de CSS/SVG, não uma reprodução certificada das tabelas de cores históricas da Apple.

O Dock fica oculto somente no Platinum clássico. Suas preferências e pins são preservados, e o Application Menu continua disponível. A implementação visual do Control Strip foi reprovada por DIEV e U.5 segue aberta.

### U.5-S4 — Visual Lab v1.1 aprovado

DIEV aprovou a especificação visual do pacote `BLISS-Control-Strip-U5-S4-Approved-v1.1.zip`, SHA-256 `4fbd7d92c62156285b80fc23b22b6f9f9370d57eafa59e5cf20a1a63a941ab64`. O JSON incluído é a fonte dos 38 parâmetros em CSS px: geometria `height 25.5`, `module 35.5`, `icon 21`, `iconGap 2.5`, `arrow 6.5`, `close 14.5`, `scroll 16.5`, `cap 22.5`, `cut 8.5`, `grip 4.5`, `bottom 8`; superfícies `face #cccccc`, `capFace #cbcbcb`, `edge #171717`, `hi #eaeded`, `shade #979797`, `shadow #333333`, `pressed #808080`, `ink #111111`, `disabled #898989`, `line 1.5`, `bevel 1.5`, `shadowSize 1`; menus `menu #dddddd`, `accent #39339a`, `menuFont 10`, `menuWeight 500`, `menuRow 16`, `menuBorder 1.75`, `menuShadow 2`, `menuPad 1`, `menuGap 0`, `menuMin 0`; volume `volumeWidth 24`, `volumeHeight 75`, `trackWidth 5.5`, `thumbWidth 18`, `thumbHeight 14`.

A implementação aplica os valores ao shell clássico Platinum e reutiliza as ações reais e a entrada de volume mestre. O painel de som é 24 × 75 CSS px, sem rótulo Mute, divisória ou espaço extra. O zoom de 150% do laboratório não é usado no runtime. Dark Mode e acento configurável seguem os tokens e preferências existentes. O aceite do Visual Lab valida a especificação, não a implementação. Monitor Colors e dithering continuam suspensos por U.5-S1.

### U.5-S4-R3 — refinamentos sob revisão

A implementação atual ajusta a faixa Platinum para 30,5 CSS px, encosta em `left: 0` e `bottom: 0`, usa `#C2C2C2` no Light Mode e desenha bordas superiores/inferiores escuras contínuas de 1,5 px até o início do chanfro. A barra permanece no escopo do Bliss Platinum clássico. A sequência dos módulos é Music, Appearance, Display, Desktop Pictures, Monitor Colors, Control Panels e Sound. As setas têm relevo afundado e estados acessíveis enabled/disabled; abrir/recolher anima por 160 ms com `ease-in-out`, exceto sob `prefers-reduced-motion` ou enquanto a largura é arrastada. O módulo Display reutiliza `.pui-checkbox` e o estado real de CRT/Scanlines. Music atualiza o SVG e o texto Play/Pause no nó existente quando o estado da mídia muda. Ícones, volume aprovado, Dark Mode e remoção do Dock permanecem preservados. Estes são registros da implementação pendente de revisão visual, não um aceite do resultado em runtime. Monitor Colors/dithering continuam suspensos por U.5-S1, sem alteração das preferências salvas.

### U.5-S4-R4 — geometria e interação sob revisão

A barra do Bliss Platinum clássico mede 34,5 CSS px; a extremidade usa geometria SVG/viewBox com a mesma altura. Os ícones aprovados permanecem em seus tamanhos e centralizados no novo eixo vertical. Light usa face `#C2C2C2`, contorno externo de 1,5 px e bevel de módulo de 2 px, com highlight `#F2F2F2` e shade `#808080`; Dark conserva tokens escuros. A separação à direita de cada módulo é um único relevo interno, sem uma segunda borda. A ordem atual vem exclusivamente de `PCS_MODULES`: Appearance, Display, Desktop Pictures, Monitor Colors, Control Panels, Music e Sound.

O handle chanfrado fica no DOM durante resize e retém pointer capture no próprio botão. A faixa aceita largura para um módulo visível e cruza para recolhimento apenas ao continuar o arraste abaixo desse limite; o chanfro sozinho continua clicável e pode ser arrastado para reexpandir. Clique e arraste continuam distintos, a largura expandida anterior é mantida e o resize manual não usa a transição de clique. `prefers-reduced-motion` desativa a animação aprovada de 160 ms. O popover Display reutiliza `.pui-checkbox`: setters centrais de CRT e Scanlines sincronizam os controles vivos sem reconstruir o menu. Estes ajustes de implementação aguardam validação funcional e visual; preservam o volume, os ícones dos módulos, Dark Mode, remoção do Dock e a suspensão de Monitor Colors/dithering.

### U.5-S4-R5 — acabamento e sincronização sob revisão

A implementação R5 mede 38,5 CSS px incluindo bordas e mantém a superfície Light em `#C0C0C0`. Os botões usam bevel interno de 3 px com highlight superior/esquerdo e shade inferior/direito; o estado pressionado inverte essas faces também durante hover. O Dark Mode continua usando seus tokens. O cap tem viewBox de 22,5 × 38,5 e seu detalhe central foi deslocado para acompanhar a altura sem escalar os ícones; o slider aprovado permanece 24 × 75 px.

CRT e Scanlines agora usam o evento nativo `change` após a ativação do checkbox; o handler envia o valor real de `input.checked` aos setters canônicos e restaura foco no input, sem substituir o DOM do painel. `applyOldCrt()` e `applyScanlines()` atualizam as caixas existentes quando Settings altera as mesmas preferências. O teste dirigido WebKit passou 1/1; o acabamento ainda aguarda revisão visual de DIEV. Estes valores descrevem a implementação R5 e não constituem aceite visual nem encerramento da U.5.

### U.5-S5 — Settings e escala/transparência (implementado; aceite visual pendente)

No Bliss Platinum clássico, o painel Settings apresenta a seção de Control Strip mantendo o identificador legado `dock`, os IDs dos controles e o ícone `dock.png`. Os campos persistidos `dockSize` e `dockOpacity` continuam por perfil de sistema: no Platinum clássico controlam escala e transparência da faixa; em Bliss X continuam controlando o Dock. A escala geométrica aplica 75%–125% ao corpo, módulos e cap, com 58 como valor neutro de 100%; o slider de volume preserva seus 24 × 75 CSS px e a largura manual permanece independente. Na implementação inicial, a transparência afetava somente algumas superfícies. A correção S5-R1 aplica `opacity` ao elemento raiz e compõe uniformemente a barra inteira, incluindo controles, ícones e rótulos. Light Mode usa `#C0C0C0`; Dark Mode mantém os tokens de superfície existentes.

Magnification e ocultação automática não são apresentadas em Settings no Platinum clássico; a UI e o comportamento de Dock em Bliss X permanecem intactos. A primeira leitura das dimensões ocorria antes de as variáveis geométricas do tema Platinum estarem disponíveis, levando a uma base nula e a uma escala sem efeito dimensional. O módulo agora só armazena as medidas-base depois que os tokens computados são válidos. Estas alterações tiveram um teste dirigido Playwright/Chromium headless 1/1 na porta 4174, com tráfego externo e WebSockets bloqueados, incluindo persistência de Size/Opacity após reload e isolamento de Bliss X. Não houve gate completo nem aprovação visual/manual de DIEV para o acabamento S5 nesta operação; CRT e Scanlines permanecem fora de mudança e já foram aprovados por DIEV.


### U.5-S5-R1 — opacidade composta da faixa

O setter da preferência legada `dockOpacity` define `opacity` no elemento raiz `#platinumControlStrip`. Assim, superfícies, contornos, relevos, decoração, conteúdo SVG/ícones, setas, controles e popover de volume recebem a mesma composição. As cores internas permanecem sólidas em Light/Dark e não recebem uma segunda aplicação alfa; o markup e os handlers internos foram mantidos. Esta correção substitui a transparência parcial de fundo da implementação inicial S5. O teste Playwright focado foi atualizado para verificar os níveis de 0%, 50% e 100%, descendentes dentro do mesmo root e controles habilitados, mas não pôde ser executado: o runner não está instalado e o registry está inacessível. Como alternativa, uma validação direta em Chrome 158 headless via CDP, na porta 4174 com perfil descartável e bloqueio de HTTP externo, passou: confirmou a composição raiz nos três níveis, estilos locais de descendentes inalterados entre 100% e 50%, hit-test em 0% e restauração do valor 50% após recarga; nenhuma requisição externa foi observada. Os verificadores estáticos passaram; sem gate completo ou aprovação visual manual.


### U.5-S4-R6 — tokens Dark Mode do Control Strip sob revisão

No Bliss Platinum clássico, o root `#platinumControlStrip` centraliza os tokens Dark Mode `--pcs-dark-surface: #3B3D41`, `--pcs-dark-highlight: #606369`, `--pcs-dark-shadow: #222428`, `--pcs-dark-border: #181A1D`, `--pcs-dark-hover: #46494D` e `--pcs-dark-pressed: #2D2F33`. Tokens existentes de face, relevo, borda, superfície hover e pressed são projetados a partir dessa paleta para módulos, divisórias, setas e cap chanfrado. O relevo permanece com 3 px; o pressed inverte highlight/sombra. Os símbolos SVG coloridos não recebem filtro novo. Light Mode (`#C0C0C0`), altura R5 (38,5 px), opacidade uniforme e CRT/Scanlines não foram alterados.

A validação dirigida usou Chromium headless isolado em 4174 e perfil descartável: estilos computados e capturas 1× confirmaram normal, hover, pressed e seta disabled; também foram conferidos a borda externa e a preservação dos tokens Light. Os screenshots estão em `/private/tmp/bliss-u5-s4-r6.Ty6rvc/review/`. Esta verificação não é aceite visual manual; U.5 continua aberta.

U.5.1-C-R3 — Control Strip: no Platinum clássico, a escala visual proporcional é `1.246753`; a geometria base de 38,5 px rende 47,875 px no DOM, próxima da referência de 48 px. Size/Opacity, bevels, Light/Dark, expansão/recolhimento e resize permanecem integrados. O popover de volume tem aproximadamente 70 px renderizados e mantém o slider centralizado. Monitor Colors adapta a largura aos itens e conserva os nove nomes EN/PT completos, sem reativar quantização ou dithering; o runtime continua em Millions of Colors.

### U.5 — fechamento excepcional

DIEV aprovou visualmente R5/R6 e autorizou o fechamento excepcional apesar do gate global 79/86, que não fica aprovado. Os sete testes do Control Strip, quatro verificadores estáticos, sintaxe e whitespace passaram. As sete falhas globais permanecem obrigatórias no ROADMAP.md. Monitor Colors/dithering continuam suspensos.

### U.5.1-C — System Login v0.3

A raiz #systemLogin é a rota de entrada local para perfis concluídos; primeira visita e perfil incompleto permanecem no Installer. As vistas usam assets/css/bliss-system-login.css, isolado do Installer e dos três sistemas no Desktop. Bliss98 aplica janela/bevel clássico e sua logo. Bliss Platinum usa assets/shared/wallpapers/blissos.png, Menu Bar #D2D2D2/#3B3D41 de 30 px, logo central, perfil clicável e controles de energia quadrados. Bliss X usa a variante cinza principal do resolver BLISS_IDENTITY_ASSETS a 70%, trama CSS de 55%, perfil e entrada no eixo da logo, relógio e status de rede do navegador; não exibe o nome “Bliss X” como texto.

Os parâmetros do JSON aprovado prevalecem: Bliss98 largura 490 px, logo 100 px e fonte 15 px; Platinum 400/440 px, logo 88 px, avatar 49/60 px e fonte 17/15 px; Bliss X largura 390 px, logo 116 px, avatar 74/86 px, fonte 13/15 px e logo a 70%. Fotos usam PROFILE_PICTURE_REGISTRY, preservam alpha e compartilham fit, escala, posição e offsets; fotos opacas usam máscara circular.

Platinum e Bliss X compartilham Sleep, Restart e Shut Down. Sleep escurece a tela e aceita movimento, toque ou tecla; Restart recarrega; Shut Down tenta fechar a aba após clique e mostra retorno seguro quando o navegador bloqueia. A entrada após System Login não apresenta segunda tela ou espera artificial; solicita o som boot somente dentro do gesto e chama enterBlissDesktop({ openWelcomeApps:false }). O fluxo de 2 s é exclusivo da confirmação de Install no Installer. Testes focados passaram 13/13 em Chromium headless isolado na porta 4174. Capturas das seis variantes estão em /private/tmp/BLISS-U5.1-C-review/. Implementação aguarda revisão visual/manual de DIEV; Settings → User não faz parte desta etapa.

**U.5.1-C-R1 — revisão de implementação pendente:** cliques em áreas não interativas não acionam entrada; o ciclo show/hide limpa o guard de entrada, que segue idempotente. Bliss98 Enter usa “Enter”/“Entrar”; logo Start é 24 px em desktop e 18 px em viewport estreita, com Taskbar preservada. Platinum e Bliss X compartilham o SVG tangencial de Restart; Bliss X usa seta de entrada horizontal conectada. O startup usa a preferência salva e, na primeira visita, a marca neutra BLISS. O teste headless `system-login.spec.mjs` passou 26/26, cobrindo seis modos, interação, traduções, logos e reload; isso não constitui aceite visual manual. No Platinum clássico, U.5.1-C-R1 escala o Control Strip inteiro em 2× (38,5 → cerca de 77 px), preserva Size/Opacity e limita a largura mínima projetada em viewport estreita. O teste headless focado passou 1/1, incluindo navegação aos sete módulos e popover de volume. Capturas para revisão estão em `/private/tmp/BLISS-U5.1-C-R1-review/`; aprovação visual de DIEV para estes ajustes continua pendente.

**U.5.1-C-R1 — correção de interação e ajustes solicitados (18/12/2026):** o teste de clique em área vazia seguido de entrada passou nas seis combinações de sistema/modo; o guard de entrada impede inicialização duplicada e é limpo na ocultação/reabertura. `systemLogin.enter` existe no registro EN/PT. A logo Start Bliss98 usa 24 px (18 px em viewport estreita), sem mudar a Taskbar de 30 px. Platinum e Bliss X compartilham a geometria tangencial de Restart; a seta de entrada Bliss X permanece horizontal, simétrica e conectada. O resolver de branding antecipado seleciona a logo de startup conforme a última preferência salva, com marca neutra BLISS na primeira visita. Testes focados `system-login.spec.mjs`: **26/26 passaram** em Chromium headless isolado na 4174, perfil descartável, HTTP externo e WebSocket bloqueados; cobriram os seis estados visuais, os seis fluxos de clique vazio/entrada, EN/PT, setas, Taskbar, logos de startup após troca/reload e entrada/energia. Capturas estão em `/private/tmp/BLISS-U5.1-C-R1-review/login-final-captures/`.

**Refinamento Platinum Control Strip U.5.1-C-R1:** `zoom:2` duplica a geometria nominal R5 de 38,5 para cerca de 77 px; Settings Size e Opacity continuam usando `dockSize`/`dockOpacity`, sem alteração no Dock do Bliss X. O teste dedicado encontrou largura intrínseca fora da tela em 390 px; `min-width:0` e limite de metade da viewport no root Platinum corrigem esse caso sem esconder os módulos, que continuam navegáveis por setas. `platinum-control-strip.spec.mjs` passou **1/1**, incluindo persistência de Size/Opacity, alcance de Sound e popover de volume dentro da viewport. Duas capturas estão em `/private/tmp/BLISS-U5.1-C-R1-review/control-strip-captures/`. Não foi executado gate global nem houve aceite visual manual de DIEV; System Login continua aguardando revisão visual e Settings → User permanece fora do escopo.

**U.5.1-C-R2 — Refinamento visual, atalho Settings e branding (18/12/2026; demais critérios aceitos por DIEV, R3 pendente):** a escala nominal do Control Strip Platinum passa de 2× para `1.428571`, levando a referência R5 de 38,5 para 55 CSS px no Size neutro 58; Size continua aplicando a escala existente aos módulos e popovers, Opacity continua uniforme na raiz, e Dark Mode/bevel permanecem nos tokens anteriores. A largura estreita mantém rolagem por setas; no viewport 390 × 844, o módulo Sound e seu popover foram alcançados dentro da viewport. O menu Control Panels reaproveita as sete tabs atuais de Settings, na ordem General, Language, Appearance, Control Strip, System, Sounds e Performance; Control Strip mantém o ID legado `dock`, os sliders existentes `dockSize`/`dockOpacity` e seus handlers. Startup Platinum e Bliss X usam logos de 180 CSS px (metade da largura nominal anterior); Bliss98 conserva seus 360 px. As dimensões visíveis foram comparadas pelo alpha e os globos Platinum/Bliss X ficaram dentro da tolerância relativa de 3%; Installer/Login continuam fora desses seletores. Restart Platinum/Bliss X agora usa o mesmo arco SVG horário de aproximadamente 300° com ponta tangencial. A logo Start Bliss98 usa 22 px desktop/20 px estreito; o alpha ocupa aproximadamente 80% da área interna útil do botão, sem alterar a altura da Taskbar. O resolver de tema deixa `games.png` seguir para `assets/themes/blissos/icons/games.png` no Platinum; Bliss98 e Aqua mantêm suas resoluções anteriores. Cinco cenários dirigidos passaram em Chromium headless isolado na 4174: altura/Size/Opacity e alcance em tela estreita; menu Control Panels e rota para Settings; Restart; Taskbar; e startup nos três sistemas × Light/Dark. HTTP externo e WebSockets ficaram bloqueados; não foi executado o gate global. Capturas geradas fora do repositório em `/private/tmp/BLISS-U5.1-C-R2-review/`. DIEV confirmou posteriormente o aceite dos demais critérios R2; a revisão visual R3 continua pendente e U.5.1-C permanece aberta.

U.5.1-C-R3 — Login e Desktop: o aceite de DIEV dos demais critérios da R2 foi informado separadamente e não encerra esta revisão. Após System Login, a entrada abre diretamente o Desktop, sem a tela intermediária “Starting...” nem atraso; o boot inicial mantém a identidade salva e a primeira visita continua no Installer. A escala `1.25` aplica-se apenas à arte `mediaplayer`, `contact` e `videos` no Desktop Platinum clássico, sem alterar células ou rótulos. A Taskbar Bliss98 usa `blisstaskbar.png` pelo resolver central, a 26 × 20 px, preservando sua altura de 30 px. A implementação R3 aguarda revisão visual de DIEV.

### U.5.1-D-R1 — User Settings refinement

O formulário User compartilhado por Bliss98, Bliss Platinum e Bliss X fica limitado a `max-width: 500px`, alinhado ao início do cabeçalho da seção; Apply termina na borda direita do formulário e a galeria continua contida nele. Em telas estreitas, as colunas se adaptam e a galeria mantém rolagem sem alterar a geometria da janela Settings. A Menu Bar Platinum e Bliss X expõe Control Panels → User logo após General, usando o `user.png` do tema ativo e `openSettingsAndTab()` para abrir ou reutilizar a janela Settings. O atalho User do Control Strip Platinum permanece.

Em Bliss X/Aqua, apenas as fotos do registry marcadas `presentation.fit = cover` são recortadas circularmente: máscara no frame e na própria imagem em preview, miniaturas e System Login; posicionamento, escala e offsets existentes continuam sendo aplicados. Itens `contain` mantêm transparência e não recebem máscara. As molduras Bliss98/Platinum e o Installer não foram alterados. Chromium headless isolado verificou os 20 itens e cada seleção no preview Aqua comparada ao registry, os quatro enquadramentos destacados também no System Login, e os dois sistemas × Light/Dark no menu, o formulário e viewport estreita: 15/15 testes focados passaram. As doze capturas estão em `/private/tmp/BLISS-U5.1-D-R1-review/`; aguardam revisão visual de DIEV e não constituem aprovação manual.

### U.5.1-E.3-R2 — Installer logo balance

A normalização do Installer usa as áreas alfa efetivamente visíveis. O Bliss98 fica em aproximadamente 56 CSS px no Welcome e 88 CSS px na etapa System; para o último alvo, esta revisão usa a referência explícita mais recente de DIEV (~88 px), preservando sem mudanças as regras de Platinum e Bliss X rainbow. Em Chromium headless, viewport de 1280 × 720 e mesma escala nas duas capturas, a medição System foi Bliss98 87,267 × 87,225 px, Platinum 87,145 × 88,489 px e Bliss X 87,440 × 88,528 px. O teste de Welcome mantém as três logos na faixa 55–57 px. Isso registra implementação e medida automatizada, não aprovação visual manual.

### U.4-I-WS1 — WindowShade Platinum

O shell convencional Platinum exibe Close à esquerda, Maximize penúltimo e WindowShade à direita. WindowShade reutiliza o elemento e a imagem local de minimização `game-window-minimize.png`; não adiciona desenho nem controle. Ao recolher, o frame mantém a titlebar e oculta conteúdo e resize; toda a área não ocupada pelos controles pode arrastar a janela. Os resize handles, bordas e cantos deixam de aceitar interação. O mesmo controle restaura a geometria, o estado maximizado e a capacidade original de resize. O Window Manager só ajusta o retângulo para a viewport quando necessário.

Shells materiais próprios — Game Center, jogos independentes, Contacts e iCal — conservam Close/Minimize/Maximize e minimização convencional. A classificação é central no Window Manager; o jogo mantém o ícone original de minimizar e sua apresentação. No Platinum, a restauração permanece acessível pelas rotas atuais do Application Menu, sem Dock. Bliss98 e Bliss X ficam sem alteração.

Validação automatizada final: Chromium headless isolado na 4174, WS1 8/8 e compatibilidade de jogos skeuomórficos Platinum/Bliss98 2/2. DIEV aprovou manualmente os seis critérios finais (6/6). O gate global não foi executado; U.4-I-WS1 está encerrada apenas em seu escopo e U.4-I permanece aberta.


### U.4-I — Settings Appearance second slice

A seção Appearance do Settings reutiliza as famílias canônicas em cada sistema: Bliss98 `.b98-button` e `.b98-toggle` sob `.bliss98-ui`; Platinum `.pui-button`, `.pui-bevel-button`, `.pui-toggle` e `.pui-checkbox` sob `.platinum-ui`; Bliss X `.aqua-ui-bevel` e `.aqua-ui-checkbox`, com apresentação limitada aos seletores Aqua. Os controles preservam IDs, handlers e persistência existentes e expõem a seleção acessível com `aria-pressed`. Em Bliss98 Light, superfícies convencionais usam #C0C0C0, highlights #FFFFFF e sombras #0A0A0A; Dark conserva os valores existentes. As tabs Bliss98 elevam a selecionada sem mover o painel. Platinum usa tabs e scrollbar canônicas, painel/aba selecionada #EEEEEE, exterior #DDDDDD e inativas #CCCCCC; tabs mantêm largura intrínseca e rolam horizontalmente quando necessário. Aqua mantém navegação por ícones, Search à direita, Show All na altura de Back/Forward e swatches redondos.

Cards de tema e wallpaper, miniaturas/carrossel e seus materiais permanecem composições específicas da seção. Eles não têm equivalente canônico apropriado nos kits e não foram substituídos. Os seis cenários históricos OS×Light/Dark foram executados diretamente pelo Playwright Core, e não pelo runner formal `@playwright/test`; `settings-appearance-second-slice.spec.mjs` estava atualizado, mas sem execução formal naquele checkpoint. Essa distinção não é alterada pelos testes formais posteriores de outra revisão. As capturas históricas ficam no caminho registrado no Roadmap.

Na correção manual posterior, a janela inicial Aqua passou a usar a mesma margem adaptativa do rearranjo de viewport (16–32 px). A causa da janela inicial mais estreita era o uso de margens diferentes entre criação e relayout, que reduzia apenas a altura. Os swatches Aqua preservam círculos uniformes de 20 px, centralizados com rótulos e padding de seleção uniforme. No Platinum, `.content` deixa de competir pela rolagem vertical; uma única `.pui-scroll-region` principal se expande e o painel curto preenche sua altura. Overflow horizontal das tabs continua disponível sem barra visual sobreposta, a aba ativa é revelada e o foco por teclado mantém indicador pontilhado. Language Platinum mostra apenas os nomes dos idiomas; General mantém a arte original sem moldura azul decorativa. Superfícies Light seguem exterior #DDDDDD e painel #EEEEEE; Dark permanece inalterado. Scrollbars de superfícies internas e a migração das outras seções Platinum continuam pendentes, fora do escopo desta correção. Resultados e capturas formais desta revisão estão em `ROADMAP.md`; o aceite visual final de Settings foi concedido por DIEV 6/6 conforme DEC-103.

### U.4-I — Notas preliminares de acabamento de Settings

As tabs Bliss98 devem compartilhar os tokens e a geometria elevados do kit. O highlight da superfície deve seguir pelo seam do painel e ser interrompido sob a tab ativa. Em Settings, a tablist pode rolar horizontalmente sem exibir uma barra nativa, mas deve preservar a sobreposição vertical da aba selecionada. No Platinum, a região do painel usa a superfície `#EEEEEE` contínua até as bordas internas e a rolagem vertical do UI Kit. `#DDDDDD` permanece no canvas superior das tabs. A navegação horizontal das tabs deve manter teclado, foco visível e revelação do item ativo. Carrosséis podem usar uma região horizontal independente da scrollbar canônica Platinum, com setas, track e thumb sincronizados ao scroll real. No Aqua, opções de accent usam largura intrínseca e padding compacto, preservando o círculo de 20 px e estados distintos.

O acabamento estrutural Platinum está centralizado no contrato opt-in `.pui-window-frame`, aplicado ao frame externo existente `.window > .frame`, não dentro do conteúdo do app. A revisão aprovada do Visual Lab separa o contorno estrutural interno de 2 px do spread externo discreto de 1 px; o frame mantém inset superior de 2 px e laterais/base de 5 px. As tabs recebem 12 px de recuo superior e 6 px lateral, e canvas/painel ficam em `#EEEEEE`. A linha de highlight abaixo das tabs se conecta às laterais internas e é interrompida sob a selecionada. Bliss98 usa um bevel estrutural único, baseline de highlight de 2 px, sombra direita de 1 px e sobreposição da tab ativa sobre a sombra da anterior. No Aqua, o seletor acrescenta 3 px de padding superior e 2 px inferior, preservando largura, círculos e intervalos horizontais. DIEV aprovou visualmente o Settings 6/6 em três sistemas × Light/Dark, conforme DEC-103. A adoção do frame em outros aplicativos convencionais não está autorizada por esse aceite.

**R2 — parâmetros integrados aos kits:** o `.content` Platinum recebe borda estrutural interna real `2px solid #111` e outline `none`; a sombra externa do shell permanece separada. Tablist usa 12 px no topo e 6 px nas laterais, canvas Light `#DDDDDD`, painel Light `#EEEEEE`, linha escura de 1 px e pseudo-elemento branco desativado. A tab ativa pinta um pixel sobre a linha e encontra o painel sem resíduo claro. Bliss98 pinta strokes retangulares pelos tokens do kit, sem borda ou sombra inferior nas tabs; o baseline de 2 px é coberto pela ativa. Aqua mantém círculo 20 × 20 px, rótulo de 13 px, gap de 4 px e padding vertical 3/2 px, resultando em 44 px de altura sem alterar a largura intrínseca.

A verificação de pixels e layout R2 passou nas seis combinações OS×Light/Dark em Chromium headless isolado, DPR 1, servidor 4174, perfil descartável e bloqueio de tráfego externo. Foram cobertos os estados de tabs, rolagem Platinum longa/curta, acentos Aqua, resize, maximização e restauração; as capturas e medições constam no Roadmap. O runner direto foi Playwright Core. A spec formal `settings-shell-integration.spec.mjs` foi atualizada, mas não foi executada naquela rodada; a suíte formal posterior passou 6/6. DIEV concedeu o aceite visual final de Settings 6/6, conforme DEC-103. O gate global não foi executado.

### Adoção de controles de áudio no Settings

Ranges genéricos de Sounds devem usar o componente canônico do sistema, preservando a semântica, os limites e os eventos que já alimentam o áudio. Bliss98 usa `.b98-range`, Platinum usa `.pui-range-input` e seu aprimorador de range canônico, e Bliss X usa `.aqua-ui-slider-horizontal`. Preferências booleanas persistentes usam `.b98-toggle`, `.pui-toggle` ou `.aqua-ui-switch`, conforme o kit. O consumidor deve remover ou escopar regras legadas que conflitem com a apresentação canônica; adicionar apenas uma classe canônica sobre a geometria antiga não constitui migração. Valores, handlers e persistência permanecem responsabilidade do Settings. Capturas automatizadas e aceite visual manual são resultados distintos.


### U.4-I — Regra de adoção de controles booleanos

Para uma preferência binária persistente, prefira o controle semântico canônico do sistema, em vez de dois botões On/Off ou um Push Button momentâneo. Bliss98 usa `.b98-button.b98-toggle` com estado em `aria-pressed`; Off permanece elevado e On afundado, com texto ativo em negrito. Platinum usa `.pui-button.pui-toggle` e `aria-pressed`, Off elevado e On afundado. Bliss X usa o `input.aqua-ui-switch` nativo com `role="switch"`, `checked` e `aria-checked`, acompanhado do rótulo Enabled/Disabled. Push Buttons permanecem apropriados a ações e escolhas discretas, não ao latched booleano. A escolha de sistema e o formato do relógio são controles de seleção independentes. Ajustes de dimensão específicos do consumidor devem ficar no escopo do aplicativo, sem alterar a aparência global do UI Kit. Sounds, Dock e Control Strip aguardam suas próprias fatias de migração.

No Bliss X, ações destrutivas de Settings usam o Push Button regular `.aqua-ui-push`. Não aplicar `.aqua-ui-default` sem uma decisão explícita de default action. Aparência e layout local podem conter rótulos longos, enquanto confirmação, cancelamento e efeito destrutivo permanecem nos handlers existentes.

### U.4-I — Sliders de Dock e Control Strip

No Settings Platinum, Size e Opacity usam `.pui-range-input` dentro de `.pui-range-control`, aprimorado pelo kit. Size e Opacity medem 300 CSS px no layout de referência, com coluna de rótulos de 102 px e gap de 12 px. No Dock Bliss X, Size, Magnification e Opacity usam `.aqua-ui-slider-directional`: trilho de referência 253 CSS px, thumb 19 × 20 px e track 5 px. A composição possui coluna de rótulos de 65 px, gap de 19 px e deslocamento horizontal de −37 px, reduzindo quando a janela estreita exigir. Essa escolha é específica do consumidor Dock. Sounds continua usando `.aqua-ui-slider-horizontal`.

Os ticks de início/fim são elementos verticais independentes de 1 × 4 CSS px, separados 2 px dos textos e alinhados ao percurso real do centro do thumb. Marcadores de valor padrão ficam fixos enquanto o thumb se move e usam os limites geométricos do thumb na fórmula `railLeft + thumbWidth / 2 + (railWidth - thumbWidth) × defaultRatio`. Dock Aqua mostra Size 58% e Magnification 60%; Control Strip Platinum mostra Size 58%; os marcadores de Opacity ficam ocultos. Preservar IDs, labels, limites, handlers e valores persistidos. Regras legadas devem ser removidas ou escopadas para não competir com a família canônica. O resultado automatizado e as capturas devem permanecer distintos do aceite visual de DIEV.

Após uma reconstrução do Settings, não calcular marcadores de sliders enquanto a view Aqua ainda está oculta. Aplicar a mudança de view antes da medição e manter o ResizeObserver sincronizado aos elementos atuais, não somente aos nós da primeira renderização. O callback deve consultar a árvore vigente do Settings. Isso preserva a fórmula do thumb-center e evita marcadores vazios ou ancorados à esquerda depois de troca de sistema, reabertura ou redimensionamento. O reteste focado da regressão passou 2/2 em Light/Dark e a suíte Dock/Control Strip completa passou 6/6; aceite visual final da correção pendente.
