# Brand Color Contrast Kit

[![CI](https://github.com/codeaustral-oss/brand-color-contrast-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/codeaustral-oss/brand-color-contrast-kit/actions/workflows/ci.yml)

Zero-dependency **WCAG 2.2 AA/AAA + APCA Lc** contrast checker, **11-step brand shade generator (50–950)**, **SVG logo safe-zone lockup previewer**, and **CSS / Tailwind token exporter**.

- **Live App:** https://codeaustral-oss.github.io/brand-color-contrast-kit/
- **Companion Brand Studio:** [LogoAhora](https://logoahora.com/)

## Usage (Node ESM)

```js
import { wcagContrast, apcaContrast, generateBrandScale, exportTokens } from "./calc.mjs";

console.log(wcagContrast("#1d4ed8", "#ffffff"));
console.log(apcaContrast("#1d4ed8", "#ffffff"));
console.log(exportTokens("brand", generateBrandScale("#1d4ed8")).css);
```

## Test

```bash
npm test
```

## License

MIT — CodeAustral LLC
