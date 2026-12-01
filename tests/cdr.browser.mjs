import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const appUrl = process.env.NPT_APP_URL || 'http://127.0.0.1:5178';
const debugUrl = process.env.NPT_CDP_URL || 'http://127.0.0.1:9227';
const { webSocketDebuggerUrl } = await (await fetch(`${debugUrl}/json/version`)).json();
const socket = new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
let sequence = 0;
const pending = new Map(), errors = [];
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data), request = pending.get(message.id);
  if (message.method === 'Runtime.exceptionThrown' || (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error')) errors.push(message.params);
  if (!request) return;
  pending.delete(message.id); clearTimeout(request.timeout);
  if (message.error) request.reject(new Error(JSON.stringify(message.error))); else request.resolve(message.result);
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++sequence, timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout: ${method}`)); }, 10000);
    pending.set(id, { resolve, reject, timeout }); socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
const { browserContextId } = await send('Target.createBrowserContext');
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId); await send('Runtime.enable', {}, sessionId);
  await send('Page.bringToFront', {}, sessionId);
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, sessionId);
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const until = async (check, label) => {
    for (let i = 0; i < 200; i++) { if (await check()) return; await delay(50); }
    throw new Error(`Timeout: ${label}`);
  };
  const snapshot = () => evaluate('JSON.parse(localStorage.npt_session_backup)');
  const click = label => evaluate(`(() => { const button = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(label)}); if (!button || button.disabled) throw new Error('Unavailable: '+${JSON.stringify(label)}); button.click(); })()`);
  const fixture = {
    sessionUUID: "cdr-test", lastUpdated: Date.now(), screen: { name: "menu" },
    sessionData: { collection_version: 2, cdr: null, demographics_saved: true, demographics: { patient_initials: "TEST" } },
  };
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    if (location.origin === ${JSON.stringify(new URL(appUrl).origin)}) {
      Object.defineProperty(navigator, "standalone", {value:true});
      if (!localStorage.getItem("sessionUUID")) {
        localStorage.setItem("auth_ok", "true");
        localStorage.setItem("sessionUUID", "cdr-test");
        const now = new Date();
        localStorage.setItem("system_update_reminder_shown_on", [now.getFullYear(), String(now.getMonth()+1).padStart(2,"0"), String(now.getDate()).padStart(2,"0")].join("-"));
        localStorage.setItem("npt_session_backup", ${JSON.stringify(JSON.stringify(fixture))});
      }
      const resumed = localStorage.getItem("cdr_battery_fixture");
      if (resumed) {
        localStorage.setItem("npt_session_backup", resumed);
        localStorage.removeItem("cdr_battery_fixture");
      }
    }` }, sessionId);
  await send("Page.navigate", { url: appUrl }, sessionId);
  const tile = `[...document.querySelectorAll(".tile-btn")].find(b => b.textContent.startsWith("CDR®"))`;
  await until(() => evaluate(`!!${tile} && !${tile}.disabled`), "CDR tile");
  assert.equal(await evaluate(`${tile}.previousElementSibling.textContent.trim()`), "Fragebögen");
  await click("Testungsaufbau für Fragestellungen");
  const battery = `[...document.querySelectorAll("section")].find(s => s.querySelector("button")?.textContent.includes("Demenz-Diagnostik/Memory Clinic"))`;
  await evaluate(`${battery}.querySelector("button").click()`);
  await evaluate(`[...${battery}.querySelectorAll("button")].find(b => b.textContent.trim() === "Testbatterie starten").click()`);
  await until(async () => (await snapshot()).activePipeline?.steps.length > 0, "Memory Clinic battery");
  const state = await snapshot();
  const steps = state.activePipeline.steps;
  assert.deepEqual(steps.slice(-4).map(s => s.key), ["phq9", "gad7", "gds", "cdr"]);
  // Resume a synthetic battery immediately before its final step via normal hydration.
  state.activePipeline.index = steps.length - 2;
  state.screen = steps.at(-2).route;
  state.sessionData.cdr = { ratings: { memory: 0.5 }, scoring_version: "CDR_Morris1993_v1" };
  state.lastUpdated = Date.now() + 1000;
  await evaluate(`localStorage.setItem("cdr_battery_fixture", ${JSON.stringify(JSON.stringify(state))})`);
  const reload = async selector => {
    const before = await evaluate("performance.timeOrigin");
    await send("Page.reload", {}, sessionId);
    await until(async () => {
      try { return await evaluate(`performance.timeOrigin !== ${before} && !!document.querySelector(${JSON.stringify(selector)})`); }
      catch { return false; }
    }, selector);
  };
  await reload("main button");
  await until(() => evaluate('!![...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Fertig")'), "restored GDS");
  await click("Fertig");
  const groups = 'section[aria-label^="CDR®"] [role="group"]';
  const results = 'dl[aria-label="CDR-Ergebnisse"]';
  const rate = (index, label) => evaluate(`[...document.querySelectorAll('${groups}')[${index}].querySelectorAll("button")].find(b => b.textContent === ${JSON.stringify(label)}).click()`);
  await until(() => evaluate(`document.querySelectorAll('${groups}').length === 6`), "GDS advances to CDR");
  assert.equal(await evaluate(`document.querySelectorAll('${groups}')[5].querySelectorAll('button').length`), 4);
  for (const [width, height] of [[375, 812], [768, 1024], [1024, 768]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true }, sessionId);
    const usable = await evaluate(`[...document.querySelectorAll('${groups}')].every(group => {
      const buttons = [...group.querySelectorAll("button")].map(b => b.getBoundingClientRect());
      return buttons.every(b => b.width >= 44 && b.height >= 44 && b.left >= 0 && b.right <= innerWidth && b.top === buttons[0].top);
    })`);
    assert.equal(usable, true, `CDR touch targets in one row at ${width}px`);
  }
  assert.equal((await snapshot()).sessionData.cdr.ratings.memory, "0,5");
  await rate(0, "0,5"); // Toggle off the restored rating, then enter it again.
  await rate(0, "0,5");
  assert.equal((await snapshot()).sessionData.cdr.ratings.memory, "0,5");
  await rate(1, "0");
  assert.equal(await evaluate(`!!document.querySelector('${results}')`), false);
  const production = await evaluate('!!document.querySelector(\'script[type="module"][src^="/assets/"]\')');
  if (production) {
    await until(() => evaluate('!!navigator.serviceWorker.controller && document.querySelector("[data-offline-status]")?.textContent.includes("Für Offlinebetrieb bereit")'), "cached production app");
    await send("Network.enable", {}, sessionId);
    await send("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }, sessionId);
  }
  await reload(groups);
  assert.equal(await evaluate(`document.querySelectorAll('${groups} button[aria-pressed="true"]').length`), 2);
  assert.equal((await snapshot()).sessionData.cdr.ratings.orientation, 0);
  await evaluate('document.querySelector(\'button[aria-label="Kriterien für Persönliche Pflege"]\').click()');
  const guide = 'dialog[aria-labelledby="cdr-guide-title"][open]';
  await until(() => evaluate(`!!document.querySelector('${guide}')`), "CDR criteria");
  assert.equal(await evaluate(`document.querySelectorAll('${guide} li button').length`), 4);
  assert.equal(await evaluate(`document.querySelector('${guide} li').textContent.includes('vollständig selbstständig')`), true);
  await evaluate(`document.querySelector('${guide} li button').click()`);
  assert.equal((await snapshot()).sessionData.cdr.ratings.personal_care, 0);
  for (const index of [2, 3, 4]) await rate(index, "0");
  const scores = () => evaluate(`[...document.querySelectorAll('${results} dd')].map(n => n.textContent.trim())`);
  assert.deepEqual(await scores(), ["0,5", "0,5 / 18"]);
  await rate(1, "0");
  assert.deepEqual(await scores(), []);
  await rate(1, "1");
  assert.deepEqual(await scores(), ["0,5", "1,5 / 18"]);
  await click("Fertig");
  await until(() => evaluate(`!!${tile}`), "return to menu");
  assert.equal((await snapshot()).activePipeline, null);
  assert.match(await evaluate(`${tile}.textContent`), /erfasst/);
  await evaluate(`${tile}.click()`);
  assert.deepEqual(await scores(), ["0,5", "1,5 / 18"]);
  await click("CSV Export");
  await until(() => evaluate('!!document.querySelector("#npt-csv-content")'), "CSV preview");
  const [headers, cells] = (await evaluate('document.querySelector("#npt-csv-content").value')).split("\n").map(line => line.split(";"));
  const csv = Object.fromEntries(headers.map((key, i) => [key, cells[i].replaceAll('"', '')]));
  assert.deepEqual([csv.cdr_global, csv.cdr_sum_of_boxes, csv.cdr_memory, csv.cdr_orientation, csv.cdr_personal_care, csv.cdr_assessment_status], ["0,5", "1,5", "0,5", "1", "0", "completed"]);
  assert.ok(headers.indexOf("cdr_memory") > headers.indexOf("qolie31_assessment_status"));
  await click("← Zurück zur Testung");
  await click("PDF Export");
  const report = ".npt-pdf-report section";
  await until(() => evaluate(`!!document.querySelector('${report}')`), "PDF report");
  const pdfRows = await evaluate(`[...document.querySelectorAll('${report} tr')].map(row => [...row.cells].map(cell => cell.textContent))`);
  assert.equal(pdfRows.length, 8);
  assert.deepEqual(pdfRows.slice(0, 2), [["Global CDR", "0,5"], ["CDR Sum of Boxes (0–18)", "1,5"]]);
  assert.deepEqual(pdfRows.at(-1), ["Persönliche Pflege", "0"]);
  await click("← Zurück zur Testung");
  await click("Übersicht");
  await evaluate('[...document.querySelectorAll(".tile-btn")].find(b => b.textContent.includes("CERAD plus")).click()');
  await click("Boston Naming Test");
  await click("Richtig");
  await until(async () => (await snapshot()).sessionData.cerad_benennen?.total === 1, "CERAD input");
  const beforeGuide = (await snapshot()).sessionData;
  await click("CDR-Kriterien nachschlagen");
  await until(() => evaluate(`!!document.querySelector('${guide}')`), "CERAD reference");
  const domains = await evaluate(`[...document.querySelectorAll('${guide} option')].map(option => option.value)`);
  assert.equal(domains.length, 6);
  for (const key of domains) {
    await evaluate(`(() => { const select = document.querySelector('${guide} select'); select.value = ${JSON.stringify(key)}; select.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const anchors = await evaluate(`[...document.querySelectorAll('${guide} li')].map(item => item.lastElementChild.lastElementChild.textContent)`);
    assert.equal(anchors.length, key === "personal_care" ? 4 : 5);
    assert.ok(anchors.every(text => text.length > 10));
  }
  assert.equal(await evaluate(`document.querySelectorAll('${guide} li button').length`), 0);
  await click("Schließen");
  assert.deepEqual((await snapshot()).sessionData.cerad_benennen, beforeGuide.cerad_benennen);
  assert.deepEqual((await snapshot()).sessionData.cdr, beforeGuide.cdr);
  assert.equal((await snapshot()).screen.name, "cerad_benennen");
  assert.equal(errors.length, 0, JSON.stringify(errors));
  console.log("PASS: Memory Clinic order, CDR completion, reload, editing and consistent CSV/PDF exports" + (production ? " offline." : "."));
} finally {
  await send("Target.disposeBrowserContext", { browserContextId });
  socket.close();
}
