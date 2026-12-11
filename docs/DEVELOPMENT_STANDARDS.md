# BLISS — Development Standards

**Versão inicial:** 2026-12-09. Regras de trabalho aprovadas e orientações para manutenção.

## 1. Papéis e autoridade

DIEV é responsável pela visão, direção artística, prioridades e aprovação final. ChatGPT auxilia planejamento, prompts, análise, simulações e organização das fases. Codex inspeciona o código, implementa o escopo solicitado e relata evidências. O usuário valida manualmente o site quando necessário.

Não iniciar fases futuras automaticamente, não modificar design aprovado por conveniência e não confundir uma sugestão com autorização. Se uma alteração exige decisão estética ou de produto fora do escopo, apresentar a proposta antes de implementar.

## 2. Single Source of Truth (SSOT) e DRY

Cada informação tem uma fonte autoritativa. Consumidores devem derivar informações dessa fonte. Para jogos, o registro `APPS` é a referência do catálogo; traduções e assets são fontes auxiliares legítimas. Não duplicar listas, defaults, flags, CSS ou handlers por jogo quando um contrato compartilhado resolve a necessidade.

DRY não significa tornar todos os runtimes iguais: código específico de motor, coordenadas, APIs de áudio, armazenamento e ações internas pertence ao adapter apropriado. Compartilhar responsabilidades externas, não forçar abstrações incompatíveis.

## 3. Fluxo padrão por fase

1. **Audit:** mapear código real, dependências, consumidores, comportamento aprovado e riscos. Quando a etapa for read-only, não editar arquivos, nem recompilar ou atualizar cache.
2. **Planning:** delimitar escopo, arquitetura, critérios de aceitação e não regressão.
3. **Centralization:** escolher a fonte de verdade e interfaces comuns.
4. **Migration:** migrar um piloto quando útil; reutilizar o mesmo caminho para os demais.
5. **Testing:** verificar execução real quando possível; registrar testes manuais, automatizados, estáticos e limitações separadamente.
6. **Documentation:** atualizar guias, decisões, roadmap e dívidas técnicas; confirmar o diff.

## 4. Simulation Method — obrigatório para refinamento visual de precisão

Método consolidado com o BLISS Games Visual Lab:

1. Solicitar ao Codex uma extração read-only dos valores reais: markup, CSS, SVG, caminhos dos assets, fontes, estados, dimensões, regras por tema e breakpoints. Incluir precedência e seletores relevantes.
2. Construir uma simulação interativa fiel ao código real, preferencialmente independente/offline quando necessário. Se faltar um asset ou valor, sinalizar a diferença; não apresentar estimativa como reprodução fiel.
3. DIEV ajusta parâmetros, visualiza estados e aprova valores concretos.
4. Enviar ao Codex os valores aprovados, seus destinos reais e o escopo exato; não delegar redesign espontâneo.
5. Validar o resultado no BLISS, incluindo outros temas e tamanhos relevantes. Registrar os parâmetros aprovados.

Uma simulação não substitui o runtime real. A fidelidade do simulador depende da extração e dos assets corretos.

## 5. Mandatory Browser Testing Policy

**Regra obrigatória em todo prompt do Codex que envolva teste funcional ou visual.**

- Utilizar exclusivamente navegador virtual isolado, Playwright, Chromium headless ou outro ambiente de automação que não interfira no computador do usuário.
- Nunca utilizar Computer Use/CUA no desktop físico/local do usuário, consultar seu inventário de janelas, capturar o desktop físico, controlar mouse/teclado, interagir com janelas abertas ou roubar foco.
- Se o ambiente isolado não estiver disponível ou não acessar o servidor, executar verificações estáticas e entregar a validação manual ao usuário; nunca usar o desktop físico como fallback.
- Usar perfis e dados de teste isolados. Não enviar pontuações falsas ao leaderboard de produção, nem alterar saves ou preferências reais.
- Informar exatamente o que foi testado: browser, perfil, origem, limitações e resultado. Um `node --check` não comprova mouse, áudio ou renderização.

## 6. Evidence-Based Debugging

Quando um bug persistir, reproduzir e localizar a camada responsável antes de corrigir. Comparar com uma versão funcional no Git, inspecionar eventos, estado, DOM/Shadow DOM, estilos computados, APIs e lifecycle. Não repetir uma alteração especulativa que já falhou.

Se não houver navegador isolado, fornecer um snippet compacto e reversível para o usuário coletar evidências. Ele deve ter instruções de instalação, exportação e cleanup; não modificar arquivos, dados ou configurações permanentes. Não silenciar erros reais para aparentar sucesso.

Distinguir causa confirmada, hipótese, correção proposta e resultado validado. Exemplos históricos: cursor do DOOM definido inline pelo Emscripten; cliques Ruffle interceptados pelo Desktop ao atravessar Shadow DOM; slider quebrado por seletores de IDs legados.

Atalho de depuração do Games: `Shift+G` abre o diálogo compartilhado de erro de runtime com uma mensagem de teste. Ele não altera o estado do jogo e é ignorado quando o foco está em um campo editável.

## 7. Non-Regression Policy

Preservar funcionalidades, visual, dados e decisões aprovadas. Não limpar storage, alterar IDs, caminhos de save, reescrever motores ou atualizar dependências sem necessidade demonstrada. Não remover código legado até investigar referências diretas, dinâmicas e necessidades de migração.

Testar a alteração e suas fronteiras: runtime afetado, infraestrutura compartilhada e outros runtimes representativos. Não exigir que todos os jogos implementem a mesma capacidade; unsupported deve permanecer claramente indisponível.

## 8. Build e execução local

Fluxo conhecido no projeto:

```sh
node scripts/build-js-bundle.mjs
node --check assets/js/bliss98.bundle.js
git diff --check
```

Verificar também a sintaxe dos módulos alterados. Atualizar o identificador de cache em `index.html` quando o bundle ou os recursos correspondentes exigirem. Não recompilar durante auditorias read-only.

Servidor local conhecido: `http://127.0.0.1:4173/`, iniciado pelo fluxo local `Run BLISS locally.bat` quando disponível. Não presumir acesso do sandbox ao localhost do usuário. O protocolo `file://` não equivale ao HTTP; algumas limitações dos jogos são específicas desse ambiente.

## 9. Checklist e relatório

Todo relatório deve incluir escopo, causa e evidência, arquivos/funções alterados, comportamento preservado, testes efetivamente feitos, limitações e próximos passos. Use estados separados: passou, falhou, pendente e N/A. N/A requer capacidade indisponível ou situação não aplicável, não um bug não resolvido.

Um build verde não encerra uma fase funcional. A aprovação vem da evidência de execução disponível e da decisão de DIEV.

## 10. Technical Debt Backlog

Registrar pendências adiadas em [TECHNICAL_DEBT.md](TECHNICAL_DEBT.md), com ID estável, prioridade, evidências, fase de destino, estado e critério de conclusão. Não resolver pendências fora do escopo apenas para deixar o código mais elegante. Revisitar o backlog nas fases responsáveis.

Prioridades: P0 crítica (funcionamento/dados), P1 alta (bloqueio de arquitetura/fase), P2 média (dívida planejada), P3 baixa (limpeza/otimização condicional).

## 11. Modelo de prompt de implementação

```text
BLISS — Phase <id>: <objetivo>
Contexto e evidências
Escopo e comportamento esperado
Contratos e fontes de verdade a reutilizar
Restrições / Non-Regression Policy
Mandatory Browser Testing Policy (incluir integralmente)
Validação e relatório final
Não avançar automaticamente para a próxima fase
```

Para auditorias ou extrações, incluir READ-ONLY e proibição explícita de alterar arquivos, build e cache. Para mudanças visuais, incluir valores aprovados pelo Simulation Method.

## 12. Context Verification Policy

Antes de decidir com base em trabalhos anteriores, consulte as fontes originais. `docs/ROADMAP.md` é a fonte canônica do planejamento. Verifique a versão e a integridade dos arquivos usados, incluindo Visual Labs, JSONs, assets, relatórios e documentos de arquitetura quando aplicável.

Não substitua informações ausentes por suposições e não presuma aprovações, valores aprovados, decisões de design ou etapas concluídas. Se um dado essencial não puder ser recuperado com segurança, solicite a DIEV o arquivo ou contexto original; não implemente trabalho dependente desse dado.

Esta política vale para código, documentação, Visual Labs, JSONs, assets, relatórios, decisões de arquitetura e todos os demais materiais do projeto.

## 13. Universal Floating Dialog Policy

BLISS-owned dialogs should use reusable, nonmodal floating surfaces by default so other apps remain interactive; avoid a full-desktop blocking backdrop. Reuse the approved floating-dialog and Window Manager infrastructure, with theme-aware styling. Migrate consumers gradually only within an authorized scope; do not build a parallel dialog stack or convert menus, tooltips, selectors or file pickers into dialogs. Destructive actions always retain an explicit user decision. Browser-native and third-party runtime dialogs remain outside BLISS control and must be identified separately.
