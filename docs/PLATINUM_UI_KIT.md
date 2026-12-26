# Platinum UI Kit

**Estado:** U.4-P1 — **APPROVED & CLOSED** por DIEV, conforme DEC-072. O aceite visual final cobre o Platinum UI Kit, incluindo v1.6, navegação, checkbox, abas, scrollbars, Resize Handle, Navigation Toolbar e apresentação Platinum dos Universal Dialogs. Esse encerramento é individual ao kit; a U.4 geral continua aberta para o Bliss98 Kit, integração cross-system e validação final U.3/U.4. Os registros de revisão pendente abaixo são históricos e não substituem o aceite posterior.

## Fontes e adoção

- Folha canônica: `assets/themes/blissos/css/platinum-ui-kit.css`.
- Módulo comportamental compartilhado: `assets/js/modules/12-platinum-ui-kit.js`, incluído em `order.json` antes de `07-init.js` e compilado em `assets/js/bliss98.bundle.js`.
- Galeria oficial: `dev/platinum-ui-gallery.html`, com layout e interação de demonstração em `dev/platinum-ui-gallery.css` e `dev/platinum-ui-gallery.js`.
- Adoção explícita: consumidores recebem a classe raiz `.platinum-ui` e classes semânticas `pui-*`. `index.html` carrega a folha, mas seus seletores exigem também o marcador Platinum clássico e a raiz opt-in; controles existentes do site não mudam por serem controles HTML comuns. O módulo no bundle apenas expõe a API; não inicializa apps nem altera marcação automaticamente. A galeria carrega a folha canônica e inicializa somente sua raiz.
- O seletor usa o estado real de Bliss Platinum: `body[data-theme="blissos"][data-blissos-style="classic"]`. `data-blissos-mode="dark"` seleciona o modo escuro; Light é a base. A variante `aqua` de Bliss X é excluída pelo marcador de estilo. Não há outro estilo Platinum vigente identificado na fonte do sistema nesta entrega.
- O módulo oferece `window.BlissPlatinumUIKit.init(root)`, `refresh(root)` e `destroy(root)`. O comportamento compartilhado é limitado à apresentação e interação dos pop-ups e barras de rolagem customizados. Não acessa catálogo, janelas, localStorage, IndexedDB ou dados reais.

## U.4-I — Piloto Window Frame (Settings aprovado no escopo)

A moldura canônica Platinum continua sendo `.window > .frame`, já existente em `platinum-window-shell.css`. O UI Kit expõe o contrato opt-in `.pui-window-frame` para centralizar os valores consumidos por aplicativos, sem pintar uma moldura interna nem substituir o shell do Window Manager. Settings é o único piloto nesta revisão e ativa a moldura em sua janela existente.

| Token | Pilot value | Applied shell variable |
| --- | --- | --- |
| `--pui-window-frame-outline` | `1px` | `--platinum-frame-outline` (outer outline/shadow spread) |
| `--pui-window-frame-content-outline` | `2px` | `--platinum-content-outline` (internal contour) |
| `--pui-window-frame-top-inset` | `2px` | `--platinum-top` |
| `--pui-window-frame-side-inset` | `5px` | `--platinum-side` (side and bottom) |

O shell existente fornece o contorno externo discreto, highlights/shadows internos, titlebar e superfície da moldura. O contorno estrutural interno de 2 px pertence ao `.content` externo e segue abaixo da titlebar, pelas laterais e pela base. O piloto Settings acrescenta 12 CSS px de respiro superior e 6 CSS px laterais às tabs. O canvas das tabs e o painel usam `#EEEEEE` em Light; a linha de highlight conecta as laterais internas e é interrompida somente sob a tab ativa, sem traço residual. DIEV aprovou visualmente este piloto como parte do aceite Settings 6/6 registrado em DEC-103. Esse aceite não autoriza adoção em outros aplicativos convencionais; janelas skeuomórficas mantêm suas estruturas específicas.

## U.2 — System Menu Bar

Na U.2-R1, `.platinum-ui.pui-menubar` e `.platinum-ui.pui-system-menu` adotam a folha canônica sob `body[data-theme="blissos"][data-blissos-style="classic"]`. O token `--platinum-menubar-height` define a altura da barra e a reserva superior da área útil do Desktop. A barra media 22 CSS px na entrega inicial.

| Elemento | Valores implementados na U.2-R1 |
| --- | --- |
| Barra e tipografia | Altura de 30 CSS px, com 28 CSS px internos. Arial como primeira opção, 15 CSS px, peso 700. Padding horizontal de 10 CSS px nos botões, reduzido a 6 CSS px em viewports de até 540 CSS px. |
| Seleção | Retângulo com texto branco. `#39339A` no acento padrão. A pintura cobre a altura interna e avança 1 CSS px sobre a borda superior da barra, preservando sua borda inferior. As preferências de cor individuais usam uma mistura de 44% do acento efetivo com preto. |
| Dropdowns | Fundo opaco `#DDDDDD` no Light (`--pui-r2-face`) e `#3B3D41` no Dark (`--pui-panel`). Contorno contínuo de 1 CSS px e sombra rígida de 2 CSS px abaixo e à direita. Altura mínima de item de 24 CSS px, separador de duas linhas e seta triangular nos submenus existentes. |
| Application Menu | Colunas fixas para marca de seleção e ícone, seguidas de nome localizado. Slot de 22 × 22 CSS px nos itens e no botão da barra. O PNG do Seeker é exibido a 34 × 34 CSS px dentro desse slot. O desenho com alfa acima de 127 ocupa cerca de 18 × 20 CSS px após a compensação da margem transparente. |

O histórico da validação e aprovação dos três componentes Platinum está em [ROADMAP.md](ROADMAP.md).

Na U.2-R2, os dez elementos da barra mantêm seus centros a menos de 0,25 CSS px do centro da barra, incluindo sob o efeito CRT e em Light/Dark. O espaço da seleção acima do item usa uma sombra sólida de 1 CSS px com a mesma cor do estado selecionado; a caixa do botão e o alinhamento horizontal não mudam. O grupo esquerdo estende seu recorte de rolagem verticalmente com margem superior de −1 CSS px e preenchimento superior de 1 CSS px, mantendo o conteúdo no lugar. Menu principal, logo e Application Menu compartilham a regra, os estados Dark e as preferências de acento.

## Famílias

| Família | Classes / elementos de referência | Semântica e comportamento |
| --- | --- | --- |
| Buttons | `.pui-button`, `.pui-button-default`, `.pui-bevel-button`, `.pui-icon-button` | `button` nativo; `:active` é momentâneo; default é ação, não seleção persistente. |
| Selection | `.pui-checkbox`, `.pui-radio`, `.pui-toggle` | Inputs preservam checked/indeterminate/disabled; toggle usa `aria-pressed` e relevo latched. |
| Menus | `.pui-popup`, `.pui-menu`, `.pui-menu-item`, `.pui-menu-separator` | O pop-up aprimora um único `select` nativo: o valor, nome, submissão de formulário e eventos `input`/`change` continuam pertencendo ao select; botão/listbox fornecem a apresentação e a navegação por teclado. `details/summary` fornece o disclosure e os itens executam `pui:action`. |
| Navigation | `.pui-tablist`, `.pui-tab`, `.pui-disclosure`, `.pui-stepper` | Tabs têm `role=tablist/tab/tabpanel`, roving focus e setas no demo; disclosure usa `details`; stepper usa botões. |
| Input | `.pui-input`, `.pui-search`, `.pui-textarea` | Campos editáveis mantêm controles HTML e foco nativo. |
| Adjustment | `.pui-range` (including volume use), `.pui-ticks` | Range nativo suporta teclado; volume é um uso do mesmo controle, sem API de áudio. |
| Scrolling | `.pui-scrollbox`, `.pui-scroll-region`, `.pui-scrollbar-*` | O elemento nativo mantém `scrollTop`/`scrollLeft` e o overflow como fonte de verdade; trilhos, polegar e setas são controles visuais/operacionais próprios. Mouse, arraste do polegar, repetição das setas, teclado e wheel movem a posição nativa. Resize e conteúdo dinâmico atualizam a projeção. |
| Containers | `.pui-group`, `.pui-panel`, `.pui-separator`, `.pui-image-well` | Fieldset/legend e regiões semânticas delimitam conteúdo sem criar chrome de janela. |
| Collections | `.pui-listbox`, `.pui-table`, `th`, `tr[aria-selected]` | Select nativo, cabeçalho de tabela e seleção são conteúdo de demonstração. |
| Indicators | `.pui-progress`, `.pui-progress-indeterminate` | `progress` nativo para valor determinado; barra indeterminada demonstra progresso sem inventar porcentagem. |

## Tokens e estados — implantação R1 (registro histórico)

Tokens `--pui-*` ficam no elemento raiz `.platinum-ui`: tinta, fundo, painel, topo/meio/base de controle, contornos, relevos, foco, seleção, estado indisponível, menus e barras. A implementação usa contornos compostos de 2 px nos botões; o pop-up tem altura mínima de 30 px e coluna de setas de 28 px; as barras e botões de seta medem 16 px e o polegar tem mínimo de 24 px. O menu usa sombra rígida de 2 px. São medidas locais dos componentes, não valores do shell. Foco, seleção e progresso herdam `--blissos-accent`, `--blissos-accent-2` e `--blissos-accent-contrast` do Bliss Platinum quando o kit é adotado no site; os fallbacks correspondem ao azul padrão Light/Dark da galeria isolada. Dark Mode redefine os tokens de superfície e preserva geometria/semântica, deixando os valores de destaque ativos do sistema prevalecer. Esses parâmetros são uma primeira implementação de acabamento, sujeitos à revisão visual. Eles não definem nem substituem os tokens do Platinum Window Shell (`platinum-window-shell.css`), como titlebar, frame, controles de janela, estrias e sombra rígida aprovada.

Os estados usam a interação real do elemento: hover, `:active`, `:focus-visible`, `:disabled`, `:checked`, `:indeterminate`, `aria-selected` e `aria-pressed`, conforme aplicável. A pressão transitória não é confundida com seleção latched. Foco tem contorno visível e estados indisponíveis continuam semanticamente desativados. A animação do progresso indeterminado respeita `prefers-reduced-motion`.

## U.4-P1-R2 — especificação canônica vigente

A fonte de valores é BLISS Platinum UI Lab v1.6, com o arquivo JSON final importado antes da conferência. Seus 172 parâmetros incluem valores exclusivos do laboratório; somente os parâmetros aplicáveis foram mapeados para a biblioteca. O zoom de 180% é uma escala de conferência do laboratório e não um token ou dimensão de produção. A implementação canônica é aditiva: mantém os componentes não revisados e os contratos funcionais anteriores.

| Família / parte | Parâmetros R2 |
| --- | --- |
| Paleta Light | Superfície #EEEEEE; face #DDDDDD; tinta #111111; borda #171717; highlight #FFFFFF; shade #8C8C8C; sombra #7D7D7D; pressionado #B5B5B5. |
| Acento e Dark Mode | O acento consulta --blissos-accent e usa #9B97FF somente como fallback; texto selecionado consulta --blissos-accent-contrast. Dark Mode usa as superfícies Platinum existentes e conserva a mesma geometria. |
| Push / Default Button | Borda 2 px; highlight 1 px; shade 1,25 px; sombra externa 0,25 px; raio 5,5 px; fonte 12 px / peso 600; altura 18 px; padding horizontal 14 px. O foco da ação default usa anel de 1,5 px e gap de 1 px. |
| Pop-up / menu | Pop-up de 177 px; coluna da seta de 25 px e triângulo de 4,5 px. Menu: borda 1,75 px, sombra rígida 2,75 px, padding 0, linha 16 px e indicador de seleção de 6 px. |
| Checkbox / radio | Caixa de 13 px, borda 1 px; marca com espessura de 1,75 px, área de 9,5 × 3,75 px e offset X/Y de 0,5 / −1 px; inset do ponto do radio de 3 px. |
| Slider horizontal | Trilho #ABABAB com 9 px de altura; thumb pontudo de 21 × 22 px, ombro 60, ponta sem offset, raio 3 px, face Light #BDC1F9 e contorno de 1,25 px. Três pares de linhas (seis no total): claras em offset −0,5 / +0,5 px, opacidade 68%; escuras #444597 em +0,5 / +1 px, opacidade 86%; comprimento 7,5 px, espessura 1,25 px e passo 2,25 px. Ticks medem 2 × 10 px. |
| Volume vertical | Painel de 27,5 px, padding superior/inferior 1 / 0 px, borda 1,5 px, raio 0, highlight branco de 0,25 px, shade #777777 de 0,25 px e sombra #222222 de 1,5 px. Curso vertical de 64 px; trilho de 6 px, inset superior/inferior 8 / 6 px, borda 1 px, raio 3 px, face #AAAAAA, contorno #222222 e bevel de 0,5 px entre highlight #A8A8A8 e shade #686868. Thumb chanfrado de 22,5 × 17 px, raio 2 px, borda 1,25 px; face #A9A9A9, contorno #171717, highlight #CED1D1 de 0,75 px, shade #666666 de 1 px, sombra #333333 de 0,5 px; pressionado usa #929292. Três pares de ranhuras de 11 × 1,25 px, passo 2,5 px: claras com offset −0,5 / −0,75 px e opacidade 49%; escuras #555555 com +0,5 / +0,25 px e opacidade 88%. Botão de 35 × 26,5 px, borda 1,75 px, face #8C8C8C; ícone 21,5 px (#8484CE / tinta #232323), seta 5 px, gap 0. Um input range nativo continua como fonte de valor e interação; a demonstração não controla o áudio do sistema. |
| Scrollbars | Trilhos, setas e canto com 18 px; borda de 1 px; thumb mínimo de 18 px, borda de 1 px, escala de 100%, inset e raio 0. Quatro pares de ranhuras (oito linhas): claras brancas em offset −0,5 / 0 px e opacidade 54%; escuras #444597 em +0,5 / +1 px e opacidade 82%; comprimento 10 px, espessura 1 px, passo 2 px. Trilho #ABABAB com shade #666666 a 2 px / 55% e highlight #E3E3E3 a 1,5 px / 85%. Setas: face #DDDDDD, borda #171717, highlight branco de 1 px e shade #8C8C8C de 1,25 px. |
| Resize Handle | Face #DDDDDD. Três pares diagonais (seis linhas) a −45°, comprimento 8 px, espessura 1 px, passo 3 px; claras brancas com offset −0,5 / −0,5 px e opacidade 57%; escuras #8C8C8C com +0,5 / +0,5 px e opacidade 77%. É somente visual; não recebe eventos de ponteiro nem inicia outro mecanismo de redimensionamento. |

Os SVGs exportados pelo projeto final são preservados como imagens de dados na folha canônica, com coordenadas e opacidades aprovadas. Os valores fracionários permanecem nos tokens CSS sem arredondamento. A validação verifica os tokens originais quando Chromium serializa algumas medidas computadas em pixels inteiros.

A raiz explícita .platinum-ui e o seletor de Bliss Platinum clássico continuam obrigatórios. O tema escuro reutiliza os tokens de superfície escura já existentes e o acento do usuário prevalece sobre o fallback. O módulo compartilhado projeta os sliders sobre o range nativo, oferece abertura/fechamento acessível do volume e preserva Escape, clique externo e foco; a janela hospedeira continua sendo dona do resize. Nenhum app, jogo, Control Strip ou outro consumidor de produção foi migrado.

## Referências históricas

- [Mac OS 8 Human Interface Guidelines](https://macrewind.com/techpubs/mac-os-8-human-interface-guidelines/), especialmente [Chapter 2 — Control Guidelines](https://macrewind.com/techpubs/mac-os-8-human-interface-guidelines/chapter-2-control-guidelines-contents/): referências para famílias e funções de controles; a biblioteca implementa versões web com semântica moderna.
- [Apple Appearance Manager](https://leopard-adc.pepas.com/documentation/macos8/HumanInterfaceToolbox/AppManager/appearancemanager.html): contexto histórico para separar aparência do contrato funcional. A própria documentação identifica a tecnologia como obsoleta para desenvolvimento novo; APIs e limitações antigas não são reproduzidas.
- [Mac OS 9: The Complete Reference (2000), capítulo 5](https://vintageapple.org/macbooks/pdf/Mac_OS_9_The_Complete_Reference_2000.pdf#page=126), incluindo as figuras 5-1 e 5-2 da Appearance Control Panel e as seções do Finder: referência documental complementar para controles, variações, seleções, barras e diálogos. É uma fonte secundária histórica, não uma especificação normativa da biblioteca.

A galeria é o ponto de conferência dos componentes atuais. Os testes da R1 cobrem select/formulário, teclado/dismissal, menus, scroll nativo, setas, arraste, repetição, resize/conteúdo, isolamento e desmontagem. A suíte U.4-P1-R2 acrescenta os tokens de botões, menu, seleção, acento, sliders, volume vertical, scrollbar, handle visual e ausência de vazamento para outros temas; 7/7 testes focados passaram. Capturas comparativas em escala normal e de laboratório ampliada são evidência de Chromium headless, não aceite visual final. Os aplicativos existentes permanecem sem migração.

## U.4-P1-R3 — correções finais e controles de navegação

A R3 aplica os detalhes aprovados nas referências 01–04, sem importar seletores do laboratório nem criar assets externos. O escopo continua opt-in em Bliss Platinum clássico sob .platinum-ui.

- Setas das scrollbars vertical e horizontal recebem borda externa de 1 px em #171717. A aresta comum entre botões e o encontro do canto é desenhado uma vez; face #DDDDDD, highlight #FFFFFF de 1 px e shade #8C8C8C de 1,25 px permanecem ligados aos tokens aprovados. Trilho, thumb, ranhuras, medidas e operação nativa não mudam.
- Checkbox mantém caixa 13 × 13 px e borda de 1 px. A marca SVG tem traço contínuo de 1,75 px dentro de 9,5 × 3,75 px, offset +0,5 / −1 px e caminho curto descendente à esquerda seguido por braço longo ascendente à direita. Mixed é um traço escuro central de 7 × 1,75 px. A caixa mantém face cinza e relevo claro superior/esquerdo e escuro inferior/direito; disabled reduz o contraste com opacidade 0,56. Radio permanece inalterado e nativo.
- A família reutilizável usa .pui-nav-button, .pui-nav-icon, .pui-search-field e .pui-navigation-toolbar. Botões Back/Forward/Home medem 28 × 28 px, têm borda de 1 px, relevo Platinum e ícones SVG mascarados pela cor de acento, com foco, hover, pressão e disabled nativos. O campo retangular tem 27 px, face branca no Light, borda de 1 px e relevo interno; o anel de foco de 2 px usa o acento ativo do sistema. No Dark, campo e tinta usam as superfícies Platinum escuras existentes. Search reutiliza .pui-button-default sem regra visual independente.
- A galeria mostra os quatro estados de checkbox, eixos de scrollbar, toolbar funcional local e amostras enabled/disabled e foco. O histórico demonstrativo vive apenas na página da galeria; nenhuma aplicação, handler de produto, módulo ou bundle foi migrado/alterado.

A suíte focada R3 passou 10/10 em Playwright 1.58.2 / Chromium 145 headless, servidor 4174, rede externa e WebSockets bloqueados. Capturas comparativas estão fora do repositório em /private/tmp/bliss-u4-p1-r3-captures-final/; elas são evidência automatizada, não substituem o aceite visual de DIEV.

**Tabs reutilizáveis (Task E, R3):** `.pui-tablist`, `.pui-tab` e `.pui-tabpanel` usam a geometria trapezoidal com máscara SVG escalável, contorno tokenizado e cantos superiores arredondados; nenhuma borda diagonal é recortada. A aba selecionada usa a mesma superfície do painel e sobrepõe sua borda inferior em 1 px; inativas usam face mais escura, contorno inferior e relevo discreto. Todas têm texto em negrito. Light/Dark alteram os tokens de superfície, sem mudar altura ou silhueta. O contrato ARIA, foco roving e navegação por clique, setas, Home e End permanecem na galeria compartilhada; não há estilo exclusivo de Settings nem adoção em apps.

A validação dirigida da Task E passou 1/1 em Playwright/Chromium headless isolado, porta 4174: máscara/contornos, continuidade do painel, contraste selected/unselected, negrito, foco, clique e teclado em Light/Dark. Capturas dos dois modos ficam fora do repositório; não equivalem a aceite visual final de DIEV.

## U.4-P1-R4 — Navegação e checkbox

Back, Forward e Home usam contorno escuro nos quatro lados, face cinza e relevo interno invertido ao pressionar. As máscaras SVG usam a cor de destaque para a face e um contorno roxo escuro. As setas espelham a geometria, com iluminação mantida no mesmo eixo. Home inclui telhado, chaminé e porta. Disabled reduz o contraste mantendo a silhueta.

O checkbox marcado usa um SVG com traço de 1,75 px e dois braços próximos de 45°, com a ponta junto ao contorno superior direito. O desenho usa uma caixa de pintura de 11,5 × 13 px para conter o traço sem achatá-lo. Os valores históricos de 9,5 × 3,75 px continuam preservados como tokens, mas não delimitam a marca R4. A caixa do checkbox continua em 13 × 13 px com borda de 1 px.

## Aceite visual final U.4-P1

DIEV aprovou a implementação final do Platinum UI Kit, incluindo as abas, os botões Back / Forward / Home, o checkbox, os componentes v1.6, Scrollbars, Resize Handle e Navigation Toolbar. U.4-P1 está encerrada no escopo do kit. Os tokens históricos permanecem documentados acima. Na R4, os botões continuam em 28 × 28 CSS px com contorno completo de 1 CSS px e ícones em 18 × 18 CSS px. O checkmark mantém traço de 1,75 CSS px em caixa de pintura de 11,5 × 13 CSS px e checkbox externo de 13 × 13 CSS px. As abas da Task E têm 26 CSS px de altura quando inativas e 28 CSS px quando selecionadas, com a face selecionada estendida em 1 CSS px sobre a junção com o painel.

A galeria agora também apresenta as nove famílias de Universal Dialogs em uma seção própria. Os controles internos reutilizam as classes públicas do kit. DIEV aprovou integralmente a apresentação Platinum dos diálogos. Bliss98 e Bliss X permanecem pendentes; a aprovação Platinum não encerra a U.4 geral.


## U.5 — Control Strip como consumidor do kit

O Bliss Platinum Control Strip utiliza a camada `.platinum-ui`, os tokens R2 de superfície e relevo e os estados de botão/foco já definidos nesta biblioteca. Seu módulo de volume vertical reaproveita a semântica nativa `input[type=range]`; resize permanece no handler do Control Strip, sem alterar a geometria do Window Manager. Os popovers usam itens e tokens de menu existentes. A faixa é um consumidor do kit e não aumenta o inventário de componentes fundamentais nem migra Settings ou outros aplicativos.

As dimensões e o status de revisão estão registrados em `DESIGN_SYSTEM.md` e `ROADMAP.md`. O Platinum UI Kit foi aprovado e encerrado individualmente por DIEV em DEC-072. A U.4 permanece aberta para os kits Bliss98 e Bliss X/Aqua e sua integração; esta aprovação não declara esses trabalhos concluídos.

## U.4-I-WS1 — WindowShade shell integration

WindowShade é uma ação do shell, não uma nova família do Platinum UI Kit. O Window Manager controla o estado transitório e a capability do shell: janelas convencionais recebem WindowShade; Game Center, jogos com shell próprio, Contacts e iCal conservam minimizar convencional. A apresentação convencional reutiliza o nó de Minimize e o asset original `game-window-minimize.png`. A titlebar recolhida aceita arraste fora dos três controles; handles, bordas e cantos não redimensionam. Restore recupera a geometria e a capacidade de resize. A minimização convencional segue acessível no Platinum por suas rotas existentes, sem Dock. Bliss98 e Bliss X não mudam.

Validação automatizada final em Chromium headless isolado: suíte WS1 8/8, mais dois retestes de compatibilidade 2/2. DIEV aprovou manualmente os seis critérios finais (6/6). O gate global não foi executado; U.4-I-WS1 está encerrada em seu escopo e U.4 permanece aberta.


## U.4-I — Settings Appearance consumer

Na segunda fatia de U.4-I, Appearance usa controles Platinum canônicos: bevel buttons, toggles, checkbox, `.pui-tablist`/`.pui-tab` e `.pui-scrollbox` em `.platinum-ui`. `initSettingsTabs()` chama `BlissPlatinumUIKit.refresh(win)` para ativar a scrollbar do painel depois de inserir as classes do kit. A área Light do Settings reserva #DDDDDD para o exterior e #EEEEEE para painel/aba selecionada; as tabs inativas usam #CCCCCC. A largura natural dos rótulos é preservada; quando a lista excede o espaço, ela rola e o foco de teclado torna as tabs restantes acessíveis. Dark usa os tokens existentes. Cards de tema/wallpaper e o carrossel de miniaturas continuam composições próprias. O markup conserva handlers, preferências e geometria. A validação direta Playwright core/Chromium headless passou 6/6 OS×Light/Dark, incluindo scroll, teclado, preferência/reload e viewport estreita. Naquele checkpoint, a spec formal ainda não havia sido executada; a suíte formal Settings Shell Integration passou posteriormente 6/6 e DIEV concedeu o aceite visual final do Settings 6/6, conforme DEC-103. Os resultados não são somados.

### U.4-I — Visual Lab R2 refinements

The Settings pilot uses a real 2 px `#111` content border, with the former content outline disabled and the existing outer frame shadow unchanged. Its tablist has 12 px top and 6 px side inset. Light uses a `#DDDDDD` tab canvas and `#EEEEEE` panel. One dark 1 px baseline is painted by the tablist and the selected tab covers the seam by 1 px; the former white scroll-region pseudo-element is absent. The same flex/grid structure applies in Light and Dark so the vertical scroll region is constrained to available window space. A short section hides its main scrollbar; the wallpaper strip retains its independent horizontal scroller. No other Platinum consumer was migrated.

Direct Playwright Core checks passed in all three systems and both modes on isolated Chromium at 4174, DPR 1, with external traffic blocked. Captures and pixel measurements are in `/private/tmp/bliss-u4i-r2-validation/runtime/`. `settings-shell-integration.spec.mjs` was updated for R2 but not executed by the formal test runner in this round. Manual visual acceptance remains with DIEV.

### U.4-I — Final pixel-level corrections

The original panel line was the inset bevel from the global `.settings-panel` rule in `index.html`, which also matches the Settings tabpanel. This is a cascade conflict, not inherited shadow. The Settings-specific canonical selector now sets `box-shadow:none` and `border:0`; the outer Platinum frame and the custom vertical scrollbar remain intact. The tablist baseline is a continuous 2 CSS px dark edge outside the selected tab. The selected tab covers both rows at its seam. Direct pixel checks tolerate the subpixel blending at DPR 1 while distinguishing the dark edge from the active face.

Chromium 145.0.7632.6 checks covered three selected tabs in Platinum Light/Dark, the panel's computed border and shadow, and the System panel at scroll top/middle/bottom. Formal `settings-shell-integration.spec.mjs` passed 6/6 across Bliss98, Platinum and Aqua Light/Dark after its pre-existing assertions were reconciled with the transparent 2 px Bliss98 border box and the separate Dark canvas/panel surfaces. DIEV's final Settings visual acceptance is 6/6 across the three systems and both modes, recorded in DEC-103. The global gate was not run; the broader U.4-I integration remains open.

## U.4-I — Settings Sounds consumer

O Settings usa `.pui-range-input` e o aprimorador canônico de range, que fornece `.pui-range-control`, trilho e thumb Platinum. As três faixas de volume mantêm seus labels, percentuais e valores persistidos. System Sounds usa `.pui-button.pui-toggle[aria-pressed]`. A largura de 220 px dos ranges fica escopada ao painel Sounds, sem redefinir a família do kit. A suíte focada `settings-sounds-kit.spec.mjs` passou em Light/Dark, incluindo comparação com a galeria, valores mínimo, intermediário e máximo, teclado, foco e persistência. DIEV concedeu o aceite visual definitivo de Sounds nos três sistemas em Light/Dark; a reprodução de áudio não foi validada auditivamente.

## U.4-I — Control Strip Settings consumer — Visual Lab R3

Size e Opacity usam `.pui-range-input` dentro de `.pui-range-control`, com trilho e thumb pelo aprimorador canônico. A geometria de referência R3 usa rail de 300 CSS px, coluna de labels de 102 px e gap de 12 px, sem offset adicional. O marcador fixo do valor padrão de Size (58%) usa o percurso real do thumb; o marcador de Opacity fica oculto. Ambos os ranges têm ticks verticais de endpoint independentes de 1 × 4 CSS px, posicionados 2 px dos rótulos. Atualizações pelo consumidor continuam sincronizadas ao kit e às preferências. Esta especificação é somente para o painel Settings e não altera o volume vertical do Control Strip ou a aparência geral dos ranges.

`settings-dock-control-strip-kit.spec.mjs` passou 4/4 nos quatro cenários Platinum/Aqua Light/Dark, incluindo dimensões, estados, navegação, persistência e contenção. Capturas e medidas estão em `/private/tmp/bliss-u4-i-dock-control-strip-r3-captures/`. Aceite visual automatizado e aceite final do runtime por DIEV são registros separados; o segundo permanece pendente.


## U.4-I — Settings System & Animations: latched toggle adoption

Fullscreen, Glow, Scanlines, Old CRT, Animations e App open animation usam no Settings o markup canônico `.pui-button.pui-toggle` com `aria-pressed`. Off conserva a face elevada; On usa o relevo afundado da galeria. Uma regra local ao Settings mantém 84 CSS px para evitar mudança de tamanho entre Off/On e rótulos localizados, sem alterar o toggle em outros consumidores. Os setters e preferências existentes continuam como fonte de comportamento. A escolha do sistema e Clock Format são seleções separadas. Validação automatizada focada 6/6 nas seis combinações sistema/modo; DIEV posteriormente concedeu o aceite visual definitivo de System e Animations/Performance, registrado no Roadmap.
