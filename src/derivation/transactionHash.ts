import { sha256 } from "@noble/hashes/sha2.js";
import { codec, serialize, sha256Hash } from "@thruputchain/protocol";
import type {
  SHA256Hash,
  SignedTransaction,
  Transaction,
} from "@thruputchain/protocol";

/**
 * The transaction's network-wide identifier: `sha256(txs(tx))`. Look a
 * transaction up by this hash.
 *
 * Signing does not change it, so it is the same before and after signing: a
 * wallet can show it while the user reviews an unsigned transaction, and an
 * app can pass `signed.tx` after signing. It covers neither the signatures
 * nor the network hash. Leaving out the signatures keeps the identifier
 * stable under signature malleability: a third party cannot change the
 * identity of an in-flight transaction by re-encoding its signatures. It
 * matches what the chain uses to index transactions.
 *
 * It is not what you sign. The signature preimage is a different message,
 * with a domain separator and the network hash; see
 * {@link transactionSignaturePreimage}.
 */
export function hashTransaction(tx: Transaction): SHA256Hash {
  return sha256Hash(sha256(serialize(tx, codec.Transaction)));
}

/**
 * The identifier of a signed transaction, which is the hash of its inner
 * transaction.
 *
 * @deprecated Use {@link hashTransaction} with `stx.tx`. It returns the same
 * hash, and it also works before signing.
 */
export function hashSignedTransaction(stx: SignedTransaction): SHA256Hash {
  return hashTransaction(stx.tx);
}
