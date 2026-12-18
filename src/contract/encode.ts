import type { Calldata } from "@thruputchain/protocol";
import {
  type DecodeBudget,
  type EncodeBudget,
  withCodecBudget,
  fixedArray,
  FixedOpaqueCodec,
  Uint8Codec,
  VarOpaqueCodec,
  type XdrCodec,
} from "@thruputchain/xdr";
import {
  calldata,
  codec,
  BoolCodec,
  VoidCodec,
  Uint32Codec,
  Uint64Codec,
  Int32Codec,
  Int64Codec,
  Uint128Codec,
  Int128Codec,
  Uint256Codec,
  Int256Codec,
  CxsWriter,
  CxsReader,
  OptionCodec,
  VarArrayCodec,
  FixedArrayCodec,
} from "@thruputchain/protocol";
import type { ContractType, ContractSpec, ContractSpecMethod } from "./spec.js";
import { ContractTypeKind, formatSpecId, specIdKey } from "./spec.js";
import { contractDecodeFailed, errorText } from "./errors.js";
import { contractValueLimits } from "./valueLimits.js";
import { signedTokenCodec } from "./signedToken.js";

const AddressCodec = requireByteArrayCodec(
  codec.ContractAddress as XdrCodec<Uint8Array>,
  "Address",
);
const BytesCodec = requireByteArrayCodec(VarOpaqueCodec(0xffffffff), "Bytes");
const ContractBoolCodec: XdrCodec<boolean> = {
  encode(writer, value) {
    if (typeof value !== "boolean") {
      throw new TypeError("Bool expected boolean");
    }
    BoolCodec.encode(writer, value);
  },
  decode: BoolCodec.decode,
};
const ContractVoidCodec: XdrCodec<void> = {
  encode(writer, value) {
    if (value !== undefined) {
      throw new TypeError("Void expected undefined");
    }
    VoidCodec.encode(writer, value);
  },
  decode: VoidCodec.decode,
};
const ContractU128Codec = requireBigIntCodec("U128", Uint128Codec);
const ContractI128Codec = requireBigIntCodec("I128", Int128Codec);
const ContractU256Codec = requireBigIntCodec("U256", Uint256Codec);
const ContractI256Codec = requireBigIntCodec("I256", Int256Codec);
const ContractU64Codec = requireBigIntCodec("U64", Uint64Codec);
const ContractI64Codec = requireBigIntCodec("I64", Int64Codec);
const ContractU32Codec = requireBigIntCodec("U32", Uint32Codec);
const ContractI32Codec = requireBigIntCodec("I32", Int32Codec);

function stringCodec(maxLen: number): XdrCodec<string> {
  return {
    encode(w, val) {
      assertWellFormedString(val);
      w.writeString(val, maxLen);
    },
    decode(r) {
      // By default a TextDecoder drops a leading U+FEFF, which is part of the
      // value: keep it, so decoding a string returns what was encoded.
      return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        r.readVarOpaque(maxLen),
      );
    },
  };
}

interface ResolvedCodecCache {
  cacheableTypes: WeakSet<ContractType>;
  codecs: WeakMap<ContractType, XdrCodec<unknown>>;
}

const resolvedCodecCaches = new WeakMap<
  Record<string, XdrCodec<unknown>>,
  ResolvedCodecCache
>();

/**
 * @internal The type arguments in scope while a generic definition's fields
 * are coded, by parameter name. An argument is read in the scope that named
 * it rather than copied into the definition, so coding a value costs what the
 * value holds, not the size its type would have written out in full.
 */
export type TypeArguments = ReadonlyMap<string, TypeArgument>;

/** @internal One entry of {@link TypeArguments}. */
export interface TypeArgument {
  /** The argument as the spec writes it. */
  readonly type: ContractType;
  /** The argument's codec. */
  readonly codec: XdrCodec<unknown>;
  /** The scope `type` is read in. */
  readonly scope: TypeArguments | undefined;
}

/** @internal A generic definition's codec, built for each set of arguments. */
export interface GenericCodec {
  readonly params: readonly string[];
  build(args: TypeArguments): XdrCodec<unknown>;
}

const genericCodecs = new WeakMap<
  Record<string, XdrCodec<unknown>>,
  ReadonlyMap<string, GenericCodec>
>();

/** @internal Register the generic definitions of a named-codec map. */
export function registerGenericCodecs(
  namedCodecs: Record<string, XdrCodec<unknown>>,
  generics: ReadonlyMap<string, GenericCodec>,
): void {
  genericCodecs.set(namedCodecs, generics);
}

/** @internal Enable identity caching for an immutable named-codec map. */
export function enableResolvedCodecCache(
  namedCodecs: Record<string, XdrCodec<unknown>>,
  cacheableTypes: Iterable<ContractType>,
): void {
  resolvedCodecCaches.set(namedCodecs, {
    cacheableTypes: new WeakSet(cacheableTypes),
    codecs: new WeakMap(),
  });
}

function assertWellFormedString(value: string): void {
  if (typeof value !== "string") throw new TypeError("Expected string");
  for (let index = 0; index < value.length; index++) {
    const codeUnit = value.charCodeAt(index);
    if (codeUnit >= 0xd800 && codeUnit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!Number.isInteger(next) || next < 0xdc00 || next > 0xdfff) {
        throw new TypeError("String contains an unpaired UTF-16 surrogate");
      }
      index++;
    } else if (codeUnit >= 0xdc00 && codeUnit <= 0xdfff) {
      throw new TypeError("String contains an unpaired UTF-16 surrogate");
    }
  }
}

function requireByteArrayCodec(
  codec: XdrCodec<Uint8Array>,
  label = "U8 container",
): XdrCodec<Uint8Array> {
  return {
    ...codec,
    encode(writer, value) {
      if (!(value instanceof Uint8Array)) {
        throw new TypeError(`Expected Uint8Array for ${label}`);
      }
      codec.encode(writer, value);
    },
    decode: codec.decode,
  };
}

function requireBigIntCodec(
  label: string,
  codec: XdrCodec<bigint>,
): XdrCodec<bigint> {
  return {
    ...codec,
    encode(writer, value) {
      if (typeof value !== "bigint") {
        throw new TypeError(`${label} expected bigint`);
      }
      codec.encode(writer, value);
    },
    decode: codec.decode,
  };
}

function requireArrayCodec<T>(codec: XdrCodec<T[]>): XdrCodec<T[]> {
  return {
    ...codec,
    encode(writer, value) {
      if (!Array.isArray(value)) {
        throw new TypeError("Expected array");
      }
      assertOwnArrayElements(value);
      codec.encode(writer, value);
    },
    decode: codec.decode,
  };
}

/**
 * Resolve a contract-spec type into the XDR/CXS codec used to encode values.
 *
 * Pass `namedCodecs` when resolving named structs, enums, or unions from a
 * contract spec. Build that map with {@link buildNamedCodecs}.
 */
export function resolveCodec(
  ty: ContractType,
  namedCodecs?: Record<string, XdrCodec<unknown>>,
): XdrCodec<unknown> {
  return resolveScopedCodec(ty, namedCodecs, undefined);
}

/**
 * @internal {@link resolveCodec} for a type inside a generic definition,
 * whose type arguments `scope` holds.
 */
export function resolveScopedCodec(
  ty: ContractType,
  namedCodecs: Record<string, XdrCodec<unknown>> | undefined,
  scope: TypeArguments | undefined,
): XdrCodec<unknown> {
  // A named definition owns its value-level budget wrapper, and a type
  // argument's codec already has one.
  if (ty.v === ContractTypeKind.Named || ty.v === ContractTypeKind.TypeParam)
    return resolveUncachedCodec(ty, namedCodecs, scope);
  // A type inside a generic definition means something else in each scope.
  if (!namedCodecs || scope)
    return withCodecBudget(resolveUncachedCodec(ty, namedCodecs, scope));

  const resolvedCache = resolvedCodecCaches.get(namedCodecs);
  if (!resolvedCache?.cacheableTypes.has(ty)) {
    return withCodecBudget(resolveUncachedCodec(ty, namedCodecs));
  }
  const cached = resolvedCache.codecs.get(ty);
  if (cached) return cached;

  const codec = withCodecBudget(resolveUncachedCodec(ty, namedCodecs));
  resolvedCache.codecs.set(ty, codec);
  return codec;
}

/**
 * `ty` with any type parameter replaced by its argument, and the scope the
 * result is read in.
 */
function resolveTypeHead(
  ty: ContractType,
  scope: TypeArguments | undefined,
): [ContractType, TypeArguments | undefined] {
  while (ty.v === ContractTypeKind.TypeParam) {
    const argument = typeArgument(ty.type_param, scope);
    ty = argument.type;
    scope = argument.scope;
  }
  return [ty, scope];
}

function typeArgument(
  name: string,
  scope: TypeArguments | undefined,
): TypeArgument {
  const argument = scope?.get(name);
  if (!argument) {
    throw new Error(
      `Type parameter "${name}" is used outside a definition that declares it`,
    );
  }
  return argument;
}

/**
 * Whether `taken`, read in `scope`, is the concrete type `produced`: a token
 * payload type, compared where a returned token is passed on. The walk
 * follows `produced`, so it costs that type's size, not the size `taken`
 * would have written out in full.
 */
function sameType(
  produced: ContractType,
  taken: ContractType,
  scope: TypeArguments | undefined,
): boolean {
  [taken, scope] = resolveTypeHead(taken, scope);
  const same = (a: ContractType, b: ContractType) => sameType(a, b, scope);
  const sameList = (a: ContractType[], b: ContractType[]) =>
    a.length === b.length && a.every((type, index) => same(type, b[index]!));
  switch (produced.v) {
    case ContractTypeKind.String:
      return taken.v === produced.v && taken.max_len === produced.max_len;
    case ContractTypeKind.Named:
      return (
        taken.v === produced.v &&
        specIdKey(taken.named.name) === specIdKey(produced.named.name) &&
        sameList(produced.named.args, taken.named.args)
      );
    case ContractTypeKind.Option:
      return (
        taken.v === produced.v &&
        same(produced.option_inner, taken.option_inner)
      );
    case ContractTypeKind.Vector:
      return (
        taken.v === produced.v &&
        taken.vector.max_len === produced.vector.max_len &&
        same(produced.vector.element, taken.vector.element)
      );
    case ContractTypeKind.Array:
      return (
        taken.v === produced.v &&
        taken.array.len === produced.array.len &&
        same(produced.array.element, taken.array.element)
      );
    case ContractTypeKind.Tuple:
      return taken.v === produced.v && sameList(produced.tuple, taken.tuple);
    case ContractTypeKind.AnyOf:
      return taken.v === produced.v && sameList(produced.any_of, taken.any_of);
    case ContractTypeKind.SignedToken:
      return (
        taken.v === produced.v &&
        same(produced.signed_token_payload, taken.signed_token_payload)
      );
    case ContractTypeKind.Encoded:
      return (
        taken.v === produced.v &&
        same(produced.encoded_inner, taken.encoded_inner)
      );
    default:
      return taken.v === produced.v;
  }
}

/** A codec for a type with no value encoding, which fails if it is used. */
function noValueCodec(message: string): XdrCodec<unknown> {
  const fail = (): never => {
    throw new TypeError(message);
  };
  return { encode: fail, decode: fail };
}

const OpaqueCodec = noValueCodec(
  "Opaque has no value encoding: it appears only inside Encoded or as a token's payload type",
);
const AnyOfCodec = noValueCodec(
  "AnyOf has no value encoding: it appears only as a token's payload type",
);

/**
 * `Encoded<T>`: a value of `T`, carried as its CXS encoding inside bytes. The
 * bytes hold exactly one value and nothing after it.
 */
function encodedCodec(inner: XdrCodec<unknown>): XdrCodec<unknown> {
  // The inner value is written and read through its own buffer, but under the
  // outer budget: nesting through `Encoded` counts toward the same depth and
  // work limits as any other nesting.
  return {
    encode(writer, value) {
      const encoded = new CxsWriter();
      (encoded as { budget: EncodeBudget }).budget = writer.budget;
      inner.encode(encoded, value);
      BytesCodec.encode(writer, encoded.finish());
    },
    decode(reader) {
      const bytes = BytesCodec.decode(reader);
      const encoded = new CxsReader(bytes);
      (encoded as { budget: DecodeBudget }).budget = reader.budget;
      const value = inner.decode(encoded);
      if (encoded.remaining !== 0) {
        throw new Error(
          `${encoded.remaining} bytes remain after the encoded value`,
        );
      }
      return value;
    },
  };
}

function resolveUncachedCodec(
  ty: ContractType,
  namedCodecs?: Record<string, XdrCodec<unknown>>,
  scope?: TypeArguments,
): XdrCodec<unknown> {
  const resolve = (inner: ContractType) =>
    resolveScopedCodec(inner, namedCodecs, scope);
  // Only a `u8` container the spec writes out is a `Uint8Array`: a `Vec<T>`
  // is an array of `T`, as its binding types it. The bytes are the same.
  const isU8 = (inner: ContractType) => inner.v === ContractTypeKind.U8;
  switch (ty.v) {
    case ContractTypeKind.Address:
      return AddressCodec as XdrCodec<unknown>;
    case ContractTypeKind.U128:
      return ContractU128Codec as XdrCodec<unknown>;
    case ContractTypeKind.I128:
      return ContractI128Codec as XdrCodec<unknown>;
    case ContractTypeKind.U256:
      return ContractU256Codec as XdrCodec<unknown>;
    case ContractTypeKind.I256:
      return ContractI256Codec as XdrCodec<unknown>;
    case ContractTypeKind.U64:
      return ContractU64Codec as XdrCodec<unknown>;
    case ContractTypeKind.I64:
      return ContractI64Codec as XdrCodec<unknown>;
    case ContractTypeKind.U32:
      return ContractU32Codec as XdrCodec<unknown>;
    case ContractTypeKind.I32:
      return ContractI32Codec as XdrCodec<unknown>;
    case ContractTypeKind.U8:
      return Uint8Codec as XdrCodec<unknown>;
    case ContractTypeKind.Bool:
      return ContractBoolCodec as XdrCodec<unknown>;
    case ContractTypeKind.Void:
      return ContractVoidCodec as XdrCodec<unknown>;
    case ContractTypeKind.String:
      return stringCodec(Number(ty.max_len)) as XdrCodec<unknown>;
    case ContractTypeKind.Option:
      return OptionCodec(resolve(ty.option_inner)) as XdrCodec<unknown>;
    case ContractTypeKind.Vector:
      if (isU8(ty.vector.element)) {
        return requireByteArrayCodec(
          VarOpaqueCodec(Number(ty.vector.max_len)),
        ) as XdrCodec<unknown>;
      }
      return requireArrayCodec(
        VarArrayCodec(resolve(ty.vector.element), Number(ty.vector.max_len)),
      ) as XdrCodec<unknown>;
    case ContractTypeKind.Array:
      if (isU8(ty.array.element)) {
        return requireByteArrayCodec(
          FixedOpaqueCodec(Number(ty.array.len)),
        ) as XdrCodec<unknown>;
      }
      const arrayLength = Number(ty.array.len);
      const arrayCodec = requireArrayCodec(
        FixedArrayCodec(resolve(ty.array.element), arrayLength),
      );
      return {
        ...arrayCodec,
        decode(reader) {
          return fixedArray(arrayCodec.decode(reader), arrayLength);
        },
      } as XdrCodec<unknown>;
    case ContractTypeKind.Tuple: {
      const innerCodecs = ty.tuple.map(resolve);
      return {
        encode(w, val: unknown) {
          if (!Array.isArray(val) || val.length !== innerCodecs.length) {
            throw new TypeError(
              `Tuple expected ${innerCodecs.length} values, got ${Array.isArray(val) ? val.length : "non-array"}`,
            );
          }
          const arr = val;
          assertOwnArrayElements(arr);
          for (const [i, codec] of innerCodecs.entries()) {
            codec.encode(w, arr[i]);
          }
        },
        decode(r) {
          return innerCodecs.map((c) => c.decode(r));
        },
      } as XdrCodec<unknown>;
    }
    case ContractTypeKind.Named: {
      const { name, args } = ty.named;
      const key = specIdKey(name);
      const generic = namedCodecs && genericCodecs.get(namedCodecs)?.get(key);
      if (generic) {
        if (args.length !== generic.params.length) {
          throw new Error(
            `"${formatSpecId(name)}" takes ${generic.params.length} type arguments, not ${args.length}`,
          );
        }
        return generic.build(
          new Map(
            generic.params.map((param, index) => {
              const type = args[index]!;
              // An argument that is itself a parameter is the outer one's
              // argument, so scopes do not chain through recursion.
              const argument =
                type.v === ContractTypeKind.TypeParam
                  ? typeArgument(type.type_param, scope)
                  : { type, codec: resolve(type), scope };
              return [param, argument];
            }),
          ),
        );
      }
      const codec =
        namedCodecs && Object.hasOwn(namedCodecs, key)
          ? namedCodecs[key]
          : undefined;
      if (codec === undefined) {
        throw new Error(`No codec for named type "${formatSpecId(name)}".`);
      }
      if (args.length !== 0) {
        throw new Error(`"${formatSpecId(name)}" takes no type arguments`);
      }
      return codec;
    }
    case ContractTypeKind.TypeParam:
      return typeArgument(ty.type_param, scope).codec;
    case ContractTypeKind.Opaque:
      return OpaqueCodec;
    case ContractTypeKind.AnyOf:
      return AnyOfCodec;
    case ContractTypeKind.Encoded: {
      const [inner] = resolveTypeHead(ty.encoded_inner, scope);
      return inner.v === ContractTypeKind.Opaque
        ? (BytesCodec as XdrCodec<unknown>)
        : encodedCodec(resolve(ty.encoded_inner));
    }
    case ContractTypeKind.SignedToken: {
      const payload = ty.signed_token_payload;
      const [head] = resolveTypeHead(payload, scope);
      // An opaque payload is unchecked. One of several types (`AnyOf`) is
      // compared as a type, but a grant of it names its member by node.
      if (head.v === ContractTypeKind.Opaque) {
        return signedTokenCodec() as XdrCodec<unknown>;
      }
      return signedTokenCodec(
        head.v === ContractTypeKind.AnyOf ? undefined : () => resolve(payload),
        (produced) => sameType(produced, payload, scope),
      ) as XdrCodec<unknown>;
    }
    default: {
      const _exhaustive: never = ty;
      throw new Error(
        `Unsupported ContractType kind: ${(_exhaustive as ContractType).v}`,
      );
    }
  }
}

function lookupMethod(
  spec: ContractSpec,
  interfaceName: string,
  methodName: string,
): ContractSpecMethod {
  const iface = spec.interfaces.find((i) => i.name === interfaceName);
  if (!iface) {
    throw new Error(`Interface "${interfaceName}" not found in spec`);
  }
  const method = iface.methods.find((m) => m.name === methodName);
  if (!method) {
    throw new Error(
      `Method "${methodName}" not found in interface "${interfaceName}"`,
    );
  }
  return method;
}

/**
 * Encode method arguments into contract calldata using a contract spec.
 *
 * Use this when constructing invocations from a spec without generated
 * TypeScript bindings. Generated descriptors use their own resolved codecs.
 *
 * @example
 * ```ts
 * const namedCodecs = buildNamedCodecs(spec.type_defs);
 * const calldata = encodeCalldata(
 *   spec,
 *   "Counter",
 *   "increment",
 *   [1n],
 *   namedCodecs,
 * );
 * ```
 */
export function encodeCalldata(
  spec: ContractSpec,
  interfaceName: string,
  methodName: string,
  args: unknown[],
  namedCodecs: Record<string, XdrCodec<unknown>>,
): Calldata {
  const method = lookupMethod(spec, interfaceName, methodName);

  if (args.length !== method.args.length) {
    throw new Error(
      `Expected ${method.args.length} args for "${methodName}", got ${args.length}`,
    );
  }
  assertOwnArrayElements(args);

  const w = new CxsWriter();
  for (const [i, arg] of method.args.entries()) {
    const argCodec = resolveCodec(arg.ty, namedCodecs);
    argCodec.encode(w, args[i]);
  }
  return calldata(w.finish());
}

/**
 * Decode contract calldata into an object keyed by argument name.
 *
 * This is primarily useful for tooling, tests, and debugging generated
 * invocations.
 */
export function decodeCalldata(
  spec: ContractSpec,
  interfaceName: string,
  methodName: string,
  data: Uint8Array,
  namedCodecs: Record<string, XdrCodec<unknown>>,
): Record<string, unknown> {
  const method = lookupMethod(spec, interfaceName, methodName);

  try {
    const r = new CxsReader(data, contractValueLimits(data.length));
    const result: Record<string, unknown> = {};
    for (const arg of method.args) {
      const argCodec = resolveCodec(arg.ty, namedCodecs);
      defineRecordValue(result, arg.name, argCodec.decode(r));
    }
    if (r.remaining !== 0) {
      throw new Error(
        `Trailing data after decoding "${methodName}": ${r.remaining} bytes remaining`,
      );
    }
    return result;
  } catch (cause) {
    const text = errorText(cause);
    const detail = text === undefined ? "" : `: ${text}`;
    throw contractDecodeFailed(
      `Failed to decode calldata for "${interfaceName}.${methodName}"${detail}`,
      { cause },
    );
  }
}

function assertOwnArrayElements(value: unknown[]): void {
  for (let index = 0; index < value.length; index++) {
    if (!Object.hasOwn(value, index)) {
      throw new TypeError(`Array requires own value at index ${index}`);
    }
  }
}

function defineRecordValue(
  record: Record<string, unknown>,
  name: string,
  value: unknown,
): void {
  Object.defineProperty(record, name, {
    configurable: true,
    enumerable: true,
    value,
    writable: true,
  });
}
