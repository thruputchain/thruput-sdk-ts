import type { ContractAddress, NetworkHash } from "@thruputchain/protocol";
import {
  CryptographicScheme,
  blockHeight,
  ed25519Signature,
} from "@thruputchain/protocol";
import {
  ContractTypeDefKind,
  ContractTypeKind,
  type ContractSpec,
  type ContractSpecId,
  type ContractType,
  type ContractTypeDef,
} from "@thruputchain/contract-spec";
import type { FixedBytes } from "@thruputchain/xdr";
import { randomBytes } from "@noble/hashes/utils.js";
import {
  createContractCodec,
  createContractCodecContext,
} from "../contract/codec.js";
import { bytesEqual } from "../contract/event.js";
import { formatSpecId, specIdKey } from "../contract/spec.js";
import type { Signer } from "../signers/types.js";
import { signedOperationPreimage } from "./preimage.js";

/**
 * A signed operation: the `Operation<T>` struct of the `thruput-signed-op-if`
 * interface, in the shape generated bindings give it. Its body travels as its
 * encoding, so a binding writes it as the request value, or as the encoded
 * bytes, `Operation<Uint8Array>`, where the request type is unknown: the
 * standard `SignedOp` binding, which a relayer uses to forward any wallet's
 * operation.
 *
 * The network hash, the verifying contract, and the signing key are covered
 * by the signature but deliberately absent here. The verifying contract
 * supplies the first two from its own syscalls and checks the signature
 * against the key it holds, so a submitter can name neither the network or
 * contract a signature was meant for nor the key it is checked against.
 *
 * `block_expiry_height` and `nonce` are the chain's `Uniquifier`, in its
 * field order, so their encoding is byte for byte a transaction's.
 */
export interface Operation<TBody = Uint8Array> {
  /** Last block height (inclusive) at which the operation may execute. */
  block_expiry_height: bigint;
  /**
   * Chosen by the signer: any value, as long as the pair
   * `(nonce, block_expiry_height)` has not been consumed at the verifying
   * contract. There is no ordering. Consumed pairs are the contract's, not
   * the key's, so where several keys sign for one contract, draw nonces at
   * random ({@link randomNonce}) rather than counting; a lone key may do
   * either.
   */
  nonce: bigint;
  /** The request, or its CXS encoding. */
  body: TBody;
}

/** An {@link Operation} and the Ed25519 signature over its preimage. */
export interface SignedOperation<TBody = Uint8Array> {
  readonly op: Operation<TBody>;
  readonly signature: FixedBytes<64>;
}

/**
 * What a signer supplies to produce one operation. The network it is valid
 * on comes from `client`, or from `network`.
 */
export type SignedOperationRequest<TBody> = SignedOperationFields<TBody> &
  (
    | {
        /** A client for the network the operation is valid on. */
        readonly client: {
          readonly network: { readonly networkHash: NetworkHash };
        };
        readonly network?: never;
      }
    | {
        /** Hash of the network the operation is valid on. */
        readonly network: NetworkHash;
        readonly client?: never;
      }
  );

/** The fields of a {@link SignedOperationRequest} besides its network. */
export interface SignedOperationFields<TBody> {
  /** Address of the contract that will verify and act on the operation. */
  readonly verifyingContract: ContractAddress;
  /** Last block height (inclusive) at which the operation may execute. */
  readonly blockExpiryHeight: bigint;
  /**
   * Signer-chosen replay guard; see {@link Operation.nonce}. Nothing on
   * chain needs reading to pick one: {@link randomNonce} is always safe.
   */
  readonly nonce: bigint;
  /** The payload value, in the field shape generated bindings use. */
  readonly body: TBody;
}

/** Signing helpers bound to one payload type. */
export interface SignedOperationType<TBody> {
  /** The payload type, as bound into every preimage. */
  readonly type: ContractType;
  /** The payload type's spec definition, as bound into every preimage. */
  readonly typeDef: ContractTypeDef;
  /**
   * CXS-encode a payload value the way the contract decodes it. The bytes are
   * the contents, without a length prefix: the codec writes one when they
   * travel as `Encoded<Opaque>` or `Bytes`, as serializing a `BytesM` does.
   */
  encodeBody(body: TBody): Uint8Array;
  /**
   * Decode a payload's CXS bytes, as a wallet does before it shows what it
   * signs. Throws unless the bytes hold exactly one value and are its only
   * encoding: a signature covers the bytes, so another encoding of the same
   * value would be a different signature.
   */
  decodeBody(bytes: Uint8Array): TBody;
  /** The bytes a signature over `request` covers. */
  preimage(request: SignedOperationRequest<TBody>): Uint8Array;
  /**
   * Encode, sign, and package `request` for the verifying contract's
   * binding: `op.body` is a copy of the request, taken before signing.
   */
  sign(
    signer: Signer,
    request: SignedOperationRequest<TBody>,
  ): Promise<SignedOperation<TBody>>;
}

/** Options for {@link defineSignedOperation}. */
export interface DefineSignedOperationOptions {
  /**
   * The verifying contract's spec: a generated binding's `spec`. Its
   * `SignedOp.execute_signed_op` takes `op: Operation<T>`, and `T` is the
   * payload type, found the way a wallet finds it.
   */
  readonly spec: ContractSpec;
}

/**
 * A uniformly random `u64` for {@link Operation.nonce}.
 *
 * Consumed `(nonce, block_expiry_height)` pairs are scoped to the verifying
 * contract, not to the signing key, so a random nonce is the choice that
 * stays safe when several keys sign for one contract; a lone key may count
 * instead. Draws from the platform's `crypto.getRandomValues`.
 */
export function randomNonce(): bigint {
  let nonce = 0n;
  for (const byte of randomBytes(8)) {
    nonce = (nonce << 8n) | BigInt(byte);
  }
  return nonce;
}

/**
 * Bind signing helpers to the payload type a `SignedOp` contract verifies.
 *
 * A signed operation authorizes an on-chain action off-chain, so the signer
 * need not submit the transaction: the pattern behind permits, session keys,
 * and delegated wallet actions. The verifying contract implements the
 * `SignedOp` interface, whose `execute_signed_op` takes `op: Operation<T>`;
 * its spec names `T`, so the payload type comes from the spec, not from the
 * caller. This is the client half, producing the `Operation` and signature
 * that contract expects.
 *
 * A contract's generated binding exports `signedOperation`, bound to its
 * request type the same way; call this for a spec read at run time.
 *
 * @example
 * ```ts
 * import { defineSignedOperation, randomNonce } from "@thruputchain/client/signed-op";
 * import { SignedOp } from "@thruputchain/client/contracts";
 *
 * const signing = defineSignedOperation<MyRequest>({ spec: walletSpec });
 * const { op, signature } = await signing.sign(signer, {
 *   client,
 *   verifyingContract: walletAddress,
 *   blockExpiryHeight: currentHeight + 100n,
 *   nonce: randomNonce(),
 *   body: { to: recipient, amount: 42n },
 * });
 * // With no binding for the wallet, the standard binding takes the body as
 * // its encoding.
 * const call = SignedOp.v0_2.executeSignedOp.call({
 *   address: walletAddress,
 *   gasLimit,
 *   args: { op: { ...op, body: signing.encodeBody(op.body) }, signature },
 * });
 * ```
 *
 * @throws If the spec has no `SignedOp.execute_signed_op` taking
 *   `op: Operation<T>` for a named `T`, as the interface's own spec, which
 *   takes `Operation<Opaque>`, does not.
 */
export function defineSignedOperation<TBody>(
  options: DefineSignedOperationOptions,
): SignedOperationType<TBody> {
  // Snapshot once: the codec context clones what it is given, so the types
  // bound into every preimage must come from the same frozen copy, or a later
  // mutation of the caller's spec would split the two.
  const spec = deepFreeze(structuredClone(options.spec));
  const type = requestType(spec);
  const typeDef = findTypeDef(spec.type_defs, type.named.name);
  const context = createContractCodecContext(spec.type_defs);
  const bodyCodec = createContractCodec<TBody>(
    context,
    type,
    `${formatSpecId(type.named.name)} payload`,
  );

  const preimageOf = (
    request: SignedOperationRequest<TBody>,
    blockExpiryHeight: bigint,
    nonce: bigint,
    body: Uint8Array,
  ): Uint8Array =>
    signedOperationPreimage({
      network: request.client
        ? request.client.network.networkHash
        : request.network,
      verifyingContract: request.verifyingContract,
      typeDef,
      type,
      blockExpiryHeight: blockHeight(blockExpiryHeight),
      nonce,
      body,
    });

  return {
    type,
    typeDef,
    encodeBody: (body) => bodyCodec.encode(body),
    decodeBody(bytes) {
      const body = bodyCodec.decode(bytes);
      if (!bytesEqual(bodyCodec.encode(body), bytes)) {
        throw new Error(
          `The ${formatSpecId(type.named.name)} payload is not in its canonical encoding`,
        );
      }
      return body;
    },
    preimage: (request) =>
      preimageOf(
        request,
        request.blockExpiryHeight,
        request.nonce,
        bodyCodec.encode(request.body),
      ),
    async sign(signer, request) {
      if (signer.publicKey.scheme !== CryptographicScheme.Ed25519) {
        throw new Error("Signed operations require an Ed25519 signer");
      }
      // Everything the returned operation carries is taken before the signer
      // is awaited, so a request mutated while a wallet prompt is pending
      // cannot make the operation disagree with the message that was signed.
      // The signature bytes are copied for the same reason, and the
      // constructor rejects any length but the 64 the wire struct's fixed
      // array encodes.
      const blockExpiryHeight = request.blockExpiryHeight;
      const nonce = request.nonce;
      const body = structuredClone(request.body);
      const message = preimageOf(
        request,
        blockExpiryHeight,
        nonce,
        bodyCodec.encode(body),
      );
      const signature = await signer.sign(message);
      if (signature.scheme !== CryptographicScheme.Ed25519) {
        throw new Error("Signer did not return an Ed25519 signature");
      }
      return {
        op: { block_expiry_height: blockExpiryHeight, nonce, body },
        signature: ed25519Signature(new Uint8Array(signature.ed25519)),
      };
    },
  };
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const inner of Object.values(value as object)) {
      deepFreeze(inner);
    }
  }
  return value;
}

/** `T` in the spec's `SignedOp.execute_signed_op(op: Operation<T>, ..)`. */
function requestType(
  spec: ContractSpec,
): Extract<ContractType, { v: ContractTypeKind.Named }> {
  const op = spec.interfaces
    .find((iface) => iface.name === "SignedOp")
    ?.methods.find((method) => method.name === "execute_signed_op")
    ?.args.find((arg) => arg.name === "op")?.ty;
  if (op?.v !== ContractTypeKind.Named || op.named.args.length !== 1) {
    throw new Error(
      "The spec has no SignedOp.execute_signed_op taking op: Operation<T>",
    );
  }
  const [request] = op.named.args;
  if (request?.v === ContractTypeKind.Opaque) {
    throw new Error(
      "The spec's SignedOp.execute_signed_op names no request type: it is the interface's own spec, which takes Operation<Opaque>; use the verifying contract's spec",
    );
  }
  if (request?.v !== ContractTypeKind.Named) {
    throw new Error(
      "The spec's SignedOp.execute_signed_op takes Operation<T> for a T that is not a named type",
    );
  }
  return request;
}

function typeDefId(typeDef: ContractTypeDef): ContractSpecId {
  switch (typeDef.v) {
    case ContractTypeDefKind.TypeDefStruct:
      return typeDef.struct_def.name;
    case ContractTypeDefKind.TypeDefEnum:
      return typeDef.enum_def.name;
    case ContractTypeDefKind.TypeDefUnion:
      return typeDef.union_def.name;
  }
}

function findTypeDef(
  typeDefs: readonly ContractTypeDef[],
  id: ContractSpecId,
): ContractTypeDef {
  const typeDef = typeDefs.find(
    (def) => specIdKey(typeDefId(def)) === specIdKey(id),
  );
  if (typeDef === undefined) {
    throw new Error(`The spec does not define ${formatSpecId(id)}`);
  }
  return typeDef;
}
