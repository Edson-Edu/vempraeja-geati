import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: process.env.E2E_CHROMIUM_CHANNEL, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const width of [390, 768, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 768, permissions: ["geolocation"], geolocation: { latitude: -27, longitude: -48.6 } });
    const respostas = new Map();
    const erros = [];
    page.on("response", (resposta) => {
      const endereco = new URL(resposta.url());
      if (endereco.pathname.includes("/vlibras/") || endereco.pathname.includes("/app/target/")) {
        respostas.set(endereco.pathname.split("/").at(-1), resposta.status());
      }
    });
    page.on("pageerror", (erro) => {
      if (/Unity|VLibras|Loading chunk/i.test(erro.message)) erros.push(erro.message);
    });
    page.on("requestfailed", (request) => {
      const url = new URL(request.url());
      if (/vlibras|jsdelivr/.test(url.hostname)) console.error(url.hostname + url.pathname, request.failure()?.errorText);
    });
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("#pergunta-nivel").waitFor({ timeout: 45_000 });
    const menu = page.getByRole("button", { name: "Acessibilidade", exact: true });
    await menu.waitFor();
    assert.equal(await page.locator("script[data-eja-vlibras-carregador]").count(), 0);
    await menu.click();
    const libras = page.getByRole("switch", { name: /Tradução em Libras/ });
    await libras.click();
    assert.equal(await libras.getAttribute("aria-checked"), "true");
    await page.getByRole("button", { name: "Fechar acessibilidade" }).click();
    const painel = page.locator("[vw-plugin-wrapper].active [vp-box]");
    await painel.waitFor({ timeout: 45_000 });
    assert.match(await page.locator("script[data-eja-vlibras-carregador]").getAttribute("src"), /\/vlibras\/vlibras-plugin\.js/);
    const avatar = page.locator("[vw-plugin-wrapper].active #gameContainer canvas");
    await avatar.waitFor({ timeout: 75_000 });
    await page.waitForFunction(() => window.plugin?.player?.loaded === true, undefined, { timeout: 75_000 });
    assert.equal(respostas.get("vlibras-plugin.js"), 200);
    assert.equal(respostas.get("vlibras-plugin.chunk.js"), 200);
    assert.deepEqual([...respostas].filter(([, status]) => status >= 400), []);
    for (const nome of ["UnityLoader.js", "playerweb.json", "playerweb.data.unityweb", "playerweb.wasm.code.unityweb", "playerweb.wasm.framework.unityweb"]) {
      assert.equal(respostas.get(nome), 200, nome);
    }
    const traducao = page.waitForResponse((response) =>
      new URL(response.url()).hostname === "traducao2.vlibras.gov.br" &&
      response.request().method() === "POST",
      { timeout: 30_000 },
    );
    await page.evaluate(() => {
      window.plugin.player.once("translate:end", () => {
        document.documentElement.dataset.vlibrasTraducaoConcluida = "true";
      });
    });
    const sinal = page.waitForResponse((response) => {
      const url = new URL(response.url());
      return url.hostname === "dicionario2.vlibras.gov.br" &&
        url.pathname.includes("/static/BUNDLES/") && response.ok();
    }, { timeout: 45_000 });
    const [resultado] = await Promise.all([
      traducao,
      page.locator("#pergunta-nivel").click({ position: { x: 10, y: 10 } }),
      sinal,
    ]);
    assert.equal(resultado.status(), 200);
    assert.ok((await resultado.text()).trim());
    await page.locator('html[data-vlibras-traducao-concluida="true"]').waitFor({ state: "attached" });
    assert.deepEqual(erros, []);
    await menu.click();
    await libras.click();
    await page.getByRole("button", { name: "Fechar acessibilidade" }).click();
    await painel.waitFor({ state: "hidden" });
    await menu.click();
    await libras.click();
    await page.getByRole("button", { name: "Fechar acessibilidade" }).click();
    await avatar.waitFor();
    await page.close();
    console.log(`Player VLibras aberto, fechado e reaberto em ${width}px. Módulos e tradução oficial: HTTP 200.`);
  }
} finally {
  await browser.close();
}
