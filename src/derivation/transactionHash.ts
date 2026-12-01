import { sha256 } from "@noble/hashes/sha2.js";
import { codec, serialize, sha256Hash } from "@thruputchain/protocol";
import type {
  SHA256Hash,
  SignedTransaction,
  Transaction,
} from "@thruputchain/protocol";

/**
 * The network-wide identifier of a transaction, before or after signing:
 * `sha256(txs(tx))`.
 *
 * A wallet can show this hash while the user reviews an unsigned
 * transaction. It covers neither the signatures nor the network hash, so
 * signing does not change it: {@link hashSignedTransaction} returns the same
 * hash for the signed transaction. It is not what you sign; see
 * {@link transactionSignaturePreimage}.
 */
export function hashTransaction(tx: Transaction): SHA256Hash {
  return sha256Hash(sha256(serialize(tx, codec.Transaction)));
}

/**
 * The transaction's network-wide identifier: `sha256(txs(stx.tx))`.
 *
 * The hash covers the {@link https://github.com/thruputchain/thruput-protocol | protocol}
 * `Transaction` only — deliberately not the signatures wrapped around it. That
 * keeps the identifier stable under signature malleability, so a third party
 * cannot change the identity of an in-flight transaction by re-encoding its
 * signatures, and it matches what the chain uses to index transactions.
 *
 * Not to be confused with the signature preimage, which is a different message
 * and does carry a domain separator and the network hash — see
 * {@link transactionSignaturePreimage}. This is what you look a transaction up
 * by; that is what you sign.
 *
 * It is the same value as {@link hashTransaction} of `stx.tx`.
 */
export function hashSignedTransaction(stx: SignedTransaction): SHA256Hash {
  return hashTransaction(stx.tx);
}
