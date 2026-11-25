import assert from "node:assert/strict";

const baseUrl = process.env.E2E_BASE_URL ?? "http://127.0.0.1:43197";
const origin = process.env.E2E_ORIGIN ?? baseUrl;
const senha = process.env.E2E_ADMIN_PASSWORD;
assert.ok(senha, "Configure uma conta de teste em um banco isolado.");
let cookie;
let csrf;

async function pedir(rota, status, { method = "GET", dados, autenticado = false, proteger = true } = {}) {
  const headers = { Origin: origin, "Content-Type": "application/json" };
  if (autenticado) headers.Cookie = cookie;
  if (autenticado && proteger) headers["X-CSRF-Token"] = csrf;
  const resposta = await fetch(baseUrl + rota, { method, headers, body: dados === undefined ? undefined : JSON.stringify(dados) });
  assert.equal(resposta.status, status, `${method} ${rota}`);
  return resposta;
}

const modo = process.argv[2];
assert.ok(modo === "preparar" || modo === "persistencia");
await pedir("/api/health", 200);
await pedir("/cadastro", 404);
await pedir("/api/admin/dados", 401);
const login = await pedir("/api/admin/login", 200, {
  method: "POST", dados: { email: "auditoria@example.invalid", senha },
});
const cabecalho = login.headers.get("set-cookie");
assert.match(cabecalho, /HttpOnly/i);
assert.match(cabecalho, /SameSite=Strict/i);
cookie = cabecalho.split(";")[0];
csrf = (await login.json()).csrfToken;
await pedir("/api/admin/dados", 200, { autenticado: true });

if (modo === "preparar") {
  const antes = await (await pedir("/api/escolas", 200)).json();
  assert.deepEqual(antes.escolas, []);
  await pedir("/api/admin/escolas", 403, { method: "POST", dados: {}, autenticado: true, proteger: false });
  const escola = {
    sigla: "", nome: "Escola de auditoria", cidade: "Camboriú", bairro: "Centro",
    rua: "Rua de teste", numero: "1", complemento: "", whatsapp: "",
    latitude: -27.01, longitude: -48.65, niveis: ["Ensino Médio"], fotos: [], ativa: true,
    turnos: [{ id: "teste", nivel: "Ensino Médio", turno: "Noite", inicio: "19:00",
      fim: "22:00", diaInicio: "Segunda", diaFim: "Sexta", comoFunciona: "Cadastro sintético para auditoria.", beneficios: [] }],
  };
  const { id } = await (await pedir("/api/admin/escolas", 201, { method: "POST", dados: escola, autenticado: true })).json();
  assert.ok(id);
  await pedir("/api/admin/escolas", 201, { method: "POST", dados: { ...escola, id, nome: "Escola de auditoria editada" }, autenticado: true });
  assert.equal((await (await pedir("/api/escolas", 200)).json()).escolas[0].nome, "Escola de auditoria editada");
  await pedir("/api/admin/escolas", 201, { method: "POST", dados: { ...escola, id }, autenticado: true });
  await pedir(`/api/admin/escolas/${id}`, 200, { method: "PATCH", dados: { ativa: false }, autenticado: true });
  assert.deepEqual((await (await pedir("/api/escolas", 200)).json()).escolas, []);
  await pedir(`/api/admin/escolas/${id}`, 200, { method: "PATCH", dados: { ativa: true }, autenticado: true });
  const nivel = { nivel: "Ensino Médio" };
  const unidade = { ...nivel, escolaId: id };
  const eventos = [
    ["visitou_site", "/", {}],
    ["selecionou_nivel", "/nivel", nivel],
    ["visualizou_mapa", "/escolas", nivel],
    ["visualizou_escola", "/escolas", unidade],
    ["chegou_contato", "/detalhes", unidade],
    ["clicou_whatsapp", "/detalhes", { ...unidade, turno: "Noite" }],
  ];
  for (const [evento, pagina, contexto] of eventos) {
    await pedir("/api/analytics", 202, { method: "POST", dados: { evento, pagina, contexto } });
  }
  const clique = { evento: "clicou_whatsapp", pagina: "/detalhes" };
  await pedir("/api/analytics", 400, { method: "POST", dados: { evento: "visitou_site", pagina: "/fora-do-fluxo", contexto: {} } });
  await pedir("/api/analytics", 400, { method: "POST", dados: { ...clique, contexto: { ...unidade, turno: "texto livre" } } });
  await pedir("/api/analytics", 400, { method: "POST", dados: { ...clique, contexto: { ...unidade, turno: "Manhã" } } });
  await pedir("/api/analytics", 400, { method: "POST", dados: { ...clique, contexto: { ...unidade, escolaId: "f1111111-1111-4111-8111-111111111111", turno: "Noite" } } });
  await pedir("/api/analytics", 413, { method: "POST", dados: { ...clique, pagina: "/".repeat(2100) } });
  if (process.env.E2E_VOZ_SEM_AZURE === "1") {
    await pedir("/api/voz", 503, { method: "POST", dados: { texto: "Teste de voz" } });
  }
  const periodo = { inicio: "2000-01-01", fim: "2100-01-01" };
  const { resumo, encaminhamentos } = await (await pedir("/api/admin/analytics", 200, { method: "POST", dados: periodo, autenticado: true })).json();
  assert.deepEqual(Object.values(resumo), [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(encaminhamentos.escolas, [{ nome: escola.nome, total: 1 }]);
  assert.equal((await (await pedir("/api/admin/analytics", 200, { method: "POST", dados: { ...periodo, fim: "2000-01-01" }, autenticado: true })).json()).resumo.visitas, 0);
} else {
  const { escolas } = await (await pedir("/api/escolas", 200)).json();
  const escola = escolas.find(({ nome }) => nome === "Escola de auditoria");
  assert.ok(escola);
  await pedir(`/api/admin/escolas/${escola.id}`, 200, { method: "DELETE", autenticado: true });
  assert.ok(!(await (await pedir("/api/escolas", 200)).json()).escolas.some(({ id }) => id === escola.id));
}

await pedir("/api/admin/logout", 200, { method: "POST", autenticado: true });
await pedir("/api/admin/dados", 401, { autenticado: true });
console.log(`Homologação Docker: ${modo} concluída.`);
