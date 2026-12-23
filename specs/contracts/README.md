# Contract Binding Inputs

These canonical `.spec.xdr` files are the complete inputs to
`scripts/regenerate-contract-bindings.sh`. CI and publishing use the `thruput`
CLI pinned in `scripts/integration-versions.json`. Set `THRUPUT_CLI` to that
executable when checking or regenerating bindings locally.

The generator nests each interface under its major and each named type, enum,
and event under its spec id's crate and major. Every named type in these specs
is identified by a structured spec id (crate, major version, module path,
declared name).

| Input                          | Generated binding                      | SHA-256                                                            |
| ------------------------------ | -------------------------------------- | ------------------------------------------------------------------ |
| `erc20.spec.xdr`               | `src/contracts/erc20.ts`               | `564779657e425fa0f510847ded395c71fe729878d2e594baa8897e31cbf2c49b` |
| `erc20_permit.spec.xdr`        | `src/contracts/erc20_permit.ts`        | `40c042c19bdfe832f9913f047a58c5b3c1b2aff00e88fbe0ad7fec818adeb37b` |
| `token.spec.xdr`               | `src/contracts/token.ts`               | `33f0c90be7bcd251b65d88b6cb50f130bbb9f9504a74c4af28ebe2b7546aa206` |
| `token_permit.spec.xdr`        | `src/contracts/token_permit.ts`        | `e100a9113ed68c1eb6e328c6bd0720df5581bbbbe79acce4549bed7b91152bfb` |
| `nft.spec.xdr`                 | `src/contracts/nft.ts`                 | `aa43fbebc028c2c663367b19a5f0858ffbfb9e79379a2d4fa6edbe9d5a8bde8b` |
| `interface_discovery.spec.xdr` | `src/contracts/interface_discovery.ts` | `74cf3a8af97c78447167a8deab7f26472be29d669c7a7c1cd5d97169f72027dc` |
| `recursive_type.spec.xdr`      | `src/contracts/recursive_type.ts`      | `b2636fcf050b864faf54da233306f283515dbaa82a6979abe8f12f89746d8983` |
| `default_wallet.spec.xdr`      | `src/contracts/default_wallet.ts`      | `caa95a172d18edc80bca5f3d86629cfcc143b7fd30732daa3f041d6f5adc8409` |
| `dev_wallet.spec.xdr`          | `src/contracts/dev_wallet.ts`          | `a48e5253d576cf73d85686746edbd7c361acc06a7b06d01f5946dc94703228d2` |
| `signed_op.spec.xdr`           | `src/contracts/signed_op.ts`           | `904c7165f6f3221e0271b3bb5287fd3f483fba5fff8d8224b6a3fb624409c37a` |
| `counter.spec.xdr`             | `examples/generated/counter.ts`        | `aca19f7fc19e0a7615aa47cafeadf8f92462ec77616f372313f87c6baaed17f3` |

The `token`, `token_permit`, `nft` and `interface_discovery` inputs use CLI
`0.50.0-rc.2`, SDK `0.68.0-rc.3` and published interface crates `0.1.85-rc.3`.
Use a Cargo workspace with resolver 3, Rust `nightly-2026-05-01` and `rust-src`.
Copy `thruput.toml`, `.cargo/config.toml`, `.cargo/contract.toml` and `Cargo.lock` from
`built_contracts` at `thruputchain/hogd@104e7931b`. For each input, create
a binary package named after the file stem with an empty `entrypoints`
feature, `#![no_std]` and `#![no_main]`. Pin `thruput-sdk` and the interface
dependencies to the exact versions above. Run `thruput build -p <name>`
and take `target/thruput/<name>.spec.xdr`.

Use the `export_interface_spec!` anchors
from the published `thruput-nft-if` and `thruput-token-permit-if` carriers
unchanged. For `token`, combine the `thruput-token-if` and
`thruput-token-controls-if` anchors with `thruput_token_pausable_if::TokenPausable`.
Move `thruput_interface_discovery_if::InterfaceDiscovery` to its own carrier.

When adding a standard interface, check `standard_short_name` in the CLI's
`crates/cli/src/codegen.rs` before exporting the binding. Adding a short name
later changes consumer imports.

Schema 3 records string limits in UTF-8 bytes.
To rebuild `erc20.spec.xdr` with CLI `0.50.0-rc.1`, use a temporary checkout of
thruput-sdk-rs `7d72bf41` (SDK `0.68.0-rc.3`).
Add `thruput-erc20-metadata-if` as a path dependency of `thruput-erc20-if`.
In its spec carrier, replace the `ERC20AllowanceExpiry` anchor with
`thruput_erc20_metadata_if::ERC20Metadata`. For this build only, copy
`fixtures/.cargo/contract.toml` to `.cargo/` and append the
`[target.riscv32im-unknown-none-elf]` section from `fixtures/.cargo/config.toml`
to `.cargo/config.toml` in that checkout. Run `thruput build -p thruput-erc20-if`
at the SDK root. Use `target/thruput/thruput_erc20_if.spec.xdr` as
`erc20.spec.xdr`. The name limit is 100 bytes and the symbol limit is 12 bytes.

The other inputs retain their schema 2 encoding. `signed_op.spec.xdr` was
rebuilt for generic types, as below. The others carry
no generic type, so they were converted from their earlier pins: each named
type gained an empty argument list, each definition an empty parameter list,
and each signed token its payload type directly (`Opaque` where it named
none). A Counter rebuilt with the new SDK produces exactly the converted
`counter.spec.xdr`. The provenance below is of the earlier pins.

- `signed_op.spec.xdr` is the SignedOp 0.2 interface of `thruput-signed-op-if`
  from thruputchain/thruput-sdk-rs#654, built from that crate's rv32 spec
  carrier with the CLI from thruputchain/thruput-tools#797 and its TypeScript
  codegen for generic types. Its `execute_signed_op` takes
  `op: Operation<Opaque>`. Rebuild it with the released CLI and SDK before
  this ships.

The original specs were extracted with `thruput build` from CLI 0.39.0.
The interfaces and `recursive_type` use the `nightly-2026-07-01` toolchain;
the wallets use hogd's `nightly-2026-05-01`:

- `signed_op.spec.xdr` is the SignedOp interface of `thruput-signed-op-if`
  0.1.68, built from that crate's rv32 spec carrier at
  `thruputchain/thruput-sdk-rs@4fd125a082d404edf449267bb2ad8a4c333aa1d8`
  (SDK 0.57.0).
- `erc20.spec.xdr` combines the `thruput-erc20-if` and
  `thruput-erc20-metadata-if` 0.1.68 interfaces: the ERC20 spec carrier at the
  same revision, anchoring `ERC20` and `ERC20Metadata` (the committed carrier
  anchors `ERC20` and `ERC20AllowanceExpiry`; the metadata anchor and a
  `thruput-erc20-metadata-if` path dependency replace the expiry anchor for
  the build, keeping the binding's previous scope). Interface 0.1.68 renames
  `clear_allowance` and `clear_balance` to `delete_allowance` and
  `delete_balance`, adds `AllowanceDeleteEvent`, drops `burn` and `BurnEvent`,
  and carries amounts as `i128`. Its event signatures and ERC20 error selectors
  use `thruput` preimages; hog-devnode 0.1.31-rc.16 is the first devnode whose
  native token emits them.
- `erc20_permit.spec.xdr` is the ERC20Permit interface of
  `thruput-erc20-permit-if` 0.1.68 at the same revision. That crate ships no
  spec carrier, so one was added for the build: an `entrypoints` feature, a
  `thruput_erc20_permit_if` rv32 bin, and a `main.rs` anchoring
  `thruput_erc20_permit_if::ERC20Permit`, mirroring the ERC20 carrier.
  `clear_allowance_signed` is now `delete_allowance_signed`.
- `recursive_type.spec.xdr` is `example-contracts/recursive_type` at the same
  revision. Its bytes are unchanged from the previous pin.
- `default_wallet.spec.xdr` is the wallet at
  `thruputchain/thruput-integration-test-contracts@3bc65cfae2e2458f039431b4d5e901807f6e0e32`,
  the revision `hogd` v0.1.37 builds into hog-devnode 0.1.37. It was built with
  `thruput build -p default_wallet` from CLI 0.42.0, using that hogd tag's
  `built_contracts` cargo configuration, toolchain and `Cargo.lock` (SDK
  0.60.0). `execute` now takes `mints`, at most 16 XDR-encoded `AuthTokenNode`s
  the wallet mints, before `calls`, and each `WalletCall` ends with `tokens`, at
  most 64 `WalletTokenRef`s naming the auth tokens to forward to that call.
  `WalletError` gains `InvalidTokenRef` and `TokenAlreadyForwarded`.
  hog-devnode 0.1.36 and earlier cannot decode this form, and hog-devnode
  0.1.37 cannot decode the earlier one.
- `dev_wallet.spec.xdr` is the DevWallet at
  `thruputchain/thruput-integration-test-contracts@d626338fa651783cfa55916c73a12dcdcc8d0d49`,
  the revision `hogd` v0.1.31-rc.16 builds into hog-devnode 0.1.31-rc.16, built
  with that hogd tag's `built_contracts` cargo configuration and `Cargo.lock`
  (SDK 0.56.0, `thruput-erc20-if` 0.1.67).
- `counter.spec.xdr` is `contracts/counter` at
  `thruputchain/thruput-examples@c82a5d18e7e806ad449b2672124372f74a142c8f`,
  built against SDK 0.57.0; see [fixture provenance](../../examples/fixtures/README.md).
  Its bytes are unchanged from the previous pin. The v7 Counter artifact,
  rebuilt at `afeacac` with SDK 0.62.0, embeds byte-identical spec bytes.

## Artifact reader fixture

`rv32-v6-extensions.rv32a` is the compiled SHA-256 fixture from
hogd commit `9c796c0152eafa41abe3f2e4514dbc5f8a33e744` (PR #4752),
regenerated with the tools #706 lowerer. It has a 128-byte v6 header
and an empty XDR extension list. Its SHA-256 is
`12b4118229b578b8e8f3bbd1a7fea9344a4ffcd593e278d75f05f6ae02e47aef`.
The artifact reader test uses these producer bytes to check format compatibility.
