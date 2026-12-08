import {
  blockHeight,
  contractAddress,
  networkHash,
  sha256Hash,
  type ContractAddress,
  type NetworkHash,
} from "@thruputchain/protocol";
import type {
  ContractType,
  ContractTypeDef,
} from "@thruputchain/contract-spec";
import type { ContractSpec } from "../../contract/spec.js";
import { ThruputError } from "../../errors/thruputError.js";
import type { RpcClient } from "../../rpc/client.js";
import { defineSignedOperation } from "../../signedOp/operation.js";
import { signedOperationPreimage } from "../../signedOp/preimage.js";
import type { TransportRequestOptions } from "../../transport/types.js";
import { getEffectiveContractSpec } from "./getEffectiveContractSpec.js";

/** A signed operation as a wallet receives it: the body is bytes, untyped. */
export interface SignedOperationRequestBytes {
  /**
   * Hash of the network the operation is valid on. It goes into the preimage,
   * but the spec is read through the client, which is not checked against it:
   * pass the network the client reads, and refuse a request for another.
   */
  readonly network: NetworkHash;
  /** Address of the contract that will verify and act on the operation. */
  readonly verifyingContract: ContractAddress;
  /** Last block height (inclusive) at which the operation may execute. */
  readonly blockExpiryHeight: bigint;
  /** Signer-chosen replay guard. */
  readonly nonce: bigint;
  /** The request's CXS encoding, with no length prefix. */
  readonly body: Uint8Array;
}

/** A signed operation's request, typed from the verifying contract's spec. */
export interface SignedOperationDescription {
  /** The verifying contract's on-chain spec. */
  readonly spec: ContractSpec;
  /** `T` in its `SignedOp.execute_signed_op(op: Operation<T>)`. */
  readonly type: ContractType;
  /** The spec's definition of `T`. */
  readonly typeDef: ContractTypeDef;
  /** The decoded request, in the field shape generated bindings use. */
  readonly request: unknown;
  /** The exact bytes to sign: the operation's preimage. */
  readonly preimage: Uint8Array;
}

/**
 * Type a signed operation's request from the verifying contract's on-chain
 * spec, as a wallet must before it shows the request and signs. The caller's
 * description of the request is never used: the type comes from `T` in the
 * contract's `SignedOp.execute_signed_op(op: Operation<T>)`, and the body must
 * be exactly one canonical `T`.
 *
 * Show the decoded `request` with the verifying contract's address and the
 * expiry, then sign `preimage` with the account's Ed25519 key. The spec comes
 * from the contract's author, so its field names describe the request only as
 * honestly as the contract does.
 *
 * @example
 * A wallet answering a provider `signOperation` request:
 *
 * ```ts
 * import {
 *   addressFromBase58,
 *   describeSignedOperationRequest,
 *   fromHex0x,
 *   toBase58,
 * } from "@thruputchain/client";
 * import {
 *   WalletProviderError,
 *   parseProviderRequest,
 * } from "@thruputchain/client/provider";
 *
 * const { params } = parseProviderRequest(message); // method "signOperation"
 * // `client` reads this wallet's network, so sign only for that network.
 * if (params.networkHash !== toBase58(session.networkHash))
 *   throw new WalletProviderError(-32602, "Wrong network");
 * const described = await describeSignedOperationRequest(client, {
 *   network: session.networkHash,
 *   verifyingContract: addressFromBase58(params.verifyingContract),
 *   blockExpiryHeight: BigInt(params.blockExpiryHeight),
 *   nonce: BigInt(params.nonce),
 *   body: fromHex0x(params.body),
 * });
 * ```
 *
 * @throws A {@link ThruputError} with code `signedOperationUntyped` when the
 *   request cannot be typed; refuse it with provider code -32602. RPC failures
 *   keep their own codes.
 */
export async function describeSignedOperationRequest(
  client: RpcClient,
  request: SignedOperationRequestBytes,
  options?: TransportRequestOptions,
): Promise<SignedOperationDescription> {
  // Taken before the first await and used for both the lookup and the
  // preimage, so a caller that changes the request meanwhile cannot make the
  // request be typed for one contract and signed for another.
  const network = networkHash(sha256Hash(new Uint8Array(request.network)));
  const verifyingContract = contractAddress(
    new Uint8Array(request.verifyingContract),
  );
  const { blockExpiryHeight, nonce } = request;
  const body = new Uint8Array(request.body);
  // The verifying contract is called from inside a transaction, so it is read
  // as a nested contract: an account's network-default wallet does not apply.
  const contract = await getEffectiveContractSpec(
    client,
    { address: verifyingContract, context: "nested" },
    options,
  );
  if (contract.artifactSpec?.kind !== "spec")
    throw untyped("noSpec", "The verifying contract has no readable spec");
  const spec = contract.artifactSpec.spec;
  let signing;
  try {
    signing = defineSignedOperation<unknown>({ spec });
  } catch (cause) {
    throw untyped(
      "noRequestType",
      "The verifying contract's spec names no SignedOp request type",
      cause,
    );
  }
  let decoded;
  try {
    decoded = signing.decodeBody(body);
  } catch (cause) {
    throw untyped(
      "bodyInvalid",
      "The operation body is not one canonical value of the request type",
      cause,
    );
  }
  return Object.freeze({
    spec,
    type: signing.type,
    typeDef: signing.typeDef,
    request: decoded,
    preimage: signedOperationPreimage({
      network,
      verifyingContract,
      typeDef: signing.typeDef,
      type: signing.type,
      blockExpiryHeight: blockHeight(blockExpiryHeight),
      nonce,
      body,
    }),
  });
}

function untyped(
  reason: "noSpec" | "noRequestType" | "bodyInvalid",
  message: string,
  cause?: unknown,
): ThruputError {
  return new ThruputError("signedOperationUntyped", message, {
    context: { reason },
    cause,
  });
}
