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

Os nomes visíveis permanecem BlissOS, Bliss98, Bliss Platinum e Bliss X; os IDs existentes não mudam. `BLISS_IDENTITY_ASSETS` e `resolveBlissIdentityAsset()` em `assets/js/modules/03-i18n-and-theme.js` são a referência de código para os assets de identidade; não duplicar caminhos em novos consumidores.

| Superfície | Asset efetivo | Regra / estado |
| --- | --- | --- |
| Favicon do site | `assets/branding/favicons/bliss favicon.png` | Universal; atualizado pelo branding central. |
| Menu do sistema Bliss98 e Bliss Platinum | `assets/shared/icons/bliss98 and Platinum Logo.png` | Marca rainbow pixelada compartilhada; o botão Start Bliss98 usa a mesma identidade. |
| Menu do sistema Bliss X — Light | `assets/themes/aqua/icons/Bliss X top menu bar icon.png` | Acompanhado pelo modo efetivo Bliss X. |
| Menu do sistema Bliss X — Dark | `assets/themes/aqua/icons/Bliss X rainbow logo.png` | Troca automática; sem filtro ou alteração da arte. |
| Application Menu quando Desktop/Seeker ativo | `assets/themes/blissos/icons/seeker e blissOS application menu icon.png` | Ícone clássico do Seeker; outro app usa o ícone canônico e título localizado do registry. |
| Variantes Bliss X preservadas | `assets/themes/aqua/icons/Bliss X Logo.png`; `assets/themes/aqua/icons/bliss X metallic logo.png` | Mantidas no mapa central para superfícies futuras; não atribuídas ao menu atual. |

DIEV aprovou o favicon, as marcas Bliss98 e Platinum, a identidade Bliss X em Light e Dark e os 11 critérios da System Identity & Menu Bar. A U.2 foi encerrada após a correção da seleção Platinum, que cobre a borda superior da barra sem alterar a borda inferior, e a confirmação de que os elementos permanecem centralizados verticalmente. Consulte o [Platinum UI Kit](PLATINUM_UI_KIT.md#u2--system-menu-bar) para os valores e estados implementados.

## 3. Aqua UI Kit universal

O Aqua UI Kit, implementado na B.3 a partir dos 46 componentes aprovados do Visual Lab v2.1, é a fonte reutilizável de controles genéricos da apresentação Aqua do Bliss X. Consultar [AQUA_UI_KIT.md](AQUA_UI_KIT.md) para as classes públicas `aqua-ui-*`, estruturas, estados, modos Light/Dark, API e galeria. Seus estilos são limitados a `body[data-theme="blissos"][data-blissos-style="aqua"]`. O nome, arquivo e API atuais permanecem Aqua UI Kit nesta etapa; a Phase U planeja sua função futura como X Kit, sem renomeação agora.

O kit disponibiliza controles para adoção futura. Não substitua automaticamente Game Center, iCal, Contacts, Media Player, Dock, Seeker ou Settings: preserve madeira, feltro, couro, papel, texturas e outros materiais específicos até uma fase de integração autorizada. Os valores visuais do kit vêm do CSS exportado aprovado; não os aproximar nem reconstruir dos objetos de modo.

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
- Ícones exclusivos por tema: `assets/themes/{bliss98,blissos,aqua}/icons/`; cópias idênticas compartilhadas: `assets/shared/icons/`. A textura do Launchpad Aqua fica em `assets/themes/aqua/textures/`; os trays do Dock BlissOS ficam em `assets/themes/blissos/dock/`.

Preservar a grafia e a caixa dos novos caminhos; as migrações M.3.1 e M.3.2 atualizaram referências sem alterar o conteúdo dos assets. Os resolvers de tema mantêm compatibilidade com paths antigos que ainda possam existir em dados de runtime.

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

**Universal Dialogs — apresentação Platinum:** superfície cinza por modo, contorno de 1 CSS px, relevo interno claro superior/esquerdo e escuro inferior/direito e sombra rígida de 2 CSS px. O cartão compacto tem largura de até 380 CSS px e reserva 12 CSS px nas bordas da viewport. Usa os botões, Default Button, campo e progress do kit. O piloto usa o ícone de alerta compartilhado. DIEV aprovou integralmente essa apresentação em Light/Dark, sem ajustes adicionais. O aceite cobre apenas Platinum; Bliss98 e Bliss X permanecem pendentes.

### D.2 — Janelas de jogos do Bliss98

Visual Lab v1.0 e JSON aprovados por DIEV (base `d10f71e`). Nas janelas independentes de jogos do Bliss98 desktop: moldura reta de 2 px, titlebar de 21 px e 2 px entre Minimizar, Maximizar/Restaurar e Fechar. A janela ativa mantém a cor do título da preferência Bliss98; na janela inativa o título fica branco sobre o degradê cinza: Light `#656a73 → #969da4`, Dark `#444a54 → #737c86`. Sem menu genérico nem rodapé de janela. Ações dos jogos ficam à esquerda na ordem já existente, com os mesmos nós e handlers. Não altera tabuleiro, canvas, runtime, menu próprio dos jogos, Game Center, outros apps, Aqua, Platinum ou o fullscreen nativo.

### Desktop — seleção e organização por tema

**APPROVED:** organização funcional por ordem estável e posições manuais preservadas por tema. Os gaps registrados para a grade do Desktop são 4×3 px Bliss98, 8×4 px Platinum e 6×2 px Aqua. Os passos de célula relatados pela auditoria de espaçamento são 106×101, 104×100 e 102×94 px, respectivamente; não são valores publicados no ROADMAP nem dimensões universais dos ícones. São medidas do tile/layout e devem ser tratadas como observação contextual, não como novo parâmetro aprovado ou evidência de aprovação estética integral. Mudanças de viewport reprojetam sem gravar coordenadas temporárias. A autorização específica para implementar o lote funcional sem Visual Lab não revoga o Simulation Method.

**APPROVED:** seleção Bliss98 com arte azul escurecida, rótulo branco sobre azul-marinho e pontilhado claro rente ao rótulo, sem contorno de célula. **IMPLEMENTED, visual approval unverified:** seleção Platinum e Aqua têm regras específicas no CSS; a auditoria não localizou aceite visual integral explícito desses acabamentos. Não apresentar o código como aprovação estética.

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
