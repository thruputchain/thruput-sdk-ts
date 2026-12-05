import { describe, expect, it } from "vitest";
import { CxsWriter, Int32Codec } from "@thruputchain/protocol";
import type { FixedArray } from "@thruputchain/xdr";
import {
  contractSpecString,
  ContractTypeDefKind,
  ContractTypeKind,
  ContractUnionCaseKind,
  type ContractSpecId,
} from "@thruputchain/contract-spec";
import {
  createContractCodec,
  createContractCodecContext,
  resolveContextCodec,
  type ContractCodecContext,
} from "./codec.js";
import { resolveCodec } from "./encode.js";
import type { ContractType, ContractTypeDef } from "./spec.js";
import { specIdKey } from "./spec.js";

/** A spec id for a type declared at the root of a `fixture` crate. */
function specId(declared: string): ContractSpecId {
  return {
    crate_name: contractSpecString("fixture"),
    major: contractSpecString("0.1"),
    module_path: contractSpecString("fixture"),
    declared: contractSpecString(declared),
  };
}

const s = contractSpecString;

const signedTypes: ContractTypeDef[] = [
  {
    v: ContractTypeDefKind.TypeDefEnum,
    enum_def: {
      name: specId("SignedEnum"),
      variants: [
        { name: s("Negative"), value: -7n },
        { name: s("Positive"), value: 9n },
      ],
    },
  },
  {
    v: ContractTypeDefKind.TypeDefUnion,
    union_def: {
      name: specId("SignedUnion"),
      type_params: [],
      cases: [
        {
          name: s("Negative"),
          discriminant: -3n,
          case_type: {
            v: ContractUnionCaseKind.UnionCaseTuple,
            tuple: [{ v: ContractTypeKind.I32 }],
          },
        },
        {
          name: s("Positive"),
          discriminant: 4n,
          case_type: { v: ContractUnionCaseKind.UnionCaseVoid },
        },
      ],
    },
  },
];

describe("contract codecs", () => {
  it("round-trips values through a complete-input codec", () => {
    const context = createContractCodecContext([]);
    const codec = createContractCodec<bigint>(
      context,
      { v: ContractTypeKind.I64 },
      "signed amount",
    );

    expect(codec.decode(codec.encode(-123n))).toBe(-123n);
  });

  it("rejects trailing bytes with the requested label", () => {
    const codec = createContractCodec<bigint>(
      createContractCodecContext([]),
      { v: ContractTypeKind.I32 },
      "signed amount",
    );
    const encoded = codec.encode(-1n);
    const trailing = new Uint8Array(encoded.length + 1);
    trailing.set(encoded);

    expect(() => codec.decode(trailing)).toThrow(
      expect.objectContaining({ code: "contractDecodeFailed" }),
    );
    expect(() => codec.decode(trailing)).toThrow(
      /Failed to decode signed amount: 1 trailing bytes/,
    );
  });

  it("rejects malformed input as a contract decode error with its cause", () => {
    const codec = createContractCodec<bigint>(createContractCodecContext([]), {
      v: ContractTypeKind.I128,
    });

    try {
      codec.decode(new Uint8Array());
      throw new Error("expected decode to fail");
    } catch (error) {
      expect(error).toMatchObject({ code: "contractDecodeFailed" });
      expect((error as Error).cause).toBeInstanceOf(Error);
    }
  });

  it("rejects malformed UTF-8 strings", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
    });

    expect(() => codec.decode(Uint8Array.of(1, 0xff))).toThrow(
      expect.objectContaining({ code: "contractDecodeFailed" }),
    );
  });

  it("rejects unpaired UTF-16 surrogates before string encoding", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
    });

    expect(() => codec.encode("\ud800")).toThrow(
      "String contains an unpaired UTF-16 surrogate",
    );
    expect(codec.decode(codec.encode("Thruput \ud83e\udd94"))).toBe(
      "Thruput \ud83e\udd94",
    );
  });

  it("rejects forged codec contexts", () => {
    expect(() =>
      resolveContextCodec({} as ContractCodecContext, {
        v: ContractTypeKind.U32,
      }),
    ).toThrow("Invalid ContractCodecContext");
  });

  it("does not cache mutable public resolver inputs", () => {
    const type = { v: ContractTypeKind.U32 } as ContractType;
    const namedCodecs = {};
    const context = createContractCodecContext([]);

    const uint32 = resolveCodec(type, namedCodecs);
    const contextUint32 = resolveContextCodec(context, type);
    Object.assign(type, { v: ContractTypeKind.Bool });
    const bool = resolveCodec(type, namedCodecs);
    const contextBool = resolveContextCodec(context, type);

    expect(bool).not.toBe(uint32);
    expect(contextBool).not.toBe(contextUint32);
    const writer = new CxsWriter();
    contextBool.encode(writer, true);
    expect(writer.finish()).toEqual(Uint8Array.of(1));
  });

  it("snapshots named type definitions before caching them", () => {
    const fieldType: ContractType = { v: ContractTypeKind.U32 };
    const typeDefs: ContractTypeDef[] = [
      {
        v: ContractTypeDefKind.TypeDefStruct,
        struct_def: {
          name: specId("Value"),
          type_params: [],
          fields: [{ name: s("value"), ty: fieldType }],
        },
      },
    ];
    const context = createContractCodecContext(typeDefs);
    Object.assign(fieldType, { v: ContractTypeKind.Bool });
    const codec = createContractCodec<{ value: bigint }>(context, {
      v: ContractTypeKind.Named,
      named: { name: specId("Value"), args: [] },
    });

    expect(codec.decode(codec.encode({ value: 63n }))).toEqual({ value: 63n });
  });

  it.each([
    [
      "undefined integers",
      { v: ContractTypeKind.U32 },
      undefined,
      "U32 expected bigint",
    ],
    [
      "fractional numbers",
      { v: ContractTypeKind.U32 },
      1.5,
      "U32 expected bigint",
    ],
    [
      "truthy strings",
      { v: ContractTypeKind.Bool },
      "false",
      "Bool expected boolean",
    ],
    [
      "plain byte arrays",
      { v: ContractTypeKind.Bytes },
      [1, 2],
      "Expected Uint8Array for Bytes",
    ],
    [
      "non-array vectors",
      {
        v: ContractTypeKind.Vector,
        vector: { element: { v: ContractTypeKind.U32 }, max_len: 2n },
      },
      "12",
      "Expected array",
    ],
    [
      "non-void values",
      { v: ContractTypeKind.Void },
      null,
      "Void expected undefined",
    ],
  ] satisfies [string, ContractType, unknown, string][])(
    "rejects %s instead of coercing them",
    (_label, type, value, message) => {
      const codec = createContractCodec<unknown>(
        createContractCodecContext([]),
        type,
      );

      expect(() => codec.encode(value)).toThrow(message);
    },
  );

  it("rejects inherited named-codec properties", () => {
    expect(() =>
      resolveCodec(
        {
          v: ContractTypeKind.Named,
          named: { name: specId("toString"), args: [] },
        },
        {},
      ),
    ).toThrow('No codec for named type "fixture::toString (fixture@0.1)"');
  });

  it("rejects missing and explicitly undefined named codecs", () => {
    const type: ContractType = {
      v: ContractTypeKind.Named,
      named: { name: specId("Missing"), args: [] },
    };
    expect(() => resolveCodec(type, {})).toThrow(
      'No codec for named type "fixture::Missing (fixture@0.1)"',
    );
    expect(() =>
      resolveCodec(type, {
        [specIdKey(specId("Missing"))]: undefined,
      } as never),
    ).toThrow('No codec for named type "fixture::Missing (fixture@0.1)"');
  });

  it("returns immutable fixed arrays and rejects incorrect input lengths", () => {
    const codec = createContractCodec<FixedArray<bigint, 2>>(
      createContractCodecContext([]),
      {
        v: ContractTypeKind.Array,
        array: { element: { v: ContractTypeKind.U32 }, len: 2n },
      },
    );

    const decoded = codec.decode(codec.encode([1n, 2n]));
    expect(decoded).toEqual([1n, 2n]);
    expect(Object.isFrozen(decoded)).toBe(true);
    expect(() => codec.encode([1n] as never)).toThrow(
      "FixedArray expected 2 elements, got 1",
    );

    const inherited = Array<bigint>(2);
    Object.setPrototypeOf(inherited, { 0: 1n, 1: 2n });
    expect(() => codec.encode(inherited as never)).toThrow(
      "Array requires own value at index 0",
    );
  });

  it("uses Uint8Array for variable U8 containers", () => {
    const codec = createContractCodec<Uint8Array>(
      createContractCodecContext([]),
      {
        v: ContractTypeKind.Vector,
        vector: { element: { v: ContractTypeKind.U8 }, max_len: 4n },
      },
    );

    const value = Uint8Array.of(1, 2, 255);
    expect(codec.decode(codec.encode(value))).toEqual(value);
    expect(() => codec.encode([1n, 2n] as never)).toThrow(
      "Expected Uint8Array",
    );
  });

  it("bounds zero-width vector materialization independently of return bytes", () => {
    const codec = createContractCodec<void[]>(createContractCodecContext([]), {
      v: ContractTypeKind.Vector,
      vector: { element: { v: ContractTypeKind.Void }, max_len: 0xffffffffn },
    });
    const small = new CxsWriter();
    small.writeUint32(1024n);
    expect(codec.decode(small.finish())).toHaveLength(1024);
    const oversized = new CxsWriter();
    oversized.writeUint32(2048n);
    expect(() => codec.decode(oversized.finish())).toThrow(
      /decode work budget exceeded/,
    );
  });

  it("rejects vector lengths that cannot be safely materialized", () => {
    const codec = createContractCodec<bigint[]>(
      createContractCodecContext([]),
      {
        v: ContractTypeKind.Vector,
        vector: {
          element: { v: ContractTypeKind.U32 },
          max_len: 0xffffffffn,
        },
      },
    );
    const writer = new CxsWriter();
    writer.writeUint32(0xffffffffn);

    expect(() => codec.decode(writer.finish())).toThrow(
      "XDR decode work budget exceeded",
    );
  });

  it("retains the contract-value work cap for large valid byte inputs", () => {
    const codec = createContractCodec<bigint[]>(
      createContractCodecContext([]),
      {
        v: ContractTypeKind.Vector,
        vector: { element: { v: ContractTypeKind.U32 }, max_len: 0xffffffffn },
      },
    );
    const accepted = codec.encode(Array<bigint>(99_999).fill(0n));
    expect(codec.decode(accepted)).toHaveLength(99_999);
    const rejected = codec.encode(Array<bigint>(100_000).fill(0n));
    expect(() => codec.decode(rejected)).toThrow("work budget exceeded");
  });
});

describe("shared decode work budget", () => {
  const context = createContractCodecContext([]);
  const array = (element: ContractType, len: bigint): ContractType => ({
    v: ContractTypeKind.Array,
    array: { element, len },
  });
  const empty = new Uint8Array();

  it.each([
    array({ v: ContractTypeKind.Void }, 1_000_000n),
    array(array({ v: ContractTypeKind.Void }, 32n), 32n),
    array(array({ v: ContractTypeKind.Tuple, tuple: [] }, 32n), 32n),
    {
      v: ContractTypeKind.Tuple,
      tuple: [
        array({ v: ContractTypeKind.Void }, 600n),
        array({ v: ContractTypeKind.Void }, 600n),
      ],
    } satisfies ContractType,
  ])("bounds fixed and nested zero-width containers: %#", (type) => {
    const codec = createContractCodec(context, type);
    expect(() => codec.decode(empty)).toThrow("decode work budget exceeded");
  });

  it("shares the budget across vector elements and resets for new readers", () => {
    const codec = createContractCodec(context, {
      v: ContractTypeKind.Vector,
      vector: {
        element: array({ v: ContractTypeKind.Void }, 600n),
        max_len: 2n,
      },
    });
    const writer = new CxsWriter();
    writer.writeUint32(2n);
    expect(() => codec.decode(writer.finish())).toThrow(
      "decode work budget exceeded",
    );
    const small = new CxsWriter();
    small.writeUint32(1n);
    for (let i = 0; i < 3; i++) {
      expect(codec.decode(small.finish())).toEqual([
        Array(600).fill(undefined),
      ]);
    }
  });

  it("does not charge opaque bytes as individual values", () => {
    for (const type of [
      { v: ContractTypeKind.Bytes },
      array({ v: ContractTypeKind.U8 }, 200_000n),
      {
        v: ContractTypeKind.Vector,
        vector: { element: { v: ContractTypeKind.U8 }, max_len: 200_000n },
      },
    ] satisfies ContractType[]) {
      const codec = createContractCodec(context, type);
      const bytes = new Uint8Array(200_000).fill(7);
      expect(codec.decode(codec.encode(bytes))).toEqual(bytes);
    }
  });

  it("caps work even when a large input would permit more visits", () => {
    const codec = createContractCodec(
      context,
      array({ v: ContractTypeKind.Void }, 100_001n),
    );
    expect(() => codec.decode(new Uint8Array(100_000))).toThrow(
      "decode work budget exceeded",
    );
  });

  it("bounds named recursive decoding before the JavaScript stack overflows", () => {
    const named: ContractType = {
      v: ContractTypeKind.Named,
      named: { name: specId("Loop"), args: [] },
    };
    const recursive = createContractCodecContext([
      {
        v: ContractTypeDefKind.TypeDefStruct,
        struct_def: {
          name: specId("Loop"),
          type_params: [],
          fields: [{ name: s("next"), ty: named }],
        },
      },
    ]);
    const codec = createContractCodec(recursive, named);
    expect(() => codec.decode(empty)).toThrow("decode depth limit exceeded");
  });
});

describe("signed enum and union codecs", () => {
  const context = createContractCodecContext(signedTypes);
  const signedEnum = createContractCodec<bigint>(context, {
    v: ContractTypeKind.Named,
    named: { name: specId("SignedEnum"), args: [] },
  });
  const signedUnion = createContractCodec<
    { case: "Negative"; value: [bigint] } | { case: "Positive" }
  >(context, {
    v: ContractTypeKind.Named,
    named: { name: specId("SignedUnion"), args: [] },
  });

  it("round-trips declared negative enum values", () => {
    expect(signedEnum.decode(signedEnum.encode(-7n))).toBe(-7n);
  });

  it("rejects undeclared enum values when encoding and decoding", () => {
    expect(() => signedEnum.encode(-8n)).toThrow(
      'Unknown value -8 for enum "fixture::SignedEnum (fixture@0.1)"',
    );

    const writer = new CxsWriter();
    Int32Codec.encode(writer, -8n);
    expect(() => signedEnum.decode(writer.finish())).toThrow(
      /Unknown value -8 for enum "fixture::SignedEnum \(fixture@0\.1\)"/,
    );
  });

  it("round-trips negative discriminants and signed case values", () => {
    const value: { case: "Negative"; value: [bigint] } = {
      case: "Negative",
      value: [-99n],
    };

    expect(signedUnion.decode(signedUnion.encode(value))).toEqual(value);
  });

  it("rejects undeclared union cases and discriminants", () => {
    expect(() => signedUnion.encode({ case: "Missing" } as never)).toThrow(
      'Unknown case Missing for union "fixture::SignedUnion (fixture@0.1)"',
    );

    const writer = new CxsWriter();
    writer.writeInt32(-4n);
    expect(() => signedUnion.decode(writer.finish())).toThrow(
      /Unknown discriminant -4 for union "fixture::SignedUnion \(fixture@0\.1\)"/,
    );
  });
});
