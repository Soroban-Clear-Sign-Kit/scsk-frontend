import { useState, useEffect } from "react";
import {
  ClearSignModal,
  useClearSign,
  stellarExpertUrl,
} from "@clearsign/react";
import { freighterAdapter } from "@clearsign/react/adapters/freighter";
import type { ClearSignPreview } from "@clearsign/core";
import "@clearsign/react/styles.css";

interface TestnetPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  xdr: string;
}

const LIVE_TESTNET_PRESETS: readonly TestnetPreset[] = [
  {
    id: "sac-transfer",
    label: "SAC Token Transfer",
    badge: "ok",
    description:
      "Real Soroban Testnet SAC transfer() — simulates live on soroban-testnet.stellar.org and decodes balance delta (0.00001 TST14077).",
    xdr: "AAAAAgAAAACKHGoJlvcC+kPnIKPhQhxFVRDWaCjhBF0UQT9QsWnc9QAAJxAATaEeAAAADQAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAGAAAAAAAAAABAiMW1feUd3ZLcRjgE9iehksTK/dzffBv3Dfe+pgGyKUAAAAIdHJhbnNmZXIAAAADAAAAEgAAAAAAAAAAihxqCZb3AvpD5yCj4UIcRVUQ1mgo4QRdFEE/ULFp3PUAAAASAAAAAAAAAADkiCqJKF1eXt6Ug4Q+fYUVV4ccUdbV7BLYkoV8MT5LSQAAAAoAAAAAAAAAAAAAAAAAAABkAAAAAAAAAAAAAAAA",
  },
  {
    id: "unlimited-approve",
    label: "Unlimited SEP-41 Approve",
    badge: "policy",
    description:
      "Real SEP-41 approve(i128::MAX) on Testnet XLM SAC — triggers UNLIMITED_APPROVAL (review under default policy, blocked under strict policy).",
    xdr: "AAAAAgAAAACKiOPddAnxlf1S2y08ul1yymcJvx2UEhvzdIgBtA9vXAAAJxAAAAAAAAAD6gAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAGAAAAAAAAAAB15KLcsJwPM/q9+uf9O9NUEpVqLl5/JtFDqLIQrTRzmEAAAAHYXBwcm92ZQAAAAAEAAAAEgAAAAAAAAAAiojj3XQJ8ZX9UtstPLpdcspnCb8dlBIb83SIAbQPb1wAAAASAAAAAAAAAACBOXcOqH0XX1ajVGbDTH7My42KkbTuN6Jd9g9bj8mzlAAAAAp/////////////////////AAAAAwCYln8AAAAAAAAAAAAAAAA=",
  },
  {
    id: "fee-bump",
    label: "Fee-Bump + Memo",
    badge: "fee-bump",
    description:
      "Real FeeBumpTransaction (sponsor GDWU...DIAG, max fee 50000 stroops) wrapping a SAC transfer with Memo.text('Invoice #42').",
    xdr: "AAAABQAAAADtSSjGKNHCxurpAziQWZVhKVknOlxj+TY2wUYUrIc30QAAAAAAAMNQAAAAAgAAAACKiOPddAnxlf1S2y08ul1yymcJvx2UEhvzdIgBtA9vXAAAJxAAAAAAAAAD6QAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAtJbnZvaWNlICM0MgAAAAABAAAAAAAAABgAAAAAAAAAAdeSi3LCcDzP6vfrn/TvTVBKVai5efybRQ6iyEK00c5hAAAACHRyYW5zZmVyAAAAAwAAABIAAAAAAAAAAIqI4910CfGV/VLbLTy6XXLKZwm/HZQSG/N0iAG0D29cAAAAEgAAAAAAAAAAgTl3Dqh9F19Wo1Rmw0x+zMuNipG07jeiXfYPW4/Js5QAAAAKAAAAAAAAAAAAAAAADuaygAAAAAAAAAAAAAAAAAAAAAAAAAAA",
  },
  {
    id: "expired-tx",
    label: "Expired Transaction",
    badge: "blocked",
    description:
      "Real Soroban SAC transfer with timeBounds.maxTime in the past — fails closed with TX_EXPIRED.",
    xdr: "AAAAAgAAAACKiOPddAnxlf1S2y08ul1yymcJvx2UEhvzdIgBtA9vXAAAJxAAAAAAAAAD6wAAAAEAAAAAAAAAAAAAAAAAD0JAAAAAAAAAAAEAAAAAAAAAGAAAAAAAAAAB15KLcsJwPM/q9+uf9O9NUEpVqLl5/JtFDqLIQrTRzmEAAAAIdHJhbnNmZXIAAAADAAAAEgAAAAAAAAAAiojj3XQJ8ZX9UtstPLpdcspnCb8dlBIb83SIAbQPb1wAAAASAAAAAAAAAACBOXcOqH0XX1ajVGbDTH7My42KkbTuN6Jd9g9bj8mzlAAAAAoAAAAAAAAAAAAAAAAAAABkAAAAAAAAAAAAAAAA",
  },
];

const mockReadyPreview: ClearSignPreview = {
  version: 1,
  risk: "ok",
  warnings: [],
  network: {
    passphrase: "Test SDF Network ; September 2015",
    rpcMatches: true,
    signatureBound: true,
  },
  envelope: {
    source: "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H",
    sequence: "12345678",
    fee: "100",
    operations: [],
  },
  invocation: {
    specSource: "wasm",
    contractId: "CA3D5KRYMCMCZVACQ3VOXJDTBC65CV46UMTMVN6AZKQ3M5KN7W3KHA5C",
    functionName: "transfer",
    args: [
      {
        name: "to",
        typeName: "address",
        value: {
          kind: "address",
          value: "GDQJUTQYK2MQX2VGDR2FYWLIYAQIEGXTQVTPEKGQKJZLDEOJKIOPU",
          addressType: "account",
        },
      },
      {
        name: "amount",
        typeName: "i128",
        value: {
          kind: "int",
          type: "i128",
          value: "100000000",
        },
      },
    ],
  },
  auth: [
    {
      credentials: {
        type: "address",
        address: "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H",
        nonce: "1",
        signatureExpirationLedger: 500,
        signed: true,
      },
      root: {
        kind: "contract-fn",
        contractId: "CA3D5KRYMCMCZVACQ3VOXJDTBC65CV46UMTMVN6AZKQ3M5KN7W3KHA5C",
        functionName: "transfer",
        args: [],
        depth: 1,
        children: [],
      },
    },
  ],
  simulation: { status: "success" },
  effects: [
    {
      account: "GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H",
      delta: "-100",
      formatted: "-100.00",
      symbol: "USDC",
      tokenContractId: "CA3D5KRYMCMCZVACQ3VOXJDTBC65CV46UMTMVN6AZKQ3M5KN7W3KHA5C",
    },
    {
      account: "GDQJUTQYK2MQX2VGDR2FYWLIYAQIEGXTQVTPEKGQKJZLDEOJKIOPU",
      delta: "100",
      formatted: "+100.00",
      symbol: "USDC",
      tokenContractId: "CA3D5KRYMCMCZVACQ3VOXJDTBC65CV46UMTMVN6AZKQ3M5KN7W3KHA5C",
    },
  ],
  summary: ["Transfer 100 USDC to GDQJ...IOPU"],
  raw: {
    xdr: "AAAAAgAAAABl0k+u9eD8z9vEUxZc273uWn9l3iNl...",
  },
};

const mockReviewPreview: ClearSignPreview = {
  ...mockReadyPreview,
  risk: "review",
  warnings: [
    {
      code: "UNVERIFIED_CONTRACT",
      severity: "review",
      message: "The target contract bytecode is unverified on the network registry.",
    },
  ],
  summary: ["Interact with unverified contract CA3D...HA5C"],
};

const mockBlockedPreview: ClearSignPreview = {
  ...mockReadyPreview,
  risk: "blocked",
  warnings: [
    {
      code: "DRAIN_ATTACK_DETECTED",
      severity: "blocked",
      message: "Potential wallet drain: unlimited spending approval detected.",
    },
  ],
  summary: ["Approve unlimited allowance to untrusted spender"],
};

type ModalState = "loading" | "ready" | "review" | "blocked" | "error" | "success" | null;

function App() {
  const [xdr, setXdr] = useState(LIVE_TESTNET_PRESETS[0].xdr);
  const [selectedPreset, setSelectedPreset] = useState<string>(LIVE_TESTNET_PRESETS[0].id);
  const [strictPolicy, setStrictPolicy] = useState(false);
  const [lastSigned, setLastSigned] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [modalState, setModalState] = useState<ModalState>(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("state") as ModalState) || null;
  });

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("theme") as "light" | "dark") || "light";
  });

  useEffect(() => {
    const url = new URL(window.location.href);
    if (modalState) {
      url.searchParams.set("state", modalState);
    } else {
      url.searchParams.delete("state");
    }
    url.searchParams.set("theme", theme);
    window.history.replaceState(null, "", url.toString());
    document.documentElement.setAttribute("data-theme", theme);
  }, [modalState, theme]);

  const {
    open,
    preview,
    loading,
    isSigning,
    signedXdr,
    error,
    requestApproval,
    signTransaction,
    onApprove,
    onReject,
  } = useClearSign({
    networkPassphrase: "Test SDF Network ; September 2015",
    rpcUrl: "https://soroban-testnet.stellar.org",
    adapter: freighterAdapter(),
    policy: strictPolicy
      ? { severities: { UNLIMITED_APPROVAL: "blocked" } }
      : true,
  });

  const handleSimulateOnly = async () => {
    setStatusMessage(null);
    setLastSigned(null);
    try {
      const approved = await requestApproval(xdr.trim());
      setStatusMessage(
        approved
          ? "Preview approved! (Simulation-only mode — no wallet signature requested.)"
          : "Preview rejected or blocked by ClearSign policy.",
      );
    } catch (err) {
      setStatusMessage(`Simulation failed: ${(err as Error).message}`);
    }
  };

  const handleSign = async () => {
    setStatusMessage(null);
    setLastSigned(null);
    try {
      const result = await signTransaction(xdr.trim());
      setLastSigned(result);
      setStatusMessage("Transaction signed successfully on testnet with Freighter!");
    } catch (err) {
      setStatusMessage(`Signing failed: ${(err as Error).message}`);
    }
  };

  const effectivePreview =
    modalState === "loading"
      ? null
      : modalState === "ready"
        ? mockReadyPreview
        : modalState === "review"
          ? mockReviewPreview
          : modalState === "blocked"
            ? mockBlockedPreview
            : modalState === "error"
              ? null
              : modalState === "success"
                ? mockReadyPreview
                : preview;

  const effectiveStatus =
    modalState === "loading"
      ? "decoding"
      : modalState === "error"
        ? "error"
        : modalState === "success"
          ? "success"
          : undefined;

  const effectiveLoading = modalState === "loading" || loading;
  const isModalOpen = modalState !== null || open;

  return (
    <div
      data-theme={theme}
      style={{
        padding: "2rem",
        fontFamily: "sans-serif",
        maxWidth: "800px",
        margin: "0 auto",
        minHeight: "100vh",
        backgroundColor: theme === "dark" ? "#0f172a" : "#ffffff",
        color: theme === "dark" ? "#f8fafc" : "#0f172a",
        transition: "background-color 0.2s, color 0.2s",
      }}
    >
      <h1>Soroban Clear-Sign Kit Demo</h1>
      <p>
        Simulate real Soroban Testnet transactions against{" "}
        <code>https://soroban-testnet.stellar.org</code> (no wallet required), sign with
        Freighter, or inspect all 6 modal states.
      </p>

      {/* State Switcher & Theme Controller (used by Playwright visual snapshots) */}
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          alignItems: "center",
          flexWrap: "wrap",
          padding: "1rem",
          borderRadius: "8px",
          backgroundColor: theme === "dark" ? "#1e293b" : "#f1f5f9",
          marginBottom: "1.5rem",
        }}
      >
        <span style={{ fontWeight: 600, marginRight: "0.5rem" }}>Modal State:</span>
        {(["loading", "ready", "review", "blocked", "error", "success"] as const).map(
          (state) => (
            <button
              key={state}
              data-testid={`btn-state-${state}`}
              onClick={() => setModalState(state)}
              style={{
                padding: "0.4rem 0.8rem",
                borderRadius: "4px",
                border: "1px solid",
                borderColor: modalState === state ? "#0284c7" : "#cbd5e1",
                backgroundColor: modalState === state ? "#0284c7" : "transparent",
                color: modalState === state ? "#ffffff" : "inherit",
                cursor: "pointer",
                fontWeight: modalState === state ? 600 : 400,
                textTransform: "capitalize",
              }}
            >
              {state}
            </button>
          ),
        )}
        {modalState && (
          <button
            data-testid="btn-state-reset"
            onClick={() => setModalState(null)}
            style={{
              padding: "0.4rem 0.8rem",
              borderRadius: "4px",
              border: "1px solid #94a3b8",
              backgroundColor: "transparent",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        )}
        <div style={{ marginLeft: "auto" }}>
          <button
            data-testid="btn-theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            style={{
              padding: "0.4rem 0.8rem",
              borderRadius: "4px",
              border: "1px solid #94a3b8",
              backgroundColor: "transparent",
              color: "inherit",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            Theme: {theme === "light" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </div>

      {/* Live Soroban Testnet Presets */}
      <div
        style={{
          padding: "1rem",
          borderRadius: "8px",
          border: `1px solid ${theme === "dark" ? "#334155" : "#cbd5e1"}`,
          marginBottom: "1.25rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.5rem",
            marginBottom: "0.75rem",
          }}
        >
          <strong>Live Soroban Testnet Presets (Real XDRs)</strong>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.9rem" }}>
            <input
              type="checkbox"
              checked={strictPolicy}
              onChange={(e) => setStrictPolicy(e.target.checked)}
            />
            Strict Policy (block unlimited approvals)
          </label>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
          {LIVE_TESTNET_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setSelectedPreset(preset.id);
                setXdr(preset.xdr);
                setStatusMessage(null);
              }}
              style={{
                padding: "0.45rem 0.85rem",
                borderRadius: "6px",
                border: "1px solid",
                borderColor: selectedPreset === preset.id ? "#0284c7" : "#94a3b8",
                backgroundColor:
                  selectedPreset === preset.id
                    ? "#0284c7"
                    : theme === "dark"
                      ? "#1e293b"
                      : "#f8fafc",
                color: selectedPreset === preset.id ? "#ffffff" : "inherit",
                cursor: "pointer",
                fontWeight: selectedPreset === preset.id ? 600 : 400,
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <p style={{ margin: 0, fontSize: "0.9rem", opacity: 0.85 }}>
          {LIVE_TESTNET_PRESETS.find((p) => p.id === selectedPreset)?.description}
        </p>
      </div>

      <textarea
        value={xdr}
        onChange={(e) => {
          setXdr(e.target.value);
          setSelectedPreset("");
        }}
        rows={4}
        style={{
          width: "100%",
          padding: "0.5rem",
          marginBottom: "1rem",
          fontFamily: "monospace",
          backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
          color: "inherit",
          border: `1px solid ${theme === "dark" ? "#334155" : "#cbd5e1"}`,
          borderRadius: "4px",
        }}
        placeholder="Paste any base64 Soroban / Stellar transaction XDR (AAAA...)"
      />

      <div
        style={{
          display: "flex",
          gap: "0.75rem",
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: "1.5rem",
        }}
      >
        <button
          type="button"
          onClick={handleSimulateOnly}
          disabled={!xdr.trim() || loading || isSigning}
          style={{
            padding: "0.6rem 1.2rem",
            fontSize: "1rem",
            fontWeight: 600,
            cursor: !xdr.trim() || loading || isSigning ? "not-allowed" : "pointer",
            backgroundColor: "#0284c7",
            color: "#ffffff",
            border: "none",
            borderRadius: "4px",
          }}
        >
          {loading ? "Simulating on Testnet..." : "Simulate Live on Testnet (No Wallet)"}
        </button>

        <button
          type="button"
          onClick={handleSign}
          disabled={!xdr.trim() || loading || isSigning}
          style={{
            padding: "0.6rem 1.2rem",
            fontSize: "1rem",
            fontWeight: 600,
            cursor: !xdr.trim() || loading || isSigning ? "not-allowed" : "pointer",
            backgroundColor: theme === "dark" ? "#334155" : "#e2e8f0",
            color: "inherit",
            border: "none",
            borderRadius: "4px",
          }}
        >
          {isSigning ? "Signing with Freighter..." : "Preview & Sign (Freighter)"}
        </button>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: "0.75rem 1rem",
            borderRadius: "4px",
            marginBottom: "1rem",
            backgroundColor: error ? "#fee2e2" : "#f0fdf4",
            color: error ? "#991b1b" : "#166534",
            border: `1px solid ${error ? "#f87171" : "#86efac"}`,
          }}
        >
          {statusMessage}
        </div>
      )}

      {(lastSigned || signedXdr) && (
        <div style={{ marginTop: "1rem" }}>
          <h3>Signed Transaction XDR:</h3>
          <textarea
            readOnly
            value={lastSigned || signedXdr || ""}
            rows={4}
            style={{
              width: "100%",
              padding: "0.5rem",
              fontFamily: "monospace",
              backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
              color: "inherit",
              border: `1px solid ${theme === "dark" ? "#334155" : "#cbd5e1"}`,
            }}
          />
        </div>
      )}

      {isModalOpen && (
        <ClearSignModal
          preview={effectivePreview}
          loading={effectiveLoading}
          status={effectiveStatus}
          errorMessage={
            modalState === "error"
              ? "SimulateTransaction failed: Horizon RPC connection timeout"
              : error?.message
          }
          theme={theme}
          isSigning={isSigning}
          useAuthorizationTree={!modalState}
          getExplorerUrl={!modalState ? stellarExpertUrl : undefined}
          onApprove={(ack) => {
            if (modalState) {
              setModalState("success");
            } else {
              onApprove(ack);
            }
          }}
          onReject={() => {
            if (modalState) {
              setModalState(null);
            } else {
              onReject();
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
