// Auto-populated by deploy script; manually override here if needed
export const CONTRACTS = {
  timeToken: (process.env.NEXT_PUBLIC_TIME_TOKEN_ADDRESS || "0x0") as `0x${string}`,
  governanceVoting: (process.env.NEXT_PUBLIC_GOVERNANCE_ADDRESS || "0x0") as `0x${string}`,
};

export const TIME_TOKEN_ABI = [
  // Read
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "canClaimToday",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "human", type: "address" }],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "secondsUntilNextClaim",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "human", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "isVerifiedHuman",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "", type: "address" }],
    outputs: [{ name: "", type: "bool" }],
  },
  // Write
  {
    name: "claimBirthright",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export const GOVERNANCE_ABI = [
  // Read
  {
    name: "getOfficialScore",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "officialId", type: "bytes32" }],
    outputs: [{ name: "", type: "int256" }],
  },
  {
    name: "officials",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "", type: "bytes32" }],
    outputs: [
      { name: "id", type: "bytes32" },
      { name: "name", type: "string" },
      { name: "jurisdiction", type: "string" },
      { name: "role", type: "string" },
      { name: "supportTIME", type: "uint256" },
      { name: "opposeTIME", type: "uint256" },
      { name: "totalVoters", type: "uint256" },
      { name: "active", type: "bool" },
    ],
  },
  {
    name: "getUserStake",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "voter", type: "address" },
      { name: "officialId", type: "bytes32" },
    ],
    outputs: [
      { name: "support", type: "uint256" },
      { name: "oppose", type: "uint256" },
    ],
  },
  {
    name: "getTotalOfficials",
    type: "function",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  // Write
  {
    name: "supportOfficial",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "officialId", type: "bytes32" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
  {
    name: "opposeOfficial",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "officialId", type: "bytes32" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
  },
] as const;
