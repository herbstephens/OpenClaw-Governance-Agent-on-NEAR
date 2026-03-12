import { NextResponse } from "next/server";

/**
 * ERC-8004 Agent Registration File
 * Served at /api/agent-card (linked from the ERC-8004 Identity Registry on-chain)
 *
 * Spec: https://eips.ethereum.org/EIPS/eip-8004#registration-v1
 */
export async function GET() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://governance-agent.vercel.app";

  const agentCard = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "GovernanceAgent",
    description:
      "The Governance Agent shows you who governs you — right now, at your location. " +
      "Resolves officials and laws for any jurisdiction, then enables on-chain voting " +
      "via TIME Protocol: stake TIME to support or oppose officials. " +
      "Moving TIME from an incumbent is a vote. Built on Celo. " +
      "Part of the TIME Protocol ecosystem (democracy.earth).",
    image: `${appUrl}/agent-icon.png`,
    services: [
      { name: "web", endpoint: appUrl },
      { name: "A2A", endpoint: `${appUrl}/.well-known/agent-card.json` },
    ],
    skills: [
      {
        id: "resolve-officials",
        name: "Resolve Governing Officials",
        description:
          "Given lat/lng coordinates, returns all officials currently governing that jurisdiction.",
        inputSchema: {
          type: "object",
          properties: {
            lat: { type: "number", description: "Latitude" },
            lng: { type: "number", description: "Longitude" },
          },
          required: ["lat", "lng"],
        },
        endpoint: `${appUrl}/api/officials`,
        method: "GET",
        tags: ["governance", "location", "civic"],
      },
      {
        id: "governance-score",
        name: "Get Official TIME Score",
        description: "Returns the on-chain TIME score for a registered official.",
        tags: ["score", "TIME", "transparency"],
      },
      {
        id: "cast-time-vote",
        name: "Cast TIME Vote",
        description: "Stake TIME tokens to support or oppose a governing official on Celo.",
        tags: ["voting", "TIME", "celo"],
      },
    ],
    contracts: {
      celoSepolia: {
        timeToken: process.env.NEXT_PUBLIC_TIME_TOKEN_ADDRESS,
        governanceVoting: process.env.NEXT_PUBLIC_GOVERNANCE_ADDRESS,
      },
    },
    links: {
      github: "https://github.com/herbstephens/governance-agent",
      timeProtocol: "https://democracy.earth",
      erc8004: "https://8004scan.io",
    },
  };

  return NextResponse.json(agentCard, {
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
