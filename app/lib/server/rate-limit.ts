import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import type { NextRequest } from "next/server";

type Entrada = { expiraEm: number; total: number };
const entradas = new Map<string, Entrada>();
const capacidade = 10_000;

export function ipDoPedido(request: NextRequest) {
  const ip = process.env.TRUST_PROXY === "true" ? request.headers.get("x-forwarded-for")?.trim() : undefined;
  return ip && isIP(ip) ? ip : "origem-local";
}

export function dentroDoLimite(request: NextRequest, escopo: string, maximo: number, janelaMs: number) {
  const segredo = process.env.RATE_LIMIT_SECRET || "desenvolvimento-local";
  const chave = createHmac("sha256", segredo).update(`${escopo}:${ipDoPedido(request)}`).digest("hex");
  const agora = Date.now();
  const atual = entradas.get(chave);
  if (!atual || agora >= atual.expiraEm) {
    if (entradas.size >= capacidade) {
      for (const [item, valor] of entradas) if (agora >= valor.expiraEm) entradas.delete(item);
      if (!entradas.has(chave) && entradas.size >= capacidade) return false;
    }
    entradas.set(chave, { expiraEm: agora + janelaMs, total: 1 });
    return true;
  }
  atual.total += 1;
  return atual.total <= maximo;
}

