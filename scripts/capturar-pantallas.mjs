import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const output = resolve(import.meta.dirname, "..", "..", "capturas");
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

async function captura(nombre) {
  await page.waitForTimeout(250);
  await page.screenshot({
    path: resolve(output, `${nombre}.png`),
    fullPage: false,
  });
}

async function capturaElemento(nombre, testId) {
  const elemento = page.getByTestId(testId);
  await elemento.scrollIntoViewIfNeeded();
  await elemento.waitFor();
  await page.waitForTimeout(250);
  await elemento.screenshot({
    path: resolve(output, `${nombre}.png`),
  });
}

async function login(perfil) {
  await page.goto("http://localhost:5173");
  await page.getByTestId("open-login").click();
  await page.getByRole("button", { name: perfil, exact: true }).click();
  await page.getByTestId("login-submit").click();
}

await page.goto("http://localhost:5173");
await page.getByTestId("agenda").waitFor();
await captura("01-agenda-publica");

await login("Visitante");
await page.getByTestId("visitor-panel").waitFor();
await captura("02-panel-visitante");

await page.getByRole("button", { name: /salir/i }).click();
await login("Administración");
await page.getByTestId("admin-panel").waitFor();
await captura("03-panel-administracion");
await capturaElemento("03b-gestion-crud", "admin-management");
await page.getByTestId("admin-new-excursiones").click();
await page.getByTestId("admin-editor").waitFor();
await captura("03c-alta-excursion");
await page.getByRole("button", { name: "Cerrar formulario" }).click();

await page.getByRole("button", { name: /salir/i }).click();
await login("Caja");
await page.getByTestId("cashier-panel").waitFor();
await captura("04-operacion-caja");
await capturaElemento("04b-venta-entradas", "entry-sale-panel");

await browser.close();
console.log(`Capturas guardadas en ${output}`);
