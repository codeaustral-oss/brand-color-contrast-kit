// WCAG 2.2 relative luminance, contrast ratio, APCA Lc (SAPC 0.0.98G-4g), and 11-step shade scale.
export function parseHex(hex) {
  const s = String(hex || "").trim().replace(/^#/, "");
  const full = s.length === 3 ? s.split("").map(c => c + c).join("") : s;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`Invalid hex color: ${hex}`);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
    hex: "#" + full.toLowerCase(),
  };
}

export function toHex({ r, g, b }) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function relativeLuminance(rgb) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

export function wcagContrast(fgHex, bgHex) {
  const l1 = relativeLuminance(parseHex(fgHex));
  const l2 = relativeLuminance(parseHex(bgHex));
  const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
  const ratio = (hi + 0.05) / (lo + 0.05);
  return {
    ratio: Number(ratio.toFixed(2)),
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3.0,
    aaaNormal: ratio >= 7.0,
    aaaLarge: ratio >= 4.5,
    grade: ratio >= 7.0 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3.0 ? "AA-Large" : "Fail",
  };
}

export function apcaContrast(fgHex, bgHex) {
  const fg = parseHex(fgHex), bg = parseHex(bgHex);
  const y = (c) => 0.2126729 * Math.pow(c.r / 255, 2.4) + 0.7151522 * Math.pow(c.g / 255, 2.4) + 0.0721750 * Math.pow(c.b / 255, 2.4);
  let yTxt = y(fg), yBg = y(bg);
  if (yTxt < 0.022) yTxt += Math.pow(0.022 - yTxt, 1.414);
  if (yBg < 0.022) yBg += Math.pow(0.022 - yBg, 1.414);
  if (Math.abs(yBg - yTxt) < 0.0005) return { lc: 0, polarity: "flat", passBody: false, passLarge: false };
  let sapc, lc;
  if (yBg > yTxt) {
    sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
    lc = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
    lc = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
  const rounded = Number(lc.toFixed(1));
  return {
    lc: rounded,
    absLc: Math.abs(rounded),
    polarity: yBg > yTxt ? "dark-on-light" : "light-on-dark",
    passBody: Math.abs(rounded) >= 60,
    passLarge: Math.abs(rounded) >= 45,
  };
}

export function generateBrandScale(baseHex) {
  const base = parseHex(baseHex);
  const stops = [
    [50, 0.92, "light"], [100, 0.84, "light"], [200, 0.68, "light"], [300, 0.48, "light"],
    [400, 0.24, "light"], [500, 0.0, "base"], [600, 0.16, "dark"], [700, 0.34, "dark"],
    [800, 0.52, "dark"], [900, 0.68, "dark"], [950, 0.80, "dark"],
  ];
  return stops.map(([step, amt, dir]) => {
    const target = dir === "light" ? 255 : 0;
    const mix = (v) => dir === "base" ? v : v + (target - v) * amt;
    const hex = toHex({ r: mix(base.r), g: mix(base.g), b: mix(base.b) });
    const onWhite = wcagContrast(hex, "#ffffff").ratio;
    const onDark = wcagContrast(hex, "#0e0e11").ratio;
    return { step, hex, onWhite, onDark, recommendedInk: onWhite >= onDark ? "#ffffff" : "#0e0e11" };
  });
}

export function exportTokens(name, scale) {
  const slug = String(name || "brand").toLowerCase().replace(/[^a-z0-9]+/g, "-") || "brand";
  const css = [":root {", ...scale.map(s => `  --${slug}-${s.step}: ${s.hex};`), "}"].join("\n");
  const tw = JSON.stringify({ [slug]: Object.fromEntries(scale.map(s => [String(s.step), s.hex])) }, null, 2);
  return { css, tailwind: tw };
}
