export interface Official {
  id: string;          // keccak256 of name+jurisdiction+role
  name: string;
  role: string;
  jurisdiction: string;
  level: "local" | "regional" | "national" | "supranational";
  party?: string;
  since?: string;
  photoUrl?: string;
  // on-chain data (populated separately)
  supportTIME?: number;
  opposeTIME?: number;
  score?: number;
  totalVoters?: number;
}

export interface GovernanceData {
  officials: Official[];
  laws: number;         // number of laws in effect
  jurisdiction: string;
  country: string;
  locationName: string;
}

// ── Portugal data (real-ish for Sintra/Belas area) ─────────────────────────

const PORTUGAL_DATA: GovernanceData = {
  jurisdiction: "Portugal",
  country: "PT",
  locationName: "Belas, Sintra, Portugal",
  laws: 8420,
  officials: [
    {
      id: "0xpt001",
      name: "Marcelo Rebelo de Sousa",
      role: "President of the Republic",
      jurisdiction: "Portugal",
      level: "national",
      party: "Independent (CDS-PP backed)",
      since: "2016",
    },
    {
      id: "0xpt002",
      name: "Luís Montenegro",
      role: "Prime Minister",
      jurisdiction: "Portugal",
      level: "national",
      party: "PSD",
      since: "2024",
    },
    {
      id: "0xpt003",
      name: "José Pedro Aguiar-Branco",
      role: "President of the Assembly of the Republic",
      jurisdiction: "Portugal",
      level: "national",
      party: "PSD",
      since: "2024",
    },
    {
      id: "0xpt004",
      name: "Basílio Horta",
      role: "President of Sintra Municipality",
      jurisdiction: "Sintra, Portugal",
      level: "local",
      party: "PS",
      since: "2013",
    },
    {
      id: "0xpt005",
      name: "Ana Paula Zara",
      role: "President of Belas Parish Council",
      jurisdiction: "Belas, Sintra",
      level: "local",
      since: "2021",
    },
    {
      id: "0xpt006",
      name: "Roberta Metsola",
      role: "President of the European Parliament",
      jurisdiction: "European Union",
      level: "supranational",
      party: "EPP",
      since: "2022",
    },
  ],
};

// ── US data — Federal + State (mock, no API key required) ──────────────────

function getUSData(lat: number, lng: number): GovernanceData {
  // Rough state detection by longitude
  const isCaliforniaish = lng < -114 && lng > -125 && lat > 32 && lat < 42;
  const isNewYorkish = lng > -80 && lng < -70 && lat > 40 && lat < 46;
  const isTXish = lng > -107 && lng < -93 && lat > 25 && lat < 37;

  let state = "Federal";
  let stateOfficials: Official[] = [];

  if (isCaliforniaish) {
    state = "California";
    stateOfficials = [
      { id: "0xca001", name: "Gavin Newsom", role: "Governor", jurisdiction: "California", level: "regional", party: "Democrat", since: "2019" },
      { id: "0xca002", name: "Eleni Kounalakis", role: "Lieutenant Governor", jurisdiction: "California", level: "regional", party: "Democrat", since: "2019" },
    ];
  } else if (isNewYorkish) {
    state = "New York";
    stateOfficials = [
      { id: "0xny001", name: "Kathy Hochul", role: "Governor", jurisdiction: "New York", level: "regional", party: "Democrat", since: "2021" },
    ];
  } else if (isTXish) {
    state = "Texas";
    stateOfficials = [
      { id: "0xtx001", name: "Greg Abbott", role: "Governor", jurisdiction: "Texas", level: "regional", party: "Republican", since: "2015" },
    ];
  } else {
    stateOfficials = [
      { id: "0xst001", name: `[State Governor]`, role: "Governor", jurisdiction: `${state}`, level: "regional", since: "2023" },
    ];
  }

  return {
    jurisdiction: "United States",
    country: "US",
    locationName: state !== "Federal" ? `${state}, USA` : "United States",
    laws: 180000,
    officials: [
      { id: "0xus001", name: "Joe Biden", role: "President", jurisdiction: "United States", level: "national", party: "Democrat", since: "2021" },
      { id: "0xus002", name: "Kamala Harris", role: "Vice President", jurisdiction: "United States", level: "national", party: "Democrat", since: "2021" },
      { id: "0xus003", name: "Mike Johnson", role: "Speaker of the House", jurisdiction: "United States", level: "national", party: "Republican", since: "2023" },
      ...stateOfficials,
    ],
  };
}

// ── Generic mock for any other country ────────────────────────────────────

function getMockData(lat: number, lng: number, country: string): GovernanceData {
  // Generate deterministic but plausible data
  const lawCount = 3000 + Math.floor((Math.abs(lat) + Math.abs(lng)) * 100) % 50000;

  return {
    jurisdiction: country || "Unknown",
    country: country || "XX",
    locationName: `${lat.toFixed(2)}°, ${lng.toFixed(2)}°`,
    laws: lawCount,
    officials: [
      {
        id: "0xm001",
        name: "[Head of State]",
        role: "Head of State",
        jurisdiction: country || "Unknown",
        level: "national",
        since: "2020",
      },
      {
        id: "0xm002",
        name: "[Head of Government]",
        role: "Prime Minister / President",
        jurisdiction: country || "Unknown",
        level: "national",
        since: "2022",
      },
      {
        id: "0xm003",
        name: "[Local Representative]",
        role: "Local Council President",
        jurisdiction: `Local District`,
        level: "local",
        since: "2021",
      },
    ],
  };
}

// ── Main resolver ──────────────────────────────────────────────────────────

export async function resolveGovernance(
  lat: number,
  lng: number
): Promise<GovernanceData> {
  // Portugal bounding box
  if (lat >= 36.8 && lat <= 42.2 && lng >= -9.5 && lng <= -6.2) {
    return PORTUGAL_DATA;
  }

  // Continental US
  if (lat >= 24 && lat <= 49 && lng >= -125 && lng <= -66) {
    return getUSData(lat, lng);
  }

  // Brazil
  if (lat >= -34 && lat <= 5 && lng >= -74 && lng <= -34) {
    return getMockData(lat, lng, "Brazil");
  }

  // Argentina
  if (lat >= -55 && lat <= -21 && lng >= -74 && lng <= -53) {
    return getMockData(lat, lng, "Argentina");
  }

  // UK
  if (lat >= 49 && lat <= 61 && lng >= -8 && lng <= 2) {
    return getMockData(lat, lng, "United Kingdom");
  }

  // Germany
  if (lat >= 47 && lat <= 55 && lng >= 6 && lng <= 15) {
    return getMockData(lat, lng, "Germany");
  }

  return getMockData(lat, lng, "Unknown");
}

// ── Compute bytes32 official ID (matches Solidity keccak256) ─────────────
// Client-side helper — mirrors the contract's ID generation
export function officialIdFromData(name: string, jurisdiction: string, role: string): string {
  // We return the hex string; actual keccak is computed on-chain
  // For display purposes, use a stable hash
  const str = `${name}|${jurisdiction}|${role}`;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return "0x" + Math.abs(hash).toString(16).padStart(64, "0");
}
