# @clearsign/vue

Vue 3 composables and modal component for the **Soroban Clear-Sign Kit (SCSK)**.

> **Note on Status:** `@clearsign/vue` is currently a lightweight companion package inside this workspace (not yet published to npm). It provides `useClearSign`, `withClearSign`, and `ClearSignModal.vue` with loading, ready, review-checkbox gating, and fail-closed blocked states. Full feature parity with `@clearsign/react` (dark mode tokens, `AuthorizationTree`, `StateDiffViewer`, i18n provider, and Raw tab) is tracked as an open contributor issue.

---

## Workspace Usage

From the repository root:

```bash
node scripts/setup.mjs
pnpm --filter @clearsign/vue typecheck
pnpm --filter @clearsign/vue build
pnpm --filter @clearsign/vue test
```

---

## Quick Start (Vue 3 + Soroban Testnet)

```vue
<template>
  <div>
    <button @click="handleSign" :disabled="loading">
      {{ loading ? "Simulating..." : "Preview Transaction" }}
    </button>

    <ClearSignModal
      v-if="open"
      :preview="preview"
      :loading="loading"
      @approve="onApprove"
      @reject="onReject"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { ClearSignModal, useClearSign } from "@clearsign/vue";
import "@clearsign/vue/styles.css";

const xdr = ref("AAAAAgAAAAA...");

const { open, preview, loading, requestApproval, onApprove, onReject } =
  useClearSign({
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
  });

const handleSign = async () => {
  const approved = await requestApproval(xdr.value);
  if (approved) {
    console.log("User approved transaction preview; submit to wallet signer.");
  } else {
    console.warn("Transaction rejected or blocked.");
  }
};
</script>
```

> `useClearSign` also returns `handleApprove` and `handleReject` as aliases for `onApprove` and `onReject`.

---

## Props & Events (`ClearSignModal.vue`)

| Prop / Event | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `preview` | `ClearSignPreview \| null` | `null` | Decoded & simulated transaction preview from `@clearsign/core`. |
| `loading` | `boolean` | `false` | Renders a busy dialog (`aria-busy="true"`) while simulation runs. |
| `@approve` | `() => void` | — | Emitted when approved (`ok` or checked `review`; never emitted when `blocked`). |
| `@reject` | `() => void` | — | Emitted on Reject click or `Escape` key. |
