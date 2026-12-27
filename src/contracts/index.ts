/**
 * Generated method and event descriptors for standard contracts shipped with
 * the SDK.
 *
 * Method descriptors build typed invocations, decode views and root receipts,
 * and expose declared exceptions. Event descriptors decode events, build named
 * topic filters, and extract matching receipt events.
 *
 * Each interface nests its methods, argument and result types, and exceptions
 * under the major version its entrypoints hash (`ERC20.v0_1.transfer`,
 * `ERC20.v0_1.TransferArgs`). Named types, enum values, and event descriptors
 * nest under the declaring crate and major (`thruput_erc20_if.v0_1.error.ERC20Error`,
 * `thruput_erc20_if.v0_1.events.TransferEvent`). Select a major once and
 * keep short calls from there.
 *
 * @example
 * ```ts
 * import { ERC20 as ERC20Versions } from "@thruputchain/client/contracts";
 *
 * const ERC20 = ERC20Versions.v0_1;
 * const invocation = ERC20.transfer.invocation(tokenAddress, gasLimit, {
 *   receiver,
 *   amount: 1_000n,
 * });
 * ```
 *
 * @module
 */
export {
  ERC20,
  ERC20Metadata,
  thruput_erc20_if,
  decodeEvent as decodeERC20Event,
  spec as ERC20Spec,
} from "./erc20.js";
export type { ERC20Event } from "./erc20.js";
export {
  nativeTokenSpecs,
  readTokenBalance,
  tokenTransferEvent,
  needsTokenFallback,
} from "./token-readers.js";
export {
  Token,
  TokenAdmin,
  TokenAllowanceExpiry,
  TokenAuthorization,
  TokenBalanceCleanup,
  TokenBurn,
  TokenClawback,
  TokenMetadata,
  TokenMint,
  TokenPausable,
  thruput_token_controls_if,
  thruput_token_if,
  thruput_token_pausable_if,
  decodeEvent as decodeTokenEvent,
  spec as TokenSpec,
} from "./token.js";
export type { TokenEvent } from "./token.js";
export {
  TokenPermit,
  thruput_token_permit_if,
  spec as TokenPermitSpec,
} from "./token_permit.js";
export {
  Nft,
  NftMetadata,
  NftReceiver,
  thruput_nft_if,
  decodeEvent as decodeNftEvent,
  spec as NftSpec,
} from "./nft.js";
export type { NftEvent } from "./nft.js";
export {
  InterfaceDiscovery,
  spec as InterfaceDiscoverySpec,
} from "./interface_discovery.js";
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
  ERC20Permit,
  thruput_erc20_permit_if,
  spec as ERC20PermitSpec,
} from "./erc20_permit.js";
