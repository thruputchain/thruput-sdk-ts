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
      "289f8150a0c22d17da11ed0734801ee952faffcedb4b16da2321e447628af4cc",
    );

    const address = deriveContractAddress(
      contractAddress(new Uint8Array(32).fill(0x71)),
      sha256Hash(new Uint8Array(32).fill(0x22)),
      contractHash,
    );
    // Independently checked as SHA-256 over deployer, nonce and contract hash.
    expect(toHex(address)).toBe(
      "6732fd56899c370634724659b890158c575821f7a4c9160034ec809dd4f7de3a",
    );
  });
});
