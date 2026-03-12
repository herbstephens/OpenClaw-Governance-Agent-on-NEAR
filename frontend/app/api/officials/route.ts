import { NextRequest, NextResponse } from "next/server";
import { resolveGovernance } from "@/lib/governance-data";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || "0");
  const lng = parseFloat(searchParams.get("lng") || "0");

  if (isNaN(lat) || isNaN(lng)) {
    return NextResponse.json({ error: "Invalid lat/lng" }, { status: 400 });
  }

  try {
    const data = await resolveGovernance(lat, lng);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=300" },
    });
  } catch (err) {
    console.error("Governance resolution error:", err);
    return NextResponse.json({ error: "Failed to resolve governance data" }, { status: 500 });
  }
}
