// Generated from nft.spec.xdr - ThruputNft interface v0.1.85-rc.3
// Generated from nft.spec.xdr - ThruputNftMetadata interface v0.1.85-rc.3
// Generated from nft.spec.xdr - ThruputNftReceiver interface v0.1.85-rc.3
// DO NOT EDIT. Re-run codegen to update.

import * as __gh_protocol from "@thruputchain/protocol";
import * as __gh_protocol_utils from "@thruputchain/protocol/utils";
import * as __gh_contract_spec from "@thruputchain/contract-spec";
import * as __gh_client_contract from "../contract/index.js";

const __gh_s = __gh_contract_spec.contractSpecString;

const __gh_entrypoints = {
  Nft: {
    v0_1: {
      approve: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("c8272ac54054f9c3"),
      ),
      balanceOf: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("6657bb8fcc78a7ef"),
      ),
      getApproved: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("a166339bc43fca41"),
      ),
      isApprovedForAll: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("bc20c80b97bb1c0b"),
      ),
      ownerOf: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("dd26aabf6f3f1ea7"),
      ),
      safeTransferFrom: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("67532ea6207b545b"),
      ),
      setApprovalForAll: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("dc36d6d87b0888ac"),
      ),
      transferFrom: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("4e89fe870de33f5c"),
      ),
    },
  },
  NftMetadata: {
    v0_1: {
      name: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("8954be2376c8bd72"),
      ),
      symbol: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("a5f4c1dd90311084"),
      ),
      tokenMetadata: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("e2aa2a44f4416352"),
      ),
      tokenUri: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("1a2f22debb4dcb67"),
      ),
    },
  },
  NftReceiver: {
    v0_1: {
      onNftReceived: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("8f83ed73f5667675"),
      ),
    },
  },
} as const;

export namespace thruput_nft_if {
  export namespace v0_1 {
    export interface OnchainMetadata {
      name: string;
      description: string;
      image: string;
    }

    export type TokenMetadata =
      | { case: "Uri"; value: readonly [string] }
      | {
          case: "Onchain";
          value: readonly [__gh_codegen.thruput_nft_if$v0_1$OnchainMetadata];
        };

    export namespace error {
      export type NftError = 1n | 2n | 3n | 4n | 5n | 6n;
    }

    export namespace events {
      export interface ApprovalEvent extends __gh_client_contract.DecodedContractEvent<
        "ApprovalEvent",
        {
          owner: __gh_protocol.ContractAddress;
          approved: __gh_protocol.ContractAddress;
        },
        { token_id: __gh_client_contract.FixedBytes<32> }
      > {}

      export interface ApprovalEventFilter {
        owner?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        approved?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface ApprovalForAllEvent extends __gh_client_contract.DecodedContractEvent<
        "ApprovalForAllEvent",
        {
          owner: __gh_protocol.ContractAddress;
          operator: __gh_protocol.ContractAddress;
        },
        { approved: boolean }
      > {}

      export interface ApprovalForAllEventFilter {
        owner?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        operator?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface BurnEvent extends __gh_client_contract.DecodedContractEvent<
        "BurnEvent",
        { from: __gh_protocol.ContractAddress },
        { token_id: __gh_client_contract.FixedBytes<32> }
      > {}

      export interface BurnEventFilter {
        from?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface MintEvent extends __gh_client_contract.DecodedContractEvent<
        "MintEvent",
        { to: __gh_protocol.ContractAddress },
        { token_id: __gh_client_contract.FixedBytes<32> }
      > {}

      export interface MintEventFilter {
        to?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface TransferEvent extends __gh_client_contract.DecodedContractEvent<
        "TransferEvent",
        {
          from: __gh_protocol.ContractAddress;
          to: __gh_protocol.ContractAddress;
        },
        { token_id: __gh_client_contract.FixedBytes<32> }
      > {}

      export interface TransferEventFilter {
        from?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        to?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }
    }
  }
}

export namespace Nft {
  export namespace v0_1 {
    export interface ApproveArgs {
      to: __gh_protocol.ContractAddress;
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type ApproveResult = void;

    export interface BalanceOfArgs {
      owner: __gh_protocol.ContractAddress;
    }
    export type BalanceOfResult = bigint;

    export interface GetApprovedArgs {
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type GetApprovedResult = __gh_protocol.ContractAddress;

    export interface IsApprovedForAllArgs {
      owner: __gh_protocol.ContractAddress;
      operator: __gh_protocol.ContractAddress;
    }
    export type IsApprovedForAllResult = boolean;

    export interface OwnerOfArgs {
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type OwnerOfResult = __gh_protocol.ContractAddress;

    export interface SafeTransferFromArgs {
      from: __gh_protocol.ContractAddress;
      to: __gh_protocol.ContractAddress;
      tokenId: __gh_client_contract.FixedBytes<32>;
      data: globalThis.Uint8Array;
    }
    export type SafeTransferFromResult = void;

    export interface SetApprovalForAllArgs {
      operator: __gh_protocol.ContractAddress;
      approved: boolean;
    }
    export type SetApprovalForAllResult = void;

    export interface TransferFromArgs {
      from: __gh_protocol.ContractAddress;
      to: __gh_protocol.ContractAddress;
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type TransferFromResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "NftError";
      selector: 0xeaa94ed1371525e6n;
      value: __gh_codegen.thruput_nft_if$v0_1$error$NftError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace NftMetadata {
  export namespace v0_1 {
    export type NameArgs = void;
    export type NameResult = string;

    export type SymbolArgs = void;
    export type SymbolResult = string;

    export interface TokenMetadataArgs {
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type TokenMetadataResult =
      __gh_codegen.thruput_nft_if$v0_1$TokenMetadata;

    export interface TokenUriArgs {
      tokenId: __gh_client_contract.FixedBytes<32>;
    }
    export type TokenUriResult = string;

    export type DeclaredException = {
      kind: "declared";
      name: "NftError";
      selector: 0xeaa94ed1371525e6n;
      value: __gh_codegen.thruput_nft_if$v0_1$error$NftError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace NftReceiver {
  export namespace v0_1 {
    export interface OnNftReceivedArgs {
      operator: __gh_protocol.ContractAddress;
      from: __gh_protocol.ContractAddress;
      tokenId: __gh_client_contract.FixedBytes<32>;
      data: globalThis.Uint8Array;
    }
    export type OnNftReceivedResult = void;

    export type DeclaredException = never;
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export const spec: __gh_client_contract.ContractSpec = {
  interfaces: [
    {
      name: __gh_s("ThruputNft"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-nft-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_nft_if::error"),
                declared: __gh_s("NftError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("approve"),
          args: [
            {
              name: __gh_s("to"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("balance_of"),
          args: [
            {
              name: __gh_s("owner"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.U64 },
          effect: null,
        },
        {
          name: __gh_s("get_approved"),
          args: [
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Address },
          effect: null,
        },
        {
          name: __gh_s("is_approved_for_all"),
          args: [
            {
              name: __gh_s("owner"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("operator"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Bool },
          effect: null,
        },
        {
          name: __gh_s("owner_of"),
          args: [
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Address },
          effect: null,
        },
        {
          name: __gh_s("safe_transfer_from"),
          args: [
            {
              name: __gh_s("from"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("to"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
            {
              name: __gh_s("data"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Vector,
                vector: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  max_len: 256n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("set_approval_for_all"),
          args: [
            {
              name: __gh_s("operator"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("approved"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("transfer_from"),
          args: [
            {
              name: __gh_s("from"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("to"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputNftMetadata"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-nft-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_nft_if::error"),
                declared: __gh_s("NftError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("name"),
          args: [],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.String,
            max_len: 100n,
          },
          effect: null,
        },
        {
          name: __gh_s("symbol"),
          args: [],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.String,
            max_len: 10n,
          },
          effect: null,
        },
        {
          name: __gh_s("token_metadata"),
          args: [
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-nft-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_nft_if"),
                declared: __gh_s("TokenMetadata"),
              },
              args: [],
            },
          },
          effect: null,
        },
        {
          name: __gh_s("token_uri"),
          args: [
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
          ],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.String,
            max_len: 256n,
          },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputNftReceiver"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [],
      methods: [
        {
          name: __gh_s("on_nft_received"),
          args: [
            {
              name: __gh_s("operator"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("from"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("token_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 32n,
                },
              },
            },
            {
              name: __gh_s("data"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Vector,
                vector: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  max_len: 256n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
  ],
  type_defs: [
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefStruct,
      struct_def: {
        name: {
          crate_name: __gh_s("thruput-nft-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_nft_if"),
          declared: __gh_s("OnchainMetadata"),
        },
        type_params: [],
        fields: [
          {
            name: __gh_s("name"),
            ty: {
              v: __gh_contract_spec.ContractTypeKind.String,
              max_len: 100n,
            },
          },
          {
            name: __gh_s("description"),
            ty: {
              v: __gh_contract_spec.ContractTypeKind.String,
              max_len: 1024n,
            },
          },
          {
            name: __gh_s("image"),
            ty: {
              v: __gh_contract_spec.ContractTypeKind.String,
              max_len: 512n,
            },
          },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefUnion,
      union_def: {
        name: {
          crate_name: __gh_s("thruput-nft-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_nft_if"),
          declared: __gh_s("TokenMetadata"),
        },
        type_params: [],
        cases: [
          {
            name: __gh_s("Uri"),
            discriminant: 1n,
            case_type: {
              v: __gh_contract_spec.ContractUnionCaseKind.UnionCaseTuple,
              tuple: [
                {
                  v: __gh_contract_spec.ContractTypeKind.String,
                  max_len: 256n,
                },
              ],
            },
          },
          {
            name: __gh_s("Onchain"),
            discriminant: 2n,
            case_type: {
              v: __gh_contract_spec.ContractUnionCaseKind.UnionCaseTuple,
              tuple: [
                {
                  v: __gh_contract_spec.ContractTypeKind.Named,
                  named: {
                    name: {
                      crate_name: __gh_s("thruput-nft-if"),
                      major: __gh_s("0.1"),
                      module_path: __gh_s("thruput_nft_if"),
                      declared: __gh_s("OnchainMetadata"),
                    },
                    args: [],
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefEnum,
      enum_def: {
        name: {
          crate_name: __gh_s("thruput-nft-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_nft_if::error"),
          declared: __gh_s("NftError"),
        },
        variants: [
          { name: __gh_s("NonexistentToken"), value: 1n },
          { name: __gh_s("IncorrectOwner"), value: 2n },
          { name: __gh_s("InvalidReceiver"), value: 3n },
          { name: __gh_s("InsufficientApproval"), value: 4n },
          { name: __gh_s("InvalidApprover"), value: 5n },
          { name: __gh_s("NoTokenUri"), value: 6n },
        ],
      },
    },
  ],
  events: [
    {
      name: {
        crate_name: __gh_s("thruput-nft-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_nft_if::events"),
        declared: __gh_s("ApprovalEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "b7d77fae7a61b638070a3882d9c28b355d1c0f94149b460ecfd3a05535556700",
        ),
      ),
      topics: [
        {
          name: __gh_s("owner"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("approved"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("token_id"),
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Array,
            array: {
              element: { v: __gh_contract_spec.ContractTypeKind.U8 },
              len: 32n,
            },
          },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-nft-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_nft_if::events"),
        declared: __gh_s("ApprovalForAllEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "61708c287a0375f2675f5f401b191b66c34075a4b55a4f3081cdf00c3e4317f3",
        ),
      ),
      topics: [
        {
          name: __gh_s("owner"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("operator"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("approved"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-nft-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_nft_if::events"),
        declared: __gh_s("BurnEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "2fdad2374e1edb5489367d8fd351caa0b03dc538e702f5df11bf85d04da8a039",
        ),
      ),
      topics: [
        {
          name: __gh_s("from"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("token_id"),
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Array,
            array: {
              element: { v: __gh_contract_spec.ContractTypeKind.U8 },
              len: 32n,
            },
          },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-nft-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_nft_if::events"),
        declared: __gh_s("MintEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "d7066e07ecc2fbd7d2581ba1f32308b9a7e19690cbf0b1f00a8d4daafc106616",
        ),
      ),
      topics: [
        {
          name: __gh_s("to"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("token_id"),
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Array,
            array: {
              element: { v: __gh_contract_spec.ContractTypeKind.U8 },
              len: 32n,
            },
          },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-nft-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_nft_if::events"),
        declared: __gh_s("TransferEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "ba3f01ac6a09369315064bb04390e8bbce590e1c3005ef1e10e93ac87cc5756f",
        ),
      ),
      topics: [
        {
          name: __gh_s("from"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("to"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("token_id"),
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Array,
            array: {
              element: { v: __gh_contract_spec.ContractTypeKind.U8 },
              len: 32n,
            },
          },
        },
      ],
    },
  ],
};

const __gh_codecs = __gh_client_contract.createContractCodecContext(
  spec.type_defs,
);

export const Nft = {
  v0_1: {
    approve: __gh_client_contract.defineContractMethod<
      Nft.v0_1.ApproveArgs,
      Nft.v0_1.ApproveResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "approve",
      publicName: "approve",
      entrypoint: __gh_entrypoints.Nft.v0_1.approve,
      effect: spec.interfaces[0]!.methods[0]!.effect,
      args: [
        {
          abiName: "to",
          publicName: "to",
          type: spec.interfaces[0]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[0]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    balanceOf: __gh_client_contract.defineContractMethod<
      Nft.v0_1.BalanceOfArgs,
      Nft.v0_1.BalanceOfResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "balance_of",
      publicName: "balanceOf",
      entrypoint: __gh_entrypoints.Nft.v0_1.balanceOf,
      effect: spec.interfaces[0]!.methods[1]!.effect,
      args: [
        {
          abiName: "owner",
          publicName: "owner",
          type: spec.interfaces[0]!.methods[1]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    getApproved: __gh_client_contract.defineContractMethod<
      Nft.v0_1.GetApprovedArgs,
      Nft.v0_1.GetApprovedResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "get_approved",
      publicName: "getApproved",
      entrypoint: __gh_entrypoints.Nft.v0_1.getApproved,
      effect: spec.interfaces[0]!.methods[2]!.effect,
      args: [
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[0]!.methods[2]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    isApprovedForAll: __gh_client_contract.defineContractMethod<
      Nft.v0_1.IsApprovedForAllArgs,
      Nft.v0_1.IsApprovedForAllResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "is_approved_for_all",
      publicName: "isApprovedForAll",
      entrypoint: __gh_entrypoints.Nft.v0_1.isApprovedForAll,
      effect: spec.interfaces[0]!.methods[3]!.effect,
      args: [
        {
          abiName: "owner",
          publicName: "owner",
          type: spec.interfaces[0]!.methods[3]!.args[0]!.ty,
        },
        {
          abiName: "operator",
          publicName: "operator",
          type: spec.interfaces[0]!.methods[3]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[3]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    ownerOf: __gh_client_contract.defineContractMethod<
      Nft.v0_1.OwnerOfArgs,
      Nft.v0_1.OwnerOfResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "owner_of",
      publicName: "ownerOf",
      entrypoint: __gh_entrypoints.Nft.v0_1.ownerOf,
      effect: spec.interfaces[0]!.methods[4]!.effect,
      args: [
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[0]!.methods[4]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[4]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    safeTransferFrom: __gh_client_contract.defineContractMethod<
      Nft.v0_1.SafeTransferFromArgs,
      Nft.v0_1.SafeTransferFromResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "safe_transfer_from",
      publicName: "safeTransferFrom",
      entrypoint: __gh_entrypoints.Nft.v0_1.safeTransferFrom,
      effect: spec.interfaces[0]!.methods[5]!.effect,
      args: [
        {
          abiName: "from",
          publicName: "from",
          type: spec.interfaces[0]!.methods[5]!.args[0]!.ty,
        },
        {
          abiName: "to",
          publicName: "to",
          type: spec.interfaces[0]!.methods[5]!.args[1]!.ty,
        },
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[0]!.methods[5]!.args[2]!.ty,
        },
        {
          abiName: "data",
          publicName: "data",
          type: spec.interfaces[0]!.methods[5]!.args[3]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[5]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    setApprovalForAll: __gh_client_contract.defineContractMethod<
      Nft.v0_1.SetApprovalForAllArgs,
      Nft.v0_1.SetApprovalForAllResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "set_approval_for_all",
      publicName: "setApprovalForAll",
      entrypoint: __gh_entrypoints.Nft.v0_1.setApprovalForAll,
      effect: spec.interfaces[0]!.methods[6]!.effect,
      args: [
        {
          abiName: "operator",
          publicName: "operator",
          type: spec.interfaces[0]!.methods[6]!.args[0]!.ty,
        },
        {
          abiName: "approved",
          publicName: "approved",
          type: spec.interfaces[0]!.methods[6]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[6]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    transferFrom: __gh_client_contract.defineContractMethod<
      Nft.v0_1.TransferFromArgs,
      Nft.v0_1.TransferFromResult,
      Nft.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNft",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "transfer_from",
      publicName: "transferFrom",
      entrypoint: __gh_entrypoints.Nft.v0_1.transferFrom,
      effect: spec.interfaces[0]!.methods[7]!.effect,
      args: [
        {
          abiName: "from",
          publicName: "from",
          type: spec.interfaces[0]!.methods[7]!.args[0]!.ty,
        },
        {
          abiName: "to",
          publicName: "to",
          type: spec.interfaces[0]!.methods[7]!.args[1]!.ty,
        },
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[0]!.methods[7]!.args[2]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[7]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const NftMetadata = {
  v0_1: {
    name: __gh_client_contract.defineContractMethod<
      NftMetadata.v0_1.NameArgs,
      NftMetadata.v0_1.NameResult,
      NftMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNftMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "name",
      publicName: "name",
      entrypoint: __gh_entrypoints.NftMetadata.v0_1.name,
      effect: spec.interfaces[1]!.methods[0]!.effect,
      args: [],
      returnType: spec.interfaces[1]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    symbol: __gh_client_contract.defineContractMethod<
      NftMetadata.v0_1.SymbolArgs,
      NftMetadata.v0_1.SymbolResult,
      NftMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNftMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "symbol",
      publicName: "symbol",
      entrypoint: __gh_entrypoints.NftMetadata.v0_1.symbol,
      effect: spec.interfaces[1]!.methods[1]!.effect,
      args: [],
      returnType: spec.interfaces[1]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    tokenMetadata: __gh_client_contract.defineContractMethod<
      NftMetadata.v0_1.TokenMetadataArgs,
      NftMetadata.v0_1.TokenMetadataResult,
      NftMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNftMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "token_metadata",
      publicName: "tokenMetadata",
      entrypoint: __gh_entrypoints.NftMetadata.v0_1.tokenMetadata,
      effect: spec.interfaces[1]!.methods[2]!.effect,
      args: [
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[1]!.methods[2]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[1]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    tokenUri: __gh_client_contract.defineContractMethod<
      NftMetadata.v0_1.TokenUriArgs,
      NftMetadata.v0_1.TokenUriResult,
      NftMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNftMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "token_uri",
      publicName: "tokenUri",
      entrypoint: __gh_entrypoints.NftMetadata.v0_1.tokenUri,
      effect: spec.interfaces[1]!.methods[3]!.effect,
      args: [
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[1]!.methods[3]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[1]!.methods[3]!.return_type,
      throws: [
        {
          selector: 0xeaa94ed1371525e6n,
          name: "NftError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const NftReceiver = {
  v0_1: {
    onNftReceived: __gh_client_contract.defineContractMethod<
      NftReceiver.v0_1.OnNftReceivedArgs,
      NftReceiver.v0_1.OnNftReceivedResult,
      NftReceiver.v0_1.DeclaredException
    >({
      interfaceName: "ThruputNftReceiver",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "on_nft_received",
      publicName: "onNftReceived",
      entrypoint: __gh_entrypoints.NftReceiver.v0_1.onNftReceived,
      effect: spec.interfaces[2]!.methods[0]!.effect,
      args: [
        {
          abiName: "operator",
          publicName: "operator",
          type: spec.interfaces[2]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "from",
          publicName: "from",
          type: spec.interfaces[2]!.methods[0]!.args[1]!.ty,
        },
        {
          abiName: "token_id",
          publicName: "tokenId",
          type: spec.interfaces[2]!.methods[0]!.args[2]!.ty,
        },
        {
          abiName: "data",
          publicName: "data",
          type: spec.interfaces[2]!.methods[0]!.args[3]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[0]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const thruput_nft_if = {
  v0_1: {
    error: {
      NftError: {
        NonexistentToken: 1n,
        IncorrectOwner: 2n,
        InvalidReceiver: 3n,
        InsufficientApproval: 4n,
        InvalidApprover: 5n,
        NoTokenUri: 6n,
      },
    },
    events: {
      ApprovalEvent: __gh_client_contract.defineContractEvent<
        "ApprovalEvent",
        thruput_nft_if.v0_1.events.ApprovalEvent["topics"],
        thruput_nft_if.v0_1.events.ApprovalEvent["fields"],
        thruput_nft_if.v0_1.events.ApprovalEventFilter
      >({
        name: "ApprovalEvent",
        signature: spec.events[0]!.signature,
        topics: [
          {
            name: "owner",
            type: spec.events[0]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "approved",
            type: spec.events[0]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "token_id", type: spec.events[0]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      ApprovalForAllEvent: __gh_client_contract.defineContractEvent<
        "ApprovalForAllEvent",
        thruput_nft_if.v0_1.events.ApprovalForAllEvent["topics"],
        thruput_nft_if.v0_1.events.ApprovalForAllEvent["fields"],
        thruput_nft_if.v0_1.events.ApprovalForAllEventFilter
      >({
        name: "ApprovalForAllEvent",
        signature: spec.events[1]!.signature,
        topics: [
          {
            name: "owner",
            type: spec.events[1]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "operator",
            type: spec.events[1]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "approved", type: spec.events[1]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      BurnEvent: __gh_client_contract.defineContractEvent<
        "BurnEvent",
        thruput_nft_if.v0_1.events.BurnEvent["topics"],
        thruput_nft_if.v0_1.events.BurnEvent["fields"],
        thruput_nft_if.v0_1.events.BurnEventFilter
      >({
        name: "BurnEvent",
        signature: spec.events[2]!.signature,
        topics: [
          {
            name: "from",
            type: spec.events[2]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "token_id", type: spec.events[2]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      MintEvent: __gh_client_contract.defineContractEvent<
        "MintEvent",
        thruput_nft_if.v0_1.events.MintEvent["topics"],
        thruput_nft_if.v0_1.events.MintEvent["fields"],
        thruput_nft_if.v0_1.events.MintEventFilter
      >({
        name: "MintEvent",
        signature: spec.events[3]!.signature,
        topics: [
          {
            name: "to",
            type: spec.events[3]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "token_id", type: spec.events[3]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      TransferEvent: __gh_client_contract.defineContractEvent<
        "TransferEvent",
        thruput_nft_if.v0_1.events.TransferEvent["topics"],
        thruput_nft_if.v0_1.events.TransferEvent["fields"],
        thruput_nft_if.v0_1.events.TransferEventFilter
      >({
        name: "TransferEvent",
        signature: spec.events[4]!.signature,
        topics: [
          {
            name: "from",
            type: spec.events[4]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "to",
            type: spec.events[4]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "token_id", type: spec.events[4]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
    },
  },
} as const;

export type NftEvent =
  | thruput_nft_if.v0_1.events.ApprovalEvent
  | thruput_nft_if.v0_1.events.ApprovalForAllEvent
  | thruput_nft_if.v0_1.events.BurnEvent
  | thruput_nft_if.v0_1.events.MintEvent
  | thruput_nft_if.v0_1.events.TransferEvent;

export function decodeEvent(__gh_event: {
  topics: globalThis.Uint8Array[];
  data: globalThis.Uint8Array;
}): NftEvent | null {
  return (
    thruput_nft_if.v0_1.events.ApprovalEvent.decode(__gh_event) ??
    thruput_nft_if.v0_1.events.ApprovalForAllEvent.decode(__gh_event) ??
    thruput_nft_if.v0_1.events.BurnEvent.decode(__gh_event) ??
    thruput_nft_if.v0_1.events.MintEvent.decode(__gh_event) ??
    thruput_nft_if.v0_1.events.TransferEvent.decode(__gh_event)
  );
}

// The types the namespaces above refer to, under names no declaration can capture.
export namespace __gh_codegen {
  export type thruput_nft_if$v0_1$OnchainMetadata =
    thruput_nft_if.v0_1.OnchainMetadata;
  export type thruput_nft_if$v0_1$TokenMetadata =
    thruput_nft_if.v0_1.TokenMetadata;
  export type thruput_nft_if$v0_1$error$NftError =
    thruput_nft_if.v0_1.error.NftError;
}
