import { sha256 } from "@noble/hashes/sha2.js";
import { codec, deserialize, serialize } from "@thruputchain/protocol";
import { bytesEqual } from "../contract/event.js";
import type { RpcTransactionInputResult } from "./generated.js";

export function verifyTransactionInput(
  input: Extract<RpcTransactionInputResult, { status: "available" }>,
  expectedHash: Uint8Array,
) {
  const { transactionHash, transactionXdr } = input;
  if (transactionXdr.length > 4 * 1024 * 1024)
    throw new Error("Transaction input exceeds 4 MiB");
  if (
    !bytesEqual(transactionHash, expectedHash) ||
    !bytesEqual(sha256(transactionXdr), expectedHash)
  )
    throw new Error("Retained transaction input hash mismatch");
  const transaction = deserialize(transactionXdr, codec.Transaction);
  if (!bytesEqual(serialize(transaction, codec.Transaction), transactionXdr))
    throw new Error("Noncanonical Transaction XDR");
  return transaction;
}
