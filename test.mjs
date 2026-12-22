import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { wcagContrast, apcaContrast, generateBrandScale, exportTokens } from "./calc.mjs";

test("WCAG black on white is 21:1 AAA", () => {
  const res = wcagContrast("#000000", "#ffffff");
  assert.equal(res.ratio, 21);
  assert.equal(res.grade, "AAA");
  assert.equal(res.aaaNormal, true);
});

test("APCA detects high contrast dark-on-light and light-on-dark", () => {
  const d = apcaContrast("#111827", "#ffffff");
  assert.equal(d.polarity, "dark-on-light");
  assert.ok(d.absLc >= 90 && d.passBody);
  const l = apcaContrast("#ffffff", "#111827");
  assert.equal(l.polarity, "light-on-dark");
  assert.ok(l.absLc >= 90 && l.passBody);
});

test("Brand scale emits 11 Tailwind stops and valid CSS/JSON tokens", () => {
  const scale = generateBrandScale("#2563eb");
  assert.equal(scale.length, 11);
  assert.equal(scale[5].step, 500);
  assert.equal(scale[5].hex, "#2563eb");
  const tok = exportTokens("Acme Blue", scale);
  assert.ok(tok.css.includes("--acme-blue-500: #2563eb;"));
  assert.ok(JSON.parse(tok.tailwind)["acme-blue"]["500"] === "#2563eb");
});

test("Logo contrast preserves displayed ratios without rounding up WCAG grades", () => {
  const base = generateBrandScale("#767776")[5];
  const light = wcagContrast(base.hex, "#ffffff");
  const dark = wcagContrast(base.hex, "#0e0e11");
  assert.equal(base.onWhite, 4.5);
  assert.equal(base.onWhite, light.ratio);
  assert.equal(base.onDark, dark.ratio);
  assert.equal(light.aaNormal, false);
  assert.equal(light.aaaLarge, false);
  assert.equal(light.grade, "AA-Large");
  assert.equal(generateBrandScale("#000")[5].onWhite, 21);
});

test("index.html inline module script parses cleanly and matches default contrast calculations", () => {
  const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(match, "Expected an inline module script in index.html");

  const tmpFile = path.join(os.tmpdir(), `bcck-check-${process.pid}.mjs`);
  fs.writeFileSync(tmpFile, match[1], "utf8");
  try {
    execFileSync(process.execPath, ["--check", tmpFile], { stdio: "pipe" });
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }

  const defaultFg = "#1d4ed8";
  const defaultBg = "#ffffff";
  const w = wcagContrast(defaultFg, defaultBg);
  const a = apcaContrast(defaultFg, defaultBg);
  const scale = generateBrandScale(defaultFg);
  const darkLockup = wcagContrast(scale[2].hex, "#0e0e11");
  const brandLockup = wcagContrast(scale[5].recommendedInk, defaultFg);

  assert.match(html, new RegExp(`id="wcagRatio">${w.ratio.toFixed(2)}:1<`));
  assert.match(html, new RegExp(`id="apcaLc">Lc ${a.lc}<`));
  assert.ok(html.includes(`Light · ${defaultFg}`), "Expected Light lockup hex label");
  assert.ok(html.includes(`${w.ratio.toFixed(2)}:1 ${w.grade}`), "Expected Light lockup ratio and grade");
  assert.ok(html.includes(`Dark (200) · ${scale[2].hex}`), "Expected Dark (200) lockup hex label");
  assert.ok(html.includes(`${darkLockup.ratio.toFixed(2)}:1 ${darkLockup.grade}`), "Expected Dark lockup ratio and grade");
  assert.ok(html.includes(`Brand · ${scale[5].recommendedInk}`), "Expected Brand lockup ink label");
  assert.ok(html.includes(`${brandLockup.ratio.toFixed(2)}:1 ${brandLockup.grade}`), "Expected Brand lockup ratio and grade");
  assert.match(html, /<button type="button" class="swatch"/, "Expected keyboard-accessible swatch buttons");
  assert.match(html, /id="resetBtn"/, "Expected Reset button");
});
