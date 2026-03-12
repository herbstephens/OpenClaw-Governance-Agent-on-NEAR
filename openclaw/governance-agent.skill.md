# governance-agent.skill.md
# OpenClaw AgentSkill: Governance Agent
# Drop this in your OpenClaw skills/ directory

name: governance-agent
version: 1.0.0
description: |
  Civic intelligence skill. Shows you who governs you right now, at your location.
  Enables voting via TIME Protocol on Celo — stake TIME to support or oppose any official.
  Moving TIME from an incumbent is a vote.

author: herb@democracy.earth
homepage: https://governance-agent.vercel.app
source: https://github.com/herbstephens/governance-agent

# ── Triggers ────────────────────────────────────────────────────────────────
# These phrases activate this skill in conversation
triggers:
  - "who governs me"
  - "my officials"
  - "who rules"
  - "governance"
  - "vote with TIME"
  - "stake TIME"
  - "oppose official"
  - "support official"
  - "how many laws"

# ── Tools / Skills exposed to the agent ─────────────────────────────────────
tools:
  - name: resolve_officials
    description: |
      Given coordinates or a city name, returns all officials currently governing
      that jurisdiction — local, regional, national, supranational — with their
      TIME scores (supportTIME - opposeTIME). The two key numbers:
      (1) how many officials govern you, (2) how many laws are in effect.
    parameters:
      lat:
        type: number
        description: Latitude (use device location or geocode the city)
        required: false
      lng:
        type: number
        description: Longitude
        required: false
      place:
        type: string
        description: City or jurisdiction name (alternative to lat/lng)
        required: false
    endpoint: GET https://governance-agent.vercel.app/api/officials

  - name: get_official_score
    description: |
      Returns the on-chain TIME score for a specific official.
      Score = supportTIME - opposeTIME. Negative = community wants them out.
    parameters:
      official_name:
        type: string
        required: true
      jurisdiction:
        type: string
        required: true

  - name: vote_with_time
    description: |
      Stake TIME tokens to support or oppose a governing official on Celo.
      This is how voting works in TIME Protocol — moving TIME from an incumbent
      IS the vote. Requires connected Celo wallet with TIME balance.
    parameters:
      official_name:
        type: string
        required: true
      support:
        type: boolean
        description: true = support, false = oppose/vote out
        required: true
      amount_time:
        type: number
        description: Amount of TIME to stake (0.1 to 24.0)
        default: 1.0

# ── Example interactions ─────────────────────────────────────────────────────
examples:
  - user: "Who governs me right now?"
    agent: |
      📍 Belas, Sintra, Portugal
      
      6 officials govern you · 8,420 laws in effect
      
      ┌─ NATIONAL ──────────────────────────────────────┐
      │ Marcelo Rebelo de Sousa — President        +42 ▲ │
      │ Luís Montenegro — Prime Minister           +18 ▲ │
      └─────────────────────────────────────────────────┘
      ┌─ LOCAL ─────────────────────────────────────────┐
      │ Basílio Horta — President of Sintra        -12 ▼ │
      │ Ana Paula Zara — Belas Parish Council       +3 ▲ │
      └─────────────────────────────────────────────────┘
      
      TIME scores = net TIME staked. Negative = community wants them out.
      Reply "oppose Basílio 2 TIME" to vote.

  - user: "Oppose Basílio 2 TIME"
    agent: |
      ⛓ Staking 2 TIME against Basílio Horta on Celo...
      → Approve TIME spend: [tx hash]
      → Vote cast: [tx hash]
      
      Basílio Horta score: -14 TIME ▼
      Your vote is permanent, transparent, on-chain.
      Moving TIME from an incumbent IS a vote.

  - user: "How many laws are there in Portugal?"
    agent: |
      🇵🇹 Portugal: 8,420 laws currently in effect
      (National + EU directives applicable to you in Sintra)
      
      For comparison: USA ~180,000 · Germany ~22,000

# ── MCP server config (for OpenClaw's MCP integration) ──────────────────────
mcp:
  server_url: https://governance-agent.vercel.app/mcp
  capabilities:
    - tools
    - resources

# ── Celo / Web3 config ───────────────────────────────────────────────────────
web3:
  chain: celo-sepolia
  chain_id: 11142220
  rpc: https://forno.celo-sepolia.celo-testnet.org
  contracts:
    TIME_TOKEN: "${NEXT_PUBLIC_TIME_TOKEN_ADDRESS}"
    GOVERNANCE_VOTING: "${NEXT_PUBLIC_GOVERNANCE_ADDRESS}"

# ── Required env vars ────────────────────────────────────────────────────────
env:
  CELO_WALLET_PRIVATE_KEY:
    description: Your Celo wallet private key for signing votes
    required: false
    note: Without this, the skill is read-only (can show scores but not vote)

# ── Permissions (be explicit — don't over-request) ──────────────────────────
permissions:
  network: true          # Fetch governance data + Celo RPC
  location: read         # Resolve your jurisdiction
  wallet: sign           # Sign TIME staking transactions (if configured)
  shell: false           # Never needed
  filesystem: false      # Never needed
