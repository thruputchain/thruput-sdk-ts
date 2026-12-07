# Block clock artifact

`block-clock.rv32a` is a test fixture for the live block time test in
`tests/integration/live-node.test.mjs`. Its one view, `BlockClock.now()`,
returns the timepoint of the block it runs in, in Unix nanoseconds.

It is the output of `thruput build -p block-clock`, in
`crates/testkit/tests/fixtures/contracts` of thruput-tools at commit
`ee0e60ceab6a4514eccbafdb3d66494e68dc5652`, with the CLI built from that commit.

- Artifact SHA-256: `fc4d880c6aa8b88d666d6cc0d0c9b7b407168ed7e9cc4732a36392fe7a3edcaa`.
- Artifact size: 2,108 bytes, with an embedded contract spec.
- Contract SDK: `thruput-sdk` 0.67.0.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The test reads the interface from the embedded spec, so no spec or binding is
kept for it in `specs/contracts`.

## Authorization artifacts

`permit_wallet.rv32a` supplies a SignedOp verifier and a nested grant consumer
for `tests/integration/authorization.test.mjs`. The test reads the embedded spec.

- Artifact SHA-256 is `2f20963b5ac0e8f61874234680a893e5e9aef908cc2a5de0f90d629e8f608208`.
- Source is thruput-sdk-rs at `0edde76a5ee296d7db68336a6d85e0b2c5dd3c12` (SDK 0.67.0).
- The fixture uses the CLI built from thruput-tools
  `ee0e60ceab6a4514eccbafdb3d66494e68dc5652` and rustc 1.98.0-nightly
  (f46ec5218 2026-06-30).

Apply [the fixture patch](./permit-wallet.fixture.patch) at the root of that
checkout. Run `thruput build -p permit_wallet` from `fixtures` with a local
Thruput profile. Take the RV32 artifact from the build result. The patch adds
the nested grant consumption entrypoint.
