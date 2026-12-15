import { sha256 } from "@noble/hashes/sha2.js";
import type { ContractAddress } from "@thruputchain/protocol";
import { fixedBytes } from "../contract/index.js";
import { InterfaceDiscovery } from "./token.js";

/** Query the selected v0.1 token interfaces. Answers follow the request order. */
export function tokenDiscoveryRequest(
  address: ContractAddress,
  interfaces: readonly (
    | "Token"
    | "TokenMetadata"
    | "TokenMint"
    | "TokenBurn"
    | "TokenPermit"
    | "TokenAllowanceExpiry"
    | "TokenAdmin"
    | "TokenAuthorization"
    | "TokenClawback"
    | "TokenPausable"
  )[],
) {
  const interfaceIds = interfaces.map((name) =>
    fixedBytes(
      sha256(new TextEncoder().encode(`thruput-interface::${name}::0.1`)).slice(
        0,
        8,
      ),
      8,
    ),
  );
  return InterfaceDiscovery.v0_1.supportsInterfaces.viewRequest({
    address,
    args: { interfaceIds },
  });
}
