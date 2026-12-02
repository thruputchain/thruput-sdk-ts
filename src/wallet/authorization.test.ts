import {
  authTokenPayload,
  contractAddress,
  contractEntrypointID,
  gasAmount,
  NATIVE_TOKEN_ADDRESS,
  type AuthTokenNode,
} from "@thruputchain/protocol";
import { describe, expect, it } from "vitest";
import { describeDefaultWalletRequests } from "../actions/public/decodeWalletRequests.js";
import {
  ContractTypeKind,
  createContractCodecContext,
  defineContractMethod,
  mintToken,
  returnedToken,
  signedToken,
  type ContractType,
  type SignedToken,
} from "../contract/index.js";
import { ERC20Permit } from "../contracts/erc20_permit.js";
import { SignedOp } from "../contracts/signed_op.js";
import { fixedBytes } from "@thruputchain/xdr";
import { compileCallAuthorization } from "./authorization.js";
import {
  createDefaultWalletBatchInvocation,
  devWalletAdapter,
} from "./invocationAdapter.js";

const account = contractAddress(new Uint8Array(32).fill(1));
const target = contractAddress(new Uint8Array(32).fill(2));
const gasLimit = gasAmount(500_000n);
const uint: ContractType = { v: ContractTypeKind.U32 };
const tokenType = (payload: ContractType): ContractType => ({
  v: ContractTypeKind.SignedToken,
  signed_token_preimage: { preimage_type: payload },
});

const method = defineContractMethod<
  {
    a: SignedToken<readonly [bigint, SignedToken<bigint>]>;
    b: SignedToken<bigint>;
  },
  void,
  never
>({
  entrypoint: contractEntrypointID(new Uint8Array(8)),
  args: [
    {
      abiName: "a",
      publicName: "a",
      type: tokenType({
        v: ContractTypeKind.Tuple,
        tuple: [uint, tokenType(uint)],
      }),
    },
    { abiName: "b", publicName: "b", type: tokenType(uint) },
  ],
  returnType: { v: ContractTypeKind.Void },
  throws: [],
  codecs: createContractCodecContext([]),
});

function issue() {
  return SignedOp.v0_1.executeSignedOp.call({
    address: target,
    gasLimit,
    args: {
      op: { block_expiry_height: 100n, nonce: 1n, body: new Uint8Array() },
      signature: fixedBytes(new Uint8Array(64), 64),
    },
  });
}

function spend(grant: ReturnType<typeof returnedToken>) {
  return ERC20Permit.v0_1.transferFromSigned.call({
    address: NATIVE_TOKEN_ADDRESS,
    gasLimit,
    args: { grant, receiver: target, amount: 1n },
  });
}

describe("wallet call authorization", () => {
  it("encodes nested grants and forwards argument positions in ABI order", () => {
    const consumer = target.slice() as typeof target;
    const args = {
      b: mintToken(target, 6n),
      a: mintToken(consumer, [7n, mintToken(account, 9n)] as const),
    };
    const call = method.call({ address: target, gasLimit, args });
    consumer.fill(8);
    expect(call.invocation.calldata).toEqual(
      method.invocation(target, gasLimit, {
        a: signedToken(),
        b: signedToken(),
      }).calldata,
    );
    const authorization = compileCallAuthorization([call])!;
    const root = createDefaultWalletBatchInvocation(account, {
      invocations: [call.invocation],
      gasLimit,
      authorization,
    });
    expect(describeDefaultWalletRequests(root)).toMatchObject({
      mints: [
        {
          kind: "decoded",
          node: {
            consumer_address: target,
            payload: Uint8Array.of(7),
            child_nodes: [
              {
                consumer_address: account,
                payload: Uint8Array.of(9),
                child_nodes: [],
              },
            ],
          },
        },
        {
          kind: "decoded",
          node: {
            consumer_address: target,
            payload: Uint8Array.of(6),
            child_nodes: [],
          },
        },
      ],
      calls: [
        {
          tokens: [
            { case: "Minted", value: [0n] },
            { case: "Minted", value: [1n] },
          ],
        },
      ],
    });
  });

  it("resolves the actual producer position and rejects missing and reused outputs", () => {
    const producer = issue();
    const unrelated = issue();
    const redeem = spend(returnedToken(producer));
    const invocations = [unrelated, producer, redeem];
    expect(compileCallAuthorization(invocations)).toEqual({
      mints: [],
      tokens: [[], [], [{ case: "Returned", value: { call: 1n, index: 0n } }]],
    });
    expect(() => compileCallAuthorization([redeem, producer])).toThrow(
      "earlier call",
    );
    expect(() =>
      compileCallAuthorization([producer, producer, redeem]),
    ).toThrow("earlier call");
    expect(() =>
      compileCallAuthorization([producer, spend(returnedToken(producer, 1))]),
    ).toThrow("no token output");
    const authorization = compileCallAuthorization([producer, redeem, redeem])!;
    expect(() =>
      createDefaultWalletBatchInvocation(account, {
        invocations: [
          producer.invocation,
          redeem.invocation,
          redeem.invocation,
        ],
        gasLimit,
        authorization,
      }),
    ).toThrow("only be forwarded once");
  });

  it("rejects bad mint indices, future references, unsupported adapters and oversized trees", () => {
    const invocation = issue().invocation;
    const leaf: AuthTokenNode = {
      consumer_address: target,
      payload: authTokenPayload(new Uint8Array()),
      child_nodes: [],
    };
    const nested = (depth: number): AuthTokenNode =>
      depth === 0 ? leaf : { ...leaf, child_nodes: [nested(depth - 1)] };
    const build = (
      authorization: Parameters<
        typeof createDefaultWalletBatchInvocation
      >[1]["authorization"],
    ) =>
      createDefaultWalletBatchInvocation(account, {
        invocations: [invocation],
        gasLimit,
        authorization,
      });
    expect(() =>
      build({ mints: [], tokens: [[{ case: "Minted", value: [0n] }]] }),
    ).toThrow("Invalid DefaultWallet token reference");
    expect(() =>
      build({
        mints: [],
        tokens: [[{ case: "Returned", value: { call: 0n, index: 0n } }]],
      }),
    ).toThrow("Invalid DefaultWallet token reference");
    expect(() => build({ mints: [nested(4)], tokens: [[]] })).toThrow(
      "levels deep",
    );
    expect(() =>
      devWalletAdapter.createRootInvocation(account, {
        invocation,
        gasLimit,
        authorization: { mints: [], tokens: [] },
      }),
    ).toThrow("does not support token authorization");
  });
});
