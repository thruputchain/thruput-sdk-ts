// Generated from interface_discovery.spec.xdr - ThruputInterfaceDiscovery interface v0.1.85-rc.3
// DO NOT EDIT. Re-run codegen to update.

import * as __gh_protocol from "@thruputchain/protocol";
import * as __gh_protocol_utils from "@thruputchain/protocol/utils";
import * as __gh_contract_spec from "@thruputchain/contract-spec";
import * as __gh_client_contract from "../contract/index.js";

const __gh_s = __gh_contract_spec.contractSpecString;

const __gh_entrypoints = {
  InterfaceDiscovery: {
    v0_1: {
      supportsInterface: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("3562b0ff71993a6b"),
      ),
      supportsInterfaces: __gh_protocol.contractEntrypointID(
        __gh_protocol_utils.fromHex("07dd090203ef10a8"),
      ),
    },
  },
} as const;

export namespace InterfaceDiscovery {
  export namespace v0_1 {
    export interface SupportsInterfaceArgs {
      interfaceId: __gh_client_contract.FixedBytes<8>;
    }
    export type SupportsInterfaceResult = boolean;

    export interface SupportsInterfacesArgs {
      interfaceIds: __gh_client_contract.FixedBytes<8>[];
    }
    export type SupportsInterfacesResult = boolean[];

    export type DeclaredException = never;
    export type Exception =
      __gh_client_contract.ContractException<DeclaredException>;
  }
}

export const spec: __gh_client_contract.ContractSpec = {
  interfaces: [
    {
      name: __gh_s("ThruputInterfaceDiscovery"),
      vers: __gh_s("0.1.85-rc.3"),
      throws: [],
      methods: [
        {
          name: __gh_s("supports_interface"),
          args: [
            {
              name: __gh_s("interface_id"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Array,
                array: {
                  element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                  len: 8n,
                },
              },
            },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Bool },
          effect: null,
        },
        {
          name: __gh_s("supports_interfaces"),
          args: [
            {
              name: __gh_s("interface_ids"),
              ty: {
                v: __gh_contract_spec.ContractTypeKind.Vector,
                vector: {
                  element: {
                    v: __gh_contract_spec.ContractTypeKind.Array,
                    array: {
                      element: { v: __gh_contract_spec.ContractTypeKind.U8 },
                      len: 8n,
                    },
                  },
                  max_len: 32n,
                },
              },
            },
          ],
          return_type: {
            v: __gh_contract_spec.ContractTypeKind.Vector,
            vector: {
              element: { v: __gh_contract_spec.ContractTypeKind.Bool },
              max_len: 32n,
            },
          },
          effect: null,
        },
      ],
    },
  ],
  type_defs: [],
  events: [],
};

const __gh_codecs = __gh_client_contract.createContractCodecContext(
  spec.type_defs,
);

export const InterfaceDiscovery = {
  v0_1: {
    supportsInterface: __gh_client_contract.defineContractMethod<
      InterfaceDiscovery.v0_1.SupportsInterfaceArgs,
      InterfaceDiscovery.v0_1.SupportsInterfaceResult,
      InterfaceDiscovery.v0_1.DeclaredException
    >({
      interfaceName: "ThruputInterfaceDiscovery",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "supports_interface",
      publicName: "supportsInterface",
      entrypoint: __gh_entrypoints.InterfaceDiscovery.v0_1.supportsInterface,
      effect: spec.interfaces[0]!.methods[0]!.effect,
      args: [
        {
          abiName: "interface_id",
          publicName: "interfaceId",
          type: spec.interfaces[0]!.methods[0]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[0]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
    supportsInterfaces: __gh_client_contract.defineContractMethod<
      InterfaceDiscovery.v0_1.SupportsInterfacesArgs,
      InterfaceDiscovery.v0_1.SupportsInterfacesResult,
      InterfaceDiscovery.v0_1.DeclaredException
    >({
      interfaceName: "ThruputInterfaceDiscovery",
      interfaceVersion: "0.1.85-rc.3",
      abiName: "supports_interfaces",
      publicName: "supportsInterfaces",
      entrypoint: __gh_entrypoints.InterfaceDiscovery.v0_1.supportsInterfaces,
      effect: spec.interfaces[0]!.methods[1]!.effect,
      args: [
        {
          abiName: "interface_ids",
          publicName: "interfaceIds",
          type: spec.interfaces[0]!.methods[1]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[1]!.return_type,
      throws: [],
      codecs: __gh_codecs,
    }),
  },
} as const;
