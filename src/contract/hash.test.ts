import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ContractType,
  contractAddress,
  sha256Hash,
} from "@thruputchain/protocol";
import { toHex } from "@thruputchain/protocol/utils";
import { deriveContractAddress, hashContract } from "./index.js";

const counterArtifact = readFileSync(
  new URL("../../examples/fixtures/counter.rv32a", import.meta.url),
);

describe("hashContract", () => {
  it("matches the Counter deployment vector", () => {
    const contract = {
      contract_type: ContractType.kRv32,
      rv32_contract: { data: counterArtifact },
    } as const;

    const contractHash = hashContract(contract);
    // Independently checked with plain SHA-256 over the big-endian words
    // (3, len(artifact)), the deployed v7 Counter fixture, and XDR zero padding.
    expect(toHex(contractHash)).toBe(
      "0e56a411e36c44af842f0a06267dbc9acc7cacb231b01ec9afee66e6e578717b",
    );

    const address = deriveContractAddress(
      contractAddress(new Uint8Array(32).fill(0x71)),
      sha256Hash(new Uint8Array(32).fill(0x22)),
      contractHash,
    );
    // Independently checked as SHA-256 over deployer, nonce and contract hash.
    expect(toHex(address)).toBe(
      "c8e7a154c5b2c24458219bee2c7d31721267016db24ec4c13a9531ea09355cbd",
    );
  });
});
