// Brave/Chromium'u arka planda açıp sayfada JavaScript çalıştırır (ek paket gerekmez).
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function withBrowser(work, port = 9340, url = "about:blank") {
  const browser = spawn(process.env.BROWSER_BIN || "/usr/bin/brave", [
    "--headless=new", `--remote-debugging-port=${port}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "pano-"))}`, url
  ], { stdio: "ignore" });
  try {
    let tab;
    for (let i = 0; i < 50 && !tab; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 200));
      try {
        tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
      } catch { /* tarayıcı henüz açılıyor */ }
    }
    const socket = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((resolve) => { socket.onopen = resolve; });
    const run = (expression) => new Promise((resolve, reject) => {
      socket.onmessage = (event) => {
        const { id, result } = JSON.parse(event.data);
        if (id !== 1) return;
        if (result.exceptionDetails) reject(new Error(result.exceptionDetails.exception.description));
        else resolve(result.result.value);
      };
      socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } }));
    });
    const value = await work(run);
    socket.close();
    return value;
  } finally {
    browser.kill();
  }
}
