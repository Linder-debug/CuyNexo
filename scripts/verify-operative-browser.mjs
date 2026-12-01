import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const req = createRequire(process.cwd() + "/package.json");
const browserRequire = createRequire(
  resolve(process.env.CUYNEXO_BROWSER_TOOLS, "package.json"),
);
const { default: puppeteer } = await import(
  browserRequire.resolve("puppeteer-core")
);
const chromium = process.env.CUYNEXO_CHROME
  ? { executablePath: () => process.env.CUYNEXO_CHROME, args: ["--no-sandbox"] }
  : (await import(browserRequire.resolve("@sparticuz/chromium"))).default;
const { Keypair, Networks, TransactionBuilder } = req(
  "@stellar/stellar-sdk/base",
);
const { application } = await import(
  process.cwd() + "/scripts/operative-web.mjs"
);
const dir = mkdtempSync(join(tmpdir(), "cuy-browser-"));
let reentry;

const mode = process.env.CUYNEXO_P1_MODE ?? "lost-response";

assert.ok(
  ["lost-response", "failure"].includes(mode),
  "Modo de comprobación P1 no permitido",
);

const app = application(
  join(dir, "test.sqlite"),
  Date.now,
  mode,
  undefined,
  (code) => {
    reentry = code;
  },
);
await new Promise((ok) => app.server.listen(0, "127.0.0.1", ok));
const origin = "http://127.0.0.1:" + app.server.address().port;
const browser = await puppeteer.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args.filter((a) => !a.includes("disable-web-security")),
  headless: true,
});
try {
  async function page() {
    const ctx = await browser.createBrowserContext(),
      p = await ctx.newPage();
    await p.setViewport({
      width: Number(process.env.CUYNEXO_WIDTH ?? 1440),
      height: 900,
    });
    p.on("dialog", (d) => d.accept());
    await p.emulateTimezone(process.env.CUYNEXO_BROWSER_TZ ?? "Asia/Tokyo");
    await p.goto(origin, { waitUntil: "networkidle2" });
    p.setDefaultTimeout(5000);
    return p;
  }
  const admin = await page();

  const viewportWidth = Number(
    process.env.CUYNEXO_WIDTH ?? 1440,
  );

  const evidenceDir = process.env.CUYNEXO_EVIDENCE_DIR
    ? resolve(process.env.CUYNEXO_EVIDENCE_DIR)
    : null;

  if (evidenceDir) {
    mkdirSync(evidenceDir, { recursive: true });
  }

  async function captureStage(p, stage, filename) {
    await p.waitForSelector("#" + stage, {
      visible: true,
    });

    await p.evaluate(async () => {
      await document.fonts.ready;
      window.scrollTo(0, 0);
    });

    const layout = await p.evaluate((stage) => {
      const section = document.getElementById(stage);
      const rect = section.getBoundingClientRect();

      return {
        viewport: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        sectionWidth: section.scrollWidth,
        sectionClientWidth: section.clientWidth,
        sectionLeft: rect.left,
        sectionRight: rect.right,
        heading: section.querySelector("h2")?.textContent,
        openDialogs: document.querySelectorAll("dialog[open]").length,
        transport: document.getElementById("transportNotice")
          .textContent.trim(),
      };
    }, stage);

    assert.equal(layout.viewport, viewportWidth);

    assert.ok(
      layout.documentWidth <= layout.viewport,
      `Desbordamiento horizontal en ${stage}: ` +
      `${layout.documentWidth}/${layout.viewport}`,
    );

    assert.ok(
      layout.sectionWidth <= layout.sectionClientWidth + 1,
      `Desbordamiento interno en ${stage}`,
    );

    assert.ok(layout.sectionLeft >= -1);
    assert.ok(layout.sectionRight <= viewportWidth + 1);
    assert.equal(layout.openDialogs, 0);

    assert.equal(
      layout.transport,
      "Simulación local · No se envían transacciones a Stellar.",
    );

    if (evidenceDir) {
      const originalViewport = p.viewport();

      const originalStyles = await p.evaluate(() => {
        const nav = document.querySelector("#workspace nav");
        const main = document.querySelector("main");

        const saved = {
          nav: nav.getAttribute("style"),
          main: main.getAttribute("style"),
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        };

        // Solo durante la captura móvil:
        // evitar que la navegación fija cubra contenido.
        if (getComputedStyle(nav).position === "fixed") {
          nav.style.setProperty(
            "position", "static", "important"
          );

          main.style.setProperty(
            "padding-bottom", "16px", "important"
          );
        }

        return saved;
      });

      try {
        const dimensions = await p.evaluate(async () => {
          await document.fonts.ready;

          window.scrollTo(0, 0);

          const section = document.querySelector(
            "#workspace section:not([hidden])"
          );

          const bottom =
            section.getBoundingClientRect().bottom +
            window.scrollY;

          return {
            width: window.innerWidth,
            height: Math.ceil(Math.max(
              document.documentElement.scrollHeight,
              document.body.scrollHeight,
              bottom + 16,
              window.innerHeight,
            )),
          };
        });

        assert.equal(dimensions.width, viewportWidth);

        await p.setViewport({
          ...originalViewport,
          height: dimensions.height,
        });

        await p.evaluate(async () => {
          await document.fonts.ready;
          window.scrollTo(0, 0);
        });

        const finalLayout = await p.evaluate(() => {
          const section = document.querySelector(
            "#workspace section:not([hidden])"
          );

          const nav = document.querySelector("#workspace nav");

          return {
            width: innerWidth,
            height: innerHeight,
            documentHeight: document.documentElement.scrollHeight,
            sectionBottom: section.getBoundingClientRect().bottom,
            navPosition: getComputedStyle(nav).position,
            navBottom: nav.getBoundingClientRect().bottom,
            sectionTop: section.getBoundingClientRect().top,
          };
        });

        assert.equal(finalLayout.width, viewportWidth);

        assert.ok(
          finalLayout.documentHeight <= finalLayout.height,
          "El documento supera la altura de captura",
        );

        assert.ok(
          finalLayout.sectionBottom <= finalLayout.height,
          "La pantalla no cabe completa en la captura",
        );

        assert.notEqual(
          finalLayout.navPosition,
          "fixed",
          "La navegación sigue fija durante la captura",
        );

        assert.ok(
          finalLayout.navBottom <= finalLayout.sectionTop,
          "La navegación se superpone al contenido",
        );

        await p.screenshot({
          path: join(evidenceDir, filename),
          fullPage: true,
          captureBeyondViewport: true,
        });

        console.log(
          `PASS captura completa: ${filename}, ` +
          `${finalLayout.width}x${finalLayout.height} px, ` +
          "sin superposición de navegación.",
        );
      } finally {
        await p.setViewport(originalViewport);

        await p.evaluate((saved) => {
          const nav = document.querySelector("#workspace nav");
          const main = document.querySelector("main");

          for (const [element, style] of [
            [nav, saved.nav],
            [main, saved.main],
          ]) {
            if (style === null) {
              element.removeAttribute("style");
            } else {
              element.setAttribute("style", style);
            }
          }

          window.scrollTo(saved.scrollX, saved.scrollY);
        }, originalStyles);
      }
    }

    console.log(
      `PASS R-P1.4: ${layout.heading}, ` +
      `${viewportWidth} px, sin desbordamiento horizontal.`,
    );
  }
  assert.equal(await admin.$eval("#transportNotice", (e) => e.textContent.trim()), "Simulación local · No se envían transacciones a Stellar.");
  async function assertLimaDeadlines(p, signing = false) {
    const result = await p.evaluate(async (signing) => {
      const response = await fetch("/state", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!response.ok) throw Error("No se pudo consultar el estado");
      const s = await response.json();
      const lima = (timestamp) => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(timestamp)) + " (Lima)";
      const checks = [
        { label: "Plazo para decidir", timestamp: s.agreement.consentBy, selector: "#agreement" },
        { label: "Plazo para liquidar", timestamp: s.agreement.settleBy, selector: "#agreement" },
      ];
      if (signing) checks.push({ label: "Plazo para firmar", timestamp: s.maxTime * 1000, selector: "#auth" });
      return {
        browserZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        checks: checks.map((item) => ({
          label: item.label,
          expected: item.label + " · " + lima(item.timestamp),
          actual: document.querySelector(item.selector).textContent.split("\n").find((line) => line.startsWith(item.label)),
        })),
      };
    }, signing);
    assert.equal(result.browserZone, process.env.CUYNEXO_BROWSER_TZ ?? "Asia/Tokyo");
    for (const item of result.checks) {
      assert.equal(item.actual, item.expected);
      console.log("PASS B1 Lima:", item.actual);
    }
  }
  async function click(p, id, condition) {
    await p.waitForSelector("#" + id, { visible: true });
    await p.$eval("#" + id, (e) => e.scrollIntoView({ block: "center" }));
    await p.waitForFunction(
      (id) => {
        const b = document.getElementById(id),
          r = b.getBoundingClientRect();
        return b.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      },
      { timeout: 5000 },
      id,
    );
    await p.click("#" + id);
    if (condition)
      try {
        await p.waitForFunction(condition, { timeout: 5000 });
      } catch (e) {
        console.log(id, await p.$eval("#notice", (e) => e.textContent));
        throw e;
      }
  }
  const keys = Object.fromEntries(
    "ABCD".split("").map((id) => [id, Keypair.random()]),
  );
  await click(admin, "openAdmin");
  await admin.type("#code", app.code);
  await click(admin, "admin", "!document.querySelector('#editor').hidden");
  await click(
    admin,
    "fixture",
    "document.querySelector('#rows').textContent.includes('O1')",
  );
  await captureStage(
    admin,
    "ob",
    "01-obligaciones.png",
  );
  await click(admin, "add");
  await admin.type("#value", "1.12345678");
  await admin.click("#rowForm button");
  await admin.waitForSelector("#rowError", { visible: true });
  assert.match(
    await admin.$eval("#rowError", (e) => e.textContent),
    /decimales/,
  );
  await click(admin, "back");
  await click(
    admin,
    "calculate",
    "!document.querySelector('#ac').hidden && document.querySelector('#agreement').textContent.includes('320')",
  );
  for (const [id, key] of Object.entries(keys))
    await admin.type('#accounts input[data-id="' + id + '"]', key.publicKey());
  await click(
    admin,
    "freeze",
    "document.querySelector('#agreement').textContent.includes('Pendiente de decisiones')",
  );
  await assertLimaDeadlines(admin);
  await captureStage(
    admin,
    "ac",
    "02-acuerdo.png",
  );
  await click(
    admin,
    "cancel",
    "document.querySelector('#agreement').textContent.includes('Versión cancelada')",
  );
  await click(admin, "newVersion", "!document.querySelector('#ob').hidden");
  await click(admin, "calculate", "!document.querySelector('#ac').hidden");
  await click(
    admin,
    "freeze",
    "document.querySelector('#agreement').textContent.includes('Pendiente de decisiones')",
  );
  const pages = {};
  for (const [id, k] of Object.entries(keys)) {
    const p = (pages[id] = await page());
    await p.exposeFunction("testSignMessage", (m) =>
      k
        .sign(
          createHash("sha256")
            .update("Stellar Signed Message:\n")
            .update(m)
            .digest(),
        )
        .toString("base64"),
    );
    await p.exposeFunction("testSignTx", (x) => {
      const tx = TransactionBuilder.fromXDR(x, Networks.TESTNET);
      tx.sign(k);
      return tx.toXDR();
    });
    await p.evaluate((address) => {
      window.freighterApi = {
        requestAccess: async () => ({ address }),
        getNetwork: async () => ({
          networkPassphrase: "Test SDF Network ; September 2015",
        }),
        signMessage: async (m) => ({
          signerAddress: address,
          signedMessage: await window.testSignMessage(m),
        }),
        signTransaction: async (x) => ({
          signerAddress: address,
          signedTxXdr: await window.testSignTx(x),
        }),
      };
    }, k.publicKey());
    await click(p, "openCompany");
    await p.type("#company", id);
    await click(
      p,
      "login",
      "document.querySelector('#identity').textContent.startsWith('Empresa')",
    );
    await p.click('a[href="#ac"]');
    if (id === "A") {
      await click(
        p,
        "reject",
        "document.querySelector('#agreement').textContent.includes('Versión bloqueada por rechazo')",
      );
      assert.equal(await p.$eval("#accept", (e) => e.disabled), true);
      assert.equal(await p.$eval("#reject", (e) => e.disabled), true);
      await click(
        admin,
        "refresh",
        "document.querySelector('#agreement').textContent.includes('Versión bloqueada por rechazo')",
      );
      assert.equal(
        await admin.$eval("#prepare", (e) => e.disabled),
        true,
      );

      assert.equal(
        await admin.$eval("#submit", (e) => e.disabled),
        true,
      );

      assert.match(
        await admin.$eval("#nextAction", (e) => e.textContent),
        /Versión bloqueada por rechazo/,
      );

      assert.equal(
        app.service.db.prepare(
          "SELECT count(*) AS n FROM simulated_calls"
        ).get().n,
        0,
      );

      assert.equal(
        app.service.db.prepare(
          "SELECT count(*) AS n FROM settlement_attempts"
        ).get().n,
        0,
      );

      console.log(
        "PASS R-P1.1: rechazo desde sesión propia, " +
        "versión bloqueada, sin firmas ni envío.",
      );
      await click(admin, "newVersion", "!document.querySelector('#ob').hidden");
      await click(admin, "calculate", "!document.querySelector('#ac').hidden");
      await click(
        admin,
        "freeze",
        "document.querySelector('#agreement').textContent.includes('Pendiente de decisiones')",
      );
      await click(p, "refresh", "!document.querySelector('#accept').disabled");
    }
    await click(p, "accept", "document.querySelector('#accept').disabled");
  }
  await admin.click('a[href="#au"]');
  await click(admin, "refresh", "!document.querySelector('#prepare').disabled");
  await click(
    admin,
    "prepare",
    "document.querySelector('#auth').textContent.includes('Plazo para firmar')",
  );
  await assertLimaDeadlines(admin, true);
  await captureStage(
    admin,
    "au",
    "03-autorizaciones.png",
  );
  for (const id of ["B", "A"]) {
    await pages[id].click('a[href="#au"]');
    await click(
      pages[id],
      "refresh",
      "!document.querySelector('#partial').disabled",
    );
    await click(
      pages[id],
      "partial",
      "document.querySelector('#partial').disabled",
    );
    if (id === "B") {
      await pages.C.click('a[href="#au"]');
      await click(
        pages.C,
        "refresh",
        "document.querySelector('#auth').textContent.includes('Falta la firma de A')",
      );
    }
  }
  await admin.click('a[href="#re"]');
  await click(admin, "refresh", "!document.querySelector('#submit').disabled");
  const preparedHash = app.service.state().transactionHash;

  assert.match(preparedHash, /^[a-f0-9]{64}$/);

  await click(
    admin,
    "submit",
    mode === "failure"
      ? "document.querySelector('#result').textContent.includes('Fallo conjunto confirmado')"
      : "document.querySelector('#result').textContent.includes('Verificando')",
  );

  if (mode === "failure") {
    await pages.C.click('a[href="#re"]');

    await click(
      pages.C,
      "refresh",
      "document.querySelector('#result').textContent.includes('Fallo conjunto confirmado')",
    );

    assert.match(
      await pages.C.$eval("#result", (e) => e.textContent),
      /Pagado: 0 XLM · Recibido: 0 XLM/,
    );

    const verification = pages.C.waitForResponse(
      (r) =>
        r.url() === origin + "/lookup" &&
        r.request().method() === "POST",
    );

    await click(pages.C, "lookup");

    assert.equal((await verification).status(), 200);

    const failed = app.service.state();

    assert.equal(failed.attempt.state, "FAILED");
    assert.equal(
      failed.attempt.transactionHash,
      preparedHash,
    );

    assert.ok(
      failed.evidence.operations.every(op => !op.applied),
    );

    assert.equal(
      app.service.db.prepare(
        "SELECT count(*) AS n FROM simulated_calls"
      ).get().n,
      1,
    );

    assert.equal(
      app.service.db.prepare(
        "SELECT count(*) AS n FROM settlement_attempts"
      ).get().n,
      1,
    );

    await captureStage(
      pages.C,
      "re",
      "05-resultado-fallido.png",
    );

    console.log(
      "PASS R-P1.2: fallo confirmado, cero pagos " +
      "aplicados y un único intento simulado.",
    );
  }
  if (mode === "lost-response") {
  const pending = app.service.state();

  assert.equal(pending.attempt.state, "RECONCILING");
  assert.equal(
    pending.attempt.transactionHash,
    preparedHash,
  );

  assert.ok(
    pending.evidence.companies.every(
      c => c.paid === null && c.received === null,
    ),
  );

  assert.match(
    await admin.$eval("#result", (e) => e.textContent),
    /El resultado aún no se conoce/,
  );

  console.log(
    "PASS R-P1.2: resultado pendiente, " +
    "sin confirmación prematura.",
  );

  const originalAttempt = await admin.$eval("#result", (e) => e.textContent);
  await click(admin, "logout", "!document.querySelector('#access').hidden");
  await click(admin, "openAdmin");
  await admin.type("#code", reentry);
  await click(
    admin,
    "admin",
    "document.querySelector('#workspace').hidden===false",
  );
  assert.equal(
    await admin.$eval("#result", (e) => e.textContent),
    originalAttempt,
  );
  await pages.C.click('a[href="#re"]');
  await click(
    pages.C,
    "refresh",
    "!document.querySelector('#lookup').disabled",
  );
  await click(
    pages.C,
    "lookup",
    "document.querySelector('#result').textContent.includes('Resultado confirmado')",
  );
  assert.match(
    await pages.C.$eval("#verified", (e) => e.textContent),
    /recibido 20 XLM/,
  );
  const recovered = app.service.state();

  assert.equal(recovered.attempt.state, "SETTLED");

  assert.equal(
    recovered.attempt.transactionHash,
    preparedHash,
  );

  assert.equal(
    app.service.db.prepare(
      "SELECT count(*) AS n FROM simulated_calls"
    ).get().n,
    1,
  );

  assert.equal(
    app.service.db.prepare(
      "SELECT count(*) AS n FROM settlement_attempts"
    ).get().n,
    1,
  );

  assert.equal(
    await pages.C.$eval("#lookup", (e) => e.textContent.trim()),
    "Verificar resultado",
  );

  const repeatedLookup = pages.C.waitForResponse(
    (r) =>
      r.url() === origin + "/lookup" &&
      r.request().method() === "POST",
  );

  await click(pages.C, "lookup");

  assert.equal((await repeatedLookup).status(), 200);

  assert.equal(
    app.service.state().attempt.transactionHash,
    preparedHash,
  );

  assert.equal(
    app.service.db.prepare(
      "SELECT count(*) AS n FROM simulated_calls"
    ).get().n,
    1,
  );

  console.log(
    "PASS R-P1.2: recuperación por el mismo hash, " +
    "sin segundo envío simulado.",
  );
  await pages.C.browserContext().setDownloadBehavior({
    policy: "allow",
    downloadPath: dir,
  });
  const download = pages.C.waitForResponse(
    (r) => r.url() === origin + "/export",
  );
  await pages.C.click("details:has(#download) summary");
  await click(pages.C, "download");
  const evidence = await (await download).json();
  const path = join(dir, "CuyNexo-" + evidence.agreementHash + ".json");
  let saved;
  for (let i = 0; i < 50; i++) {
    try {
      saved = JSON.parse(readFileSync(path, "utf8"));
      break;
    } catch {
      await new Promise((ok) => setTimeout(ok, 100));
    }
  }
  assert.deepEqual(saved, evidence);
  assert.equal(saved.operations.length, 3);
  assert.equal(saved.result, "SETTLED");
  for (const id of ["w01", "b05"]) {
    await click(pages.C, id, "!document.querySelector('#archivePanel').hidden");
    assert.match(
      await pages.C.$eval("#archiveTitle", (e) => e.textContent),
      new RegExp(id, "i"),
    );
    await click(pages.C, "archiveBack");
  }
  await click(pages.C, "roundBack");
  assert.match(
    await pages.C.$eval("#result", (e) => e.textContent),
    /Recibido: 20 XLM/,
  );
  await captureStage(
    pages.C,
    "re",
    "04-resultado.png",
  );
  assert.equal(await pages.C.$eval("#submit", (e) => e.hidden), true);
  assert.equal(
    await pages.C.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  console.log(
    "PASS Chromium: 5 sesiones, 4 consentimientos, 2 firmas, respuesta perdida y recuperación de C. Wallet de prueba.",
  );
  }
} finally {
  await browser.close();
  await new Promise((done) => app.server.close(done));
  rmSync(dir, { recursive: true, force: true });
}
