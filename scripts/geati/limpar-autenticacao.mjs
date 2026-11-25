import pg from "pg";
import { configuracaoBanco } from "../db-config.mjs";

const cliente = new pg.Client(configuracaoBanco("MIGRATION_DB"));
try {
  await cliente.connect();
  const sessoes = await cliente.query(
    "delete from public.sessoes_administrativas where expira_em < now() - interval '7 days' or revogada_em < now() - interval '7 days'",
  );
  const tentativas = await cliente.query(
    `delete from public.limites_login
     where janela_iniciada_em < now() - interval '15 minutes'
       and (bloqueado_ate is null or bloqueado_ate <= now())`,
  );
  console.log(`Sessões antigas removidas: ${sessoes.rowCount}. Limites expirados removidos: ${tentativas.rowCount}.`);
} finally {
  await cliente.end();
}
