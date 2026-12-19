import { describe, expect, it } from "vitest";
import {
  BoolCodec,
  CxsWriter,
  Int32Codec,
  Uint32Codec,
  Uint64Codec,
} from "@thruputchain/protocol";
import { Uint8Codec, VarOpaqueCodec } from "@thruputchain/xdr";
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

  it("rejects legacy JavaScript bindings without a string byte limit", () => {
    const legacy = { v: ContractTypeKind.String } as ContractType;
    expect(() =>
      createContractCodec(createContractCodecContext([]), legacy),
    ).toThrow("Regenerate the contract bindings");
  });

  it("enforces nested string limits in UTF-8 bytes in both directions", () => {
    const codec = createContractCodec<[string]>(
      createContractCodecContext([]),
      {
        v: ContractTypeKind.Tuple,
        tuple: [{ v: ContractTypeKind.String, max_len: 5n }],
      },
    );
    expect(codec.decode(codec.encode(["café"]))).toEqual(["café"]);
    expect(() => codec.encode(["café!"])).toThrow();
    const writer = new CxsWriter();
    writer.writeString("café!", 6);
    expect(() => codec.decode(writer.finish())).toThrow(
      expect.objectContaining({ code: "contractDecodeFailed" }),
    );
  });

  it("accepts only the empty string at a zero byte limit", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
      max_len: 0n,
    });
    expect(codec.decode(codec.encode(""))).toBe("");
    expect(() => codec.encode("a")).toThrow();
    expect(() => codec.decode(Uint8Array.of(1, 97))).toThrow();
  });

  it("rejects malformed UTF-8 strings", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
      max_len: 0xffffffffn,
    });

    expect(() => codec.decode(Uint8Array.of(1, 0xff))).toThrow(
      expect.objectContaining({ code: "contractDecodeFailed" }),
    );
  });

  it("keeps a leading U+FEFF, which is part of the string", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
      max_len: 0xffffffffn,
    });

    expect(codec.decode(codec.encode("﻿Thruput"))).toBe("﻿Thruput");
  });

  it("rejects unpaired UTF-16 surrogates before string encoding", () => {
    const codec = createContractCodec<string>(createContractCodecContext([]), {
      v: ContractTypeKind.String,
      max_len: 0xffffffffn,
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
      {
        v: ContractTypeKind.Vector,
        vector: { element: { v: ContractTypeKind.U8 }, max_len: 2n },
      },
      [1, 2],
      "Expected Uint8Array for U8 container",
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

describe("generic types", () => {
  const param = (name: string): ContractType => ({
    v: ContractTypeKind.TypeParam,
    type_param: s(name),
  });
  const named = (
    declared: string,
    args: ContractType[] = [],
  ): ContractType => ({
    v: ContractTypeKind.Named,
    named: { name: specId(declared), args },
  });
  const struct = (
    declared: string,
    typeParams: string[],
    fields: [string, ContractType][],
  ): ContractTypeDef => ({
    v: ContractTypeDefKind.TypeDefStruct,
    struct_def: {
      name: specId(declared),
      type_params: typeParams.map(s),
      fields: fields.map(([name, ty]) => ({ name: s(name), ty })),
    },
  });
  const bytesOf = (write: (writer: CxsWriter) => void) => {
    const writer = new CxsWriter();
    write(writer);
    return writer.finish();
  };
  const bytes: ContractType = {
    v: ContractTypeKind.Vector,
    vector: { element: { v: ContractTypeKind.U8 }, max_len: 0xffffffffn },
  };

  it("codes a value through its type arguments, and Encoded<T> as T or its bytes", () => {
    const context = createContractCodecContext([
      struct(
        "Payload",
        [],
        [
          ["count", { v: ContractTypeKind.U32 }],
          ["bytes", bytes],
        ],
      ),
      struct(
        "Operation",
        ["T"],
        [
          ["nonce", { v: ContractTypeKind.U64 }],
          ["body", { v: ContractTypeKind.Encoded, encoded_inner: param("T") }],
        ],
      ),
    ]);
    const typed = createContractCodec(
      context,
      named("Operation", [named("Payload")]),
    );
    const opaque = createContractCodec(
      context,
      named("Operation", [{ v: ContractTypeKind.Opaque }]),
    );
    // What the SDK writes: `Encoded::new` holds the value's CXS encoding,
    // which travels as variable-length bytes.
    const hi = new TextEncoder().encode("hi");
    const payload = bytesOf((w) => {
      Uint32Codec.encode(w, 7n);
      VarOpaqueCodec(0xffffffff).encode(w, hi);
    });
    const operation = bytesOf((w) => {
      Uint64Codec.encode(w, 1n);
      VarOpaqueCodec(0xffffffff).encode(w, payload);
    });

    const value = { nonce: 1n, body: { count: 7n, bytes: hi } };
    expect(typed.encode(value)).toEqual(operation);
    expect(typed.decode(operation)).toEqual(value);
    expect(opaque.encode({ nonce: 1n, body: payload })).toEqual(operation);
    expect(opaque.decode(operation)).toEqual({ nonce: 1n, body: payload });

    // The bytes hold one value and nothing after it.
    const padded = bytesOf((w) => {
      Uint64Codec.encode(w, 1n);
      VarOpaqueCodec(0xffffffff).encode(w, Uint8Array.of(...payload, 0));
    });
    expect(() => typed.decode(padded)).toThrow(
      "1 bytes remain after the encoded value",
    );
  });

  it("counts nesting through Encoded toward the reader's depth limit", () => {
    // `L { next: Option<Encoded<L>> }`: each level is a fresh byte string,
    // but not a fresh budget.
    const context = createContractCodecContext([
      struct(
        "L",
        [],
        [
          [
            "next",
            {
              v: ContractTypeKind.Option,
              option_inner: {
                v: ContractTypeKind.Encoded,
                encoded_inner: named("L"),
              },
            },
          ],
        ],
      ),
    ]);
    const codec = createContractCodec(context, named("L"));
    let data = bytesOf((w) => BoolCodec.encode(w, false));
    for (let level = 0; level < 200; level++) {
      const inner = data;
      data = bytesOf((w) => {
        BoolCodec.encode(w, true);
        VarOpaqueCodec(0xffffffff).encode(w, inner);
      });
    }
    expect(() => codec.decode(data)).toThrow("depth");
  });

  it("reads each argument in the scope that named it", () => {
    // `Wrap<U> { e: Either<U>, o: Option<U> }`, `Either<T> { L(T), R(Vec<T>) }`:
    // through a union. `Vec<T>` with `T = u8` is an array of `T`, as its
    // binding types it, and encodes as `Vec<u8>` does.
    const context = createContractCodecContext([
      struct(
        "Wrap",
        ["U"],
        [
          ["e", named("Either", [param("U")])],
          ["o", { v: ContractTypeKind.Option, option_inner: param("U") }],
        ],
      ),
      {
        v: ContractTypeDefKind.TypeDefUnion,
        union_def: {
          name: specId("Either"),
          type_params: [s("T")],
          cases: [
            {
              name: s("L"),
              discriminant: 0n,
              case_type: {
                v: ContractUnionCaseKind.UnionCaseTuple,
                tuple: [param("T")],
              },
            },
            {
              name: s("R"),
              discriminant: 1n,
              case_type: {
                v: ContractUnionCaseKind.UnionCaseTuple,
                tuple: [
                  {
                    v: ContractTypeKind.Vector,
                    vector: { element: param("T"), max_len: 0xffffffffn },
                  },
                ],
              },
            },
          ],
        },
      },
    ]);
    const codec = createContractCodec(
      context,
      named("Wrap", [{ v: ContractTypeKind.U8 }]),
    );
    const value = { e: { case: "R", value: [[1n, 2n]] }, o: 7n };
    const expected = bytesOf((w) => {
      Int32Codec.encode(w, 1n);
      VarOpaqueCodec(0xffffffff).encode(w, Uint8Array.of(1, 2));
      BoolCodec.encode(w, true);
      Uint8Codec.encode(w, 7n);
    });
    expect(codec.encode(value)).toEqual(expected);
    expect(codec.decode(expected)).toEqual(value);
  });

  it("decodes values without writing out their instances", () => {
    // `L{k}<T> { f: L{k+1}<(T, T)> }` doubles its argument at each step, so
    // `L0<u8>` written out in full is about 2^17 types. Each value is read
    // through the arguments in scope, so decoding them costs what they hold.
    const depth = 17;
    const values = 50;
    const defs = Array.from({ length: depth + 1 }, (_, k) =>
      struct(
        `L${k}`,
        ["T"],
        [
          [
            "f",
            k === depth
              ? { v: ContractTypeKind.Option, option_inner: param("T") }
              : named(`L${k + 1}`, [
                  {
                    v: ContractTypeKind.Tuple,
                    tuple: [param("T"), param("T")],
                  },
                ]),
          ],
        ],
      ),
    );
    const codec = createContractCodec(createContractCodecContext(defs), {
      v: ContractTypeKind.Vector,
      vector: {
        element: named("L0", [{ v: ContractTypeKind.U8 }]),
        max_len: 0xffffffffn,
      },
    });
    const data = bytesOf((w) => {
      Uint32Codec.encode(w, BigInt(values));
      for (let i = 0; i < values; i++) BoolCodec.encode(w, false);
    });

    const started = performance.now();
    const decoded = codec.decode(data) as unknown[];
    expect(performance.now() - started).toBeLessThan(10_000);
    let nested: unknown = null;
    for (let k = 0; k <= depth; k++) nested = { f: nested };
    expect(decoded).toEqual(Array(values).fill(nested));
  });
});
