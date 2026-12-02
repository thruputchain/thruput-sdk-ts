import {
  authTokenPayload,
  contractAddress,
  kAuthTokenMaxChildNodes,
  kAuthTokenMaxDepth,
  type AuthTokenNode,
  type ContractAddress,
} from "@thruputchain/protocol";
import type { XdrCodec } from "@thruputchain/xdr";
import type { ContractCall } from "./method.js";
import { SignedTokenWriter, type SignedToken } from "./signedToken.js";

/** Request that DefaultWallet mint a grant with a spec-encoded payload. */
export interface MintedToken<T> {
  readonly kind: "mintedToken";
  readonly consumer: ContractAddress;
  readonly payload: T;
}

/** Request that DefaultWallet mint an explicitly encoded grant tree. */
export interface EncodedMintedToken {
  readonly kind: "encodedMintedToken";
  readonly node: AuthTokenNode;
}

declare const returnedTokenPayload: unique symbol;

/** A reference to one token output of an earlier call in this batch. */
export interface ReturnedToken<T = never> {
  readonly kind: "returnedToken";
  readonly call: ContractCall;
  readonly index: number;
  readonly [returnedTokenPayload]?: T;
}

/**
 * The mint descriptors a `SignedToken<P>` position accepts. A position whose
 * spec declares no payload type (`P` is `unknown`) accepts only an encoded node.
 */
export type MintDescriptor<P> = unknown extends P
  ? EncodedMintedToken
  : MintedToken<MintPayload<P>> | EncodedMintedToken;

/** A payload value with grant descriptors in its nested SignedToken fields. */
export type MintPayload<T> =
  T extends SignedToken<infer P>
    ? MintDescriptor<P>
    : T extends Uint8Array
      ? T
      : T extends object
        ? { [K in keyof T]: MintPayload<T[K]> }
        : T;

/** Method call arguments with grant descriptors in the ABI's SignedToken positions. */
export type AuthorizedCallArgs<T> =
  T extends SignedToken<infer P>
    ? MintDescriptor<P> | ReturnedToken<P>
    : T extends Uint8Array
      ? T
      : T extends object
        ? { [K in keyof T]: AuthorizedCallArgs<T[K]> }
        : T;

/**
 * Specify the consumer and payload of a grant, including any nested grants.
 * Each SignedToken position that holds this descriptor mints its own grant.
 * The consumer must check the minter: for a wallet grant, the wallet account.
 */
export function mintToken<T>(
  consumer: ContractAddress,
  payload: T,
): MintedToken<T> {
  return { kind: "mintedToken", consumer, payload };
}

/** Use a protocol grant node when its payload type is opaque or supplied separately. */
export function mintTokenFromNode(node: AuthTokenNode): EncodedMintedToken {
  return { kind: "encodedMintedToken", node: snapshotAuthTokenNode(node) };
}

/**
 * Reference the sole token returned by a call whose ABI returns SignedToken.
 * The batch must contain this exact call object once, before the consumer;
 * a copy of the call is a different call.
 */
export function returnedToken<T>(
  call: ContractCall<SignedToken<T>>,
): ReturnedToken<unknown extends T ? never : T>;
/**
 * Reference an output by its position in the runtime's returned token list.
 * The client cannot check the position or the token type; the runtime rejects
 * a position past the call's returned tokens.
 */
export function returnedToken(call: ContractCall, index: number): ReturnedToken;
export function returnedToken(
  call: ContractCall,
  index = 0,
): ReturnedToken<unknown> {
  if (!Number.isSafeInteger(index) || index < 0 || index > 0xffff_ffff) {
    throw new RangeError("Invalid returned token position");
  }
  return Object.freeze({ kind: "returnedToken", call, index });
}

/**
 * Authorization recorded for one ABI token position of a constructed call: the
 * encoded grant the wallet mints, or a reference to an earlier call's token.
 */
export type ContractCallToken = EncodedMintedToken | ReturnedToken<unknown>;

/** @internal */
export function callAuthorizationWriter(
  tokens: ContractCallToken[],
): SignedTokenWriter {
  return new SignedTokenWriter((value, codec) => {
    if (tokenKind(value) === "returnedToken") {
      const ref = value as ReturnedToken<unknown>;
      tokens.push(returnedToken(ref.call, ref.index));
    } else {
      const node = encodeGrant(mintDescriptor(value), codec, 1);
      tokens.push({ kind: "encodedMintedToken", node });
    }
  });
}

function tokenKind(value: unknown): unknown {
  return value && typeof value === "object" && "kind" in value
    ? value.kind
    : undefined;
}

function mintDescriptor(
  value: unknown,
): MintedToken<unknown> | EncodedMintedToken {
  switch (tokenKind(value)) {
    case "mintedToken":
      return value as MintedToken<unknown>;
    case "encodedMintedToken":
      return value as EncodedMintedToken;
    default:
      throw new TypeError(
        "SignedToken call arguments require a mint or a returned-token reference. Use signedToken() with invocation() for manual forwarding.",
      );
  }
}

function encodeGrant(
  grant: MintedToken<unknown> | EncodedMintedToken,
  payloadCodec: (() => XdrCodec<unknown>) | undefined,
  depth: number,
): AuthTokenNode {
  if (grant.kind === "encodedMintedToken")
    return snapshotAuthTokenNode(grant.node, depth);
  checkDepth(depth);
  if (!payloadCodec)
    throw new TypeError(
      "Opaque SignedToken payloads require mintTokenFromNode",
    );
  const children: AuthTokenNode[] = [];
  const writer = new SignedTokenWriter((child, codec) => {
    if (tokenKind(child) === "returnedToken")
      throw new TypeError(
        "A grant payload accepts only mint descriptors, not a returned token",
      );
    checkChildren(children.length + 1);
    children.push(encodeGrant(mintDescriptor(child), codec, depth + 1));
  });
  payloadCodec().encode(writer, grant.payload);
  return {
    consumer_address: copyConsumer(grant.consumer),
    payload: authTokenPayload(writer.finish()),
    child_nodes: children as AuthTokenNode["child_nodes"],
  };
}

function checkDepth(depth: number): void {
  if (depth > Number(kAuthTokenMaxDepth))
    throw new RangeError(
      `Auth token nodes may be at most ${kAuthTokenMaxDepth} levels deep`,
    );
}

function checkChildren(count: number): void {
  if (count > Number(kAuthTokenMaxChildNodes))
    throw new RangeError(
      `Auth token nodes may have at most ${kAuthTokenMaxChildNodes} children`,
    );
}

function copyConsumer(consumer: ContractAddress): ContractAddress {
  if (!(consumer instanceof Uint8Array))
    throw new TypeError("Expected an auth token consumer address");
  return contractAddress(new Uint8Array(consumer));
}

/** @internal */
export function snapshotAuthTokenNode(
  node: AuthTokenNode,
  depth = 1,
): AuthTokenNode {
  checkDepth(depth);
  if (
    !node ||
    !(node.payload instanceof Uint8Array) ||
    !Array.isArray(node.child_nodes)
  )
    throw new TypeError("Invalid auth token node");
  checkChildren(node.child_nodes.length);
  return {
    consumer_address: copyConsumer(node.consumer_address),
    payload: authTokenPayload(new Uint8Array(node.payload)),
    child_nodes: Array.from(node.child_nodes, (child) =>
      snapshotAuthTokenNode(child, depth + 1),
    ) as AuthTokenNode["child_nodes"],
  };
}
