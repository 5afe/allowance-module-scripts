import { createPublicClient, http } from "viem";
import { getAllowanceModuleDeployment } from "@safe-global/safe-modules-deployments";
import * as dotenv from "dotenv";

dotenv.config();

const main = async () => {
  const { SAFE_ADDRESS, AGENT_ADDRESS, RPC_URL, ERC20_TOKEN_ADDRESS } =
    process.env;

  if (!SAFE_ADDRESS || !RPC_URL || !ERC20_TOKEN_ADDRESS) {
    throw new Error("Missing environment variables in .env file");
  }

  const publicClient = createPublicClient({ transport: http(RPC_URL!) });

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

  const allowance = await publicClient.readContract({
    address: allowanceModuleAddress,
    abi: allowanceModule.abi,
    functionName: "getTokenAllowance",
    args: [SAFE_ADDRESS, AGENT_ADDRESS, ERC20_TOKEN_ADDRESS],
  });

  console.log(`Allowance: ${allowance}`);
};

main().catch((error) => {
  console.error("Error:", error);
});
