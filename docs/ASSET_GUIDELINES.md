# BLISS — Asset Guidelines

**Status:** referência oficial para organização e manutenção de assets.  
**Escopo:** todo o projeto BLISS, incluindo Bliss98, BlissOS e Bliss Aqua.

## Directory architecture

Assets pertencentes ao produto ficam sob `assets/`. Os diretórios canônicos atuais são:

| Diretório | Responsabilidade e subdiretórios atuais |
| --- | --- |
| `assets/apps/` | Recursos próprios de aplicativos: `contacts/` (`textures/`), `game-center/` (`frames/`, `ornaments/`, `ribbons/`, `textures/`) e `ical/` (`icons/`, `textures/`). |
| `assets/themes/` | Overrides de identidade visual: `aqua/` (`css/`, `dock/`, `icons/`, `textures/`), `bliss98/` (`icons/`) e `blissos/` (`dock/`, `icons/`). |
| `assets/shared/` | Recursos realmente compartilhados: `animations/`, `icons/`, `textures/`, `ui/`, `wallpapers/` e `Profile Pictures/`. |
| `assets/branding/` | Identidade do produto: `favicons/` e `logos/`. |
| `assets/media/` | Conteúdo de mídia: `audio/`, `music/`, `sounds/` e `videos/`; manifests ficam junto do domínio que os consome. |
| `assets/games/` | Pacotes próprios dos jogos: `doom/player/`, `dope-skate/`, `flashgames/<game-id>/` e `vc/`. Os seis jogos Flash têm pastas de ID em kebab-case e preservam seus subdiretórios `content/`. |
| `assets/js/` | Código e runtimes carregados pelo site: `modules/` (fontes e `order.json`), `ruffle/` e o bundle gerado `bliss98.bundle.js`. `game-modules/` é atualmente um diretório canônico vazio reservado; mantenha-o até uma decisão explícita mudar essa estrutura. |

O inventário físico completo e a distribuição atual de subpastas estão em `docs/audits/ASSET_INVENTORY_FINAL.json`. Não recrie raízes antigas como `assets/al images/`, `assets/icons/`, `assets/BlissOS/`, `assets/aqua/`, `assets/audio/`, `assets/music/`, `assets/sounds/`, `assets/videos/`, `assets/wallpapers/`, `assets/skate/`, `assets/flashgames/`, `assets/gifs/` ou `assets/siteicon/`.

## Naming convention

- Prefira nomes em minúsculas e `kebab-case`, com termos claros e semanticamente significativos.
- Use extensões padronizadas e verdadeiras para o formato do arquivo.
- Evite espaços, nomes temporários, abreviações ambíguas e sufixos como `final2`.
- Preserve exceções internas que façam parte de um pacote/runtime, nomes exigidos por terceiros, caminhos de compatibilidade e caminhos associados a persistência. Não renomeie o conteúdo interno de um jogo apenas para uniformizar a aparência dos nomes.

## Asset ownership and SSOT

- Recurso exclusivo de um aplicativo: `assets/apps/<app-id>/`.
- Recurso exclusivo de um tema: `assets/themes/<theme-id>/`.
- Recurso semanticamente compartilhado por consumidores: `assets/shared/`.
- Recurso exclusivo de um jogo ou de seu runtime: `assets/games/<game-id>/`.
- Código-fonte de runtime e módulos: `assets/js/modules/`; bundle compilado é saída gerada, não fonte de edição.
- Antes de criar uma cópia, localize o proprietário semântico existente e reutilize o caminho canônico quando adequado.

## Semantic deduplication

SHA-256 idêntico identifica conteúdo igual, mas não prova que dois caminhos tenham o mesmo papel. Antes de consolidar, verifique significado, consumidores, resolução por tema, possibilidade de evolução independente, dependências indiretas e caminhos dinâmicos. Preserve cópias semanticamente distintas mesmo quando seus bytes coincidirem; registre as justificativas no inventário ou relatório da fase.

## Runtime assets and persistence

Preserve a hierarquia e os caminhos relativos internos de DOOM, Ruffle, jogos Flash, GTA Vice City, Dope Skate e runtimes futuros. Inspecione HTML, manifests, URLs relativas, carregadores dinâmicos, caminhos dentro de binários e comportamento de armazenamento antes de mover ou renomear recursos.

DEC-034 é uma exceção aprovada especificamente para a migração dos SharedObjects do Antbuster e do Line Rider Beta 2. Ela não autoriza ignorar saves ou persistência em futuras migrações.

## Adding assets

1. Determine o proprietário semântico do recurso.
2. Procure equivalentes por nome, função e hash; investigue consumidores antes de concluir que são duplicatas.
3. Escolha o diretório canônico acima e aplique a convenção de nomes.
4. Atualize o registry, resolver, manifest ou consumidor apropriado usando sua fonte única de verdade.
5. Verifique caminhos exatos, capitalização, referências diretas, dependências indiretas e construções dinâmicas.
6. Atualize inventário e documentação quando a estrutura ou o contrato de ownership mudar.

### Profile Pictures

O diretório canônico é `assets/shared/Profile Pictures/`. Para adicionar ou remover uma foto, preserve os nomes e a capitalização reais dos arquivos, atribua ou retire um ID estável e atualize somente `PROFILE_PICTURE_REGISTRY` em `assets/js/modules/15-user-profile.js`. Registre em `presentation` o `fit` apropriado e, quando o enquadramento exigir, escala, posição e offsets; consumidores devem aplicar esses metadados sem listas próprias. Não mantenha listas paralelas no Installer, Login ou Settings e não dependa de enumeração de diretório em produção/GitHub Pages. Rode `node scripts/check-profile-picture-registry.mjs` para comparar o conjunto registrado aos arquivos locais com correspondência exata de caixa e validar metadados estáticos; valide o carregamento/naturalWidth dos registros no navegador isolado quando houver alteração de asset. Fotos sem consumidor registrado não ganham fallback implícito; o resolver usa um registro válido se o ID persistido estiver ausente.

Não crie um catálogo, fallback ou resolvedor paralelo para contornar o sistema existente.

## Removing and replacing assets

Uma ausência em busca textual não basta para justificar uma exclusão. Verifique código ativo, referências persistidas, templates, manifests, fallback por tema, carregamento por concatenação, dependências internas do pacote, URLs e histórico/saves. Compare tamanho e SHA-256, verifique destinos e faça um piloto quando a sincronização puder reverter alterações. Não restaure itens que DIEV tenha confirmado como removidos; registre-os como `ALREADY_REMOVED` se não houver consumidor ativo. Não remova duplicatas sem prova semântica e autorização para a fase.

## Development hygiene

- `.gitignore` deve cobrir metadados `.DS_Store`, caches de ferramentas e artefatos locais temporários, sem ignorar testes, fixtures ou recursos de build legítimos. Regras atuais do BLISS cobrem `.DS_Store`, capturas do Playwright CLI e bytecode/cache Python.
- Remova apenas artefatos gerados identificados e autorizados; não apague testes legítimos nem saídas necessárias para reproduzir uma auditoria.
- Preserve snapshots M.1, o plano M.2 original e relatórios históricos de migração.
- Depois de alterar fontes JavaScript, use `node scripts/build-js-bundle.mjs`, verifique a sintaxe do bundle e ajuste a versão de cache em `index.html` quando o recurso compilado mudar.
- Para mudanças em assets, valide os caminhos com os verificadores existentes e atualize hashes/inventários pertinentes.
- No iCloud Drive, não suponha que um movimento persistiu: confirme o estado local, migre em lotes pequenos, compare hashes e confirme que origem/destino não reverteram. Não ative ou pause a sincronização sem instrução de DIEV.

## Useful references

- `AGENTS.md` — regra permanente para consultar este guia antes de alterar assets.
- `docs/audits/ASSET_AUDIT.md` e `docs/audits/ASSET_INVENTORY.json` — snapshot e metodologia originais M.1, preservados.
- `docs/audits/ASSET_INVENTORY_FINAL.json` e `docs/audits/M5_FINAL_VALIDATION.md` — estado final e reconciliação da manutenção M.
- `docs/audits/M3.1_MIGRATION.md` through `docs/audits/M4_CLEANUP.md` — evidência detalhada das migrações.
