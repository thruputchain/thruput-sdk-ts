import { describe, expect, it } from "vitest";
import {
  contractAddress,
  gasAmount,
  blockHeight,
  AuthClaimType,
  bitMap,
  weight,
  sha256Hash,
  networkHash,
  CxsWriter,
} from "@thruputchain/protocol";
import { hashTransaction } from "../derivation/transactionHash.js";
import { Ed25519Signer } from "../signers/ed25519.js";
import { createTransaction } from "../transaction/build.js";
import { signTransaction } from "../transaction/sign.js";
import { decodeCalldata } from "../contract/encode.js";
import { buildNamedCodecs } from "../contract/codegen.js";
import { Token, TokenMetadata, spec } from "./token.js";
import { StandardToken, decodeTokenEvent, thruput_token_if } from "./index.js";

const {
  AllowanceChangeEvent: TokenAllowanceChangeEvent,
  AllowanceDeleteEvent: TokenAllowanceDeleteEvent,
  MintEvent: TokenMintEvent,
  TransferEvent: TokenTransferEvent,
} = thruput_token_if.v0_1.events;

const namedCodecs = buildNamedCodecs(spec.type_defs);

const testNetworkHash = networkHash(sha256Hash(new Uint8Array(32).fill(0x5a)));

describe("generated Token events", () => {
  const token = contractAddress(new Uint8Array(32).fill(0x11));
  const account = contractAddress(new Uint8Array(32).fill(0x22));
  const other = contractAddress(new Uint8Array(32).fill(0x33));

  // Signatures and wire layouts from thruput-token-if 0.1.84, independent
  // of the generated descriptors so a stale binding cannot bless itself.
  const cases = [
    {
      name: "AllowanceChangeEvent",
      descriptor: TokenAllowanceChangeEvent,
      signature:
        "5d80d347d1afc1f9992a8f9f06db6d91398b58de1a7997341f381e9a138963ee",
      topics: [account, other],
      decodedTopics: { owner: account, spender: other },
      fields: { difference: -1000n },
      value: -1000n,
    },
    {
      name: "AllowanceDeleteEvent",
      descriptor: TokenAllowanceDeleteEvent,
      signature:
        "ce118d1a30f3a189d2a0e316ca49d855cc9b1dc0484465b2720b60e3cc007fac",
      topics: [account, other],
      decodedTopics: { owner: account, spender: other },
      fields: { removed: 1000n },
      value: 1000n,
    },
    {
      name: "MintEvent",
      descriptor: TokenMintEvent,
      signature:
        "91a7e6523035d36461152a35f3cb28799199d2832101e7769e521c3895fb1fed",
      topics: [account],
      decodedTopics: { to: account },
      fields: { amount: 1000n },
      value: 1000n,
    },
    {
      name: "TransferEvent",
      descriptor: TokenTransferEvent,
      signature:
        "a573b6e2ba82b03cbaa55f90736c34750bb227fd48e0380418fae66bb8830945",
      topics: [account, other],
      decodedTopics: { from: account, to: other },
      fields: { amount: 1000n },
      value: 1000n,
    },
  ];

  it.each(cases)("decodes and extracts $name", (testCase) => {
    const writer = new CxsWriter();
    writer.writeInt128(testCase.value);
    const event = {
      address: token,
      topics: [
        Uint8Array.from(Buffer.from(testCase.signature, "hex")),
        ...testCase.topics,
      ],
      data: writer.finish(),
    };
    const decoded = {
      name: testCase.name,
      topics: testCase.decodedTopics,
      fields: testCase.fields,
    };

    expect(testCase.descriptor.signature).toEqual(event.topics[0]);
    expect(testCase.descriptor.decode(event)).toEqual(decoded);
    expect(decodeTokenEvent(event)).toEqual(decoded);
    expect(
      testCase.descriptor.allFromReceipt(
        {
          events: [
            { ...event, address: other },
            { ...event, topics: [new Uint8Array(32)] },
            event,
          ],
        },
        { address: token },
      ),
    ).toEqual([{ ...decoded, address: token }]);
    expect(() =>
      testCase.descriptor.decode({ ...event, data: new Uint8Array() }),
    ).toThrow();
  });

  it("builds named mint and allowance-delete topic filters", () => {
    expect(
      TokenMintEvent.filter({
        addresses: [token],
        topics: { to: account },
      }),
    ).toEqual({
      addresses: [token],
      topics: { topic0: [TokenMintEvent.signature], topic1: [account] },
    });
    expect(
      TokenAllowanceDeleteEvent.filter({
        addresses: [token],
        topics: { owner: { oneOf: [account, other] } },
      }),
    ).toEqual({
      addresses: [token],
      topics: {
        topic0: [TokenAllowanceDeleteEvent.signature],
        topic1: [account, other],
      },
    });
  });

  it("returns null for unrelated event signatures", () => {
    expect(
      decodeTokenEvent({
        topics: [new Uint8Array(32)],
        data: new Uint8Array(),
      }),
    ).toBeNull();
  });
});

describe("generated Token contract bindings", () => {
  it("transfer() builds a valid invocation", () => {
    const token = contractAddress(new Uint8Array(32).fill(0x11));
    const recipient = contractAddress(new Uint8Array(32).fill(0x22));

    const invocation = Token.v0_1.transfer.invocation(
      token,
      gasAmount(1_000_000n),
      {
        receiver: recipient,
        amount: 500n,
      },
    );

    expect(invocation.invoked_address).toEqual(token);
    expect(invocation.gas_limit).toBe(1_000_000n);
    expect(invocation.entrypoint.length).toBe(8);

    const decoded = decodeCalldata(
      spec,
      "Token",
      "transfer",
      invocation.calldata,
      namedCodecs,
    );
    expect(decoded.receiver).toEqual(recipient);
    expect(decoded.amount).toBe(500n);
  });

  it("getBalance() builds a zero-arg invocation", () => {
    const token = contractAddress(new Uint8Array(32).fill(0x11));
    const invocation = Token.v0_1.getBalance.invocation(
      token,
      gasAmount(500_000n),
    );

    expect(invocation.invoked_address).toEqual(token);
    expect(invocation.calldata.length).toBe(0);
  });

  it("metadata symbol() builds a zero-arg invocation", () => {
    const token = contractAddress(new Uint8Array(32).fill(0x11));
    const invocation = TokenMetadata.v0_1.symbol.invocation(
      token,
      gasAmount(500_000n),
    );

    expect(invocation.invoked_address).toEqual(token);
    expect(invocation.calldata.length).toBe(0);
  });

  it("composes into a full signed transaction", async () => {
    const secretKey = new Uint8Array(32);
    secretKey[0] = 0xab;
    const signer = new Ed25519Signer(secretKey);

    const token = contractAddress(new Uint8Array(32).fill(0x11));
    const recipient = contractAddress(new Uint8Array(32).fill(0x22));

    const invocation = Token.v0_1.transfer.invocation(
      token,
      gasAmount(1_000_000n),
      {
        receiver: recipient,
        amount: 100n,
      },
    );

    const tx = createTransaction({
      invocation,
      uniquifier: { block_expiry_height: blockHeight(500n), nonce: 1n },
      contracts_to_deploy: [],
      auth_claim: {
        claim_type: AuthClaimType.kSourceAddressAuthData,
        source_address_claim: {
          allowed_keys: bitMap(0xffffffffn),
          required_weight: weight(1n),
        },
      },
    });

    const signed = await signTransaction(
      tx,
      [{ signer, publicKeyId: 0n }],
      testNetworkHash,
    );
    const hash = hashTransaction(signed.tx);
    expect(hash.length).toBe(32);
  });
});

describe("standard token discovery", () => {
  it("encodes the native discovery entrypoint and ordered interface IDs", () => {
    const address = contractAddress(new Uint8Array(32).fill(0x11));
    const { request } = StandardToken.discoveryRequest(address);
    // The node's generated supports_interfaces entrypoint, followed by
    // the Rust SDK's Token and TokenMetadata interface IDs in CXS order.
    expect(Buffer.from(request.entrypoint).toString("hex")).toBe(
      "be365017a29548c0",
    );
    expect(Buffer.from(request.calldata).toString("hex")).toBe(
      "02" + "27256e2d4fabc7b8" + "4980d0228ef6f367",
    );
  });

  it("requires the core and metadata, regardless of optional extensions", () => {
    expect(StandardToken.isSupported([true, true])).toBe(true);
    expect(StandardToken.isSupported([true, false])).toBe(false);
    expect(StandardToken.isSupported([false, true])).toBe(false);
    expect(StandardToken.isSupported([true])).toBe(false);
    expect(StandardToken.transfer).toBe(Token.v0_1.transfer);
    expect(StandardToken.decimals).toBe(TokenMetadata.v0_1.decimals);
    expect(StandardToken).not.toHaveProperty("mint");
    expect(StandardToken).not.toHaveProperty("initialize");
  });
});
