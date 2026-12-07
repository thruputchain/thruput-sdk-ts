# Counter artifact

`counter.rv32a` is an RV32 v7 artifact with an embedded contract spec, schema 2. It is the output of `thruput build -p counter` for `contracts/counter` at
thruput-examples commit `0deb185`, with its SDK pin moved to 0.67.0 and the CLI
built from thruput-tools `ee0e60ceab6a4514eccbafdb3d66494e68dc5652`
(thruputchain/thruput-tools#800).

- Artifact SHA-256: `e75b3eb6cf59bb4891686b637d55ff9a4010a2035ad0536ff18c42db04761db5`.
- Artifact size: 6,429 bytes, including a 552-byte embedded spec.
- Header: 120 bytes, syscall API version 1.3.
- Format fingerprint: `0x95cbfa8b3b2f37da`.
- Contract SDK: `thruput-sdk` 0.67.0.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The embedded spec is byte-identical to `specs/contracts/counter.spec.xdr`.

Regenerating TypeScript alone does not change an older artifact's embedded spec.
Rebuild the artifact and regenerate bindings together when adopting an SDK
change.
