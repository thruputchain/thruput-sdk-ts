import { readFileSync } from "node:fs";
import { codec } from "@thruputchain/contract-spec";
import {
  contractAddress,
  CxsWriter,
  deserialize,
  gasAmount,
} from "@thruputchain/protocol";
import { fromHex, toHex } from "@thruputchain/protocol/utils";
import { expect, it } from "vitest";
import { fixedBytes } from "../contract/index.js";
import { deriveEntrypointID } from "../derivation/entrypointId.js";
import * as contracts from "./index.js";

const { ERC20, Token, Nft, decodeERC20Event, decodeTokenEvent } = contracts;
const address = contractAddress(new Uint8Array(32).fill(1));
const receiver = contractAddress(new Uint8Array(32).fill(2));

it.each([
  ["token", contracts.TokenSpec],
  ["token_permit", contracts.TokenPermitSpec],
  ["nft", contracts.NftSpec],
  ["interface_discovery", contracts.InterfaceDiscoverySpec],
] as const)("matches the pinned %s spec and entrypoints", (name, spec) => {
  const path = new URL(
    `../../specs/contracts/${name}.spec.xdr`,
    import.meta.url,
  );
  const pinned = deserialize(
    new Uint8Array(readFileSync(path)),
    codec.ContractSpec,
  );
  expect(spec).toEqual(pinned);
  for (const iface of pinned.interfaces) {
    const root = iface.name.replace(/^Thruput/, "");
    for (const method of iface.methods) {
      const key = method.name.replace(/_([a-z])/g, (_, letter: string) =>
        letter.toUpperCase(),
      );
      expect(contracts).toHaveProperty(
        [root, "v0_1", key],
        expect.objectContaining({
          name: `${iface.name}.${key}`,
          entrypoint: deriveEntrypointID(iface.name, iface.vers, method.name),
        }),
      );
    }
  }
});

it("sends the same transfer arguments to distinct published entrypoints", () => {
  const gas = gasAmount(100_000n);
  const args = { receiver, amount: 123n };
  const erc20 = ERC20.v0_1.transfer.invocation(address, gas, args);
  const token = Token.v0_1.transfer.invocation(address, gas, args);
  expect(toHex(erc20.entrypoint)).toBe("63285b3523f9dc3f");
  expect(toHex(token.entrypoint)).toBe("0d6f079f53749760");
  expect(token.calldata).toEqual(erc20.calldata);
  expect(Token.v0_1.transfer.decodeArgs(token.calldata)).toEqual(args);
});

it("decodes a Token transfer without matching the ERC20 event", () => {
  const data = new CxsWriter();
  data.writeInt128(123n);
  const event = {
    topics: [
      fromHex(
        "a573b6e2ba82b03cbaa55f90736c34750bb227fd48e0380418fae66bb8830945",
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

it("encodes an NFT owner lookup with a fixed-size token ID", () => {
  const tokenId = fixedBytes(new Uint8Array(32).fill(3), 32);
  const invocation = Nft.v0_1.ownerOf.invocation(address, gasAmount(100_000n), {
    tokenId,
  });
  expect(toHex(invocation.entrypoint)).toBe("dd26aabf6f3f1ea7");
  expect(Nft.v0_1.ownerOf.decodeArgs(invocation.calldata)).toEqual({ tokenId });
});
