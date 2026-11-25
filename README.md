# VemPraEJA — implantação institucional no GEATI

O VemPraEJA ajuda jovens e adultos a encontrar escolas de EJA em Camboriú e Balneário Camboriú, comparar níveis e turnos, consultar o mapa e falar diretamente com a instituição escolhida.

O projeto foi desenvolvido no contexto do Instituto Federal Catarinense (IFC), em parceria com instituições públicas da região. Esta versão foi preparada para hospedagem institucional pelo GEATI. A interface oferece mapa, filtros, detalhes das escolas e recursos de acessibilidade. A equipe autorizada mantém os dados pelo painel e consulta métricas agregadas e relatórios.

Para instalar no servidor, comece pela [sequência inicial do manual do GEATI](docs/IMPLANTACAO-GEATI.md#sequência-inicial). Ela inclui configuração, inicialização e criação do primeiro administrador.

O público pode consultar níveis, turnos, fotos e auxílios e usar geolocalização opcional para ordenar as escolas por distância. Estão disponíveis VLibras, alto contraste, ajuste de texto e leitura em voz alta. A equipe administrativa gerencia as escolas e acompanha métricas agregadas, CSV, relatório para impressão/PDF e retrospectiva. Mudanças de cadastro no painel entram em vigor sem nova versão do código.

Esta versão não realiza pré-inscrição e não coleta nome, CPF, e-mail, telefone, endereço ou mensagens dos visitantes. O último passo abre o WhatsApp oficial da escola com um texto inicial preenchido; quando ele não está cadastrado, a interface oferece separadamente o contato geral de contingência do VemPraEJA. A conversa e a eventual matrícula acontecem fora da plataforma.

## Arquitetura

```text
Navegador ──HTTPS──> proxy institucional ──HTTP──> app Next.js :3000
                                                    │
                                                    ├── API integrada e autenticação
                                                    └── PostgreSQL :5432 (rede Docker interna)
Navegador ─────────────────────────────────────────────> WhatsApp / OpenStreetMap
```

- Next.js 16.4.6, React 19 e TypeScript: interface pública, painel e API.
- PostgreSQL 17: escolas, turnos, auxílios, contas administrativas, sessões e métricas agregadas.
- Leaflet instalado no projeto: mapa interativo, sem JavaScript/CSS de CDN.
- Docker Compose: `app`, `db` e o serviço efêmero `migrate`.
- Volume `postgres_data`: persistência independente dos contêineres.

O frontend usa a API integrada do Next.js. Operações administrativas validam sessão, CSRF, autorização e dados de entrada. A implantação utiliza um PostgreSQL novo e começa com o catálogo vazio.

Mais detalhes: [arquitetura](docs/ARQUITETURA.md), [fluxo de dados](docs/FLUXO-DE-DADOS.md), [testes locais](docs/TESTES-LOCAIS.md) e [manual do GEATI](docs/IMPLANTACAO-GEATI.md).

## Requisitos

- Docker Engine 24+ e Docker Compose v2.
- Proxy reverso institucional com domínio e certificado HTTPS.
- Espaço persistente para o volume PostgreSQL e para backups externos ao host.
- Acesso de saída dos navegadores ao provedor de mapas e ao WhatsApp.
- Acesso de saída da aplicação ao Azure Speech por HTTPS.
- Node.js 24 apenas para desenvolvimento fora do Docker.

CPU, memória, domínio, política de backup, retenção de logs e janela de manutenção devem ser confirmados pelo GEATI antes da produção. Como ponto inicial para homologação, reservar 2 vCPU, 2 GB de RAM e 10 GB persistentes, medindo o consumo real antes de fixar limites.

## Instalação com Docker

1. Em produção, copie `.env.example` para `.env`, substitua todos os valores de exemplo e defina `APP_ORIGIN` com a origem HTTPS final, sem barra no fim.
2. Na implantação do GEATI, preencha obrigatoriamente `AZURE_SPEECH_KEY` e `AZURE_SPEECH_REGION`. A equipe responsável pelo projeto fornece esses valores por canal privado; nunca os registre no GitHub, em chamados públicos ou na documentação.
3. Para um banco local novo, execute `./scripts/configurar-ambiente-local.sh`; o script gera senhas e chaves criptograficamente seguras, protege o arquivo e usa `http://localhost:3000`. Ele não substitui um `.env` existente sem a opção explícita `--force`.
4. Suba a aplicação:

```bash
docker compose up -d --build --wait
docker compose ps
curl --fail http://127.0.0.1:3000/api/health
```

O serviço `migrate` cria o papel de privilégio mínimo e aplica apenas migrations ainda não registradas. Ele não derruba, recria nem limpa o banco. O PostgreSQL não publica porta no host; a aplicação escuta somente em `127.0.0.1:${APP_PORT:-3000}` para uso pelo proxy reverso.

O banco começa sem escolas, turnos ou auxílios fictícios. Esses dados são cadastrados pelo painel. O site público informa adequadamente quando ainda não há escolas disponíveis.

### Primeira conta administrativa

Após as migrations:

```bash
docker compose run --rm migrate npm run admin -- create admin@bc.sc.gov.br
```

O GEATI deve criar essa primeira conta, definir uma senha forte e repassar as credenciais à equipe responsável pelo projeto por canal privado. A senha é lida sem aparecer no terminal, deve ter ao menos 12 caracteres e é armazenada com bcrypt, custo 12. Não existe senha padrão e nenhuma senha deve ser registrada no GitHub ou em chamado público. Para redefinir ou desativar:

```bash
docker compose run --rm migrate npm run admin -- reset admin@bc.sc.gov.br
docker compose run --rm migrate npm run admin -- deactivate admin@bc.sc.gov.br
```

O painel permanece deliberadamente bloqueado abaixo de 768 px.
Após configurar o domínio e o HTTPS, acesse o site pela origem definida em `APP_ORIGIN` e o painel pelo caminho `/admin`.

## Variáveis de ambiente

| Variável | Obrigatória | Uso |
|---|---:|---|
| `MIGRATION_DB_PASSWORD` | sim | conta proprietária, usada somente por migrations/rotinas operacionais |
| `APP_DB_PASSWORD` | sim | conta de privilégio mínimo usada pelo app |
| `APP_ORIGIN` | sim | validação de Origin/CSRF, por exemplo `https://eja.exemplo.edu.br` ou `http://localhost:3000` em teste |
| `RATE_LIMIT_SECRET` | sim | pseudonimização temporária em memória para limitar APIs públicas |
| `LOGIN_RATE_LIMIT_SECRET` | sim | chave separada para limitar tentativas de login |
| `TRUST_PROXY` | sim em proxy confiável | aceita um único IP válido em `X-Forwarded-For`; habilite somente quando o proxy sobrescrever o cabeçalho |
| `NEXT_PUBLIC_MAP_TILE_URL` | não | provedor de tiles no build; confirme termos e atribuição antes de alterar |
| `AZURE_SPEECH_KEY` / `AZURE_SPEECH_REGION` | sim na implantação do GEATI | voz neural fornecida pela equipe responsável por canal privado; a síntese do navegador permanece apenas como contingência para falha, indisponibilidade ou esgotamento da cota do Azure |

Não versionar `.env`, dumps, chaves, tokens ou dados exportados. Variáveis `NEXT_PUBLIC_*` são incorporadas no build e, portanto, nunca devem conter segredo.

## Banco e migrations

As migrations ficam em `database/migrations/` e são registradas em `schema_migrations`. Para aplicá-las manualmente:

```bash
docker compose run --rm migrate
```

Alterações do painel são transacionais e permanecem no volume. Não edite JSON nem faça novo deploy para cadastrar uma escola. Nenhum dado do Supabase antigo é importado.

## Backup, restauração e atualização

```bash
./scripts/geati/backup.sh /caminho/fora-do-repositorio
CONFIRM_RESTORE=SIM ./scripts/geati/restore.sh /caminho/backup.dump
./scripts/geati/update.sh
```

O script de atualização cria backup antes do build, executa migrations e só então recria o app. A restauração é destrutiva para o banco de destino e exige confirmação explícita; teste-a periodicamente em homologação. Cópias devem ficar fora do volume e seguir criptografia, retenção e controle de acesso institucionais.

## Proxy e HTTPS

O GEATI deve terminar TLS no proxy, encaminhar `Host`, `X-Forwarded-Proto` e substituir (não apenas acrescentar) `X-Forwarded-For`. Preserve streaming e os cabeçalhos de cache do Next.js. Um exemplo de Nginx está no [manual de implantação](docs/IMPLANTACAO-GEATI.md).

Não publique a porta 5432. Não exponha a porta 3000 além de loopback/rede do proxy.

## Segurança, privacidade e métricas

- Sessão administrativa em cookie `HttpOnly`, `Secure` em produção e `SameSite=Strict`.
- Token CSRF e validação de origem em todas as mutações administrativas.
- Senhas com bcrypt; queries parametrizadas; schemas Zod; rate limit de login persistido no banco.
- Métricas registram somente totais por dia/hora/evento/escola/nível/turno/página/dispositivo.
- Não há UUID de visitante, cookie analítico, perfil, mensagem ou IP no banco de métricas.
- `sessionStorage` é usado apenas para fluxo/acessibilidade e deduplicação temporária na aba.
- Logs do proxy e do Docker são responsabilidade operacional: minimizar campos, restringir acesso e definir retenção.

Um clique no WhatsApp é um encaminhamento, não prova conversa, matrícula ou vaga.

O contato geral `5547989074653` é mostrado somente quando a escola não possui WhatsApp válido e sempre é identificado como contingência, nunca como número oficial da unidade.

## OpenStreetMap

O padrão usa `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, atribuição visível, cache normal do navegador e sem prefetch/offline. A política oficial informa que o serviço é comunitário, sem SLA e pode bloquear uso inadequado: [OSMF Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/). Para tráfego institucional relevante, o GEATI deve avaliar um provedor com contrato/SLA ou tiles próprios antes da produção.

## Desenvolvimento e verificação

```bash
npm ci
npm run lint
npm test
npm run build
```

Use PostgreSQL convencional também no desenvolvimento. O Supabase CLI e o banco antigo não são necessários para a nova aplicação.

Para avaliar a aplicação inteira pelo navegador com Docker, siga [Testes locais](docs/TESTES-LOCAIS.md). Os endereços padrão são `http://localhost:3000` e `http://localhost:3000/admin`.

## Portas e integrações

| Origem | Destino | Necessidade |
|---|---|---|
| proxy institucional | app TCP 3000 | obrigatório, apenas rede local/loopback |
| app | db TCP 5432 | obrigatório, somente rede Docker `backend` |
| navegador | tiles HTTPS 443 | mapa; sujeito à política do provedor |
| navegador | `wa.me` HTTPS 443 | contato externo |
| app | Azure Speech HTTPS 443 | obrigatório na implantação do GEATI; síntese do navegador é contingência |

## Parâmetros institucionais

Domínio, certificados, limites de recursos, monitoramento, retenção de logs e frequência/guarda dos backups permanecem parametrizados para definição pelo GEATI durante a implantação. O mapa permanece em Leaflet/OpenStreetMap. As credenciais do Azure Speech são fornecidas pela equipe responsável por canal privado e devem ser configuradas pelo GEATI. A credencial atual utiliza cota acadêmica e não pressupõe contratação paga; se o Azure recusar a solicitação por cota ou indisponibilidade, o site usa a síntese de voz do navegador como contingência. Nenhuma dessas decisões exige acesso de alunos ao servidor.

## Créditos e origem

**Desenvolvimento: Edson Eduardo dos Santos**

Esta distribuição deriva de `Edson-Edu/vem-pra-eja`, com base de implantação `75e13b51f7dfc0c18ce1bab471e3e33588a12e0b` e revisão de segurança `30cb7b0`. O histórico de desenvolvimento permanece no projeto de origem, incluindo as contribuições anteriores do Ricci na refatoração de telas e nos recursos visuais. Consulte os [créditos, a licença e o código-fonte do VLibras](docs/VLIBRAS.md).
