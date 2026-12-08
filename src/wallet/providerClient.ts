import { isBytes } from "@noble/hashes/utils.js";
import {
  AuthClaimType,
  CryptographicScheme,
  codec,
  contractAddress,
  deserialize,
  ed25519PublicKey,
  ed25519Signature,
  networkHash as toNetworkHash,
  serialize,
  sha256Hash,
  type Invocation,
  type Transaction,
  type GasAmount,
} from "@thruputchain/protocol";
import { fixedFromBase58, hashFromBase58, toBase58 } from "../encoding.js";
import {
  submitAndObserve,
  createSubmissionEvidence,
  assertTransactionSuccess,
  decodeExecution,
  type CallResults,
  type ExecutionResult,
} from "./execution.js";
import { validateExecutionWait } from "./executionWait.js";
import type { ContractCall } from "../contract/method.js";
import type { WaitForTransactionReceiptOptions } from "../actions/public/waitForTransactionReceipt.js";
import {
  deploymentRequest,
  decodeDeployment,
  type ContractDeployment,
  type DeploymentOptions,
} from "./deployment.js";
import type { CoreThruputClient } from "../client.js";
import { fromHex0x, toHex0x } from "../actions/hex.js";
import { pubkeyAccountPreimage } from "../derivation/pubkeyAccount.js";
import { prepareTransaction } from "../actions/wallet/prepareTransaction.js";
import { isThruputError } from "../errors/thruputError.js";
import { providerError, toAppError } from "./providerErrors.js";
import {
  isCancellation,
  reasonAfterDispatch,
  reasonBeforeDispatch,
  transactionNotSubmitted,
  transactionOutcomeUnknown,
} from "./transactionErrors.js";
import { withTransactionFacts } from "../errors/transaction.js";
import {
  type WalletProviderError,
  assertWalletTransaction,
  parseProviderRequest,
  parseSignTransactionResult,
  parseSubmitTransactionResult,
  parseTransactionHex,
  parseSignedTransactionHex,
  parseWalletAccount,
  parseWalletNetworkHash,
  parseWalletProvider,
  parseWalletProviderError,
  parseWalletSession,
  parseWalletCapabilities,
  type WalletCapabilities,
  verifySignOperationResult,
  verifySignTransactionResult,
  type ProviderRequest,
  type SignTransactionResult,
  type SubmitTransactionResult,
  type WalletAccount,
  type WalletProvider,
} from "../provider/index.js";
import type { PrepareExecutionRequest } from "./client.js";
import {
  defaultWalletAdapter,
  createDefaultWalletBatchInvocation,
  type WalletBatchExecutionRequest,
} from "./invocationAdapter.js";
import { compileCallAuthorization } from "./authorization.js";
import { hasDefaultWalletAuthorization } from "../actions/public/decodeWalletRequests.js";
import type {
  SignedOperation,
  SignedOperationFields,
  SignedOperationType,
} from "../signedOp/operation.js";

/** Root options and ordered calls for atomic provider-wallet execution. */
export type PrepareBatchExecutionRequest = WalletBatchExecutionRequest &
  Omit<PrepareExecutionRequest, "invocation" | "authorization">;

/** Exact signed evidence available before broadcasting. Persist on the original network. */
export interface PendingWalletTransaction extends SignTransactionResult {
  readonly account: WalletAccount;
  readonly networkHash: string;
}

/** Lifecycle controls. Cancellation can prevent dispatch; it never cancels a broadcast already sent. */
export interface ProviderExecutionOptions {
  /** Await durable application persistence before submitting; rejection prevents broadcast. */
  onSigned: (pending: PendingWalletTransaction) => void | Promise<void>;
  /** Shared submission/receipt budget after signing and persistence; network identity is pinned. */
  wait?: WaitForTransactionReceiptOptions;
}

/** Typed calls executed atomically through DefaultWallet. */
export interface ExecuteCallsRequest<T extends readonly ContractCall[]> {
  /** Typed calls. Their `SignedToken` arguments are the only source of grants. */
  calls: T;
  gasLimit: GasAmount;
  contractsToDeploy?: PrepareExecutionRequest["contractsToDeploy"];
  expiryBlocks?: bigint;
  /** Not accepted: grants come only from the calls' arguments. */
  authorization?: never;
}

/** External wallet binding. Network hash uses unprefixed, case-sensitive base58. */
export interface CreateProviderWalletClientOptions {
  /**
   * RPC client connected to and verified against the application's expected network.
   * A validated client identity must match `networkHash`; an unqualified
   * CoreThruputClient requires the caller to verify its RPC network separately.
   */
  client: CoreThruputClient;
  /** Live external provider with an already authorized session. */
  provider: WalletProvider;
  /** Wire pubkey account from the provider subpath, snapshotted at construction. */
  account: WalletAccount;
  /** Trusted application network identity: 32-byte base58; must match the session exactly. */
  networkHash: string;
}

/**
 * Explicit prepare/sign/persist/submit flow without access to a raw signer.
 * Errors are `ThruputError`s with named codes: provider code 4001 becomes
 * `userRejected`, and the others become `wallet*` codes, with the wire code in
 * `context.providerCode`. Allows one in-flight operation; concurrent calls fail
 * with code `walletRequestPending` (provider code -32002). Checks
 * `getSession` before each operation and permanently invalidates on every `change`,
 * a failed session read, or a mismatched session. Dispose and recreate after a
 * change or reconnect; there is no automatic reconnect or retry.
 *
 * @see https://www.thruput.network/docs/typescript/wallet-integration/
 */
export interface ProviderWalletClient {
  /** Prepare a root deployment, preserving the explicit signing boundary. */
  prepareDeployment(
    deployment: ContractDeployment,
    options: DeploymentOptions,
  ): Promise<Transaction>;
  /** Persist approved evidence, deploy once, and verify the committed address. */
  deployContractAndWait(
    deployment: ContractDeployment,
    options: DeploymentOptions,
    controls: ProviderExecutionOptions,
  ): Promise<
    ExecutionResult & {
      address: import("@thruputchain/protocol").ContractAddress;
    }
  >;
  /** Prepare, sign, persist, submit once, then observe a successful receipt. */
  executeAndWait(
    request: PrepareExecutionRequest,
    options: ProviderExecutionOptions,
  ): Promise<ExecutionResult>;
  /** Execute an ordered atomic batch and decode typed child results. */
  executeCallsAndWait<T extends readonly ContractCall[]>(
    request: ExecuteCallsRequest<T>,
    options: ProviderExecutionOptions,
  ): Promise<ExecutionResult & { values: CallResults<T> }>;
  /** Read fresh account/network capabilities; only provider code 4200 falls back to unsupported. */
  getCapabilities(): Promise<WalletCapabilities>;
  /**
   * Prepare one atomic batch after checking support. Does not sign or submit.
   * Auth-token grants require a provider that announces `"tokenAuthorization"`.
   */
  prepareBatchExecution(
    request: PrepareBatchExecutionRequest,
  ): Promise<Transaction>;
  /**
   * Prepare a transaction using the default-wallet wrapper and existing nonce and
   * expiry handling. Generates a random transaction nonce when none is supplied;
   * this is separate from the account-derivation nonce. Snapshots input before
   * asynchronous work and enforces the unsigned size bound. Does not sign or submit.
   * Auth-token grants require a provider that announces `"tokenAuthorization"`.
   */
  prepareExecution(request: PrepareExecutionRequest): Promise<Transaction>;
  /**
   * Request approval and sign without broadcasting. Snapshots the unsigned bytes,
   * checks the account claim, and verifies exact bytes, strict network-bound
   * signature, and canonical hash with {@link verifySignTransactionResult}.
   * A transaction with auth-token grants requires a provider that announces
   * `"tokenAuthorization"`; otherwise it fails before any provider request.
   * Once a new request passes local transaction and account-claim validation, it
   * clears the previous approval before awaiting the session or provider. Failure
   * or user rejection does not restore that approval. Only the latest successfully
   * verified result can be submitted; invalid provider results invalidate the adapter.
   * Await durable persistence of the result,
   * account, and network before calling {@link submitTransaction}.
   */
  signTransaction(transaction: Transaction): Promise<SignTransactionResult>;
  /**
   * Submit the exact signed bytes and hash of this adapter's latest approval.
   * Consumes approval before requesting broadcast, including when that request
   * fails; the adapter never retries. Returns a broadcast acknowledgement, not an
   * execution receipt, and verifies its hash against the approved result.
   *
   * Every failure has `transaction` facts. When `transaction.outcome` is
   * `unknown`, the bytes may have been broadcast: keep the persisted hash and
   * query status/receipt on the original network; do not automatically prepare,
   * sign, or execute a replacement transaction. A timeout, session change, or
   * invalid response can occur after broadcast. See the factory's persistence example.
   */
  submitTransaction(
    signed: SignTransactionResult,
  ): Promise<SubmitTransactionResult>;
  /**
   * Ask the wallet to sign a `SignedOp` operation with this account's key,
   * for this adapter's network. Requires a provider that announces
   * `"signOperation"`; otherwise it fails before any provider request.
   *
   * The wallet receives the body as bytes and types it from the verifying
   * contract's on-chain spec, so `type` must be bound to the same request type:
   * a binding's `signedOperation`, or `defineSignedOperation({ spec })`. The
   * signature is verified over the preimage `type` builds, so a wallet that
   * typed the request differently fails verification and invalidates the
   * adapter. Snapshots `request` before asynchronous work. Signing never
   * broadcasts and does not touch a pending transaction approval.
   *
   * @returns The same value `type.sign` returns for a local signer.
   */
  signOperation<TBody>(
    type: SignedOperationType<TBody>,
    request: SignedOperationFields<TBody>,
  ): Promise<SignedOperation<TBody>>;
  /**
   * Idempotently unsubscribe and permanently invalidate this adapter, clearing its
   * approval. Does not revoke provider permission or cancel pending requests.
   * A late response cannot reactivate the adapter. Use provider `disconnect` to
   * revoke permission; create a new adapter for a later authorized session.
   */
  dispose(): void;
}

/**
 * Synchronously bind a pubkey provider account without modifying the RPC client.
 * Does not connect or request permission: first await provider `connect` and
 * validate its session. Snapshots account/network configuration, validates account
 * derivation and any validated client network identity, and subscribes to changes.
 * Supply the application's trusted expected network hash, not a value adopted from
 * the wallet. The RPC client must be connected to and verified against that same
 * network. Every native client carries a discovered network identity, checked here.
 * See {@link ProviderWalletClient} for invalidation and concurrency rules.
 * Providers own signing UI deadlines. Execution controls bound submission and
 * observation after signing; they cannot cancel a broadcast already sent.
 *
 * @example
 * Await an application-owned `onSigned` callback to durably save the signed result
 * and its original account/network before broadcasting. If saving fails, submission
 * is never requested.
 * `expectedNetworkHash` comes from trusted application configuration, and `client`
 * must already be connected to and verified against that network.
 *
 * ```ts
 * import type { CoreThruputClient } from "@thruputchain/client";
 * import {
 *   parseWalletSession,
 *   parseWalletNetworkHash,
 *   type SignTransactionResult,
 *   type WalletAccount,
 *   type WalletProvider,
 * } from "@thruputchain/client/provider";
 * import {
 *   createProviderWalletClient,
 *   type PrepareExecutionRequest,
 * } from "@thruputchain/client/wallet";
 *
 * async function sendWithWallet(
 *   client: CoreThruputClient,
 *   provider: WalletProvider,
 *   expectedNetworkHash: string,
 *   request: PrepareExecutionRequest,
 *   onSigned: (pending: SignTransactionResult & {
 *     account: WalletAccount;
 *     networkHash: string;
 *   }) => Promise<void>,
 * ) {
 *   const networkHash = parseWalletNetworkHash(expectedNetworkHash);
 *   const session = parseWalletSession(await provider.request({ method: "connect" }));
 *   if (session.networkHash !== networkHash) {
 *     throw new Error("Wallet network does not match the application network");
 *   }
 *   const account = session.accounts[0];
 *   if (!account) throw new Error("No authorized account");
 *   const wallet = createProviderWalletClient({
 *     client, provider, account, networkHash,
 *   });
 *   try {
 *     const transaction = await wallet.prepareExecution(request);
 *     const signed = await wallet.signTransaction(transaction);
 *     await onSigned({ ...signed, account, networkHash });
 *     // On submit failure, recover using the saved hash and original network.
 *     return await wallet.submitTransaction(signed);
 *   } finally {
 *     wallet.dispose();
 *   }
 * }
 * ```
 *
 * @see https://www.thruput.network/docs/typescript/wallet-integration/
 * @see https://www.thruput.network/docs/typescript/reference/wallet-provider/
 */
export function createProviderWalletClient(
  options: CreateProviderWalletClientOptions,
): ProviderWalletClient {
  const { client } = options;
  let provider: WalletProvider, account: WalletAccount, networkHash: string;
  try {
    provider = parseWalletProvider(options.provider);
    account = parseWalletAccount(options.account);
    networkHash = parseWalletNetworkHash(options.networkHash);
  } catch (error) {
    throw toAppError(error);
  }
  if (toBase58(client.discovery.network.networkHash) !== networkHash)
    throw providerError(4901, "Client and provider network hashes differ");
  if ("network" in client) {
    const network = client.network;
    if (
      !network ||
      typeof network !== "object" ||
      !("networkHash" in network) ||
      !isBytes(network.networkHash) ||
      toBase58(network.networkHash) !== networkHash
    ) {
      throw providerError(4901, "Client and provider network hashes differ");
    }
  }
  const preparationAccount = {
    address: contractAddress(fixedFromBase58(account.address, 32)),
    authClaim: {
      claim_type: AuthClaimType.kPubkeySignature,
      pubkey_preimage: pubkeyAccountPreimage(
        {
          scheme: CryptographicScheme.Ed25519,
          ed25519: ed25519PublicKey(fixedFromBase58(account.publicKey, 32)),
        },
        BigInt(account.nonce),
      ),
    },
  } as const;
  const providerRequest = provider.request.bind(provider);
  const supportsCapabilities =
    provider.supportedMethods?.includes("getCapabilities") ?? false;
  const supportsTokenAuthorization =
    provider.supportedMethods?.includes("tokenAuthorization") ?? false;
  const supportsSignOperation =
    provider.supportedMethods?.includes("signOperation") ?? false;
  const operationNetwork = toNetworkHash(
    sha256Hash(fixedFromBase58(networkHash, 32)),
  );
  let invalidated = false;
  let busy = false;
  let sessionSnapshot: string | undefined;
  let approved: SignTransactionResult | undefined;
  // Hashes this adapter has dispatched. The same transaction can be approved
  // again, and its hash does not cover signatures, so a later failure for one
  // of these hashes is never notSubmitted.
  const sent = new Set<string>();
  const invalidate = () => {
    invalidated = true;
    approved = undefined;
  };
  const unsubscribe = provider.on("change", invalidate);
  if (typeof unsubscribe !== "function") {
    throw providerError(
      -32603,
      "Provider did not return an unsubscribe function",
    );
  }
  let disposed = false;

  function assertActive(): void {
    if (invalidated)
      throw providerError(
        4100,
        "Wallet session changed or adapter was disposed",
      );
  }

  async function request(
    value: ProviderRequest,
    onDispatch?: () => void,
    signal?: AbortSignal,
  ): Promise<unknown> {
    signal?.throwIfAborted();
    assertActive();
    try {
      // Mark the handoff only after local guards, with no await before the provider call.
      onDispatch?.();
      return await providerRequest(value);
    } catch (error) {
      let failure: WalletProviderError | undefined;
      try {
        failure = parseWalletProviderError(error);
      } catch {
        // Reported below as a disconnected provider.
      }
      const code = failure?.code ?? 4900;
      if ([4100, 4900, 4901].includes(code)) invalidate();
      throw providerError(
        code,
        failure?.message ?? "Wallet provider request failed",
      );
    }
  }

  async function checkSession(): Promise<void> {
    try {
      const value = await request({ method: "getSession" });
      assertActive();
      let session;
      try {
        session = parseWalletSession(value);
      } catch {
        throw providerError(-32603, "Invalid provider session");
      }
      if (session.networkHash !== networkHash) {
        throw providerError(4901, "Wallet network changed");
      }
      if (
        !session.accounts.some(
          (entry) =>
            entry.address === account.address &&
            entry.publicKey === account.publicKey &&
            entry.nonce === account.nonce,
        )
      ) {
        throw providerError(4100, "Wallet account is not authorized");
      }
      const snapshot = JSON.stringify(session);
      if (sessionSnapshot !== undefined && sessionSnapshot !== snapshot) {
        throw providerError(4100, "Wallet session changed");
      }
      sessionSnapshot = snapshot;
    } catch (error) {
      invalidate();
      throw error;
    }
  }

  async function run<T>(operation: () => Promise<T>): Promise<T> {
    assertActive();
    if (busy)
      throw providerError(-32002, "Another wallet operation is pending");
    busy = true;
    try {
      const result = await operation();
      assertActive();
      return result;
    } catch (error) {
      // Wire parsers throw WalletProviderError; apps see the named codes.
      throw toAppError(error);
    } finally {
      busy = false;
    }
  }

  async function readCapabilities(): Promise<WalletCapabilities> {
    await checkSession();
    if (!supportsCapabilities) {
      return Object.freeze({
        account: account.address,
        networkHash,
        atomicBatch: null,
      });
    }
    let value: unknown;
    try {
      value = await request({
        method: "getCapabilities",
        params: { account: account.address, networkHash },
      });
    } catch (error) {
      if (!isThruputError(error, "walletMethodUnsupported")) throw error;
      value = { account: account.address, networkHash, atomicBatch: null };
    }
    assertActive();
    let capabilities: WalletCapabilities;
    try {
      capabilities = parseWalletCapabilities(value);
      if (
        capabilities.account !== account.address ||
        capabilities.networkHash !== networkHash
      )
        throw new Error("Capability scope mismatch");
    } catch {
      invalidate();
      throw providerError(-32603, "Invalid provider capabilities");
    }
    await checkSession();
    assertActive();
    if (capabilities.atomicBatch) Object.freeze(capabilities.atomicBatch);
    return Object.freeze(capabilities);
  }

  /** Send grants only to a provider that announces it shows them before signing. */
  function assertTokenAuthorization(root: Invocation): void {
    if (!supportsTokenAuthorization && hasDefaultWalletAuthorization(root))
      throw providerError(
        4200,
        "The wallet provider does not support auth-token grants",
      );
  }

  function submitTransaction(
    input: SignTransactionResult,
    onDispatch?: () => void,
    signal?: AbortSignal,
    guard?: () => void,
  ): Promise<SubmitTransactionResult> {
    const checkCancellation = () => {
      if (signal?.aborted) {
        approved = undefined;
        signal.throwIfAborted();
      }
    };
    let signed: SignTransactionResult;
    try {
      signed = parseSignTransactionResult(input);
    } catch (error) {
      return Promise.reject(toAppError(error));
    }
    const submission = createSubmissionEvidence(
      fromHex0x(signed.signedTransaction),
      hashFromBase58(networkHash),
    );
    // Approval is consumed at dispatch, and run() allows one operation at a
    // time. Only a call that holds the approval can prove the bytes were never
    // sent; any other failure cannot rule out an earlier dispatch.
    let ownsApproval = false;
    let dispatched = false;
    return run(async () => {
      guard?.();
      if (
        !approved ||
        approved.signedTransaction !== signed.signedTransaction ||
        approved.hash !== signed.hash
      ) {
        throw providerError(
          4100,
          "Signed bytes were not approved by this adapter",
        );
      }
      ownsApproval = true;
      checkCancellation();
      await checkSession();
      checkCancellation();
      // Consume before crossing the broadcast boundary, including ambiguous failures.
      approved = undefined;
      const value = await request(
        {
          method: "submitTransaction",
          params: {
            account: account.address,
            networkHash,
            signedTransaction: signed.signedTransaction,
          },
        },
        () => {
          dispatched = true;
          sent.add(signed.hash);
          onDispatch?.();
        },
        signal,
      );
      assertActive();
      let result: SubmitTransactionResult;
      try {
        result = parseSubmitTransactionResult(value);
        if (result.hash !== signed.hash) throw new Error("Hash mismatch");
      } catch {
        invalidate();
        throw providerError(
          -32603,
          "Provider submission hash mismatch; broadcast may have occurred",
        );
      }
      checkCancellation();
      await checkSession();
      return Object.freeze(result);
    }).catch((error: unknown) => {
      const outcome =
        !dispatched && ownsApproval && !sent.has(signed.hash)
          ? "notSubmitted"
          : "unknown";
      // An abort reason can be any value, including another transaction's error.
      if (isCancellation(error, signal))
        throw outcome === "notSubmitted"
          ? transactionNotSubmitted(submission, "cancelled", error)
          : transactionOutcomeUnknown(submission, "cancelled", error);
      // Keep the wallet code; add the signed transaction so apps can recover.
      throw withTransactionFacts(error, {
        hash: submission.transactionHash,
        submission,
        outcome,
        reason: dispatched
          ? reasonAfterDispatch(error, signal)
          : reasonBeforeDispatch(error, signal),
      });
    });
  }

  /** Request approval and sign. The signal stops before the wallet prompt. */
  function signApproved(
    input: Transaction,
    signal?: AbortSignal,
  ): Promise<SignTransactionResult> {
    return run(async () => {
      const transaction = toHex0x(serialize(input, codec.Transaction));
      const snapshot = parseTransactionHex(transaction);
      assertWalletTransaction(snapshot, account);
      approved = undefined;
      assertTokenAuthorization(snapshot.invocation);
      await checkSession();
      // Do not show the wallet prompt for a transaction the caller cancelled.
      signal?.throwIfAborted();
      const value = await request({
        method: "signTransaction",
        params: { account: account.address, networkHash, transaction },
      });
      assertActive();
      let signed: SignTransactionResult;
      try {
        signed = await verifySignTransactionResult(
          value,
          transaction,
          account,
          networkHash,
        );
      } catch (error) {
        invalidate();
        throw error;
      }
      try {
        await checkSession();
        assertActive();
      } catch (error) {
        // Signing never broadcasts, but the signed bytes exist from here on.
        const submission = createSubmissionEvidence(
          fromHex0x(signed.signedTransaction),
          hashFromBase58(networkHash),
        );
        throw withTransactionFacts(toAppError(error), {
          hash: submission.transactionHash,
          submission,
          outcome: sent.has(signed.hash) ? "unknown" : "notSubmitted",
          reason: "notDispatched",
        });
      }
      approved = signed;
      return signed;
    });
  }

  function signOperation<TBody>(
    type: SignedOperationType<TBody>,
    input: SignedOperationFields<TBody>,
  ): Promise<SignedOperation<TBody>> {
    return run(async () => {
      if (!supportsSignOperation)
        throw providerError(
          4200,
          "The wallet provider does not sign SignedOp operations",
        );
      // Everything the operation carries is taken before the first await, so
      // a request mutated while the wallet prompt is open cannot make the
      // returned operation disagree with what was signed.
      const verifyingContract = contractAddress(
        new Uint8Array(input.verifyingContract),
      );
      const { blockExpiryHeight, nonce } = input;
      const body = structuredClone(input.body);
      // The wallet's own parser, so a value it would reject fails here first.
      const operation = parseProviderRequest({
        method: "signOperation",
        params: {
          account: account.address,
          networkHash,
          verifyingContract: toBase58(verifyingContract),
          blockExpiryHeight: String(blockExpiryHeight),
          nonce: String(nonce),
          body: toHex0x(type.encodeBody(body)),
        },
      });
      const preimage = type.preimage({
        network: operationNetwork,
        verifyingContract,
        blockExpiryHeight,
        nonce,
        body,
      });
      await checkSession();
      const value = await request(operation);
      assertActive();
      let signed;
      try {
        signed = await verifySignOperationResult(value, preimage, account);
      } catch (error) {
        invalidate();
        throw error;
      }
      await checkSession();
      return Object.freeze({
        op: Object.freeze({
          block_expiry_height: blockExpiryHeight,
          nonce,
          body,
        }),
        signature: ed25519Signature(fromHex0x(signed.signature)),
      });
    });
  }

  const base: Omit<
    ProviderWalletClient,
    "executeAndWait" | "executeCallsAndWait" | "deployContractAndWait"
  > = {
    prepareDeployment: (deployment, options) =>
      run(async () => {
        const preparation = deploymentRequest(
          deployment,
          preparationAccount.address,
          options,
          defaultWalletAdapter,
        );
        await checkSession();
        const tx = await prepareTransaction(
          client,
          preparationAccount,
          preparation,
        );
        assertActive();
        return parseTransactionHex(toHex0x(serialize(tx, codec.Transaction)));
      }),
    getCapabilities: () => run(readCapabilities),
    prepareBatchExecution: (input) =>
      run(async () => {
        const count = input.invocations.length;
        const preparation = {
          ...input,
          invocation: createDefaultWalletBatchInvocation(
            preparationAccount.address,
            input,
          ),
          contractsToDeploy: input.contractsToDeploy?.map((contract) =>
            deserialize(serialize(contract, codec.Contract), codec.Contract),
          ),
        };
        assertTokenAuthorization(preparation.invocation);
        const capabilities = await readCapabilities();
        if (
          !capabilities.atomicBatch ||
          count > capabilities.atomicBatch.maxCalls
        )
          throw providerError(
            4200,
            "Atomic batch execution is not supported for these calls",
          );
        const tx = await prepareTransaction(
          client,
          preparationAccount,
          preparation,
        );
        assertActive();
        return parseTransactionHex(toHex0x(serialize(tx, codec.Transaction)));
      }),
    prepareExecution: (input) =>
      run(async () => {
        const preparation = {
          ...input,
          invocation: defaultWalletAdapter.createRootInvocation(
            preparationAccount.address,
            input,
          ),
          contractsToDeploy: input.contractsToDeploy?.map((contract) =>
            deserialize(serialize(contract, codec.Contract), codec.Contract),
          ),
        };
        assertTokenAuthorization(preparation.invocation);
        await checkSession();
        const tx = await prepareTransaction(
          client,
          preparationAccount,
          preparation,
        );
        assertActive();
        // Enforce the same boundary before returning a locally prepared transaction.
        return parseTransactionHex(toHex0x(serialize(tx, codec.Transaction)));
      }),
    signTransaction: (input) => signApproved(input),
    submitTransaction: (input) => submitTransaction(input),
    signOperation,
    dispose() {
      invalidate();
      if (!disposed) {
        disposed = true;
        unsubscribe();
      }
    },
  };

  let executing = false;
  function assertIdle() {
    if (executing)
      throw providerError(-32002, "Another wallet execution is pending");
  }
  async function execute(
    prepare: () => Promise<Transaction>,
    options: ProviderExecutionOptions,
    requireSuccess = true,
  ): Promise<ExecutionResult> {
    assertIdle();
    executing = true;
    try {
      const signal = options.wait?.signal;
      signal?.throwIfAborted();
      validateExecutionWait(options.wait);
      client.requireMethods([
        "getChainTip",
        "getNetworkInfo",
        "getTransactionReceipt",
        "getTransactionStatus",
      ]);
      const transaction = await prepare();
      // Do not ask the wallet to approve a transaction the caller has cancelled.
      signal?.throwIfAborted();
      const signed = await signApproved(transaction, signal);
      let signedTransaction;
      try {
        signedTransaction = parseSignedTransactionHex(signed.signedTransaction);
      } catch (error) {
        throw toAppError(error);
      }
      const evidence = createSubmissionEvidence(
        serialize(signedTransaction, codec.SignedTransaction),
        hashFromBase58(networkHash),
      );
      // Identical bytes (for example from an explicit nonce and expiry) may
      // already be on the network, so a failure before dispatch cannot prove
      // that they were never submitted.
      const alreadySent = sent.has(signed.hash);
      const stoppedBeforeDispatch = alreadySent
        ? transactionOutcomeUnknown
        : transactionNotSubmitted;
      // Do not persist a transaction the caller cancelled during approval.
      if (signal?.aborted) {
        approved = undefined;
        throw stoppedBeforeDispatch(evidence, "cancelled", signal.reason);
      }
      try {
        await options.onSigned(
          Object.freeze({
            ...signed,
            account: Object.freeze({ ...account }),
            networkHash,
          }),
        );
      } catch (cause) {
        approved = undefined;
        throw stoppedBeforeDispatch(evidence, "persistenceFailed", cause);
      }
      if (signal?.aborted) approved = undefined;
      let submissionDispatched = false;
      const result = await submitAndObserve(
        client,
        evidence,
        async (signal) => {
          await submitTransaction(
            signed,
            () => {
              submissionDispatched = true;
            },
            signal,
          );
        },
        {
          ...options.wait,
          expectedNetworkHash: hashFromBase58(
            networkHash,
          ) as import("@thruputchain/protocol").NetworkHash,
        },
        () => submissionDispatched || alreadySent,
      );
      if (requireSuccess)
        assertTransactionSuccess(result.receipt, result.submission);
      return result;
    } finally {
      executing = false;
    }
  }
  return {
    ...base,
    prepareDeployment: async (deployment, options) => {
      assertIdle();
      return base.prepareDeployment(deployment, options);
    },
    async deployContractAndWait(deployment, options, controls) {
      const address =
        deployment.address.slice() as import("@thruputchain/protocol").ContractAddress;
      const result = await execute(
        () => base.prepareDeployment(deployment, options),
        controls,
        false,
      );
      decodeDeployment(
        result.receipt,
        { ...deployment, address },
        defaultWalletAdapter,
        result.submission,
      );
      return { ...result, address };
    },
    getCapabilities: async () => {
      assertIdle();
      return base.getCapabilities();
    },
    prepareExecution: async (input) => {
      assertIdle();
      return base.prepareExecution(input);
    },
    prepareBatchExecution: async (input) => {
      assertIdle();
      return base.prepareBatchExecution(input);
    },
    signTransaction: async (input) => {
      assertIdle();
      return base.signTransaction(input);
    },
    signOperation: async (type, input) => {
      assertIdle();
      return base.signOperation(type, input);
    },
    // The guard runs inside, so a busy adapter still reports transaction facts.
    submitTransaction: (input) =>
      submitTransaction(input, undefined, undefined, assertIdle),
    executeAndWait: (input, controls) =>
      execute(() => base.prepareExecution(input), controls),
    async executeCallsAndWait(input, controls) {
      const calls = [...input.calls];
      const result = await execute(
        () => {
          if (calls.length === 0)
            throw new RangeError("Execution requires at least one call");
          // Set authorization even when it is undefined, so that no field
          // from the input can add grants that the calls do not declare.
          const authorization = compileCallAuthorization(calls);
          return calls.length === 1
            ? base.prepareExecution({
                ...input,
                invocation: calls[0]!.invocation,
                authorization: authorization && {
                  mints: authorization.mints,
                  tokens: authorization.tokens[0]!,
                },
              })
            : base.prepareBatchExecution({
                ...input,
                invocations: calls.map((call) => call.invocation),
                authorization,
              });
        },
        controls,
        false,
      );
      return {
        ...result,
        values: decodeExecution(
          result.receipt,
          calls,
          defaultWalletAdapter,
          result.submission,
        ) as CallResults<typeof input.calls>,
      };
    },
  };
}
