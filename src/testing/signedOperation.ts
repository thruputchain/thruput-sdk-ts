import type { contractAddress } from "@thruputchain/protocol";
import {
  ContractTypeDefKind,
  ContractTypeKind,
  contractSpecString,
  type ContractSpec,
  type ContractSpecId,
  type ContractType,
  type ContractTypeDef,
} from "@thruputchain/contract-spec";

const s = contractSpecString;

/** Test helper: a spec id for a type declared at the root of a `fixture` crate. */
export function specId(declared: string): ContractSpecId {
  return {
    crate_name: s("fixture"),
    major: s("0.1"),
    module_path: s("fixture"),
    declared: s(declared),
  };
}

/** Test helper: the definition of `Transfer { to: Address, amount: u64 }`. */
export const transferDef: ContractTypeDef = {
  v: ContractTypeDefKind.TypeDefStruct,
  struct_def: {
    name: specId("Transfer"),
    type_params: [],
    fields: [
      { name: s("to"), ty: { v: ContractTypeKind.Address } },
      { name: s("amount"), ty: { v: ContractTypeKind.U64 } },
    ],
  },
};

/** Test helper: a reference to `Transfer`. */
export const transferType: ContractType = {
  v: ContractTypeKind.Named,
  named: { name: specId("Transfer"), args: [] },
};

/** Test helper: a `Transfer` value. */
export interface Transfer {
  to: ReturnType<typeof contractAddress>;
  amount: bigint;
}

/**
 * Test helper: a wallet's spec, `SignedOp.execute_signed_op(op: Operation<request>)`,
 * with the generic `Operation<T> { block_expiry_height, nonce, body: Encoded<T> }`.
 */
export function walletSpec(request: ContractType): ContractSpec {
  const operationId = specId("Operation");
  return {
    interfaces: [
      {
        name: s("SignedOp"),
        vers: s("0.2.0"),
        throws: [],
        methods: [
          {
            name: s("execute_signed_op"),
            args: [
              {
                name: s("op"),
                ty: {
                  v: ContractTypeKind.Named,
                  named: { name: operationId, args: [request] },
                },
              },
            ],
            return_type: { v: ContractTypeKind.Void },
            effect: null,
          },
        ],
      },
    ],
    type_defs: [
      // A copy, so a test that mutates the spec cannot change another's.
      structuredClone(transferDef),
      {
        v: ContractTypeDefKind.TypeDefStruct,
        struct_def: {
          name: operationId,
          type_params: [s("T")],
          fields: [
            { name: s("block_expiry_height"), ty: { v: ContractTypeKind.I64 } },
            { name: s("nonce"), ty: { v: ContractTypeKind.U64 } },
            {
              name: s("body"),
              ty: {
                v: ContractTypeKind.Encoded,
                encoded_inner: {
                  v: ContractTypeKind.TypeParam,
                  type_param: s("T"),
                },
              },
            },
          ],
        },
      },
    ],
    events: [],
  };
}
