import { codec, serialize, type AuthTokenNode } from "@thruputchain/protocol";
import { snapshotAuthTokenNode } from "../contract/authorization.js";
import type { ContractCall } from "../contract/method.js";
import type { DefaultWallet } from "../contracts/default_wallet.js";

/** A runtime wallet reference used by the low-level execution request. */
export type WalletTokenRef =
  DefaultWallet.v0_1.ExecuteArgs["calls"][number]["tokens"][number];

/** Explicit grants and ordered token references for a raw wallet invocation. */
export interface WalletCallAuthorization {
  readonly mints: readonly AuthTokenNode[];
  readonly tokens: readonly WalletTokenRef[];
}

/** Explicit grants and one token-reference list per invocation in the batch. */
export interface WalletBatchAuthorization {
  readonly mints: readonly AuthTokenNode[];
  readonly tokens: readonly (readonly WalletTokenRef[])[];
}

const MAX_DEFAULT_WALLET_MINTS = 16;
const MAX_DEFAULT_WALLET_CALL_TOKENS = 64;

/** @internal Resolve typed descriptors to a single wallet request. */
export function compileCallAuthorization(
  calls: readonly ContractCall[],
): WalletBatchAuthorization | undefined {
  if (!calls.some((call) => call.authorization?.length)) return undefined;
  // A returned token names its producer by object, so the producer must
  // appear exactly once.
  const positions = new Map<ContractCall, number>();
  const repeated = new Set<ContractCall>();
  for (const [index, call] of calls.entries()) {
    if (positions.has(call)) repeated.add(call);
    else positions.set(call, index);
  }
  const mints: AuthTokenNode[] = [];
  const tokens = calls.map((call, index) =>
    (call.authorization ?? []).map((token): WalletTokenRef => {
      if (token.kind === "encodedMintedToken") {
        mints.push(token.node);
        return { case: "Minted", value: [BigInt(mints.length - 1)] };
      }
      const source = positions.get(token.call);
      if (source === undefined || repeated.has(token.call) || source >= index)
        throw new Error(
          "A returned token must name one earlier call in the batch",
        );
      return {
        case: "Returned",
        value: { call: BigInt(source), index: BigInt(token.index) },
      };
    }),
  );
  return { mints, tokens };
}

/** @internal Validate wire references and snapshot and encode each grant. */
export function encodeWalletAuthorization(
  authorization: WalletBatchAuthorization,
  count: number,
): { mints: Uint8Array[]; tokens: WalletTokenRef[][] } {
  if (
    !Array.isArray(authorization.mints) ||
    authorization.mints.length > MAX_DEFAULT_WALLET_MINTS
  )
    throw new RangeError(
      `DefaultWallet supports at most ${MAX_DEFAULT_WALLET_MINTS} mints`,
    );
  if (
    !Array.isArray(authorization.tokens) ||
    authorization.tokens.length !== count
  )
    throw new RangeError(
      "DefaultWallet needs one token reference list per call",
    );
  const forwarded = new Set<string>();
  const mints = Array.from(authorization.mints, (mint) =>
    serialize(snapshotAuthTokenNode(mint), codec.AuthTokenNode),
  );
  const tokens = Array.from(authorization.tokens, (refs, call) => {
    if (!Array.isArray(refs) || refs.length > MAX_DEFAULT_WALLET_CALL_TOKENS)
      throw new RangeError(
        `DefaultWallet supports at most ${MAX_DEFAULT_WALLET_CALL_TOKENS} tokens per call`,
      );
    return Array.from(refs, (ref: WalletTokenRef) => {
      const snapshot = validateReference(ref, call, mints.length);
      const key =
        snapshot.case === "Minted"
          ? `minted:${snapshot.value[0]}`
          : `returned:${snapshot.value.call}:${snapshot.value.index}`;
      if (forwarded.has(key))
        throw new Error("A wallet token reference may only be forwarded once");
      forwarded.add(key);
      return snapshot;
    });
  });
  return { mints, tokens };
}

function validateReference(
  ref: WalletTokenRef,
  callIndex: number,
  mintCount: number,
): WalletTokenRef {
  if (
    ref?.case === "Minted" &&
    Array.isArray(ref.value) &&
    ref.value.length === 1
  ) {
    const [index] = ref.value;
    if (typeof index === "bigint" && index >= 0n && index < BigInt(mintCount))
      return { case: "Minted", value: [index] };
  }
  if (ref?.case === "Returned" && ref.value) {
    const { call: source, index } = ref.value;
    if (
      typeof source === "bigint" &&
      source >= 0n &&
      source < BigInt(callIndex) &&
      typeof index === "bigint" &&
      index >= 0n &&
      index <= 0xffff_ffffn
    )
      return { case: "Returned", value: { call: source, index } };
  }
  throw new RangeError("Invalid DefaultWallet token reference");
}
