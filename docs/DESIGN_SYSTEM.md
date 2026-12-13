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

A Titlebar Chrome Variant é a classe pública `aqua-ui-titlebar-chrome`, disponível na biblioteca canônica para controles metálicos inseridos em titlebars Aqua. É opt-in; controles de conteúdo mantêm o acabamento aprovado normal. B.5 reutiliza a biblioteca somente no Game Window Shell; outras aplicações não foram migradas. Contrato e valores do kit ficam em [AQUA_UI_KIT.md](AQUA_UI_KIT.md); histórico da B.5 em [B5_IMPLEMENTATION.md](audits/B5_IMPLEMENTATION.md). A adoção integral não ocorreu; o planejamento da Phase U está previsto após as fases 08–10 e sua implementação não está autorizada. Progresso em [ROADMAP.md](ROADMAP.md).

### D.1 — Game Window Shell Platinum v1.5

Escopo aprovado por DIEV para as janelas independentes de jogos em BlissOS Platinum, nos modos Light e Dark. A folha canônica é `assets/themes/blissos/css/platinum-game-window.css`. A moldura sem rodapé tem topo de 1 px, laterais e base de 3,5 px e contorno preto interno de 1 px. A titlebar tem 22 px. O título sólido e central tem 12 px e peso 600. As listras de 1,5 px começam 4 px após o botão Fechar, cujo inset é 3,5 px. Os botões são quadrados de 16 px. O grupo direito usa o recuo da borda interna do conteúdo, calculado como `max(0px, 3.5px - 1px)`.

Os PNGs originais verificados contra o manifesto v1.5 ficam em `assets/themes/blissos/icons/game-window-{close,minimize,maximize}.png`. A folha de referência do simulador serviu para extrair acabamento e fórmulas. Os seletores de produção usam o markup do Window Manager e dos runtimes. O fullscreen nativo e as janelas mobile de tela inteira preservam a apresentação existente.

**Regra BlissOS — ordem dos comandos:** barras de ações e grupos de botões começam à esquerda e seguem para a direita, sem espaçamento elástico entre os grupos. Os controles de janela na titlebar mantêm as posições próprias do chrome Platinum aprovado. A D.1 aplica a regra nas barras das janelas de jogos; não muda o Aqua nem migra os aplicativos comuns.

**Painéis compactos — contrato e evidência:** Snake e Minesweeper abrem compactos conforme tabuleiro; Minesweeper ajusta a grade à área disponível inclusive em Expert, Snake preserva tabuleiro quadrado. A orientação final registrada por DIEV deixa ambos sem barras nos três sistemas. **APPROVED:** painel cinza Platinum do Minesweeper sem feltro. Bliss98 e Aqua usam painéis próprios, mas o acabamento/material exato não está comprovado neste registro. O acabamento de madeira do Snake e a descrição anterior de controles em barras pertencem a estados intermediários; não tratá-los como contrato final. CSS atual é implementação e não substitui aceite visual. Ver progresso e validações em [ROADMAP.md](ROADMAP.md); a aprovação final visual específica dos painéis Aqua/Bliss98 permanece **UNVERIFIED** sem evidência recuperável.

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
