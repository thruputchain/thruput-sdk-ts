import { sha256 } from "@noble/hashes/sha2.js";
import { equal } from "./bytes.js";
import type { RpcTransactionInputResult } from "./generated.js";

export function verifyTransactionInput(
  input: Extract<RpcTransactionInputResult, { status: "available" }>,
  expectedHash: Uint8Array,
) {
  const { transactionHash, transactionXdr } = input;
  if (transactionXdr.length > 4 * 1024 * 1024)
    throw new Error("Transaction input exceeds 4 MiB");
  if (
    !equal(transactionHash, expectedHash) ||
    !equal(sha256(transactionXdr), expectedHash)
  )
    throw new Error("Retained transaction input hash mismatch");
}
