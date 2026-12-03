import { createRequire } from "node:module";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { application } from "./operative-web.mjs";

assert.ok(
  process.env.CUYNEXO_BROWSER_TOOLS,
  "Configurar CUYNEXO_BROWSER_TOOLS",
);

assert.ok(
  process.env.CUYNEXO_EVIDENCE_DIR,
  "Configurar CUYNEXO_EVIDENCE_DIR",
);

const browserRequire = createRequire(
  resolve(
    process.env.CUYNEXO_BROWSER_TOOLS,
    "package.json",
  ),
);

const { default: puppeteer } = await import(
  browserRequire.resolve("puppeteer-core")
);

const chromium = process.env.CUYNEXO_CHROME
  ? {
      executablePath: () => process.env.CUYNEXO_CHROME,
      args: ["--no-sandbox"],
    }
  : (
      await import(
        browserRequire.resolve("@sparticuz/chromium")
      )
    ).default;

const dir = mkdtempSync(
  join(tmpdir(), "cuynexo-p1-transport-"),
);

const evidenceDir = resolve(
  process.env.CUYNEXO_EVIDENCE_DIR,
);

const width = Number(
  process.env.CUYNEXO_WIDTH ?? 1440,
);

let horizonCalls = 0;
let browser;

mkdirSync(evidenceDir, { recursive: true });

try {
  browser = await puppeteer.launch({
    executablePath: await chromium.executablePath(),
    args: chromium.args.filter(
      a => !a.includes("disable-web-security"),
    ),
    headless: true,
  });

  for (const mode of ["success", "testnet"]) {
    const app = application(
      join(dir, mode + ".sqlite"),
      Date.now,
      mode,
      () => {
        horizonCalls++;
        throw Error("P1-B no debe contactar Horizon");
      },
    );

    let context;

    try {
      await new Promise(ok =>
        app.server.listen(0, "127.0.0.1", ok)
      );

      const origin =
        "http://127.0.0.1:" +
        app.server.address().port;

      context = await browser.createBrowserContext();

      const page = await context.newPage();

      await page.setViewport({
        width,
        height: 900,
      });

      await page.goto(origin, {
        waitUntil: "networkidle2",
      });

      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      const view = await page.evaluate(() => ({
        header: document.querySelector("header strong")
          .textContent.trim(),
        notice: document.getElementById("transportNotice")
          .textContent.trim(),
        submit: document.getElementById("submit")
          .textContent.trim(),
        text: document.body.textContent,
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
      }));

      const testnet = mode === "testnet";

      assert.equal(
        view.header,
        testnet
          ? "Stellar TESTNET · activos de prueba"
          : "Simulación local · pagos sin conexión a la red",
      );

      assert.equal(
        view.notice,
        testnet
          ? "Stellar TESTNET · Red de pruebas. No se utilizan fondos reales."
          : "Simulación local · No se envían transacciones a Stellar.",
      );

      assert.equal(
        view.submit,
        testnet
          ? "Enviar a Stellar testnet"
          : "Enviar al simulador",
      );

      assert.doesNotMatch(
        view.text,
        /Prototipo de diseño · No constituye evidencia de ejecución/,
      );

      assert.equal(view.viewport, width);

      assert.ok(
        view.documentWidth <= width,
        `Desbordamiento en modo ${mode}`,
      );

      const filename = testnet
        ? `transporte-testnet-${width}.png`
        : `transporte-simulacion-${width}.png`;

      await page.screenshot({
        path: join(evidenceDir, filename),
        fullPage: true,
      });

      console.log(
        `PASS R-P1.3: indicador ${mode}, ${width} px.`,
      );
    } finally {
      if (context) await context.close();

      await new Promise(ok =>
        app.server.close(ok)
      );
    }
  }

  assert.equal(horizonCalls, 0);

  console.log(
    "PASS R-P1.3: cero inicializaciones de Horizon; " +
    "ninguna transacción enviada.",
  );
} finally {
  if (browser) await browser.close();

  rmSync(dir, {
    recursive: true,
    force: true,
  });
}
