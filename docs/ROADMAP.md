# BLISS — Development Roadmap

**Snapshot:** 2026-12-12. Atualizar após cada fase aprovada. Não inferir progresso a partir de build ou código escrito.

## 1. Roadmap geral de Single Source of Truth

O plano é consolidar o projeto por domínios, sem uma refatoração geral de uma só vez. Cada fase segue Audit → Planning → Centralization → Migration → Testing → Documentation. O escopo detalhado das fases futuras será definido após a auditoria correspondente.

| Fase | Domínio | Estado no snapshot | Objetivo / critério orientador |
| --- | --- | --- | --- |
| 01 | Game Registry | APPROVED & CLOSED | Catálogo, integrações e validação final dos jogos aprovados. Fase E: 19/19 automatizados, verificadores estáticos aprovados e aceite manual de DIEV. |
| 02 | Application Registry | AUDITED — NO CHANGE REQUIRED | APPS centraliza os 14 registros não-game; verificador estático cobre IDs, títulos EN/PT, ícones e rotas. 14 apps, 19 caminhos; teste negativo isolado rejeitou ID duplicado. Sem mudança de runtime. Checkpoint `28bbd0b`, sem publicação. |
| 03 | Icon System | AUDITED — NO CHANGE REQUIRED | 78 seleções nos três temas; 55 caminhos ativos, 31 destinos Aqua e 15 candidatos a fallback Platinum conferidos com grafia Git/disco. Sem divergência confirmada; verificação estática não valida renderização ou caminhos dinâmicos fora do escopo. |
| 04 | Application Lifecycle | PARTIALLY APPROVED | Troca de idioma com iCal e Media Player abertos corrigida sem remontar sessões; 2/2 testes dirigidos e aceite manual de DIEV. Consolidação geral do lifecycle permanece aberta. |
| 05 | Window Management | PARTIALLY APPROVED | Restauração após reduzir viewport corrige retângulos que não cabem e preserva instância/geometria que ainda cabe. Seeker: 3/3 testes dirigidos em Bliss98, Platinum e Aqua (1280×800 → 800×600), com aceite manual de DIEV. Correção aprovada; domínio geral aberto. |
| 06 | Desktop, Dock & Launchpad | PARTIALLY APPROVED | Organização por ID, posições manuais por tema e fallback legado preservados. Oito checks funcionais dirigidos; seleção Bliss98 e Start aprovados por DIEV. Navegação da pasta fixada aprovada; escurecimento do ícone não reproduzido. Camada de novos ícones: 4/4 Aqua, sem aceite manual atribuído. Retenção de pins/ordem/pastas em indisponibilidade: 1/1 dirigido, aceite de DIEV baseado na evidência automatizada. Dock/Launchpad e consolidação geral permanecem em revisão. |
| 07 | Seeker & Virtual File System | AUDIT IN PROGRESS | Validação manual por DIEV de TXT avulso e de pasta com três TXT após reinício; nome, conteúdo do TXT de controle e itens preservados. Não encerra o domínio VFS. |
| 08 | Theme System | AUDIT IN PROGRESS — PAUSED FOR SR | Uma auditoria inicial foi relatada; detalhes/evidência original não estão disponíveis nesta rodada. Pausada durante Stabilization & Reconciliation. |
| 09 | Internationalization (i18n) | PLANNED | Centralizar traduções, chaves e fallback; preservar EN/PT. |
| 10 | Settings & Preferences | PLANNED | Revisar fontes de preferências, escopo e aplicação por componente. |
| 11 | User Data & Persistence | PLANNED | Identidade persistente e migração segura dos dados; TD-001 destinada à fase 11. |
| 12 | Content Registry | PLANNED | Avaliar catálogos de conteúdo e suas projeções. |
| 13 | Architecture Cleanup | PLANNED | Remover apenas código comprovadamente obsoleto. Inclui TD-002 e TD-004; TD-003 permanece sem fase programada e só será considerada se medições demonstrarem necessidade. |
| 14 | Developer Documentation | PLANNED | Consolidar guias, contratos, decisões e manutenção. Documentação acompanha cada fase. |

**Legenda de status:** PLANNED — ainda não iniciada; AUDIT IN PROGRESS — auditoria ativa; PLANNING — escopo/aceite em definição; IMPLEMENTATION — implementação autorizada em andamento; VALIDATION PENDING — implementação aguarda validação; PARTIALLY APPROVED — entregas delimitadas aprovadas, fase/domínio ainda aberto; AUDITED — NO CHANGE REQUIRED — auditoria concluída sem necessidade de implementação no escopo; APPROVED & CLOSED — escopo e validação aprovados por DIEV, fase encerrada; DEFERRED — trabalho deliberadamente adiado. Auditoria sem mudança não é falha; encerramento depende de escopo, evidências e aceite aplicável.

Esses objetivos são orientações, não garantias de que cada domínio precise de uma nova implementação. A Fase 04 ainda requer consolidação geral; as fases 05–14 exigem auditorias próprias.

## 2. Games — roadmap detalhado da fase 01

| Etapa | Estado | Evidência / objetivo |
| --- | --- | --- |
| A.1 Architecture Audit | Concluída | Mapeamento da integração antiga dos jogos, estado e janelas. |
| A.2 Core Shell & Minesweeper | Aprovada | Primeiro runtime independente, tracking e lifecycle. |
| A.3 Snake Integration | Aprovada | Migração do runtime canvas. |
| A.3.1 Global Auto-Pause Policy | Aprovada | Pausa automática segura; retomada manual, não automática. |
| A.4 DOOM Integration | Aprovada com limitação aceita | A.4.1–A.4.6: layout, proporção, foco, áudio, saves, estabilidade, cursor. Pequeno movimento residual aceito no estado final. |
| A.5 Shared Flash/Ruffle Runtime | Aprovada | A.5.1–A.5.6: inicialização, erros, áudio, Shadow DOM, viewport. Última rodada 20/20. |
| A.6 GTA Vice City & NZ Portable | Aprovada | Ambos os jogos passaram 12/12 em seus testes; volume inicial exigiu A.6.1. |
| A.6.1 Universal Initial Volume | Aprovada | 9/9: novas instâncias compatíveis começam em 50%. |
| A.7 Dope Skate Integration | Aprovada após A.7.1 | Runtime próprio conectado ao shell. |
| A.7.1 Dope Skate Shell Unification | Aprovada | 28/28: shell, interface interna, áudio e lifecycle. |
| A.8 Final Architecture Audit | Concluída | Auditoria estática: READY WITH MINOR DEBT; 12 jogos no shell, sem catálogo paralelo completo. |
| **A.8.1 Final Architecture Consolidation** | **Aprovada** | Validação manual de DIEV: **34/34**, 0 falhas, 0 N/A e 0 pendências — First-Click 7/7; Shared Toolbar & Capabilities 8/8; Universal Audio 8/8; Essential Regressions 11/11. Encerra a Phase A do Games Roadmap. |
| **M.1 File & Asset Audit** | Concluída | Auditoria somente leitura registrada em `docs/audits/ASSET_AUDIT.md` e inventário SHA-256 em `docs/audits/ASSET_INVENTORY.json`. |
| **M.2 Folder Structure Planning** | Concluída pelo usuário | Plano de migração aprovado no BLISS File Organization Lab e revalidado contra o inventário original antes de M.3.1. |
| **M.3 Asset Migration** | **Concluída e aprovada por DIEV** | 221 movimentações do plano e 25 arquivos dos seis pacotes Flash concluídos; os resultados de cada subfase permanecem nos relatórios individuais. |
| └ M.3.1 Application & Shared Assets | Aprovada por DIEV | 32 MOVEs aprovados; referências atualizadas e hashes preservados. Validação manual concluída após a correção M.3.1.1; nenhuma operação REMOVE ou REPLACE executada. |
|   └ M.3.1.1 Missing Dock Icon Investigation | Aprovada por DIEV — reteste 6/6 | O 404 preexistente do ícone Settings > Dock foi corrigido com os ícones temáticos existentes. Reteste sem falhas ou pendências; textura do tray permanece separada. |
| └ M.3.2 Theme Assets & Icons | Aprovada por DIEV | 22/22 testes manuais de assets; M.3.2.1 aprovada em 15/15 testes funcionais de resize; M.3.2.2 R3 aprovada em 9/9. Os resultados anteriores permanecem registrados: R1 9/13 e R2 10/11. A reconciliação R3 confirmou 164/164 hashes, quatro realocações canônicas e 12 cópias BlissOS substituídas por equivalentes compartilhados; a matriz semântica passou 48/48. 26 divergências M.1 sem equivalente seguem anotadas para revisão futura. Ver `docs/audits/M3.2_MIGRATION.md`. |
|   └ M.3.2.1 Window Resize Regression | Aprovada por DIEV — 15/15 | Resize convencional, jogos de proporção fixa e jogos responsivos aprovados nos três temas; nenhum novo erro de resize. |
|   └ M.3.2.2 Minesweeper Icon Resolution | Aprovada por DIEV — R3 9/9 | Preserva o refresh ao vivo; Bliss98/BlissOS usam o ícone clássico compartilhado e Bliss Aqua usa seu asset Aqua. A matriz source-driven passou 48/48. O 404 de R1 era preexistente à M.3.2. |
| └ M.3.3 Media & Wallpapers | Aprovada por DIEV após confirmação manual | 27 MOVEs do plano M.2 (160.173.795 bytes). O reteste inicial foi 25/26; após iniciar `python scripts/serve-local.py` na porta 8080, DIEV confirmou reprodução e seeking corretos. Sem nova pontuação agregada informada; histórico e limites estão em `docs/audits/M3.3_MIGRATION.md`. |
| └ M.3.4 Dope Skate Assets | Aprovada por DIEV | O resultado manual original 18/19 permanece no histórico; a única ocorrência era um aviso HTML de DevTools, não exceção JavaScript nem falha funcional. M.3.5 adicionou `name` ao seletor de dificuldade. Relatório: `docs/audits/M3.4_MIGRATION.md`. |
| └ M.3.5 Flash Games Migration | **Aprovada por DIEV — 6/6 jogos funcionando** | 22 testes iniciais e R2 5/5 aprovados; nenhum problema funcional pendente. O risco de namespace de SharedObjects para Antbuster e Line Rider Beta 2 foi aceito (DEC-034). O JPG não usado do Sewer Skater foi removido na M.4. |
| **M.4 Safe Cleanup** | **Aprovada por DIEV** | Revisão manual 19/20; o aviso HTML foi reclassificado como conformidade, sem exceção JavaScript nem falha funcional. 116 arquivos removidos com 6.059.938 bytes lógicos; 30 ausências anteriores registradas como `ALREADY_REMOVED`. |
| **M.5 Validation & Documentation** | **Concluída e aprovada por DIEV** | Validação funcional aprovada: M.5.1 16/16 (Contacts Search 6/6, seleção/comportamento 6/6, non-regression 4/4); o resultado M.5 original 6/7 permanece histórico. Reconciliação iCloud: 266/266 assets e hashes corretos em duas leituras, sem caminhos legados ou removidos reaparecidos, conflitos, duplicatas novas ou divergências de Git. Estado interno do serviço iCloud não pôde ser consultado diretamente; não houve alterações entre leituras. |
| B.1 | Concluída | Auditoria do kit Aqua e de seus componentes. |
| B.2 | Concluída | Visual Lab Aqua preparado para simular os controles. |
| B.2.1 | Concluída | Refinamento dos componentes no simulador. |
| B.2.2 | Concluída por DIEV | 46 componentes e variantes Light/Dark aprovados individualmente; JSON v2.1, revisão 21, fonte da B.3. |
| **B.3 Universal Aqua UI Kit** | **Aprovada por DIEV** | Os 46 componentes universais e 161 partes estão aprovados; a galeria e os consumidores de desenvolvimento usam a fonte canônica. |
| **B.3.1 Universal Aqua UI Kit Refinement** | **Aprovada por DIEV — 21/21** | Validação manual: Visual Corrections 6/6, Navigation & Interaction 4/4, Focus Ring 7/7, Non-Regression 4/4. Os 46 componentes estão aprovados; tamanho do Bevel Button preservado. Inclui Tick Marks, Checkbox/Radio, Breadcrumbs, Back/Forward independente, Focus Ring por modalidade e Combo Box Light-only, mantendo o acabamento Dark aprovado. |
| **B.4.1 Aqua Game Window Simulation Data Extraction** | Concluída | Extração dos valores reais para o simulador. |
| **B.4.2 Aqua Game Window Visual Lab** | Concluída | Laboratório atualizado e valores exportados. |
| **B.4.3 Game Window Design & Approval** | **Aprovada por DIEV** | `BLISS-Aqua-Game-Window-Project-Final.json` e Visual Lab v1.1 aprovados; geometria Light/Dark e Active/Inactive sincronizada. |
| **B.5 Aqua Game Window Shell Implementation** | **Concluída e aprovada por DIEV — 11/12/2026** | Validação manual final **65/65**, 0 falhas, 0 N/A e 0 pendências: Visual Fidelity 10/10; Geometry Invariance 5/5; Games 12/12; Dynamic Controls 10/10; Window Management 11/11; Theme Switching & Non-Regression 11/11; Additional Approved Features 6/6. Aqua Game Window Shell aprovado visual e funcionalmente; B.5.1–B.5.7 encerradas. B.5.7 R2: 8/8. Resultados intermediários permanecem históricos sem reclassificação; ver baseline e detalhes em `docs/audits/B5_IMPLEMENTATION.md`. |
| ├ **B.5.1 Critical Game Window Visibility Regression** | **Encerrada na aprovação consolidada B.5** | O reteste intermediário 12/13 e o resultado inicial 0/59 (10 falhas, 49 pendentes) permanecem históricos; os avisos de iframe foram tratados em B.5.2. |
| └ **B.5.2 Visual Fidelity & Control Integration** | **Encerrada na aprovação consolidada B.5** | Preserva os registros históricos de implementação e testes; correções incluíram titlebar, Fullscreen, Volume, controles reais de Minesweeper e permissões iframe. |
| └ **B.5.3 Theme Regression, Visual Fidelity & Immersive Fullscreen** | **Encerrada na aprovação consolidada B.5** | Preserva o resultado intermediário 40/47; o Immersive Fullscreen foi posteriormente aprovado, inclusive após resolver o diagnóstico de `prefers-reduced-motion`. |
| └ **B.5.4 Final Visual Fidelity & Fullscreen Animation Refinement** | **Encerrada na aprovação consolidada B.5** | Parâmetros aprovados preservados: reveal/hide 500ms, auto-hide 500ms, reveal delay 0ms e `cubic-bezier(.22,.61,.36,1)`; resultado intermediário 16/24 permanece histórico. |
| └ **B.5.5 Browser Animation, Dark Mode & Floating Dialog Refinement** | **Encerrada na aprovação consolidada B.5** | O resultado intermediário 31/38 permanece histórico e não foi substituído pela aprovação consolidada. |
| └ **B.5.6 Shared Component Refinement & Diagnostic Follow-up** | **Encerrada na aprovação consolidada B.5** | O resultado intermediário 19/21 aplicáveis, 2 falhas e 1 N/A permanece histórico; as correções seguintes foram verificadas em B.5.7. |
| └ **B.5.7 Final Shared Component Alignment & Text Selection** | **Encerrada e aprovada por DIEV — R2 8/8** | Alinhamento de Touch Controls, contraste semântico dos links e seleção/cópia em Floating Dialogs aprovados no reteste final. |
| **Phase T — Testing & Regression Safety** | **Concluída e aprovada por DIEV — 11/12/2026** | Ordem aprovada: T.1 Test Environment → T.2 Smoke Tests & Baseline → T.3 Functional Regression Suite → T.4 Visual & Geometry Regression → T.5 Test Gates & Git Checkpoints. |
| ├ T.1 Test Environment | Primeira entrega implementada e verificada | Um teste da página inicial passou em Chromium headless isolado, com o servidor existente em `127.0.0.1:4174`. |
| ├ T.2 Smoke Tests & Baseline | Encerrada com aval de DIEV para avançar à T.3 | Baseline local `4e5d461`. Login → desktop → Games → Home, All Games com os 12 jogos, abertura de Minesweeper em janela independente e acesso a Games em BlissOS, Bliss98 e Aqua. A suíte passou 4/4 em Chromium headless na porta 4174, incluindo a abertura da T.1. Evidência de teste automatizado, sem validação visual ou manual. |
| ├ T.3 Functional Regression Suite | Encerrada com aval de DIEV para iniciar T.4 | Suíte 8/8 em Chromium headless na porta 4174. Busca e navegação do catálogo verificadas. Em Aqua, Minesweeper voltou do Dock na mesma janela e, após fechar, reabriu em uma única janela ativa. Recently Played começou vazio e manteve o jogo após recarregar com o mesmo usuário. DIEV reportou 3/3 na validação manual do Aqua em 11/12/2026 (áudio, tela cheia e captura do ponteiro) e autorizou o início da T.4. |
| ├ T.4 Visual & Geometry Regression | Geometria verificada e ajuste visual aprovado por DIEV | Aqua Minesweeper: invariância Light/Dark × Active/Inactive em 1280 × 720, resize e maximizar/restaurar com tolerância de 0,1 px CSS, e encaixe do shell em 800 × 600. Após a revisão manual, DIEV aprovou aplicar o feltro original de Minesweeper escuro ao corpo das janelas de Minesweeper e Snake em Aqua Light/Dark. Chromium confirmou as quatro combinações com Game Center fechado e a suíte passou 12/12. DIEV testou e aprovou o resultado final em 11/12/2026. |
| └ T.5 Test Gates & Git Checkpoints | Gate local verificado e checkpoint local aprovado por DIEV | `bash tests/gate-local.sh` reúne suíte, verificadores do registro e do Aqua, sintaxe e whitespace do escopo proposto (`tests/` e este roadmap). A verificação global `git diff --check` sinaliza três diferenças preexistentes somente de CRLF, fora do checkpoint. |
| C Dynamic Game Settings | Escopo aprovado, implementado e validado por DIEV — 11/12/2026 | No Aqua, a engrenagem agrupa áudio, ações reais e créditos nessa ordem, com separadores somente entre grupos presentes. Fullscreen segue na titlebar e a configuração nativa de Minesweeper permanece íntegra. Composição dos 12 jogos verificada pela interface em Chromium headless, com tráfego externo bloqueado. Gate local 13/13. A automação cobre composição e abertura dos menus. DIEV testou e aprovou a entrega em 11/12/2026. |
| D.1 BlissOS Platinum Game Window | Concluída e aprovada por DIEV — 11/12/2026 | Chrome Platinum restrito às janelas independentes, com moldura e PNGs aprovados, sem rodapé. DOOM encaixado na proporção do registro, controles nativos preservados e fullscreen de Snake exposto pela ação existente. Gate local do lote inicial: 15/15. Verificados quatro estados Light/Dark × Active/Inactive e isolamento em troca ao vivo para Aqua e Bliss98. Na revisão de DIEV, barras Platinum alinhadas à esquerda, controles nativos de Snake/Minesweeper nas barras, slider Platinum e janelas iniciais compactas sem reduzir tabuleiros. Reteste automatizado: 15/15 em Chromium isolado e verificadores estáticos passaram. Revisão adicional: painel único sem rolagem no Snake e Minesweeper com placar e tabuleiro em painel cinza Platinum, sem feltro, frase introdutória ou mensagens inferiores. Três testes dirigidos passaram: resize do Snake, painel cinza Platinum, troca ao vivo de tema e escopo Platinum. Após nova orientação de DIEV, ambos os jogos ficam sem barras nos três sistemas e abrem compactos pelo tamanho do tabuleiro; Minesweeper encaixa a grade por dificuldade. Bliss98/Aqua usam painéis próprios, sem fundo branco, e Bliss98 agrupa os controles à esquerda em uma só fileira. Validação de DIEV concluída no site; gate final 16/16 em Chromium isolado e verificadores estáticos aprovados. Checkpoint local autorizado, sem publicação. |
| D.2 Bliss98 Game Window | Concluída e aprovada por DIEV — 11/12/2026 | Janelas independentes desktop no Bliss98: moldura 2 px, título 21 px, 2 px entre botões, título inativo cinza, sem menu genérico nem rodapé. Ações alinhadas à esquerda; mecanismos, tabuleiros e outros temas preservados. Gate final 17/17 em Chromium isolado, verificadores estáticos aprovados e checkpoint local sem publicação. |
| E Final Polish & Validation | Concluída e aprovada por DIEV — 11/12/2026 | 12 janelas abertas no Aqua; prontidão ou interação confirmada nos 10 jogos locais em teste isolado. As janelas de GTA Vice City e NZ Portable foram verificadas de forma isolada, mas o carregamento e os controles desses jogos externos foram aprovados manualmente por DIEV, junto à rodada de DOOM. Dock Aqua a 900×650 mantém os itens acessíveis e restaura a mesma janela de Dope Skate; em Bliss98 a 390×844, Beginner e Expert mantêm placar, controles e grade acessíveis, sem ajuste visual. Testes dirigidos 2/2; gate final 19/19 e verificadores estáticos aprovados. DIEV aprovou as correções e a última rodada manual; o toque do DOOM em dispositivo não foi reportado separadamente. O checkpoint local autorizado corresponde ao histórico `ce349ec`, sem publicação. |

**Checkpoints históricos locais confirmados:** `4e5d461` — baseline pré-T; `293ec17` — Phase T; `d10f71e` — C e D.1; `509d239` — D.2; `ce349ec` — E; `28bbd0b` — Application Registry. `cef352a` é somente a referência remota local observada (`origin/main`), não uma verificação ao vivo do GitHub. Esses commits são marcos históricos, não descrição do working tree atual.

**Checkpoint e progresso:** M.1–M.5 oficialmente encerradas. B.1–B.4.3 aprovadas; B.5 concluída em 11/12/2026 com 65/65 e B.5.7 R2 8/8. Phase T aprovada (12/12 automatizados; validação manual funcional 3/3 e revisão final visual por DIEV). C, D.1, D.2 e E aprovadas; E teve gate 19/19 e validação manual final. Referências específicas de checkpoint estão listadas acima; nenhum commit representa o estado não commitado atual. A migração de outros diálogos bloqueantes permanece para planejamento autorizado. A manutenção M não substitui Phase 13 — Architecture Cleanup.

**Phase U — planejamento aprovado:** DIEV autorizou planejar a adoção gradual do Aqua UI Kit após as fases 08–10. A implementação permanece não autorizada; ordem de migração, escopo dos lotes e critérios serão definidos posteriormente. Phase U não altera a sequência das fases gerais.

## Stabilization & Reconciliation

Bloco aprovado por DIEV, sem renumerar as fases gerais:

| Etapa | Escopo | Estado |
| --- | --- | --- |
| SR.1 | Documentation Reconciliation | Concluída e aprovada por DIEV ao autorizar a SR.2; atualização documental da SR.1.4 preservada. |
| SR.2 | Regression Baseline | Encerrada e aprovada por DIEV após aprovação técnica de Jony. SR.2-R1: rodada inicial 38/40 e dois verificadores Aqua reprovados; corrigidas a medição da borda do submenu Start, a preparação do teste Dock (Media Player cobria legitimamente a pasta) e a expectativa histórica de cache. Gate final 40/40, zero falhas/ignorados, saída 0 em 5,2 min; verificadores estáticos, sintaxe e whitespace do escopo do gate aprovados. Sem validação manual/visual nova; aprovação automatizada não substitui revisão visual. |
| SR.3 | Stable Git Checkpoint | Checkpoint local consolidado nesta operação em um commit explícito de 20 caminhos; três diferenças históricas somente CRLF excluídas e preservadas. Hash e mensagem constam na entrega SR.3; sem push. |
| SR.4 | Operational Safety | Planejada; não iniciada. |

Após concluir SR.1–SR.4, revisar as fases 04–07 antes de concluir a Fase 08.

## 3. Gates de avanço

### A.8.1 → M.1–M.5 → B.1–B.3

- A.8.1 e toda a Phase A estão aprovadas após validação manual de 34/34.
- M.1 está concluída; M.2 foi concluída pelo usuário; M.3 está aprovada por DIEV, incluindo M.3.5 (22 testes iniciais, R2 5/5 e seis jogos funcionando).
- M.4 foi aprovada por DIEV após reclassificar o aviso HTML do resultado 19/20. M.5 e M.5.1 foram aprovadas; M.5.1 passou 16/16, mantendo o 6/7 original como histórico.
- A reconciliação do iCloud fechou sem divergências: 266/266 assets e hashes corretos em duas leituras, sem mudanças inesperadas no Git.
- B.1–B.3.1 estão aprovadas; a validação manual da B.3.1 passou 21/21. Build e checks estáticos permanecem distintos da aprovação manual.
- B.4.1–B.4.3 estão concluídas, com B.4.3 aprovada por DIEV. A B.5 está encerrada e aprovada por DIEV (65/65 na validação manual final); B.5.3 está coberta pela aprovação consolidada. Os resultados históricos permanecem em `docs/audits/B5_IMPLEMENTATION.md`.
- Phase C validada. D.1 aprovada por DIEV após revisão no site, com gate final 16/16. D.2 aprovada no site por DIEV, com gate final 17/17. E aprovada por DIEV, com gate 19/19. Fase 02 concluída com auditoria, checagem estática e checkpoint local; Fase 03 concluída apenas com auditoria estática. Lote iCal/Media Player da Fase 04 aprovado por DIEV, com consolidação geral pendente; Fase 05 em auditoria.
- M.4 é limpeza segura restrita à manutenção, não a Phase 13 — Architecture Cleanup.

### T.3 → T.4

- **Automação obrigatória:** manter os smoke tests da T.2 verdes e verificar, pelo Game Center, busca e navegação do catálogo; abrir, minimizar/restaurar pelo Dock e fechar/reabrir a janela do Minesweeper no Aqua, sem instâncias duplicadas; conferir que Recentemente Jogados sobrevive ao recarregar com o mesmo perfil de teste. Reusar o ambiente headless isolado; não repetir cada fluxo nos 12 jogos e nos três temas.
- **Validação manual por DIEV:** onde a automação não der evidência confiável, conferir em runtimes representativos os controles que eles realmente suportam (por exemplo, áudio, tela cheia e captura do ponteiro). Registrar falhas e limitações; recurso indisponível é N/A, não aprovação.
- **Fora da T.3:** comparação visual e geometria (T.4), regras de CI e checkpoints Git (T.5), validação exaustiva de gameplay ou serviços externos de produção.
- **Encerramento:** checagens obrigatórias passando, evidência manual aplicável e limitações registradas, nenhuma regressão funcional nova sem resolução ou aceite de DIEV e aval de DIEV antes da T.4.

### B → C → D

- Extrair marcação e valores reais antes de simular; não iniciar redesign a partir de suposições.
- DIEV aprova o resultado no simulador; Codex implementa os valores aprovados; validação no BLISS real.
- Ações e aparência do menu Settings são planejadas separadamente; usar apenas capabilities verdadeiras.
- Verificar temas alternativos, sem propagar indevidamente a estética Aqua.

### E → próximo domínio

Validar regressões em uma matriz razoável de runtimes e temas; registrar limitações aceitas, testes não realizados e dívidas adiadas. Não tratar N/A como aprovação de funcionalidade indisponível.

## 4. Backlog transversal

- TD-001 — identidade persistente e histórico: fase 11.
- TD-002 — código legado: fase 13.
- TD-003 — virtualização de catálogo: sem fase programada; considerar somente se medições demonstrarem necessidade.
- TD-004 — Dope Skate Sprite Fallback with Query Parameters: fase 13.

Ver [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md) para os critérios de conclusão. Essas pendências não são bloqueios para a próxima fase visual e não devem desaparecer do roadmap.

## 5. Atualização de status

Ao encerrar uma fase, registrar data, escopo, resultado manual, verificações automatizadas/estáticas, limitações e referências ao commit ou relatório disponível. A implementação e a aprovação são estados distintos. Atualizar também [DECISIONS.md](DECISIONS.md) quando uma decisão mudar e [ARCHITECTURE.md](ARCHITECTURE.md) quando o contrato técnico mudar.
