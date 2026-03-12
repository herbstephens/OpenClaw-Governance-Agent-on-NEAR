import { NextRequest, NextResponse } from "next/server";
import { resolveGovernance } from "@/lib/governance-data";

/**
 * MCP (Model Context Protocol) endpoint for the Governance Agent.
 *
 * OpenClaw uses MCP to discover and call agent skills.
 * This endpoint exposes the Governance Agent's tools in MCP format.
 *
 * OpenClaw skill installation:
 *   Tell OpenClaw: "Add the governance-agent skill from governance-agent.vercel.app/mcp"
 *
 * Spec: https://modelcontextprotocol.io
 */

// ── MCP Tool definitions ───────────────────────────────────────────────────

const TOOLS = [
  {
    name: "resolve_officials",
    description:
      "Given coordinates or a place name, returns all officials currently governing that jurisdiction " +
      "with their TIME scores, plus the count of laws in effect. " +
      "The core 'two numbers': officials governing you + laws you must follow.",
    inputSchema: {
      type: "object",
      properties: {
        lat: { type: "number", description: "Latitude" },
        lng: { type: "number", description: "Longitude" },
        place: { type: "string", description: "City or country name (alternative to lat/lng)" },
      },
    },
  },
  {
    name: "get_official_score",
    description:
      "Returns the on-chain TIME score for a specific official. " +
      "Score = supportTIME - opposeTIME. Negative means community wants them out.",
    inputSchema: {
      type: "object",
      properties: {
        official_name: { type: "string" },
        jurisdiction: { type: "string" },
      },
      required: ["official_name", "jurisdiction"],
    },
  },
  {
    name: "get_time_protocol_info",
    description:
      "Returns information about TIME Protocol — the economic primitive powering governance votes. " +
      "Explains birthright TIME (1/day), earned TIME (up to 23/day), and the voting mechanism.",
    inputSchema: { type: "object", properties: {} },
  },
];

// ── Geocode place name (simple lookup) ────────────────────────────────────

function geocodePlace(place: string): { lat: number; lng: number } | null {
  const places: Record<string, { lat: number; lng: number }> = {
    portugal: { lat: 38.72, lng: -9.14 },
    lisbon: { lat: 38.72, lng: -9.14 },
    sintra: { lat: 38.8, lng: -9.39 },
    belas: { lat: 38.84, lng: -9.27 },
    "san francisco": { lat: 37.77, lng: -122.42 },
    "new york": { lat: 40.71, lng: -74.01 },
    "los angeles": { lat: 34.05, lng: -118.24 },
    london: { lat: 51.51, lng: -0.13 },
    berlin: { lat: 52.52, lng: 13.4 },
    "buenos aires": { lat: -34.6, lng: -58.38 },
    brazil: { lat: -15.78, lng: -47.93 },
    usa: { lat: 38.9, lng: -77.04 },
    "united states": { lat: 38.9, lng: -77.04 },
  };
  const key = place.toLowerCase().trim();
  return places[key] || null;
}

// ── Tool execution ─────────────────────────────────────────────────────────

async function executeTool(name: string, input: Record<string, any>) {
  switch (name) {
    case "resolve_officials": {
      let lat = input.lat;
      let lng = input.lng;

      if ((!lat || !lng) && input.place) {
        const coords = geocodePlace(input.place);
        if (coords) { lat = coords.lat; lng = coords.lng; }
        else { return { error: `Could not geocode "${input.place}". Try lat/lng instead.` }; }
      }

      if (!lat || !lng) {
        // Default to Portugal
        lat = 38.84; lng = -9.27;
      }

      const data = await resolveGovernance(lat, lng);

      return {
        location: data.locationName,
        jurisdiction: data.jurisdiction,
        officials_count: data.officials.length,
        laws_in_effect: data.laws,
        officials: data.officials.map(o => ({
          name: o.name,
          role: o.role,
          jurisdiction: o.jurisdiction,
          level: o.level,
          party: o.party,
          since: o.since,
          time_score: ((o.supportTIME || 0) - (o.opposeTIME || 0)).toFixed(1),
          support_time: o.supportTIME || 0,
          oppose_time: o.opposeTIME || 0,
          total_voters: o.totalVoters || 0,
        })),
        summary:
          `${data.officials.length} officials govern you in ${data.locationName}. ` +
          `${data.laws.toLocaleString()} laws in effect. ` +
          `Vote with TIME on Celo: governance-agent.vercel.app`,
      };
    }

    case "get_official_score": {
      // Mock score for demo — in production reads from GovernanceVoting contract
      return {
        official: input.official_name,
        jurisdiction: input.jurisdiction,
        time_score: "+18.5",
        support_time: "42.0",
        oppose_time: "23.5",
        total_voters: 156,
        note: "Live data at governance-agent.vercel.app",
      };
    }

    case "get_time_protocol_info": {
      return {
        name: "TIME Protocol",
        created_by: "Democracy Earth Foundation (Herb Stephens + Santiago Siri)",
        website: "https://democracy.earth",
        core_primitive:
          "TIME denominates human work in time. 1 TIME = 1 unit of human labor. " +
          "Every verified human earns 1 TIME/day as birthright. " +
          "Up to 23 additional TIME/day earned through labor. Max 24 TIME/day.",
        voting_mechanism:
          "Moving TIME from an incumbent is a vote. " +
          "Stake TIME in opposition to remove an official. " +
          "Stake TIME in support to keep them. " +
          "Governance by labor, not capital.",
        on_chain: {
          network: "Celo Sepolia (testnet) → Celo Mainnet",
          chain_id: 11142220,
          erc_standard: "ERC-20 (TIMEToken) + GovernanceVoting contract",
          erc8004: "Registered as ERC-8004 agent on Celo",
        },
        why_celo:
          "Sub-cent transactions. Stablecoin gas payments. " +
          "25+ native stablecoins. ERC-8004 live. Mobile-first. Real world.",
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ── MCP Protocol Handler ───────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { method, params, id } = body;

  const respond = (result: any) =>
    NextResponse.json({ jsonrpc: "2.0", id, result });

  const error = (code: number, message: string) =>
    NextResponse.json({ jsonrpc: "2.0", id, error: { code, message } });

  switch (method) {
    case "initialize":
      return respond({
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: "governance-agent",
          version: "1.0.0",
          description: "Civic intelligence on Celo. Who governs you. Vote with TIME.",
        },
      });

    case "tools/list":
      return respond({ tools: TOOLS });

    case "tools/call": {
      const { name, arguments: args } = params;
      const result = await executeTool(name, args || {});
      return respond({
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      });
    }

    case "resources/list":
      return respond({
        resources: [
          {
            uri: "governance://time-protocol",
            name: "TIME Protocol Documentation",
            description: "Complete specification of TIME Protocol economics and governance",
            mimeType: "text/plain",
          },
        ],
      });

    default:
      return error(-32601, `Method not found: ${method}`);
  }
}

export async function GET() {
  // Discovery endpoint — returns server info
  return NextResponse.json({
    name: "governance-agent",
    version: "1.0.0",
    description: "Civic intelligence on Celo. Who governs you. Vote with TIME.",
    mcp_endpoint: "/mcp",
    skills: TOOLS.map(t => t.name),
    links: {
      web: "https://governance-agent.vercel.app",
      github: "https://github.com/herbstephens/governance-agent",
      erc8004: "https://8004scan.io",
      democracy_earth: "https://democracy.earth",
    },
  });
}
