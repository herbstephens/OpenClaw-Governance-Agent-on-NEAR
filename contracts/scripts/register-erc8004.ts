import { ethers } from "hardhat";
import * as dotenv from "dotenv";
dotenv.config();

/**
 * Register the Governance Agent with ERC-8004 on Celo.
 *
 * ERC-8004 Identity Registry is a singleton on Celo Mainnet/Sepolia.
 * Contract addresses from https://8004scan.io / https://ai.celo.org
 *
 * Usage:
 *   npx hardhat run scripts/register-erc8004.ts --network celo-sepolia
 */

// ERC-8004 Identity Registry singleton — get current address from ai.celo.org
// These are placeholder addresses — update from 8004scan.io before running
const ERC8004_IDENTITY_REGISTRY: Record<number, string> = {
  11142220: process.env.ERC8004_REGISTRY_CELO_SEPOLIA || "0x0000000000000000000000000000000000000000",
  44787:    process.env.ERC8004_REGISTRY_ALFAJORES    || "0x0000000000000000000000000000000000000000",
  42220:    process.env.ERC8004_REGISTRY_CELO_MAINNET || "0x0000000000000000000000000000000000000000",
};

// Minimal ERC-8004 Identity Registry ABI
const IDENTITY_REGISTRY_ABI = [
  "function register(string calldata agentURI) external returns (uint256 tokenId)",
  "function setAgentURI(uint256 tokenId, string calldata newURI) external",
  "function agentURI(uint256 tokenId) external view returns (string memory)",
  "event AgentRegistered(uint256 indexed tokenId, address indexed owner, string agentURI)",
];

async function main() {
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);

  console.log(`\n🤖 Registering Governance Agent with ERC-8004`);
  console.log(`   Deployer: ${deployer.address}`);
  console.log(`   Chain ID: ${chainId}\n`);

  const registryAddress = ERC8004_IDENTITY_REGISTRY[chainId];
  if (!registryAddress || registryAddress === ethers.ZeroAddress) {
    console.error("❌ No ERC-8004 registry address configured for this network.");
    console.error("   Get the address from https://8004scan.io or https://ai.celo.org");
    console.error("   Then set ERC8004_REGISTRY_CELO_SEPOLIA in your .env");
    process.exit(1);
  }

  // ── Build Agent Registration File ──────────────────────────────────────
  // This JSON follows the ERC-8004 registration file spec
  const agentRegistration = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "GovernanceAgent",
    description:
      "The Governance Agent shows you who governs you — right now, at your location. " +
      "It resolves the officials and laws in effect for any jurisdiction worldwide, " +
      "then enables on-chain voting via TIME Protocol: stake TIME to support or oppose " +
      "any official. Moving TIME from an incumbent is a vote. Built on Celo for real-world " +
      "governance transparency and civic participation.",
    image: `${process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app"}/agent-icon.png`,
    services: [
      {
        name: "web",
        endpoint: process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app",
      },
      {
        name: "A2A",
        endpoint: `${process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app"}/.well-known/agent-card.json`,
      },
      {
        name: "MCP",
        endpoint: `${process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app"}/mcp`,
      },
    ],
    skills: [
      {
        id: "resolve-officials",
        name: "Resolve Governing Officials",
        description: "Given coordinates or a place name, returns all officials currently governing that jurisdiction with their roles and TIME scores.",
        tags: ["governance", "location", "officials", "civic"],
      },
      {
        id: "cast-time-vote",
        name: "Cast TIME Vote",
        description: "Stake TIME tokens to support or oppose a governing official on Celo. Moving TIME from incumbents = voting.",
        tags: ["voting", "TIME", "governance", "celo"],
      },
      {
        id: "governance-score",
        name: "Get Governance Score",
        description: "Returns the current on-chain TIME score for any registered official (supportTIME - opposeTIME).",
        tags: ["score", "governance", "TIME", "transparency"],
      },
    ],
    wallets: [
      {
        network: "celo-sepolia",
        address: deployer.address,
      },
    ],
    links: {
      github: "https://github.com/herbstephens/governance-agent",
      docs: `${process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app"}/docs`,
      timeProtocol: "https://democracy.earth",
    },
  };

  // In production: upload to IPFS and use ipfs:// URI
  // For hackathon: use hosted JSON endpoint
  const agentURI = `${process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app"}/api/agent-card`;

  console.log("📋 Agent registration file:");
  console.log(JSON.stringify(agentRegistration, null, 2));
  console.log(`\n📍 Agent URI: ${agentURI}`);

  // ── Register on-chain ───────────────────────────────────────────────────
  const registry = new ethers.Contract(registryAddress, IDENTITY_REGISTRY_ABI, deployer);

  console.log("\n⛓  Registering on ERC-8004 Identity Registry...");
  const tx = await registry.register(agentURI);
  const receipt = await tx.wait();

  // Extract tokenId from AgentRegistered event
  const event = receipt?.logs.find(
    (log: any) => log.topics[0] === ethers.id("AgentRegistered(uint256,address,string)")
  );
  const tokenId = event ? BigInt(event.topics[1]) : null;

  console.log(`\n✅ Governance Agent registered!`);
  console.log(`   Token ID:   ${tokenId}`);
  console.log(`   Registry:   ${registryAddress}`);
  console.log(`   Agent URI:  ${agentURI}`);
  console.log(`   View on:    https://8004scan.io/agent/${tokenId}`);
  console.log("\n🔍 Your agent is now discoverable in the ERC-8004 ecosystem.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
