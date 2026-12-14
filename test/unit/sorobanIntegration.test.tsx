import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";
import { Networks } from "@stellar/stellar-sdk";
import { ClearSignModal } from "../../src/ClearSignModal.js";
import { useClearSign } from "../../src/useClearSign.js";
import {
  WalletSigningError,
  type SignerAdapter,
} from "../../src/types/signer.js";
import { STELLAR_FIXTURES } from "../fixtures/stellarXdrFixtures.js";

const TESTNET_RPC = "https://soroban-testnet.stellar.org";
const TESTNET_PASSPHRASE = Networks.TESTNET;

function mockSorobanRpc(options?: {
  passphrase?: string;
  simulateError?: string;
  minResourceFee?: string;
  latestLedger?: number;
}) {
  const passphrase = options?.passphrase ?? TESTNET_PASSPHRASE;
  const latestLedger = options?.latestLedger ?? 6250000;
  const minResourceFee = options?.minResourceFee ?? "174255";

  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (_url, init) => {
      const body =
        typeof init?.body === "string"
          ? (JSON.parse(init.body) as { id?: number; method?: string })
          : {};
      const id = body.id ?? 1;

      if (body.method === "getNetwork") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              friendbotUrl: "https://friendbot.stellar.org/",
              passphrase,
              protocolVersion: 30,
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      if (body.method === "getLedgerEntries") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              entries: [STELLAR_FIXTURES.nativeXlmSacLedgerEntry],
              latestLedger,
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      if (body.method === "simulateTransaction") {
        if (options?.simulateError) {
          return new Response(
            JSON.stringify({
              jsonrpc: "2.0",
              id,
              result: {
                error: options.simulateError,
                latestLedger,
              },
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        }

        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id,
            result: {
              transactionData:
                "AAAAAQAAAAEAAAAAAAAAAAAAAAEAAAAGAAAAAQIjFtX3lHd2S3EY4BPYnoZLEyv3c33wb9w33vqYBsilAAAAFAAAAAEAAigWAAAB7AAAAewAAAAAAAKbng==",
              minResourceFee,
              latestLedger,
              events: [],
              results: [{ auth: [], xdr: "AAAAAQ==" }],
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }

      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          result: { latestLedger },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
}

function Harness({
  xdr,
  adapter,
  policy,
  onResult,
  onError,
}: {
  xdr: string;
  adapter?: SignerAdapter;
  policy?: Parameters<typeof useClearSign>[0]["policy"];
  onResult?: (val: boolean | string) => void;
  onError?: (err: unknown) => void;
}) {
  const {
    open,
    preview,
    loading,
    isSigning,
    requestApproval,
    signTransaction,
    onApprove,
    onReject,
  } = useClearSign({
    rpcUrl: TESTNET_RPC,
    networkPassphrase: TESTNET_PASSPHRASE,
    ...(adapter ? { adapter } : {}),
    ...(policy !== undefined ? { policy } : {}),
  });

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          const p = adapter ? signTransaction(xdr) : requestApproval(xdr);
          p.then((res) => onResult?.(res)).catch((err) => onError?.(err));
        }}
      >
        Start ClearSign
      </button>
      {open && (
        <ClearSignModal
          preview={preview}
          loading={loading}
          isSigning={isSigning}
          onApprove={onApprove}
          onReject={onReject}
          useAuthorizationTree={true}
        />
      )}
    </div>
  );
}

describe("Real Soroban/Stellar Integration (@stellar/stellar-sdk + @clearsign/core + React UI)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    // Align jsdom's global Uint8Array with Node's Buffer prototype so @stellar/js-xdr instanceof checks succeed
    const NodeUint8Array = Object.getPrototypeOf(Buffer.prototype).constructor;
    vi.stubGlobal("Uint8Array", NodeUint8Array);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("decodes, simulates, renders, and signs a real Soroban SAC transfer XDR end-to-end", async () => {
    mockSorobanRpc();
    const xdr = STELLAR_FIXTURES.sacTransferXdr;
    const contractId = STELLAR_FIXTURES.nativeXlmSacContractId;

    const signedXdr = `${xdr}_SIGNED`;
    const mockAdapter: SignerAdapter = {
      getAddress: vi.fn().mockResolvedValue(STELLAR_FIXTURES.alice),
      signTransaction: vi.fn().mockResolvedValue(signedXdr),
    };

    const onResult = vi.fn();
    render(<Harness xdr={xdr} adapter={mockAdapter} onResult={onResult} />);

    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText("Decoded and verified")).toBeInTheDocument();
      expect(screen.getByText(/Function:\s*transfer/i)).toBeInTheDocument();
      expect(
        screen.getByText("Network verified against the RPC"),
      ).toBeInTheDocument();
    });

    // SEP-41 named parameters decoded from SAC builtin spec
    expect(screen.getByText("from:")).toBeInTheDocument();
    expect(screen.getByText("to:")).toBeInTheDocument();
    expect(screen.getByText("amount:")).toBeInTheDocument();
    expect(screen.getByText("250000000")).toBeInTheDocument();

    // Contract ID is rendered with zero truncation lock-in
    expect(
      screen.getByText(`${contractId.slice(0, 4)}...${contractId.slice(-4)}`),
    ).toBeInTheDocument();

    // Fees from real envelope + simulation are rendered
    expect(screen.getByText(/Declared Fee:\s*10000/)).toBeInTheDocument();
    expect(
      screen.getByText(/Simulated Resource Fee:\s*174255/),
    ).toBeInTheDocument();

    // If core emitted a review warning (e.g. SPEC_UNAVAILABLE when ledger entry stub is empty), acknowledge it
    const checkbox = screen.queryByRole("checkbox");
    if (checkbox) {
      fireEvent.click(checkbox);
    }

    // Approve signs the exact XDR via adapter
    const approveBtn = screen.getByRole("button", { name: "Approve" });
    expect(approveBtn).toBeEnabled();
    await act(async () => {
      fireEvent.click(approveBtn);
    });

    await waitFor(() => {
      expect(onResult).toHaveBeenCalledWith(signedXdr);
    });
    expect(mockAdapter.signTransaction).toHaveBeenCalledWith(xdr, {
      networkPassphrase: TESTNET_PASSPHRASE,
    });
  });

  it("flags unlimited SEP-41 approve(i128::MAX) for review under policy=true and blocks it when escalated", async () => {
    mockSorobanRpc();
    const xdr = STELLAR_FIXTURES.unlimitedApproveXdr;

    // 1. Default built-in policy flags UNLIMITED_APPROVAL as review-gated
    const { unmount: unmountReview } = render(
      <Harness xdr={xdr} policy={true} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByText("Review carefully")).toBeInTheDocument();
      expect(screen.getByText("UNLIMITED_APPROVAL")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
    unmountReview();

    // 2. Strict policy escalates UNLIMITED_APPROVAL to blocked — never calls signer adapter
    const strictPolicy = {
      severities: { UNLIMITED_APPROVAL: "blocked" as const },
    };
    const mockAdapter: SignerAdapter = {
      getAddress: vi.fn().mockResolvedValue(STELLAR_FIXTURES.alice),
      signTransaction: vi.fn().mockResolvedValue("SHOULD_NOT_BE_CALLED"),
    };

    const { unmount: unmountBlocked } = render(
      <Harness xdr={xdr} policy={strictPolicy} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByText("Signing blocked")).toBeInTheDocument();
      expect(screen.getByText("UNLIMITED_APPROVAL")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument();
    unmountBlocked();

    const onError = vi.fn();
    render(
      <Harness
        xdr={xdr}
        adapter={mockAdapter}
        policy={strictPolicy}
        onError={onError}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
    });
    expect(onError.mock.calls[0]?.[0]).toBeInstanceOf(WalletSigningError);
    expect(mockAdapter.signTransaction).not.toHaveBeenCalled();
  });

  it("decodes a real FeeBumpTransaction wrapping a Soroban invocation and renders fee-bump sponsor, fee, and memo", async () => {
    mockSorobanRpc();

    render(<Harness xdr={STELLAR_FIXTURES.feeBumpSacTransferXdr} />);
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(/Function:\s*transfer/i)).toBeInTheDocument();
    });

    // Fee-bump sponsor & max fee + memo rendered directly in Details tab
    expect(screen.getByText(/Fee-Bump Sponsor:/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        `${STELLAR_FIXTURES.sponsor.slice(0, 4)}...${STELLAR_FIXTURES.sponsor.slice(-4)}`,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/Fee-Bump Max Fee:\s*50000/)).toBeInTheDocument();
    expect(
      screen.getByText(/Memo:\s*\(text\)\s*Invoice #42/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Raw" }));
    expect(
      screen.getByText(new RegExp(STELLAR_FIXTURES.sponsor)),
    ).toBeInTheDocument();
  });

  it("blocks a transaction when RPC network passphrase mismatches expected network", async () => {
    mockSorobanRpc({ passphrase: Networks.PUBLIC });

    render(<Harness xdr={STELLAR_FIXTURES.sacTransferXdr} />);
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByText("Signing blocked")).toBeInTheDocument();
      expect(screen.getByText("NETWORK_MISMATCH")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument();
  });

  it("blocks an expired transaction (maxTime in the past)", async () => {
    mockSorobanRpc();

    render(<Harness xdr={STELLAR_FIXTURES.expiredSacTransferXdr} />);
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByText("Signing blocked")).toBeInTheDocument();
      expect(screen.getByText("TX_EXPIRED")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument();
  });

  it("fails closed on malformed XDR input", async () => {
    mockSorobanRpc();

    render(<Harness xdr="NOT_VALID_STELLAR_XDR!!!" />);
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByText("Signing blocked")).toBeInTheDocument();
      expect(screen.getByText("ENVELOPE_MALFORMED")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: "Approve" }),
    ).not.toBeInTheDocument();
  });

  it("renders decoded human-readable summaries for classic Stellar payment and changeTrust operations", async () => {
    mockSorobanRpc();

    render(<Harness xdr={STELLAR_FIXTURES.classicPaymentAndTrustXdr} />);
    fireEvent.click(screen.getByRole("button", { name: "Start ClearSign" }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(screen.getByText(/42\.5/i)).toBeInTheDocument();
      expect(screen.getByText(/USDC/i)).toBeInTheDocument();
    });
  });
});
