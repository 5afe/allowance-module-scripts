import { createPublicClient, http, encodeFunctionData } from "viem";
import Safe from "@safe-global/protocol-kit";
import { OperationType, MetaTransactionData } from "@safe-global/types-kit";
import { getAllowanceModuleDeployment } from "@safe-global/safe-modules-deployments";
import * as dotenv from "dotenv";

dotenv.config();

const main = async () => {
  const {
    SAFE_ADDRESS,
    SIGNER_PRIVATE_KEY,
    AGENT_ADDRESS,
    RPC_URL,
    ERC20_TOKEN_ADDRESS,
  } = process.env;

  if (
    !SAFE_ADDRESS ||
    !SIGNER_PRIVATE_KEY ||
    !AGENT_ADDRESS ||
    !RPC_URL ||
    !ERC20_TOKEN_ADDRESS
  ) {
    throw new Error("Missing environment variables in .env file");
  }

  const publicClient = createPublicClient({ transport: http(RPC_URL!) });

  const protocolKit = await Safe.init({
    provider: RPC_URL,
    signer: SIGNER_PRIVATE_KEY,
    safeAddress: SAFE_ADDRESS,
  });

  const chainId = (await publicClient.getChainId()).toString();
  const allowanceModule = getAllowanceModuleDeployment({ network: chainId });

  if (!allowanceModule) {
    throw new Error(`Allowance module not found for chainId [${chainId}]`);
  }

  const allowanceModuleAddress = allowanceModule.networkAddresses[chainId];

  const callData1 = encodeFunctionData({
    abi: allowanceModule.abi,
    functionName: "addDelegate",
    args: [AGENT_ADDRESS],
  });
  const callData2 = encodeFunctionData({
    abi: allowanceModule.abi,
    functionName: "setAllowance",
    args: [AGENT_ADDRESS, ERC20_TOKEN_ADDRESS, 10, 0, 0],
  });

  const safeTransactionData1: MetaTransactionData = {
    to: allowanceModuleAddress,
    value: "0",
    data: callData1,
    operation: OperationType.Call,
  };

  const safeTransactionData2: MetaTransactionData = {
    to: allowanceModuleAddress,
    value: "0",
    data: callData2,
    operation: OperationType.Call,
  };

  const safeTransaction = await protocolKit.createTransaction({
    transactions: [safeTransactionData1, safeTransactionData2],
    onlyCalls: true,
  });

  const txResponse = await protocolKit.executeTransaction(safeTransaction);
  console.log(txResponse);
};

main().catch((error) => {
  console.error("Error:", error);
});
