import test from "node:test";
import assert from "node:assert/strict";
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
