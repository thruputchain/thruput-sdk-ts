import { expect, it, vi } from "vitest";
import { sha256 } from "@noble/hashes/sha2.js";
import { codec, deserialize, serialize } from "@thruputchain/protocol";
import vectors from "../../../specs/test-vectors/pubkey_auth.json";
import { testRpc } from "../../testing/nativeRpc.js";
import { fromHex0x, toHex0x } from "../hex.js";
import { toBase58 } from "../../encoding.js";
import {
  readTransaction,
  readTransactionInput,
} from "./readTransactionInput.js";

const signed = deserialize(
  fromHex0x(`0x${vectors.signing[0]!.signed_transaction_xdr}`),
  codec.SignedTransaction,
);
const bytes = serialize(signed.tx, codec.Transaction);
const hash = sha256(bytes);
const available = {
  status: "available",
  transactionHash: toBase58(hash),
  blockHeight: "42",
  transactionXdr: toHex0x(bytes),
};

it("reads and decodes the combined result in one request", async () => {
  const request = vi
    .fn()
    .mockResolvedValue({ receipt: null, input: available });
  const client = await testRpc({ request });
  const signal = AbortSignal.timeout(5000);
  const result = await readTransaction(
    client,
    { transactionHash: hash },
    { signal },
  );
  expect(request).toHaveBeenCalledExactlyOnceWith(
    "getTransaction",
    { transactionHash: toBase58(hash) },
    { signal },
  );
  expect(result).toMatchObject({
    receipt: null,
    input: {
      status: "available",
      transaction: signed.tx,
      transactionXdr: bytes,
    },
  });
});

it("preserves an unavailable combined input", async () => {
  const missing = { receipt: null, input: { status: "unavailable" } };
  const request = vi.fn().mockResolvedValue(missing);
  expect(
    await readTransaction(await testRpc({ request }), {
      transactionHash: hash,
    }),
  ).toEqual(missing);
});

it.each([false, true])(
  "snapshots a Buffer hash during RPC (substituted: %s)",
  async (substituted) => {
    const input = Buffer.from(substituted ? new Uint8Array(32) : hash);
    const request = vi.fn().mockImplementation(async () => {
      input.set(substituted ? hash : new Uint8Array(32));
      return available;
    });
    const result = readTransactionInput(await testRpc({ request }), {
      transactionHash: input,
    });
    if (substituted) await expect(result).rejects.toThrow("hash mismatch");
    else await expect(result).resolves.toMatchObject({ status: "available" });
  },
);

it("verifies the Transaction hash preimage and exposes the retained root invocation", async () => {
  const request = vi.fn().mockResolvedValue(available);
  const result = await readTransactionInput(await testRpc({ request }), {
    transactionHash: hash,
  });
  expect(result).toMatchObject({
    status: "available",
    blockHeight: 42n,
    transaction: signed.tx,
  });
});

it("rejects the signed wrapper even when it contains the requested body", async () => {
  const request = vi.fn().mockResolvedValue({
    ...available,
    transactionXdr: `0x${vectors.signing[0]!.signed_transaction_xdr}`,
  });
  await expect(
    readTransactionInput(await testRpc({ request }), { transactionHash: hash }),
  ).rejects.toThrow("hash mismatch");
});

it("rejects noncanonical bytes even if their digest matches", async () => {
  const trailing = new Uint8Array(bytes.length + 4);
  trailing.set(bytes);
  const wanted = sha256(trailing);
  const input = {
    ...available,
    transactionHash: toBase58(wanted),
    transactionXdr: toHex0x(trailing),
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce(input)
    .mockResolvedValueOnce({ receipt: null, input });
  const client = await testRpc({ request });
  await expect(
    readTransactionInput(client, { transactionHash: wanted }),
  ).rejects.toMatchObject({ code: "contractVerificationFailed" });
  await expect(
    readTransaction(client, { transactionHash: wanted }),
  ).rejects.toMatchObject({ code: "contractVerificationFailed" });
});

it("retains unavailable without inferring transaction status", async () => {
  const request = vi.fn().mockResolvedValue({ status: "unavailable" });
  expect(
    await readTransactionInput(await testRpc({ request }), {
      transactionHash: hash,
    }),
  ).toEqual({ status: "unavailable" });
});
