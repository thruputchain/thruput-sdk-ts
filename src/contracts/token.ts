// Generated from token.spec.xdr - ThruputToken interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenAdmin interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenAllowanceExpiry interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenAuthorization interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenBalanceCleanup interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenBurn interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenClawback interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenMetadata interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenMint interface v0.1.85-rc.3
// Generated from token.spec.xdr - ThruputTokenPausable interface v0.1.85-rc.3
// DO NOT EDIT. Re-run codegen to update.

import * as __gh_protocol from "@thruputchain/protocol";
import * as __gh_protocol_utils from "@thruputchain/protocol/utils";
import * as __gh_contract_spec from "@thruputchain/contract-spec";
import * as __gh_client_contract from "../contract/index.js";

const __gh_s = __gh_contract_spec.contractSpecString;

const __gh_entrypoints = {
  Token: {
    v0_1: {
      adjustAllowance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("631da1c8d1051d86"),
      ),
      allowance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("2f84689a218b0cef"),
      ),
      deleteAllowance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("10601652b77c456a"),
      ),
      getBalance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("e411796779e1369b"),
      ),
      getBalanceOf: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("16a251e878a2686b"),
      ),
      totalSupply: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("b84bfe3c6ef0cbff"),
      ),
      transfer: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("0d6f079f53749760"),
      ),
      transferFrom: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("3e34bff712bf3989"),
      ),
    },
  },
  TokenAdmin: {
    v0_1: {
      admin: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("ac4ffb8f81e180d0"),
      ),
      minter: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("b765290bdc55e58c"),
      ),
      policy: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("b89c0b345e17248e"),
      ),
      setAdmin: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("236714f58bfdfcbb"),
      ),
      setMinter: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("ada842a3d8837c72"),
      ),
    },
  },
  TokenAllowanceExpiry: {
    v0_1: {
      resetAllowance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("0d5a22a28e3a035c"),
      ),
    },
  },
  TokenAuthorization: {
    v0_1: {
      authorized: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("09393e3032fa45e2"),
      ),
      setAuthorized: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("6c96a1ef96b1025a"),
      ),
    },
  },
  TokenBalanceCleanup: {
    v0_1: {
      deleteBalance: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("2b85d3819d4b180d"),
      ),
    },
  },
  TokenBurn: {
    v0_1: {
      burn: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("679ce058c97511f1"),
      ),
      burnFrom: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("f3d4eefd5c83865b"),
      ),
    },
  },
  TokenClawback: {
    v0_1: {
      clawback: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("a0dbcff760452038"),
      ),
    },
  },
  TokenMetadata: {
    v0_1: {
      decimals: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("213e43f2ff556761"),
      ),
      name: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("0cf8d0c602fb3101"),
      ),
      symbol: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("78cd89ecb7a624f7"),
      ),
    },
  },
  TokenMint: {
    v0_1: {
      mint: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("c3d41582872b9a65"),
      ),
    },
  },
  TokenPausable: {
    v0_1: {
      pause: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("04d05a7a2a6610d4"),
      ),
      paused: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("91448a4a5ded2672"),
      ),
      unpause: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("04fe607c917d9e9a"),
      ),
    },
  },
} as const;

export namespace thruput_token_controls_if {
  export namespace v0_1 {
    export interface Policy {
      auth_required: boolean;
      auth_revocable: boolean;
      clawback_enabled: boolean;
    }

    export namespace error {
      export type TokenControlsError = 1n | 2n | 3n | 4n | 5n;
    }

    export namespace events {
      export interface ClawbackEvent extends __gh_client_contract.DecodedContractEvent<
        "ClawbackEvent",
        { from: __gh_protocol.ContractAddress },
        { amount: bigint }
      > {}

      export interface ClawbackEventFilter {
        from?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface SetAdminEvent extends __gh_client_contract.DecodedContractEvent<
        "SetAdminEvent",
        { admin: __gh_protocol.ContractAddress },
        { new_admin: __gh_protocol.ContractAddress }
      > {}

      export interface SetAdminEventFilter {
        admin?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface SetAuthorizedEvent extends __gh_client_contract.DecodedContractEvent<
        "SetAuthorizedEvent",
        { id: __gh_protocol.ContractAddress },
        { authorize: boolean }
      > {}

      export interface SetAuthorizedEventFilter {
        id?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface SetMinterEvent extends __gh_client_contract.DecodedContractEvent<
        "SetMinterEvent",
        { minter: __gh_protocol.ContractAddress },
        { new_minter: __gh_protocol.ContractAddress }
      > {}

      export interface SetMinterEventFilter {
        minter?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }
    }
  }
}

export namespace thruput_token_if {
  export namespace v0_1 {
    export namespace error {
      export type TokenError = 1n | 2n | 3n | 4n | 5n | 100n;
    }

    export namespace events {
      export interface AllowanceChangeEvent extends __gh_client_contract.DecodedContractEvent<
        "AllowanceChangeEvent",
        {
          owner: __gh_protocol.ContractAddress;
          spender: __gh_protocol.ContractAddress;
        },
        { difference: bigint }
      > {}

      export interface AllowanceChangeEventFilter {
        owner?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        spender?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface AllowanceDeleteEvent extends __gh_client_contract.DecodedContractEvent<
        "AllowanceDeleteEvent",
        {
          owner: __gh_protocol.ContractAddress;
          spender: __gh_protocol.ContractAddress;
        },
        { removed: bigint }
      > {}

      export interface AllowanceDeleteEventFilter {
        owner?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        spender?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface AllowanceResetEvent extends __gh_client_contract.DecodedContractEvent<
        "AllowanceResetEvent",
        {
          owner: __gh_protocol.ContractAddress;
          spender: __gh_protocol.ContractAddress;
        },
        { removed: bigint; until: bigint }
      > {}

      export interface AllowanceResetEventFilter {
        owner?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        spender?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface BurnEvent extends __gh_client_contract.DecodedContractEvent<
        "BurnEvent",
        { from: __gh_protocol.ContractAddress },
        { amount: bigint }
      > {}

      export interface BurnEventFilter {
        from?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }

      export interface MintEvent extends __gh_client_contract.DecodedContractEvent<
        "MintEvent",
        { to: __gh_protocol.ContractAddress },
        { amount: bigint }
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
        { amount: bigint }
      > {}

      export interface TransferEventFilter {
        from?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
        to?: __gh_client_contract.ContractEventFilterValue<__gh_protocol.ContractAddress>;
      }
    }
  }
}

export namespace thruput_token_pausable_if {
  export namespace v0_1 {
    export namespace error {
      export type TokenPausableError = 1n | 2n | 3n;
    }

    export namespace events {
      export interface PausedEvent extends __gh_client_contract.DecodedContractEvent<
        "PausedEvent",
        {},
        { account: __gh_protocol.ContractAddress }
      > {}

      export type PausedEventFilter = globalThis.Record<string, never>;

      export interface UnpausedEvent extends __gh_client_contract.DecodedContractEvent<
        "UnpausedEvent",
        {},
        { account: __gh_protocol.ContractAddress }
      > {}

      export type UnpausedEventFilter = globalThis.Record<string, never>;
    }
  }
}

export namespace Token {
  export namespace v0_1 {
    export interface AdjustAllowanceArgs {
      spender: __gh_protocol.ContractAddress;
      difference: bigint;
    }
    export type AdjustAllowanceResult = void;

    export interface AllowanceArgs {
      owner: __gh_protocol.ContractAddress;
      spender: __gh_protocol.ContractAddress;
    }
    export type AllowanceResult = bigint;

    export interface DeleteAllowanceArgs {
      spender: __gh_protocol.ContractAddress;
    }
    export type DeleteAllowanceResult = void;

    export type GetBalanceArgs = void;
    export type GetBalanceResult = bigint;

    export interface GetBalanceOfArgs {
      addr: __gh_protocol.ContractAddress;
    }
    export type GetBalanceOfResult = bigint;

    export type TotalSupplyArgs = void;
    export type TotalSupplyResult = bigint;

    export interface TransferArgs {
      receiver: __gh_protocol.ContractAddress;
      amount: bigint;
    }
    export type TransferResult = void;

    export interface TransferFromArgs {
      owner: __gh_protocol.ContractAddress;
      receiver: __gh_protocol.ContractAddress;
      amount: bigint;
    }
    export type TransferFromResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenError";
      selector: 0x1919b9fd41187557n;
      value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenAdmin {
  export namespace v0_1 {
    export type AdminArgs = void;
    export type AdminResult = __gh_protocol.ContractAddress;

    export type MinterArgs = void;
    export type MinterResult = __gh_protocol.ContractAddress;

    export type PolicyArgs = void;
    export type PolicyResult =
      __gh_codegen.thruput_token_controls_if$v0_1$Policy;

    export interface SetAdminArgs {
      newAdmin: __gh_protocol.ContractAddress;
    }
    export type SetAdminResult = void;

    export interface SetMinterArgs {
      newMinter: __gh_protocol.ContractAddress;
    }
    export type SetMinterResult = void;

    export type DeclaredException =
      | {
          kind: "declared";
          name: "TokenError";
          selector: 0x1919b9fd41187557n;
          value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
        }
      | {
          kind: "declared";
          name: "TokenControlsError";
          selector: 0xcd06bed6198be20bn;
          value: __gh_codegen.thruput_token_controls_if$v0_1$error$TokenControlsError;
        };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenAllowanceExpiry {
  export namespace v0_1 {
    export interface ResetAllowanceArgs {
      spender: __gh_protocol.ContractAddress;
      until: bigint;
    }
    export type ResetAllowanceResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenError";
      selector: 0x1919b9fd41187557n;
      value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenAuthorization {
  export namespace v0_1 {
    export interface AuthorizedArgs {
      id: __gh_protocol.ContractAddress;
    }
    export type AuthorizedResult = boolean;

    export interface SetAuthorizedArgs {
      id: __gh_protocol.ContractAddress;
      authorize: boolean;
    }
    export type SetAuthorizedResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenControlsError";
      selector: 0xcd06bed6198be20bn;
      value: __gh_codegen.thruput_token_controls_if$v0_1$error$TokenControlsError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenBalanceCleanup {
  export namespace v0_1 {
    export type DeleteBalanceArgs = void;
    export type DeleteBalanceResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenError";
      selector: 0x1919b9fd41187557n;
      value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenBurn {
  export namespace v0_1 {
    export interface BurnArgs {
      amount: bigint;
    }
    export type BurnResult = void;

    export interface BurnFromArgs {
      owner: __gh_protocol.ContractAddress;
      amount: bigint;
    }
    export type BurnFromResult = void;

    export type DeclaredException =
      | {
          kind: "declared";
          name: "TokenError";
          selector: 0x1919b9fd41187557n;
          value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
        }
      | {
          kind: "declared";
          name: "TokenControlsError";
          selector: 0xcd06bed6198be20bn;
          value: __gh_codegen.thruput_token_controls_if$v0_1$error$TokenControlsError;
        };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenClawback {
  export namespace v0_1 {
    export interface ClawbackArgs {
      from: __gh_protocol.ContractAddress;
      amount: bigint;
    }
    export type ClawbackResult = void;

    export type DeclaredException =
      | {
          kind: "declared";
          name: "TokenError";
          selector: 0x1919b9fd41187557n;
          value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
        }
      | {
          kind: "declared";
          name: "TokenControlsError";
          selector: 0xcd06bed6198be20bn;
          value: __gh_codegen.thruput_token_controls_if$v0_1$error$TokenControlsError;
        };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenMetadata {
  export namespace v0_1 {
    export type DecimalsArgs = void;
    export type DecimalsResult = bigint;

    export type NameArgs = void;
    export type NameResult = string;

    export type SymbolArgs = void;
    export type SymbolResult = string;

    export type DeclaredException = never;
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenMint {
  export namespace v0_1 {
    export interface MintArgs {
      receiver: __gh_protocol.ContractAddress;
      amount: bigint;
    }
    export type MintResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenError";
      selector: 0x1919b9fd41187557n;
      value: __gh_codegen.thruput_token_if$v0_1$error$TokenError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace TokenPausable {
  export namespace v0_1 {
    export type PauseArgs = void;
    export type PauseResult = void;

    export type PausedArgs = void;
    export type PausedResult = boolean;

    export type UnpauseArgs = void;
    export type UnpauseResult = void;

    export type DeclaredException = {
      kind: "declared";
      name: "TokenPausableError";
      selector: 0x644f1e2c05ccf22cn;
      value: __gh_codegen.thruput_token_pausable_if$v0_1$error$TokenPausableError;
    };
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export const spec: __gh_client_contract.ContractSpec = {
  interfaces: [
    {
      name: __gh_s("ThruputToken"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("adjust_allowance"),
          args: [
            {
              name: __gh_s("spender"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("difference"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
        {
          name: __gh_s("allowance"),
          args: [
            {
              name: __gh_s("owner"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("spender"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.I128 },
          effect: __gh_client_contract.ContractMethodEffect.EffectReadOnly,
        },
        {
          name: __gh_s("delete_allowance"),
          args: [
            {
              name: __gh_s("spender"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
        {
          name: __gh_s("get_balance"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.I128 },
          effect: __gh_client_contract.ContractMethodEffect.EffectReadOnly,
        },
        {
          name: __gh_s("get_balance_of"),
          args: [
            {
              name: __gh_s("addr"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.I128 },
          effect: __gh_client_contract.ContractMethodEffect.EffectReadOnly,
        },
        {
          name: __gh_s("total_supply"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.I128 },
          effect: __gh_client_contract.ContractMethodEffect.EffectReadOnly,
        },
        {
          name: __gh_s("transfer"),
          args: [
            {
              name: __gh_s("receiver"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
        {
          name: __gh_s("transfer_from"),
          args: [
            {
              name: __gh_s("owner"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("receiver"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenAdmin"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
        {
          selector: 0xcd06bed6198be20bn,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-controls-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_controls_if::error"),
                declared: __gh_s("TokenControlsError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("admin"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Address },
          effect: null,
        },
        {
          name: __gh_s("minter"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Address },
          effect: null,
        },
        {
          name: __gh_s("policy"),
          args: [],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-controls-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_controls_if"),
                declared: __gh_s("Policy"),
              },
              args: [],
            },
          },
          effect: null,
        },
        {
          name: __gh_s("set_admin"),
          args: [
            {
              name: __gh_s("new_admin"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("set_minter"),
          args: [
            {
              name: __gh_s("new_minter"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenAllowanceExpiry"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("reset_allowance"),
          args: [
            {
              name: __gh_s("spender"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("until"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I64 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenAuthorization"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0xcd06bed6198be20bn,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-controls-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_controls_if::error"),
                declared: __gh_s("TokenControlsError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("authorized"),
          args: [
            {
              name: __gh_s("id"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Bool },
          effect: null,
        },
        {
          name: __gh_s("set_authorized"),
          args: [
            {
              name: __gh_s("id"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("authorize"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenBalanceCleanup"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("delete_balance"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenBurn"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
        {
          selector: 0xcd06bed6198be20bn,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-controls-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_controls_if::error"),
                declared: __gh_s("TokenControlsError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("burn"),
          args: [
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("burn_from"),
          args: [
            {
              name: __gh_s("owner"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenClawback"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
        {
          selector: 0xcd06bed6198be20bn,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-controls-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_controls_if::error"),
                declared: __gh_s("TokenControlsError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("clawback"),
          args: [
            {
              name: __gh_s("from"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenMetadata"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [],
      methods: [
        {
          name: __gh_s("decimals"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.U32 },
          effect: null,
        },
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
            max_len: 12n,
          },
          effect: null,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenMint"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_if::error"),
                declared: __gh_s("TokenError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("mint"),
          args: [
            {
              name: __gh_s("receiver"),
              ty: { v: __gh_contract_spec.ContractTypeKind.Address },
            },
            {
              name: __gh_s("amount"),
              ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("ThruputTokenPausable"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [
        {
          selector: 0x644f1e2c05ccf22cn,
          ty: {
            v: __gh_contract_spec.ContractTypeKind.Named,
            named: {
              name: {
                crate_name: __gh_s("thruput-token-pausable-if"),
                major: __gh_s("0.1"),
                module_path: __gh_s("thruput_token_pausable_if::error"),
                declared: __gh_s("TokenPausableError"),
              },
              args: [],
            },
          },
        },
      ],
      methods: [
        {
          name: __gh_s("pause"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("paused"),
          args: [],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Bool },
          effect: null,
        },
        {
          name: __gh_s("unpause"),
          args: [],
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
          crate_name: __gh_s("thruput-token-controls-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_token_controls_if"),
          declared: __gh_s("Policy"),
        },
        type_params: [],
        fields: [
          {
            name: __gh_s("auth_required"),
            ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
          },
          {
            name: __gh_s("auth_revocable"),
            ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
          },
          {
            name: __gh_s("clawback_enabled"),
            ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
          },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefEnum,
      enum_def: {
        name: {
          crate_name: __gh_s("thruput-token-controls-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_token_controls_if::error"),
          declared: __gh_s("TokenControlsError"),
        },
        variants: [
          { name: __gh_s("NotInitialized"), value: 1n },
          { name: __gh_s("Unauthorized"), value: 2n },
          { name: __gh_s("HolderNotAuthorized"), value: 3n },
          { name: __gh_s("OperationDisabled"), value: 4n },
          { name: __gh_s("InvalidPolicy"), value: 5n },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefEnum,
      enum_def: {
        name: {
          crate_name: __gh_s("thruput-token-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_token_if::error"),
          declared: __gh_s("TokenError"),
        },
        variants: [
          { name: __gh_s("AlreadyInitialized"), value: 1n },
          { name: __gh_s("MustBeContractOwner"), value: 2n },
          { name: __gh_s("TooLarge"), value: 3n },
          { name: __gh_s("BalanceNotZero"), value: 4n },
          { name: __gh_s("NegativeAmount"), value: 5n },
          { name: __gh_s("Internal"), value: 100n },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefEnum,
      enum_def: {
        name: {
          crate_name: __gh_s("thruput-token-pausable-if"),
          major: __gh_s("0.1"),
          module_path: __gh_s("thruput_token_pausable_if::error"),
          declared: __gh_s("TokenPausableError"),
        },
        variants: [
          { name: __gh_s("MustBePauser"), value: 1n },
          { name: __gh_s("EnforcedPause"), value: 2n },
          { name: __gh_s("ExpectedPause"), value: 3n },
        ],
      },
    },
  ],
  events: [
    {
      name: {
        crate_name: __gh_s("thruput-token-controls-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_controls_if::events"),
        declared: __gh_s("ClawbackEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "dfcf2e9a9c1305ee7c2d35d73f9a9d3c2f59c38a6460df5b57a662de1de72f7a",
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
          name: __gh_s("amount"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-controls-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_controls_if::events"),
        declared: __gh_s("SetAdminEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "a32724fd81e3b7ab08db271b346c1a160eeef33b6ac35ebd6792451cc3180dde",
        ),
      ),
      topics: [
        {
          name: __gh_s("admin"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("new_admin"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-controls-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_controls_if::events"),
        declared: __gh_s("SetAuthorizedEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "78a41b9108b71e9671ffc91ad40a0293909e6d5599d3a320257a822cf8b315c3",
        ),
      ),
      topics: [
        {
          name: __gh_s("id"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("authorize"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Bool },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-controls-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_controls_if::events"),
        declared: __gh_s("SetMinterEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "9344538bdc57489a4d6528b7325da5c12dfa1b9f029fd80730aaa30c38334e25",
        ),
      ),
      topics: [
        {
          name: __gh_s("minter"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("new_minter"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("AllowanceChangeEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "5d80d347d1afc1f9992a8f9f06db6d91398b58de1a7997341f381e9a138963ee",
        ),
      ),
      topics: [
        {
          name: __gh_s("owner"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("spender"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("difference"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("AllowanceDeleteEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "ce118d1a30f3a189d2a0e316ca49d855cc9b1dc0484465b2720b60e3cc007fac",
        ),
      ),
      topics: [
        {
          name: __gh_s("owner"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("spender"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("removed"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("AllowanceResetEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "64f6ad068d2b03ee4cd3b130b3c9de0839b3388c17b93eda951ee6a5f667ee51",
        ),
      ),
      topics: [
        {
          name: __gh_s("owner"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
        {
          name: __gh_s("spender"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
      fields: [
        {
          name: __gh_s("removed"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
        {
          name: __gh_s("until"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I64 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("BurnEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "b11f93c48a2536d0e7bfddac09df3b684e2450168b35fe5aa8e04d94c4db789d",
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
          name: __gh_s("amount"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("MintEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "91a7e6523035d36461152a35f3cb28799199d2832101e7769e521c3895fb1fed",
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
          name: __gh_s("amount"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_if::events"),
        declared: __gh_s("TransferEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "a573b6e2ba82b03cbaa55f90736c34750bb227fd48e0380418fae66bb8830945",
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
          name: __gh_s("amount"),
          ty: { v: __gh_contract_spec.ContractTypeKind.I128 },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-pausable-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_pausable_if::events"),
        declared: __gh_s("PausedEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "f357d777f7373cc4f006ac458e76dd942988759864cd6b1d747bdc21f59f0cb5",
        ),
      ),
      topics: [],
      fields: [
        {
          name: __gh_s("account"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
    },
    {
      name: {
        crate_name: __gh_s("thruput-token-pausable-if"),
        major: __gh_s("0.1"),
        module_path: __gh_s("thruput_token_pausable_if::events"),
        declared: __gh_s("UnpausedEvent"),
      },
      signature: __gh_protocol.topic(
        __gh_protocol_utils.fromHex(
          "44ae2f636907b483da1f7115c4862f382530f584e174fded5e3deec73dd58797",
        ),
      ),
      topics: [],
      fields: [
        {
          name: __gh_s("account"),
          ty: { v: __gh_contract_spec.ContractTypeKind.Address },
        },
      ],
    },
  ],
};

const __gh_codecs = __gh_client_contract.createContractCodecContext(
  spec.type_defs,
);

export const Token = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    adjustAllowance: __gh_client_contract.defineContractMethod<
      Token.v0_1.AdjustAllowanceArgs,
      Token.v0_1.AdjustAllowanceResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "adjust_allowance",
      publicName: "adjustAllowance",
      entrypoint: __gh_entrypoints.Token.v0_1.adjustAllowance,
      effect: spec.interfaces[0]!.methods[0]!.effect,
      args: [
        {
          abiName: "spender",
          publicName: "spender",
          type: spec.interfaces[0]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "difference",
          publicName: "difference",
          type: spec.interfaces[0]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: readOnly. Author declaration; not compiler/runtime enforced. */
    allowance: __gh_client_contract.defineContractMethod<
      Token.v0_1.AllowanceArgs,
      Token.v0_1.AllowanceResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "allowance",
      publicName: "allowance",
      entrypoint: __gh_entrypoints.Token.v0_1.allowance,
      effect: spec.interfaces[0]!.methods[1]!.effect,
      args: [
        {
          abiName: "owner",
          publicName: "owner",
          type: spec.interfaces[0]!.methods[1]!.args[0]!.ty,
        },
        {
          abiName: "spender",
          publicName: "spender",
          type: spec.interfaces[0]!.methods[1]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    deleteAllowance: __gh_client_contract.defineContractMethod<
      Token.v0_1.DeleteAllowanceArgs,
      Token.v0_1.DeleteAllowanceResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "delete_allowance",
      publicName: "deleteAllowance",
      entrypoint: __gh_entrypoints.Token.v0_1.deleteAllowance,
      effect: spec.interfaces[0]!.methods[2]!.effect,
      args: [
        {
          abiName: "spender",
          publicName: "spender",
          type: spec.interfaces[0]!.methods[2]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: readOnly. Author declaration; not compiler/runtime enforced. */
    getBalance: __gh_client_contract.defineContractMethod<
      Token.v0_1.GetBalanceArgs,
      Token.v0_1.GetBalanceResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "get_balance",
      publicName: "getBalance",
      entrypoint: __gh_entrypoints.Token.v0_1.getBalance,
      effect: spec.interfaces[0]!.methods[3]!.effect,
      args: [],
      returnType: spec.interfaces[0]!.methods[3]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: readOnly. Author declaration; not compiler/runtime enforced. */
    getBalanceOf: __gh_client_contract.defineContractMethod<
      Token.v0_1.GetBalanceOfArgs,
      Token.v0_1.GetBalanceOfResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "get_balance_of",
      publicName: "getBalanceOf",
      entrypoint: __gh_entrypoints.Token.v0_1.getBalanceOf,
      effect: spec.interfaces[0]!.methods[4]!.effect,
      args: [
        {
          abiName: "addr",
          publicName: "addr",
          type: spec.interfaces[0]!.methods[4]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[4]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: readOnly. Author declaration; not compiler/runtime enforced. */
    totalSupply: __gh_client_contract.defineContractMethod<
      Token.v0_1.TotalSupplyArgs,
      Token.v0_1.TotalSupplyResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "total_supply",
      publicName: "totalSupply",
      entrypoint: __gh_entrypoints.Token.v0_1.totalSupply,
      effect: spec.interfaces[0]!.methods[5]!.effect,
      args: [],
      returnType: spec.interfaces[0]!.methods[5]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    transfer: __gh_client_contract.defineContractMethod<
      Token.v0_1.TransferArgs,
      Token.v0_1.TransferResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "transfer",
      publicName: "transfer",
      entrypoint: __gh_entrypoints.Token.v0_1.transfer,
      effect: spec.interfaces[0]!.methods[6]!.effect,
      args: [
        {
          abiName: "receiver",
          publicName: "receiver",
          type: spec.interfaces[0]!.methods[6]!.args[0]!.ty,
        },
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[0]!.methods[6]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[6]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    transferFrom: __gh_client_contract.defineContractMethod<
      Token.v0_1.TransferFromArgs,
      Token.v0_1.TransferFromResult,
      Token.v0_1.DeclaredException
    >({
      interfaceName: "ThruputToken",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "transfer_from",
      publicName: "transferFrom",
      entrypoint: __gh_entrypoints.Token.v0_1.transferFrom,
      effect: spec.interfaces[0]!.methods[7]!.effect,
      args: [
        {
          abiName: "owner",
          publicName: "owner",
          type: spec.interfaces[0]!.methods[7]!.args[0]!.ty,
        },
        {
          abiName: "receiver",
          publicName: "receiver",
          type: spec.interfaces[0]!.methods[7]!.args[1]!.ty,
        },
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[0]!.methods[7]!.args[2]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[7]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[0]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenAdmin = {
  v0_1: {
    admin: __gh_client_contract.defineContractMethod<
      TokenAdmin.v0_1.AdminArgs,
      TokenAdmin.v0_1.AdminResult,
      TokenAdmin.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAdmin",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "admin",
      publicName: "admin",
      entrypoint: __gh_entrypoints.TokenAdmin.v0_1.admin,
      effect: spec.interfaces[1]!.methods[0]!.effect,
      args: [],
      returnType: spec.interfaces[1]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[1]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    minter: __gh_client_contract.defineContractMethod<
      TokenAdmin.v0_1.MinterArgs,
      TokenAdmin.v0_1.MinterResult,
      TokenAdmin.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAdmin",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "minter",
      publicName: "minter",
      entrypoint: __gh_entrypoints.TokenAdmin.v0_1.minter,
      effect: spec.interfaces[1]!.methods[1]!.effect,
      args: [],
      returnType: spec.interfaces[1]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[1]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    policy: __gh_client_contract.defineContractMethod<
      TokenAdmin.v0_1.PolicyArgs,
      TokenAdmin.v0_1.PolicyResult,
      TokenAdmin.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAdmin",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "policy",
      publicName: "policy",
      entrypoint: __gh_entrypoints.TokenAdmin.v0_1.policy,
      effect: spec.interfaces[1]!.methods[2]!.effect,
      args: [],
      returnType: spec.interfaces[1]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[1]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    setAdmin: __gh_client_contract.defineContractMethod<
      TokenAdmin.v0_1.SetAdminArgs,
      TokenAdmin.v0_1.SetAdminResult,
      TokenAdmin.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAdmin",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "set_admin",
      publicName: "setAdmin",
      entrypoint: __gh_entrypoints.TokenAdmin.v0_1.setAdmin,
      effect: spec.interfaces[1]!.methods[3]!.effect,
      args: [
        {
          abiName: "new_admin",
          publicName: "newAdmin",
          type: spec.interfaces[1]!.methods[3]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[1]!.methods[3]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[1]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    setMinter: __gh_client_contract.defineContractMethod<
      TokenAdmin.v0_1.SetMinterArgs,
      TokenAdmin.v0_1.SetMinterResult,
      TokenAdmin.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAdmin",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "set_minter",
      publicName: "setMinter",
      entrypoint: __gh_entrypoints.TokenAdmin.v0_1.setMinter,
      effect: spec.interfaces[1]!.methods[4]!.effect,
      args: [
        {
          abiName: "new_minter",
          publicName: "newMinter",
          type: spec.interfaces[1]!.methods[4]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[1]!.methods[4]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[1]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[1]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenAllowanceExpiry = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    resetAllowance: __gh_client_contract.defineContractMethod<
      TokenAllowanceExpiry.v0_1.ResetAllowanceArgs,
      TokenAllowanceExpiry.v0_1.ResetAllowanceResult,
      TokenAllowanceExpiry.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAllowanceExpiry",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "reset_allowance",
      publicName: "resetAllowance",
      entrypoint: __gh_entrypoints.TokenAllowanceExpiry.v0_1.resetAllowance,
      effect: spec.interfaces[2]!.methods[0]!.effect,
      args: [
        {
          abiName: "spender",
          publicName: "spender",
          type: spec.interfaces[2]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "until",
          publicName: "until",
          type: spec.interfaces[2]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenAuthorization = {
  v0_1: {
    authorized: __gh_client_contract.defineContractMethod<
      TokenAuthorization.v0_1.AuthorizedArgs,
      TokenAuthorization.v0_1.AuthorizedResult,
      TokenAuthorization.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAuthorization",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "authorized",
      publicName: "authorized",
      entrypoint: __gh_entrypoints.TokenAuthorization.v0_1.authorized,
      effect: spec.interfaces[3]!.methods[0]!.effect,
      args: [
        {
          abiName: "id",
          publicName: "id",
          type: spec.interfaces[3]!.methods[0]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[3]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[3]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    setAuthorized: __gh_client_contract.defineContractMethod<
      TokenAuthorization.v0_1.SetAuthorizedArgs,
      TokenAuthorization.v0_1.SetAuthorizedResult,
      TokenAuthorization.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenAuthorization",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "set_authorized",
      publicName: "setAuthorized",
      entrypoint: __gh_entrypoints.TokenAuthorization.v0_1.setAuthorized,
      effect: spec.interfaces[3]!.methods[1]!.effect,
      args: [
        {
          abiName: "id",
          publicName: "id",
          type: spec.interfaces[3]!.methods[1]!.args[0]!.ty,
        },
        {
          abiName: "authorize",
          publicName: "authorize",
          type: spec.interfaces[3]!.methods[1]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[3]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[3]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenBalanceCleanup = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    deleteBalance: __gh_client_contract.defineContractMethod<
      TokenBalanceCleanup.v0_1.DeleteBalanceArgs,
      TokenBalanceCleanup.v0_1.DeleteBalanceResult,
      TokenBalanceCleanup.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenBalanceCleanup",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "delete_balance",
      publicName: "deleteBalance",
      entrypoint: __gh_entrypoints.TokenBalanceCleanup.v0_1.deleteBalance,
      effect: spec.interfaces[4]!.methods[0]!.effect,
      args: [],
      returnType: spec.interfaces[4]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[4]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenBurn = {
  v0_1: {
    burn: __gh_client_contract.defineContractMethod<
      TokenBurn.v0_1.BurnArgs,
      TokenBurn.v0_1.BurnResult,
      TokenBurn.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenBurn",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "burn",
      publicName: "burn",
      entrypoint: __gh_entrypoints.TokenBurn.v0_1.burn,
      effect: spec.interfaces[5]!.methods[0]!.effect,
      args: [
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[5]!.methods[0]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[5]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[5]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[5]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    burnFrom: __gh_client_contract.defineContractMethod<
      TokenBurn.v0_1.BurnFromArgs,
      TokenBurn.v0_1.BurnFromResult,
      TokenBurn.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenBurn",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "burn_from",
      publicName: "burnFrom",
      entrypoint: __gh_entrypoints.TokenBurn.v0_1.burnFrom,
      effect: spec.interfaces[5]!.methods[1]!.effect,
      args: [
        {
          abiName: "owner",
          publicName: "owner",
          type: spec.interfaces[5]!.methods[1]!.args[0]!.ty,
        },
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[5]!.methods[1]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[5]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[5]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[5]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenClawback = {
  v0_1: {
    clawback: __gh_client_contract.defineContractMethod<
      TokenClawback.v0_1.ClawbackArgs,
      TokenClawback.v0_1.ClawbackResult,
      TokenClawback.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenClawback",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "clawback",
      publicName: "clawback",
      entrypoint: __gh_entrypoints.TokenClawback.v0_1.clawback,
      effect: spec.interfaces[6]!.methods[0]!.effect,
      args: [
        {
          abiName: "from",
          publicName: "from",
          type: spec.interfaces[6]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[6]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[6]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[6]!.throws[0]!.ty,
        },
        {
          selector: 0xcd06bed6198be20bn,
          name: "TokenControlsError",
          type: spec.interfaces[6]!.throws[1]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenMetadata = {
  v0_1: {
    decimals: __gh_client_contract.defineContractMethod<
      TokenMetadata.v0_1.DecimalsArgs,
      TokenMetadata.v0_1.DecimalsResult,
      TokenMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "decimals",
      publicName: "decimals",
      entrypoint: __gh_entrypoints.TokenMetadata.v0_1.decimals,
      effect: spec.interfaces[7]!.methods[0]!.effect,
      args: [],
      returnType: spec.interfaces[7]!.methods[0]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
    name: __gh_client_contract.defineContractMethod<
      TokenMetadata.v0_1.NameArgs,
      TokenMetadata.v0_1.NameResult,
      TokenMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "name",
      publicName: "name",
      entrypoint: __gh_entrypoints.TokenMetadata.v0_1.name,
      effect: spec.interfaces[7]!.methods[1]!.effect,
      args: [],
      returnType: spec.interfaces[7]!.methods[1]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
    symbol: __gh_client_contract.defineContractMethod<
      TokenMetadata.v0_1.SymbolArgs,
      TokenMetadata.v0_1.SymbolResult,
      TokenMetadata.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenMetadata",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "symbol",
      publicName: "symbol",
      entrypoint: __gh_entrypoints.TokenMetadata.v0_1.symbol,
      effect: spec.interfaces[7]!.methods[2]!.effect,
      args: [],
      returnType: spec.interfaces[7]!.methods[2]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenMint = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    mint: __gh_client_contract.defineContractMethod<
      TokenMint.v0_1.MintArgs,
      TokenMint.v0_1.MintResult,
      TokenMint.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenMint",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "mint",
      publicName: "mint",
      entrypoint: __gh_entrypoints.TokenMint.v0_1.mint,
      effect: spec.interfaces[8]!.methods[0]!.effect,
      args: [
        {
          abiName: "receiver",
          publicName: "receiver",
          type: spec.interfaces[8]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "amount",
          publicName: "amount",
          type: spec.interfaces[8]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[8]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x1919b9fd41187557n,
          name: "TokenError",
          type: spec.interfaces[8]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const TokenPausable = {
  v0_1: {
    pause: __gh_client_contract.defineContractMethod<
      TokenPausable.v0_1.PauseArgs,
      TokenPausable.v0_1.PauseResult,
      TokenPausable.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenPausable",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "pause",
      publicName: "pause",
      entrypoint: __gh_entrypoints.TokenPausable.v0_1.pause,
      effect: spec.interfaces[9]!.methods[0]!.effect,
      args: [],
      returnType: spec.interfaces[9]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x644f1e2c05ccf22cn,
          name: "TokenPausableError",
          type: spec.interfaces[9]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    paused: __gh_client_contract.defineContractMethod<
      TokenPausable.v0_1.PausedArgs,
      TokenPausable.v0_1.PausedResult,
      TokenPausable.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenPausable",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "paused",
      publicName: "paused",
      entrypoint: __gh_entrypoints.TokenPausable.v0_1.paused,
      effect: spec.interfaces[9]!.methods[1]!.effect,
      args: [],
      returnType: spec.interfaces[9]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0x644f1e2c05ccf22cn,
          name: "TokenPausableError",
          type: spec.interfaces[9]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    unpause: __gh_client_contract.defineContractMethod<
      TokenPausable.v0_1.UnpauseArgs,
      TokenPausable.v0_1.UnpauseResult,
      TokenPausable.v0_1.DeclaredException
    >({
      interfaceName: "ThruputTokenPausable",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "unpause",
      publicName: "unpause",
      entrypoint: __gh_entrypoints.TokenPausable.v0_1.unpause,
      effect: spec.interfaces[9]!.methods[2]!.effect,
      args: [],
      returnType: spec.interfaces[9]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0x644f1e2c05ccf22cn,
          name: "TokenPausableError",
          type: spec.interfaces[9]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const thruput_token_controls_if = {
  v0_1: {
    error: {
      TokenControlsError: {
        NotInitialized: 1n,
        Unauthorized: 2n,
        HolderNotAuthorized: 3n,
        OperationDisabled: 4n,
        InvalidPolicy: 5n,
      },
    },
    events: {
      ClawbackEvent: __gh_client_contract.defineContractEvent<
        "ClawbackEvent",
        thruput_token_controls_if.v0_1.events.ClawbackEvent["topics"],
        thruput_token_controls_if.v0_1.events.ClawbackEvent["fields"],
        thruput_token_controls_if.v0_1.events.ClawbackEventFilter
      >({
        name: "ClawbackEvent",
        signature: spec.events[0]!.signature,
        topics: [
          {
            name: "from",
            type: spec.events[0]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "amount", type: spec.events[0]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      SetAdminEvent: __gh_client_contract.defineContractEvent<
        "SetAdminEvent",
        thruput_token_controls_if.v0_1.events.SetAdminEvent["topics"],
        thruput_token_controls_if.v0_1.events.SetAdminEvent["fields"],
        thruput_token_controls_if.v0_1.events.SetAdminEventFilter
      >({
        name: "SetAdminEvent",
        signature: spec.events[1]!.signature,
        topics: [
          {
            name: "admin",
            type: spec.events[1]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "new_admin", type: spec.events[1]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      SetAuthorizedEvent: __gh_client_contract.defineContractEvent<
        "SetAuthorizedEvent",
        thruput_token_controls_if.v0_1.events.SetAuthorizedEvent["topics"],
        thruput_token_controls_if.v0_1.events.SetAuthorizedEvent["fields"],
        thruput_token_controls_if.v0_1.events.SetAuthorizedEventFilter
      >({
        name: "SetAuthorizedEvent",
        signature: spec.events[2]!.signature,
        topics: [
          {
            name: "id",
            type: spec.events[2]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "authorize", type: spec.events[2]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      SetMinterEvent: __gh_client_contract.defineContractEvent<
        "SetMinterEvent",
        thruput_token_controls_if.v0_1.events.SetMinterEvent["topics"],
        thruput_token_controls_if.v0_1.events.SetMinterEvent["fields"],
        thruput_token_controls_if.v0_1.events.SetMinterEventFilter
      >({
        name: "SetMinterEvent",
        signature: spec.events[3]!.signature,
        topics: [
          {
            name: "minter",
            type: spec.events[3]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "new_minter", type: spec.events[3]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
    },
  },
} as const;

export const thruput_token_if = {
  v0_1: {
    error: {
      TokenError: {
        AlreadyInitialized: 1n,
        MustBeContractOwner: 2n,
        TooLarge: 3n,
        BalanceNotZero: 4n,
        NegativeAmount: 5n,
        Internal: 100n,
      },
    },
    events: {
      AllowanceChangeEvent: __gh_client_contract.defineContractEvent<
        "AllowanceChangeEvent",
        thruput_token_if.v0_1.events.AllowanceChangeEvent["topics"],
        thruput_token_if.v0_1.events.AllowanceChangeEvent["fields"],
        thruput_token_if.v0_1.events.AllowanceChangeEventFilter
      >({
        name: "AllowanceChangeEvent",
        signature: spec.events[4]!.signature,
        topics: [
          {
            name: "owner",
            type: spec.events[4]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "spender",
            type: spec.events[4]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "difference", type: spec.events[4]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      AllowanceDeleteEvent: __gh_client_contract.defineContractEvent<
        "AllowanceDeleteEvent",
        thruput_token_if.v0_1.events.AllowanceDeleteEvent["topics"],
        thruput_token_if.v0_1.events.AllowanceDeleteEvent["fields"],
        thruput_token_if.v0_1.events.AllowanceDeleteEventFilter
      >({
        name: "AllowanceDeleteEvent",
        signature: spec.events[5]!.signature,
        topics: [
          {
            name: "owner",
            type: spec.events[5]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "spender",
            type: spec.events[5]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "removed", type: spec.events[5]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      AllowanceResetEvent: __gh_client_contract.defineContractEvent<
        "AllowanceResetEvent",
        thruput_token_if.v0_1.events.AllowanceResetEvent["topics"],
        thruput_token_if.v0_1.events.AllowanceResetEvent["fields"],
        thruput_token_if.v0_1.events.AllowanceResetEventFilter
      >({
        name: "AllowanceResetEvent",
        signature: spec.events[6]!.signature,
        topics: [
          {
            name: "owner",
            type: spec.events[6]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "spender",
            type: spec.events[6]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [
          { name: "removed", type: spec.events[6]!.fields[0]!.ty },
          { name: "until", type: spec.events[6]!.fields[1]!.ty },
        ],
        codecs: __gh_codecs,
      }),
      BurnEvent: __gh_client_contract.defineContractEvent<
        "BurnEvent",
        thruput_token_if.v0_1.events.BurnEvent["topics"],
        thruput_token_if.v0_1.events.BurnEvent["fields"],
        thruput_token_if.v0_1.events.BurnEventFilter
      >({
        name: "BurnEvent",
        signature: spec.events[7]!.signature,
        topics: [
          {
            name: "from",
            type: spec.events[7]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "amount", type: spec.events[7]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      MintEvent: __gh_client_contract.defineContractEvent<
        "MintEvent",
        thruput_token_if.v0_1.events.MintEvent["topics"],
        thruput_token_if.v0_1.events.MintEvent["fields"],
        thruput_token_if.v0_1.events.MintEventFilter
      >({
        name: "MintEvent",
        signature: spec.events[8]!.signature,
        topics: [
          {
            name: "to",
            type: spec.events[8]!.topics[0]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "amount", type: spec.events[8]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      TransferEvent: __gh_client_contract.defineContractEvent<
        "TransferEvent",
        thruput_token_if.v0_1.events.TransferEvent["topics"],
        thruput_token_if.v0_1.events.TransferEvent["fields"],
        thruput_token_if.v0_1.events.TransferEventFilter
      >({
        name: "TransferEvent",
        signature: spec.events[9]!.signature,
        topics: [
          {
            name: "from",
            type: spec.events[9]!.topics[0]!.ty,
            representation: "address",
          },
          {
            name: "to",
            type: spec.events[9]!.topics[1]!.ty,
            representation: "address",
          },
        ],
        fields: [{ name: "amount", type: spec.events[9]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
    },
  },
} as const;

export const thruput_token_pausable_if = {
  v0_1: {
    error: {
      TokenPausableError: {
        MustBePauser: 1n,
        EnforcedPause: 2n,
        ExpectedPause: 3n,
      },
    },
    events: {
      PausedEvent: __gh_client_contract.defineContractEvent<
        "PausedEvent",
        thruput_token_pausable_if.v0_1.events.PausedEvent["topics"],
        thruput_token_pausable_if.v0_1.events.PausedEvent["fields"],
        thruput_token_pausable_if.v0_1.events.PausedEventFilter
      >({
        name: "PausedEvent",
        signature: spec.events[10]!.signature,
        topics: [],
        fields: [{ name: "account", type: spec.events[10]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
      UnpausedEvent: __gh_client_contract.defineContractEvent<
        "UnpausedEvent",
        thruput_token_pausable_if.v0_1.events.UnpausedEvent["topics"],
        thruput_token_pausable_if.v0_1.events.UnpausedEvent["fields"],
        thruput_token_pausable_if.v0_1.events.UnpausedEventFilter
      >({
        name: "UnpausedEvent",
        signature: spec.events[11]!.signature,
        topics: [],
        fields: [{ name: "account", type: spec.events[11]!.fields[0]!.ty }],
        codecs: __gh_codecs,
      }),
    },
  },
} as const;

export type TokenEvent =
  | thruput_token_controls_if.v0_1.events.ClawbackEvent
  | thruput_token_controls_if.v0_1.events.SetAdminEvent
  | thruput_token_controls_if.v0_1.events.SetAuthorizedEvent
  | thruput_token_controls_if.v0_1.events.SetMinterEvent
  | thruput_token_if.v0_1.events.AllowanceChangeEvent
  | thruput_token_if.v0_1.events.AllowanceDeleteEvent
  | thruput_token_if.v0_1.events.AllowanceResetEvent
  | thruput_token_if.v0_1.events.BurnEvent
  | thruput_token_if.v0_1.events.MintEvent
  | thruput_token_if.v0_1.events.TransferEvent
  | thruput_token_pausable_if.v0_1.events.PausedEvent
  | thruput_token_pausable_if.v0_1.events.UnpausedEvent;

export function decodeEvent(__gh_event: {
  topics: globalThis.Uint8Array[];
  data: globalThis.Uint8Array;
}): TokenEvent | null {
  return (
    thruput_token_controls_if.v0_1.events.ClawbackEvent.decode(__gh_event) ??
    thruput_token_controls_if.v0_1.events.SetAdminEvent.decode(__gh_event) ??
    thruput_token_controls_if.v0_1.events.SetAuthorizedEvent.decode(
      __gh_event,
    ) ??
    thruput_token_controls_if.v0_1.events.SetMinterEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.AllowanceChangeEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.AllowanceDeleteEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.AllowanceResetEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.BurnEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.MintEvent.decode(__gh_event) ??
    thruput_token_if.v0_1.events.TransferEvent.decode(__gh_event) ??
    thruput_token_pausable_if.v0_1.events.PausedEvent.decode(__gh_event) ??
    thruput_token_pausable_if.v0_1.events.UnpausedEvent.decode(__gh_event)
  );
}

// The types the namespaces above refer to, under names no declaration can capture.
export namespace __gh_codegen {
  export type thruput_token_controls_if$v0_1$Policy =
    thruput_token_controls_if.v0_1.Policy;
  export type thruput_token_controls_if$v0_1$error$TokenControlsError =
    thruput_token_controls_if.v0_1.error.TokenControlsError;
  export type thruput_token_if$v0_1$error$TokenError =
    thruput_token_if.v0_1.error.TokenError;
  export type thruput_token_pausable_if$v0_1$error$TokenPausableError =
    thruput_token_pausable_if.v0_1.error.TokenPausableError;
}
