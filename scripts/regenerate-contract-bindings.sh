#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
thruput_cli="${THRUPUT_CLI:?Set THRUPUT_CLI to the reviewed thruput executable}"
mode="${1:-write}"

if [[ "$mode" != "write" && "$mode" != "--check" ]]; then
  printf 'Usage: %s [--check]\n' "$0" >&2
  exit 2
fi

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

generate() {
  local spec="$1"
  local output="$2"
  local import_path="$3"
  local generated
  generated="$tmp_dir/$(basename "$output")"

  "$thruput_cli" codegen ts "$spec" -o "$generated"
  node --input-type=module - "$generated" "$import_path" <<'NODE'
import { readFileSync, writeFileSync } from "node:fs";

const path = process.argv[2];
const importPath = process.argv[3];
const source = readFileSync(path, "utf8");
// Accept the published CLI and its rename companion, but require one runtime import.
const candidates = ['"@groundhogchain/client/contract"', '"@thruputchain/client/contract"'];
const matches = candidates.reduce((count, specifier) => count + source.split(specifier).length - 1, 0);
const moduleSpecifier = candidates.find((specifier) => source.includes(specifier));

if (!moduleSpecifier || matches !== 1) {
  throw new Error(
    `Expected exactly one ${moduleSpecifier} import in ${path}, found ${matches}`,
  );
}

writeFileSync(path, source.replace(moduleSpecifier, JSON.stringify(importPath))
  .replaceAll('"@groundhogchain/protocol', '"@thruputchain/protocol')
  .replaceAll('"@groundhogchain/contract-spec', '"@thruputchain/contract-spec'));
NODE
  npx prettier --write "$generated" >/dev/null
}

update() {
  local output="$1"
  local generated
  generated="$tmp_dir/$(basename "$output")"
  if [[ "$mode" == "--check" ]]; then
    if ! cmp -s "$generated" "$output"; then
      printf '%s is not up to date; run npm run contracts:generate\n' "$output" >&2
      return 1
    fi
  else
    cp "$generated" "$output"
  fi
}

contracts=(
  erc20 erc20_permit token token_permit nft interface_discovery
  recursive_type default_wallet dev_wallet signed_op
)
counter_output="$repo_root/examples/generated/counter.ts"

for contract in "${contracts[@]}"; do
  generate "$repo_root/specs/contracts/$contract.spec.xdr" \
    "$repo_root/src/contracts/$contract.ts" "../contract/index.js"
done
generate "$repo_root/specs/contracts/counter.spec.xdr" "$counter_output" "../../src/contract/index.js"

for contract in "${contracts[@]}"; do
  update "$repo_root/src/contracts/$contract.ts"
done
update "$counter_output"
