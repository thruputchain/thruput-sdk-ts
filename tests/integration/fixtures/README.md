# Block clock artifact

`block-clock.rv32a` is a test fixture for the live block time test in
`tests/integration/live-node.test.mjs`. Its one view, `BlockClock.now()`,
returns the timepoint of the block it runs in, in Unix nanoseconds.

Run `thruput build -p block-clock` in `crates/testkit/tests/fixtures/contracts`
with CLI `0.50.0-rc.1` and the thruput-tools `v0.50.0-rc.1` sources.

- Artifact SHA-256: `1bdfc606b1ecdb62d24ad5fb6c9ab4a1ab94963fbc29d37c57fb8546c8c611f2`.
- Artifact size: 2,108 bytes, with an embedded contract spec.
- Contract SDK: `thruput-sdk` 0.68.0-rc.3.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The test reads the interface from the embedded spec, so no spec or binding is
kept for it in `specs/contracts`.

## Authorization artifacts

`permit_wallet.rv32a` supplies a SignedOp verifier and a nested grant consumer
for `tests/integration/authorization.test.mjs`. The test reads the embedded spec.

- Artifact SHA-256 is `778759fdd08657aba63c3b39dc862eacff584909eef9094b2860cbb1989a48d5`.
- Source is thruput-sdk-rs at `7d72bf41` (SDK 0.68.0-rc.3).
- The fixture uses CLI `0.50.0-rc.1` and rustc 1.98.0-nightly (f46ec5218 2026-06-30).

Apply [the fixture patch](./permit-wallet.fixture.patch) at the root of that
checkout. Run `thruput build -p permit_wallet` from `fixtures` with a local
Thruput profile. Take the RV32 artifact from the build result. The patch adds
the nested grant consumption entrypoint.
