import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  Ed25519Signer,
  HttpTransport,
  addressFromBase58,
  createContractCodecContext,
  createProviderWalletClient,
  createPubkeyAccount,
  createThruputClient,
  createWalletClient,
  defineContractMethod,
  defineSignedOperation,
  deriveEntrypointID,
  describeSignedOperationRequest,
  fromHex0x,
  isThruputError,
  localnet,
  mintToken,
  prepareContractDeployment,
  randomNonce,
  readContractArtifactSpec,
  returnedToken,
  signedToken,
  toBase58,
  toHex0x,
} from "@thruputchain/client";
import { parseProviderRequest } from "@thruputchain/client/provider";
import { ERC20, ERC20Permit, SignedOp } from "@thruputchain/client/contracts";
import {
  NATIVE_TOKEN_ADDRESS,
  codec,
  gasAmount,
  serialize,
} from "@thruputchain/protocol";
import {
  airdropTimeoutMs,
  receiptTimeoutMs,
  rpcTimeoutMs,
  suiteTimeoutMs,
} from "../../scripts/integration-timeouts.mjs";

const rootGas = gasAmount(10_000_000n);
const callGas = gasAmount(2_000_000n);
const wait = { timeoutMs: receiptTimeoutMs };

function fixtureMethod(spec, interfaceName, name) {
  const iface = spec.interfaces.find((entry) => entry.name === interfaceName);
  const method = iface?.methods.find((entry) => entry.name === name);
  assert.ok(method, `${interfaceName}.${name} is in the embedded spec`);
  return defineContractMethod({
    entrypoint: deriveEntrypointID(iface.name, iface.vers, name),
    args: method.args.map(({ name, ty }) => ({
      abiName: name,
      publicName: name,
      type: ty,
    })),
    returnType: method.return_type,
    throws: [],
    codecs: createContractCodecContext(spec.type_defs),
  });
}

async function deployFixture(wallet, name, initialize) {
  const contract = await readFile(
    new URL(`./fixtures/${name}.rv32a`, import.meta.url),
  );
  const deployment = prepareContractDeployment({
    contract,
    deployer: wallet.account.address,
  });
  const metadata = readContractArtifactSpec(
    serialize(deployment.contract, codec.Contract),
    deployment.contractHash,
  );
  assert.equal(metadata.kind, "spec");
  const { address } = await wallet.deployContractAndWait(
    deployment,
    {
      gasLimit: rootGas,
      amount: 50_000_000n,
      initializer: initialize?.(metadata.spec, deployment.address),
    },
    wait,
  );
  return { address, spec: metadata.spec };
}

test(
  "DefaultWallet call authorization on the pinned local node",
  { timeout: suiteTimeoutMs },
  async (t) => {
    const rpcUrl = process.env.THRUPUT_RPC_URL;
    assert.ok(rpcUrl, "Run through npm run test:integration");
    const client = await createThruputClient({
      cluster: localnet({ rpcUrl }),
      transport: new HttpTransport(rpcUrl, { timeoutMs: rpcTimeoutMs }),
    });
    const owner = new Ed25519Signer(randomBytes(32));
    const sender = createPubkeyAccount({ signer: owner });
    const recipient = createPubkeyAccount({
      signer: new Ed25519Signer(randomBytes(32)),
    });
    const wallet = createWalletClient({ client, account: sender });
    for (const account of [sender, recipient])
      await wallet.requestAirdrop({
        recipient: account.address,
        timeoutMs: airdropTimeoutMs,
      });

    const balance = (minStateBlockHeight) =>
      ERC20.v0_1.getBalanceOf.view({
        client,
        address: NATIVE_TOKEN_ADDRESS,
        args: { addr: recipient.address },
        minStateBlockHeight,
      });
    const execute = (calls) =>
      wallet.executeCallsAndWait({ gasLimit: rootGas, calls }, wait);
    const spend = (grant, amount) =>
      ERC20Permit.v0_1.transferFromSigned.call({
        address: NATIVE_TOKEN_ADDRESS,
        gasLimit: callGas,
        args: { receiver: recipient.address, grant, amount },
      });
    const mint = (amount) =>
      mintToken(NATIVE_TOKEN_ADDRESS, { spender: sender.address, amount });
    await t.test(
      "consumes different wallet grants and rolls back when a later grant is insufficient",
      async () => {
        const before = (await balance()).value;
        const single = await execute([spend(mint(2_000n), 2_000n)]);
        assert.deepEqual(single.values, [undefined]);
        const batch = await execute([
          spend(mint(3_000n), 3_000n),
          spend(mint(4_000n), 4_000n),
        ]);
        assert.deepEqual(batch.values, [undefined, undefined]);
        const expected = before + 9_000n;
        assert.equal(
          (await balance(batch.receipt.blockHeight)).value,
          expected,
        );
        let failureHeight;
        await assert.rejects(
          execute([spend(mint(1_000n), 1_000n), spend(mint(4_000n), 5_000n)]),
          (error) => {
            assert.ok(
              isThruputError(error, "transactionFailed"),
              error.message,
            );
            assert.equal(error.transaction.outcome, "failed");
            failureHeight = error.transaction.receipt.blockHeight;
            return true;
          },
        );
        assert.equal((await balance(failureHeight)).value, expected);
      },
    );

    const verifier = await deployFixture(
      wallet,
      "permit_wallet",
      (spec, address) =>
        fixtureMethod(spec, "PermitWallet", "initialize").invocation(
          address,
          callGas,
          { administrator: sender.address, owner: owner.publicKey.ed25519 },
        ),
    );
    // The request type comes from the wallet's spec: its execute_signed_op
    // takes Operation<WalletRequest>.
    const permits = defineSignedOperation({ spec: verifier.spec });
    const signPermit = async () =>
      permits.sign(owner, {
        client,
        verifyingContract: verifier.address,
        blockExpiryHeight: (await client.getChainTip()).blockHeight + 100n,
        nonce: randomNonce(),
        body: {
          case: "Permit",
          value: [
            {
              token: NATIVE_TOKEN_ADDRESS,
              spender: sender.address,
              amount: 2_000n,
            },
          ],
        },
      });
    const redeem = async (issue, grant) => {
      const before = (await balance()).value;
      const result = await execute([issue, spend(grant, 2_000n)]);
      assert.deepEqual(result.values, [signedToken(), undefined]);
      assert.equal(
        (await balance(result.receipt.blockHeight)).value,
        before + 2_000n,
      );
      await assert.rejects(execute([issue, spend(grant, 2_000n)]), (error) =>
        isThruputError(error, "transactionFailed"),
      );
    };

    await t.test(
      "forwards a SignedOp wallet's returned grant to ERC20Permit",
      async () => {
        const issue = fixtureMethod(
          verifier.spec,
          "SignedOp",
          "execute_signed_op",
        ).call({
          address: verifier.address,
          gasLimit: callGas,
          args: await signPermit(),
        });
        await redeem(issue, returnedToken(issue).as("PermitGrant"));
      },
    );

    await t.test(
      "forwards an operation through the standard SignedOp binding as bytes",
      async () => {
        const { op, signature } = await signPermit();
        const issue = SignedOp.v0_2.executeSignedOp.call({
          address: verifier.address,
          gasLimit: callGas,
          args: { op: { ...op, body: permits.encodeBody(op.body) }, signature },
        });
        await redeem(issue, returnedToken(issue));
      },
    );

    await t.test(
      "consumes a nested grant and forwards its children to their own consumer",
      async () => {
        const before = (await balance()).value;
        const forward = fixtureMethod(
          verifier.spec,
          "PermitWallet",
          "spend_nested",
        ).call({
          address: verifier.address,
          gasLimit: callGas,
          args: {
            token: NATIVE_TOKEN_ADDRESS,
            auth: mintToken(verifier.address, {
              grant: mintToken(NATIVE_TOKEN_ADDRESS, {
                spender: verifier.address,
                amount: 3_000n,
              }),
              receiver: recipient.address,
              amount: 3_000n,
            }),
          },
        });
        const result = await execute([forward]);
        assert.deepEqual(result.values, [undefined]);
        assert.equal(
          (await balance(result.receipt.blockHeight)).value,
          before + 3_000n,
        );
      },
    );

    await t.test(
      "signs through a wallet provider that types the request from the chain",
      async () => {
        // A wallet's half: it receives the body as bytes, types it from the
        // verifying contract's on-chain spec, and signs only what it typed.
        const networkHash = toBase58(client.network.networkHash);
        const account = {
          address: toBase58(sender.address),
          publicKey: toBase58(owner.publicKey.ed25519),
          nonce: "0",
        };
        const provider = {
          info: { id: "test", name: "Test Wallet", version: "2.0.0" },
          supportedMethods: ["signOperation"],
          on: () => () => {},
          async request(message) {
            const request = parseProviderRequest(message);
            if (request.method === "getSession")
              return { networkHash, accounts: [account] };
            assert.equal(request.method, "signOperation");
            const { params } = request;
            const described = await describeSignedOperationRequest(client, {
              network: client.network.networkHash,
              verifyingContract: addressFromBase58(params.verifyingContract),
              blockExpiryHeight: BigInt(params.blockExpiryHeight),
              nonce: BigInt(params.nonce),
              body: fromHex0x(params.body),
            });
            assert.equal(described.request.case, "Permit");
            const signature = await owner.sign(described.preimage);
            return { signature: toHex0x(signature.ed25519) };
          },
        };
        const walletClient = createProviderWalletClient({
          client,
          provider,
          account,
          networkHash,
        });
        const { op, signature } = await walletClient.signOperation(permits, {
          verifyingContract: verifier.address,
          blockExpiryHeight: (await client.getChainTip()).blockHeight + 100n,
          nonce: randomNonce(),
          body: {
            case: "Permit",
            value: [
              {
                token: NATIVE_TOKEN_ADDRESS,
                spender: sender.address,
                amount: 2_000n,
              },
            ],
          },
        });
        walletClient.dispose();
        const issue = fixtureMethod(
          verifier.spec,
          "SignedOp",
          "execute_signed_op",
        ).call({
          address: verifier.address,
          gasLimit: callGas,
          args: { op, signature },
        });
        await redeem(issue, returnedToken(issue).as("PermitGrant"));
      },
    );

    await t.test(
      "refuses to type a request the verifying contract does not describe",
      async () => {
        // A contract with a spec but no SignedOp, deployed by a fresh account
        // so this suite's sender keeps its funds.
        const deployer = createWalletClient({
          client,
          account: createPubkeyAccount({
            signer: new Ed25519Signer(randomBytes(32)),
          }),
        });
        await deployer.requestAirdrop({ timeoutMs: airdropTimeoutMs });
        const clock = await deployFixture(deployer, "block-clock");
        const describe = (verifyingContract, body) =>
          describeSignedOperationRequest(client, {
            network: client.network.networkHash,
            verifyingContract,
            blockExpiryHeight: 1n,
            nonce: 1n,
            body,
          });
        const valid = permits.encodeBody({
          case: "Permit",
          value: [
            {
              token: NATIVE_TOKEN_ADDRESS,
              spender: sender.address,
              amount: 1n,
            },
          ],
        });
        for (const [address, body, reason] of [
          [NATIVE_TOKEN_ADDRESS, valid, "noSpec"],
          [clock.address, valid, "noRequestType"],
          [verifier.address, Uint8Array.of(0xff), "bodyInvalid"],
        ]) {
          await assert.rejects(
            describe(address, body),
            (error) =>
              isThruputError(error, "signedOperationUntyped") &&
              error.context.reason === reason,
          );
        }
      },
    );
  },
);
