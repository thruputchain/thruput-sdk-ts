import { contractAddress, CxsWriter, gasAmount } from "@thruputchain/protocol";
import { expect, it } from "vitest";
import { fixedBytes } from "../contract/index.js";
import {
  decodeERC20Event,
  decodeTokenEvent,
  ERC20,
  InterfaceDiscovery,
  Nft,
  Token,
  TokenPermit,
} from "./index.js";

const address = contractAddress(new Uint8Array(32).fill(1));
const receiver = contractAddress(new Uint8Array(32).fill(2));

it("sends the same transfer arguments to distinct published entrypoints", () => {
  const gas = gasAmount(100_000n);
  const args = { receiver, amount: 123n };
  const legacy = ERC20.v0_1.transfer.invocation(address, gas, args);
  const token = Token.v0_1.transfer.invocation(address, gas, args);
  expect(Buffer.from(legacy.entrypoint).toString("hex")).toBe(
    "63285b3523f9dc3f",
  );
  expect(Buffer.from(token.entrypoint).toString("hex")).toBe(
    "0d6f079f53749760",
  );
  expect(token.calldata).toEqual(legacy.calldata);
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
