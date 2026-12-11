# BLISS — M.4 Safe Cleanup

**Data:** 2026-12-10  
**Estado:** aprovada funcionalmente por DIEV. A revisão manual original foi 19/20; o último item é reclassificado em M.5 como aviso de conformidade HTML, não uma exceção JavaScript nem falha funcional.  
**Plano de referência:** `BLISS-M2-MIGRATION-PLAN.json`, em `Downloads`.

## Resultado

A M.3 foi registrada como aprovada por DIEV. A limpeza removeu somente 112 artefatos temporários do Playwright, três `.DS_Store` ainda presentes e o JPG substituído do Sewer Skater. Os 30 caminhos `REMOVE` restantes já estavam ausentes antes da M.4; não foram restaurados. Não houve remoção de código, assets ativos, saves, preferências ou dados persistentes.

| Escopo | Antes da limpeza | Depois | Bytes lógicos removidos |
| --- | ---: | ---: | ---: |
| Artefatos `.playwright-cli` | 112 arquivos / 5.800.535 bytes | 0 / 0 | 5.800.535 |
| `.DS_Store` na raiz do projeto | 1 arquivo / 10.244 bytes | 0 / 0 | 10.244 |
| Assets sob `assets/` | 269 arquivos / 285.023.507 bytes | 266 / 284.774.348 | 249.159 |
| Conjunto total removido nesta M.4 | 116 arquivos / 6.059.938 bytes | 0 / 0 | 6.059.938 |

O subtotal anterior de 270 arquivos antes da limpeza foi corrigido para 269: o Apêndice A registra três arquivos removidos dentro de `assets/` (dois `.DS_Store` e o JPG do Sewer Skater), totalizando 249.159 bytes; 269 → 266 fecha com o inventário físico. A decomposição completa é 112 artefatos Playwright + um `.DS_Store` na raiz + três arquivos sob `assets/` = 116 arquivos.

Os bytes são tamanhos lógicos dos arquivos. O diretório de trabalho usa reparse points do provedor Cloud Files, portanto não foi possível medir quanto espaço físico do dispositivo foi efetivamente liberado. O relatório diferencia a remoção lógica da eventual economia física.

## Backup e sincronização

- O backup informado por DIEV existe em `A:\bliss98` (3.102 arquivos, 943.340.534 bytes na inspeção).
- As 112 capturas/logs, três `.DS_Store` e o JPG do Sewer Skater tiveram cópias de backup com tamanho e SHA-256 iguais antes da remoção: **116/116 correspondentes**. O JPG está no backup em seu caminho anterior, `assets/flashgames/sewer-skater/skatesewer.jpg`.
- A cópia não é um snapshot integral do estado atual do projeto: os hashes de amostra de `index.html`, `assets/js/modules/01-core.js` e `docs/ROADMAP.md` diferem, e o relatório M3.5 ainda não existe nela. O backup foi usado somente para confirmar a recuperação dos arquivos removidos. A consulta ao tipo físico do volume foi negada pelo ambiente; o relatório não infere se o dispositivo é removível.
- Nenhum processo cliente com nome iCloud/CloudDrive/bird/FileProvider foi observado nas verificações. O piloto de cinco arquivos e os quatro lotes seguintes permaneceram ausentes após a checagem de estabilidade; nenhum arquivo removido reapareceu.

## Inventário completo das remoções

Os 112 artefatos foram removidos em um piloto de cinco e quatro lotes de 27, 27, 27 e 26 arquivos. Cada alvo foi conferido por tamanho e SHA-256 contra o plano e o backup antes da exclusão, e verificado como ausente após o lote. Os três `.DS_Store` e o JPG foram processados em um lote separado, com a mesma conferência.

Lista completa no Apêndice A.

## Caminhos já ausentes — `ALREADY_REMOVED`

Os 30 caminhos seguintes já estavam ausentes antes da M.4. A busca por nome em `assets/`, a inspeção dos destinos canônicos e a busca estática no código ativo não encontraram cópias equivalentes nem referências consumidoras. A proveniência da ausência não pode ser provada; seguindo a informação de DIEV, foram registrados como provável limpeza manual anterior. Nenhum foi restaurado e nenhum desses bytes foi contado como espaço recuperado nesta etapa.

Os 30 registros completos aparecem no Apêndice B.

### Separação dos grupos já ausentes

- **9 `.DS_Store`:** metadados de diretórios antigos; sem consumidor no código atual. Três outros `.DS_Store` em caminhos de limpeza explícitos ainda existiam e foram removidos nesta etapa.
- **13 imagens de jogos não registrados:** sem referência no Game Registry, nos módulos ativos ou nos caminhos atuais de assets.
- **8 assets legados selecionados:** sete imagens antigas de Dock/login e `assets/audio/boot.mp3`. Não há referência ativa aos caminhos antigos; o boot atual usa `boot-quieter.mp3`.

## Substituição do ícone Sewer Skater

O plano M.2 classificava `assets/flashgames/sewer-skater/skatesewer.jpg` como `REPLACE` pelo PNG. Após a migração M.3.5, o JPG estava em `assets/games/flashgames/sewer-skater/skatesewer.jpg` (224.575 bytes; SHA-256 `3bece53d1e523f8ff697684392b3dd4193c4bf49cedf4fe8ad78f2ac897edf57`). O Game Registry e todos os consumidores ativos usam `assets/games/flashgames/sewer-skater/skatesewer.png` (1.237.487 bytes). A busca literal no código, manifesto e nos dois SWFs não encontrou dependência do JPG. O JPG foi removido; o PNG e os dois SWFs idênticos de 197.286 bytes foram preservados.

## Auditoria de duplicatas

A auditoria física atual encontrou cinco grupos de SHA-256 repetido em `assets/`, com 11 arquivos e seis cópias excedentes (501.625 bytes teóricos). A igualdade binária, por si só, não prova equivalência semântica; nenhuma cópia adicional foi removida.

| Grupo | Arquivos idênticos | SHA-256 | Uso / razão para preservar | Estado |
| --- | --- | --- | --- | --- |
| Manifestos de música | `assets/media/audio/tracks.json`; `assets/media/music/manifest.json` | `74e644ad25c9be963c4dce97e959e973853bbbc5038dc2d553a15ff3b68b47ad` | URLs/ordem de fallback distintas consumidas pelo Media Player | `REVIEW_REQUIRED` |
| SWFs Sewer Skater | `assets/games/flashgames/sewer-skater/sewer-skater.swf`; `assets/games/flashgames/sewer-skater/content/cdn.digitalcity.com/_media/kol/sewerskater.swf` | `b55f5979ec785c32e39944adee5d06838cc15ca52f776647ee12865687f0a4f7` | O primeiro é o payload do registro; a cópia interna preserva a estrutura relativa original do pacote | `REVIEW_REQUIRED`; preservados |
| Ícones BlissOS | `assets/themes/blissos/icons/poetry2.png`; `assets/themes/blissos/icons/txt.png` | `83648c06b1da723005d4a20fc275945aa39c073dce93c7697d8ff443331ef770` | Nomes e consumidores diferentes, apesar dos pixels idênticos | `REVIEW_REQUIRED` |
| Ícones Bliss98 | `assets/themes/bliss98/icons/computer.png`; `assets/themes/bliss98/icons/settings.png`; `assets/themes/bliss98/icons/system.png` | `d52b7ae9b6c3b8319154f3659dd5ba62c853797c60f25cc186a88d4c1131f862` | Nomes e consumidores temáticos distintos | `REVIEW_REQUIRED` |
| Ícones BlissOS | `assets/themes/blissos/icons/computer.png`; `assets/themes/blissos/icons/settings.png` | `ec876d54d371212879462529c280d87681c2d487462fd7a7f042dcbe4d8865d1` | Nomes e consumidores temáticos distintos | `REVIEW_REQUIRED` |

As 12 cópias BlissOS consolidadas manualmente em caminhos compartilhados na M.3.2.2 R3 e as quatro realocações canônicas dessa revisão permanecem documentadas em `M3.2_MIGRATION.md`; não foram refeitas nesta etapa. Os pares remanescentes aguardam eventual aprovação e análise semântica específica.

Os consumidores ativos explicam a preservação: `poetry2.png` aparece nos cartões de poemas, enquanto `txt.png` é usado por arquivos de texto; `computer.png` atende abas Geral/Seeker, `settings.png` representa o aplicativo Settings e `system.png` a aba System. No BlissOS, os nomes Computer e Settings continuam sendo resolvidos separadamente, embora os bytes coincidam. Os dois manifestos de música são URLs distintas da lista primária/fallback do Media Player. As referências antigas em `assets/js/modules/_old/06-shell-and-windowing 2.js` permanecem em código reservado à Phase 13 e fora da ordem de build; esse código legado foi preservado conforme solicitado.

## Diretórios, `.gitignore` e organização

- Todos os diretórios antigos de assets listados na seção 9 do prompt M.4 já estavam ausentes; nenhum foi recriado ou removido em lote.
- Após remover os arquivos autorizados, `.playwright-cli` ficou vazio. A pasta foi removida sem recursão. `assets/js/game-modules` continua vazio e foi preservado por não ser um dos diretórios antigos autorizados e poder pertencer à estrutura de desenvolvimento.
- Foi criado `.gitignore` com regras específicas para `**/.DS_Store` e `/.playwright-cli/`. Nenhuma regra existente foi substituída; o arquivo não existia antes.
- A estrutura canônica de assets continua organizada sob `assets/apps`, `branding`, `games`, `js`, `media`, `shared` e `themes`.

## Verificações e limitações

- `node scripts/check-game-registry-assets.mjs`: aprovado — 12 jogos, 35 referências locais e os dois dicionários.
- `node --check` nos 10 módulos-fonte JavaScript: aprovado.
- Plano M.2: 191 destinos com tamanho/hash original, 28 caminhos de ícone substituídos por caminhos canônicos exatos após consolidações manuais documentadas, e dois manifestos intencionalmente atualizados na M.3.3; os 221 MOVEs foram reconciliados sem divergência não explicada.
- M.3.5: 24 dos 25 destinos continuam com tamanho/hash registrados; o único destino ausente é o JPG aprovado para remoção nesta M.4. O PNG canônico e os dois SWFs foram conferidos após a limpeza.
- Os dois manifestos de áudio são JSON válido; cada um lista cinco faixas e os cinco arquivos FLAC correspondentes existem.
- Busca estática de caminhos/names removidos: nenhum consumidor ativo encontrado. A matriz semântica dos ícones permanece a verificação source-driven **48/48** já registrada em M3.2 R3; não houve alteração de resolvedores ou ícones.
- `git diff --check`: executado após a atualização deste relatório e do roadmap. O snapshot M.1, o plano M.2 e `docs/TECHNICAL_DEBT.md` foram preservados; TD-001 a TD-004 não foram alterados.
- Nenhum bundle foi recompilado nem cache atualizado: não houve mudança em código ou referência ativa. Não foram feitos testes visuais/funcionais de navegador; a validação manual de M.4 continua pendente. Não foram feitos commits ou pushes.

## Próximo passo

M.4 foi aprovada funcionalmente por DIEV. O registro histórico 19/20 permanece preservado; M.5 reclassifica seu último item como avisos de conformidade HTML do Chrome DevTools, sem exceções JavaScript nem falhas funcionais. As observações de que M.4 não recompilou o bundle e aguardava validação manual descrevem o encerramento original de M.4; a aprovação posterior foi informada por DIEV e está consolidada no relatório M.5. A Phase B permanece pausada até a validação manual e a reconciliação do iCloud da M.5, além de nova instrução de DIEV.
## Apêndice A — Inventário completo das 116 remoções

| Caminho removido | Bytes | SHA-256 | Classificação / motivo |
| --- | ---: | --- | --- |
| `.playwright-cli/console-2026-02-17T15-10-10-713Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T15-11-12-592Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T15-16-29-053Z.log` | 264 | a83bd2e761b0e734140109557711346034e4f3310ba751f404007b2135d1daa1 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T15-16-44-544Z.log` | 282 | f40c6aeb3eb438dce6ea2e4aaf747b5141d9c87a5f2e8792328f8d8b901ff765 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T15-19-49-726Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T15-30-15-978Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T16-02-31-450Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T16-59-45-969Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T17-03-57-389Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T17-07-22-320Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/console-2026-02-17T17-07-22-368Z.log` | 44 | 964fab6ababb5383ffb9e9556ae5512afb6b72b1fc0f32619a2565c01a2c6e09 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/element-2026-02-14T20-06-56-029Z.png` | 53864 | 6d5dda17a45e6b6e86f1c7db4ddab7666e98f7002b384f9ca49c88f050197060 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/element-2026-02-14T20-07-00-057Z.png` | 51659 | 2502dfcca24f1fc70b75f53b062c5b058235a293089aceda1803325bfda2da07 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/element-2026-02-14T20-07-05-953Z.png` | 42365 | c65d47e4b36c2a8d2fa638d0a4182e69edaafc4297fc0bce07d21ce313e74142 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/element-2026-02-14T20-07-09-621Z.png` | 42979 | bd8f364719b005277b9b35145950c10fd20db010383bf0d207b06b4b4ec75484 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/network-2026-02-17T16-59-45-964Z.log` | 922 | 7f6d042cf9368b8a96fc940ff5e659749c43df85f04f86e36f6d89d987a867bb | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/network-2026-02-17T17-03-57-388Z.log` | 1732 | 0223c8f26e37ca86306bdc1e7012edbfab5da6e8c17bddf39a192f95e06ab852 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/network-2026-02-17T17-07-22-317Z.log` | 2004 | 817b59c3e9a13acbd99b9e9397711e6b783a96ac0ae4b690235705e9e8c0cab0 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-13T02-38-48-022Z(1).yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-13T02-38-52-463Z(1).yml` | 10348 | 575dffc1fae58aa877942f1ed0944c7c54abd2b2f99e29abb37d3e6238ac432d | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-13T02-38-55-611Z(1).yml` | 10670 | a442747d06bae4333832f54a31b095fc8fcbbb051164ceee028d5375a63c35d6 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-02-56-778Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-02-57-930Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-04-00-979Z.yml` | 9945 | 470d3f604e1ec39ee3a24190dbc00411c2c8895a93789e27434c8126a8d231bb | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-04-01-843Z.yml` | 9946 | 749cdc55824cc166ad547cde853864cb6c66a2241ce0dd058d9cd365f9e607ef | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-05-59-679Z.yml` | 9730 | 6c99c9d2674f068cd575319ef1638267424db9314d8b86713d7fefab277ba7c1 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-15-05-522Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-15-09-208Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-15-28-877Z.png` | 36396 | ffe0a63f1c950f9c885717b906ca482534ab4b86deee175489ea1667409d77b3 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-16-26-596Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-17-14-281Z.yml` | 9945 | b6ba1c60dbc6d3c24c1a7095d59e52cf8ec6a611d850027481617688961b9f39 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-17-14-810Z.yml` | 9945 | 6f8a49dfb2535a245f2c07ea208b6731970dd7f8b2a7ef025c989b6617ac2810 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-17-33-321Z.png` | 460915 | 2db2a5113901716cbd08b8c4118be2c9712b198dcbfa20b494b04e565a938fa5 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-18-56-859Z.yml` | 7899 | 0e9a6d771e0f078be5a18d53febe3513b033c8173135a1883ea93d4a934d0b9b | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-28-02-384Z.yml` | 0 | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-28-04-160Z.yml` | 0 | e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-29-05-289Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-29-32-219Z.yml` | 7922 | 1a985754e779b292cb464f57dc19217aeb3c9034d8cc75f1f0117ccc35c01a20 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-30-12-135Z.yml` | 9970 | 0e96dd19d8c7896cf8940485554514b61b0cf0fc95752ffc9a4eaca85ce46ea3 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-30-14-166Z.yml` | 9970 | 0e96dd19d8c7896cf8940485554514b61b0cf0fc95752ffc9a4eaca85ce46ea3 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-49-22-959Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-49-24-446Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-50-39-570Z.yml` | 9936 | 9eab773a93f6a70076b656ae568ce609955a2cc489ebc625e68fc3131b5a6eee | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T20-50-41-235Z.yml` | 9937 | e0c15370897cbddc6a8a7a6b41c4e763ccab48e0a07e0cef5a033af7115c2674 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T21-16-41-777Z.yml` | 669 | d4b346c4ec1aa954fe244d0b153e6245c2d0ecfce4cbf1f00f68cab9a0d6e391 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T21-17-34-023Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-14T21-17-35-567Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-09-00-234Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-09-03-489Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-09-55-394Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-09-58-165Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-10-03-705Z.yml` | 6655 | 0b81d69eb5d9eb401abc60c97aa16fbbe83bc2ba429c77c36e28c1c1bc8b29e8 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-10-50-032Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-10-52-197Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-10-57-132Z.yml` | 6655 | 0b81d69eb5d9eb401abc60c97aa16fbbe83bc2ba429c77c36e28c1c1bc8b29e8 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-11-01-731Z.yml` | 6691 | 530f7dbf3a07a0942f85bc953bf8b591c2c8f8b096b01737a32a5cb99c57d8b9 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-11-05-549Z.png` | 1414985 | 3e57703a33e289de9edb16e80c2eb1128fcb59b59f7d24e91fa589afeec77736 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-11-08-990Z.yml` | 6596 | e92c06fbc7e733112a814bb8c0e8cfb2fcc1802f4b870d76c3d4c5d30e8940bd | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-11-11-379Z.png` | 692503 | 81e0d6477be03390a8b404656c44e4bca808faf51c9f67ad93b8d15e8ee4c629 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-16-29-620Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-16-32-198Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-16-37-497Z.yml` | 6655 | 2f2502f41bccc88da907d77b769772299a7e7f728ff43d5b88e3125502798b9a | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-16-42-943Z.png` | 683986 | 9a1b02332423c61053f7ac7ebc65e7690f9f5c64f569e83db7e97743d53cb3dd | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-19-36-318Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-19-38-352Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-19-42-735Z.yml` | 6655 | a2a737f54b03bd070b5845b853de7f8034813b3e6ded073a2c71a44914fd36c8 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-19-49-093Z.png` | 684140 | 067db9d47ca0b70ca5b6aa9d9bc46c94d9527b8edd366d15982247de2714f913 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-01-558Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-04-235Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-09-604Z.yml` | 10212 | 57b56bff91ee095ebf08d1edce506b173bcdf64f32554df9023529e9402b1904 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-14-923Z.png` | 668017 | 7169bca4a4e6b66b7e3430a467459ec3e31843039df865457d6b9b8087d74da8 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-49-201Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-51-773Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-30-56-788Z.yml` | 10212 | 57b56bff91ee095ebf08d1edce506b173bcdf64f32554df9023529e9402b1904 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-31-03-136Z.png` | 81103 | 0ccd8701e66eac1dd172af8b0d7fda6b9ec277c2e3091cbad17b516ea4ba8a6e | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-44-27-865Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-44-30-563Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-44-37-010Z.yml` | 10212 | fad66d267a18585b07562d17ef3dc55461603dad9cbda63aa42ff597ff39f251 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-44-41-619Z.png` | 80700 | 88e1c3ebe30898fe3e224b47eaba64e441fad86528cb38512c0cc42c75212753 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-48-23-696Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-48-26-385Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-48-31-741Z.yml` | 10212 | 848defb6f07e1b97ab1697dcfb739b7286578ce8f210b6e07eeb6215b0226971 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-48-35-639Z.png` | 89990 | 5612c31e3720239980034929b4fecfce2c4d9a35af930843d73efdb1360cb390 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-51-54-557Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-51-57-028Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-52-02-585Z.yml` | 10212 | 9da801f42ec03ad0d83608e6231e5f9dd449b9b909b83b04644dd1d60461d6e1 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-52-06-971Z.png` | 88785 | cd1b2d48da07723675102af71bbc2011045e9a20dccef456b76a323f17258a04 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-53-23-201Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-53-24-996Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-53-31-194Z.yml` | 10212 | 8ff725a826c8c301a7c3e4623121619d12e3adc29e09e8a291aa725d92e03491 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T15-53-35-998Z.png` | 87737 | e5f113b4cb8ad94ef319f634f480a687f8232a104f85c48d945efedfd49a1343 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-02-13-926Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-02-16-412Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-02-20-994Z.yml` | 10202 | b757a8454ef91eecc92eb7fffa565018e1dfe941d85fdc005cecb3f1028a993c | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-02-30-240Z.png` | 89393 | 579468fc45e1925c17970a3394876d8c298b3cf65cb7c8ea7fc35ac09c81776c | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-58-01-039Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-58-13-309Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-58-38-412Z.yml` | 10209 | b737a11b71ecea31aff5ca08508520616133294c0bd02d37d0df51b3df193ca7 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T16-59-10-344Z.yml` | 12090 | 31a54dfb277327591005bae7db656022c7e11297cab3333c28bd8e3498b27121 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-01-19-483Z.yml` | 728 | aa52b8b140403c64ca4c050a74d582eb7063bb7a466a08556adcddb1c93c71e2 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-01-58-988Z.yml` | 705 | a4fdc92f53ccf7d006db5f5642776ad1fe43534c17aad91e14ff0b5d9881a579 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-02-14-714Z.yml` | 10209 | 88558863c0ef9d025c56ca0c128a6c4dc4df717be218dc0c4d3d00bc8dea5c17 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-02-15-962Z.yml` | 10210 | f155cc08603e0a368e258edd6c3892e5d334749d4076ff0f5c379a0c54426716 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-02-52-791Z.yml` | 12090 | 6ed8a708706f013ccc50c7d87e31042119ec4f55580f156040983558990c535c | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-03-17-130Z.yml` | 13793 | 5082fae9e84971b0dd8313220c2ff7edc48db91b79feb69b0c37651fefa9e690 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-03-18-166Z.yml` | 13793 | 68a5fa641bf9a582008fa77a9e2f195a0d797e13caeae2ac48f6de4810de9c23 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-03-44-903Z.yml` | 13197 | 86c3ef8609f7e61721ff9f4aed836599c9c737b6a7b62f3584ec01c0c8277d10 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-04-20-505Z.yml` | 13197 | 870536c3928ec1be2b2bda4f834de458b14f9e2047c3dd2d3e8c732b819a7a4e | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-04-47-970Z.yml` | 13197 | 50b794bcbeedaa654f5a2fe88cce1a16f388918de94d703436c4ff3adc0f1b4b | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-04-59-733Z.yml` | 13197 | 7443d4ad3d30c7eabcd4cd329bee8123af00f4e7b53185622001b798a00be663 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-05-36-047Z.yml` | 22252 | 7724e2003708fd4edf0c9e809bbb20fb75b5881250d7214f766d3c8897fb43ae | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.playwright-cli/page-2026-02-17T17-06-01-506Z.yml` | 22253 | 314d5be0c401bed5364cb789e0f340a7df86c9ef4b98508488e6285b92250db1 | SAFE_TO_REMOVE — artefato Playwright versionado |
| `.DS_Store` | 10244 | 6eb527e97aeefb2eca59969cf64e92f5cf6097496a476316b52c12acfcc09db5 | SAFE_TO_REMOVE — metadado Finder sem consumidor |
| `assets/.DS_Store` | 18436 | 040adb325f0e67547403a8e49b13130db475b2ba219a462c7f0a198e645cf033 | SAFE_TO_REMOVE — metadado Finder sem consumidor |
| `assets/js/.DS_Store` | 6148 | ce5174e8ebfd088f2d91b44da83fc2dc8fdb09c90f6b731117bfcea1acaf8437 | SAFE_TO_REMOVE — metadado Finder sem consumidor |
| `assets/games/flashgames/sewer-skater/skatesewer.jpg` | 224575 | 3bece53d1e523f8ff697684392b3dd4193c4bf49cedf4fe8ad78f2ac897edf57 | SAFE_TO_REMOVE — imagem substituída; caminho antigo `assets/flashgames/sewer-skater/skatesewer.jpg` |

## Apêndice B — Inventário dos 30 caminhos `ALREADY_REMOVED`

| Caminho ausente | Tamanho no inventário M.2 (bytes) | SHA-256 do inventário | Classificação original | Resultado / evidência |
| --- | ---: | --- | --- | --- |
| `assets/BlissOS/.DS_Store` | 6148 | 41d676d27f486d09578941a8894799fce38526de2915d0365dd55e7110e7cd23 | INDIRECT_DEPENDENCY | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/al images/dock-bg-9slice.svg` | 4010 | 6b406cf01907f28b318ca98fff9d9efba649c5e054d91699d87c4e02ee9f1809 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/dock-bg-left.png` | 568 | f4ba0b473d82c9a59bb790863562ebdc5acb6bba9a04a4082804c62edca52524 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/dock-bg-right.png` | 567 | f89a3a779c44364192385917e8b5b79eedf3a7daafa23223f65ee7382fbb3dd9 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/dock-bg.png` | 209 | 2f55bea40df886b4004d800d29c49800a6c881d74589a1170271959aadb724f8 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/loadinfologin.gif` | 4777 | c3e0391cf8ba19cac468cb8193cc0670c6aaa2714777e663f21ca580dac7cc18 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/submit.png` | 456 | 6c96b02cbf9ed7506025d9f57c3a2b95a9ca54ba296d168b3e4c3d054b3db422 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/al images/wireless-icon-login.png` | 416 | e24cc8510475bc580c37ad87b1dbe7dac5e75be3b92f46f0a08f07a7e57bed66 | UNUSED_CANDIDATE | ALREADY_REMOVED — Asset legado ausente; sem referência direta |
| `assets/aqua/.DS_Store` | 6148 | 7ec6358a2df5cf6cb455303a727bcf910328814942775ff4846ddd4f5ffec780 | INDIRECT_DEPENDENCY | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/audio/boot.mp3` | 235066 | c7baa9ee62fbbafd6b6f5e5d5771cb03362e69ee5c7e553144ce2ebca4b1d690 | UNUSED_CANDIDATE | ALREADY_REMOVED — Ausente; boot atual usa boot-quieter.mp3 |
| `assets/games/.DS_Store` | 6148 | ab29add85b1e100f726d2abefb2df8eb9b9a3782c5f7607db351d9a1d204a5f6 | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/games/8ballpool.jpg` | 85911 | bb194f0a0e584905670a15705cedb17232bf6575612dab23bb7149505aabd8fd | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Age of War 2.png` | 188440 | 44109e9c2ab8384320faae483c4507ba4c85ef5292307f8c0b4f1e6f8022f1df | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Age of War.webp` | 62842 | e3ef3396bf756cc5079901ab29bde4b73199402c5e6feb1945e5fd7f6145c81f | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Apple shooter.png` | 50838 | 524edbfe026fbd61f658d8fac3bf6743d2995f5037ce3fca6d001b9e0da4cf0b | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/DuckLife 5.png` | 71655 | df3b07ee871d4d2ce716ee2a51a754afca92a298b9d5a56ef23e324c4bf08306 | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Ed, Edd n Eddy’s Candy Machine Deluxe.webp` | 75736 | f1ebf5b577a1ac266bf02898d11ad071ced090edb49049c2342a67b9ed2b480e | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Papa’s Burgeria.png` | 1258366 | 2f6e2acc46e43297633c80b6dee4ebd5612276d23d39f80798a0a15481726d22 | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Papa’s Cheeseria.jpeg` | 165586 | d01c97417f9942399ee9d130123c4b8f5d0a4aea645936d0bf84178e7f1919bc | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Papa’s Pastaria.jpg` | 38664 | 2362026c4fc362301662feb1aecaef8d010c0d08ce08b3ab2bb4ad1b88c9d7db | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/Papa’s Sushiria.jpg` | 34415 | 8f2451bb4b6affc9626f085ae21689e3aba4192c212149aae1c6c5b3de15acfa | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/american racing.jpg` | 26841 | abaa9c642d4669599c8a12df6d90ab022f51989bb43cfd1f3829bf1da664ac93 | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/animator vs animation.png` | 132803 | 43bed909289ed270a903f33422b521ef363e679552d6c1eecc32122a33204fd9 | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/games/bad piggies.webp` | 95836 | b2acef427d42478eeae47cfeb169618a55c1a04572036265b45a928879d983f8 | UNKNOWN | ALREADY_REMOVED — Imagem de jogo não registrada; sem referência ativa |
| `assets/gifs/.DS_Store` | 6148 | 84eee95b2173dfe165583b65cf8a6aa6bfdc0d6c8aa2a71a51f4e7b124486d4b | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/icons/.DS_Store` | 8196 | d378a25b0d336307c8c68728a89cfbba5db65f161deeb5bb753d73143ef00c18 | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/music/.DS_Store` | 6148 | 2de2a58720b6381580dfb2de6670d43e4be04043edc5cb0f32ecd85075a48762 | INDIRECT_DEPENDENCY | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/siteicon/.DS_Store` | 6148 | 77cf03cdf41235a818cd046f0965dc9c9558c570b5925849d5a546f8c0cee02a | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/videos/.DS_Store` | 6148 | 0f86226420a9943b10beb2c2bc6c6c3fb46174f34e0f1be55dd5528f98f43be5 | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
| `assets/wallpapers/.DS_Store` | 6148 | 7006c06465acc2436bb459fb928bb3b0a89196d8915188dc91ce82a90b7776cf | UNUSED_CANDIDATE | ALREADY_REMOVED — Metadado antigo ausente; sem referência ativa |
