import { createPublicClient, http } from "viem";
import Safe from "@safe-global/protocol-kit";
import { getAllowanceModuleDeployment } from "@safe-global/safe-modules-deployments";
import * as dotenv from "dotenv";

dotenv.config();

const main = async () => {
  const { SAFE_ADDRESS, SIGNER_PRIVATE_KEY, RPC_URL } = process.env;

  if (!SAFE_ADDRESS || !SIGNER_PRIVATE_KEY || !RPC_URL) {
    throw new Error("Missing environment variables in .env file");
  }

  // Set up viem clients and accounts
  const publicClient = createPublicClient({ transport: http(RPC_URL!) });

  const protocolKit = await Safe.init({
    provider: RPC_URL,
    signer: SIGNER_PRIVATE_KEY,
    safeAddress: SAFE_ADDRESS,
  });

  const isSafeDeployed = await protocolKit.isSafeDeployed(); // True

  if (!isSafeDeployed) {
    throw new Error("Safe not deployed");
  }

  const chainId = (await publicClient.getChainId()).toString();
  const allowanceModule = getAllowanceModuleDeployment({ network: chainId });

  if (!allowanceModule) {
    throw new Error(`Allowance module not found for chainId [${chainId}]`);
  }

  const isAlreadyEnabled = await protocolKit.isModuleEnabled(
    allowanceModule.networkAddresses[chainId],
  );

  if (isAlreadyEnabled) {
    console.log("Allowance module already enabled");
    return;
  }

  const safeTransaction = await protocolKit.createEnableModuleTx(
    allowanceModule.networkAddresses[chainId],
  );
  const txResponse = await protocolKit.executeTransaction(safeTransaction);
  console.log(txResponse);
};

main().catch((error) => {
  console.error("Error:", error);
});
