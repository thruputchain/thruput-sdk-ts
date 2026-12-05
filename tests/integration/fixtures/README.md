# Block clock artifact

`block-clock.rv32a` is a test fixture for the live block time test in
`tests/integration/live-node.test.mjs`. Its one view, `BlockClock.now()`,
returns the timepoint of the block it runs in, in Unix nanoseconds.

It is the output of `thruput build -p block-clock` with CLI 0.48.0, in
`crates/testkit/tests/fixtures/contracts` of thruput-tools at commit `78e09ba6`
(the 0.48.0 release).

- Artifact SHA-256: `37d9a36bf65a1ef658afb47a634570a12bd5051d596cb7a2e6321bcddfaa7870`.
- Artifact size: 2,108 bytes, with an embedded contract spec.
- Contract SDK: `thruput-sdk` 0.64.0.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The test reads the interface from the embedded spec, so no spec or binding is
kept for it in `specs/contracts`.

## Authorization artifacts

`permit_wallet.rv32a` supplies a SignedOp verifier and a nested grant consumer
for `tests/integration/authorization.test.mjs`. The test reads the embedded spec.

- Artifact SHA-256 is `54895a7844c6706f5d428f4e5152568821a2dc8ea8f9e9fa9e568d9941278746`.
- Source is thruput-sdk-rs at `060438e68fbb0279fc8e9178c3dc121184c07ae2` (SDK 0.64.0).
- The fixture uses CLI 0.48.0 and rustc 1.98.0-nightly (f46ec5218 2026-06-30).

Apply [the fixture patch](./permit-wallet.fixture.patch) at the root of that
checkout. Run `thruput build -p permit_wallet` from `fixtures` with a local
Thruput profile. Take the RV32 artifact from the build result. The patch
embeds the signed body type and adds the nested grant consumption entrypoint.
