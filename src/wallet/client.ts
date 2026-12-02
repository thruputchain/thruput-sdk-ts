import {
  codec,
  serialize,
  networkHash as toNetworkHash,
  sha256Hash,
  type ContractAddress,
  type NetworkHash,
  type GasAmount,
} from "@thruputchain/protocol";
import type { AirdropActions, CoreThruputClient } from "../client.js";
import type { TransportRequestOptions } from "../transport/types.js";
import type { AirdropSucceeded, BalanceResponse } from "../types/rpc.js";
import type { RequestAirdropOptions } from "../actions/public/requestAirdrop.js";
import type {
  PubkeyAccount,
  SourceAddressAccount,
  WalletAccount,
} from "./account.js";
import {
  defaultWalletAdapter,
  type WalletExecutionRequest,
  type WalletInvocationAdapter,
} from "./invocationAdapter.js";
import { compileCallAuthorization } from "./authorization.js";
import {
  prepareTransaction,
  type PrepareTransactionRequest,
} from "../actions/wallet/prepareTransaction.js";
import {
  sendInvocation,
  signWalletTransaction,
} from "../actions/wallet/sendInvocation.js";
import type {
  SHA256Hash,
  SignedTransaction,
  Transaction,
} from "@thruputchain/protocol";
import {
  submitAndObserve,
  createSubmissionEvidence,
  type SubmissionEvidence,
  assertTransactionSuccess,
  assertTransactionAdmission,
  decodeExecution,
  type CallResults,
  type ExecutionResult,
} from "./execution.js";
import { validateExecutionWait } from "./executionWait.js";
import { transactionNotSubmitted } from "./transactionErrors.js";
import { rpcIncompatible } from "../rpc/client.js";
import type { ContractCall } from "../contract/method.js";
import type { ExecuteCallsRequest } from "./providerClient.js";
import type { WaitForTransactionReceiptOptions } from "../actions/public/waitForTransactionReceipt.js";
import {
  deploymentRequest,
  decodeDeployment,
  type ContractDeployment,
  type DeploymentOptions,
} from "./deployment.js";

const walletClientMarker = Symbol("ThruputWalletClient");
const reservedWalletClientProperties = [
  "account",
  "prepareTransaction",
  "signTransaction",
  "sendInvocation",
  "prepareExecution",
  "execute",
  "executeAndWait",
  "executeCallsAndWait",
  "prepareDeployment",
  "deployContract",
  "deployContractAndWait",
] as const;

/** Wallet airdrop options with the bound account as the default recipient. */
export type WalletRequestAirdropOptions = Omit<
  RequestAirdropOptions,
  "recipient"
> & {
  readonly recipient?: ContractAddress;
};

/** Signer-bound transaction and account actions. */
export interface WalletActions<TAccount extends WalletAccount = WalletAccount> {
  readonly account: TAccount;
  getBalance(
    request?: { address?: Uint8Array },
    options?: TransportRequestOptions,
  ): Promise<BalanceResponse>;
  prepareTransaction(request: PrepareTransactionRequest): Promise<Transaction>;
  signTransaction(transaction: Transaction): Promise<SignedTransaction>;
  sendInvocation(request: PrepareTransactionRequest): Promise<SHA256Hash>;
  /** Prepare explicit funding, deployment and optional initialization in one root. */
  prepareDeployment(
    deployment: ContractDeployment,
    options: DeploymentOptions,
  ): Promise<Transaction>;
  /** Submit deployment and return its predicted address before commitment. */
  deployContract(
    deployment: ContractDeployment,
    options: DeploymentOptions,
  ): Promise<{ transactionHash: SHA256Hash; address: ContractAddress }>;
  /** Deploy, wait for success and verify the returned address. */
  deployContractAndWait(
    deployment: ContractDeployment,
    options: DeploymentOptions,
    wait?: WaitForTransactionReceiptOptions,
  ): Promise<ExecutionResult & { address: ContractAddress }>;
}

/** Transaction options accepted when wrapping an inner wallet invocation. */
export type PrepareExecutionRequest<
  TRequest extends WalletExecutionRequest = WalletExecutionRequest,
> = TRequest & Omit<PrepareTransactionRequest, "invocation">;

/** Wallet-contract wrapping actions available when an adapter is configured. */
export interface WalletExecutionActions<
  TRequest extends WalletExecutionRequest = WalletExecutionRequest,
> {
  prepareExecution(
    request: PrepareExecutionRequest<TRequest>,
  ): Promise<Transaction>;
  execute(request: PrepareExecutionRequest<TRequest>): Promise<SHA256Hash>;
  /** Submit and require a successful committed receipt. */
  executeAndWait(
    request: PrepareExecutionRequest<TRequest>,
    options?: WaitForTransactionReceiptOptions,
  ): Promise<ExecutionResult>;
  /** Execute typed calls atomically and decode their ordered return values. */
  executeCallsAndWait<T extends readonly ContractCall[]>(
    request: ExecuteCallsRequest<T>,
    options?: WaitForTransactionReceiptOptions,
  ): Promise<ExecutionResult & { values: CallResults<T> }>;
}

/** Account-defaulted funding available when the underlying client supports it. */
export interface WalletAirdropActions {
  requestAirdrop(
    options?: WalletRequestAirdropOptions,
  ): Promise<AirdropSucceeded>;
}

/** Existing client methods plus signer-bound wallet actions. */
export type WalletClient<
  TClient extends CoreThruputClient,
  TAccount extends WalletAccount = WalletAccount,
> = Omit<
  TClient,
  | "getBalance"
  | "requestAirdrop"
  | "account"
  | "prepareTransaction"
  | "signTransaction"
  | "sendInvocation"
  | "prepareExecution"
  | "execute"
> &
  WalletActions<TAccount> &
  (TClient extends AirdropActions ? WalletAirdropActions : object);

/** Wallet client with adapter-aware inner invocation execution. */
export type ExecutableWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends WalletAccount = WalletAccount,
  TRequest extends WalletExecutionRequest = WalletExecutionRequest,
> = WalletClient<TClient, TAccount> & WalletExecutionActions<TRequest>;

/** Signing-network input inferred from whether a client has validated identity. */
export type WalletNetworkOptions<TClient extends CoreThruputClient> =
  TClient extends { readonly network: { readonly networkHash: Uint8Array } }
    ? { readonly networkHash?: never }
    : {
        /** Signing network required when the client has no validated identity. */
        readonly networkHash: NetworkHash;
      };

/** Decorate an existing client with signer-bound wallet behavior. */
export function createWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends WalletAccount,
  TRequest extends WalletExecutionRequest,
>(
  options: {
    readonly client: TClient;
    readonly account: TAccount;
    readonly onSigned?: (
      submission: SubmissionEvidence,
    ) => void | Promise<void>;
    readonly invocationAdapter: WalletInvocationAdapter<TRequest>;
  } & WalletNetworkOptions<TClient>,
): ExecutableWalletClient<TClient, TAccount, TRequest>;
export function createWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends PubkeyAccount,
>(
  options: {
    readonly client: TClient;
    readonly account: TAccount;
    readonly onSigned?: (
      submission: SubmissionEvidence,
    ) => void | Promise<void>;
    readonly invocationAdapter?: undefined;
  } & WalletNetworkOptions<TClient>,
): ExecutableWalletClient<TClient, TAccount>;
export function createWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends SourceAddressAccount,
>(
  options: {
    readonly client: TClient;
    readonly account: TAccount;
    readonly onSigned?: (
      submission: SubmissionEvidence,
    ) => void | Promise<void>;
    readonly invocationAdapter?: undefined;
  } & WalletNetworkOptions<TClient>,
): WalletClient<TClient, TAccount>;
export function createWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends WalletAccount,
>(
  options: {
    readonly client: TClient;
    readonly account: TAccount;
    readonly onSigned?: (
      submission: SubmissionEvidence,
    ) => void | Promise<void>;
    readonly invocationAdapter?: undefined;
  } & WalletNetworkOptions<TClient>,
): WalletClient<TClient, TAccount>;
export function createWalletClient<
  TClient extends CoreThruputClient,
  TAccount extends WalletAccount,
>(
  options: {
    readonly client: TClient;
    readonly account: TAccount;
    readonly onSigned?: (
      submission: SubmissionEvidence,
    ) => void | Promise<void>;
    readonly invocationAdapter?: WalletInvocationAdapter<never>;
  } & { readonly networkHash?: NetworkHash },
):
  | WalletClient<TClient, TAccount>
  | ExecutableWalletClient<TClient, TAccount, never> {
  const { client, account, onSigned } = options;
  const sourceNetworkHash =
    options.networkHash ?? client.discovery.network.networkHash;
  if (
    sourceNetworkHash.length !== 32 ||
    sourceNetworkHash.some(
      (v, i) => v !== client.discovery.network.networkHash[i],
    )
  )
    throw rpcIncompatible(
      "network",
      "Wallet signing network does not match endpoint discovery",
    );
  const signingNetworkHash = toNetworkHash(
    sha256Hash(new Uint8Array(sourceNetworkHash)),
  );
  if (walletClientMarker in client) {
    throw new Error("A client can only be bound to one wallet account");
  }
  const collision = reservedWalletClientProperties.find(
    (property) => property in client,
  );
  if (collision) {
    throw new Error(
      `Client property ${collision} conflicts with a wallet client property`,
    );
  }
  const getBalance = client.getBalance.bind(client);
  const requestAirdrop =
    "requestAirdrop" in client
      ? (
          client as CoreThruputClient & Pick<AirdropActions, "requestAirdrop">
        ).requestAirdrop.bind(client)
      : undefined;
  const walletActions: WalletActions<TAccount> = {
    account,
    getBalance: (request = {}, options) =>
      getBalance(
        { ...request, address: request.address ?? account.address },
        options,
      ),
    prepareTransaction: (request) =>
      prepareTransaction(client, account, request),
    signTransaction: (transaction) =>
      signWalletTransaction(account, transaction, signingNetworkHash),
    sendInvocation: (request) =>
      sendInvocation(client, account, signingNetworkHash, request, {
        onSigned: onSigned,
      }),
    prepareDeployment: (deployment, options) =>
      prepareTransaction(
        client,
        account,
        deploymentRequest(
          deployment,
          account.address,
          options,
          requireDeploymentAdapter(),
        ),
      ),
    deployContract: async (deployment, options) => {
      const request = deploymentRequest(
        deployment,
        account.address,
        options,
        requireDeploymentAdapter(),
      );
      const address = deployment.address.slice() as ContractAddress;
      return {
        transactionHash: await sendInvocation(
          client,
          account,
          signingNetworkHash,
          request,
          { onSigned: onSigned },
        ),
        address,
      };
    },
    deployContractAndWait: async (deployment, options, wait) => {
      const adapter = requireDeploymentAdapter();
      if (!adapter.decodeDeploymentReceipt)
        throw new Error("Wallet adapter does not support deployment decoding");
      const address = deployment.address.slice() as ContractAddress;
      const result = await sendAndObserve(
        deploymentRequest(deployment, account.address, options, adapter),
        wait,
      );
      decodeDeployment(
        result.receipt,
        { ...deployment, address },
        adapter,
        result.submission,
      );
      return { ...result, address };
    },
  };

  const airdrop = requestAirdrop
    ? {
        requestAirdrop: (request: WalletRequestAirdropOptions = {}) =>
          requestAirdrop({
            ...request,
            recipient: request.recipient ?? account.address,
          }),
      }
    : {};

  const invocationAdapter =
    options.invocationAdapter ??
    (account.kind === "pubkey" ? defaultWalletAdapter : undefined);
  function requireDeploymentAdapter(): WalletInvocationAdapter {
    if (!invocationAdapter)
      throw new Error("Wallet requires an adapter for deployment");
    return invocationAdapter as WalletInvocationAdapter;
  }
  async function sendAndObserve(
    request: PrepareTransactionRequest,
    wait?: WaitForTransactionReceiptOptions,
  ): Promise<ExecutionResult> {
    wait?.signal?.throwIfAborted();
    validateExecutionWait(wait);
    client.requireMethods([
      "getChainTip",
      "sendTransaction",
      "getTransactionReceipt",
      "getTransactionStatus",
      "getNetworkInfo",
    ]);
    const transaction = await prepareTransaction(client, account, request);
    // Do not sign a transaction the caller has cancelled.
    wait?.signal?.throwIfAborted();
    const signed = await signWalletTransaction(
      account,
      transaction,
      signingNetworkHash,
    );
    const evidence = createSubmissionEvidence(
      serialize(signed, codec.SignedTransaction),
      signingNetworkHash,
    );
    // Do not persist a transaction the caller cancelled while it was signed.
    if (wait?.signal?.aborted)
      throw transactionNotSubmitted(evidence, "cancelled", wait.signal.reason);
    try {
      await onSigned?.(evidence);
    } catch (cause) {
      throw transactionNotSubmitted(evidence, "persistenceFailed", cause);
    }
    return submitAndObserve(
      client,
      evidence,
      async (signal) => {
        const response = await client.sendTransaction(
          { signedTransaction: evidence.signedTransaction },
          { signal },
        );
        assertTransactionAdmission(response, evidence);
      },
      { ...wait, expectedNetworkHash: signingNetworkHash },
    );
  }
  function createRootInvocation(
    adapter: WalletInvocationAdapter,
    request: PrepareExecutionRequest,
  ) {
    assertSupportsAuthorization(adapter, request.authorization);
    return adapter.createRootInvocation(account.address, request as never);
  }
  const execution = invocationAdapter
    ? {
        async executeCallsAndWait<T extends readonly ContractCall[]>(
          request: ExecuteCallsRequest<T>,
          wait?: WaitForTransactionReceiptOptions,
        ) {
          const calls = [...request.calls];
          if (calls.length === 0)
            throw new RangeError("Execution requires at least one call");
          const invocations = calls.map((call) => call.invocation);
          // Set authorization even when it is undefined, so that no field
          // from the request can add grants that the calls do not declare.
          const authorization = compileCallAuthorization(calls);
          assertSupportsAuthorization(invocationAdapter, authorization);
          const invocation =
            calls.length === 1
              ? createRootInvocation(invocationAdapter, {
                  ...request,
                  invocation: invocations[0]!,
                  authorization: authorization && {
                    mints: authorization.mints,
                    tokens: authorization.tokens[0]!,
                  },
                })
              : invocationAdapter.createBatchRootInvocation?.(account.address, {
                  ...request,
                  invocations,
                  authorization,
                });
          if (!invocation)
            throw new Error("Wallet adapter does not support atomic batches");
          const result = await sendAndObserve(
            {
              ...request,
              invocation,
            },
            wait,
          );
          return {
            ...result,
            values: decodeExecution(
              result.receipt,
              calls,
              requireDeploymentAdapter(),
              result.submission,
            ) as CallResults<T>,
          };
        },
        prepareExecution: (request: PrepareExecutionRequest) =>
          prepareTransaction(client, account, {
            ...request,
            invocation: createRootInvocation(invocationAdapter, request),
          }),
        execute: (request: PrepareExecutionRequest) =>
          sendInvocation(
            client,
            account,
            signingNetworkHash,
            {
              ...request,
              invocation: createRootInvocation(invocationAdapter, request),
            },
            { onSigned },
          ),
        executeAndWait: async (
          request: PrepareExecutionRequest,
          wait?: WaitForTransactionReceiptOptions,
        ) => {
          const result = await sendAndObserve(
            {
              ...request,
              invocation: createRootInvocation(invocationAdapter, request),
            },
            wait,
          );
          assertTransactionSuccess(result.receipt, result.submission);
          return result;
        },
      }
    : {};

  const wallet = Object.assign(
    Object.defineProperties({}, Object.getOwnPropertyDescriptors(client)),
    walletActions,
    airdrop,
    execution,
  ) as WalletClient<TClient, TAccount>;
  Object.defineProperty(wallet, walletClientMarker, { value: true });
  return wallet;
}

/** Refuse grants for an adapter that does not declare it supports them. */
function assertSupportsAuthorization(
  adapter: WalletInvocationAdapter,
  authorization: unknown,
): void {
  if (authorization !== undefined && !adapter.supportsAuthorization)
    throw new Error("Wallet adapter does not support token authorization");
}
