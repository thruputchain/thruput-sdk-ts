import { contractDecodeFailed } from "../contract/errors.js";
import { viewFailed } from "../contract/method.js";
import type {
  ContractViewOptions,
  ContractViewOutcome,
} from "../contract/method.js";
import { ERC20, thruput_erc20_if, spec as erc20Spec } from "./erc20.js";
import { spec as erc20Permit } from "./erc20_permit.js";
import { spec as discovery } from "./interface_discovery.js";
import { Token, thruput_token_if, spec as tokenSpec } from "./token.js";
import { spec as tokenPermit } from "./token_permit.js";

/** Native token interfaces with shipped specs. Custom token extensions are excluded. */
export function nativeTokenSpecs() {
  const names = new Set([
    "ERC20",
    "ERC20Permit",
    "ThruputToken",
    "ThruputTokenMint",
    "ThruputTokenPermit",
    "ThruputInterfaceDiscovery",
  ]);
  return [erc20Spec, erc20Permit, tokenSpec, tokenPermit, discovery].map(
    (spec) => ({
      ...spec,
      interfaces: spec.interfaces.filter((entry) => names.has(entry.name)),
    }),
  );
}

/** Retry a failed contract view or absent ERC20 metadata, never an unknown RPC outcome. */
export function needsTokenFallback(
  result: ContractViewOutcome<unknown, unknown>,
) {
  return (
    result.kind === "fault" ||
    result.kind === "abort" ||
    (result.kind === "return" && result.value === null)
  );
}

/** Read ERC20 first. Preserve its contract error if neither binding can read a balance. */
export async function readTokenBalance(
  options: ContractViewOptions<ERC20.v0_1.GetBalanceOfArgs>,
) {
  const erc20 = ERC20.v0_1.getBalanceOf;
  const token = Token.v0_1.getBalanceOf;
  const first = await erc20.viewOutcome(options);
  if (first.kind === "return") return first;
  if (needsTokenFallback(first)) {
    const second = await token.viewOutcome(options);
    if (second.kind === "return") return second;
    if (second.kind === "unsupported") throw viewFailed(token, second);
  }
  throw viewFailed(erc20, first);
}

const erc20 = thruput_erc20_if.v0_1.events.TransferEvent;
const token = thruput_token_if.v0_1.events.TransferEvent;

/** Query both transfer signatures on one cursor with getContractEvents. */
export const tokenTransferEvent: Pick<
  typeof thruput_erc20_if.v0_1.events.TransferEvent,
  "filter" | "decode"
> = {
  filter(input) {
    const filter = erc20.filter(input);
    return {
      ...filter,
      topics: { ...filter.topics, topic0: [erc20.signature, token.signature] },
    };
  },
  decode(event) {
    const decoded = erc20.decode(event) ?? token.decode(event);
    if (decoded && decoded.fields.amount < 0n)
      throw contractDecodeFailed("Negative token transfer amount");
    return decoded;
  },
};
