# Theming and Internationalization (i18n)

`@clearsign/react` is customizable without forking: override CSS custom properties, switch between light and dark themes, supply translated `ClearSignMessages` dictionaries, stress-test with pseudo-localization, and render in Right-to-Left (RTL) layouts.

---

## 1. CSS Custom Properties (Design Tokens)

All values below are the actual defaults in `src/styles.module.css` and are verified against WCAG 2.1 AA (`>= 4.5:1`) by `test/unit/themeContrast.test.ts` (which parses `src/styles.module.css` directly).

### Color & Surface Tokens

| CSS Variable                  | Default (Light)      | Default (Dark)        | Purpose                            |
| ----------------------------- | -------------------- | --------------------- | ---------------------------------- |
| `--clearsign-bg`              | `#ffffff`            | `#121212`             | Modal card background              |
| `--clearsign-text`            | `#1a1a1a`            | `#f5f5f5`             | Primary text                       |
| `--clearsign-text-muted`      | `#5f6368`            | `#a0a6ad`             | Secondary text and section headers |
| `--clearsign-border`          | `#e5e5e5`            | `#333333`             | Borders and dividers               |
| `--clearsign-border-subtle`   | `#f1f3f4`            | `#242424`             | Subtle divider lines               |
| `--clearsign-surface`         | `#f8f9fa`            | `#1e1e1e`             | Cards, argument boxes, code blocks |
| `--clearsign-surface-hover`   | `#f1f3f4`            | `#292929`             | Interactive row hover state        |
| `--clearsign-surface-focused` | `#e8f0fe`            | `#1f2d40`             | Focused tree item highlight        |
| `--clearsign-overlay`         | `rgba(0, 0, 0, 0.5)` | `rgba(0, 0, 0, 0.75)` | Backdrop overlay                   |
| `--clearsign-primary`         | `#1a73e8`            | `#8ab4f8`             | Approve button and primary links   |
| `--clearsign-primary-hover`   | `#1557b0`            | `#aecbfa`             | Primary button hover               |
| `--clearsign-primary-text`    | `#ffffff`            | `#121212`             | Text on primary buttons            |
| `--clearsign-positive`        | `#137333`            | `#81c995`             | Positive balance delta text        |
| `--clearsign-negative`        | `#c5221f`            | `#f28b82`             | Negative balance delta text        |

### Warning & Risk Banner Tokens

| CSS Variable                    | Default (Light) | Default (Dark) | Purpose                     |
| ------------------------------- | --------------- | -------------- | --------------------------- |
| `--clearsign-risk-ok-bg`        | `#e6f4ea`       | `#0f381e`      | Safe / OK banner background |
| `--clearsign-risk-ok-text`      | `#137333`       | `#81c995`      | Safe / OK banner text       |
| `--clearsign-risk-review-bg`    | `#fef7e0`       | `#3c2a04`      | Review banner background    |
| `--clearsign-risk-review-text`  | `#854400`       | `#fdd663`      | Review banner text          |
| `--clearsign-risk-blocked-bg`   | `#fce8e6`       | `#441616`      | Blocked banner background   |
| `--clearsign-risk-blocked-text` | `#c5221f`       | `#f28b82`      | Blocked banner text         |
| `--clearsign-risk-info-bg`      | `#e8f0fe`       | `#102a45`      | Info banner background      |
| `--clearsign-risk-info-text`    | `#174ea6`       | `#8ab4f8`      | Info banner text            |

### Spacing, Radius & Typography Tokens

| CSS Variable              | Default              | Purpose                             |
| ------------------------- | -------------------- | ----------------------------------- |
| `--clearsign-space-xxs`   | `2px`                | Minimal inline gap                  |
| `--clearsign-space-xs`    | `4px`                | Tight padding                       |
| `--clearsign-space-sm`    | `8px`                | Small padding & gaps                |
| `--clearsign-space-md`    | `12px`               | Medium padding                      |
| `--clearsign-space-lg`    | `16px`               | Modal body/header padding           |
| `--clearsign-space-xl`    | `20px`               | Large spacing                       |
| `--clearsign-radius-sm`   | `4px`                | Badges and compact controls         |
| `--clearsign-radius-md`   | `8px`                | Dialog and primary buttons          |
| `--clearsign-radius-lg`   | `12px`               | Large surfaces                      |
| `--clearsign-font-family` | system UI font stack | Dialog typography                   |
| `--clearsign-font-mono`   | monospace font stack | Addresses, hashes, and Raw XDR view |

---

## 2. Light & Dark Theme Modes

By default, `@clearsign/react` follows `@media (prefers-color-scheme: dark)`. You can force a theme with the `theme` prop or a `data-theme` attribute:

```tsx
<ClearSignModal
  preview={preview}
  onApprove={onApprove}
  onReject={onReject}
  theme="dark" // "light" | "dark" | "auto"
/>
```

---

## 3. Custom Brand Theme Example

```css
.my-dapp-theme {
  --clearsign-bg: #0d1117;
  --clearsign-surface: #161b22;
  --clearsign-surface-hover: #21262d;
  --clearsign-border: #30363d;
  --clearsign-text: #f0f6fc;
  --clearsign-text-muted: #8b949e;
  --clearsign-primary: #00d4aa;
  --clearsign-primary-hover: #00b894;
  --clearsign-primary-text: #051412;
  --clearsign-font-mono: "Fira Code", monospace;
}
```

---

## 4. Internationalization (i18n) — Spanish Example

Override any subset of `ClearSignMessages` globally via `ClearSignProvider` or per modal via the `messages` prop:

```tsx
import React from "react";
import {
  ClearSignProvider,
  ClearSignModal,
  useClearSign,
  type ClearSignMessages,
} from "@clearsign/react";

const SPANISH_MESSAGES: Partial<ClearSignMessages> = {
  modalTitle: "Vista Previa de Transacción",
  decodingPreview: "Decodificando y simulando la transacción…",
  approve: "Aprobar",
  reject: "Rechazar",
  close: "Cerrar",
  signing: "Firmando...",
  riskOk: "Decodificada y verificada",
  riskReview: "Revisar con cuidado",
  riskBlocked: "Firma bloqueada",
  statusSuccess: "Transacción firmada",
  sectionSummary: "Resumen",
  sectionBalanceChanges: "Cambios de Saldo",
  sectionCallDetails: "Detalles de la Llamada",
  sectionAuthorizations: "Autorizaciones",
  sectionNetwork: "Red",
  sectionFees: "Comisiones",
  sectionWarnings: "Advertencias",
  reviewCheckboxLabel: "He revisado las advertencias",
  tabDetails: "Detalles",
  tabRaw: "Sin procesar",
  copyXdr: "Copiar XDR",
  copyJson: "Copiar JSON",
};

export function App() {
  const { preview, open, onApprove, onReject } = useClearSign({
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
  });

  return (
    <ClearSignProvider messages={SPANISH_MESSAGES}>
      {open && (
        <ClearSignModal
          preview={preview}
          onApprove={onApprove}
          onReject={onReject}
        />
      )}
    </ClearSignProvider>
  );
}
```

---

## 5. Pseudo-Localization & RTL

```tsx
import {
  createPseudoLocalizedMessages,
  ClearSignProvider,
} from "@clearsign/react";

const pseudoMessages = createPseudoLocalizedMessages();
```

CSS logical properties (`margin-inline`, `padding-inline`, `border-inline-start`) automatically adapt when rendered inside `<div dir="rtl">`.
