# Soroban Clear-Sign Kit — Frontend React Kit (`@clearsign/react`)

[![CI](https://github.com/Soroban-Clear-Sign-Kit/scsk-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Soroban-Clear-Sign-Kit/scsk-frontend/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

The Frontend package of the **Soroban Clear-Sign Kit (SCSK)** provides accessible React hooks, modal components, and decoupled wallet adapters for inspecting, simulating, and clear-signing **Stellar & Soroban** transactions with fail-closed security.

---

## Why SCSK? (How It Fits the Stellar Ecosystem)

Soroban smart contract transactions can contain nested cross-contract authorizations (`SorobanAuthorizationEntry` trees), SEP-41 unlimited token approvals (`i128::MAX`), fee-bump sponsors, and opaque `ScVal` arguments that end users cannot safely verify from raw Base64 XDR.

- **Complements Freighter & Stellar Wallets Kit**: Wallets handle key custody and signing; `@clearsign/react` sits **in front of** any wallet (`freighterAdapter`, `stellarWalletsKitAdapter`, or custom `SignerAdapter`) to simulate via Soroban RPC, run policy checks, and require explicit human review before the wallet popup ever opens.
- **Complements Stellar Lab**: Stellar Lab is a developer debugging tool; SCSK is a drop-in, zero-bloat (`~14 KB` brotlied) React UI kit embedded directly inside production Stellar dApps.

---

## Architecture Overview

```mermaid
flowchart LR
  dApp["Stellar dApp (Unsigned XDR)"] --> Hook["useClearSign / withClearSign"]
  Hook --> Core["@clearsign/core buildPreview()"]
  Core <--> RPC["Soroban RPC (getNetwork, getLedgerEntries, simulateTransaction)"]
  Core --> Modal["ClearSignModal (Fail-Closed Gate: ok / review / blocked)"]
  Modal -- "Approved" --> Adapter["SignerAdapter (Freighter / Stellar Wallets Kit / Custom)"]
  Modal -- "Rejected or Blocked" --> Abort["ClearSignRejectedError / WalletSigningError"]
  Adapter --> Signed["Signed Envelope XDR"]
```

---

## Clean-Clone Walkthrough (Under 5 Minutes)

Run the live Soroban Testnet demo locally from a clean clone (no Freighter extension or funded account required to simulate):

```bash
# 1. Clone the repository
git clone https://github.com/Soroban-Clear-Sign-Kit/scsk-frontend.git
cd scsk-frontend

# 2. One-step bootstrap (clones/builds sibling @clearsign/core & installs workspace deps)
node scripts/setup.mjs

# 3. Launch the interactive live Testnet demo app
pnpm run dev
```

Open **`http://localhost:5173`**, pick any of the 4 real Soroban Testnet presets (SAC Token Transfer, Unlimited SEP-41 Approve, Fee-Bump + Memo, or Expired Transaction), and click **Simulate Live on Testnet (No Wallet)**. See [example/README.md](example/README.md) for documented expected output for every preset.

---

## Installation Status

> **Pre-npm Release Notice:** `@clearsign/react` and `@clearsign/core` are currently distributed via GitHub Releases / source tarballs while npm organization publishing is finalized.

### Option A: Workspace / Source Setup (Works Today)

```bash
git clone https://github.com/Soroban-Clear-Sign-Kit/scsk-frontend.git
cd scsk-frontend
node scripts/setup.mjs
```

### Option B: Pack Local Tarball for Another App

```bash
pnpm run build
pnpm pack
# Install the generated clearsign-react-*.tgz alongside clearsign-core-*.tgz
```

### Option C: npm (Once Published)

```bash
pnpm add @clearsign/react @clearsign/core @stellar/stellar-sdk
# Optional wallet signer libraries:
pnpm add @stellar/freighter-api
# or
pnpm add @creit.tech/stellar-wallets-kit
```

---

## Quick Start Against Soroban Testnet

`signTransaction(xdr)` automatically simulates the transaction, opens `ClearSignModal`, enforces fail-closed security gating, and invokes your configured wallet adapter only after approval:

```tsx
import React, { useState } from "react";
import {
  ClearSignModal,
  useClearSign,
  stellarExpertUrl,
} from "@clearsign/react";
import { freighterAdapter } from "@clearsign/react/adapters/freighter";
import "@clearsign/react/styles.css";

// Real Soroban Testnet SAC transfer XDR (verified against soroban-testnet.stellar.org)
const TESTNET_SAMPLE_XDR =
  "AAAAAgAAAACKHGoJlvcC+kPnIKPhQhxFVRDWaCjhBF0UQT9QsWnc9QAAJxAATaEeAAAADQAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAGAAAAAAAAAABAiMW1feUd3ZLcRjgE9iehksTK/dzffBv3Dfe+pgGyKUAAAAIdHJhbnNmZXIAAAADAAAAEgAAAAAAAAAAihxqCZb3AvpD5yCj4UIcRVUQ1mgo4QRdFEE/ULFp3PUAAAASAAAAAAAAAADkiCqJKF1eXt6Ug4Q+fYUVV4ccUdbV7BLYkoV8MT5LSQAAAAoAAAAAAAAAAAAAAAAAAABkAAAAAAAAAAAAAAAA";

export function SorobanTestnetSigner() {
  const [status, setStatus] = useState<string | null>(null);

  const {
    open,
    preview,
    loading,
    isSigning,
    signedXdr,
    error,
    signTransaction,
    onApprove,
    onReject,
  } = useClearSign({
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
    adapter: freighterAdapter(),
    policy: true,
  });

  const handleSign = async () => {
    setStatus("Simulating against Soroban Testnet...");
    try {
      const signed = await signTransaction(TESTNET_SAMPLE_XDR);
      setStatus("Transaction signed successfully!");
      console.log("Signed Envelope XDR:", signed);
    } catch (err) {
      setStatus(`Stopped: ${(err as Error).message}`);
    }
  };

  return (
    <div>
      <button onClick={handleSign} disabled={loading || isSigning}>
        {loading
          ? "Simulating..."
          : isSigning
            ? "Signing in Freighter..."
            : "Preview & Sign Transaction"}
      </button>

      {status && <p>{status}</p>}
      {error && <p role="alert">Error: {error.message}</p>}
      {signedXdr && <p>Signed XDR: {signedXdr.slice(0, 32)}...</p>}

      {open && (
        <ClearSignModal
          preview={preview}
          loading={loading}
          isSigning={isSigning}
          useAuthorizationTree={true}
          getExplorerUrl={stellarExpertUrl}
          onApprove={onApprove}
          onReject={onReject}
        />
      )}
    </div>
  );
}
```

> If you only want approval gating without an adapter (for example, wrapping your own signing flow), call `const approved = await requestApproval(xdr)` instead of `signTransaction(xdr)`.

---

## Modal States (Visual Preview)

`ClearSignModal` renders 6 states with WAI-ARIA semantics, live announcements, and fail-closed gating:

| State       | Light Theme                                          | Dark Theme                                         | Purpose & Gating                                                                              |
| :---------- | :--------------------------------------------------- | :------------------------------------------------- | :-------------------------------------------------------------------------------------------- |
| **Ready**   | ![Ready Light](docs/screenshots/ready-light.png)     | ![Ready Dark](docs/screenshots/ready-dark.png)     | Simulation succeeded (`risk: "ok"`). Approve enabled immediately.                             |
| **Loading** | ![Loading Light](docs/screenshots/loading-light.png) | ![Loading Dark](docs/screenshots/loading-dark.png) | `aria-busy="true"` dialog while Soroban RPC simulates the transaction.                        |
| **Review**  | ![Review Light](docs/screenshots/review-light.png)   | ![Review Dark](docs/screenshots/review-dark.png)   | Warnings require explicit checkbox acknowledgment before Approve is enabled.                  |
| **Blocked** | ![Blocked Light](docs/screenshots/blocked-light.png) | ![Blocked Dark](docs/screenshots/blocked-dark.png) | Critical risk (network mismatch, expired tx, blocked policy, simulation failure). No Approve. |
| **Error**   | ![Error Light](docs/screenshots/error-light.png)     | ![Error Dark](docs/screenshots/error-dark.png)     | Surfaces error details with `role="alert"` and Reject action.                                 |
| **Success** | ![Success Light](docs/screenshots/success-light.png) | ![Success Dark](docs/screenshots/success-dark.png) | Transaction signed confirmation with Close action.                                            |

---

## Props & Hook Reference

### `<ClearSignModal />`

| Prop                   | Type                                                                     | Default            | Description                                                                          |
| :--------------------- | :----------------------------------------------------------------------- | :----------------- | :----------------------------------------------------------------------------------- |
| `preview`              | `ClearSignPreview \| null`                                               | **Required**       | Parsed and simulated preview from `@clearsign/core`.                                 |
| `onApprove`            | `(acknowledgedWarnings?: WarningViewModel[]) => void`                    | **Required**       | Fired on Approve (`ok` or checked `review` only; no-op when `blocked`).              |
| `onReject`             | `() => void`                                                             | **Required**       | Fired on Reject click or `Escape` (suppressed while `isSigning` / `isPending`).      |
| `loading`              | `boolean`                                                                | `false`            | Shows `aria-busy="true"` loading state when `preview` is `null`.                     |
| `isSigning`            | `boolean`                                                                | `false`            | Disables action buttons and suppresses `Escape` while wallet signature is in flight. |
| `isPending`            | `boolean`                                                                | `false`            | Alias for pending signature lock state.                                              |
| `status`               | `"decoding" \| "ready" \| "review" \| "blocked" \| "error" \| "success"` | `undefined`        | Optional explicit visual/announcement status override (cannot bypass `blocked`).     |
| `errorMessage`         | `string`                                                                 | `undefined`        | Error text shown when `status="error"`.                                              |
| `useAuthorizationTree` | `boolean`                                                                | `false`            | Renders `preview.auth` using the collapsible WAI-ARIA `AuthorizationTree`.           |
| `authTree`             | `AuthTreeNode[]`                                                         | `undefined`        | Custom authorization tree nodes (overrides `preview.auth`).                          |
| `defaultExpandedDepth` | `number`                                                                 | `2`                | Initial expanded depth forwarded to `AuthorizationTree`.                             |
| `onNodeSelect`         | `(node: AuthTreeNode) => void`                                           | `undefined`        | Callback fired when a node is selected in `AuthorizationTree`.                       |
| `getExplorerUrl`       | `(contractId: string, networkPassphrase?: string) => string \| null`     | `undefined`        | Renders external explorer link (`↗`) next to contract IDs (e.g. `stellarExpertUrl`). |
| `stateDiffs`           | `readonly StateDiffItem[]`                                               | `undefined`        | Custom ledger state diffs rendered in paginated `StateDiffViewer`.                   |
| `theme`                | `"light" \| "dark" \| "auto"`                                            | `"auto"`           | Overrides `prefers-color-scheme`.                                                    |
| `messages`             | `Partial<ClearSignMessages>`                                             | `DEFAULT_MESSAGES` | Per-instance UI copy/i18n overrides.                                                 |
| `className`            | `string`                                                                 | `undefined`        | Custom CSS class appended to the dialog element.                                     |
| `ariaLabel`            | `string`                                                                 | `undefined`        | Custom accessible label (defaults to `aria-labelledby="clearsign-modal-title"`).     |

### `useClearSign(options)`

#### Options (`UseClearSignOptions`)

| Option                 | Type                                           | Default      | Description                                                                          |
| :--------------------- | :--------------------------------------------- | :----------- | :----------------------------------------------------------------------------------- |
| `rpcUrl`               | `string`                                       | **Required** | Soroban RPC URL (e.g. `https://soroban-testnet.stellar.org`).                        |
| `networkPassphrase`    | `string`                                       | **Required** | Expected Stellar network passphrase.                                                 |
| `adapter`              | `SignerAdapter`                                | `undefined`  | Optional wallet adapter (`freighterAdapter()`, `stellarWalletsKitAdapter({ kit })`). |
| `policy`               | `PolicyConfig \| boolean`                      | `undefined`  | Forwarded to `@clearsign/core` `buildPreview` (pass `true` for built-in rules).      |
| `knownSpenders`        | `ReadonlyArray<string> \| ReadonlySet<string>` | `undefined`  | Trusted spender addresses for `APPROVAL_NEW_SPENDER` policy checks.                  |
| `options`              | `BuildPreviewInput["options"]`                 | `undefined`  | Forwarded to `@clearsign/core` (`rpcTimeoutMs`, `minAuthValidityLedgers`, `locale`). |
| `onSimulationComplete` | `(preview: ClearSignPreview) => void`          | `undefined`  | Invoked immediately when `buildPreview` resolves.                                    |

#### Return Object (`UseClearSignResult`)

| Member            | Type                                                               | Description                                                                        |
| :---------------- | :----------------------------------------------------------------- | :--------------------------------------------------------------------------------- |
| `open`            | `boolean`                                                          | Whether `ClearSignModal` should be mounted.                                        |
| `preview`         | `ClearSignPreview \| null`                                         | Decoded preview object from `@clearsign/core`.                                     |
| `loading`         | `boolean`                                                          | `true` while `buildPreview` is running.                                            |
| `isSigning`       | `boolean`                                                          | `true` while `adapter.signTransaction` is in flight.                               |
| `signedXdr`       | `string \| null`                                                   | Signed transaction envelope XDR returned by the adapter.                           |
| `error`           | `Error \| null`                                                    | Last simulation, rejection, or wallet signing error.                               |
| `requestApproval` | `(xdr: string, opts?: RequestApprovalOptions) => Promise<boolean>` | Opens modal and resolves `true` if approved or `false` if rejected/blocked/failed. |
| `signTransaction` | `(xdr: string, opts?: RequestApprovalOptions) => Promise<string>`  | Simulates, gates approval, and signs via `adapter`.                                |
| `onApprove`       | `(acknowledgedWarnings?: WarningViewModel[]) => void`              | Handler passed to `ClearSignModal.onApprove`.                                      |
| `onReject`        | `() => void`                                                       | Handler passed to `ClearSignModal.onReject`.                                       |
| `reset`           | `() => void`                                                       | Clears preview/error/signed state and fails closed any pending request.            |

---

## Signer Adapters

Wallet signing is decoupled from UI components via dedicated subpath exports (zero overhead in the main bundle):

### 1. Freighter (`@clearsign/react/adapters/freighter`)

```tsx
import { useClearSign } from "@clearsign/react";
import { freighterAdapter } from "@clearsign/react/adapters/freighter";

const { signTransaction } = useClearSign({
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  adapter: freighterAdapter(),
});
```

### 2. Stellar Wallets Kit (`@clearsign/react/adapters/stellar-wallets-kit`)

```tsx
import { useClearSign } from "@clearsign/react";
import { stellarWalletsKitAdapter } from "@clearsign/react/adapters/stellar-wallets-kit";
import {
  StellarWalletsKit,
  WalletNetwork,
} from "@creit.tech/stellar-wallets-kit";

const kit = new StellarWalletsKit({
  network: WalletNetwork.TESTNET,
  selectedWalletId: "albedo",
});

const { signTransaction } = useClearSign({
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  adapter: stellarWalletsKitAdapter({ kit }),
});
```

### 3. Custom Signer Adapter

```ts
import type { SignerAdapter, SignTransactionOptions } from "@clearsign/react";

export const myCustomAdapter: SignerAdapter = {
  async getAddress(): Promise<string> {
    return "GCFIRY65OQE7DFP5KLNS2PF2LVZMUZYJX4OZIEQ36N2IQANUB5XVYOJR";
  },
  async signTransaction(
    xdr: string,
    opts: SignTransactionOptions,
  ): Promise<string> {
    // Sign xdr using opts.networkPassphrase (and optional opts.address)
    return signedXdr;
  },
};
```

---

## Theming & Design Tokens

Customize via CSS custom properties in `src/styles.module.css` (all color pairs are verified against WCAG 2.1 AA in `test/unit/themeContrast.test.ts`):

| Token                           | Default (Light) | Default (Dark) | Description                     |
| :------------------------------ | :-------------- | :------------- | :------------------------------ |
| `--clearsign-bg`                | `#ffffff`       | `#121212`      | Dialog background               |
| `--clearsign-surface`           | `#f8f9fa`       | `#1e1e1e`      | Section cards and code blocks   |
| `--clearsign-border`            | `#e5e5e5`       | `#333333`      | Card borders and divider rules  |
| `--clearsign-text`              | `#1a1a1a`       | `#f5f5f5`      | Primary text                    |
| `--clearsign-text-muted`        | `#5f6368`       | `#a0a6ad`      | Secondary labels and headers    |
| `--clearsign-primary`           | `#1a73e8`       | `#8ab4f8`      | Primary approve button & links  |
| `--clearsign-primary-text`      | `#ffffff`       | `#121212`      | Primary button text             |
| `--clearsign-risk-ok-bg`        | `#e6f4ea`       | `#0f381e`      | OK risk banner background       |
| `--clearsign-risk-ok-text`      | `#137333`       | `#81c995`      | OK risk banner text             |
| `--clearsign-risk-review-bg`    | `#fef7e0`       | `#3c2a04`      | Review risk banner background   |
| `--clearsign-risk-review-text`  | `#854400`       | `#fdd663`      | Review risk banner text         |
| `--clearsign-risk-blocked-bg`   | `#fce8e6`       | `#441616`      | Blocked risk banner background  |
| `--clearsign-risk-blocked-text` | `#c5221f`       | `#f28b82`      | Blocked risk banner text        |
| `--clearsign-radius-md`         | `8px`           | `8px`          | Dialog and button border radius |

See [docs/THEMING_AND_I18N.md](docs/THEMING_AND_I18N.md) for custom themes, Spanish i18n, pseudo-localization, and RTL support.

---

## Testing & Quality

```bash
# Unit, SSR, accessibility, Soroban integration, and property/fuzz tests (233 tests)
pnpm test

# Unit tests with strict v8 coverage thresholds (>90% lines/stmts, >85% branches)
pnpm run test:coverage

# Live Soroban Testnet RPC integration tests (hits https://soroban-testnet.stellar.org)
pnpm run test:testnet

# Vue 3 companion package (typecheck, build, 6 tests)
pnpm --filter @clearsign/vue typecheck
pnpm --filter @clearsign/vue build
pnpm --filter @clearsign/vue test

# Packaging, type resolution, bundle budgets, and visual regression
pnpm run check:package
pnpm run check:size
pnpm run test:tarball
pnpm run test:e2e
```

---

## Known Limitations

- **npm publication pending**: Neither `@clearsign/core` nor `@clearsign/react` is live on the public npm registry yet; external consumers currently install from source (`node scripts/setup.mjs`) or packed release tarballs.
- **Sibling backend dependency**: Local development links `@clearsign/core` from `../SCSK-Backend` via `pnpm-workspace.yaml` until `@clearsign/core` is published on npm.
- **Vue 3 package parity**: `@clearsign/vue` supports core previewing, loading, review gating, and fail-closed blocking, but does not yet include `AuthorizationTree`, `StateDiffViewer`, Raw tab, or dark-mode token parity with `@clearsign/react`.
- **Single-language built-in bundle**: Only English (`DEFAULT_MESSAGES`) is bundled by default; additional locales (e.g. Spanish) can be passed via `ClearSignProvider` / `messages` and are tracked as open issues.
- **Hardware wallet & non-Freighter live testing**: `stellarWalletsKitAdapter` is unit-tested against mocked kit instances; live end-to-end hardware wallet testing (Ledger/Albedo/Lobstr) has not yet been automated in CI.

---

## Documentation Index

- [example/README.md](example/README.md) — Under-5-minute live Soroban Testnet walkthrough & expected output
- [docs/API.md](docs/API.md) — Component, hook, and adapter API reference
- [docs/WARNINGS.md](docs/WARNINGS.md) — Warning view-model, gating decision table, and core warning anchors
- [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) — WCAG 2.1 AA, focus trap, keyboard navigation, and axe audit
- [docs/THEMING_AND_I18N.md](docs/THEMING_AND_I18N.md) — CSS tokens, dark mode, i18n, and RTL
- [docs/VERIFICATION_AND_RAW.md](docs/VERIFICATION_AND_RAW.md) — Raw tab, `AddressHashView`, and `StateDiffViewer`
- [docs/NEXTJS_AND_SSR.md](docs/NEXTJS_AND_SSR.md) — Next.js App Router, Pages Router, and Node SSR recipes
- [vue/README.md](vue/README.md) — `@clearsign/vue` companion package guide
