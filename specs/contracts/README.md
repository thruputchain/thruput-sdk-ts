# Contract Binding Inputs

These canonical `.spec.xdr` files are the complete inputs to
`scripts/regenerate-contract-bindings.sh`. CI and publishing use the `thruput`
CLI crate at the version pinned in `scripts/integration-versions.json`
(currently 0.49.1, installed with `cargo install thruput@0.49.1 --locked`). Set
`THRUPUT_CLI` to that executable when checking or regenerating bindings locally.

The generator nests each interface under its major and each named type, enum,
and event under its spec id's crate and major. Every named type in these specs
is identified by a structured spec id (crate, major version, module path,
declared name).

| Input                     | Generated binding                 | SHA-256                                                            |
| ------------------------- | --------------------------------- | ------------------------------------------------------------------ |
| `token.spec.xdr`          | `src/contracts/token.ts`          | `ba255c2a5b3c106d749cd47dcda1495978e695861612fa3be55162fa6058ab14` |
| `recursive_type.spec.xdr` | `src/contracts/recursive_type.ts` | `b2636fcf050b864faf54da233306f283515dbaa82a6979abe8f12f89746d8983` |
| `default_wallet.spec.xdr` | `src/contracts/default_wallet.ts` | `caa95a172d18edc80bca5f3d86629cfcc143b7fd30732daa3f041d6f5adc8409` |
| `dev_wallet.spec.xdr`     | `src/contracts/dev_wallet.ts`     | `a48e5253d576cf73d85686746edbd7c361acc06a7b06d01f5946dc94703228d2` |
| `counter.spec.xdr`        | `examples/generated/counter.ts`   | `aca19f7fc19e0a7615aa47cafeadf8f92462ec77616f372313f87c6baaed17f3` |
| `signed_op.spec.xdr`      | `src/contracts/signed_op.ts`      | `904c7165f6f3221e0271b3bb5287fd3f483fba5fff8d8224b6a3fb624409c37a` |
| `token_permit.spec.xdr`   | `src/contracts/token_permit.ts`   | `60a3018f126fa01a3815fc8f81b3420bc8850ee6f65a84e0d446e11a2a97f312` |

The specs are in the spec format that records generic types (contract spec
schema 2). `signed_op.spec.xdr` was rebuilt for it, as below. The others carry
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

Unless specified below, specs were extracted with `thruput build` from CLI 0.39.0. The interfaces
and `recursive_type` use the `nightly-2026-07-01` toolchain; the wallets use
hogd's `nightly-2026-05-01`:

- `signed_op.spec.xdr` is the SignedOp interface of `thruput-signed-op-if`
  0.1.68, built from that crate's rv32 spec carrier at
  `thruputchain/thruput-sdk-rs@4fd125a082d404edf449267bb2ad8a4c333aa1d8`
  (SDK 0.57.0).
- `token.spec.xdr` and `token_permit.spec.xdr` come from the
  `thruput-token-if` and `thruput-token-permit-if` RV32 carriers at
  [SDK 0.67.1](https://github.com/thruputchain/thruput-sdk-rs/tree/666d90f131ceab1d57f2784a05d6b39cce2760d2).
  The first anchors Token, TokenMint, TokenAllowanceExpiry, TokenMetadata
  and InterfaceDiscovery. StandardToken composes these bindings in the
  client without introducing a separate wire interface.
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
