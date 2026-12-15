import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import type { ClearSignPreview } from "@clearsign/core";
import {
  formatGroupedMonospace,
  shortenAddress,
  orderWarnings,
  stellarExpertUrl,
} from "../../src/utils.js";
import {
  mapToWarningViewModel,
  groupWarningsBySeverity,
  type WarningViewModel,
} from "../../src/components/WarningList.js";
import { convertCoreAuthToTree } from "../../src/components/AuthorizationTree.js";
import { ClearSignModal } from "../../src/ClearSignModal.js";

/** Deterministic xorshift32 PRNG for reproducible fuzz/property tests */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0xffffffff;
  };
}

const FUZZ_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-+=/:;,. \t\n\u202e\u200béñ中🚀";

function randomString(rng: () => number, maxLen = 80): string {
  const len = Math.floor(rng() * (maxLen + 1));
  let out = "";
  for (let i = 0; i < len; i++) {
    out += FUZZ_ALPHABET[Math.floor(rng() * FUZZ_ALPHABET.length)];
  }
  return out;
}

describe("Property-Based & Fuzz Tests for Parsers, Formatters, and Security Gates", () => {
  it("formatGroupedMonospace preserves all non-whitespace chars across 200 fuzzed inputs", () => {
    const rng = createRng(0x5c5c1234);
    for (let i = 0; i < 200; i++) {
      const input = randomString(rng, 120);
      const chunkSize = 1 + Math.floor(rng() * 12);
      const formatted = formatGroupedMonospace(input, chunkSize);

      const strippedInput = input.replace(/\s+/g, "");
      const strippedOutput = formatted.replace(/\s+/g, "");
      expect(strippedOutput).toBe(strippedInput);

      if (strippedInput.length > 0) {
        const chunks = formatted.split(" ");
        for (let c = 0; c < chunks.length - 1; c++) {
          expect(chunks[c]?.length).toBe(chunkSize);
        }
        const last = chunks[chunks.length - 1];
        expect(last?.length).toBeGreaterThanOrEqual(1);
        expect(last?.length).toBeLessThanOrEqual(chunkSize);
      }
    }
  });

  it("shortenAddress maintains length and prefix/suffix invariants across 200 fuzzed inputs", () => {
    const rng = createRng(0x9a8b7c6d);
    for (let i = 0; i < 200; i++) {
      const input = randomString(rng, 100);
      const shortened = shortenAddress(input);
      if (input.length < 12) {
        expect(shortened).toBe(input);
      } else {
        expect(shortened).toBe(`${input.slice(0, 4)}...${input.slice(-4)}`);
        expect(shortened.length).toBe(11);
      }
    }
  });

  it("stellarExpertUrl never throws and only emits valid Stellar Expert URLs across 200 fuzzed inputs", () => {
    const rng = createRng(0x13572468);
    const passphrases = [
      undefined,
      "Test SDF Network ; September 2015",
      "Public Global Stellar Network ; September 2015",
      "",
      "Custom Network",
    ];
    for (let i = 0; i < 200; i++) {
      const prefix = rng() < 0.3 ? "C" : rng() < 0.6 ? "G" : "";
      const id = prefix + randomString(rng, 64);
      const passphrase = passphrases[Math.floor(rng() * passphrases.length)];
      const url = stellarExpertUrl(id, passphrase);
      if (url !== null) {
        expect(url).toMatch(
          /^https:\/\/stellar\.expert\/explorer\/(testnet|public)\/(contract|account)\//,
        );
      }
    }
  });

  it("mapToWarningViewModel & groupWarningsBySeverity never throw on malformed inputs and preserve counts", () => {
    const rng = createRng(0xdeadbeef);
    const edgeInputs: unknown[] = [
      null,
      undefined,
      0,
      "",
      "RAW_STRING",
      [],
      {},
      { code: "" },
      { code: "___", severity: "INVALID" },
      { code: "CUSTOM_WARN", severity: "BLOCKED", message: "bad" },
    ];

    const mapped: WarningViewModel[] = [];
    for (let i = 0; i < 150; i++) {
      const sample =
        i < edgeInputs.length
          ? edgeInputs[i]
          : {
              code: randomString(rng, 30),
              severity: ["blocked", "review", "info", "UNKNOWN", null][
                Math.floor(rng() * 5)
              ],
              message: rng() < 0.5 ? randomString(rng, 80) : undefined,
              title: rng() < 0.3 ? randomString(rng, 40) : undefined,
            };
      const vm = mapToWarningViewModel(sample);
      expect(["blocked", "review", "info"]).toContain(vm.severity);
      expect(vm.code.length).toBeGreaterThan(0);
      expect(vm.title.length).toBeGreaterThan(0);
      expect(vm.explanation.length).toBeGreaterThan(0);
      mapped.push(vm);
    }

    const grouped = groupWarningsBySeverity(mapped);
    expect(
      grouped.blocked.length + grouped.review.length + grouped.info.length,
    ).toBe(mapped.length);
  });

  it("orderWarnings always places blocked before review and preserves relative order across 100 random lists", () => {
    const rng = createRng(0x2468ace0);
    for (let trial = 0; trial < 100; trial++) {
      const count = Math.floor(rng() * 25);
      const list = Array.from({ length: count }, (_, idx) => ({
        id: idx,
        severity: (rng() < 0.5 ? "blocked" : "review") as "blocked" | "review",
      }));
      const snapshot = list.map((x) => ({ ...x }));
      const ordered = orderWarnings(list);

      // Purity
      expect(list).toEqual(snapshot);
      expect(ordered).toHaveLength(count);

      // Blocked strictly precedes review
      let seenReview = false;
      for (const item of ordered) {
        if (item.severity === "review") seenReview = true;
        if (seenReview) expect(item.severity).toBe("review");
      }

      // Relative order preserved within each bucket
      const blockedIds = ordered
        .filter((x) => x.severity === "blocked")
        .map((x) => x.id);
      const reviewIds = ordered
        .filter((x) => x.severity === "review")
        .map((x) => x.id);
      expect(blockedIds).toEqual(
        list.filter((x) => x.severity === "blocked").map((x) => x.id),
      );
      expect(reviewIds).toEqual(
        list.filter((x) => x.severity === "review").map((x) => x.id),
      );
    }
  });

  it("convertCoreAuthToTree safely converts arbitrary/malformed nested auth payloads without throwing", () => {
    const rng = createRng(0xfeedface);
    const makeRandomNode = (depth: number): unknown => {
      if (depth > 4 || rng() < 0.25) return null;
      const childCount = Math.floor(rng() * 3);
      return {
        kind: rng() < 0.7 ? "contract-fn" : undefined,
        contractId: rng() < 0.8 ? randomString(rng, 56) : undefined,
        functionName: rng() < 0.8 ? randomString(rng, 24) : undefined,
        args:
          rng() < 0.5
            ? [{ name: randomString(rng, 10), value: randomString(rng, 40) }]
            : undefined,
        children: Array.from({ length: childCount }, () =>
          makeRandomNode(depth + 1),
        ),
      };
    };

    expect(convertCoreAuthToTree(null as never)).toEqual([]);
    expect(convertCoreAuthToTree(undefined as never)).toEqual([]);

    for (let i = 0; i < 60; i++) {
      const entries = Array.from({ length: Math.floor(rng() * 4) }, () =>
        rng() < 0.5
          ? {
              credentials: {
                type: "address",
                address: randomString(rng, 56),
                signatureExpirationLedger: Math.floor(rng() * 100000),
              },
              root: makeRandomNode(0),
            }
          : makeRandomNode(0),
      );
      const tree = convertCoreAuthToTree(entries);
      expect(Array.isArray(tree)).toBe(true);
      expect(tree).toHaveLength(entries.length);
    }
  });

  it("security gate monotonicity: any blocked warning prevents Approve regardless of risk/status props", () => {
    const rng = createRng(0xbadc0ffe);
    const risks: Array<ClearSignPreview["risk"]> = ["ok", "review", "blocked"];
    const statuses: Array<"ready" | "review" | "blocked" | undefined> = [
      undefined,
      "ready",
      "review",
      "blocked",
    ];

    for (let i = 0; i < 24; i++) {
      const risk = risks[i % risks.length] ?? "ok";
      const status = statuses[Math.floor(i / risks.length) % statuses.length];
      const onApprove = vi.fn();
      const warnings = [
        {
          code: `WARN_REVIEW_${i}`,
          severity: "review" as const,
          message: randomString(rng, 40),
        },
        {
          code: `WARN_BLOCKED_${i}`,
          severity: "blocked" as const,
          message: randomString(rng, 40),
        },
      ];

      const preview: ClearSignPreview = {
        version: 1,
        risk,
        warnings,
        network: {
          passphrase: "Test SDF Network ; September 2015",
          rpcMatches: true,
          signatureBound: true,
        },
        envelope: {
          source: "GCFIRY65OQE7DFP5KLNS2PF2LVZMUZYJX4OZIEQ36N2IQANUB5XVYOJR",
          sequence: String(i),
          fee: "100",
          operations: [],
        },
        auth: [],
        simulation: { status: "success" },
        effects: [],
        summary: [],
        raw: { xdr: "AAAA" },
      };

      render(
        <ClearSignModal
          preview={preview}
          status={status}
          onApprove={onApprove}
          onReject={vi.fn()}
        />,
      );

      expect(screen.getByText("Signing blocked")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Approve" }),
      ).not.toBeInTheDocument();
      expect(onApprove).not.toHaveBeenCalled();
      cleanup();
    }
  });
});
