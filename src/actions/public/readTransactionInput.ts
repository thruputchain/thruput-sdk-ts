import {
  codec,
  deserialize,
  serialize,
  type Transaction,
} from "@thruputchain/protocol";
import { equal } from "../../rpc/bytes.js";
import type { RpcTransactionInputResult } from "../../rpc/generated.js";
import type { TransactionReceipt } from "../../types/rpc.js";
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

/** Read the receipt and verified input in one request. Only the input body is authenticated. */
export async function readTransaction(
  client: RpcClient,
  request: { transactionHash: Uint8Array },
  options?: TransportRequestOptions,
): Promise<{
  receipt: TransactionReceipt | null;
  input: VerifiedTransactionInput;
}> {
  const { receipt, input } = await client.getTransaction(request, options);
  return { receipt, input: decodeInput(input) };
}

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
  return decodeInput(result, hash);
}

function decodeInput(
  result: RpcTransactionInputResult,
  expectedHash?: Uint8Array,
): VerifiedTransactionInput {
  if (result instanceof UnsupportedRpcValue || result.status === "unavailable")
    return result;
  try {
    // getTransaction already checks the body hash at the RPC boundary.
    if (expectedHash) verifyTransactionInput(result, expectedHash);
    const transaction = deserialize(result.transactionXdr, codec.Transaction);
    if (
      !equal(serialize(transaction, codec.Transaction), result.transactionXdr)
    )
      throw new Error("Noncanonical Transaction XDR");
    return { ...result, transaction };
  } catch (cause) {
    throw contractVerificationFailed(
      errorText(cause) ?? "Invalid transaction input",
      { cause },
    );
  }
}
