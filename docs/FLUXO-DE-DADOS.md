# Fluxo de dados e privacidade

## Visitante

1. A pessoa escolhe o nível de ensino.
2. O navegador consulta escolas ativas pela API do VemPraEJA.
3. O mapa exibe localização e informações institucionais.
4. A pessoa escolhe escola e turno.
5. O navegador monta um link `https://wa.me/` com o número oficial da escola e uma mensagem contextual.
6. Se não houver WhatsApp escolar válido, a interface informa isso e oferece, sem redirecionamento silencioso, o contato geral de contingência `5547989074653`.
7. O WhatsApp é aberto fora do VemPraEJA.

O site não solicita nem grava nome, CPF, idade, telefone, e-mail, endereço, conteúdo da conversa ou resultado da matrícula. O número do visitante não é conhecido pela plataforma.

```text
escolha local ──> consulta de escolas ──> detalhe ──> link wa.me
                                                       │
                                                       └── conversa externa
```

## Dados que permanecem

| Categoria | Exemplos | Finalidade | Retenção |
|---|---|---|---|
| escolas | nome, endereço, coordenadas, WhatsApp, turnos e auxílios | informação pública e contato | enquanto a instituição estiver cadastrada |
| administradores | e-mail institucional e hash de senha | manutenção autorizada | a desativação preserva o registro; definir prazo de exclusão |
| sessões | hash do token, CSRF, timestamps e expiração | autenticação | validade de 8 horas; novos logins limpam sessões expiradas ou revogadas há mais de 7 dias |
| limites de login | HMAC de IP técnico e e-mail informado, tentativas e horários | proteção de login | a janela de bloqueio não define a retenção; definir limpeza institucional |
| métricas agregadas | total por evento/dia/hora/escola/nível/turno | avaliação do serviço | definir prazo institucional |
| logs técnicos | requisições/erros conforme proxy e Docker | operação e segurança | definir minimização e prazo institucional |

## Métricas

Eventos permitidos: visita, seleção de nível, visualização do mapa, visualização da escola, chegada ao contato e clique no WhatsApp. A tabela armazena contadores agregados. Não existe ID de visitante, fingerprint, cookie analítico ou IP nessa tabela.

O endereço de rede pode ser processado momentaneamente em memória para rate limit e, no login, transformado com HMAC antes de compor a chave de limite. A aplicação não grava o IP em claro. O proxy pode gerar logs próprios, que devem ser configurados e governados pelo GEATI.

As estatísticas não podem ser apresentadas como pessoas únicas. “Clique no WhatsApp” significa somente que o link foi acionado; a plataforma não sabe se houve conversa, vaga ou matrícula.

O navegador usa `sessionStorage` para o fluxo e a deduplicação na aba. O tamanho de texto escolhido pode ficar em `localStorage` como preferência de acessibilidade, sem identificador de visitante. A administração usa cookie de sessão `HttpOnly`, `SameSite=Strict` e `Secure` na origem HTTPS.

A API aceita combinações predefinidas de página, evento e contexto. Quando o evento referencia uma unidade, o servidor confirma a escola ativa, o nível e o turno cadastrado quando enviado. O nome da escola vem do cadastro. O relatório trata os valores como texto e o CSV neutraliza células que poderiam ser interpretadas como fórmulas.

## Terceiros

- WhatsApp recebe a navegação somente após ação explícita do visitante e aplica seus próprios termos/política.
- O navegador solicita geolocalização com permissão. As coordenadas são usadas localmente para distância e enquadramento e ficam no `sessionStorage` da aba. O cache só é reaproveitado por até 10 minutos; isso não exclui automaticamente a entrada após esse prazo. O provedor de tiles recebe IP e requisições referentes às áreas visualizadas, inclusive quando o mapa é centralizado perto da pessoa.
- O navegador pode requisitar imagens a origens externas cadastradas no painel. Revise as origens e prefira URLs institucionais HTTPS.
- Ao ativar Libras, o navegador carrega o widget no VemPraEJA e o player Unity oficial pelo jsDelivr. Os serviços de tradução e dicionário recebem requisições técnicas e o texto selecionado. A contagem de uso do widget está desabilitada neste build. O GEATI deve validar essa comunicação no seu ambiente. Veja [origem e licença do VLibras](VLIBRAS.md).
- O GEATI deve configurar o Azure Speech com a equipe responsável. A rota Next.js `/api/voz` verifica a origem, limita requisições por origem técnica e limita o texto antes de chamar o serviço via HTTPS com credencial do servidor. O texto também pode vir de chamadas diretas à API. Se o serviço falhar, o navegador pode usar sua síntese de voz. A instituição deve avaliar o tratamento pelos fornecedores envolvidos.

IFC e GEATI devem definir os responsáveis pelo tratamento, o aviso ao público, os prazos para logs, sessões, limites de login, métricas e backups, e o procedimento de acesso e exclusão. Contatos e fotos escolares podem conter dados pessoais e devem ser validados antes da divulgação.

## Legado

Os serviços de pré-inscrição pertencem à versão histórica. O Compose GEATI usa somente o esquema em `database/migrations/`. A destinação de dados pessoais legados depende de autorização e política de retenção separadas.
