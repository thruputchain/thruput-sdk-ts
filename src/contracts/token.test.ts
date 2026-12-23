import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { codec } from "@thruputchain/contract-spec";
import {
  contractAddress,
  CxsWriter,
  deserialize,
  gasAmount,
} from "@thruputchain/protocol";
import { toHex } from "@thruputchain/protocol/utils";
import { expect, it } from "vitest";
import { fixedBytes } from "../contract/index.js";
import {
  decodeERC20Event,
  decodeTokenEvent,
  ERC20,
  InterfaceDiscovery,
  InterfaceDiscoverySpec,
  Nft,
  NftMetadata,
  NftReceiver,
  NftSpec,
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
  TokenPermit,
  TokenPermitSpec,
  TokenSpec,
} from "./index.js";

const address = contractAddress(new Uint8Array(32).fill(1));
const receiver = contractAddress(new Uint8Array(32).fill(2));

it.each([
  ["token", TokenSpec],
  ["token_permit", TokenPermitSpec],
  ["nft", NftSpec],
  ["interface_discovery", InterfaceDiscoverySpec],
] as const)("embeds the pinned %s spec", (name, spec) => {
  const path = new URL(
    `../../specs/contracts/${name}.spec.xdr`,
    import.meta.url,
  );
  expect(spec).toEqual(
    deserialize(new Uint8Array(readFileSync(path)), codec.ContractSpec),
  );
});

it("matches every standard method to its published v0.1 entrypoint", () => {
  const bindings = {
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
    TokenPermit,
    Nft,
    NftMetadata,
    NftReceiver,
    InterfaceDiscovery,
  };
  const actual: Record<string, string> = {};
  for (const [root, binding] of Object.entries(bindings)) {
    for (const [name, method] of Object.entries(binding.v0_1)) {
      actual[`${root}.${name}`] = toHex(method.entrypoint);
    }
  }
  const expected: Record<string, string> = {};
  for (const spec of [
    TokenSpec,
    TokenPermitSpec,
    NftSpec,
    InterfaceDiscoverySpec,
  ]) {
    for (const iface of spec.interfaces) {
      const root = iface.name.replace(/^Thruput/, "");
      for (const method of iface.methods) {
        const name = method.name.replace(/_([a-z])/g, (_, letter: string) =>
          letter.toUpperCase(),
        );
        expected[`${root}.${name}`] = createHash("sha256")
          .update(`${iface.name}::0.1::${method.name}`)
          .digest("hex")
          .slice(0, 16);
      }
    }
  }
  expect(actual).toEqual(expected);
});

it("sends the same transfer arguments to distinct published entrypoints", () => {
  const gas = gasAmount(100_000n);
  const args = { receiver, amount: 123n };
  const erc20 = ERC20.v0_1.transfer.invocation(address, gas, args);
  const token = Token.v0_1.transfer.invocation(address, gas, args);
  expect(Buffer.from(erc20.entrypoint).toString("hex")).toBe(
    "63285b3523f9dc3f",
  );
  expect(Buffer.from(token.entrypoint).toString("hex")).toBe(
    "0d6f079f53749760",
  );
  expect(token.calldata).toEqual(erc20.calldata);
  expect(Token.v0_1.transfer.decodeArgs(token.calldata)).toEqual(args);
});

it("decodes a Token transfer without matching the ERC20 event", () => {
  const data = new CxsWriter();
  data.writeInt128(123n);
  const event = {
    topics: [
      Uint8Array.from(
        Buffer.from(
          "a573b6e2ba82b03cbaa55f90736c34750bb227fd48e0380418fae66bb8830945",
          "hex",
        ),
      ),
      address,
      receiver,
    ],
    data: data.finish(),
  };
  expect(decodeTokenEvent(event)).toEqual({
    name: "TransferEvent",
    topics: { from: address, to: receiver },
    fields: { amount: 123n },
  });
  expect(decodeERC20Event(event)).toBeNull();
});

it("uses the wire interface names for discovery, permits and NFTs", () => {
  expect(InterfaceDiscovery.v0_1.supportsInterfaces.name).toBe(
    "ThruputInterfaceDiscovery.supportsInterfaces",
  );
  expect(TokenPermit.v0_1.transferFromSigned.name).toBe(
    "ThruputTokenPermit.transferFromSigned",
  );
  const tokenId = fixedBytes(new Uint8Array(32).fill(3), 32);
  const invocation = Nft.v0_1.ownerOf.invocation(address, gasAmount(100_000n), {
    tokenId,
  });
  expect(Buffer.from(invocation.entrypoint).toString("hex")).toBe(
    "dd26aabf6f3f1ea7",
  );
  expect(Nft.v0_1.ownerOf.decodeArgs(invocation.calldata)).toEqual({ tokenId });
});
