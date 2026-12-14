import { sha256 } from "@noble/hashes/sha2.js";
import type { ContractAddress } from "@thruputchain/protocol";
import { fixedBytes } from "../contract/index.js";
import { InterfaceDiscovery, Token, TokenMetadata } from "./token.js";

/** Standard token operations share the underlying interfaces' entrypoints. */
export const StandardToken = {
  ...Token.v0_1,
  ...TokenMetadata.v0_1,

  /** Ask for both required interfaces in a single read-only call. */
  discoveryRequest(address: ContractAddress) {
    const interfaceIds = ["Token", "TokenMetadata"].map((name) =>
      fixedBytes(
        sha256(
          new TextEncoder().encode(`thruput-interface::${name}::0.1`),
        ).slice(0, 8),
        8,
      ),
    );
    return InterfaceDiscovery.v0_1.supportsInterfaces.viewRequest({
      address,
      args: { interfaceIds },
    });
  },

  /** Check the ordered response to discoveryRequest. */
  isSupported(answer: readonly boolean[]): boolean {
    return answer.length === 2 && answer[0] === true && answer[1] === true;
  },
};
