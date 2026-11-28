// Capture production screenshots (including full-page and dark mode) via CDP.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9333;
const BASE = "http://localhost:3001";
const OUT = "docs/guide-update/screenshots";

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--disable-extensions",
  "--disable-component-extensions-with-background-pages",
  "--hide-scrollbars",
  "--no-first-run",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${process.env.TEMP}\\medassist-cdp-profile2`,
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

async function newPage() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  return res.json();
}

async function capture({ path, url, width = 1440, height = 1100, dark = false, fullPage = false }) {
  const page = await newPage();
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: false,
  });
  // Seed the theme before the document loads.
  await cdp.send("Page.navigate", { url: BASE + "/login" });
  await cdp.once("Page.loadEventFired");
  await cdp.send("Runtime.evaluate", {
    expression: `localStorage.setItem("medassist-theme", ${JSON.stringify(dark ? "dark" : "light")})`,
  });
  const loaded = cdp.once("Page.loadEventFired");
  await cdp.send("Page.navigate", { url: BASE + url });
  await loaded;
  await sleep(2500);
  if (fullPage) {
    const { cssContentSize } = await cdp.send("Page.getLayoutMetrics");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width, height: Math.ceil(cssContentSize.height), deviceScaleFactor: 1, mobile: false,
    });
    await sleep(500);
  }
  const shot = await cdp.send("Page.captureScreenshot", {
    format: "png", captureBeyondViewport: true, fromSurface: true,
  });
  writeFileSync(path, Buffer.from(shot.data, "base64"));
  console.log(`wrote ${path}`);
  await fetch(`http://127.0.0.1:${PORT}/json/close/${page.id}`);
  cdp.ws.close();
}

try {
  await waitForDevtools();
  await capture({ path: `${OUT}/landing-dark.png`, url: "/", height: 1100, dark: true, fullPage: true });
  await capture({ path: `${OUT}/login-dark.png`, url: "/login", height: 1100, dark: true });
  await capture({ path: `${OUT}/landing-light-full.png`, url: "/", height: 1100, dark: false, fullPage: true });
} finally {
  chrome.kill();
}
