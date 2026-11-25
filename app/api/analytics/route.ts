import type { NextRequest } from "next/server";
import { consultar } from "../../lib/server/db";
import { dispositivo, erroDaApi, json, lerJsonLimitado, origemPermitida } from "../../lib/server/http";
import { dentroDoLimite } from "../../lib/server/rate-limit";
import { eventoAnalyticsSchema } from "../../lib/validacao";

export async function POST(request: NextRequest) {
  if (!origemPermitida(request)) return json({ erro: "Origem não permitida." }, 403);
  if (!dentroDoLimite(request, "analytics", 120, 60_000)) return json({ erro: "Limite temporário atingido." }, 429);
  let corpo: unknown;
  try {
    corpo = await lerJsonLimitado(request, 2048);
  } catch (erro) {
    return json({ erro: "Corpo inválido." }, erro instanceof RangeError ? 413 : 400);
  }
  const validacao = eventoAnalyticsSchema.safeParse(corpo);
  if (!validacao.success) return json({ erro: "Evento inválido." }, 400);
  const { contexto, evento, pagina } = validacao.data;
  const escolaId = "escolaId" in contexto ? contexto.escolaId : null;
  const nivel = "nivel" in contexto ? contexto.nivel : null;
  const turno = "turno" in contexto ? contexto.turno : null;
  try {
    const escola = escolaId ? (await consultar<{ id: string; nome: string }>(
      `select e.id, e.nome from public.escolas e
       where e.id=$1 and e.ativa is true and $2::text = any(e.niveis_oferecidos)
         and exists (select 1 from public.turnos_escola t
                     where t.escola_id=e.id and t.nivel_do_turno=$2
                       and ($3::text is null or t.turno=$3))`,
      [escolaId, nivel, turno],
    )).rows[0] : null;
    if (escolaId && !escola) return json({ erro: "Referência escolar inválida." }, 400);
    await consultar(
      `insert into public.metricas_agregadas (dia,hora,evento,escola_id,escola_nome,nivel,turno,pagina,dispositivo,total)
       values ((now() at time zone 'America/Sao_Paulo')::date, extract(hour from now() at time zone 'America/Sao_Paulo')::smallint,$1,$2,$3,$4,$5,$6,$7,1)
       on conflict (dia,hora,evento,escola_id,escola_nome,nivel,turno,pagina,dispositivo)
       do update set total=public.metricas_agregadas.total+1, atualizado_em=now()`,
      [evento, escola?.id ?? "", escola?.nome ?? "", nivel ?? "", turno ?? "", pagina, dispositivo(request)],
    );
    return json({ ok: true }, 202);
  } catch (erro) { return erroDaApi(erro); }
}
