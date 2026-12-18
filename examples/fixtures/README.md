# Counter artifact

`counter.rv32a` is an RV32 v7 artifact with an embedded schema 3 spec.
Build the `contracts/counter/src` sources from thruput-examples `0deb185`
in a `counter` scaffold from thruput-tools `e9dfd15b`. Declare an empty
`remote` feature for the example and run `thruput build`.

- Artifact SHA-256: `92f1cbcb67eb9ada87bcd3a70474cdfb29f5ff28c09bd23ec3b381b52b817de0`.
- Artifact size: 6,429 bytes, including a 552-byte embedded spec.
- Header: 120 bytes, syscall API version 1.4.
- Format fingerprint: `0x95cbfa8b3b2f37da`.
- Contract SDK: `thruput-sdk` 0.68.0-rc.3.
- Compiler: `rustc 1.98.0-nightly (f46ec5218 2026-06-30)`.

The embedded spec is byte-identical to `specs/contracts/counter.spec.xdr`.

Regenerating TypeScript alone does not change an older artifact's embedded spec.
Rebuild the artifact and regenerate bindings together when adopting an SDK
change.
