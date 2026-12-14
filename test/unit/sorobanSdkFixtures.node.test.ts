// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  Account,
  Address,
  Asset,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
} from "@stellar/stellar-sdk";
import { STELLAR_FIXTURES } from "../fixtures/stellarXdrFixtures.js";

describe("Stellar SDK v17 XDR Fixture Integrity (Node Environment)", () => {
  const alice = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 1));
  const bob = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 2));
  const sponsor = Keypair.fromRawEd25519Seed(Buffer.alloc(32, 3));
  const sac = Asset.native().contractId(Networks.TESTNET);

  it("matches freshly constructed @stellar/stellar-sdk Soroban, FeeBump, and Classic XDRs byte-for-byte", () => {
    expect(alice.publicKey()).toBe(STELLAR_FIXTURES.alice);
    expect(bob.publicKey()).toBe(STELLAR_FIXTURES.bob);
    expect(sponsor.publicKey()).toBe(STELLAR_FIXTURES.sponsor);
    expect(sac).toBe(STELLAR_FIXTURES.nativeXlmSacContractId);

    const transferTx = new TransactionBuilder(
      new Account(alice.publicKey(), "1000"),
      { fee: "10000", networkPassphrase: Networks.TESTNET },
    )
      .addOperation(
        Operation.invokeContractFunction({
          contract: sac,
          function: "transfer",
          args: [
            Address.fromString(alice.publicKey()).toScVal(),
            Address.fromString(bob.publicKey()).toScVal(),
            nativeToScVal(250000000n, { type: "i128" }),
          ],
        }),
      )
      .addMemo(Memo.text("Invoice #42"))
      .setTimeout(0)
      .build();

    expect(transferTx.toXDR()).toBe(STELLAR_FIXTURES.sacTransferXdr);

    const approveTx = new TransactionBuilder(
      new Account(alice.publicKey(), "1001"),
      { fee: "10000", networkPassphrase: Networks.TESTNET },
    )
      .addOperation(
        Operation.invokeContractFunction({
          contract: sac,
          function: "approve",
          args: [
            Address.fromString(alice.publicKey()).toScVal(),
            Address.fromString(bob.publicKey()).toScVal(),
            nativeToScVal((1n << 127n) - 1n, { type: "i128" }),
            nativeToScVal(9999999, { type: "u32" }),
          ],
        }),
      )
      .setTimeout(0)
      .build();

    expect(approveTx.toXDR()).toBe(STELLAR_FIXTURES.unlimitedApproveXdr);

    const feeBump = TransactionBuilder.buildFeeBumpTransaction(
      sponsor,
      "25000",
      transferTx,
      Networks.TESTNET,
    );
    expect(feeBump.toXDR()).toBe(STELLAR_FIXTURES.feeBumpSacTransferXdr);

    const expiredTx = new TransactionBuilder(
      new Account(alice.publicKey(), "1002"),
      { fee: "10000", networkPassphrase: Networks.TESTNET },
    )
      .addOperation(
        Operation.invokeContractFunction({
          contract: sac,
          function: "transfer",
          args: [
            Address.fromString(alice.publicKey()).toScVal(),
            Address.fromString(bob.publicKey()).toScVal(),
            nativeToScVal(100n, { type: "i128" }),
          ],
        }),
      )
      .setTimebounds(0, 1_000_000)
      .build();
    expect(expiredTx.toXDR()).toBe(STELLAR_FIXTURES.expiredSacTransferXdr);

    const classicTx = new TransactionBuilder(
      new Account(alice.publicKey(), "1003"),
      { fee: "200", networkPassphrase: Networks.TESTNET },
    )
      .addOperation(
        Operation.changeTrust({
          asset: new Asset("USDC", bob.publicKey()),
          limit: "10000",
        }),
      )
      .addOperation(
        Operation.payment({
          destination: bob.publicKey(),
          asset: Asset.native(),
          amount: "42.5",
        }),
      )
      .setTimeout(0)
      .build();
    expect(classicTx.toXDR()).toBe(STELLAR_FIXTURES.classicPaymentAndTrustXdr);
  });
});
