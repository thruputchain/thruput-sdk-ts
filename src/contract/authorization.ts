import {
  authTokenPayload,
  contractAddress,
  kAuthTokenMaxChildNodes,
  type AuthTokenNode,
  type ContractAddress,
} from "@thruputchain/protocol";
import type { FixedArray, XdrCodec } from "@thruputchain/xdr";
import type { ContractCall } from "./method.js";
import {
  SignedTokenWriter,
  type AnyOf,
  type SignedToken,
} from "./signedToken.js";
import { ContractTypeKind, type ContractType } from "./spec.js";

declare const grantPayloadType: unique symbol;

/**
 * Request that DefaultWallet mint a grant whose payload type is `T`, the
 * spec's type. Make one with {@link mintToken}. It fits only a
 * `SignedToken<T>` argument of exactly that type.
 */
export interface MintedToken<T> {
  readonly kind: "mintedToken";
  readonly consumer: ContractAddress;
  /** The payload, with mint descriptors in its SignedToken fields. */
  readonly payload: MintPayload<T>;
  /** Type only, never set. The function type makes `T` an exact match. */
  readonly [grantPayloadType]: (payload: T) => T;
}

/** Request that DefaultWallet mint an explicitly encoded grant tree. */
export interface EncodedMintedToken {
  readonly kind: "encodedMintedToken";
  readonly node: AuthTokenNode;
}

/** A token output of an earlier call in this batch: the call and the output's position. */
export interface TokenReference {
  readonly kind: "returnedToken";
  readonly call: ContractCall;
  readonly index: number;
}

/**
 * A {@link TokenReference} from {@link returnedToken}, whose payload type is
 * `T`. It fits only a `SignedToken<T>` argument of exactly that type, because
 * the producer has already encoded the payload. `ReturnedToken<never>`, from an
 * opaque producer or an explicit index, is unchecked: it fits any SignedToken
 * argument. A plain `TokenReference` fits only an opaque argument. A token of
 * one of several types ({@link AnyOf}) narrows to one with `as`.
 */
export type ReturnedToken<T = never> = TokenReference & {
  /** Type only, never set. The function type makes `T` an exact match. */
  readonly [grantPayloadType]: (payload: T) => T;
} & ([T] extends [AnyOf<infer M>] ? NarrowableToken<M> : unknown);

/** A returned token of one of several payload types, keyed by declared name. */
export interface NarrowableToken<M extends Record<string, unknown>> {
  /**
   * This token as one of its payload types, by the member's declared name.
   * Which member the token holds is for the caller to know; the consuming
   * contract checks the payload.
   *
   * @throws If no member, or more than one, has that name.
   */
  as<K extends keyof M & string>(name: K): ReturnedToken<M[K]>;
}

/**
 * The mint descriptors a `SignedToken<P>` position accepts. A position whose
 * spec declares no payload type (`P` is `unknown`) accepts only an encoded node.
 */
export type MintDescriptor<P> = unknown extends P
  ? EncodedMintedToken
  : MintedToken<P> | EncodedMintedToken;

/**
 * The returned tokens a `SignedToken<P>` position accepts: one of payload type
 * `P` exactly, or an unchecked one. A position whose spec declares no payload
 * type accepts any returned token.
 */
export type ReturnedTokenFor<P> = unknown extends P
  ? TokenReference
  : ReturnedToken<P> | ReturnedToken;

/** A payload value with grant descriptors in its nested SignedToken fields. */
export type MintPayload<T> = WithGrants<T, "mint">;

/** Method call arguments with grant descriptors in the ABI's SignedToken positions. */
export type AuthorizedCallArgs<T> = WithGrants<T, "call">;

/**
 * `T` with each SignedToken position replaced by the descriptors it accepts.
 * A grant payload (`"mint"`) accepts only mint descriptors. Arrays keep their
 * kind: a tuple its positions, a fixed array its length.
 */
export type WithGrants<T, Mode extends "call" | "mint"> =
  T extends SignedToken<infer P>
    ? Mode extends "call"
      ? MintDescriptor<P> | ReturnedTokenFor<P>
      : MintDescriptor<P>
    : T extends
          | Uint8Array
          | string
          | number
          | bigint
          | boolean
          | null
          | undefined
      ? T
      : T extends readonly [] | readonly [unknown, ...unknown[]]
        ? { [K in keyof T]: WithGrants<T[K], Mode> }
        : T extends FixedArray<infer E, infer N>
          ? number extends N
            ? T extends unknown[]
              ? WithGrants<E, Mode>[]
              : readonly WithGrants<E, Mode>[]
            : FixedArray<WithGrants<E, Mode>, N>
          : T extends object
            ? { [K in keyof T]: WithGrants<T[K], Mode> }
            : T;

/**
 * Specify the consumer and payload of a grant, including any nested grants.
 * Each SignedToken position that holds this descriptor mints its own grant.
 * The consumer must check the minter: for a wallet grant, the wallet account.
 *
 * `T` is the spec's payload type. In a call's arguments it comes from the
 * argument. Name it when you build the descriptor first:
 * `mintToken<PermitGrant>(token, { spender, amount })`. The descriptor then
 * fits only a `SignedToken<PermitGrant>` argument.
 */
export function mintToken<T>(
  consumer: ContractAddress,
  payload: NoInfer<MintPayload<T>>,
): MintedToken<T> {
  return { kind: "mintedToken", consumer, payload } as MintedToken<T>;
}

/** Use a protocol grant node when its payload type is opaque or supplied separately. */
export function mintTokenFromNode(node: AuthTokenNode): EncodedMintedToken {
  return { kind: "encodedMintedToken", node: snapshotAuthTokenNode(node) };
}

/**
 * Reference the sole token returned by a call whose ABI returns SignedToken.
 * The batch must contain this exact call object once, before the consumer;
 * a copy of the call is a different call.
 *
 * TypeScript compares payload types by shape, so the consuming call's
 * `.call()` also checks that the producer's spec and the argument's spec
 * give the same payload type, when both give one.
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
  index?: number,
): TokenReference {
  const position = index ?? 0;
  if (
    !Number.isSafeInteger(position) ||
    position < 0 ||
    position > 0xffff_ffff
  ) {
    throw new RangeError("Invalid returned token position");
  }
  const payload = index === undefined && returnedPayloadTypes.get(call);
  if (payload) return typedReference(call, payload);
  return Object.freeze({ kind: "returnedToken", call, index: position });
}

/**
 * The payload type of each reference from the one-argument
 * {@link returnedToken}, the typed form, which a consuming `.call()` checks.
 * A reference by position leaves the check to the contract.
 */
const referencePayloads = new WeakMap<TokenReference, ContractType>();

function typedReference(
  call: ContractCall,
  payload: ContractType,
): TokenReference {
  const reference: TokenReference & { as?: (name: string) => TokenReference } =
    { kind: "returnedToken", call, index: 0 };
  if (payload.v === ContractTypeKind.AnyOf) {
    const members = payload.any_of;
    reference.as = (name) => {
      const matches = members.filter(
        (member) =>
          member.v === ContractTypeKind.Named &&
          member.named.name.declared === name,
      );
      const [member] = matches;
      if (member === undefined || matches.length > 1) {
        throw new TypeError(
          `The returned token's payload types have ${member === undefined ? "no" : "more than one"} member named "${name}"`,
        );
      }
      return typedReference(call, member);
    };
  }
  Object.freeze(reference);
  referencePayloads.set(reference, payload);
  return reference;
}

/**
 * Authorization recorded for one ABI token position of a constructed call: the
 * encoded grant the wallet mints, or a reference to an earlier call's token.
 */
export type ContractCallToken = EncodedMintedToken | TokenReference;

/**
 * The payload type of the token each call returns, for a call whose ABI
 * returns one SignedToken of a known payload type. TypeScript compares
 * payload types by shape, so two spec types with the same fields in another
 * order look alike; the spec types tell them apart.
 */
const returnedPayloadTypes = new WeakMap<ContractCall, ContractType>();

/** @internal Record the payload type of the token `call` returns. */
export function recordReturnedPayloadType(
  call: ContractCall,
  returnType: ContractType,
): void {
  if (
    returnType.v === ContractTypeKind.SignedToken &&
    returnType.signed_token_payload.v !== ContractTypeKind.Opaque
  ) {
    returnedPayloadTypes.set(call, returnType.signed_token_payload);
  }
}

/** @internal */
export function callAuthorizationWriter(
  tokens: ContractCallToken[],
): SignedTokenWriter {
  return new SignedTokenWriter((value, payloadCodec, payloadType) => {
    if (tokenKind(value) === "returnedToken") {
      const ref = value as TokenReference;
      const produced = referencePayloads.get(ref);
      if (produced && payloadType && !sameValue(produced, payloadType())) {
        throw new TypeError(
          "The returned token's payload type differs from the payload type this argument takes",
        );
      }
      tokens.push(returnedToken(ref.call, ref.index));
    } else {
      const node = encodeGrant(mintDescriptor(value), payloadCodec);
      tokens.push({ kind: "encodedMintedToken", node });
    }
  });
}

/** Deep equality of two spec values: plain objects, arrays and primitives. */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        sameValue(
          (a as Record<string, unknown>)[key],
          (b as Record<string, unknown>)[key],
        ),
    )
  );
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
): AuthTokenNode {
  if (grant.kind === "encodedMintedToken")
    return snapshotAuthTokenNode(grant.node);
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
    children.push(encodeGrant(mintDescriptor(child), codec));
  });
  payloadCodec().encode(writer, grant.payload);
  return {
    consumer_address: copyConsumer(grant.consumer),
    payload: authTokenPayload(writer.finish()),
    child_nodes: children as AuthTokenNode["child_nodes"],
  };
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

/**
 * @internal Copy a node and check the bounds of its wire type: payload size
 * and direct children. A chain sets its own depth limit, which the runtime
 * checks when the wallet mints the token.
 */
export function snapshotAuthTokenNode(node: AuthTokenNode): AuthTokenNode {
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
      snapshotAuthTokenNode(child),
    ) as AuthTokenNode["child_nodes"],
  };
}
