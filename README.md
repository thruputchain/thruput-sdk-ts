# @thruputchain/client

[![npm version](https://img.shields.io/npm/v/@thruputchain/client)](https://www.npmjs.com/package/@thruputchain/client)
[![CI](https://github.com/thruputchain/thruput-sdk-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/thruputchain/thruput-sdk-ts/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

[Website](https://www.thruput.network/) ·
[Developer docs](https://www.thruput.network/docs/) ·
[Community discussions](https://github.com/thruputchain/thruput-docs/discussions) ·
[Discord: #thruput](https://discord.com/channels/897514728459468821/1564948118162898954)
([join server](https://discord.gg/stellardev))

TypeScript client for the [Thruput](https://www.thruput.network/) blockchain.

It provides typed JSON-RPC actions, transaction construction and signing,
HTTP and mock transports, and generated contract bindings. Generated methods
share one descriptor API for invocations, typed views, root-receipt decoding,
returns, and contract exceptions. Generated events provide strict decoding,
named topic filters, and receipt extraction.

## Install

```sh
npm install @thruputchain/client
```

Requires Node.js 22.12.0 or newer. The package and its `@thruputchain/*`
dependencies are published to the public npm registry, so installs need no
authentication. If you previously pointed the `@thruputchain` scope at GitHub
Packages, remove that override from your `.npmrc`.

## Usage

This checkout pins RPC wire format **14.10.0** and accepts 14.x endpoints.
On nodes that advertise `getTransaction`, use `client.getTransaction({ transactionHash })`
to read the receipt and retained input in one request. The client checks the
input bytes against the requested hash. For a decoded transaction, use
`readTransaction(client, { transactionHash })` from `@thruputchain/client/actions`
instead. It also checks canonical XDR and returns `input.transaction` when
`input.status` is `"available"`.
Block queries require a node with the block-query index. `getBlockByHeight`
requires wire 14.9.0 or later for `outboundHash`. On older 14.x endpoints,
the SDK rejects this method with `rpcIncompatible` before sending the request.

RPC addresses, public keys, validator IDs and hashes use unprefixed,
case-sensitive base58. Opaque payloads
(including signed transactions, calldata, return data, storage keys, raw event
topics) retain `0x`-prefixed hex. Cursors are opaque strings, preserved unchanged.
Methods accept and return
typed byte arrays; they apply the encoding at the transport boundary.

All 64-bit and wider integers
are canonical decimal strings in JSON and `bigint` in the client API, including
heights, nanosecond timestamps, gas, mempool counts, wide server limits, and
airdrop retry intervals. Smaller bounded fields, such as page limits and event
sequence numbers, remain JSON numbers. Numeric JSON for wide fields is rejected,
even when the value is small. Live qualification requires a matching wire-14
CLI and runtime.

Pass heights as `bigint` (for example, `42n`). The actions serialize them as
decimal strings and validate protocol bounds. When persisting client results,
convert bigint fields explicitly to decimal strings; `JSON.stringify` does not
serialize bigint values by itself.

```ts
import { createThruputClient, futurenet, toBase58 } from "@thruputchain/client";

const client = await createThruputClient({
  cluster: futurenet(),
});

const tip = await client.getChainTip();
console.log(tip.blockHeight.toString(), toBase58(tip.blockHash));
```

### Discover a wallet or contract

```ts
import { getEffectiveContractSpec } from "@thruputchain/client/actions";
import { addressFromBase58 } from "@thruputchain/client";

const result = await getEffectiveContractSpec(client, {
  address: addressFromBase58("<base58-address>"),
  context: "root",
});
```

`getContractDeployment` reads explicit deployments only. `getEffectiveContract`
also resolves the configured network default for undeployed root invocations.
Use `context: "nested"` to exclude that fallback. Selection does not prove
authorization, execution, or historical code identity. Transaction-local
deployments are not part of this committed-state reading.

The spec helper validates the selected artifact's full hash, type, and size.
RV32 specs are artifact-bound. A recognized native DefaultWallet returns the
shared `nativeInterface`, which is a built-in description, not an artifact-bound
spec or proof of runtime code. Missing artifact data throws instead of reporting
contract absence.

### Read a committed block

```ts
const blockHeight = 42n;
const block = await client.getBlockByHeight({ blockHeight });
if (block !== null) {
  for await (const page of client.iterateTransactionsByBlock({
    blockHeight,
    start: { order: "ascending" },
    limit: 50,
  })) {
    console.log(page.transactions);
  }
}
```

References use unsigned hash order, not execution order. The walker checks
coverage for the target block, preserves the opaque cursor and rejects duplicate
or out-of-order rows. Completion covers that block only. A missing block returns
`null`; backend failures remain errors. Invalid cursors never restart the walk.
All reads accept `{ signal }` as the final argument.

Enable HTTP batching to group concurrent calls into one JSON-RPC array:

```ts
import { HttpTransport } from "@thruputchain/client";

const client = await createThruputClient({
  transport: new HttpTransport("https://rpc.example.com", {
    batch: true, // defaults to { maxSize: 100, waitMs: 0 }
  }),
});

const [tip, version] = await Promise.all([
  client.getChainTip(),
  client.getVersionInfo(),
]);
```

Batching is opt-in and requires an endpoint that accepts JSON-RPC arrays.
It reduces HTTP requests but does not guarantee a shared snapshot, execution
order, or atomicity. Await dependent calls separately. See `HttpTransportOptions`
in the API reference for timeout, cancellation, and error behavior.

Pass a cluster to fetch the endpoint's network identity during connection and
verify it against the cluster's `networkHash`, if supplied:

```ts
import { createThruputClient, futurenet, toBase58 } from "@thruputchain/client";

const client = await createThruputClient({
  cluster: futurenet(),
});

console.log(toBase58(client.network.networkHash));
```

`futurenet()` connects to Futurenet at `https://rpc.thruput.network`. Applications with an explicit
`rpcUrl`, `HttpTransport` URL, or environment configuration should update that
value to use the stable endpoint; upgrading the package preserves overrides.

Development clusters expose a typed airdrop action. It generates a
client nonce, calls the faucet once, then uses read-only status and receipt polling
when a pending response identifies a transaction:

```ts
const airdrop = await client.requestAirdrop({ recipient: accountAddress });
console.log(airdrop.transactionHash, airdrop.rawAmount);
```

Remote airdrops retain the faucet's per-recipient cooldown and share the
gateway's configured aggregate quota. Localnet has no hosted cooldown, but its
funding journal retains at most 1024 attempts per chain across `requestAirdrop`
and `dev_fundAccount`. It rejects new requests at capacity and keeps existing requests
available for reconciliation. The generated nonce is not persisted. For crash
recovery, generate and persist `clientNonce`, recipient and network hash before
calling `requestAirdrop({ recipient, clientNonce })`. Use `requestAirdropAttempt`
to control read-only observation yourself. Faucet errors and pending responses
without a transaction hash stop immediately with code `fundingStopped`. Its
`context.request.clientNonce` reconciles the attempt; a new nonce can fund twice.
The SDK never repeats the faucet request.

The predefined clusters are `mainnet`, `futurenet`, and `localnet`. Declare a
deployment-specific cluster inline, or use `defineCluster` when the descriptor
will be reused. Futurenet and localnet include default RPC URLs; pass `rpcUrl` to
override them. Mainnet has no default endpoint yet. Supply a `networkHash` when
the application must pin the protocol identity used for transaction signing.
`futurenet()` is unpinned by default; use `futurenet({ networkHash })` to pin it.
The deprecated `devnet()` helper and `DEVNET_RPC_URL` constant remain available
for existing applications. `devnet()` retains its legacy `name: "devnet"`;
`futurenet()` returns `name: "futurenet"`. Both use the same endpoint and capabilities.
Identity is checked at connection, not continuously after network resets.
Pass an explicit transport for custom headers or request handling. Omit
`cluster` to discover an endpoint without pinning a particular network. Both forms
validate wire 14 and advertised methods; declared capabilities must be advertised.

```ts
const client = await createThruputClient({
  cluster: {
    name: "private-devnet",
    rpcUrl: "https://rpc.example.com",
    capabilities: ["airdrop"],
  },
});
```

Common protocol types and constructors are available directly from
`@thruputchain/client`: addresses, hashes, block heights, gas amounts,
`ContractEntrypointID`, `Calldata`, `TimePoint`, and `InvokeFlagSet`. The client also
exports `Invocation`, `Transaction`, `SignedTransaction`, `InvokeFlag`, and
`ExecResult`. These are the original protocol definitions; the full protocol and
XDR API remains available from `@thruputchain/protocol`.

```ts
import { gasAmount, type ContractAddress } from "@thruputchain/client";
```

Generated contract bindings are exported separately. Each interface nests its
methods and their argument, result, and exception types under the major version
its entrypoints hash (`ERC20.v0_1.transfer`, `ERC20.v0_1.TransferArgs`); named
types, enum values, and event descriptors nest under the declaring crate and
major (`thruput_erc20_if.v0_1.events.TransferEvent`).

Use `Token`, `Nft` and `InterfaceDiscovery` for contracts that implement
`ThruputToken`, `ThruputNft` and `ThruputInterfaceDiscovery` on the wire.
`Token.v0_1.transfer` and `ERC20.v0_1.transfer` take the same arguments but
call different entrypoints. Check optional capabilities such as `TokenMint`
and `TokenMetadata` separately.

For the native token on `hog-devnode` `0.1.38-rc.4`, use `ERC20`. That
runtime does not implement `ThruputToken` at the native token address.

```ts
import { ERC20 } from "@thruputchain/client/contracts";

const balance = await ERC20.v0_1.getBalanceOf.view({
  client,
  address: tokenAddress,
  args: { addr: accountAddress },
});

const transfer = ERC20.v0_1.transfer.invocation(tokenAddress, gasLimit, {
  receiver: recipientAddress,
  amount: 1_000n,
});
```

### Exact amounts

Convert user input without floating-point arithmetic:

```ts
import { parseUnits, formatUnits } from "@thruputchain/client";

const amount = parseUnits("12.05", 2); // 1205n
console.log(formatUnits(amount, 2)); // "12.05"
```

Parsing rejects malformed input and excess precision rather than rounding.
Applications still check token positivity and size limits. See the
[amount guide](https://www.thruput.network/docs/typescript/reference/sdk/#exact-amounts-and-common-types)
for error handling and supported inputs.

### Cancellable reads

Pass request options to public actions and put `signal` inside generated view options:

```ts
const controller = new AbortController();
const { signal } = controller;
const tip = await client.getChainTip({}, { signal });
const balance = await ERC20.v0_1.getBalanceOf.view({
  client,
  address: tokenAddress,
  args: { addr: accountAddress },
  signal,
});
```

Call `controller.abort()` from the application's cleanup handler. Bound views also
accept a signal. `classifyReadError(error, { signal })` helps distinguish cancellation
from infrastructure failures; applications own retry policy. Canceling observation
does not cancel a transaction. See [read errors](https://www.thruput.network/docs/typescript/reference/sdk/#cancellation-and-read-errors).

### Inspect arguments

Use the descriptor for the known method to decode calldata:

```ts
const { receiver, amount } = ERC20.v0_1.transfer.decodeArgs(transfer.calldata);
```

`decodeArgs` returns typed arguments and rejects incomplete or trailing bytes.
It returns `undefined` for methods without arguments. Decoding does not verify the
target contract's behavior.

### Release diagnostics

```ts
const version = await client.getVersionInfo();
console.log(
  version.wireFormat,
  version.releaseVersion,
  version.bundleManifestDigest,
);
```

Release identity and bundle digest can be omitted;
they help diagnose installations. Use `wireFormat` for RPC compatibility decisions.

### Read after confirmation

Use the height from a successful receipt as a freshness floor for a single read:

```ts
const balance = await ERC20.v0_1.getBalanceOf.view({
  client,
  address: tokenAddress,
  args: { addr: accountAddress },
  minStateBlockHeight: receipt.blockHeight,
});
```

This requires a matching RPC wire format 14.1.1 endpoint and also works with `.viewOutcome()`, bound
views, and raw `client.simulateInvocation()`. The result must come from a committed snapshot at
or above that height. From wire format 14.6.1, if the floor is at or below the
committed tip, the server waits up to 2 s for its view to reach the floor. If the
view is still behind after the wait, or the floor is above the committed tip, the
read fails with `stateHeightUnavailable` (`NativeRpcErrorCode.StateHeightUnavailable`,
`-32012`) and the requested and observed heights. Older endpoints fail at once.
The error does not undo transaction confirmation. The SDK does not poll, wait, or
retry; your application decides how to handle a backend that is behind. Omit
`minStateBlockHeight` for an unconstrained read.

### Simulated authorization

Generated `.view()`, `.viewOutcome()` and `.viewRequest()` accept an optional
protocol `AuthClaim` as `assumedAuth`, including `account.authClaim`. The descriptor
converts it to the native typed request. Raw `simulateInvocation` accepts the
native `RpcAssumedAuth` object. Simulation assumes authorization; it does not verify
signatures or persist writes. Contract permission checks still run.

`caller` supplies a parent address. To simulate a root DefaultWallet invocation,
use the wallet's `address`, supply its matching `assumedAuth`, and omit `caller`.
Batch entries are independent invocations against the same state snapshot.

### Reads at one snapshot

Use `readViews` when several contract reads must use the same committed state:

```ts
const snapshot = await client.readViews({
  calls: [
    ERC20.v0_1.totalSupply.viewRequest({ address: tokenAddress }),
    ERC20.v0_1.getBalanceOf.viewRequest({
      address: tokenAddress,
      args: { addr: accountAddress },
    }),
  ],
  minStateBlockHeight: receipt.blockHeight,
});

const [supply, balance] = snapshot.results;
if (supply.kind === "return" && balance.kind === "return") {
  console.log(snapshot.stateBlockHeight, supply.value, balance.value);
}
```

Each tuple position retains its generated return and exception types. Results are
`return`, `abort`, `fault`, or `unsupported`, with events. Simulated writes stay within each call.
Omit `minStateBlockHeight` if no freshness floor is needed. The floor works as it
does for a single read: from wire format 14.6.1, the server waits up to 2 s for a
committed floor, then returns `stateHeightUnavailable` with requested and observed
heights. A floor above the committed tip fails at once. The request does not wait
for a new block; your application decides whether and when to retry.

This requires `simulateInvocations` (RPC wire format 14.1.1). Existing generated
bindings gain `viewRequest` through the runtime. The low-level API is
`client.simulateInvocations({ invocations, minStateBlockHeight })`. Neither API splits calls or falls back
to separate views. HTTP transport batching alone does not share snapshots.

Operators set batch limits; inspect `(await client.getServerLimits()).simulationBatch`
when you need the endpoint's policy. Per-call view and transport limits also
apply. The server retries an abandoned snapshot as a whole group, at most three
times. Its configured deadline bounds the response wait, but running backend
work can outlive it. Pass `{ signal }` as the second argument to cancel the
client's wait.

### Event and sender history

```ts
import { thruput_erc20_if } from "@thruputchain/client/contracts";
const { TransferEvent } = thruput_erc20_if.v0_1.events;
const page = await client.getContractEvents({
  event: TransferEvent,
  addresses: [tokenAddress],
  topics: { to: accountAddress },
  start: { order: "ascending", anchor: { kind: "atBeginning" } },
  limit: 20,
});
for (const transfer of page.events) {
  console.log(
    transfer.transactionHash,
    transfer.blockHeight,
    transfer.fields.amount,
  );
}
```

This makes one request. To continue, repeat filters and pass `cursor: page.nextCursor`
without `start`. Stop at `nextCursor: null`; an empty page can still have a cursor.
Typed event filters convert address topics to the token's fixed-byte representation.
`getTransactionsByRootAddress` returns transactions sent by the root address;
incoming transfers use the token's Transfer event.

`iterateEventPages` and `iterateTransactionsByRootAddress` start an explicit range
and retain its initial upper watermark W. They reject regressed coverage, duplicate
identities, out-of-order rows and cursor cycles. No retries, prefetching or silent
restart occur. Cursor-only continuation remains available on the raw RPC methods.

A range generator returns `HistoryCompletion` only when resumed after the terminal
page has been processed. For ascending walks, `completedThroughBlockHeight` is W;
it is absent if the starting height was above W. Descending completion is not an
ingestion checkpoint. Persist processed rows and the checkpoint together. Start the
next ascending range inclusively at W and deduplicate the boundary. Page bounds
are serving availability, not processed checkpoints. No cross-reset durability is
implied. Breaking or cancelling a walk produces no completed checkpoint.

`for await` discards a generator's return value. Use `.next()` when you need
`HistoryCompletion`; `processPage` below is your application's durable processing:

```ts
const pages = client.iterateEventPages({
  filters: [{ addresses: [tokenAddress] }],
  start: {
    order: "ascending",
    anchor: { kind: "atHeight", blockHeight: fromHeight },
  },
});
let completion;
for (;;) {
  const step = await pages.next();
  if (step.done) {
    completion = step.value;
    break;
  }
  await processPage(step.value);
}
```

Walkers retain seen identities and cursors, so memory grows with rows and pages.
Start near your saved checkpoint; use per-block transaction walks for large
transaction backfills. A page limit bounds each response, not the whole walk.

Local applications own their signing keys. A schema-5 local manifest contains
public allocations and a public faucet address; it cannot produce a signer.
Use `Ed25519Signer` with `createPubkeyAccount`, then request an airdrop or
supply its public key in the node's initial allocations. Stored CLI keys can be
exported explicitly through `thruput keys export`; never log that output.

## Errors

The client throws one error class, `ThruputError`. Identify an error by its
stable `code`, and read typed data from `context`. `isThruputError` checks
`name` and `code`, not `instanceof`, so it also works across realms and with
more than one copy of the package.

```ts
import { isThruputError } from "@thruputchain/client";

try {
  await ERC20.v0_1.getBalanceOf.view({
    client,
    address: tokenAddress,
    args: { addr: accountAddress },
    minStateBlockHeight: receipt.blockHeight,
  });
} catch (error) {
  if (
    isThruputError(error, "nativeRpcError") &&
    error.context.kind === "stateHeightUnavailable"
  ) {
    // The node is behind the requested height. Try again later.
  }
  throw error;
}
```

The transaction workflows attach `transaction` facts to every error after
signing: `hash`, `outcome`, `reason`, and, when known, `receipt` and the signed
`submission`. These workflows are the wallets' `executeAndWait`,
`executeCallsAndWait`, `deployContractAndWait`, and `sendInvocation`; a provider
wallet's `submitTransaction`; the `sendTransaction`, `sendInvocation`, and
`requestAirdrop` actions; `waitForTransactionReceipt`; and receipt decoding. The
raw RPC method `client.sendTransaction`, which a wallet also exposes, throws RPC
and transport errors without facts: you already hold the hash of the bytes you
sent. After narrowing to a transaction code, such as
`isThruputError(error, "transactionOutcomeUnknown")`, `error.transaction` is
always present. Decide what to do from `outcome` only:

| Outcome        | Meaning                                                                       |
| -------------- | ----------------------------------------------------------------------------- |
| `succeeded`    | The receipt shows success. The error is about a later step, such as decoding. |
| `failed`       | The receipt shows failed execution.                                           |
| `notSubmitted` | This call did not dispatch the transaction.                                   |
| `unknown`      | The client cannot know. Never send it again. Observe `hash` instead.          |

```ts
try {
  await wallet.executeAndWait(request);
} catch (error) {
  if (isThruputError(error) && error.transaction?.outcome === "unknown") {
    saveForLaterObservation(error.transaction.hash);
  }
  throw error;
}
```

`reason` tells you why the operation stopped, for example `timeout`,
`cancelled`, `nodeRejected`, or `persistenceFailed`. A node rejection keeps the
outcome `unknown`, because another node or path can still have the transaction.
`notSubmitted` covers this call only: if an earlier call sent the same bytes,
for example with the same explicit nonce and expiry, observe the original hash.

The client's messages never include the message of a cause from your callbacks
or signers; read it from `error.cause`. A provider wallet's error message is
forwarded as the `message` of its named code, such as `userRejected`, so treat
it like any other text from the wallet before you log it. Invalid arguments and
configuration, such as a wrong byte length, throw native errors (`Error`,
`TypeError`, or `RangeError`) before any network call. A call that you cancel
rejects with your `signal.reason`, and a request that times out rejects with a
`DOMException` named `TimeoutError`. Once a transaction is signed, both become a
`ThruputError` with `transaction` facts, reason `cancelled` or `timeout`.

Generated contract methods read their typed failure from an error with
`method.decodeError(error)`.

Custom transports report failures with the same class, for example
`new ThruputError("httpRequestFailed", message, { context, cause })`. Other
packages can add codes by augmenting the `ThruputErrorContext` interface.

## Native RPC client

`createRpcClient` exposes the native wire-14 methods directly. It validates the
wire version, configured methods and optional expected network before returning.
Requests use byte arrays and bigints; cursors remain opaque strings.

```ts
import { createRpcClient, HttpTransport } from "@thruputchain/client";

const rpc = await createRpcClient({
  transport: new HttpTransport("http://127.0.0.1:9545"),
  requiredMethods: ["getChainTip", "getBalance"],
});
const tip = await rpc.getChainTip();
const balance = await rpc.getBalance({ address: accountAddress });
```

Each method makes one RPC call. There are no retries, transaction signing or
receipt waits in this layer. Unknown response variants retain their original
payload in `UnsupportedRpcValue`; malformed known results throw code
`rpcValueInvalid`. Invalid local inputs throw code `rpcRequestInvalid` before
dispatch. A native error throws code `nativeRpcError`: `context.kind` names a
known, valid error and narrows `context.data`, or is `unrecognized`. Both keep
the complete raw error in `context.raw`. Neither authorizes retries. Transaction
evidence is compared with the requested hash. Malformed HTTP reply envelopes
throw code `rpcResponseInvalid` with the raw reply.
`refreshDiscovery()` performs only discovery reads and never replays writes.

### Local block and time control

A local `thruput node` that serves wire 14.6.0 or later advertises
`dev_produceBlock`, `dev_produceBlocks`, `dev_setNextBlockTimepoint`,
`dev_increaseTime` and `dev_setBlockDriver`, and from wire 14.7.0
`dev_setBlockTimeStep`. They produce blocks on request
(empty blocks included) and move block time forward, so a test of
time-dependent logic can cover days in seconds. Timepoints are Unix nanoseconds
as bigints, the value contracts read with `get_block_timepoint()`. Hosted
networks do not offer these methods.

```ts
const rpc = await createRpcClient({
  transport: new HttpTransport("http://127.0.0.1:9545"),
  requiredMethods: ["dev_increaseTime", "dev_produceBlock"],
});
const thirtyDays = 30n * 24n * 60n * 60n * 1_000_000_000n;
await rpc.dev_increaseTime({ nanoseconds: thirtyDays });
const block = await rpc.dev_produceBlock();
```

After a time change, later blocks continue from the new time.
`dev_setBlockTimeStep({ stepNanoseconds: 0n })` freezes the clock, and `{}`
returns it to the wall clock. From thruput CLI 0.47.0, a contract view runs at
the time the next block would get, so it sees a time change at once. A timepoint
earlier than the chain tip's is rejected (`-32602`). A result that contradicts
its request, such as a different pinned timepoint, throws code `rpcValueInvalid`.

## Wallet clients

Human address inputs use `parseAddress(text)`, which accepts base58 or a Thruput
`Z...` StrKey. `addressToStrkey(address)` formats the same bytes with the Z prefix.
Stellar `C...` addresses are rejected. Z does not distinguish Thruput networks;
select the intended cluster. RPC and wallet-provider identifiers remain base58.
Ed25519 public keys and seeds retain their G and S StrKey formats.

A wallet client binds account authorization and signers to an existing client:

```ts
import {
  createThruputClient,
  createPubkeyAccount,
  createWalletClient,
  futurenet,
  Ed25519Signer,
} from "@thruputchain/client";

const client = await createThruputClient({ cluster: futurenet() });
const signer = Ed25519Signer.fromSeed(secretKey);
const account = createPubkeyAccount({ signer, nonce: 0n });
const wallet = createWalletClient({ client, account });

await wallet.requestAirdrop();
const balance = await wallet.getBalance();
```

For local funding with an explicit raw amount, call `client.dev_fundAccount` once. Persist the request, network hash and public
faucet address before sending. An uncertain response does not authorize a repeat. The response carries
the admitted hash and exact signed bytes. Wait for a receipt to learn execution.
`requestAirdrop` retains its fixed amount and hosted behavior.

Pubkey accounts can also be authorized by an ML-DSA-65 (FIPS 204) key. The
account address commits to a hash of the scheme-tagged key, and each signed
transaction carries the key itself, so signatures and keys are larger
(3,309 and 1,952 bytes) but the flow is the same:

```ts
import { MlDsa65Signer, createPubkeyAccount } from "@thruputchain/client";

const signer = MlDsa65Signer.fromSeed(seed); // 32-byte seed
const account = createPubkeyAccount({ signer, nonce: 0n });
```

ML-DSA keys have no StrKey (`G...`/`S...`) form; those encodings remain
Ed25519-only.

Both built-in signers implement the same `Signer` interface and are created
the same way, with `Ed25519Signer.fromSeed` or `MlDsa65Signer.fromSeed`.

Use `createSourceAddressAccount` with the appropriate invocation adapter for
an existing account contract. Saved legacy contract-wallet identities remain
separate from the native bootstrap accounts.

Wallet clients prepare fresh transaction expiry and replay nonces, sign with
the account's configured signers, and submit transactions. Pubkey accounts use
the native-compatible DefaultWallet adapter automatically. The signing network
comes from a cluster-validated client's `networkHash`.
When binding an unqualified client, pass an explicit `networkHash` to
`createWalletClient`.

Choose a workload-specific root gas budget: it reserves scheduling capacity
against the sender's free native-token balance even though gas is not burned.
New storage also needs native-token deposits at the address that owns it. See
[gas and storage funding](#gas-and-storage-funding) before copying
budgets or sending a small first credit to a fresh address.

Source-address accounts expose `execute` when configured with an adapter:

```ts
const txHash = await wallet.execute({
  invocation: innerInvocation,
  gasLimit: walletGasLimit,
});
const receipt = await wallet.waitForTransactionReceipt(txHash);
```

Use `prepareExecution` to inspect the wrapped transaction before signing. Both
execution methods accept `nonce`, `blockExpiryHeight`, `expiryBlocks`, and
`contractsToDeploy` overrides.

Native wallets deploy through one atomic operation with an explicit funding
amount and an optional initializer. Prepare the deployment identity first, then
compose an initializer using the generated contract binding:

```ts
import { prepareContractDeployment } from "@thruputchain/client/wallet";
import { Counter } from "./generated/counter.js";

const deployment = prepareContractDeployment({
  deployer: wallet.account.address,
  contract: rv32Artifact,
});
const result = await wallet.deployContractAndWait(deployment, {
  gasLimit: deploymentGas,
  amount: authorizedFunding,
  initializer: Counter.v0_1.initialize.invocation(deployment.address, initGas, {
    initialValue: 42n,
  }),
});
```

`amount` is a raw native-token amount, chosen by the caller; `0n` skips the
transfer. The target's existing balance plus this amount must cover deployment
and initialized storage.
There is no automatic cost estimate or prefunding transaction. The initializer
must target the predicted address, sees the wallet as its caller, and returns no
value to the deployment client. An abort or fault rolls back all three steps.
Omit `initializer` when no call is required.

This API requires the unified native `DefaultWallet.v0_1.deploy` runtime ABI; older
nodes are unsupported and there is no two-transaction fallback. The legacy
DevWallet adapter supports calls, but rejects this deployment API. Provider
wallets accept the same deployment options and retain their explicit signing
and approval-persistence boundary.

The explicit root-invocation APIs remain available for advanced workflows:

```ts
const transaction = await wallet.prepareTransaction({
  invocation: rootInvocation,
  expiryBlocks: 100n,
});
const signed = await wallet.signTransaction(transaction);
// The raw RPC method: its errors have no `transaction` facts, so keep the hash.
const { transactionHash: submittedHash } = await wallet.sendTransaction({
  signedTransaction: serializeSignedTransaction(signed),
});

const txHash = await wallet.sendInvocation({ invocation: rootInvocation });
const receipt = await wallet.waitForTransactionReceipt(txHash);
```

`prepareTransaction` accepts explicit `nonce`, `blockExpiryHeight`,
`expiryBlocks`, and `contractsToDeploy` overrides. Without overrides it uses a
cryptographically random 64-bit nonce and expires 100 blocks after the current
chain tip.

The SDK includes `defaultWalletAdapter` and `devWalletAdapter`. Custom account
contracts can publish their generated binding and a structural adapter without
changing the SDK:

```ts
const customWalletAdapter = defineWalletInvocationAdapter({
  createRootInvocation(accountAddress, request: CustomWalletRequest) {
    return CustomWallet.v0_1.execute.invocation(
      accountAddress,
      request.gasLimit,
      {
        call: request.invocation,
        policy: request.policy,
      },
    );
  },
});
```

Wallet binding returns an independent object without changing the supplied public
client. Multiple accounts can share one public client. Use `executeAndWait` to
require successful execution, or `executeCallsAndWait` to also decode ordered,
typed child results. Provider-backed helpers require `onSigned` to persist signed
evidence before broadcast. Generated API docs describe the full lifecycle.

### Authorize wallet calls

Pass a grant descriptor in a typed call's `SignedToken` argument. This
example asks DefaultWallet to mint a native-token permit for the submitting
wallet, whose address is `spender`, to spend up to `amount` in this transaction.

```ts
import { gasAmount, mintToken } from "@thruputchain/client";
import { ERC20Permit } from "@thruputchain/client/contracts";
import { NATIVE_TOKEN_ADDRESS } from "@thruputchain/protocol";

const spend = ERC20Permit.v0_1.transferFromSigned.call({
  address: NATIVE_TOKEN_ADDRESS,
  gasLimit: gasAmount(500_000n),
  args: {
    grant: mintToken(NATIVE_TOKEN_ADDRESS, {
      spender,
      amount,
    }),
    receiver,
    amount,
  },
});
await wallet.executeCallsAndWait({
  calls: [spend],
  gasLimit: gasAmount(2_000_000n),
});
```

For a permit issued by a deployed SignedOp verifier, build its call from the
signed operation and pass a reference to its sole token output into the spend.
Include both calls in the same batch in producer-first order. The verifier's
own binding types the token as one of its grant types; narrow it to the one
the spend takes.

```ts
import { returnedToken } from "@thruputchain/client";
import { SignedOp } from "./generated/permit_wallet.js";

// `signed` is the `{ op, signature }` from the verifier's `signedOperation`;
// see Signed operations below.
const issue = SignedOp.v0_2.executeSignedOp.call({
  address: verifier,
  gasLimit: gasAmount(2_000_000n),
  args: signed,
});
const spendPermit = ERC20Permit.v0_1.transferFromSigned.call({
  address: NATIVE_TOKEN_ADDRESS,
  gasLimit: gasAmount(500_000n),
  args: { grant: returnedToken(issue).as("PermitGrant"), receiver, amount },
});
await wallet.executeCallsAndWait({
  calls: [issue, spendPermit],
  gasLimit: gasAmount(4_000_000n),
});
```

`mintToken` and `returnedToken` create off-chain descriptors. Pass the complete
typed calls to `executeCallsAndWait` so it receives their authorization. The wallet
mints the actual capabilities during execution, and child receipts decode
token positions as zero-byte `signedToken()` placeholders. To mint a nested
grant, put another `mintToken` descriptor in each signed-token field of the
parent payload. Supply every consumer and payload explicitly. Each signed-token
position that holds a `mintToken` descriptor mints its own grant. For an opaque
payload, provide a protocol node with `mintTokenFromNode`. For methods with
multiple or dynamic token outputs, use `returnedToken(call, index)` with the
position in the runtime's returned token list.

A descriptor fits only an argument of exactly its payload type. TypeScript
checks a `mintToken` payload against the argument's type. For an inline
payload object, it reports missing or extra fields; the encoder writes only the
fields of the argument's type. Write the descriptor in the call's arguments, or
name the type when you build it first:
`mintToken<PermitGrant>(token, { spender, amount })`. A returned token takes
its type from the producer, which has already encoded the payload. Tokens from
a producer that returns an opaque token, such as `SignedOp`, and the
`returnedToken(call, index)` form are not checked; the consumer checks the
token on chain. A reference stored as the plain `TokenReference` type fits only
an argument whose spec declares no payload type.

For raw invocations, supply `authorization: { mints, tokens }` to
`prepareExecution` or `executeAndWait`. In a raw batch,
`createDefaultWalletBatchInvocation` and the provider's
`prepareBatchExecution` take one ordered `tokens` list per invocation.
For a known DefaultWallet root, `describeDefaultWalletRequests` shows the
grants, calls, and their references before execution. Provider-backed
execution requires `onSigned` and a provider that announces
`"tokenAuthorization"` in `supportedMethods`. Otherwise, preparation and
signing fail with `walletMethodUnsupported` before the wallet shows a prompt.

### Gas and storage funding

Gas is not burned, but the declared root budget reserves scheduling capacity
against the sender's free native-token balance. Funding a target contract's
storage does not fund the sender's capacity. Use measured budgets for each workload; `walletGasLimit`
sums explicit child budgets and a calibrated overhead, without estimating gas.

A new native-token balance item needs a deposit at the recipient address. A
large enough first credit can fund it; a small credit can be excluded with a scheduler
`retry` outcome. The transfer example funds both accounts first
because its 1,000-unit credit cannot cover a new balance item's deposit.

The live funding test verifies an excluded 1,000-unit first credit, a successful
100,000-unit first credit with a deposit deduction, and a later 1,000-unit credit
without another balance-item deposit. It uses 500,000 child gas and 1,000,000 root
gas. Storage costs depend on runtime configuration.

A deployed contract's storage needs native tokens at its address too. The
native deployment API above transfers the explicit `amount` before deploying and optionally
initializing the contract in the same transaction. Size that amount for the code
and initialized storage, and budget root gas for the complete operation.

The standard ERC20 binding uses `adjustAllowance` with
`{ spender, difference }`, not `approve`. `difference` is signed: positive
increases the allowance, negative reduces it. Adjustments may merge with
concurrent spending and adjustments, so reading the current allowance and
submitting a delta cannot guarantee an exact target. To set an absolute
allowance, call `deleteAllowance({ spender })` and then `adjustAllowance` in
the same transaction: the delete's exclusive lock covers the following write,
so a concurrent change conflicts instead of interleaving. That lock does not
make an earlier off-chain read current. Interface 0.1.68 removed
`adjustAllowance`'s `exclusive` flag in favor of this pattern.
`deleteAllowance({ spender })` revokes an allowance, deletes its storage
entry, and emits `AllowanceDeleteEvent` with the stored amount removed.
`deleteBalance()` deletes the caller's empty balance entry and throws for a
nonzero balance. Allowance changes emit `AllowanceChangeEvent` with the signed
`difference`. Interface 0.1.68 has no `burn` method or `BurnEvent`, and amounts
are signed 128-bit integers in `0..=i128::MAX`.

A receipt proves commitment; inspect its `execution.result`. A `committed`
status always includes `blockHeight`, even when the receipt is not indexed yet.
`pending`, `retry`, and `dropped` can include a best-effort `recentFailure`
diagnostic with an `attemptBlockHeight` and `cause`. It may describe an earlier
attempt, not the scheduler's current attempt. The standalone `recentFailure`
status reports that diagnostic when the scheduler has no retained status.

A `retry` or `dropped` status has an `error` tagged by `source`. From wire
14.8.0, a `scheduler` or `executor` error can also have a `name`, for example
`insufficientNativeTokens`. Check `source` before you read `name`; each
source has its own names. A missing `name` means that the server has no name
for that code, or that the server is older than 14.8.0. An unfamiliar name or
source is an `UnsupportedRpcValue`. Read `name`, not `code`.

```ts
const status = await rpc.getTransactionStatus({ transactionHash });
if (
  !isUnsupportedRpcValue(status) &&
  status.status === "dropped" &&
  !isUnsupportedRpcValue(status.error) &&
  status.error.source === "scheduler" &&
  status.error.name === "insufficientNativeTokens"
) {
  // Add funds, then send the same signed bytes again before they expire.
}
```

The observer reports statuses through `onStatus` and retains them on timeout.
Once commitment is observed, later scheduler statuses cannot erase it. Failed
attempts, timeout, and cancellation do not prove nonexecution or permit automatic
resubmission. Preserve signed evidence and resume observing the original hash
instead of automatically re-signing.

## Signed operations

A signed operation authorizes an on-chain action off-chain: the signer signs a
`#[contract_type]` request together with the network, the verifying contract,
and a replay guard (a signer-chosen nonce plus an expiry height), and anyone
can submit it. The verifying contract implements the `SignedOp` interface and
checks the signature against the key it holds; nothing on the wire names the
signer. The `@thruputchain/client/signed-op` entrypoint is the client half.

The contract's spec names the request type: its `execute_signed_op` takes
`op: Operation<T>`. A generated binding exports `signedOperation`, already
bound to `T`; `defineSignedOperation({ spec })` does the same for any spec.

```ts
import { returnedToken } from "@thruputchain/client/contract";
import { ERC20Permit } from "@thruputchain/client/contracts";
import { randomNonce } from "@thruputchain/client/signed-op";
import { SignedOp, signedOperation } from "./generated/permit_wallet.js";

// Nothing on chain needs reading before signing: the contract consumes each
// (nonce, expiry) pair once, in any order, and forgets it after the expiry.
const { op, signature } = await signedOperation.sign(owner, {
  client, // or `network: networkHash`
  verifyingContract: walletAddress,
  blockExpiryHeight: currentHeight + 100n,
  nonce: randomNonce(),
  body: { case: "Permit", value: [{ token, spender, amount }] },
});

// Anyone may submit it. The wallet mints a token of one of several grant
// types; narrow it to the one the next call takes.
const issue = SignedOp.v0_2.executeSignedOp.call({
  address: walletAddress,
  gasLimit,
  args: { op, signature },
});
const spend = ERC20Permit.v0_1.transferFromSigned.call({
  address: token,
  gasLimit,
  args: { grant: returnedToken(issue).as("PermitGrant"), receiver, amount },
});
await wallet.executeCallsAndWait({ calls: [issue, spend], gasLimit: rootGas });
```

The standard `SignedOp` binding knows no request type: it takes
`Operation<Uint8Array>`, the body as encoded bytes, so a relayer can forward any
wallet's operation.

### Sign through a wallet provider

With an external wallet, ask it to sign instead. The wallet receives the body
as bytes, types it from the verifying contract's on-chain spec, shows the
decoded request, and signs. `signOperation` checks the signature against the
type you pass, so a binding that disagrees with the chain fails verification.

```ts
const walletClient = createProviderWalletClient({
  client,
  provider,
  account,
  networkHash,
});
const { op, signature } = await walletClient.signOperation(signedOperation, {
  verifyingContract: walletAddress,
  blockExpiryHeight: currentHeight + 100n,
  nonce: randomNonce(),
  body: { case: "Permit", value: [{ token, spender, amount }] },
});
```

It needs a provider that lists `"signOperation"` in `supportedMethods`. A
wallet implementing the method types the request with
`describeSignedOperationRequest`, which reads the spec, decodes the body, and
returns the decoded request and the bytes to sign. It throws
`signedOperationUntyped` for a request it cannot type; refuse that request.

`signedOperationPreimage` exposes the exact bytes a signature covers, for
signers this package does not drive.

## Examples

- [`chain-tip.ts`](https://github.com/thruputchain/thruput-sdk-ts/blob/main/examples/chain-tip.ts) connects to Futurenet and reads its latest block.
- [`transfer-native-token.ts`](https://github.com/thruputchain/thruput-sdk-ts/blob/main/examples/transfer-native-token.ts) funds two pubkey accounts and transfers native tokens on Futurenet.
- [`view-native-token-balance.ts`](https://github.com/thruputchain/thruput-sdk-ts/blob/main/examples/view-native-token-balance.ts) reads an explicitly supplied public account’s native-token balance.
- [`deploy-counter.ts`](https://github.com/thruputchain/thruput-sdk-ts/blob/main/examples/deploy-counter.ts) deploys and calls a Counter contract through DefaultWallet.

See the [examples guide](https://github.com/thruputchain/thruput-sdk-ts/blob/main/examples/README.md) for local-node setup and configuration.

Use the root entrypoint for the client and common runtime APIs. Focused
entrypoints are available for transactions, transports, contract runtime
helpers, generated standard contracts, signers, and standalone actions.

## What's in this repo

- `src/client.ts` — async `createThruputClient` factory for unqualified and cluster-validated clients.
- `src/actions/` — RPC actions grouped by namespace:
  - `public/` — chain, account, contract-view, event, and transaction queries.
  - `wallet/` — write methods (`sendTransaction`).
- `src/transaction/` — transaction build, serialize, and sign helpers.
- `src/contract/` — reusable codecs, typed method and event descriptors, fixed-length values, and contract spec helpers.
- `src/contracts/` — generated standard contract bindings exported through `@thruputchain/client/contracts`.
- `src/transport/` — `HttpTransport` (JSON-RPC over HTTP) and `MockTransport` for tests.
- `src/signers/` — `Signer` interface, `Ed25519Signer` (ed25519 via `@noble/ed25519`), and `MlDsa65Signer` (ML-DSA-65 via `@noble/post-quantum`).
- `src/signedOp/` — off-chain signing of `SignedOp` operations: preimage construction and payload binding, plus the generated `SignedOp` binding re-exported from `src/contracts/signed_op.ts`.
- `src/types/rpc.ts` — typed RPC request/response shapes.
- `specs/native-openrpc.json` — Rust-owned native OpenRPC snapshot; `scripts/regen-openrpc.sh` refreshes it with recorded provenance. `npm run rpc:check` verifies generated codecs and types; `src/rpc/client.test.ts` checks every method’s named params and results.
- `docs/api/` — generated TypeDoc output from `npm run docs` (ignored by git; see [API docs](#api-docs)).
- `Caddyfile` and `Staticfile` — configure the static host that serves the generated `docs/api/`; they are not part of the published package.

## Subpath exports

The package exposes focused entry points alongside the root: `./transaction`,
`./transport`, `./contract`, `./contracts`, `./signers`, `./actions`,
`./signed-op`, `./wallet`, and `./provider`.

Browser wallets use the framework-neutral [wallet provider contract](https://www.thruput.network/docs/typescript/reference/wallet-provider/). See [Wallet Integration](https://www.thruput.network/docs/typescript/wallet-integration/) for discovery, connection, and the prepare/sign/persist/submit flow.
`./provider` exports wire types, strict validation, and multi-wallet discovery.
`./wallet` exports the existing local-signer wallet API and
`createProviderWalletClient`, with separate prepare, sign, and submit steps so apps
can persist the canonical transaction hash before requesting broadcast.
Wallets report numeric EIP-1193 codes on the wire, and `createProviderWalletClient`
turns each into a named code with the number in `context.providerCode`: for
example, 4001 becomes `isThruputError(error, "userRejected")`.

### Atomic batches with an external wallet

Providers can advertise `supportedMethods: ["getCapabilities"]` alongside
`info`, `request`, and `on`. This leaves existing session and identity objects
unchanged. Older SDKs ignore the optional discovery field. Without it, new SDKs
use legacy single-call behavior without sending an unknown request to the bridge.

`getCapabilities` takes `{ account, networkHash }` and returns the same scope
plus `atomicBatch: { maxCalls }`, or `atomicBatch: null` when unsupported.
The current DefaultWallet limit is 16 calls. The provider must verify origin,
account, and network authorization without prompting. Provider code 4200 also
means unsupported; other failures and malformed responses remain errors.

An external `ProviderWalletClient` exposes `getCapabilities()` and
`prepareBatchExecution({ invocations, gasLimit, ...transactionOptions })`.
The adapter rechecks the session and capability limit when preparing a batch.
It creates one root DefaultWallet execution and copies the ordered call inputs
before asynchronous work. Each call has its own gas limit; the root budget must
cover the calls and wallet overhead.

Use the existing sign, persist, and submit sequence for the resulting transaction.
Decode the root receipt with `DefaultWallet.v0_1.execute.decodeReceipt(receipt)`;
its `value` contains one return payload per call, in order. Decode each payload
with that call's generated `decodeReturn` method. A failed inner call rolls back
the batch. A successfully enqueued request can still fail during later queue
processing, which is a separate transaction and outcome.

A provider that shows every auth-token grant and forwarded token before signing
adds `"tokenAuthorization"` to `supportedMethods`. The SDK sends transactions
with grants only to such a provider. Older SDKs ignore the name.

Choose legacy execution before signing when batching is unsupported. Never turn
a rejection or uncertain batch submission into automatic individual retries.
Recover an uncertain submission through its original saved transaction hash.

## Documentation

- [TypeScript SDK guide](https://www.thruput.network/docs/typescript/reference/sdk/) and the
  [end-to-end tutorial](https://www.thruput.network/docs/tutorials/work-with-thruput-from-typescript/)
  on the Thruput developer site.
- [JSON-RPC API reference](https://www.thruput.network/docs/reference/json-rpc-api/) for the
  methods behind each action.
- The TypeDoc API reference is generated from this package's entry points with
  `npm run docs` (see [API docs](#api-docs)).

## API docs

Generate local API reference docs with TypeDoc:

```sh
npm run docs
```

The generated HTML is written to `docs/api/`. That directory is ignored and should not be committed.

To validate that API docs still build without writing output:

```sh
npm run docs:check
```

The API reference is generated from the package's public entry points, matching the root and subpath exports listed above.

## Developing

Use Node.js 24 (see `.nvmrc`) and npm. Every dependency installs anonymously
from the public npm registry:

```sh
npm ci
```

Before opening a pull request, run the checks listed under
[Scripts](#scripts); CI runs the same set. Report vulnerabilities as described
in [SECURITY.md](SECURITY.md), not through public issues.

## Scripts

- `npm run build` — bundle ESM, CommonJS, source maps, and declarations with `tsdown`.
- `npm test` / `npm run test:watch` — run `vitest`.
- `npm run typecheck` — `tsc --noEmit`.
- `npm run test:package-boundary` — compile a consumer fixture against the built package declarations.
- `npm run test:smoke` — load every built package entrypoint as ESM and CommonJS.
- `npm run test:integration` — build the package and test it against an isolated real local node (Linux).
- `npm run test:integration:cli-transfer` — build the package and read back a CLI transfer from an existing node.
- `npm run contracts:generate` — regenerate all checked-in contract bindings from pinned specs.
- `npm run contracts:check` — verify generated bindings match their pinned specs and generator.
- `npm run docs` — generate TypeDoc API reference HTML in `docs/api/`.
- `npm run docs:check` — validate TypeDoc generation without writing output.
- `npm run format` / `format:check` — `prettier`.

### Live integration tests

The wallet provider contract is now version `2.0.0`. Account addresses, public
keys, network hashes and transaction hashes use case-sensitive, unprefixed
base58. Transaction and signed-transaction XDR remain canonical `0x` hex,
with binary signatures intact.

Run on Linux with Node 24. See
[`scripts/integration-versions.json`](scripts/integration-versions.json) for the
CLI, devnode and wire format pins. The harness installs the pinned public
devnode unless you supply a runtime override.

While that file sets `cliSourceCommit`, no released CLI is qualified: CI builds
the CLI from that commit of `thruputchain/thruput-tools` instead. To match it
locally, check that commit out, run
`GROUNDHOG_SOURCE_COMMIT=<commit> cargo build --release --locked -p thruput`,
and set `THRUPUT_CLI` to `target/release/thruput` and
`THRUPUT_CLI_SOURCE_COMMIT` to the commit.

Without a source pin, CI installs the CLI from crates.io. To match it locally,
run `cargo install thruput@<version> --locked` with the pinned CLI version.

```sh
npm run test:integration
```

The harness checks that the executable runs and starts a fresh node on an OS-assigned
loopback port. The host must provide the devnode's native runtime libraries;
CI uses the same Ubuntu 26.04 Namespace profile as the RPC repository. Tests
import the built package and check connection, local funding, a native-token
transfer, receipts, events, contract views, and RPC errors. `npm test` remains node-independent.

The tools smoke harness can also create a transfer and run the SDK readback
check against its existing node:

```sh
THRUPUT_CLI_TRANSFER_RESULT=/absolute/path/to/result.json npm run test:integration:cli-transfer
```

This command reads the harness's transfer evidence and checks the receipt,
event, balance and network identity. The tools harness owns the node lifecycle;
the normal integration command always starts its own node and runs its suite.

The transfer workflow also checks grouped reads and view freshness, an
authenticated wallet simulation, and recovery of admitted local-funding bytes
after a lost response. This profile requires wire 14.1.1, base58 identifiers
and ML-DSA-65 pubkey accounts.

An explicit `THRUPUT_CLI` must match the configured version and any configured
source pin. The harness verifies the serving RPC version and wire version, and
checks source identity when a source pin is configured.
For an unpinned local candidate, set `THRUPUT_ALLOW_LOCAL_CANDIDATE=1` together
with `THRUPUT_CLI`. Runtime, wire and protocol overrides also require this mode;
CI rejects them. An explicit devnode skips runtime installation. Use
`HOGD_PROTOCOL_OVERRIDE` only for a compatible runtime with a different handshake
token. Qualification logs record these deviations.

The harness isolates configuration and state, stops its child processes, and
retains logs and node state on failure at the printed temporary path. Set
`THRUPUT_INTEGRATION_LOG_DIR` to retain logs at a chosen location; CI uploads
them as `live-node-logs`.

The matching devnode must support unified native deployment. The standard integration
run requires atomic funding, deployment, initialization and state readback to
pass. To qualify another matching runtime, start a disposable node and run the
built package tests against its reported URL and manifest:

```sh
npm run build
THRUPUT_RPC_URL=http://127.0.0.1:9545 \
THRUPUT_RUNTIME_MANIFEST=/absolute/path/to/runtime-manifest.json \
node --test --test-concurrency=1 tests/integration/live-node.test.mjs
```

Client creation checks network identity, wire version and supported methods.
The tests fail on unsupported runtimes; they do not fall back.

Block-query qualification uses the same CLI and runtime pins.
It starts an isolated interval-driven node, submits known
transactions, compares both page orders with their receipts, checks empty blocks,
parent linkage and the canonical tip hash, and rejects zero limits:

```sh
npm run test:integration:blocks
```

Use the same optional `HOGD_PROTOCOL_OVERRIDE` rule as above. This profile requires
wire 14.1.1 and fails on unsupported nodes. The final native tools/runtime artifact
set must pass both profiles before this SDK is released. Unit tests do not qualify
a live node. `scripts/regen-openrpc.sh` imports a reviewed Rust-generated wire-14
snapshot or generator via explicit source path and commit; it does not install an
older released generator.

For local funding recovery, retain the original request before sending it.
A known `localFundingUnresolved` error can preserve `transactionHash` and exact
`signedTransaction` evidence. Inspect the hash through read-only status/receipt
calls. Neither an uncertain response nor a later rejection authorizes a new nonce,
replacement transaction or automatic funding repeat.

## Publishing

The manual release workflow publishes to public npm and defaults to dry-run.
See [RELEASING.md](RELEASING.md) for authentication, release order, and retries.

Published versions are immutable. Use a new version for each release.

## License

[Apache License 2.0](LICENSE). Copyright 2026 Stellar Development Foundation.
