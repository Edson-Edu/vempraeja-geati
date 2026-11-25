# Manual de implantação para o GEATI

## Checklist de homologação

- [ ] Revisar `.env` e guardar segredos no mecanismo institucional.
- [ ] Confirmar domínio, DNS, certificado e `APP_ORIGIN`.
- [ ] Garantir que 5432 não possui publicação externa.
- [ ] Executar migrations, criar `admin@bc.sc.gov.br` com senha forte e repassar as credenciais à equipe responsável por canal privado.
- [ ] Confirmar que o banco iniciou vazio e cadastrar uma escola real pelo painel.
- [ ] Testar login, cadastro/edição/ativação/exclusão de escola e persistência após reinício.
- [ ] Testar mapa Leaflet/OpenStreetMap, filtros, teclado, contraste, voz, VLibras e celulares.
- [ ] Verificar o acesso HTTPS do navegador ao CDN e aos serviços do [VLibras](VLIBRAS.md) usados na tradução.
- [ ] Solicitar `AZURE_SPEECH_KEY` e `AZURE_SPEECH_REGION` à equipe responsável por canal privado, configurá-los e validar a voz neural.
- [ ] Validar também a contingência de voz do navegador quando o Azure estiver indisponível ou sem cota.
- [ ] Configurar backups, cópia externa, monitoramento e retenção de logs.
- [ ] Fazer teste de restauração antes da produção.

## Sequência inicial

```bash
git clone https://github.com/Edson-Edu/vempraeja-geati.git vempraeja
cd vempraeja
(umask 077; cp .env.example .env)
# editar .env em canal seguro e preencher as credenciais do Azure Speech
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
docker compose logs --tail=100 migrate app db
curl --fail http://127.0.0.1:3000/api/health
docker compose run --rm migrate npm run admin -- create admin@bc.sc.gov.br
```

A porta do exemplo é 3000. Se alterar `APP_PORT` no `.env`, ajuste o proxy e as verificações com `curl`. Antes de iniciar, gere senhas e chaves exclusivas conforme a [tabela do README](../README.md#variáveis-de-ambiente). Use `docker compose config --quiet` para validar sem imprimir os valores.

O PostgreSQL é iniciado apenas com a estrutura. Não há importação do Supabase, seed de escolas ou WhatsApps provisórios.

As credenciais do Azure Speech são fornecidas pela equipe responsável pelo projeto e nunca devem ser enviadas pelo GitHub ou registradas em chamado público. A configuração do Azure faz parte da implantação do GEATI; a síntese do navegador existe somente como contingência para falha, indisponibilidade ou esgotamento da cota acadêmica.

O GEATI deve criar a primeira conta administrativa e repassar usuário e senha à equipe responsável por canal privado. Não registre a senha no repositório, na documentação ou em chamado público.

Não use `docker compose down -v` em produção: `-v` remove o volume do banco. Não execute `docker volume prune` no host sem inventário e backup verificado.

## Proxy Nginx de referência

Adapte ao padrão institucional:

```nginx
server {
  listen 443 ssl;
  server_name eja.exemplo.edu.br;
  ssl_certificate     /caminho/do/certificado.pem;
  ssl_certificate_key /caminho/da/chave.pem;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
  }
}
```

Com `TRUST_PROXY=true`, o app aceita um único IP válido em `X-Forwarded-For`. Configure o proxy para sobrescrever o cabeçalho e limite o acesso ao app à origem confiável. Sem proxy confiável, mantenha `TRUST_PROXY=false`; o limite passa a ser compartilhado.

## Atualização

Abra o checkout do novo repositório no Codex para desenvolver. Revise o diff,
execute os testes e crie o commit. Envie a versão aprovada ao GitHub, crie uma
tag anotada com `git tag -a TAG -m "Versão para homologação"` e publique apenas
essa tag com `git push origin TAG`. Informe ao GEATI a tag e o hash. Dados
escolares são atualizados diretamente pelo painel administrativo.

Em uma janela de manutenção:

```bash
git fetch origin --tags
git rev-parse HEAD
git switch --detach REF_APROVADA
./scripts/geati/update.sh
docker compose logs --tail=100 app migrate
curl --fail http://127.0.0.1:3000/api/health
```

Substitua `REF_APROVADA` pela tag ou pelo hash aprovado pela equipe. Registre o hash anterior para rollback. Uma publicação no GitHub disponibiliza o código; a atualização do servidor é executada pelo GEATI. O script cria um dump antes de alterar os contêineres. Use a mesma pasta de implantação, nome de projeto Compose e volume a cada atualização. Migrations devem ser compatíveis com a versão anterior durante a troca; mudanças destrutivas exigem procedimento separado e aprovação. A troca de uma única réplica do app pode causar uma interrupção breve.

## Backup e restauração

Agende `backup.sh` com usuário operacional restrito. Copie o dump para armazenamento externo criptografado, registre sucesso/falha e aplique a retenção institucional. O volume local não é backup.

Restauração deve ocorrer primeiro em homologação:

```bash
./scripts/geati/backup.sh /backup/antes-da-restauracao
CONFIRM_RESTORE=SIM ./scripts/geati/restore.sh /backup/vempraeja-AAAAMMDD.dump
```

O restore usa `--clean --if-exists`; portanto altera o banco alvo. Verifique host, arquivo, backup atual e janela antes de confirmar.

## Monitoramento

Agende, sob controle do GEATI, `docker compose run --rm -T migrate node scripts/geati/limpar-autenticacao.mjs`.
O comando remove sessões expiradas ou revogadas há mais de sete dias e
contadores de bloqueio que já perderam validade. Defina com o IFC os prazos de
retenção de métricas, logs e backups. Logs de proxy devem evitar corpos,
cookies, cabeçalhos de autorização e parâmetros desnecessários.

Monitorar pelo menos:

- estado/healthcheck dos contêineres;
- resposta de `/api/health`;
- uso do volume e crescimento do PostgreSQL;
- falhas/reinícios do app e do banco;
- resultado e idade do último backup;
- expiração do certificado;
- códigos 429/5xx sem registrar corpos sensíveis.

## Incidentes e rollback

1. Registrar o commit/imagem e horário.
2. Preservar logs necessários sob controle de acesso.
3. Se o banco continuar compatível com a versão anterior, selecione o hash anterior com `git switch --detach HASH_ANTERIOR`, execute `docker compose up -d --build --wait app` e confira `/api/health`. Preserve o volume.
4. Se migration incompatível alterou dados, parar app e seguir o procedimento de restauração aprovado.
5. Rotacionar segredos se houver suspeita de exposição e revogar sessões administrativas.

Se o app não iniciar, consulte `docker compose ps -a` e `docker compose logs --tail=100 db migrate app`. Se a verificação local funcionar e o domínio falhar, confira DNS, TLS e acesso do proxy à porta publicada. Se o login responder 403, confira `APP_ORIGIN` e o HTTPS. Se a saúde estiver normal e a voz neural falhar, valide região, credencial, cota e acesso HTTPS de saída sem imprimir a chave.

## Parâmetros definidos na implantação

O Compose permite que o GEATI defina no momento da implantação: domínio final, proxy, capacidade, política de egress, backup/RPO/RTO, observabilidade, retenção de logs e responsáveis por contas, atualizações e incidentes. O mapa utiliza Leaflet/OpenStreetMap. O Azure Speech deve ser configurado com as credenciais entregues pela equipe responsável por canal privado; não se pressupõe contratação paga, e a síntese do navegador cobre indisponibilidade ou esgotamento da cota acadêmica. SMTP não é necessário no fluxo atual.
