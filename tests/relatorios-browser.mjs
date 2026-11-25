import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const senha = process.env.E2E_ADMIN_PASSWORD;
assert.ok(senha, "Use a conta sintética do banco de auditoria.");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await page.addInitScript(() => { window.print = () => document.body.setAttribute("data-teste-impressao", "true"); });
  await page.goto(`${base}/admin`);
  await page.locator("#email").fill("auditoria@example.invalid");
  await page.locator("#senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await page.getByRole("button", { name: /Estatísticas de Acesso/ }).click();
  await page.getByRole("button", { name: "Relatórios", exact: true }).click();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar CSV" }).click();
  const arquivo = await download;
  assert.match(arquivo.suggestedFilename(), /\.csv$/i);
  assert.match(await readFile(await arquivo.path(), "utf8"), /Escola de auditoria/);

  await page.getByRole("button", { name: "Ver retrospectiva" }).click();
  await page.getByRole("dialog", { name: "Retrospectiva de acessos" }).waitFor();
  await page.getByRole("button", { name: "Fechar retrospectiva" }).click();
  await page.getByRole("button", { name: "Imprimir / PDF" }).click();
  await page.locator("body[data-teste-impressao]").waitFor();
  await page.emulateMedia({ media: "print" });
  await page.locator("[data-relatorio-impressao]").waitFor({ state: "visible" });
  assert.match((await page.pdf({ preferCSSPageSize: true })).toString("ascii", 0, 5), /^%PDF-/);
  console.log("Painel desktop, download CSV, abertura da retrospectiva e renderização PDF verificados.");
} finally {
  await browser.close();
}
