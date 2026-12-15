/**
 * Generated method and event descriptors for standard contracts shipped with
 * the SDK.
 *
 * Method descriptors build typed invocations, decode views and root receipts,
 * and expose declared exceptions. Event descriptors decode events, build named
 * topic filters, and extract matching receipt events.
 *
 * Each interface nests its methods, argument and result types, and exceptions
 * under the major version its entrypoints hash (`Token.v0_1.transfer`,
 * `Token.v0_1.TransferArgs`). Named types, enum values, and event descriptors
 * nest under the declaring crate and major (`thruput_token_if.v0_1.error.TokenError`,
 * `thruput_token_if.v0_1.events.TransferEvent`). Select a major once and
 * keep short calls from there.
 *
 * @example
 * ```ts
 * import { Token as TokenVersions } from "@thruputchain/client/contracts";
 *
 * const Token = TokenVersions.v0_1;
 * const invocation = Token.transfer.invocation(tokenAddress, gasLimit, {
 *   receiver,
 *   amount: 1_000n,
 * });
 * ```
 *
 * @module
 */
export {
  Token,
  TokenMint,
  TokenAllowanceExpiry,
  InterfaceDiscovery,
  TokenMetadata,
  thruput_token_if,
  decodeEvent as decodeTokenEvent,
  spec as TokenSpec,
} from "./token.js";
export type { InterfaceDiscoveryEvent as TokenEvent } from "./token.js";
export {
  DefaultWallet,
  default_wallet,
  spec as DefaultWalletSpec,
} from "./default_wallet.js";
export { DevWallet, spec as DevWalletSpec } from "./dev_wallet.js";
export {
  SignedOp,
  thruput_signed_op_if,
  spec as SignedOpSpec,
} from "./signed_op.js";
export {
  TokenPermit,
  thruput_token_permit_if,
  spec as TokenPermitSpec,
} from "./token_permit.js";
export { tokenDiscoveryRequest } from "./tokenDiscovery.js";
