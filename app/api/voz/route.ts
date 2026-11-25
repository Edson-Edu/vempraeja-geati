import type { NextRequest } from "next/server";
import { z } from "zod";
import { dentroDoLimite } from "../../lib/server/rate-limit";
import { json, lerJsonLimitado, origemPermitida } from "../../lib/server/http";

const corpoSchema = z.strictObject({ texto: z.string().trim().min(1).max(3000) });
const escaparXml = (valor: string) => valor.replace(/[<>&'\"]/g, (item) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[item] ?? item);

export async function POST(request: NextRequest) {
  if (!origemPermitida(request)) return json({ erro: "Origem não permitida." }, 403);
  if (!dentroDoLimite(request, "voz", 30, 60_000)) return json({ erro: "Limite temporário atingido." }, 429);
  const chave = process.env.AZURE_SPEECH_KEY;
  const regiao = process.env.AZURE_SPEECH_REGION;
  if (!chave || !regiao || !/^[a-z0-9]+$/.test(regiao)) return json({ erro: "Serviço de voz não configurado." }, 503);
  let texto: string;
  try {
    ({ texto } = corpoSchema.parse(await lerJsonLimitado(request, 20_000)));
  } catch (erro) {
    return json({ erro: "Texto inválido." }, erro instanceof RangeError ? 413 : 400);
  }
  try {
    const ssml = `<speak version="1.0" xml:lang="pt-BR"><voice name="pt-BR-FranciscaNeural">${escaparXml(texto)}</voice></speak>`;
    const resposta = await fetch(`https://${regiao}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": chave, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "VemPraEJA" },
      body: ssml,
      signal: AbortSignal.timeout(12_000),
    });
    if (!resposta.ok) return json({ erro: "Serviço de voz indisponível." }, 502);
    return new Response(resposta.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=300" } });
  } catch {
    return json({ erro: "Serviço de voz indisponível." }, 502);
  }
}
