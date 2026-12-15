# Soroban Clear-Sign Kit — Live Testnet Demo

An interactive Vite + React demo showcasing `@clearsign/react` against live **Soroban Testnet RPC** (`https://soroban-testnet.stellar.org`). No Freighter wallet or funded account is required to inspect live simulations.

## Run in Under 5 Minutes

From the repository root:

```bash
# 1. One-time bootstrap (clones/builds @clearsign/core + installs workspace deps)
node scripts/setup.mjs

# 2. Start the interactive demo app
pnpm run dev
```

Open **http://localhost:5173** in your browser.

---

## Live Soroban Testnet Presets & Expected Output

Select any preset and click **Simulate Live on Testnet (No Wallet)**:

| Preset | What It Simulates | Expected ClearSignModal Output |
| :--- | :--- | :--- |
| **SAC Token Transfer** | Real Testnet SAC `transfer(from, to, 100)` on `CABC...KTYF` | Green banner **"Decoded and verified"**, **"Network verified against the RPC"**, Balance Change **`+0.00001 TST14077`**, decoded `from`/`to`/`amount` arguments, Stellar Expert contract link (`↗`), and enabled **Approve** button. |
| **Unlimited SEP-41 Approve** | Real SEP-41 `approve(i128::MAX)` on Testnet XLM SAC (`CDLZ...CYSC`) | Default policy: Amber banner **"Review carefully"**, warning **`UNLIMITED_APPROVAL`**, Approve disabled until acknowledgment checkbox is checked. With **Strict Policy** checked: Red banner **"Signing blocked"** and Approve button removed. |
| **Fee-Bump + Memo** | Real `FeeBumpTransaction` (sponsor `GDWU...DIAG`, max fee `50000`) wrapping a SAC `transfer` with `Memo.text("Invoice #42")` | Displays **Fee-Bump Sponsor** (`GDWU...DIAG` with expand/copy), **Fee-Bump Max Fee: 50000**, and **Memo: (text) Invoice #42** alongside decoded call details. |
| **Expired Transaction** | Real Soroban XDR with `timeBounds.maxTime` in the past | Red banner **"Signing blocked"**, warning **`TX_EXPIRED`**, Approve button hidden (fail-closed). |

### Optional: Verify Live Testnet from the CLI

You can also run the automated live Soroban Testnet integration suite without launching a browser:

```bash
pnpm run test:testnet
```

Expected output:

```text
 ✓ test/integration/testnet.live.test.tsx (2 tests)
   ✓ simulates a real Testnet SAC transfer via soroban-testnet.stellar.org and renders ClearSignModal
   ✓ blocks an unlimited SEP-41 approve(i128::MAX) against live Soroban Testnet RPC
```
