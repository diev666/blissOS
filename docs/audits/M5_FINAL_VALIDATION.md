# BLISS — M.5 Final Validation & Documentation

**Data:** 2026-12-10  
**Estado:** concluída e aprovada por DIEV; M.5.1 16/16 e reconciliação iCloud concluída.  
**Fase seguinte:** Phase B — Aqua Game Window Shell Simulation, aguardando autorização explícita de DIEV.

## Resultado da M.4

DIEV aprovou funcionalmente a M.4. O placar manual original **19/20** foi preservado como dado histórico. O único item inicialmente marcado como falha correspondia a dois avisos de conformidade HTML do Chrome DevTools; não eram exceções JavaScript nem falhas funcionais. Os comportamentos funcionais testados foram aprovados.

O plano M.2 tinha 221 operações `MOVE`, 145 `REMOVE` e uma `REPLACE`. As 221 movimentações foram concluídas; seis pacotes Flash somaram 25 arquivos migrados. Na M.4, 116 arquivos foram removidos (112 artefatos Playwright, três `.DS_Store` e o JPG substituído do Sewer Skater), totalizando **6.059.938 bytes lógicos**. Os outros 30 caminhos `REMOVE`, totalizando **2.591.382 bytes registrados no plano**, já estavam ausentes e foram classificados `ALREADY_REMOVED`; não foram restaurados nem contabilizados como remoções executadas na M.4. O JPG substituído está incluído nos 116 removidos e não é contado novamente como operação separada.

## Comparação M.1 → estado M.5

Os totais do projeto excluem `.git/**` e, para manter comparabilidade com a M.1, excluem os relatórios/inventários de auditoria gerados depois do snapshot. O inventário JSON descreve a lista exata de exclusões. Bytes são tamanhos lógicos, não uma medida de espaço físico liberado pelo provedor de arquivos em nuvem.

| Escopo | M.1 | M.5 | Redução líquida |
| --- | ---: | ---: | ---: |
| Projeto comparável | 442 arquivos / 304.184.653 bytes (304,184653 MB; 290,093091 MiB) | 293 arquivos / 285.805.702 bytes (285,805702 MB; 272,565558 MiB) | 149 arquivos / 18.378.951 bytes (6,0420%) |
| Assets | 311 arquivos / 297.510.621 bytes (297,510621 MB; 283,728238 MiB) | 266 arquivos / 284.778.832 bytes (284,778832 MB; 271,586258 MiB) | 45 arquivos / 12.731.789 bytes (4,2794%) |

O snapshot original da M.5, antes da correção M.5.1, era de 293 arquivos / 285.801.127 bytes no projeto comparável e 266 assets / 284.774.432 bytes. A fotografia pós-M.5.1 acrescenta 4.575 bytes ao projeto comparável e 4.400 bytes ao total de assets, mantendo as contagens e preservando os números históricos da M.5.

Essas reduções são diferenças líquidas entre snapshots. Movimentações físicas não economizam bytes. As reduções comprovadas de conteúdo são apresentadas separadamente:

- M.4 removeu 6.059.938 bytes lógicos no projeto: 249.159 bytes sob `assets/` e 5.810.779 bytes fora dela (5.800.535 bytes de artefatos Playwright e 10.244 bytes do `.DS_Store` na raiz).
- O relatório contemporâneo da M.4 registrou 284.774.348 bytes de assets após a limpeza; o snapshot original da M.5 registrou 284.774.432 bytes (+84 bytes líquidos). Após M.5.1 e o rebuild do bundle, o snapshot atual registra 284.778.832 bytes (+4.400 bytes em relação à M.5 original, correspondentes ao bundle atualizado). Essas diferenças posteriores não alteram o total histórico removido na M.4.
- A reconciliação das linhas do Apêndice A com a tabela histórica M.4 corrigiu um subtotal: os três arquivos removidos dentro de `assets/` somam **249.159 bytes**. O `.DS_Store` de 10.244 bytes na raiz do projeto pertence aos 6.059.938 bytes totais, mas não ao subtotal de assets. A linha M.4 foi corrigida para evitar atribuir esse arquivo à pasta `assets/`.
- A tabela M.4 também tinha um subtotal de contagem inconsistente: foi corrigido de 270 para 269 arquivos antes da limpeza em `assets/`, pois o Apêndice A registra três remoções nesse diretório e o inventário fecha em 266 arquivos depois.
- A consolidação anterior de 12 cópias idênticas de ícones BlissOS em M.3.2.2 R3 economizou **9.917.660 bytes de cópias redundantes**, conforme os hashes e o relatório dessa fase. Não foi feita nova consolidação na M.5.
- Os 30 itens `ALREADY_REMOVED` (2.591.382 bytes segundo o plano) são ausências anteriores à execução da M.4. Foram mantidos como categoria histórica independente, não como economia da M.4.
- A reconciliação dos seis pacotes Flash registra 24/25 arquivos ainda presentes; o JPG do Sewer Skater ausente é a substituição `REPLACE` aprovada e removida na M.4, não uma falha de integridade.
- Os manifests de música foram enriquecidos na M.3.3. Código, bundle, documentação e assets novos ou alterados também afetam a diferença líquida. Por isso a diferença entre snapshots não é apresentada como soma bruta de economia física.

Os **cinco grupos atuais** de hashes duplicados dentro de `assets/` foram preservados: dois manifests com endpoints de fallback distintos; os dois SWFs do Sewer Skater, incluindo a cópia interna da estrutura do pacote; o grupo Bliss98 `computer/settings/system`; o grupo BlissOS `computer/settings`; e o par BlissOS `poetry2/txt`. São seis cópias excedentes (501.625 bytes teóricos), mas os nomes ou consumidores possuem significado separado. Hash igual, sozinho, não autoriza remoção. O snapshot atual contém o inventário dos grupos, caminhos, tamanhos e SHA-256.

### Arquivos adicionados e reconciliações

Os 221 `MOVE` do M.2 e os 25 arquivos Flash do M.3.5 são movimentações, não novos bytes de conteúdo. O relatório final lista os arquivos que não existiam no snapshot M.1 e separa código/documentação de assets. As reconciliações documentadas são:

- **M.3.2.2 R3:** quatro realocações manuais aprovadas (`minesweeper.png`, `mine.png`, `red-flag.svg` e `minesaqua.png`) e 12 cópias BlissOS redundantes removidas manualmente, com destinos canônicos registrados em `assets/shared/icons/` ou `assets/themes/aqua/icons/`.
- **M.3.3:** os manifests `assets/media/audio/tracks.json` e `assets/media/music/manifest.json` foram intencionalmente enriquecidos; ambos continuam JSON válido, equivalentes e apontando às cinco faixas presentes.
- **M.4:** 30 ausências preexistentes ficam `ALREADY_REMOVED`; nenhuma foi restaurada. O JPG do Sewer Skater foi removido conforme `REPLACE`, após confirmação do PNG canônico.
- Não foram identificadas divergências novas não explicadas nem diretórios antigos com conteúdo remanescente. O inventário final distingue origem histórica, destino atual, caminhos antigos esperados ausentes, itens removidos na M.4 e itens `ALREADY_REMOVED`.

## Estrutura de diretórios e higiene

A árvore aprovada está presente em `assets/apps/`, `assets/themes/`, `assets/shared/`, `assets/branding/`, `assets/media/`, `assets/games/` e `assets/js/`. Os assets de cada aplicativo, tema, jogo e runtime permanecem em seus diretórios canônicos; os pacotes internos de DOOM, Ruffle e Flash foram preservados. Os diretórios antigos autorizados para remoção na M.4 estavam ausentes ou vazios; nenhum arquivo foi removido ou movido na M.5. O diretório vazio `assets/js/game-modules/` foi preservado como parte da estrutura canônica.

Foi criado `docs/ASSET_GUIDELINES.md` como referência oficial para ownership, nomenclatura, deduplicação semântica, dependências/runtime, adição e remoção segura de assets e higiene de desenvolvimento. `AGENTS.md` agora exige consulta a esse guia antes de mudanças em assets, reforçando SSOT, DRY e Non-Regression sem duplicar o conteúdo do guia. O `.gitignore` mantém as regras existentes e ignora `.DS_Store`, capturas locais do Playwright e bytecode Python gerado em `__pycache__`.

## Correções HTML e inspeção estática de formulários

Foram adicionados somente os atributos pedidos, sem alterar eventos ou lógica de pesquisa:

- `assets/js/modules/10-ical.js`, `renderICalApp()`: `name="ical-search"` em `input[data-ical-search]`.
- `assets/js/modules/09-contacts.js`, `renderContactBookContent()`: `name="contacts-search"` em `input[data-contact-search]`.

A varredura estática de `index.html` e dos módulos de fonte não identificou outro campo BLISS sem `id` **e** sem `name`, exceto os 13 campos abaixo, que foram documentados e permaneceram inalterados por não pertencerem ao escopo das duas correções:

| Arquivo e linha na varredura | Campo |
| --- | --- |
| `assets/js/modules/02-games-and-ui.js:170` | `input[type=range][data-game-audio-slider]` |
| `assets/js/modules/02-games-and-ui.js:10851` | `textarea[data-txt-editor]` |
| `assets/js/modules/04-app-content.js:1512` | checkbox `[data-toggle-blissos-darkmode]` |
| `assets/js/modules/04-app-content.js:1616` | checkbox `[data-dock-toggle=magnification]` |
| `assets/js/modules/04-app-content.js:1620` | range `[data-dock-slider=magnification]` |
| `assets/js/modules/04-app-content.js:1642` | checkbox `[data-dock-toggle=autohide]` |
| `assets/js/modules/04-app-content.js:1662` | range `[data-sound-slider=master]` |
| `assets/js/modules/04-app-content.js:1669` | range `[data-sound-slider=music]` |
| `assets/js/modules/04-app-content.js:1676` | range `[data-sound-slider=system]` |
| `assets/js/modules/10-ical.js:164` | checkbox `[data-reminder-toggle]` |
| `assets/js/modules/10-ical.js:240` | checkbox `[data-calendar-visible]` |
| `assets/js/modules/10-ical.js:240` | input color `[data-calendar-color]` |
| `assets/js/modules/10-ical.js:241` | select `[data-calendar-default]` |

Esses atributos `data-*` participam da integração atual; esta anotação não declara que os campos devam receber `id` ou `name` futuramente. Formulários internos de runtimes de terceiros não foram alterados.

## Verificações estáticas

- Game Registry: `node scripts/check-game-registry-assets.mjs` — aprovado, 12 jogos, 35 referências locais e os dois dicionários de tradução.
- Resolução semântica de ícones: as funções atuais de produção foram executadas em harness Node isolado, sem DOM/browser, para 12 jogos × quatro perfis (Bliss98, BlissOS, Bliss Aqua e BlissOS com submodo Aqua): **48/48 caminhos existentes e semanticamente corretos**. Minesweeper resolve para o ícone clássico compartilhado em Bliss98/BlissOS e para `assets/themes/aqua/icons/minesaqua.png` nos perfis Aqua. O harness source-driven está documentado no resultado da auditoria; não duplica a lógica do resolver no código do produto.
- Pacotes Flash, registro, referências locais, manifests, wallpapers, sons do sistema, assets de iCal/Contacts e resolução dos caminhos atuais foram conferidos estaticamente. Os dois manifests têm cinco arquivos de áudio cada, e todas as referências correspondentes existem. Dependências relativas dentro de runtimes binários não são integralmente comprováveis por busca textual.
- Sintaxe dos 10 módulos JavaScript em `order.json` e do bundle: aprovada com `node --check`.
- Bundle recompilado com `node scripts/build-js-bundle.mjs`; cache em `index.html`: `20261210-m5-final-validation-r1`.
- `git diff --check`: aprovado. O script de catálogo não faz requisições de rede.
- Inventário final SHA-256: todos os 266 arquivos físicos de `assets/` estão registrados em `ASSET_INVENTORY_FINAL.json`, junto de tamanhos, classificações, referências estáticas, dependências possíveis, duplicatas, rollups e status/path checks para as migrações e remoções documentadas.

### Validação de navegador e limites

Não houve validação visual ou funcional de navegador pelo agente. A tentativa headless isolada anterior não produziu um resultado verificável; Playwright/Puppeteer não estavam disponíveis e o servidor Python de DIEV na porta 4173 não foi acessado nem interrompido. Essa limitação não substitui a validação manual: DIEV aprovou posteriormente os 16 testes funcionais da M.5.1, registrados abaixo.

## M.5.1 — Correção funcional da busca de Contacts

### Histórico e causa raiz

A validação manual original da M.5 permanece registrada como **6/7**: a pesquisa do Contacts falhou; iCal abriu e pesquisou normalmente; os dois avisos HTML desapareceram; não houve exceções JavaScript nem 404. O teste “Yasmin” atualizava o contador para um resultado, mas mantinha outras linhas visíveis e a ficha/seleção em DIEV.

A causa foi confirmada em duas partes, ambas anteriores à M.5. A regra `#win_contact .contact-book-row` define `display:flex`, mas não havia regra de autor para o atributo `hidden`; assim, o estilo da linha anulava a ocultação padrão do navegador. Além disso, `updateContactBookFilter()` só alternava `hidden` e atualizava o contador, sem sincronizar `selectedId`, estado ARIA ou a ficha. A comparação com a versão anterior mostra que a M.5 acrescentou apenas `name="contacts-search"`; não introduziu essa lógica nem os defeitos.

### Correção aplicada

- `getContactBookFilteredContacts()` agora produz a coleção única considerando busca parcial sem diferenciar maiúsculas/minúsculas, espaços externos e o grupo ativo (`All Contacts` ou `Favorites`). A lista visível e o contador derivam dessa coleção; `data-search` redundante foi removido.
- Uma regra CSS explícita oculta `.contact-book-row[hidden]`, inclusive com os estilos de linha ativos.
- A seleção atual é preservada quando pertence aos resultados; caso contrário, passa ao primeiro resultado. Sem resultados, a seleção é limpa e a ficha não mantém ações de edição/exclusão para um contato fora do filtro. Ficha, classes selecionadas e `aria-selected` acompanham a seleção.
- Os rótulos do contador usam singular/plural traduzido (`0 contacts`, `1 contact`, `2 contacts`; equivalentes em português). Busca e filtragem não gravam alterações nos dados persistidos.
- A digitação não reconstrói a janela nem o campo de busca; somente o painel de detalhes é atualizado quando seu conteúdo precisa mudar, preservando o elemento do campo e seu cursor.

### Verificação e estado

O módulo e o bundle passaram a verificação de sintaxe; o bundle foi recompilado, o cache mudou para `20261210-m5-1-contacts-search-fix-r1`, e o verificador do Game Registry e `git diff --check` passaram. A tentativa de automação com Chrome headless não produziu resultado verificável e não foi contada como teste funcional. DIEV aprovou depois **16/16 testes manuais**: pesquisa do Contacts 6/6, seleção/comportamento 6/6 e non-regression 4/4, sem falha funcional, regressão visual, exceção JavaScript ou 404. A M.5.1 está aprovada; o resultado histórico original de 6/7 da M.5 permanece preservado, com a falha resolvida pela M.5.1.

Arquivos de implementação alterados: `assets/js/modules/09-contacts.js`, `assets/js/bliss98.bundle.js` e `index.html` (regra para `[hidden]` e versão de cache). Este relatório e `docs/audits/ASSET_INVENTORY_FINAL.json` registram a correção e a fotografia atual.

## Snapshot e reconciliação do iCloud

`ASSET_INVENTORY_FINAL.json`, capturado após a implementação M.5.1 e antes da reativação manual do iCloud, foi usado como baseline sem alteração. Foram feitas duas leituras somente de leitura, separadas por mais de 30 segundos; a segunda terminou em 2026-12-10 12:23:16 UTC. Ambas confirmaram:

- **266/266 assets** legíveis, com tamanho e SHA-256 idênticos ao snapshot; nenhum arquivo esperado estava indisponível localmente.
- Os quatro hashes de referência de `09-contacts.js`, `10-ical.js`, bundle e `index.html` conferem; o identificador de cache é `20261210-m5-1-contacts-search-fix-r1`.
- Nenhum dos **396 caminhos legados esperados ausentes** reapareceu; nenhum dos **116 itens removidos na M.4** nem dos **30 itens `ALREADY_REMOVED`** reapareceu.
- Nenhum arquivo de conflito do iCloud, asset extra/ausente, diretório inesperado na árvore `assets/` ou grupo de duplicatas diferente do snapshot foi encontrado.
- `HEAD` e branch permanecem `cef352a30597454aaa8f228b71ba620d66a73741` (`main`); as **664 entradas** do estado Git são idênticas às registradas no snapshot.

Os 266 arquivos apresentam atributo Windows `ReparsePoint` associado à árvore do iCloud; a leitura de conteúdo e os hashes foram bem-sucedidos em todos. Nenhum tinha atributo `Offline`, `RecallOnDataAccess` ou `RecallOnOpen`, e não havia stubs `.icloud`. Não foram encontrados processos com nome iCloud/cloudfiles; a consulta ao Service Control Manager foi negada pelo ambiente. Portanto, não há evidência de alterações tardias ou conteúdo não sincronizado durante as duas leituras, mas o estado interno do serviço iCloud não pôde ser consultado diretamente.

`AGENTS.md` e `docs/ASSET_GUIDELINES.md` existem e seus hashes correspondem ao baseline M.5.1. O snapshot M.1, plano M.2, relatórios de migração, DEC-034 e TD-001–TD-004 foram preservados. O snapshot M.5.1 não foi reescrito para refletir as aprovações documentadas após a reconciliação. Nenhuma cópia externa `A:\bliss98` foi alterada.

Verificações finais: Game Registry **12 jogos / 35 referências locais / dois dicionários** aprovado; matriz semântica source-driven de ícones **48/48** nos quatro estados temáticos; dois manifests de mídia válidos, equivalentes, com **5/5 arquivos** presentes; sintaxe de **10 módulos e do bundle (11/11)** aprovada; correção HTTP Range em `scripts/serve-local.py` e Contacts Search preservadas. Não foi necessário recompilar o bundle. Essas verificações são estáticas/source-driven; não foi executado teste de navegador nesta reconciliação.

## Documentos e status

- Atualizados: `docs/ROADMAP.md` e o status/nota histórica em `docs/audits/M4_CLEANUP.md`.
- Criados: `docs/ASSET_GUIDELINES.md`, `docs/audits/ASSET_INVENTORY_FINAL.json` e este relatório.
- Atualizado: `AGENTS.md` com referência objetiva ao guia de assets.
- Preservados: snapshot M.1, plano M.2, arquivos de technical debt TD-001–TD-004 e relatórios de migração anteriores.
- M.1, M.2, M.3, M.4, M.5, M.5.1 e a reconciliação do iCloud estão concluídas e aprovadas. A manutenção está oficialmente encerrada. A próxima etapa é Phase B — Aqua Game Window Shell Simulation, aguardando autorização explícita de DIEV.
