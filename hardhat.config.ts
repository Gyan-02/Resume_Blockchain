import { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox-viem";
import "dotenv/config";

const privateKey = process.env.PRIVATE_KEY;
const polygonRpcUrl = process.env.POLYGON_RPC_URL;

const config: HardhatUserConfig = {
  solidity: "0.8.20",
  networks: {},
};

if (privateKey && polygonRpcUrl) {
  config.networks.mumbai = {
    url: polygonRpcUrl,
    accounts: [privateKey],
  };
}

export default config;
