# BlissOS — Development Standards

**Versão inicial:** 2026-12-09. Regras de trabalho aprovadas e orientações para manutenção.

## 1. Estrutura da equipe, papéis e autoridade

### DIEV — Steve Jobs

CEO, Founder & Creative Director; autoridade final. Define visão, direção artística e prioridades, aprova escopo, design e operações e autoriza o encerramento das fases.

### Jony Ive

Chief Design & Strategy Officer. Conduz planejamento estratégico e discussão arquitetural, design/experiência, especificações, Simulation Method e Visual Labs, revisão de implementação e supervisão de qualidade; recomenda continuidade.

### Andy Hertzfeld (Codex)

Lead Software Engineer. Executa auditorias técnicas e Context Verification, extrai fatos do código, implementa somente escopo autorizado, depura com evidências, testa, mantém documentação técnica e relata resultados/limitações.

### Tim Cook (Cloudy)

Chief Operating Officer. Coordena operações, continuidade entre computadores, integridade das cópias, pendências, repasses e relatórios operacionais; coordena checkpoints autorizados e prepara continuidade. Pode investigar e recomendar, mas não redefine independentemente arquitetura, direção criativa, comportamento aprovado ou prioridades do roadmap.

Nenhum integrante substitui a autoridade final de DIEV, que pode delegar responsabilidades diretamente. A autoria de especificação ou coordenação não equivale a autorização de produto.

Não iniciar fases futuras automaticamente, não modificar design aprovado por conveniência e não confundir sugestão com autorização. Questões estéticas ou de produto fora do escopo devem ser apresentadas para decisão antes da implementação.

## 2. Documentation SSOT, código e DRY

Cada documento oficial tem uma fonte autoritativa: `PROJECT_VISION.md` (visão, identidade oficial e objetivos), `ROADMAP.md` (planejamento, sequência e estados), `ARCHITECTURE.md` (contratos técnicos vigentes), `DESIGN_SYSTEM.md` (identidades e padrões visuais aprovados), `DECISIONS.md` (decisões, justificativas e substituições), este documento (metodologia, autoridade e políticas), `TECHNICAL_DEBT.md` (dívidas e critérios), `AGENTS.md` (instruções operacionais), `AQUA_UI_KIT.md` (contratos especializados Aqua), `ADDING_GAMES.md` (integração de jogos), `ASSET_GUIDELINES.md` (assets) e `docs/audits/` (evidências históricas).

A nomenclatura oficial de plataforma e sistemas vem de `PROJECT_VISION.md`; `DESIGN_SYSTEM.md` registra os rótulos exibidos e os IDs internos correspondentes. Preserve nomes históricos, identificadores e dados; atualizações de rótulos visíveis exigem autorização explícita e não renomeiam IDs ou preferências.

Separe contrato vigente, planejamento, decisão e evidência; use referências cruzadas em vez de cópias de estados voláteis. Preserve histórico e relacione explicitamente decisões substituídas. Código implementado não comprova aprovação. Documentação não substitui Context Verification; registre lacunas sem preenchê-las por suposição.

Cada informação tem uma fonte autoritativa. Consumidores devem derivar informações dessa fonte. Para jogos, o registro `APPS` é a referência do catálogo; traduções e assets são fontes auxiliares legítimas. Não duplicar listas, defaults, flags, CSS ou handlers por jogo quando um contrato compartilhado resolve a necessidade.

DRY não significa tornar todos os runtimes iguais: código específico de motor, coordenadas, APIs de áudio, armazenamento e ações internas pertence ao adapter apropriado. Compartilhar responsabilidades externas, não forçar abstrações incompatíveis.

## 3. Fluxo padrão por fase

1. **Audit:** mapear código real, dependências, consumidores, comportamento aprovado e riscos. Quando a etapa for read-only, não editar arquivos, nem recompilar ou atualizar cache.
2. **Planning:** delimitar escopo, arquitetura, critérios de aceitação e não regressão.
3. **Centralization:** escolher a fonte de verdade e interfaces comuns.
4. **Migration:** migrar um piloto quando útil; reutilizar o mesmo caminho para os demais.
5. **Testing:** verificar execução real quando possível; registrar testes manuais, automatizados, estáticos e limitações separadamente.
6. **Documentation:** atualizar guias, decisões, roadmap e dívidas técnicas; confirmar o diff.

O rigor é proporcional ao risco e à complexidade. Uma auditoria pode concluir que nenhuma alteração funcional é necessária; não exigir implementação artificial. Nenhum agente inicia automaticamente a fase seguinte.

### Fluxo organizacional complementar

O fluxo técnico acima descreve a progressão de trabalho no repositório. A coordenação entre papéis segue, quando aplicável: Context & Audit → Discussion & Strategy → Simulation (if relevant) → Approval → Implementation → Validation → Documentation, Closure & Operations. DIEV (Steve Jobs), CEO, Founder & Creative Director, mantém autoridade final; Jony Ive, Chief Design & Strategy Officer, especifica e revisa; Andy Hertzfeld (Codex), Lead Software Engineer, executa; Tim Cook (Cloudy), Chief Operating Officer, coordena operações e continuidade. Esta camada não substitui o fluxo técnico, os critérios de fase ou autorização explícita.

### Verificação, lacuna e bloqueio

- **Verificação obrigatória:** operação preliminar já incluída na tarefa autorizada; executá-la não exige nova aprovação.
- **Lacuna de evidência:** dado não comprovado; registrar limite e prosseguir com as partes autorizadas independentes.
- **Bloqueio real:** impedimento concreto que torna impossível ou insegura a parte afetada.
- **Decisão fora do escopo:** requer autorização adicional para aquela decisão, sem bloquear trabalho autorizado não dependente dela.

Não enfraquecer preservação de dados, limites de escopo ou autoridade de aprovação.

### Definition of Done

Uma fase pode encerrar quando objetivos e escopo estão definidos, arquitetura relevante compreendida, decisões aprovadas, implementações necessárias realizadas quando justificadas, testes relevantes executados, regressões resolvidas ou explicitamente aceitas, limitações/dívidas registradas, documentação consistente, encerramento autorizado por DIEV e checkpoint realizado quando justificado e autorizado. Correção pontual aprovada não encerra automaticamente o domínio. Auditoria sem necessidade de mudança é resultado válido. Use `ROADMAP.md` para classificação oficial de estados; não replique sua tabela aqui.

### Atomic Development Tasks (ADT)

ADT combina planejamento abrangente com implementação delimitada, validação incremental e progressão controlada:

- **Comprehensive Planning:** auditorias e planejamento podem cobrir domínios relacionados, arquitetura, dependências, alternativas e consequências.
- **Limited Scope:** cada tarefa de implementação identifica objetivo, escopo autorizado, restrições e critérios de conclusão.
- **Atomic Execution:** dividir trabalho complexo em unidades coerentes quando isso melhorar qualidade, confiabilidade ou conclusão.
- **Incremental Validation:** verificar cada lote proporcionalmente antes de avançar para etapas dependentes.
- **Dependency Preservation:** manter alterações interdependentes juntas quando separá-las comprometer consistência ou integridade.
- **Proportional Complexity:** ajustar a divisão à complexidade e ao risco; não fragmentar trabalho simples nem criar burocracia desnecessária.
- **Controlled Progression:** nenhum agente inicia etapa não autorizada automaticamente.

Uma tarefa atômica possui, quando aplicável, objetivo, escopo autorizado, dependências, restrições, critérios de aceitação, verificações proporcionais, entrega identificável e registro de evidências/limitações. “Atômica” não significa necessariamente pequena: pode abranger múltiplos arquivos, tecnologias ou módulos quando necessários ao mesmo objetivo; não se impõem limites artificiais de arquivos, linhas ou operações.

ADT complementa e não substitui Context Verification, Simulation Method, Evidence-Based Debugging, Non-Regression, Browser Testing, SSOT/DRY, Documentation SSOT, Definition of Done ou Internal Communication Protocol. Lote concluído não encerra automaticamente a fase, tarefa atômica não implica commit e checkpoints continuam sujeitos à autorização de DIEV.

## 4. Simulation Method — obrigatório para refinamento visual de precisão

Método consolidado com o BLISS Games Visual Lab:

1. Solicitar ao Codex uma extração read-only dos valores reais: markup, CSS, SVG, caminhos dos assets, fontes, estados, dimensões, regras por tema e breakpoints. Incluir precedência e seletores relevantes.
2. Construir uma simulação interativa fiel ao código real, preferencialmente independente/offline quando necessário. Se faltar um asset ou valor, sinalizar a diferença; não apresentar estimativa como reprodução fiel.
3. DIEV ajusta parâmetros, visualiza estados e aprova valores concretos.
4. Enviar ao Codex os valores aprovados, seus destinos reais e o escopo exato; não delegar redesign espontâneo.
5. Validar o resultado no BLISS, incluindo outros temas e tamanhos relevantes. Registrar os parâmetros aprovados.

Uma simulação não substitui o runtime real. A fidelidade do simulador depende da extração e dos assets corretos.

### 4.1 Visual Lab Escalation Protocol — defeitos visuais recorrentes

Quando o mesmo defeito visual reaparecer após uma correção, avaliar imediatamente a escalada ao Visual Lab. Se o defeito persistir após a segunda tentativa de correção, suspender novas alterações especulativas. Uma tentativa conta como uma alteração direcionada seguida de verificação, não como cada execução individual do teste.

Sequência obrigatória:

1. Identificar e descrever precisamente o defeito recorrente e suas condições de reprodução.
2. Andy realiza uma extração técnica read-only do runtime real, sem corrigir durante a extração.
3. Jony constrói um Visual Lab fiel à extração.
4. DIEV experimenta, compara e aprova parâmetros concretos.
5. Implementar os parâmetros aprovados nas regras canônicas do projeto.
6. Fazer validação técnica e comparação visual do produto com a referência aprovada.
7. DIEV concede o aceite final e os resultados são registrados na documentação.

A extração inclui, quando pertinente, DOM, CSS e ordem da cascata, regras concorrentes, estilos computados e pseudo-elementos, box model, coordenadas, stacking, tokens, dimensões, estados, assets e capturas em condições controladas. O Visual Lab deve permitir editar, comparar, restaurar e exportar os parâmetros relevantes à decisão.

Em validações de precisão, desativar CRT, scanlines e glow somente quando esses efeitos interferirem na leitura dos pixels. Preservar a Browser Testing Policy e a Visual Validation Policy. A aprovação do Visual Lab aprova a referência, não a implementação no produto.

## 5. Mandatory Browser Testing Policy

**Regra obrigatória em todo prompt do Codex que envolva teste funcional ou visual.**

- Utilizar exclusivamente navegador virtual isolado, Playwright, Chromium headless ou outro ambiente de automação que não interfira no computador do usuário.
- Nunca utilizar Computer Use/CUA no desktop físico/local do usuário, consultar seu inventário de janelas, capturar o desktop físico, controlar mouse/teclado, interagir com janelas abertas ou roubar foco.
- Se o ambiente isolado não estiver disponível ou não acessar o servidor, executar verificações estáticas e entregar a validação manual ao usuário; nunca usar o desktop físico como fallback.
- Usar perfis e dados de teste isolados. Não enviar pontuações falsas ao leaderboard de produção, nem alterar saves ou preferências reais.
- Informar exatamente o que foi testado: browser, perfil, origem, limitações e resultado. Um `node --check` não comprova mouse, áudio ou renderização.

## 6. Protocolo de comunicação interna

Toda comunicação interna relacionada ao BLISS começa com cabeçalho em inglês:

```text
From: Remetente e cargo
To: Destinatários principais
Subject: Assunto
```

Quando relevante, podem ser incluídos `CC`, `Authorized by`, `Specification`, `Execution`, `Review`, `Reference` e `Status`. Use nomes institucionais: DIEV — Steve Jobs; Jony Ive; Andy Hertzfeld (Codex); Tim Cook (Cloudy). O corpo pode usar o idioma apropriado.

O protocolo se aplica a solicitações, relatórios, prompts, revisões e discussões estratégicas. Não invente autorização, destinatários ou responsabilidades; proposta não é decisão aprovada; autoria da especificação não é autoridade de aprovação. `CC` é apenas informativo e não prova que a mensagem foi efetivamente encaminhada. Mantenha a comunicação natural, sem formalidade desnecessária. Esta seção é a fonte autoritativa; `AGENTS.md` mantém apenas referência operacional concisa e `DECISIONS.md` registra a aprovação.

## 7. Evidence-Based Debugging

Quando um bug persistir, reproduzir e localizar a camada responsável antes de corrigir. Comparar com uma versão funcional no Git, inspecionar eventos, estado, DOM/Shadow DOM, estilos computados, APIs e lifecycle. Não repetir uma alteração especulativa que já falhou.

Se não houver navegador isolado, fornecer um snippet compacto e reversível para o usuário coletar evidências. Ele deve ter instruções de instalação, exportação e cleanup; não modificar arquivos, dados ou configurações permanentes. Não silenciar erros reais para aparentar sucesso.

Distinguir causa confirmada, hipótese, correção proposta e resultado validado. Exemplos históricos: cursor do DOOM definido inline pelo Emscripten; cliques Ruffle interceptados pelo Desktop ao atravessar Shadow DOM; slider quebrado por seletores de IDs legados.

Atalho de depuração do Games: `Shift+G` abre o diálogo compartilhado de erro de runtime com uma mensagem de teste. Ele não altera o estado do jogo e é ignorado quando o foco está em um campo editável.

## 8. Non-Regression Policy

Preservar funcionalidades, visual, dados e decisões aprovadas. Não limpar storage, alterar IDs, caminhos de save, reescrever motores ou atualizar dependências sem necessidade demonstrada. Não remover código legado até investigar referências diretas, dinâmicas e necessidades de migração.

Testar a alteração e suas fronteiras: runtime afetado, infraestrutura compartilhada e outros runtimes representativos. Não exigir que todos os jogos implementem a mesma capacidade; unsupported deve permanecer claramente indisponível.

## 9. Build e execução local

Fluxo conhecido no projeto:

```sh
node scripts/build-js-bundle.mjs
node --check assets/js/bliss98.bundle.js
git diff --check
```

Verificar também a sintaxe dos módulos alterados. Atualizar o identificador de cache em `index.html` quando o bundle ou os recursos correspondentes exigirem. Não recompilar durante auditorias read-only.

Servidor de desenvolvimento/prévia conhecido: `http://127.0.0.1:4173/`, iniciado pelo fluxo local `Run BLISS locally.bat` quando disponível. A configuração Playwright em `tests/playwright.config.mjs` usa Chromium headless isolado e inicia `scripts/serve-local.mjs` em `127.0.0.1:4174`; o servidor lê `BLISS_PORT` e usa 4173 como padrão. Assim, 4174 é a porta de teste configurada, não uma porta universal para toda execução de teste. Não presumir acesso do sandbox ao localhost do usuário. O protocolo `file://` não equivale ao HTTP; algumas limitações dos jogos são específicas desse ambiente.

## 10. Checklist e relatório

Todo relatório deve incluir escopo, causa e evidência, arquivos/funções alterados, comportamento preservado, testes efetivamente feitos, limitações e próximos passos. Use estados separados: passou, falhou, pendente e N/A. N/A requer capacidade indisponível ou situação não aplicável, não um bug não resolvido.

Um build verde não encerra uma fase funcional. A aprovação vem da evidência de execução disponível e da decisão de DIEV.

### Tipos de evidência

- **Static Verification:** inspeção de código, configuração, documentação ou sintaxe sem execução funcional.
- **Automated Functional Verification:** comportamento exercitado por automação.
- **Automated Geometry Verification:** medidas automatizadas; não equivale a revisão estética.
- **Manual Functional Validation:** fluxo exercitado por DIEV/usuário, com escopo relatado.
- **Manual Visual Approval:** aprovação visual explícita de DIEV.
- **Final Phase Approval:** decisão explícita de encerramento por DIEV.

Não converter um tipo de evidência em outro nem generalizar além do cenário coberto.

### Gate local

`tests/gate-local.sh` executa a suíte Playwright definida em `tests/`, os verificadores de assets do Game Registry, Application Registry, Aqua Game Window Shell e refinamentos Aqua UI Kit, além de `node --check` nos testes/configuração/bundle e `git diff --check` do escopo `docs/ROADMAP.md` e `tests/` (inclui arquivos de teste não rastreados). É um gate local de prevenção de regressões nesse escopo declarado; não valida visualmente, não substitui aprovação manual e não valida automaticamente todos os arquivos alterados. Executar somente quando autorizado e com Chromium isolado disponível.


### Playwright trace em diagnósticos

Na investigação U.5-S5.3, a gravação contínua (--trace on) aumentou o custo e os artefatos: o caso mínimo de login passou sem trace em cerca de 6,8 s, enquanto com trace excedeu 15 s; Monitor Colors/gray4 com trace chegou a 90 s e produziu aproximadamente 129 MB em 606 recursos. Isso documenta a sobrecarga observada nesses cenários, sem provar a causa de todos os timeouts. Isolar um cenário por execução, evitar --trace on na suíte inteira, preferir trace em falha quando compatível, limitar volume e gravar traces fora do repositório. Não aumentar timeouts indiscriminadamente nem encerrar o runner à força para aparentar aprovação.

## 11. Technical Debt Backlog

Registrar pendências adiadas em [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md), com ID estável, prioridade, evidências, fase de destino, estado e critério de conclusão. Não resolver pendências fora do escopo apenas para deixar o código mais elegante. Revisitar o backlog nas fases responsáveis.

Prioridades: P0 crítica (funcionamento/dados), P1 alta (bloqueio de arquitetura/fase), P2 média (dívida planejada), P3 baixa (limpeza/otimização condicional).

## 12. Modelo de prompt de implementação

```text
BLISS — Phase <id>: <objetivo>
From: Remetente e cargo
To: Destinatários principais
Subject: Assunto
CC: (somente quando relevante)
Authorized by: (quando aplicável)
Specification: (quando aplicável)
Execution: (quando aplicável)
Review: (quando aplicável)
Reference: (quando aplicável)
Status: (quando aplicável)
Contexto e evidências
Escopo e comportamento esperado
Contratos e fontes de verdade a reutilizar
Restrições / Non-Regression Policy
Mandatory Browser Testing Policy (incluir integralmente o texto vigente da Seção 5; não substituir por resumo)
Validação e relatório final
Não avançar automaticamente para a próxima fase
```

Para auditorias ou extrações, incluir READ-ONLY e proibição explícita de alterar arquivos, build e cache. Para mudanças visuais, incluir valores aprovados pelo Simulation Method.

## 13. Context Verification Policy

Antes de decidir com base em trabalhos anteriores, consulte as fontes originais. `docs/ROADMAP.md` é a fonte canônica do planejamento. Verifique a versão e a integridade dos arquivos usados, incluindo Visual Labs, JSONs, assets, relatórios e documentos de arquitetura quando aplicável.

Não substitua informações ausentes por suposições e não presuma aprovações, valores aprovados, decisões de design ou etapas concluídas. Se um dado essencial não puder ser recuperado com segurança, solicite a DIEV o arquivo ou contexto original; não implemente trabalho dependente desse dado.

Esta política vale para código, documentação, Visual Labs, JSONs, assets, relatórios, decisões de arquitetura e todos os demais materiais do projeto.

## 14. Universal Floating Dialog Policy

BLISS-owned dialogs should use reusable, nonmodal floating surfaces by default so other apps remain interactive; avoid a full-desktop blocking backdrop. Reuse the approved floating-dialog and Window Manager infrastructure, with theme-aware styling. Migrate consumers gradually only within an authorized scope; do not build a parallel dialog stack or convert menus, tooltips, selectors or file pickers into dialogs. Destructive actions always retain an explicit user decision. Browser-native and third-party runtime dialogs remain outside BLISS control and must be identified separately.
