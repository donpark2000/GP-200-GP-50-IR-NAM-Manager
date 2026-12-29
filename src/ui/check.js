// The name check page (journal, "Name check (Q18)"), and the Bluetooth trial (Q27). Read only.

import { BLE_TIMING, connectBleMidi } from "../core/ble-midi.js";
import { Logger } from "../core/log.js";
import { compareReads, describeComparison, PEDALS, placeLabel, readNames, summary } from "../core/name-check.js";

const $ = (sel) => document.querySelector(sel);
const fake = new URLSearchParams(location.search).has("fake");
const log = new Logger();
log.debugEnabled = true;
const lastFullRead = {}; // by pedal: { result, by }
let access = null;

const say = (text) => { $("#status").textContent = text; };

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function midi() {
  if (access) return access;
  if (fake) {
    access = (await import("../dev/fake-pedals.js")).fakeMidiAccess();
    window.fakePedals = access.pedals;
  } else {
    if (!navigator.requestMIDIAccess) throw new Error("This browser can't reach MIDI devices. Use Chrome or Edge.");
    access = await navigator.requestMIDIAccess({ sysex: true });
  }
  return access;
}

function findPort(ports, pedal, direction) {
  const all = [...ports.values()];
  log.info(`MIDI ${direction}s: ${all.map((p) => `"${p.name}" (${p.state})`).join(", ") || "none"}`);
  const found = all.filter((p) => p.state === "connected" && PEDALS[pedal].isPort(p.name));
  if (!found.length) throw new Error(`No ${pedal} found. Check that it's connected by USB and turned on.`);
  if (found.length > 1) log.warn(`${found.length} ${pedal} ${direction}s; using the first`);
  return found[0];
}

/** @returns {{ input, output, close }} */
async function openUsb(pedal) {
  const m = await midi();
  const ports = [findPort(m.inputs, pedal, "input"), findPort(m.outputs, pedal, "output")];
  const close = () => Promise.allSettled(ports.map((p) => p.close()));
  try {
    for (const p of ports) await p.open();
  } catch (e) {
    await close();
    throw e;
  }
  return { input: ports[0], output: ports[1], close };
}

async function openBluetooth(pedal) {
  const bluetooth = fake ? (window.fakeBluetooth ??= (await import("../dev/fake-bluetooth.js")).fakeBluetooth()) : navigator.bluetooth;
  return connectBleMidi({ bluetooth, log, accept: PEDALS[pedal].isPort });
}

async function run(pedal, by) {
  const buttons = [...document.querySelectorAll("button")];
  buttons.forEach((b) => { b.disabled = true; });
  say(`Reading the ${pedal} by ${by}…`);
  log.info(`--- ${pedal} by ${by}`);
  let ports = null;
  try {
    ports = await (by === "USB" ? openUsb(pedal) : openBluetooth(pedal));
    const result = await readNames(pedal, { ...ports, log, timing: by === "USB" ? undefined : BLE_TIMING });
    if (ports.stats) log.info(`Bluetooth: ${ports.stats.packets} packets, ${ports.stats.bytes} bytes, the longest ${ports.stats.longest}`);
    const before = lastFullRead[pedal];
    const comparison = before ? compareReads(before.result, result) : null;
    if (comparison) describeComparison(comparison).forEach((line) => log.info(line));
    if (!result.error) lastFullRead[pedal] = { result, by };
    show(result, by, comparison, before?.by);
    say(result.error ? `The ${pedal} read stopped early.` : `${pedal} read by ${by}.`);
  } catch (e) {
    log.error(`${e.name}: ${e.message}`);
    say(e.name === "SecurityError" || e.name === "NotAllowedError"
      ? "MIDI access was blocked. Allow MIDI devices for this site in the browser's site settings, then try again."
      : e.message);
  } finally {
    await ports?.close();
    buttons.forEach((b) => { b.disabled = false; });
  }
}

const STATE_TEXT = { loaded: "Loaded", empty: "Empty", factory: "Factory" };

function table(pedal, title, places, changed, withSum) {
  const rows = places.map((p) => el("tr", { className: changed.has(p) ? "changed" : p.state === "unexpected" ? "unexpected" : "" },
    el("td", { textContent: placeLabel(pedal, p) }),
    el("td", { textContent: STATE_TEXT[p.state] ?? `Not as expected (flag ${p.flag})` }),
    el("td", { className: "name", textContent: p.name }),
    ...(withSum ? [el("td", { textContent: p.sum })] : []),
    el("td", { textContent: changed.has(p) ? `Was “${changed.get(p).name}”` : "" })));
  const heads = ["Place", "State", "Name", ...(withSum ? ["Sum"] : []), "Changed"];
  return el("table", {}, el("caption", { textContent: title }),
    el("thead", {}, el("tr", {}, ...heads.map((h) => el("th", { textContent: h })))),
    el("tbody", {}, ...rows));
}

function show(result, by, comparison, byBefore) {
  const changed = new Map(comparison?.changes.map((c) => [c.after, c.before]));
  const of = (kind) => result.places.filter((p) => p.kind === kind);
  const withSum = result.pedal === "GP-200";
  const snapTones = of("snapTone").filter((p) => p.state !== "factory" || changed.has(p));
  const factory = result.places.length - of("ir").length - snapTones.length;
  const section = el("section", { id: `result-${result.pedal}` },
    el("h2", { textContent: `${result.pedal} by ${by}` }),
    el("p", { textContent: summary(result), className: result.error ? "problem" : "" }));
  if (comparison) {
    const names = comparison.changes.map((c) => placeLabel(result.pedal, c.after)).join(", ");
    section.append(el("p", { textContent: `Compared with the read before, by ${byBefore}: ${comparison.compared} of ${comparison.total} places compared, ${names ? `changed: ${names}` : "none changed"}.` }));
  }
  section.append(el("div", { className: "tables" },
    table(result.pedal, "User IRs", of("ir"), changed, withSum),
    table(result.pedal, factory ? `SnapTones (${factory} factory ones not shown)` : "SnapTones", snapTones, changed, withSum)));
  const old = document.getElementById(section.id);
  if (old) old.replaceWith(section);
  else $("#results").append(section);
}

function saveLog() {
  const now = new Date();
  const stamp = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace("T", "_").replaceAll(":", "");
  const text = log.text([
    "Name check log (GP-200 & GP-50 IR & NAM Manager)",
    `Saved: ${now.toString()}`,
    `Browser: ${navigator.userAgent}`,
    `Page: ${location.href}${fake ? " (FAKE PEDALS)" : ""}`,
  ]);
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  el("a", { href: url, download: `name-check_${stamp}.log` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

for (const b of document.querySelectorAll("[data-pedal]")) b.addEventListener("click", () => run(b.dataset.pedal, b.dataset.by));
$("#save").addEventListener("click", saveLog);
document.querySelectorAll("button").forEach((b) => { b.disabled = false; });
say(fake ? "Using fake pedals." : "Ready.");
