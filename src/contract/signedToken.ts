import { CxsWriter, type XdrCodec } from "@thruputchain/xdr";
import type { ContractType } from "./spec.js";

declare const signedTokenPreimageBrand: unique symbol;
declare const anyOfMembers: unique symbol;

/**
 * The payload type of a token that holds one of several types: `M` maps each
 * member's declared name to its type. It has no value of its own; narrow a
 * returned token to one member with `returnedToken(call).as(name)`.
 */
export interface AnyOf<M extends Record<string, unknown>> {
  /** Type only, never set. */
  readonly [anyOfMembers]?: M;
}

/**
 * A signed auth token as it appears in contract arguments and return values.
 *
 * On the wire a token occupies no calldata bytes: the runtime passes its
 * handle out of band, and contracts mint and consume it during execution.
 * This type represents a zero-byte ABI position. `TPreimage` describes
 * the payload type for constructing grants. Decoding yields a placeholder.
 */
export interface SignedToken<TPreimage = unknown> {
  readonly kind: "signedToken";
  readonly [signedTokenPreimageBrand]?: TPreimage;
}

const SIGNED_TOKEN: SignedToken = Object.freeze({ kind: "signedToken" });

/** The placeholder standing in for a signed auth token. */
export function signedToken<TPreimage = unknown>(): SignedToken<TPreimage> {
  return SIGNED_TOKEN as SignedToken<TPreimage>;
}

/** Whether `value` is a signed-token placeholder. */
export function isSignedToken(value: unknown): value is SignedToken {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { kind?: unknown }).kind === "signedToken"
  );
}

/**
 * Codec for a signed-token position. It writes and reads no bytes, since the
 * token's handle never travels in calldata or return data. Given a
 * {@link SignedTokenWriter}, it passes the value, the codec of the token's
 * payload type, and a check of whether a producer's payload type is the same
 * one, if the spec declares a payload type, to the writer's collector, in the
 * order the arguments encode.
 */
export function signedTokenCodec(
  payloadCodec?: () => XdrCodec<unknown>,
  payloadIs?: (produced: ContractType) => boolean,
): XdrCodec<SignedToken> {
  return {
    encode(writer, value) {
      if (writer instanceof SignedTokenWriter) {
        writer.collect(value, payloadCodec, payloadIs);
      } else if (!isSignedToken(value)) {
        throw new TypeError("SignedToken expected a signed-token placeholder");
      }
    },
    decode() {
      return SIGNED_TOKEN;
    },
  };
}

/** @internal Collect out-of-band authorization in the codec's traversal order. */
export class SignedTokenWriter extends CxsWriter {
  constructor(
    readonly collect: (
      value: unknown,
      payloadCodec: (() => XdrCodec<unknown>) | undefined,
      payloadIs: ((produced: ContractType) => boolean) | undefined,
    ) => void,
  ) {
    super();
  }
}
