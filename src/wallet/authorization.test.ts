import {
  authTokenPayload,
  contractAddress,
  contractEntrypointID,
  gasAmount,
  NATIVE_TOKEN_ADDRESS,
  type AuthTokenNode,
} from "@thruputchain/protocol";
import {
  contractSpecString,
  ContractTypeDefKind,
} from "@thruputchain/contract-spec";
import { describe, expect, it } from "vitest";
import { describeDefaultWalletRequests } from "../actions/public/decodeWalletRequests.js";
import {
  ContractTypeKind,
  createContractCodecContext,
  defineContractMethod,
  mintToken,
  mintTokenFromNode,
  returnedToken,
  signedToken,
  type AnyOf,
  type AuthorizedCallArgs,
  type ContractMethod,
  type ContractType,
  type ContractTypeDef,
  type FixedArray,
  type SignedToken,
  type TokenReference,
} from "../contract/index.js";
import {
  ERC20Permit,
  thruput_erc20_permit_if,
} from "../contracts/erc20_permit.js";
import type { recursive_type } from "../contracts/recursive_type.js";
import { SignedOp } from "../contracts/signed_op.js";
import { fixedBytes } from "@thruputchain/xdr";
import {
  compileCallAuthorization,
  type WalletTokenRef,
} from "./authorization.js";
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
  signed_token_payload: payload,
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
  return SignedOp.v0_2.executeSignedOp.call({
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
    // Keys out of ABI order: the grants follow the ABI, not the object.
    const call = method.call({
      address: target,
      gasLimit,
      args: {
        b: mintToken(target, 6n),
        a: mintToken(consumer, [7n, mintToken(account, 9n)]),
      },
    });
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

  it("rejects placeholders and returned tokens inside a grant", () => {
    expect(() =>
      method.call({
        address: target,
        gasLimit,
        // @ts-expect-error A placeholder is not a grant.
        args: { a: signedToken(), b: mintToken(target, 6n) },
      }),
    ).toThrow("require a mint or a returned-token reference");
    const producer = issue();
    expect(() =>
      method.call({
        address: target,
        gasLimit,
        args: {
          // @ts-expect-error A grant cannot contain a returned token.
          a: mintToken(target, [7n, returnedToken(producer)] as const),
          b: mintToken(target, 6n),
        },
      }),
    ).toThrow("accepts only mint descriptors");
  });

  it("rejects a returned token whose payload is another spec type", () => {
    // TypeScript sees both payloads as `{ amount: bigint; fee: bigint }`, but
    // the two specs list the fields in opposite orders, so they encode apart.
    type Fee = { amount: bigint; fee: bigint };
    const fee = (crate: string, fields: readonly string[]) => {
      const name = {
        crate_name: contractSpecString(crate),
        major: contractSpecString("0.1"),
        module_path: contractSpecString(crate),
        declared: contractSpecString("Fee"),
      };
      const def: ContractTypeDef = {
        v: ContractTypeDefKind.TypeDefStruct,
        struct_def: {
          name,
          type_params: [],
          fields: fields.map((field) => ({
            name: contractSpecString(field),
            ty: { v: ContractTypeKind.U64 },
          })),
        },
      };
      return {
        def,
        token: tokenType({
          v: ContractTypeKind.Named,
          named: { name: name, args: [] },
        }),
      };
    };
    const producerFee = fee("producer", ["amount", "fee"]);
    const consumerFee = fee("consumer", ["fee", "amount"]);
    const producer = (payload: typeof producerFee) =>
      defineContractMethod<void, SignedToken<Fee>, never>({
        entrypoint: contractEntrypointID(new Uint8Array(8)),
        args: [],
        returnType: payload.token,
        throws: [],
        codecs: createContractCodecContext([payload.def]),
      });
    const consumer = defineContractMethod<
      { grant: SignedToken<Fee> },
      void,
      never
    >({
      entrypoint: contractEntrypointID(new Uint8Array(8).fill(1)),
      args: [
        { abiName: "grant", publicName: "grant", type: consumerFee.token },
      ],
      returnType: { v: ContractTypeKind.Void },
      throws: [],
      codecs: createContractCodecContext([consumerFee.def]),
    });
    const issue = (payload: typeof producerFee) =>
      producer(payload).call({ address: target, gasLimit });
    const redeem = (
      grant: AuthorizedCallArgs<{ grant: SignedToken<Fee> }>["grant"],
    ) => consumer.call({ address: target, gasLimit, args: { grant } });

    expect(() => redeem(returnedToken(issue(producerFee)))).toThrow(
      "The returned token's payload type differs from the payload type this argument takes",
    );
    expect(
      redeem(returnedToken(issue(consumerFee))).authorization,
    ).toHaveLength(1);
    // A reference by position leaves the check to the contract.
    expect(
      redeem(returnedToken(issue(producerFee), 0)).authorization,
    ).toHaveLength(1);
  });

  it("narrows a token of one of several payload types to the one an argument takes", () => {
    const grantType = (declared: string): ContractType => ({
      v: ContractTypeKind.Named,
      named: {
        name: {
          crate_name: contractSpecString("thruput-erc20-permit-if"),
          major: contractSpecString("0.1"),
          module_path: contractSpecString("thruput_erc20_permit_if"),
          declared: contractSpecString(declared),
        },
        args: [],
      },
    });
    // A permit wallet's execute_signed_op mints one of two grant types.
    const issuer = defineContractMethod<
      void,
      SignedToken<
        AnyOf<{ DeleteAllowanceGrant: DeleteGrant; PermitGrant: PermitGrant }>
      >,
      never
    >({
      entrypoint: contractEntrypointID(new Uint8Array(8)),
      args: [],
      returnType: tokenType({
        v: ContractTypeKind.AnyOf,
        any_of: [grantType("DeleteAllowanceGrant"), grantType("PermitGrant")],
      }),
      throws: [],
      codecs: createContractCodecContext([]),
    });
    const issued = issuer.call({ address: target, gasLimit });
    const transfer = (
      grant: AuthorizedCallArgs<{ grant: SignedToken<PermitGrant> }>["grant"],
    ) =>
      ERC20Permit.v0_1.transferFromSigned.call({
        address: NATIVE_TOKEN_ADDRESS,
        gasLimit,
        args: { grant, receiver: target, amount: 1n },
      });

    expect(
      transfer(returnedToken(issued).as("PermitGrant")).authorization,
    ).toHaveLength(1);
    // Narrowed to the other member, or not narrowed, the type differs.
    const deleteGrant = returnedToken(issued).as("DeleteAllowanceGrant");
    expect(() => transfer(deleteGrant as never)).toThrow(
      "The returned token's payload type differs from the payload type this argument takes",
    );
    expect(() => transfer(returnedToken(issued) as never)).toThrow(
      "payload type differs",
    );
    expect(() => returnedToken(issued).as("Missing" as never)).toThrow(
      'no member named "Missing"',
    );
  });

  it("mints one grant for each position that holds a descriptor", () => {
    // Built before the call, so it names its payload type.
    const grant = mintToken<bigint>(target, 6n);
    const first = method.call({
      address: target,
      gasLimit,
      args: {
        a: mintToken(target, [7n, mintToken(account, 9n)]),
        b: grant,
      },
    });
    const second = method.call({
      address: target,
      gasLimit,
      args: {
        a: mintToken(target, [8n, mintToken(account, 9n)]),
        b: grant,
      },
    });
    expect(compileCallAuthorization([first, second])).toMatchObject({
      mints: [
        { payload: Uint8Array.of(7) },
        { payload: Uint8Array.of(6) },
        { payload: Uint8Array.of(8) },
        { payload: Uint8Array.of(6) },
      ],
      tokens: [
        [
          { case: "Minted", value: [0n] },
          { case: "Minted", value: [1n] },
        ],
        [
          { case: "Minted", value: [2n] },
          { case: "Minted", value: [3n] },
        ],
      ],
    });
  });

  it("accepts only an encoded node where the spec declares no payload type", () => {
    const opaque = defineContractMethod<{ grant: SignedToken }, void, never>({
      entrypoint: contractEntrypointID(new Uint8Array(8)),
      args: [
        {
          abiName: "grant",
          publicName: "grant",
          type: {
            v: ContractTypeKind.SignedToken,
            signed_token_payload: { v: ContractTypeKind.Opaque },
          },
        },
      ],
      returnType: { v: ContractTypeKind.Void },
      throws: [],
      codecs: createContractCodecContext([]),
    });
    expect(() =>
      opaque.call({
        address: target,
        gasLimit,
        // @ts-expect-error An opaque payload has no type to encode.
        args: { grant: mintToken(target, 1n) },
      }),
    ).toThrow("mintTokenFromNode");
    const node: AuthTokenNode = {
      consumer_address: target,
      payload: authTokenPayload(Uint8Array.of(5)),
      child_nodes: [],
    };
    const call = opaque.call({
      address: target,
      gasLimit,
      args: { grant: mintTokenFromNode(node) },
    });
    node.payload.fill(0);
    expect(call.authorization).toEqual([
      {
        kind: "encodedMintedToken",
        node: { ...node, payload: Uint8Array.of(5) },
      },
    ]);
  });

  it("rejects bad mint indices, future references and unsupported adapters", () => {
    const invocation = issue().invocation;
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
    expect(() =>
      devWalletAdapter.createRootInvocation(account, {
        invocation,
        gasLimit,
        authorization: { mints: [], tokens: [] },
      }),
    ).toThrow("does not support token authorization");
  });

  it("accepts each wire limit and rejects one past it, and leaves depth to the chain", () => {
    const invocation = issue().invocation;
    const leaf = (): AuthTokenNode => ({
      consumer_address: target,
      payload: authTokenPayload(new Uint8Array()),
      child_nodes: [],
    });
    const nested = (depth: number): AuthTokenNode =>
      depth === 1 ? leaf() : { ...leaf(), child_nodes: [nested(depth - 1)] };
    const wide = (children: number): AuthTokenNode => ({
      ...leaf(),
      child_nodes: Array.from({ length: children }, leaf),
    });
    const build = (
      mints: AuthTokenNode[],
      tokens: WalletTokenRef[][] = [[], []],
    ) =>
      createDefaultWalletBatchInvocation(account, {
        invocations: [invocation, invocation],
        gasLimit,
        authorization: { mints, tokens },
      });
    // Distinct outputs of the first call, so a list can exceed the mint limit.
    const returned = (count: number): WalletTokenRef[] =>
      Array.from({ length: count }, (_, index) => ({
        case: "Returned",
        value: { call: 0n, index: BigInt(index) },
      }));
    const cases: [string, () => unknown, () => unknown, string][] = [
      [
        "mints",
        () => build(Array.from({ length: 16 }, leaf)),
        () => build(Array.from({ length: 17 }, leaf)),
        "at most 16 mints",
      ],
      [
        "tokens per call",
        () => build([], [[], returned(64)]),
        () => build([], [[], returned(65)]),
        "at most 64 tokens per call",
      ],
      [
        "children",
        () => build([wide(4)]),
        () => build([wide(5)]),
        "at most 4 children",
      ],
    ];
    for (const [limit, largest, tooLarge, message] of cases) {
      expect(largest, limit).not.toThrow();
      expect(tooLarge, limit).toThrow(message);
    }
    // A chain sets its own depth limit, which the runtime checks.
    expect(() => build([nested(5)])).not.toThrow();
  });
});

type PermitGrant = thruput_erc20_permit_if.v0_1.PermitGrant;
type DeleteGrant = thruput_erc20_permit_if.v0_1.DeleteAllowanceGrant;
declare const issueGrant: ContractMethod<
  void,
  SignedToken<
    AnyOf<{ DeleteAllowanceGrant: DeleteGrant; PermitGrant: PermitGrant }>
  >,
  never
>;
type Request =
  | { case: "Pay"; value: [bigint] }
  | { case: "Note"; value: [string] };

// Methods that exist only for the type checks below.
declare const issuePermit: ContractMethod<
  void,
  SignedToken<PermitGrant>,
  never
>;
declare const consumeRequest: ContractMethod<
  { grant: SignedToken<Request> },
  void,
  never
>;
declare const consumeOpaque: ContractMethod<
  { grant: SignedToken },
  void,
  never
>;
type NestedGrant = { child: SignedToken<bigint> };
declare const consumeNested: ContractMethod<
  { grant: SignedToken<NestedGrant> },
  void,
  never
>;

/**
 * Compile-time checks: `npm run typecheck` fails if one breaks. The function
 * never runs, because the methods above are type declarations only.
 */
export function authorizationTypeChecks() {
  const options = { address: target, gasLimit };
  const permit = issuePermit.call(options);
  const spend = (
    grant: AuthorizedCallArgs<{ grant: SignedToken<PermitGrant> }>["grant"],
  ) =>
    ERC20Permit.v0_1.transferFromSigned.call({
      ...options,
      args: { grant, receiver: target, amount: 1n },
    });

  // A returned token of a known type fits only that exact type.
  spend(returnedToken(permit));
  ERC20Permit.v0_1.deleteAllowanceSigned.call({
    ...options,
    // @ts-expect-error A PermitGrant token is not a DeleteAllowanceGrant.
    args: { grant: returnedToken(permit) },
  });
  // A token of one of several types fits only once narrowed to the member
  // the argument takes.
  const grant = issueGrant.call(options);
  spend(returnedToken(grant).as("PermitGrant"));
  // @ts-expect-error A token not yet narrowed is not a PermitGrant.
  spend(returnedToken(grant));
  // @ts-expect-error The token's payload types name no such member.
  returnedToken(grant).as("Missing");
  // Unchecked references fit any position: an opaque producer, or an index.
  const issued = SignedOp.v0_2.executeSignedOp.call({
    ...options,
    args: {
      op: { block_expiry_height: 1n, nonce: 1n, body: new Uint8Array() },
      signature: fixedBytes(new Uint8Array(64), 64),
    },
  });
  spend(returnedToken(issued));
  spend(returnedToken(permit, 0));
  // @ts-expect-error An unchecked token has no payload types to narrow.
  returnedToken(permit, 0).as("PermitGrant");
  // An opaque position accepts any returned token.
  consumeOpaque.call({ ...options, args: { grant: returnedToken(permit) } });
  // A reference whose type was discarded fits only an opaque argument.
  const reference: TokenReference = returnedToken(permit);
  consumeOpaque.call({ ...options, args: { grant: reference } });
  // @ts-expect-error A plain TokenReference has lost its payload type.
  spend(reference);

  // A minted payload is checked against the argument's type.
  spend(mintToken(target, { spender: target, amount: 1n }));
  ERC20Permit.v0_1.deleteAllowanceSigned.call({
    ...options,
    // @ts-expect-error `amount` is not part of a DeleteAllowanceGrant.
    args: { grant: mintToken(target, { spender: target, amount: 1n }) },
  });
  consumeRequest.call({
    ...options,
    args: { grant: mintToken(target, { case: "Note", value: ["hi"] }) },
  });
  // A grant built before the call names its payload type, and then fits only
  // an argument of exactly that type.
  const named = mintToken<PermitGrant>(target, { spender: target, amount: 1n });
  spend(named);
  ERC20Permit.v0_1.increaseAllowanceSigned.call({
    ...options,
    args: { grant: named },
  });
  ERC20Permit.v0_1.deleteAllowanceSigned.call({
    ...options,
    // @ts-expect-error A PermitGrant grant is not a DeleteAllowanceGrant.
    args: { grant: named },
  });
  // A named grant takes descriptors in its nested SignedToken fields.
  const nested = mintToken<NestedGrant>(target, {
    child: mintToken(target, 4n),
  });
  consumeNested.call({ ...options, args: { grant: nested } });
  const handBuilt = {
    kind: "mintedToken",
    consumer: target,
    payload: { spender: target, amount: 1n },
  } as const;
  // @ts-expect-error Only mintToken makes a typed grant.
  spend(handBuilt);
  const unnamed = mintToken(target, { spender: target, amount: 1n });
  // @ts-expect-error Without a position or a type, the payload is unknown.
  spend(unnamed);

  // Arrays keep their kind, with or without tokens.
  const fixed = (
    args: AuthorizedCallArgs<{ values: FixedArray<bigint, 2> }>,
  ) => {
    const length: 2 = args.values.length;
    return [length, args.values.map((value) => value + 1n)];
  };
  const fixedTokens = (
    args: AuthorizedCallArgs<FixedArray<SignedToken<bigint>, 2>>,
  ): 2 => args.length;
  const tuple = (
    args: AuthorizedCallArgs<readonly [bigint, SignedToken<bigint>]>,
  ): bigint => args[0];
  const vector = (args: AuthorizedCallArgs<bigint[]>): bigint[] => args;
  // A recursive spec type still maps.
  const tree = (
    args: AuthorizedCallArgs<recursive_type.v0_4.implementation.Tree>,
  ) => args.left?.right;
  return [fixed, fixedTokens, tuple, vector, tree];
}
