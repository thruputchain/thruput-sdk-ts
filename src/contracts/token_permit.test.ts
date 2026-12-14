import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { deserialize } from "@thruputchain/protocol";
import { toHex } from "@thruputchain/protocol/utils";
import {
  ContractTypeKind,
  codec as contractSpecCodec,
  type ContractSpec,
} from "@thruputchain/contract-spec";
import { deriveEntrypointID } from "../derivation/entrypointId.js";
import { TokenPermit, thruput_token_permit_if, spec } from "./token_permit.js";

const { TokenPermitError } = thruput_token_permit_if.v0_1.error;

// The finalized spec of `thruput-token-permit-if`, built from an rv32 spec
// carrier anchoring `TokenPermit`: the input the binding was generated from.
const specPath = fileURLToPath(
  new URL("../../specs/contracts/token_permit.spec.xdr", import.meta.url),
);
const pinned: ContractSpec = deserialize(
  new Uint8Array(readFileSync(specPath)),
  contractSpecCodec.ContractSpec,
);

describe("TokenPermit binding", () => {
  it("embeds the pinned interface spec", () => {
    expect(spec).toEqual(pinned);
    expect(spec.interfaces).toHaveLength(1);
    const iface = spec.interfaces[0]!;
    expect(iface.name).toBe("TokenPermit");
    expect(iface.vers).toBe("0.1.84");
    expect([...iface.methods.map((m) => m.name)].sort()).toEqual([
      "delete_allowance_signed",
      "increase_allowance_signed",
      "transfer_from_signed",
    ]);
    // Signed operations fail either as the token's own errors or as the
    // permit's, so the interface declares both.
    const declared = iface.throws.map((t) =>
      t.ty.v === ContractTypeKind.Named ? t.ty.named.name.declared : t.ty.v,
    );
    expect([...declared].sort()).toEqual(["TokenError", "TokenPermitError"]);
  });

  it("names every refusal", () => {
    expect(TokenPermitError).toEqual({
      NotSpender: 1n,
      ExceedsGrant: 2n,
    });
  });

  it("derives every entrypoint from the interface", () => {
    const iface = spec.interfaces[0]!;
    const cases = [
      // Pinned against sha256("TokenPermit::0.1::<method>")[0..8], the Rust
      // `contract_entrypoint_id` derivation, computed outside the generator.
      [
        TokenPermit.v0_1.transferFromSigned,
        "transfer_from_signed",
        "197cb7460822f219",
      ],
      [
        TokenPermit.v0_1.increaseAllowanceSigned,
        "increase_allowance_signed",
        "4cfd95052276da89",
      ],
      [
        TokenPermit.v0_1.deleteAllowanceSigned,
        "delete_allowance_signed",
        "dc0d562c40b3e7bc",
      ],
    ] as const;
    for (const [method, name, expected] of cases) {
      expect(toHex(method.entrypoint)).toBe(
        toHex(deriveEntrypointID(iface.name, iface.vers, name)),
      );
      expect(toHex(method.entrypoint)).toBe(expected);
    }
  });
});
