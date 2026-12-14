# Block clock artifact

`block-clock.rv32a` is a test fixture for the live block time test in
`tests/integration/live-node.test.mjs`. Its one view, `BlockClock.now()`,
returns the timepoint of the block it runs in, in Unix nanoseconds.

It is the output of `thruput build -p block-clock` with CLI 0.49.1, in
`crates/testkit/tests/fixtures/contracts` of thruput-tools at commit `e68283df`
(the 0.49.1 release).

- Artifact SHA-256: `fc4d880c6aa8b88d666d6cc0d0c9b7b407168ed7e9cc4732a36392fe7a3edcaa`.
- Artifact size: 2,108 bytes, with an embedded contract spec.
- Contract SDK: `thruput-sdk` 0.67.1.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The test reads the interface from the embedded spec, so no spec or binding is
kept for it in `specs/contracts`.

## Authorization artifacts

`permit_wallet.rv32a` supplies a SignedOp verifier and a nested grant consumer
for `tests/integration/authorization.test.mjs`. The test reads the embedded spec.

- Artifact SHA-256 is `1050e4505c8032089360bb2b2418ecd48a9b62eeb4cc718851e8c9d8e641c7f9`.
- Source is thruput-sdk-rs at `666d90f131ceab1d57f2784a05d6b39cce2760d2` (SDK 0.67.1).
- The fixture uses CLI 0.49.0 and rustc 1.98.0-nightly (f46ec5218 2026-06-30).

Apply [the fixture patch](./permit-wallet.fixture.patch) at the root of that
checkout. Run `thruput build -p permit_wallet` from `fixtures` with a local
Thruput profile. Take the RV32 artifact from the build result. The patch adds
the nested grant consumption entrypoint.
