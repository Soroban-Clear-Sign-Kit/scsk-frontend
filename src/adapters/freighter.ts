import type { SignerAdapter, SignTransactionOptions } from "../types/signer.js";
import { WalletSigningError } from "../types/signer.js";

/**
 * Structural interface matching @stellar/freighter-api
 */
export interface FreighterApi {
  getAddress(): Promise<{ address: string; error?: unknown } | string>;
  signTransaction(
    xdr: string,
    opts?: {
      networkPassphrase?: string;
      address?: string;
      accountToSign?: string;
      [key: string]: unknown;
    },
  ): Promise<
    | {
        signedTxXdr?: string;
        signedTransaction?: string;
        error?: unknown;
      }
    | string
  >;
  isConnected?(): Promise<{ isConnected: boolean; error?: unknown } | boolean>;
  isAllowed?(): Promise<{ isAllowed: boolean; error?: unknown } | boolean>;
  setAllowed?(): Promise<{ isAllowed: boolean; error?: unknown } | boolean>;
}

export interface FreighterAdapterOptions {
  /** Optional custom or injected Freighter API instance (defaults to window.freighter or @stellar/freighter-api) */
  freighter?: FreighterApi;
  /** Alias for freighter */
  api?: FreighterApi;
}

function isUserRejectionMessage(msg: string): boolean {
  return /reject|declin|cancel|denied/i.test(msg);
}

async function resolveFreighterApi(
  options?: FreighterAdapterOptions,
): Promise<FreighterApi> {
  const custom = options?.freighter ?? options?.api;
  if (custom) return custom;

  if (typeof window !== "undefined") {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if (win.freighter) return win.freighter as FreighterApi;
    if (win.freighterApi) return win.freighterApi as FreighterApi;
  }

  try {
    const mod = await import("@stellar/freighter-api");
    return mod as unknown as FreighterApi;
  } catch (err) {
    throw new WalletSigningError(
      "Freighter API not detected. Please install the Freighter browser extension or add '@stellar/freighter-api' to your dependencies.",
      err,
      "NOT_INSTALLED",
    );
  }
}

/**
 * Creates a reference SignerAdapter for the Freighter wallet
 */
export function freighterAdapter(
  options?: FreighterAdapterOptions,
): SignerAdapter {
  return {
    async getAddress(): Promise<string> {
      try {
        const api = await resolveFreighterApi(options);
        const res = await api.getAddress();
        if (typeof res === "string") {
          return res;
        }
        if (res && res.error) {
          throw new Error(
            typeof res.error === "string"
              ? res.error
              : JSON.stringify(res.error),
          );
        }
        if (res && res.address) {
          return res.address;
        }
        throw new Error("Freighter returned no public address");
      } catch (err) {
        if (err instanceof WalletSigningError) {
          throw err;
        }
        const message = err instanceof Error ? err.message : String(err);
        throw new WalletSigningError(
          `Freighter getAddress failed: ${message}`,
          err,
          isUserRejectionMessage(message) ? "USER_REJECTED" : "SIGNING_FAILED",
        );
      }
    },

    async signTransaction(
      xdr: string,
      opts: SignTransactionOptions,
    ): Promise<string> {
      try {
        const api = await resolveFreighterApi(options);
        const signOpts: {
          networkPassphrase?: string;
          address?: string;
          accountToSign?: string;
        } = {
          networkPassphrase: opts.networkPassphrase,
        };
        if (opts.address) {
          signOpts.address = opts.address;
        }
        if (opts.accountToSign) {
          signOpts.accountToSign = opts.accountToSign;
        }
        const res = await api.signTransaction(xdr, signOpts);
        if (typeof res === "string") {
          return res;
        }
        if (res && res.error) {
          throw new Error(
            typeof res.error === "string"
              ? res.error
              : JSON.stringify(res.error),
          );
        }
        if (res && res.signedTxXdr) {
          return res.signedTxXdr;
        }
        if (res && res.signedTransaction) {
          return res.signedTransaction;
        }
        throw new Error("Freighter did not return a signed transaction XDR");
      } catch (err) {
        if (err instanceof WalletSigningError) {
          throw err;
        }
        const message = err instanceof Error ? err.message : String(err);
        throw new WalletSigningError(
          `Freighter signTransaction failed: ${message}`,
          err,
          isUserRejectionMessage(message) ? "USER_REJECTED" : "SIGNING_FAILED",
        );
      }
    },
  };
}
