import type { HardhatUserConfig } from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";

const config: HardhatUserConfig = {
  solidity: "0.8.28",

  etherscan: {
    apiKey: "YOUR_ETHERSCAN_API_KEY",
  },
};

export default config;
