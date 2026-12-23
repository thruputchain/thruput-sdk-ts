import type {
  AirdropResponse,
  AirdropSucceeded,
  ChainConfig,
  ExecutionConfig,
  StorageCosts,
  ClusterHasCapability,
  Cluster,
  ConnectedThruputClient,
  ContractMethod,
  ContractViewOutcome,
  ExecutableWalletClient,
  ThruputClient,
  WalletClient,
  WalletExecutionRequest,
  WalletInvocationAdapter,
} from "@thruputchain/client";
import {
  createThruputClient,
  HttpTransport,
  type HttpBatchOptions,
  createPubkeyAccount,
  Ed25519Signer,
  createSourceAddressAccount,
  createWalletClient,
  prepareContractDeployment,
  type DeploymentOptions,
  defineCluster,
  defaultWalletAdapter,
  defineWalletInvocationAdapter,
  devnet,
  futurenet,
  devWalletAdapter,
  localnet,
  mainnet,
  parseUnits,
  formatUnits,
  isThruputError,
  ThruputError,
  type ThruputErrorCode,
  type TransactionFacts,
  contractAddress,
  blockHeight,
  sha256Hash,
  networkHash,
  gasAmount,
  contractEntrypointID,
  calldata,
  timePoint,
  invokeFlagSet,
  InvokeFlag,
  ExecResult,
  getContract,
  classifyReadError,
  type ReadErrorKind,
  type ContractAddress,
  type GasAmount,
  type NetworkHash,
  type BlockHeight,
  type SHA256Hash,
  type ContractEntrypointID,
  type Calldata,
  type TimePoint,
  type InvokeFlagSet,
  type Invocation,
  type Transaction,
  type SignedTransaction,
} from "@thruputchain/client";
import type { Transport } from "@thruputchain/client/transport";

async function futurenetBoundary(transport: Transport) {
  const cluster = futurenet();
  const name: "futurenet" = cluster.name;
  const capability: "airdrop" = cluster.capabilities[0];
  const client = await createThruputClient({ cluster, transport });
  const wallet = createWalletClient({
    client,
    account: createPubkeyAccount({
      signer: Ed25519Signer.fromSeed(new Uint8Array(32)),
    }),
  });
  const funding: AirdropSucceeded = await wallet.requestAirdrop();
  void [name, capability, funding];
}

import type {
  BlockTransactionQuery,
  TransactionRefPage,
} from "@thruputchain/client";

import { ERC20 as BatchERC20Versions } from "@thruputchain/client/contracts";
import {
  getContractEvents,
  iterateEventPages,
  readViews,
} from "@thruputchain/client/actions";

async function typedSnapshotBoundary(
  transport: Transport,
  address: ContractAddress,
  authClaim: import("@thruputchain/protocol").AuthClaim,
) {
  const BatchERC20 = BatchERC20Versions.v0_1;
  const client = await createThruputClient({ transport });
  const bound = getContract({ binding: BatchERC20, address, client });
  const single = await BatchERC20.totalSupply.view({
    assumedAuth: authClaim,
    client,
    address,
    minStateBlockHeight: 42n,
  });
  const singleValue: bigint = single.value;
  void singleValue;
  const boundOutcome = await bound.totalSupply.viewOutcome({
    minStateBlockHeight: 42n,
  });
  if (boundOutcome.kind === "return") {
    const value: bigint = boundOutcome.value;
    void value;
  }
  await bound.totalSupply.view({ minStateBlockHeight: 42n });
  const prepared = BatchERC20.totalSupply.viewRequest({
    address,
    assumedAuth: authClaim,
  });
  const constrainedEntry = { ...prepared, minStateBlockHeight: 42n };
  // @ts-expect-error a prepared entry cannot carry a group constraint
  await client.readViews({ calls: [constrainedEntry] });
  await client.simulateInvocation({
    ...prepared.request,
    minStateBlockHeight: 42n,
  });
  const singleInput = { address, minStateBlockHeight: 42n };
  // @ts-expect-error prepared calls cannot carry a freshness floor, including through variables
  BatchERC20.totalSupply.viewRequest(singleInput);
  // @ts-expect-error bound prepared calls cannot carry a freshness floor
  bound.totalSupply.viewRequest({ minStateBlockHeight: 42n });
  const transactionInput = { ...singleInput, gasLimit: gasAmount(123n) };
  // @ts-expect-error read freshness cannot leak into transaction options
  BatchERC20.totalSupply.call(transactionInput);
  const singleRequest = { ...prepared.request, minStateBlockHeight: 42n };
  // Runtime strict validation rejects this extra field from a structurally compatible variable.
  await client.simulateInvocations({ invocations: [singleRequest] });
  await BatchERC20.totalSupply.view({
    client,
    address,
    // @ts-expect-error heights are bigint, never JSON numbers at the public client boundary
    minStateBlockHeight: 42,
  });
  const result = await readViews(client, {
    calls: [
      BatchERC20.totalSupply.viewRequest({ address }),
      BatchERC20.transfer.viewRequest({
        address,
        args: { receiver: address, amount: 1n },
      }),
    ],
  });
  const [supply, transfer] = result.results;
  if (supply.kind === "return") {
    const value: bigint = supply.value;
    void value;
    // @ts-expect-error a supply result is not a string
    const wrong: string = supply.value;
    void wrong;
  }
  if (transfer.kind === "return") {
    const value: void = transfer.value;
    void value;
  }
  // @ts-expect-error getBalanceOf requires its generated argument object
  BatchERC20.getBalanceOf.viewRequest({ address });
  // @ts-expect-error no arguments are accepted by totalSupply
  BatchERC20.totalSupply.viewRequest({ address, args: {} });
}
void typedSnapshotBoundary;
import {
  defineContractMethod,
  fixedBytes,
} from "@thruputchain/client/contract";
import type { ContractSpec, SignedToken } from "@thruputchain/client/contract";
import {
  ERC20,
  ERC20Metadata,
  InterfaceDiscovery,
  Nft,
  type NftEvent,
  Token,
  TokenBalanceCleanup,
  type TokenEvent,
  DefaultWallet,
  DevWallet,
  decodeERC20Event,
  decodeNftEvent,
  decodeTokenEvent,
  default_wallet,
  thruput_erc20_if,
} from "@thruputchain/client/contracts";
import type { BitMap, Weight } from "@thruputchain/protocol";
import type { Signer } from "@thruputchain/client/signers";
import {
  SignedOp,
  defineSignedOperation,
  randomNonce,
  signedOperationPreimage,
} from "@thruputchain/client/signed-op";
import type {
  Operation,
  SignedOperation,
  SignedOperationType,
} from "@thruputchain/client/signed-op";
import {
  discoverWalletProviders,
  registerWalletProvider,
  parseWalletSession,
  type WalletAccount as ProviderAccount,
  type WalletProvider,
  type SignTransactionResult,
  type SubmitTransactionResult,
} from "@thruputchain/client/provider";
import {
  createProviderWalletClient,
  type ProviderWalletClient,
  type WalletAccount as LocalWalletAccount,
} from "@thruputchain/client/wallet";

function blockQueryBoundary(
  transport: Transport,
  client: ThruputClient,
): Promise<TransactionRefPage>[] {
  const query: BlockTransactionQuery = {
    blockHeight: 1n,
    start: { order: "ascending" },
    limit: 50,
  };
  return [client.getTransactionsByBlock(query)];
}
void blockQueryBoundary;

async function eventPagesBoundary(
  client: ThruputClient,
  transport: Transport,
  address: ContractAddress,
  signal: AbortSignal,
) {
  const query = {
    event: thruput_erc20_if.v0_1.events.TransferEvent,
    addresses: [address],
    topics: { to: address },
    start: { order: "ascending", anchor: { kind: "atBeginning" } } as const,
    limit: 20,
  };
  const page = await client.getContractEvents(query, { signal });
  const directPage: typeof page = await getContractEvents(client, query, {
    signal,
  });
  const amount: bigint = page.events[0]!.fields.amount;
  const receiver: ContractAddress = page.events[0]!.topics.to;
  const name: "TransferEvent" = page.events[0]!.name;
  const height: bigint = page.events[0]!.blockHeight;
  const rawQuery = {
    filters: [thruput_erc20_if.v0_1.events.TransferEvent.filter(query)],
    start: { order: "ascending", anchor: { kind: "atBeginning" } } as const,
  };
  const pages: AsyncIterable<import("@thruputchain/client").EventPage> =
    client.iterateEventPages(rawQuery, { signal });
  const directPages: typeof pages = iterateEventPages(client, rawQuery, {
    signal,
  });
  await client.getContractEvents({
    ...query,
    // @ts-expect-error Topic names come from the selected descriptor.
    topics: { missing: address },
  });
  await client.getContractEvents({
    ...query,
    // @ts-expect-error Address topics cannot be bigint values.
    topics: { to: 1n },
  });
  const mint = await client.getContractEvents({
    event: thruput_erc20_if.v0_1.events.MintEvent,
    addresses: [address],
    start: { order: "ascending", anchor: { kind: "atBeginning" } },
  });
  // @ts-expect-error Mint events have no from topic.
  mint.events[0]!.topics.from;
  void [directPage, amount, receiver, name, height, directPages];
}
void eventPagesBoundary;

async function chainConfigBoundary(
  client: ThruputClient,
  transport: Transport,
) {
  const config: ChainConfig = await client.getChainConfig();
  const direct: ChainConfig = await client.getChainConfig();
  const execution: ExecutionConfig | undefined = config.execution;
  if (execution) {
    const costs: StorageCosts = execution.storageCosts;
    const balanceDeposit: bigint = costs.balanceCost;
    const height: bigint = execution.observedTip.blockHeight;
    const limit: number | undefined =
      execution.effectiveLimits.maxRv32MemoryBytes;
    void [balanceDeposit, height, limit];
  }
  void direct;
}
void chainConfigBoundary;

const units: bigint = parseUnits("12.05", 2);
const batchOptions: HttpBatchOptions = { maxSize: 100, waitMs: 0 };
const subpathBatchOptions: import("@thruputchain/client/transport").HttpBatchOptions =
  batchOptions;
const batchedTransport: Transport = new HttpTransport("https://rpc.example", {
  batch: subpathBatchOptions,
});
const batchedResult: Promise<string> =
  batchedTransport.request<string>("example");
void batchedResult;
const primitiveValues: [
  ContractAddress,
  BlockHeight,
  SHA256Hash,
  NetworkHash,
  GasAmount,
  ContractEntrypointID,
  Calldata,
  TimePoint,
  InvokeFlagSet,
] = [
  contractAddress(new Uint8Array(32)),
  blockHeight(1n),
  sha256Hash(new Uint8Array(32)),
  networkHash(sha256Hash(new Uint8Array(32))),
  gasAmount(1n),
  contractEntrypointID(new Uint8Array(8)),
  calldata(new Uint8Array()),
  timePoint(1n),
  invokeFlagSet(BigInt(InvokeFlag.ReadOnly)),
];
const protocolValues: [
  import("@thruputchain/protocol").ContractAddress,
  import("@thruputchain/protocol").BlockHeight,
  import("@thruputchain/protocol").SHA256Hash,
  import("@thruputchain/protocol").NetworkHash,
  import("@thruputchain/protocol").GasAmount,
  import("@thruputchain/protocol").ContractEntrypointID,
  import("@thruputchain/protocol").Calldata,
  import("@thruputchain/protocol").TimePoint,
  import("@thruputchain/protocol").InvokeFlagSet,
] = primitiveValues;
const clientValues: typeof primitiveValues = protocolValues;
void clientValues;

function transactionTypeIdentity(
  values: [Invocation, Transaction, SignedTransaction, ExecResult],
) {
  const protocolTypes: [
    import("@thruputchain/protocol").Invocation,
    import("@thruputchain/protocol").Transaction,
    import("@thruputchain/protocol").SignedTransaction,
    import("@thruputchain/protocol").ExecResult,
  ] = values;
  const clientTypes: typeof values = protocolTypes;
  return clientTypes;
}
void transactionTypeIdentity;
const executionResult: import("@thruputchain/protocol").ExecResult =
  ExecResult.ExecResultOK;
void executionResult;
const readErrorKind: ReadErrorKind = classifyReadError(
  new Error("unknown failure"),
);
void readErrorKind;
const formattedUnits: string = formatUnits(units, 2);
void formattedUnits;

// Errors: one class, typed context per code, transaction facts, and augmentation.
declare module "@thruputchain/client" {
  interface ThruputErrorContext {
    boundaryTestFailed: { readonly step: string };
  }
}
function errorBoundary(error: unknown) {
  if (isThruputError(error, "amountInvalid")) {
    const kind: "malformed" | "precision" = error.context.kind;
    void kind;
  }
  if (isThruputError(error) && error.code === "nativeRpcError") {
    if (error.context.kind === "transactionInvalid") {
      const admission: "notAttempted" = error.context.data.admission;
      void admission;
    }
  }
  const facts: TransactionFacts | undefined = isThruputError(error)
    ? error.transaction
    : undefined;
  if (isThruputError(error, "transactionOutcomeUnknown")) {
    const required: TransactionFacts = error.transaction;
    void required;
  }
  if (facts?.outcome === "unknown") {
    const hash: Uint8Array = facts.hash;
    void hash;
  }
  const custom = new ThruputError("httpRequestFailed", "request failed", {
    context: { endpoint: "https://rpc.example", method: "getChainTip" },
    cause: error,
  });
  // @ts-expect-error httpRequestFailed requires its context
  void new ThruputError("httpRequestFailed", "request failed");
  // @ts-expect-error an added code with required fields requires its context
  void new ThruputError("boundaryTestFailed", "step failed");
  const augmented = new ThruputError("boundaryTestFailed", "step failed", {
    context: { step: "setup" },
  });
  const step: string = augmented.context.step;
  const code: ThruputErrorCode = custom.code;
  void [step, code];
}
void errorBoundary;

async function typedExecutionBoundary(
  wallet: ProviderWalletClient,
  address: ContractAddress,
  gas: GasAmount,
  client: ThruputClient,
) {
  const transfer = ERC20.v0_1.transfer.call({
    address,
    gasLimit: gas,
    args: { receiver: address, amount: 1n },
  });
  const transferArgs: ERC20.v0_1.TransferArgs = ERC20.v0_1.transfer.decodeArgs(
    transfer.invocation.calldata,
  );
  const walletArgs: DefaultWallet.v0_1.ExecuteArgs =
    DefaultWallet.v0_1.execute.decodeArgs(
      DefaultWallet.v0_1.execute.invocation(address, gas, {
        mints: [],
        calls: [],
      }).calldata,
    );
  const noArgs: void = ERC20.v0_1.getBalance.decodeArgs(new Uint8Array());
  void [transferArgs, walletArgs, noArgs];
  const token = getContract({ binding: ERC20.v0_1, address, client });
  const signal = new AbortController().signal;
  await token.getBalanceOf.view({ args: { addr: address }, signal });
  await client.getChainTip({ signal });
  const readKind: ReadErrorKind = classifyReadError(new Error(), { signal });
  void readKind;
  const boundArgs: ERC20.v0_1.TransferArgs = token.transfer.decodeArgs(
    transfer.invocation.calldata,
  );
  token.transfer.call({
    gasLimit: gas,
    // @ts-expect-error Binding an address must preserve bigint argument types.
    args: { receiver: address, amount: "1" },
  });
  // @ts-expect-error Decoded arguments must retain their original types.
  const invalidAmount: string = boundArgs.amount;
  void invalidAmount;
  const balance = ERC20.v0_1.getBalanceOf.call({
    address,
    gasLimit: gas,
    args: { addr: address },
  });
  const result = await wallet.executeCallsAndWait(
    { calls: [transfer, balance] as const, gasLimit: gas },
    {
      onSigned: async (pending) => {
        const hash: string = pending.hash;
        void hash;
      },
    },
  );
  const values: readonly [void, bigint] = result.values;
  // @ts-expect-error The second call returns a bigint, not a string.
  const wrong: string = result.values[1];
  // @ts-expect-error Typed calls require the generated arguments.
  ERC20.v0_1.transfer.call({ address, gasLimit: gas });
  void values;
  void wrong;
}
void typedExecutionBoundary;

async function providerBoundaryTypecheck(
  client: ThruputClient,
  provider: WalletProvider,
  invocation: Invocation,
  persist: (signed: SignTransactionResult) => Promise<void>,
): Promise<void> {
  const stop = discoverWalletProviders((discovered) => {
    const version: "2.0.0" = discovered.info.version;
    void version;
  }, new EventTarget());
  const unregister = registerWalletProvider(provider, new EventTarget());
  const session = parseWalletSession(
    await provider.request({ method: "connect" }),
  );
  const account: ProviderAccount | undefined = session.accounts[0];
  if (!account) return;
  const wallet: ProviderWalletClient = createProviderWalletClient({
    client,
    provider,
    account,
    networkHash: session.networkHash,
  });
  const tx: Transaction = await wallet.prepareExecution({
    invocation,
    gasLimit: invocation.gas_limit,
  });
  const signed: SignTransactionResult = await wallet.signTransaction(tx);
  await persist(signed);
  const result: SubmitTransactionResult =
    await wallet.submitTransaction(signed);
  const hash: string = result.hash;
  // @ts-expect-error Provider accounts are not raw-signer accounts.
  const local: LocalWalletAccount = account;
  // @ts-expect-error The provider does not expose arbitrary-byte signing.
  provider.request({ method: "signMessage", params: { message: "0x00" } });
  // @ts-expect-error The adapter deliberately has no implicit sign-and-submit action.
  wallet.execute({ invocation, gasLimit: invocation.gas_limit });
  wallet.dispose();
  stop();
  unregister();
  void hash;
  void local;
}

async function packageBoundaryTypecheck(
  client: ThruputClient,
  address: ContractAddress,
  recipient: ContractAddress,
  gasLimit: GasAmount,
  event: { topics: Uint8Array[]; data: Uint8Array },
): Promise<void> {
  const transfer: ContractMethod<
    { receiver: ContractAddress; amount: bigint },
    void,
    unknown
  > = ERC20.v0_1.transfer;
  const version = await client.getVersionInfo();
  const releaseVersion: string | undefined = version.releaseVersion;
  const bundleManifestDigest: string | undefined = version.bundleManifestDigest;
  void [releaseVersion, bundleManifestDigest];
  const transferArgs: ERC20.v0_1.TransferArgs = {
    receiver: recipient,
    amount: 1n,
  };
  const tokenArgs: Token.v0_1.TransferArgs = transferArgs;
  Token.v0_1.transfer.invocation(address, gasLimit, tokenArgs);
  TokenBalanceCleanup.v0_1.deleteBalance.invocation(address, gasLimit);
  Nft.v0_1.ownerOf.viewRequest({
    address,
    args: { tokenId: fixedBytes(new Uint8Array(32), 32) },
  });
  InterfaceDiscovery.v0_1.supportsInterface.viewRequest({
    address,
    args: { interfaceId: fixedBytes(new Uint8Array(8), 8) },
  });
  const invocation: Invocation = transfer.invocation(
    address,
    gasLimit,
    transferArgs,
  );

  const balance = await ERC20.v0_1.getBalanceOf.view({
    client,
    address,
    args: { addr: recipient },
  });
  const outcome: ContractViewOutcome<bigint, unknown> =
    await ERC20.v0_1.getBalanceOf.viewOutcome({
      client,
      address,
      args: { addr: recipient },
    });

  ERC20Metadata.v0_1.symbol.invocation(address, gasLimit);
  thruput_erc20_if.v0_1.events.AllowanceChangeEvent.filter({
    addresses: [address],
    topics: { owner: address },
  });
  const transferTopics: thruput_erc20_if.v0_1.events.TransferEventFilter = {
    to: { oneOf: [recipient] },
  };
  thruput_erc20_if.v0_1.events.TransferEvent.filter({
    addresses: [address],
    topics: transferTopics,
  });
  decodeERC20Event(event);
  const tokenEvent: TokenEvent | null = decodeTokenEvent(event);
  const nftEvent: NftEvent | null = decodeNftEvent(event);
  void [tokenEvent, nftEvent];
  const mintTopics: thruput_erc20_if.v0_1.events.MintEventFilter = {
    to: recipient,
  };
  const deleteTopics: thruput_erc20_if.v0_1.events.AllowanceDeleteEventFilter =
    { spender: recipient };
  thruput_erc20_if.v0_1.events.MintEvent.filter({
    addresses: [address],
    topics: mintTopics,
  });
  thruput_erc20_if.v0_1.events.AllowanceDeleteEvent.filter({
    addresses: [address],
    topics: deleteTopics,
  });

  const executeSignedOp: ContractMethod<
    SignedOp.v0_2.ExecuteSignedOpArgs,
    SignedToken,
    unknown
  > = SignedOp.v0_2.executeSignedOp;
  const transferOperation: SignedOperationType<{ amount: bigint }> =
    defineSignedOperation<{ amount: bigint }>({ spec: {} as ContractSpec });
  const signedOperation: Promise<SignedOperation<{ amount: bigint }>> =
    transferOperation.sign({} as Signer, {
      client: { network: { networkHash: {} as NetworkHash } },
      verifyingContract: address,
      blockExpiryHeight: 0n,
      nonce: randomNonce(),
      body: { amount: 1n },
    });
  const operation: Operation<{ amount: bigint }> = (await signedOperation).op;
  void executeSignedOp;
  void operation;
  void signedOperationPreimage;

  void invocation;
  void balance.value;
  void outcome.kind;
  void defineContractMethod;

  const attempt: Promise<AirdropResponse> = client.requestAirdropAttempt(
    {
      recipient,
      clientNonce: new Uint8Array(16),
    },
    {
      signal: new AbortController().signal,
    },
  );
  const airdrop: Promise<AirdropSucceeded> = client.requestAirdrop({
    recipient,
  });
  void attempt;
  void airdrop;
}

function clusterBoundaryTypecheck(
  transport: Transport,
  recipient: ContractAddress,
): void {
  const dev = devnet();
  const local = localnet();
  const production = mainnet();
  const custom = defineCluster({
    name: "private-devnet",
    rpcUrl: "https://rpc.example.com",
    capabilities: ["airdrop"],
  });

  const devCapability: "airdrop" = dev.capabilities[0];
  const localSupportsAirdrop: ClusterHasCapability<typeof local, "airdrop"> =
    true;
  const mainnetSupportsAirdrop: ClusterHasCapability<
    typeof production,
    "airdrop"
  > = false;
  const widenedSupportsAirdrop: ClusterHasCapability<Cluster, "airdrop"> =
    false;
  const mixedSupportsAirdrop: ClusterHasCapability<
    typeof dev | typeof production,
    "airdrop"
  > = false;
  const customCapability: "airdrop" = custom.capabilities[0];
  const connected: Promise<ConnectedThruputClient<typeof dev>> =
    createThruputClient({ cluster: dev, transport });
  const defaultConnected: Promise<ConnectedThruputClient<typeof dev>> =
    createThruputClient({ cluster: dev });

  connected.then((client) => client.requestAirdrop({ recipient }));
  createThruputClient({ cluster: production, transport }).then((client) => {
    // @ts-expect-error Mainnet clients do not expose airdrop actions.
    client.requestAirdrop({ recipient });
  });

  void devCapability;
  void localSupportsAirdrop;
  void mainnetSupportsAirdrop;
  void widenedSupportsAirdrop;
  void mixedSupportsAirdrop;
  void customCapability;
  void connected;
  void defaultConnected;
}

function walletBoundaryTypecheck(
  client: ThruputClient,
  address: ContractAddress,
  signer: Signer,
  allowedKeys: BitMap,
  requiredWeight: Weight,
  invocation: Invocation,
  transaction: Transaction,
  networkHash: NetworkHash,
): void {
  const account = createSourceAddressAccount({
    address,
    signers: [{ signer, publicKeyId: 0n }],
    allowedKeys,
    requiredWeight,
  });
  const wallet: WalletClient<ThruputClient, typeof account> =
    createWalletClient({ client, account, networkHash });

  wallet.getBalance();
  wallet.getBalance({ address });
  wallet.requestAirdrop();
  wallet.prepareTransaction({
    invocation,
    nonce: 1n,
  });
  wallet.signTransaction(transaction);
  wallet.sendInvocation({ invocation });
  // @ts-expect-error Source-address clients need an explicit invocation adapter.
  wallet.execute({ invocation, gasLimit: invocation.gas_limit });

  const devWallet = createWalletClient({
    client,
    account,
    networkHash,
    invocationAdapter: devWalletAdapter,
  });
  devWallet.execute({ invocation, gasLimit: invocation.gas_limit });

  const pubkeyAccount = createPubkeyAccount({ signer });
  const pubkeyWallet: ExecutableWalletClient<
    ThruputClient,
    typeof pubkeyAccount
  > = createWalletClient({ client, account: pubkeyAccount, networkHash });
  pubkeyWallet.prepareExecution({
    invocation,
    gasLimit: invocation.gas_limit,
  });
  const deployment = prepareContractDeployment({
    deployer: pubkeyWallet.account.address,
    contract: new Uint8Array([1]),
  });
  const deploymentOptions: DeploymentOptions = {
    gasLimit: invocation.gas_limit,
    amount: 0n,
  };
  pubkeyWallet.prepareDeployment(deployment, deploymentOptions);
  // @ts-expect-error Deployment requires an explicit amount.
  pubkeyWallet.prepareDeployment(deployment, {
    gasLimit: invocation.gas_limit,
  });

  interface CustomRequest extends WalletExecutionRequest {
    readonly policy: "custom";
  }
  const customAdapter: WalletInvocationAdapter<CustomRequest> =
    defineWalletInvocationAdapter({
      createRootInvocation: (_address, request: CustomRequest) =>
        request.invocation,
    });
  createWalletClient({
    client,
    account,
    networkHash,
    invocationAdapter: customAdapter,
  }).execute({
    invocation,
    gasLimit: invocation.gas_limit,
    policy: "custom",
  });

  const call: default_wallet.v0_1.$interface.WalletCall = {
    target: address,
    entrypoint: fixedBytes(invocation.entrypoint, 8),
    gas_limit: invocation.gas_limit,
    calldata: invocation.calldata,
    tokens: [],
  };
  DefaultWallet.v0_1.execute.invocation(address, invocation.gas_limit, {
    mints: [],
    calls: [call],
  });
  DevWallet.v0_1.doAction.invocation(address, invocation.gas_limit, {
    invocationBytes: invocation.calldata,
  });
  void defaultWalletAdapter;
  void default_wallet.v0_1.$interface.WalletError.EmptyCallList;
}

void packageBoundaryTypecheck;
void clusterBoundaryTypecheck;
void walletBoundaryTypecheck;
void providerBoundaryTypecheck;

// Native calls retain named requests and byte/bigint results across the built boundary.
import {
  createRpcClient,
  UnsupportedRpcValue,
  type RpcClient,
  type RpcParams,
} from "@thruputchain/client";
async function nativeConsumer(rpc: RpcClient) {
  const receipt = await rpc.getTransactionReceipt({
    transactionHash: new Uint8Array(32),
  });
  if (
    receipt &&
    !(receipt.execution instanceof UnsupportedRpcValue) &&
    receipt.execution.result === "return"
  ) {
    const bytes: Uint8Array = receipt.execution.returnData;
    const height: bigint = receipt.blockHeight;
    void [bytes, height];
  }
  await rpc.getTransactionsByRootAddress({
    address: new Uint8Array(32),
    cursor: "0x01",
  });
  const conflictingPosition = {
    address: new Uint8Array(32),
    cursor: "0x01",
    start: { order: "ascending", anchor: { kind: "atBeginning" } },
  } as const;
  // @ts-expect-error Initial and continuation positions are exclusive.
  await rpc.getTransactionsByRootAddress(conflictingPosition);
  // @ts-expect-error Wide values are bigints in the SDK.
  await rpc.getBlockByHeight({ blockHeight: 1 });
}
// Grant descriptors keep their type-only brand across the built entry points.
import {
  mintToken,
  returnedToken,
  type TokenReference,
} from "@thruputchain/client";
import {
  ERC20Permit,
  TokenPermit,
  type thruput_erc20_permit_if,
  type thruput_token_permit_if,
} from "@thruputchain/client/contracts";
import {
  contractAddress as grantAddress,
  gasAmount as grantGas,
} from "@thruputchain/protocol";

function grantBoundaryTypecheck(
  issuePermit: ContractMethod<
    void,
    SignedToken<thruput_erc20_permit_if.v0_1.PermitGrant>,
    never
  >,
) {
  const address = grantAddress(new Uint8Array(32));
  const options = { address, gasLimit: grantGas(1n) };
  const permit = mintToken<thruput_erc20_permit_if.v0_1.PermitGrant>(address, {
    spender: address,
    amount: 1n,
  });
  const tokenPermit = mintToken<thruput_token_permit_if.v0_1.PermitGrant>(
    address,
    { spender: address, amount: 1n },
  );
  TokenPermit.v0_1.transferFromSigned.call({
    ...options,
    args: { grant: tokenPermit, receiver: address, amount: 1n },
  });
  ERC20Permit.v0_1.deleteAllowanceSigned.call({
    ...options,
    // @ts-expect-error a named grant fits only its exact payload type
    args: { grant: permit },
  });
  const reference: TokenReference = returnedToken(issuePermit.call(options));
  ERC20Permit.v0_1.transferFromSigned.call({
    ...options,
    // @ts-expect-error a reference that lost its payload type is not unchecked
    args: { grant: reference, receiver: address, amount: 1n },
  });
}

const namedParams: RpcParams = { blockHeight: "1" };
void [createRpcClient, nativeConsumer, namedParams, grantBoundaryTypecheck];
