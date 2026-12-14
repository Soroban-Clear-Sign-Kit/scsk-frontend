// @vitest-environment node
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { buildPreview } from "@clearsign/core";
import { Networks } from "@stellar/stellar-sdk";
import { ClearSignModal } from "../../src/ClearSignModal.js";
import { STELLAR_FIXTURES } from "../fixtures/stellarXdrFixtures.js";

const TESTNET_RPC =
  process.env.SOROBAN_TESTNET_RPC_URL || "https://soroban-testnet.stellar.org";
const TESTNET_PASSPHRASE = Networks.TESTNET;

describe("Live Soroban Testnet RPC Integration", () => {
  it("simulates a real Testnet SAC transfer via soroban-testnet.stellar.org and renders ClearSignModal", async () => {
    const preview = await buildPreview({
      xdr: STELLAR_FIXTURES.liveTestnetSacTransferXdr,
      rpcUrl: TESTNET_RPC,
      networkPassphrase: TESTNET_PASSPHRASE,
    });

    expect(preview.risk).toBe("ok");
    expect(preview.network.rpcMatches).toBe(true);
    expect(preview.simulation.status).toBe("success");
    expect(preview.invocation?.functionName).toBe("transfer");
    expect(preview.effects.length).toBeGreaterThan(0);

    const html = renderToString(
      <ClearSignModal
        preview={preview}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        useAuthorizationTree={true}
      />,
    );

    expect(html).toContain("Decoded and verified");
    expect(html).toContain("Network verified against the RPC");
    expect(html).toContain("transfer");
    expect(html).toContain("TST14077");
    expect(html).toContain("Approve");
  });

  it("blocks an unlimited SEP-41 approve(i128::MAX) against live Soroban Testnet RPC", async () => {
    const preview = await buildPreview({
      xdr: STELLAR_FIXTURES.unlimitedApproveXdr,
      rpcUrl: TESTNET_RPC,
      networkPassphrase: TESTNET_PASSPHRASE,
      policy: { severities: { UNLIMITED_APPROVAL: "blocked" } },
    });

    expect(preview.risk).toBe("blocked");
    expect(preview.warnings.some((w) => w.code === "UNLIMITED_APPROVAL")).toBe(
      true,
    );

    const html = renderToString(
      <ClearSignModal
        preview={preview}
        onApprove={vi.fn()}
        onReject={vi.fn()}
      />,
    );

    expect(html).toContain("Signing blocked");
    expect(html).toContain("UNLIMITED_APPROVAL");
    expect(html).not.toContain(">Approve<");
  });
});
