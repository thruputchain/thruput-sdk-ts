import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  blockHeight,
  codec,
  contractAddress,
  networkHash,
  serializeCxs,
  sha256Hash,
} from "@thruputchain/protocol";
import { fromHex, toHex } from "@thruputchain/protocol/utils";
import {
  ContractTypeDefKind,
  ContractTypeKind,
  codec as contractSpecCodec,
  contractSpecString,
  type ContractSpec,
  type ContractSpecId,
  type ContractTypeDef,
} from "@thruputchain/contract-spec";
import { SIGNED_OP } from "../derivation/domainSeparator.js";
import { defineSignedOperation } from "./operation.js";
import { signedOperationPreimage } from "./preimage.js";

/**
 * The spec id `#[contract_type]` gives a payload declared in the Rust
 * generator's `signed_op_vectors` module.
 */
function specId(declared: string): ContractSpecId {
  return {
    crate_name: contractSpecString("thruput-test-vectors"),
    major: contractSpecString("0"),
    module_path: contractSpecString("thruput_test_vectors::signed_op_vectors"),
    declared: contractSpecString(declared),
  };
}

interface Vector {
  label: string;
  type_name: string;
  type_def_cxs_hex: string;
  type_ref_cxs_hex: string;
  network_hex: string;
  verifying_contract_hex: string;
  block_expiry_height: string;
  nonce: string;
  uniquifier_cxs_hex: string;
  body_cxs_hex: string;
  signed_message_hex: string;
}

interface VectorFile {
  version: number;
  category: string;
  domain_separator_cxs_hex: string;
  vectors: Vector[];
}

// Committed, unlike the other categories, so these tests run without the
// generator installed; scripts/regen-test-vectors.sh refreshes it from the
// pinned thruput-test-vectors release.
const vectorsPath = fileURLToPath(
  new URL("../../specs/test-vectors/signed-op.json", import.meta.url),
);
const vectorFile = JSON.parse(readFileSync(vectorsPath, "utf-8")) as VectorFile;

const s = contractSpecString;

// The payload types the Rust generator derives its vectors from. Written out
// here exactly as `#[contract_type]` would describe them, so the test pins the
// type-definition encoding as well as the message around it.
const typeDefs: ContractTypeDef[] = [
  {
    v: ContractTypeDefKind.TypeDefStruct,
    struct_def: {
      name: specId("Grant"),
      type_params: [],
      fields: [{ name: s("amount"), ty: { v: ContractTypeKind.U64 } }],
    },
  },
  {
    v: ContractTypeDefKind.TypeDefStruct,
    struct_def: {
      name: specId("Revoke"),
      type_params: [],
      fields: [{ name: s("id"), ty: { v: ContractTypeKind.U64 } }],
    },
  },
  {
    v: ContractTypeDefKind.TypeDefStruct,
    struct_def: {
      name: specId("Transfer"),
      type_params: [],
      fields: [
        { name: s("to"), ty: { v: ContractTypeKind.Address } },
        { name: s("amount"), ty: { v: ContractTypeKind.U64 } },
      ],
    },
  },
];

/**
 * Signing helpers for the payload type `typeName`, from a wallet spec whose
 * `execute_signed_op` takes `Operation<typeName>`.
 */
function operationFor(typeName: string) {
  const operation = specId("Operation");
  const spec: ContractSpec = {
    interfaces: [
      {
        name: s("SignedOp"),
        vers: s("0.2.0"),
        throws: [],
        methods: [
          {
            name: s("execute_signed_op"),
            args: [
              {
                name: s("op"),
                ty: {
                  v: ContractTypeKind.Named,
                  named: {
                    name: operation,
                    args: [
                      {
                        v: ContractTypeKind.Named,
                        named: { name: specId(typeName), args: [] },
                      },
                    ],
                  },
                },
              },
            ],
            return_type: { v: ContractTypeKind.Void },
            effect: null,
          },
        ],
      },
    ],
    type_defs: typeDefs,
    events: [],
  };
  return defineSignedOperation({ spec });
}

/** The payload value behind each vector, keyed by label. */
const bodies: Record<string, unknown> = {
  grant_zeroed: { amount: 0n },
  grant_typical: { amount: 500n },
  revoke_typical: { id: 500n },
  transfer_typical: {
    to: contractAddress(new Uint8Array(32).fill(0x07)),
    amount: 42n,
  },
  grant_extremes: { amount: 0xffff_ffff_ffff_ffffn },
};

function requestOf(v: Vector) {
  return {
    network: networkHash(sha256Hash(fromHex(v.network_hex))),
    verifyingContract: contractAddress(fromHex(v.verifying_contract_hex)),
    blockExpiryHeight: BigInt(v.block_expiry_height),
    nonce: BigInt(v.nonce),
    body: bodies[v.label],
  };
}

describe("golden vectors (signed_op)", () => {
  it("loads the expected vector category", () => {
    expect(vectorFile.category).toBe("signed_op");
    // 3: the signed message binds the payload's type reference.
    expect(vectorFile.version).toBe(3);
    expect(vectorFile.vectors.length).toBeGreaterThan(0);
    for (const v of vectorFile.vectors) {
      expect(bodies, `no payload value for vector ${v.label}`).toHaveProperty(
        v.label,
      );
    }
  });

  it("separator prefix matches domain_separator_cxs_hex", () => {
    expect(toHex(SIGNED_OP.bytes)).toBe(vectorFile.domain_separator_cxs_hex);
  });

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: payload type definition encodes to type_def_cxs_hex",
    (_label, v) => {
      const operation = operationFor(v.type_name);
      expect(
        toHex(
          serializeCxs(operation.typeDef, contractSpecCodec.ContractTypeDef),
        ),
      ).toBe(v.type_def_cxs_hex);
    },
  );

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: payload type reference encodes to type_ref_cxs_hex, after its definition",
    (_label, v) => {
      const operation = operationFor(v.type_name);
      expect(
        toHex(serializeCxs(operation.type, contractSpecCodec.ContractType)),
      ).toBe(v.type_ref_cxs_hex);
      expect(
        v.signed_message_hex.includes(v.type_def_cxs_hex + v.type_ref_cxs_hex),
      ).toBe(true);
    },
  );

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: the chain's Uniquifier encodes the pair to uniquifier_cxs_hex",
    (_label, v) => {
      const uniquifier = {
        block_expiry_height: blockHeight(BigInt(v.block_expiry_height)),
        nonce: BigInt(v.nonce),
      };
      expect(toHex(serializeCxs(uniquifier, codec.Uniquifier))).toBe(
        v.uniquifier_cxs_hex,
      );
      // The pair sits immediately before the body, expiry first.
      expect(
        v.signed_message_hex.endsWith(v.uniquifier_cxs_hex + v.body_cxs_hex),
      ).toBe(true);
    },
  );

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: payload value encodes to body_cxs_hex",
    (_label, v) => {
      const operation = operationFor(v.type_name);
      expect(toHex(operation.encodeBody(bodies[v.label]))).toBe(v.body_cxs_hex);
    },
  );

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: signed message matches signed_message_hex",
    (_label, v) => {
      const operation = operationFor(v.type_name);
      expect(toHex(operation.preimage(requestOf(v)))).toBe(
        v.signed_message_hex,
      );
    },
  );

  it.each(vectorFile.vectors.map((v) => [v.label, v] as const))(
    "%s: signedOperationPreimage over raw body bytes agrees",
    (_label, v) => {
      const operation = operationFor(v.type_name);
      const request = requestOf(v);
      const message = signedOperationPreimage({
        network: request.network,
        verifyingContract: request.verifyingContract,
        typeDef: operation.typeDef,
        type: operation.type,
        blockExpiryHeight: blockHeight(request.blockExpiryHeight),
        nonce: request.nonce,
        body: fromHex(v.body_cxs_hex),
      });
      expect(toHex(message)).toBe(v.signed_message_hex);
    },
  );

  it("two payload types with identical encodings sign different messages", () => {
    const grant = vectorFile.vectors.find((v) => v.label === "grant_typical")!;
    const revoke = vectorFile.vectors.find(
      (v) => v.label === "revoke_typical",
    )!;
    expect(grant.body_cxs_hex).toBe(revoke.body_cxs_hex);
    expect(grant.signed_message_hex).not.toBe(revoke.signed_message_hex);
  });
});
