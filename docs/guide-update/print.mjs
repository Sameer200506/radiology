// Render guide-update.html to PDF with Chrome DevTools Protocol.
import { spawn } from "node:child_process";
import { writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9444;
const htmlPath = resolve("docs/guide-update/guide-update.html");
const pdfPath = resolve("docs/guide-update/MedAssist-AI-Guide-Update-2026.11.pdf");

if (!existsSync(htmlPath)) throw new Error(`Missing ${htmlPath}`);

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--disable-extensions",
  "--disable-component-extensions-with-background-pages",
  "--no-first-run",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${process.env.TEMP}\\medassist-print-profile`,
  "about:blank",
], { stdio: "ignore" });

async function waitForDevtools() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error("DevTools endpoint did not start");
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = new Map();
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      } else if (msg.method) {
        const waiters = this.events.get(msg.method) ?? [];
        this.events.set(msg.method, []);
        for (const w of waiters) w(msg.params);
      }
    };
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
  once(method) {
    return new Promise((resolve) => {
      const waiters = this.events.get(method) ?? [];
      waiters.push(resolve);
      this.events.set(method, waiters);
    });
  }
}

try {
  await waitForDevtools();
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const page = await res.json();
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");

  const loaded = cdp.once("Page.loadEventFired");
  await cdp.send("Page.navigate", { url: pathToFileURL(htmlPath).href });
  await loaded;

  await cdp.send("Runtime.evaluate", {
    awaitPromise: true,
    expression: `Promise.all(Array.from(document.images).map((img) =>
      img.complete ? Promise.resolve() : new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      })
    )).then(() => document.fonts ? document.fonts.ready.then(() => true) : true)`,
  });
  await sleep(1200);

  const { data } = await cdp.send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate: `<div></div>`,
    footerTemplate: `
      <div style="width:100%; padding:0 15mm; font-family:'Segoe UI',Arial,sans-serif; font-size:7.5px; color:#64748b; display:flex; justify-content:space-between;">
        <span>MedAssist AI · Guide Update 2026.11 · HEAD 1617a54</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>`,
    marginTop: 0.63,
    marginBottom: 0.67,
    marginLeft: 0.59,
    marginRight: 0.59,
  });

  writeFileSync(pdfPath, Buffer.from(data, "base64"));
  console.log(`wrote ${pdfPath}`);
  await fetch(`http://127.0.0.1:${PORT}/json/close/${page.id}`);
  cdp.ws.close();
} finally {
  chrome.kill();
}
