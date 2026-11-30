import { z } from "zod";
import { normalizarTelefoneBrasileiro } from "./whatsapp";

export const nivelSchema = z.enum(["Ensino Fundamental", "Ensino Médio"]);
export const turnoSchema = z.enum(["Manhã", "Tarde", "Noite"]);
const diaSchema = z.enum(["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo", ""]);
const horarioSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export function niveisSemTurno(niveis: readonly string[], turnos: readonly { nivel: string }[]) {
  return niveis.filter((nivel) => !turnos.some((turno) => turno.nivel === nivel));
}

const coordenada = (limite: number) => z.preprocess(
  (valor) => typeof valor === "string" && valor.trim() ? Number(valor) : valor,
  z.number().min(-limite).max(limite),
);

const telefoneSchema = z.string().trim().transform((valor, contexto) => {
  if (!valor) return "";
  const normalizado = normalizarTelefoneBrasileiro(valor);
  if (!normalizado) contexto.addIssue({ code: "custom", message: "Informe um telefone brasileiro válido com DDD." });
  return normalizado ?? valor;
});

export const escolaAdministrativaSchema = z.object({
  id: z.string().uuid().nullable().optional(),
  sigla: z.string().trim().max(12),
  nome: z.string().trim().min(2).max(180),
  cidade: z.enum(["Camboriú", "Balneário Camboriú"]),
  bairro: z.string().trim().min(2).max(120),
  rua: z.string().trim().max(180),
  numero: z.string().trim().max(30),
  complemento: z.string().trim().max(120),
  whatsapp: telefoneSchema,
  latitude: coordenada(90),
  longitude: coordenada(180),
  niveis: z.array(nivelSchema).min(1).max(2),
  fotos: z.array(z.string().trim().refine((valor) => {
    if (!valor) return true;
    return /^https?:\/\//i.test(valor) && URL.canParse(valor);
  }, "Use uma URL HTTP ou HTTPS com endereço completo.")).max(10),
  ativa: z.boolean(),
  turnos: z.array(z.object({
    id: z.string().max(80),
    nivel: nivelSchema,
    turno: turnoSchema,
    inicio: horarioSchema,
    fim: horarioSchema,
    diaInicio: diaSchema.refine(Boolean, "Informe o primeiro dia de aula."),
    diaFim: diaSchema.refine(Boolean, "Informe o último dia de aula."),
    comoFunciona: z.string().trim().min(5).max(2000),
    beneficios: z.array(z.object({ beneficioId: z.string().uuid(), descricaoLocal: z.string().trim().max(1000) })),
  }).refine((turno) => turno.inicio !== turno.fim, {
    path: ["fim"], message: "Os horários de início e fim devem ser diferentes.",
  })).min(1),
}).superRefine(({ niveis, turnos }, contexto) => {
  const faltantes = niveisSemTurno(niveis, turnos);
  if (faltantes.length) {
    contexto.addIssue({ code: "custom", path: ["turnos"], message: `Adicione um turno para: ${faltantes.join(", ")}.` });
  }
  turnos.forEach((turno, indice) => {
    if (!niveis.includes(turno.nivel)) {
      contexto.addIssue({ code: "custom", path: ["turnos", indice, "nivel"], message: "Selecione um dos níveis oferecidos." });
    }
  });
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  senha: z.string().min(12).max(200),
});

const contextoNivel = z.strictObject({ nivel: nivelSchema });
const contextoEscola = contextoNivel.extend({ escolaId: z.uuid() });
export const eventoAnalyticsSchema = z.discriminatedUnion("evento", [
  z.strictObject({ evento: z.literal("visitou_site"), pagina: z.enum(["/", "/nivel", "/escolas", "/detalhes", "/conclusao"]), contexto: z.strictObject({}) }),
  z.strictObject({ evento: z.literal("selecionou_nivel"), pagina: z.literal("/nivel"), contexto: contextoNivel }),
  z.strictObject({ evento: z.literal("visualizou_mapa"), pagina: z.literal("/escolas"), contexto: contextoNivel }),
  z.strictObject({ evento: z.literal("visualizou_escola"), pagina: z.literal("/escolas"), contexto: contextoEscola }),
  z.strictObject({ evento: z.literal("chegou_contato"), pagina: z.literal("/detalhes"), contexto: contextoEscola }),
  z.strictObject({ evento: z.literal("clicou_whatsapp"), pagina: z.enum(["/detalhes", "/conclusao"]), contexto: contextoEscola.extend({ turno: turnoSchema }) }),
]);

export type EscolaAdministrativaEntrada = z.infer<typeof escolaAdministrativaSchema>;

