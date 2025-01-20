import {
  createPublicClient,
  http,
  zeroAddress,
  createWalletClient,
  TypedDataDomain,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { getAllowanceModuleDeployment } from "@safe-global/safe-modules-deployments";
import * as dotenv from "dotenv";

dotenv.config();

const main = async () => {
  const {
    SAFE_ADDRESS,
    AGENT_PRIVATE_KEY,
    AGENT_ADDRESS,
    RPC_URL,
    ERC20_TOKEN_ADDRESS,
  } = process.env;

  if (!SAFE_ADDRESS || !AGENT_PRIVATE_KEY || !RPC_URL || !ERC20_TOKEN_ADDRESS) {
    throw new Error("Missing environment variables in .env file");
  }

  const publicClient = createPublicClient({ transport: http(RPC_URL!) });
  const walletClient = createWalletClient({ transport: http(RPC_URL!) });

  const chainId = await publicClient.getChainId();
  const allowanceModule = getAllowanceModuleDeployment({
    network: chainId.toString(),
  });

  if (!allowanceModule) {
    throw new Error(`Allowance module not found for chainId [${chainId}]`);
  }

  const allowanceModuleAddress = allowanceModule.networkAddresses[
    chainId
  ] as `0x${string}`;

  const to = AGENT_ADDRESS;
  const agentAccount = privateKeyToAccount(AGENT_PRIVATE_KEY as `0x${string}`);

  // Define the EIP-712 domain and types
  const domain: TypedDataDomain = {
    chainId: chainId,
    verifyingContract: allowanceModuleAddress,
  };

  const allowance = await publicClient.readContract({
    address: allowanceModuleAddress,
    abi: allowanceModule.abi,
    functionName: "getTokenAllowance",
    args: [SAFE_ADDRESS, AGENT_ADDRESS, ERC20_TOKEN_ADDRESS],
  });

  const amount = 1;

  const hash = await publicClient.readContract({
    address: allowanceModuleAddress,
    abi: allowanceModule.abi,
    functionName: "generateTransferHash",
    args: [
      SAFE_ADDRESS,
      ERC20_TOKEN_ADDRESS,
      AGENT_ADDRESS,
      amount,
      zeroAddress,
      0,
      allowance[4],
    ],
  });

  const signature = await agentAccount.sign({
    hash: hash as unknown as `0x${string}`,
  });

  const { request } = await publicClient.simulateContract({
    address: allowanceModuleAddress,
    abi: allowanceModule.abi,
    functionName: "executeAllowanceTransfer",
    args: [
      SAFE_ADDRESS,
      ERC20_TOKEN_ADDRESS,
      to,
      amount,
      zeroAddress,
      0,
      AGENT_ADDRESS,
      signature,
    ],
    account: agentAccount,
  });

  const tx = await walletClient.writeContract(request);
  console.log(tx);
};

main().catch((error) => {
  console.error("Error:", error);
});
