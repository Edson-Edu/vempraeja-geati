import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 768 });
    page.on("requestfailed", (request) => {
      const url = new URL(request.url());
      if (/vlibras|jsdelivr/.test(url.hostname)) console.error(url.hostname + url.pathname, request.failure()?.errorText);
    });
    await page.addInitScript(() => sessionStorage.setItem("eja-fluxo-iniciado", "true"));
    await page.goto(`${base}/nivel`, { waitUntil: "domcontentloaded", timeout: 90_000 });
    const menu = page.getByRole("button", { name: "Acessibilidade", exact: true });
    await menu.waitFor();
    assert.equal(await page.locator("script[data-eja-vlibras-carregador]").count(), 0);
    await menu.click();
    await page.getByRole("switch", { name: /Tradução em Libras/ }).click();
    await page.getByRole("button", { name: "Fechar acessibilidade" }).click();
    const painel = page.locator("[vw-plugin-wrapper].active [vp-box]");
    await painel.waitFor({ timeout: 45_000 });
    assert.match(await page.locator("script[data-eja-vlibras-carregador]").getAttribute("src"), /vlibras-portal@f1ff36871e75b2a4e280834c07112b26b7f5719f/);
    await painel.locator("canvas").waitFor({ timeout: 45_000 });
    await menu.click();
    await page.getByRole("switch", { name: /Tradução em Libras/ }).click();
    await page.getByRole("button", { name: "Fechar acessibilidade" }).click();
    await painel.waitFor({ state: "hidden" });
    await page.close();
    console.log(`VLibras oficial abriu o player e fechou pelo menu em ${width}px.`);
  }
} finally {
  await browser.close();
}
