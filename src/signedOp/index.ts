/**
 * Off-chain signing of operations that a contract verifies on chain.
 *
 * A signed operation is a `#[contract_type]` payload plus the fields that stop
 * its signature being replayed: the network, the verifying contract, and a
 * signer-chosen `(nonce, expiry height)` pair the contract consumes once.
 * {@link defineSignedOperation} binds a payload type from a generated
 * binding's spec and produces the `Operation` and signature the contract's
 * `execute_signed_op` expects; {@link randomNonce} picks a nonce without
 * reading anything on chain.
 *
 * {@link SignedOp} is the generated binding of the `SignedOp` standard
 * interface, and {@link thruput_signed_op_if} holds the types and error
 * values its crate declares (`thruput_signed_op_if.v0_1.error.SignedOpError`).
 * `SignedOp.v0_2.executeSignedOp` verifies an operation, consumes its pair, and
 * mints the one auth token the operation authorizes. Tokens travel out of band
 * within the transaction, and the decoded result is a `SignedToken` placeholder.
 * Compose the verifier call and a consumer call through DefaultWallet with
 * `returnedToken(verifierCall)` in the consumer's token argument.
 *
 * The bytes signed are defined by the Rust `thruput-domain-separator`
 * crate's `SignedOp` and verified by the `thruput-signed-op` component.
 *
 * @module
 */
export {
  defineSignedOperation,
  randomNonce,
  type DefineSignedOperationOptions,
  type Operation,
  type SignedOperation,
  type SignedOperationFields,
  type SignedOperationRequest,
  type SignedOperationType,
} from "./operation.js";
export {
  signedOperationPreimage,
  type SignedOperationPreimage,
} from "./preimage.js";
export {
  SignedOp,
  thruput_signed_op_if,
  spec as SignedOpSpec,
} from "../contracts/signed_op.js";
