# Governance Agent 🏛️⛓️

**Celo Hackathon V2: Build Agents for the Real World**

> *"Who governs you, right now? Two numbers. One primitive. TIME."*

---

## What It Is

The **Governance Agent** shows you — in real time, at your location — who governs you and how many laws you must follow. Then it lets you *vote on any official* using **TIME tokens**: the economic primitive that denominates human labor in time.

**Moving TIME from an incumbent is a vote.** Governance by labor, not capital.

```
┌──────────────────────┬───────────────────────────┐
│  6                   │  8,420                    │
│  OFFICIALS           │  LAWS IN EFFECT           │
│  GOVERNING YOU       │                           │
└──────────────────────┴───────────────────────────┘
```

---

## Demo

**Live:** [governance-agent.vercel.app](https://governance-agent.vercel.app)

**Video:** [Watch 2-min demo]()

**ERC-8004 Agent:** [8004scan.io/agent/...](https://8004scan.io)

---

## How It Works

### 1. Location → Officials
Browser geolocation (or fallback) → `/api/officials?lat=&lng=` → hybrid governance data resolver:
- 🇵🇹 **Portugal**: Real officials (Sintra municipality, national Parliament, EU)
- 🇺🇸 **United States**: Real federal + state officials by geo-detection
- 🌍 **Everywhere else**: Plausible governance structure with real law counts

### 2. TIME Protocol Voting
Each official gets an on-chain TIME score:
```
score = supportTIME - opposeTIME
```
- **Positive score** → community supports this official
- **Negative score** → community wants them removed

Stake TIME to support OR oppose. The vote is permanent, transparent, on-chain.

### 3. ERC-8004 Identity
The Governance Agent is registered on Celo's [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004) Identity Registry with:
- **Identity** — portable agent handle as ERC-721
- **Skills** — resolve-officials, cast-time-vote, governance-score
- **Reputation** — on-chain feedback from every interaction

---

## Architecture

```
governance-agent/
├── contracts/                    # Hardhat · Solidity 0.8.20
│   ├── TIMEToken.sol             # ERC-20 · 1 TIME/day birthright
│   ├── GovernanceVoting.sol      # Stake TIME for/against officials
│   └── scripts/
│       ├── deploy.ts             # Deploy to Celo Sepolia
│       └── register-erc8004.ts  # Register as ERC-8004 agent
└── frontend/                     # Next.js 14 · wagmi v2 · viem
    ├── app/
    │   ├── page.tsx              # Main UI — "two numbers" + voting
    │   └── api/
    │       ├── officials/        # Governance data resolver
    │       └── agent-card/       # ERC-8004 registration file
    └── lib/
        ├── wagmi-config.ts       # Celo Sepolia / Alfajores / Mainnet
        ├── contracts.ts          # ABIs + addresses
        └── governance-data.ts   # Hybrid data layer
```

---

## Smart Contracts

### TIMEToken.sol (ERC-20)
| Function | Description |
|---|---|
| `claimBirthright()` | Mint 1 TIME/day per verified human |
| `airdrop(recipients, amount)` | Owner airdrop for testing |
| `verifyHuman(address)` | Mark address as verified human |
| `canClaimToday(address)` | Check if claim is available |

**TIME constants:**
```solidity
BIRTHRIGHT_PER_DAY = 1e18   // 1 TIME
MAX_EARN_PER_DAY   = 23e18  // 23 TIME (labor)
MAX_PER_DAY        = 24e18  // 24 TIME total (1/hour)
```

### GovernanceVoting.sol
| Function | Description |
|---|---|
| `supportOfficial(id, amount)` | Stake TIME in support |
| `opposeOfficial(id, amount)` | Stake TIME in opposition = VOTE |
| `getOfficialScore(id)` | Get net TIME score |
| `registerOfficials(...)` | Owner registers officials |

Officials are jurisdiction-agnostic, identified by:
```solidity
id = keccak256(abi.encodePacked(name, jurisdiction, role))
```

---

## Network

| | Celo Sepolia (testnet) | Celo Mainnet |
|---|---|---|
| Chain ID | 11142220 | 42220 |
| RPC | `https://forno.celo-sepolia.celo-testnet.org` | `https://forno.celo.org` |
| Explorer | `https://sepolia.celoscan.io` | `https://celoscan.io` |
| Faucet | [faucet.celo.org](https://faucet.celo.org) | — |

---

## Quickstart

### Deploy Contracts

```bash
cd contracts
npm install
cp .env.example .env
# Fill in PRIVATE_KEY

# Deploy to Celo Sepolia
npm run deploy:sepolia

# Register with ERC-8004
# First: get registry address from https://ai.celo.org
# Then: set ERC8004_REGISTRY_CELO_SEPOLIA in .env
npm run register:erc8004
```

### Run Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# deploy script auto-populates contract addresses

npm run dev
# → http://localhost:3000
```

### Get Test CELO
1. Visit [faucet.celo.org](https://faucet.celo.org)
2. Select Celo Sepolia
3. Paste your wallet address
4. Connect MetaMask and switch to Celo Sepolia (Chain ID: 11142220)

---

## TIME Protocol

TIME is the economic primitive at the core of this project. Developed by [Democracy Earth Foundation](https://democracy.earth) (Herb Stephens + Santiago Siri).

**Key properties:**
- 1 TIME/day birthright — unconditional, every human
- Up to 23 TIME/day earned through verified labor
- Max 24 TIME/day = 1 TIME per hour (a human day)
- Human ↔ Human: always tax-free
- Corporate/entity payers: auto-route a commons fee (roadmap)
- Moving TIME from incumbents = voting

**Why TIME for governance?**
Capital-weighted voting (token voting) concentrates power. TIME-weighted voting distributes it by labor and personhood. One human, one stream. Democracy, not plutocracy.

---

## ERC-8004 Integration

The Governance Agent is registered on Celo's [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004) Identity Registry:

```json
{
  "type": "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
  "name": "GovernanceAgent",
  "skills": [
    "resolve-officials",
    "cast-time-vote", 
    "governance-score"
  ],
  "services": {
    "web": "https://governance-agent.vercel.app",
    "A2A": "/.well-known/agent-card.json"
  }
}
```

The agent's reputation accrues on-chain as users interact. Any other ERC-8004 agent can discover and compose with the Governance Agent.

---

## Why Celo?

- **Sub-cent transactions** — voting should cost nothing
- **Stablecoin gas** — pay with cUSD, not volatile CELO
- **ERC-8004 live** — agent infrastructure deployed and ready
- **Mobile-first** — governance for everyone, not just desktop
- **25+ stablecoins** — TIME can be denominated in local currencies

---

## Roadmap

1. **World ID / Self Protocol** integration for Sybil-resistant birthright claims
2. **Real government data** via OpenStates API (US), Wikidata (global)
3. **TIME earning** — verified labor primitives (VolunteerProof, WorkProof)
4. **Agent-to-Agent** — composable governance queries via MCP/A2A
5. **Celo Mainnet** deployment
6. **TIME treasury** — commons fee routing for public goods

---

## Team

**Herb Stephens** — herb@democracy.earth  
Co-founder, [Democracy Earth Foundation](https://democracy.earth)  
Creator, TIME Protocol  
herbstephens.eth

---

## License

MIT

---

*Built for the Celo Hackathon V2: Build Agents for the Real World · March 2026*
