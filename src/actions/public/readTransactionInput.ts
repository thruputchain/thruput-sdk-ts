import type { Transaction } from "@thruputchain/protocol";
import {
  contractVerificationFailed,
  errorText,
} from "../../contract/errors.js";
import type { RpcClient } from "../../rpc/client.js";
import { UnsupportedRpcValue } from "../../rpc/codec.js";
import { verifyTransactionInput } from "../../rpc/verifyTransactionInput.js";
import type { TransportRequestOptions } from "../../transport/types.js";

/** Canonical retained input verified against the requested public transaction hash. */
export type VerifiedTransactionInput =
  | {
      status: "available";
      transactionHash: Uint8Array;
      blockHeight: bigint;
      transactionXdr: Uint8Array;
      transaction: Transaction;
    }
  | { status: "unavailable" }
  | UnsupportedRpcValue;

/**
 * Read and authenticate a retained Transaction, including its root invocation.
 * Unavailable does not prove nonexecution. A matching body hash authenticates
 * neither signatures nor the reported block height, and does not imply success.
 */
export async function readTransactionInput(
  client: RpcClient,
  request: { transactionHash: Uint8Array },
  options?: TransportRequestOptions,
): Promise<VerifiedTransactionInput> {
  client.requireMethods(["getTransactionInput"]);
  const hash = new Uint8Array(request.transactionHash);
  const result = await client.getTransactionInput(
    { transactionHash: hash },
    options,
  );
  if (result instanceof UnsupportedRpcValue || result.status === "unavailable")
    return result;
  try {
    return { ...result, transaction: verifyTransactionInput(result, hash) };
  } catch (cause) {
    throw contractVerificationFailed(
      errorText(cause) ?? "Invalid transaction input",
      { cause },
    );
  }
}
