import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";

/**
 * Deploy TIMEToken + GovernanceVoting to Celo Sepolia (or Alfajores).
 *
 * Usage:
 *   npx hardhat run scripts/deploy.ts --network celo-sepolia
 *   npx hardhat run scripts/deploy.ts --network alfajores
 */
async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`\n🚀 Deploying Governance Agent contracts`);
  console.log(`   Deployer: ${deployer.address}`);
  console.log(`   Network:  ${(await ethers.provider.getNetwork()).name}\n`);

  // ── Deploy TIMEToken ────────────────────────────────────────────────────
  console.log("📦 Deploying TIMEToken...");
  const TIMEToken = await ethers.getContractFactory("TIMEToken");
  const timeToken = await TIMEToken.deploy();
  await timeToken.waitForDeployment();
  const timeTokenAddress = await timeToken.getAddress();
  console.log(`   ✅ TIMEToken deployed: ${timeTokenAddress}`);

  // ── Deploy GovernanceVoting ─────────────────────────────────────────────
  console.log("\n📦 Deploying GovernanceVoting...");
  const GovernanceVoting = await ethers.getContractFactory("GovernanceVoting");
  const governance = await GovernanceVoting.deploy(timeTokenAddress);
  await governance.waitForDeployment();
  const governanceAddress = await governance.getAddress();
  console.log(`   ✅ GovernanceVoting deployed: ${governanceAddress}`);

  // ── Wire up contracts ───────────────────────────────────────────────────
  console.log("\n🔗 Wiring contracts...");
  const tx1 = await timeToken.setGovernanceContract(governanceAddress);
  await tx1.wait();
  console.log("   ✅ GovernanceVoting set on TIMEToken");

  // ── Seed demo data ──────────────────────────────────────────────────────
  console.log("\n🌱 Seeding demo officials...");

  // Portugal — Sintra/Belas area (Herb's home)
  const PT_OFFICIALS = [
    { name: "Basílio Horta", jurisdiction: "Sintra, Portugal", role: "President of Municipality" },
    { name: "Luís Montenegro", jurisdiction: "Portugal", role: "Prime Minister" },
    { name: "Marta Temido", jurisdiction: "Portugal", role: "Member of Parliament" },
    { name: "Ana Paula Zara", jurisdiction: "Portugal", role: "Mayor of Belas Parish" },
  ];

  // US — Federal + California
  const US_OFFICIALS = [
    { name: "Joe Biden", jurisdiction: "United States", role: "President" },
    { name: "Gavin Newsom", jurisdiction: "California, USA", role: "Governor" },
    { name: "London Breed", jurisdiction: "San Francisco, USA", role: "Mayor" },
  ];

  const allOfficials = [...PT_OFFICIALS, ...US_OFFICIALS];
  const names = allOfficials.map(o => o.name);
  const jurisdictions = allOfficials.map(o => o.jurisdiction);
  const roles = allOfficials.map(o => o.role);

  const tx2 = await governance.registerOfficials(names, jurisdictions, roles);
  await tx2.wait();
  console.log(`   ✅ ${allOfficials.length} officials registered`);

  // ── Airdrop test TIME to deployer ───────────────────────────────────────
  console.log("\n🪙 Airdropping test TIME to deployer...");
  await timeToken.verifyHuman(deployer.address);
  const tx3 = await timeToken.airdrop([deployer.address], ethers.parseEther("100"));
  await tx3.wait();
  console.log("   ✅ 100 TIME airdropped to deployer");

  // ── Save addresses ──────────────────────────────────────────────────────
  const network = (await ethers.provider.getNetwork()).chainId.toString();
  const addresses = {
    network,
    timeToken: timeTokenAddress,
    governanceVoting: governanceAddress,
    deployedAt: new Date().toISOString(),
    officials: allOfficials.map(o => ({
      ...o,
      id: ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ["string", "string", "string"],
          [o.name, o.jurisdiction, o.role]
        )
      ),
    })),
  };

  const outPath = path.join(__dirname, `../deployments/${network}.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(addresses, null, 2));
  console.log(`\n💾 Addresses saved to deployments/${network}.json`);

  // Also write to frontend env
  const frontendEnvPath = path.join(__dirname, "../../frontend/.env.local");
  const envContent = `NEXT_PUBLIC_TIME_TOKEN_ADDRESS=${timeTokenAddress}
NEXT_PUBLIC_GOVERNANCE_ADDRESS=${governanceAddress}
NEXT_PUBLIC_CHAIN_ID=${network}
`;
  fs.writeFileSync(frontendEnvPath, envContent);
  console.log("📝 Frontend .env.local updated");

  console.log("\n✨ Deployment complete!");
  console.log("─".repeat(50));
  console.log(`   TIMEToken:        ${timeTokenAddress}`);
  console.log(`   GovernanceVoting: ${governanceAddress}`);
  console.log("─".repeat(50));
  console.log("\nNext steps:");
  console.log("  1. Verify: npx hardhat verify --network celo-sepolia", timeTokenAddress);
  console.log("  2. Verify: npx hardhat verify --network celo-sepolia", governanceAddress, timeTokenAddress);
  console.log("  3. Register ERC-8004: npx ts-node scripts/register-erc8004.ts");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
