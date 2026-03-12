"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useConnect, useDisconnect, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { formatEther, parseEther } from "viem";
import type { GovernanceData, Official } from "@/lib/governance-data";
import { celoSepolia } from "@/lib/wagmi-config";
import { CONTRACTS, TIME_TOKEN_ABI, GOVERNANCE_ABI } from "@/lib/contracts";

// ─── Helpers ──────────────────────────────────────────────────────────────

function formatTIME(wei: bigint | undefined): string {
  if (!wei) return "0.00";
  return parseFloat(formatEther(wei)).toFixed(2);
}

function formatScore(support: number, oppose: number): string {
  const score = support - oppose;
  if (score > 0) return `+${score.toFixed(1)}`;
  return score.toFixed(1);
}

// ─── Components ───────────────────────────────────────────────────────────

function TopBar({
  address,
  timeBalance,
  onConnect,
  onDisconnect,
  canClaim,
  onClaim,
  isClaiming,
}: {
  address?: string;
  timeBalance: string;
  onConnect: () => void;
  onDisconnect: () => void;
  canClaim: boolean;
  onClaim: () => void;
  isClaiming: boolean;
}) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#1e1e1e] bg-[#0a0a0aee] backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl text-[var(--lime)] tracking-widest">
            GOVERNANCE AGENT
          </span>
          <span className="font-mono text-[10px] text-[var(--muted)] hidden sm:block">
            v1.0 · CELO · ERC-8004
          </span>
        </div>

        <div className="flex items-center gap-3">
          {address ? (
            <>
              {/* TIME Balance */}
              <div className="hidden sm:flex items-center gap-2 bg-[#141414] border border-[#2a2a2a] px-3 py-1.5 rounded">
                <span className="w-2 h-2 rounded-full bg-[var(--lime)] animate-pulse" />
                <span className="font-mono text-xs text-[var(--lime)]">{timeBalance} TIME</span>
              </div>

              {/* Claim button */}
              {canClaim && (
                <button
                  onClick={onClaim}
                  disabled={isClaiming}
                  className="btn-primary text-xs px-3 py-1.5 rounded"
                >
                  {isClaiming ? "CLAIMING..." : "CLAIM BIRTHRIGHT"}
                </button>
              )}

              {/* Wallet */}
              <button
                onClick={onDisconnect}
                className="font-mono text-[11px] text-[var(--muted)] hover:text-[var(--paper)] border border-[#2a2a2a] px-3 py-1.5 rounded transition-colors"
              >
                {address.slice(0, 6)}…{address.slice(-4)}
              </button>
            </>
          ) : (
            <button
              onClick={onConnect}
              className="btn-primary text-xs px-4 py-2 rounded"
            >
              CONNECT WALLET
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function TwoNumbers({
  officialsCount,
  lawsCount,
  locationName,
  loading,
}: {
  officialsCount: number;
  lawsCount: number;
  locationName: string;
  loading: boolean;
}) {
  return (
    <section className="pt-14 pb-0">
      <div className="max-w-7xl mx-auto px-6 pt-16 pb-8">
        {/* Location */}
        <div className="font-mono text-[11px] text-[var(--muted)] tracking-[0.2em] uppercase mb-6 animate-fade-up">
          {loading ? "LOCATING…" : `📍 ${locationName}`}
        </div>

        {/* THE TWO NUMBERS */}
        <div className="grid grid-cols-2 gap-0 border border-[#2a2a2a]">
          {/* Officials */}
          <div className="border-r border-[#2a2a2a] p-8 md:p-12 animate-fade-up-delay-1">
            <div className="font-mono text-[10px] text-[var(--muted)] tracking-[0.25em] uppercase mb-4">
              Officials Governing You
            </div>
            <div
              className={`big-number text-[var(--lime)] glow-lime ${loading ? "opacity-20" : ""}`}
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {loading ? "—" : officialsCount}
            </div>
            <div className="font-mono text-[11px] text-[var(--muted)] mt-4">
              PEOPLE WITH POWER OVER YOUR LIFE
            </div>
          </div>

          {/* Laws */}
          <div className="p-8 md:p-12 animate-fade-up-delay-2">
            <div className="font-mono text-[10px] text-[var(--muted)] tracking-[0.25em] uppercase mb-4">
              Laws In Effect
            </div>
            <div
              className={`big-number text-[var(--paper)] ${loading ? "opacity-20" : ""}`}
              style={{ fontFeatureSettings: '"tnum"' }}
            >
              {loading ? "—" : lawsCount.toLocaleString()}
            </div>
            <div className="font-mono text-[11px] text-[var(--muted)] mt-4">
              RULES YOU MUST FOLLOW
            </div>
          </div>
        </div>

        {/* Tagline */}
        <div className="border-x border-b border-[#2a2a2a] px-8 py-4 animate-fade-up-delay-3">
          <p className="font-mono text-[11px] text-[var(--muted)] tracking-wide">
            MOVING TIME FROM AN INCUMBENT IS A VOTE ·{" "}
            <span className="text-[var(--lime)]">TIME PROTOCOL</span> ·{" "}
            DEMOCRACY.EARTH · CELO · ERC-8004
          </p>
        </div>
      </div>
    </section>
  );
}

function OfficialCard({
  official,
  address,
  onVote,
  isVoting,
}: {
  official: Official;
  address?: string;
  onVote: (id: string, support: boolean, amount: number) => void;
  isVoting: boolean;
}) {
  const [amount, setAmount] = useState(1);
  const support = official.supportTIME || 0;
  const oppose = official.opposeTIME || 0;
  const total = support + oppose;
  const supportPct = total > 0 ? (support / total) * 100 : 50;
  const score = support - oppose;

  const levelColors: Record<string, string> = {
    local: "#4a9eff",
    regional: "#ff9c4a",
    national: "#c8ff00",
    supranational: "#e040fb",
  };
  const levelColor = levelColors[official.level] || "#888";

  return (
    <div className="official-card rounded-sm p-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span
              className="font-mono text-[9px] px-1.5 py-0.5 rounded-sm font-bold tracking-wide"
              style={{ background: levelColor + "22", color: levelColor, border: `1px solid ${levelColor}44` }}
            >
              {official.level.toUpperCase()}
            </span>
            {official.party && (
              <span className="font-mono text-[9px] text-[var(--muted)]">{official.party}</span>
            )}
          </div>
          <h3 className="font-display text-lg tracking-wide text-[var(--paper)] leading-none">
            {official.name}
          </h3>
          <p className="font-mono text-[11px] text-[var(--muted)] mt-0.5">
            {official.role} · {official.jurisdiction}
          </p>
        </div>

        {/* Score */}
        <div className="text-right flex-shrink-0 ml-4">
          <div
            className="font-display text-2xl leading-none"
            style={{ color: score >= 0 ? "var(--lime)" : "var(--red)" }}
          >
            {formatScore(support, oppose)}
          </div>
          <div className="font-mono text-[9px] text-[var(--muted)] mt-0.5">TIME SCORE</div>
        </div>
      </div>

      {/* Score bar */}
      <div className="score-bar mb-3 rounded-sm">
        <div className="score-bar-fill-support rounded-sm" style={{ width: `${supportPct}%` }} />
        <div className="score-bar-fill-oppose rounded-sm" style={{ width: `${100 - supportPct}%` }} />
      </div>

      {/* Stats */}
      <div className="flex gap-4 mb-4">
        <span className="font-mono text-[10px] text-[var(--lime)]">
          ▲ {support.toFixed(1)} TIME
        </span>
        <span className="font-mono text-[10px] text-[var(--red)]">
          ▼ {oppose.toFixed(1)} TIME
        </span>
        <span className="font-mono text-[10px] text-[var(--muted)]">
          {official.totalVoters || 0} voters
        </span>
      </div>

      {/* Voting controls */}
      {address ? (
        <div className="border-t border-[#1e1e1e] pt-4">
          <div className="flex items-center gap-3 mb-3">
            <span className="font-mono text-[10px] text-[var(--muted)]">STAKE</span>
            <input
              type="range"
              min={0.1}
              max={5}
              step={0.1}
              value={amount}
              onChange={(e) => setAmount(parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono text-[11px] text-[var(--lime)] w-16 text-right">
              {amount.toFixed(1)} TIME
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onVote(official.id, true, amount)}
              disabled={isVoting}
              className="btn-support flex-1 py-2 rounded-sm text-[11px]"
            >
              ▲ SUPPORT
            </button>
            <button
              onClick={() => onVote(official.id, false, amount)}
              disabled={isVoting}
              className="btn-oppose flex-1 py-2 rounded-sm text-[11px]"
            >
              ▼ OPPOSE
            </button>
          </div>
        </div>
      ) : (
        <div className="border-t border-[#1e1e1e] pt-3">
          <p className="font-mono text-[10px] text-[var(--muted)] text-center">
            CONNECT WALLET TO VOTE WITH TIME
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────

export default function GovernanceAgentPage() {
  const { address, isConnected, chainId } = useAccount();
  const { connectors, connect } = useConnect();
  const { disconnect } = useDisconnect();

  const [govData, setGovData] = useState<GovernanceData | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [votingOfficialId, setVotingOfficialId] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  // ── Contract reads ───────────────────────────────────────────────────────

  const { data: timeBalance, refetch: refetchBalance } = useReadContract({
    address: CONTRACTS.timeToken,
    abi: TIME_TOKEN_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  const { data: canClaim, refetch: refetchClaim } = useReadContract({
    address: CONTRACTS.timeToken,
    abi: TIME_TOKEN_ABI,
    functionName: "canClaimToday",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // ── Contract writes ──────────────────────────────────────────────────────

  const { writeContractAsync } = useWriteContract();

  const { isLoading: isTxPending } = useWaitForTransactionReceipt({
    hash: txHash,
    query: {
      enabled: !!txHash,
      onSuccess: () => {
        refetchBalance();
        refetchClaim();
        setTxHash(undefined);
        setVotingOfficialId(null);
      },
    } as any,
  });

  // ── Geolocation ──────────────────────────────────────────────────────────

  const fetchGovData = useCallback(async (lat: number, lng: number) => {
    setGeoLoading(true);
    try {
      const res = await fetch(`/api/officials?lat=${lat}&lng=${lng}`);
      const data = await res.json();

      // Seed mock on-chain scores for demo
      const withScores = {
        ...data,
        officials: data.officials.map((o: Official, i: number) => ({
          ...o,
          supportTIME: Math.round(Math.random() * 80 + 10),
          opposeTIME: Math.round(Math.random() * 40 + 2),
          totalVoters: Math.floor(Math.random() * 200 + 10),
        })),
      };
      setGovData(withScores);
    } catch {
      setGeoError("Could not load governance data.");
    } finally {
      setGeoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      // Default to Belas, Portugal (Herb's home) as demo location
      fetchGovData(38.8371, -9.2647);
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchGovData(pos.coords.latitude, pos.coords.longitude),
      () => {
        // Fallback to Belas, Portugal
        fetchGovData(38.8371, -9.2647);
      },
      { timeout: 5000 }
    );
  }, [fetchGovData]);

  // ── Actions ──────────────────────────────────────────────────────────────

  const handleConnect = () => {
    const connector = connectors.find(c => c.name === "MetaMask") || connectors[0];
    if (connector) connect({ connector, chainId: celoSepolia.id });
  };

  const handleClaim = async () => {
    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.timeToken,
        abi: TIME_TOKEN_ABI,
        functionName: "claimBirthright",
      });
      setTxHash(hash);
    } catch (e) {
      console.error("Claim failed:", e);
    }
  };

  const handleVote = async (officialId: string, support: boolean, amount: number) => {
    if (!address) return;
    setVotingOfficialId(officialId);

    try {
      const amountWei = parseEther(amount.toString());

      // 1. Approve TIME spending
      const approveTx = await writeContractAsync({
        address: CONTRACTS.timeToken,
        abi: TIME_TOKEN_ABI,
        functionName: "approve",
        args: [CONTRACTS.governanceVoting, amountWei],
      });
      // Wait for approval in real implementation

      // 2. Cast vote
      const fn = support ? "supportOfficial" : "opposeOfficial";
      const hash = await writeContractAsync({
        address: CONTRACTS.governanceVoting,
        abi: GOVERNANCE_ABI,
        functionName: fn as any,
        args: [officialId as `0x${string}`, amountWei],
      });
      setTxHash(hash);

      // Optimistic UI update
      if (govData) {
        setGovData({
          ...govData,
          officials: govData.officials.map(o => {
            if (o.id !== officialId) return o;
            return {
              ...o,
              supportTIME: support ? (o.supportTIME || 0) + amount : (o.supportTIME || 0),
              opposeTIME: !support ? (o.opposeTIME || 0) + amount : (o.opposeTIME || 0),
              totalVoters: (o.totalVoters || 0) + 1,
            };
          }),
        });
      }
    } catch (e) {
      console.error("Vote failed:", e);
      setVotingOfficialId(null);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const isWrongNetwork = isConnected && chainId !== celoSepolia.id;

  return (
    <div className="min-h-screen bg-[var(--ink)]">
      <TopBar
        address={address}
        timeBalance={formatTIME(timeBalance)}
        onConnect={handleConnect}
        onDisconnect={() => disconnect()}
        canClaim={!!(canClaim)}
        onClaim={handleClaim}
        isClaiming={isTxPending}
      />

      {/* Wrong network banner */}
      {isWrongNetwork && (
        <div className="fixed top-14 left-0 right-0 z-40 bg-[var(--red)] py-2 text-center">
          <span className="font-mono text-[11px] text-white tracking-wide">
            ⚠ WRONG NETWORK — PLEASE SWITCH TO CELO SEPOLIA (CHAIN ID: 11142220)
          </span>
        </div>
      )}

      {/* Two Numbers hero */}
      <TwoNumbers
        officialsCount={govData?.officials.length || 0}
        lawsCount={govData?.laws || 0}
        locationName={govData?.locationName || "Detecting location…"}
        loading={geoLoading}
      />

      {/* Officials grid */}
      {govData && (
        <section className="max-w-7xl mx-auto px-6 pb-20 pt-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-mono text-[11px] text-[var(--muted)] tracking-[0.2em] uppercase">
              Officials Who Govern You
            </h2>
            <div className="font-mono text-[10px] text-[var(--muted)]">
              {govData.jurisdiction} · {govData.officials.length} identified
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {govData.officials.map((official, i) => (
              <OfficialCard
                key={official.id}
                official={official}
                address={address}
                onVote={handleVote}
                isVoting={votingOfficialId === official.id && isTxPending}
              />
            ))}
          </div>

          {/* TIME Protocol explainer */}
          <div className="mt-10 border border-[#2a2a2a] p-6 bg-[#0d0d0d]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <div className="font-display text-[var(--lime)] text-lg mb-2">TIME PROTOCOL</div>
                <p className="font-mono text-[11px] text-[var(--muted)] leading-relaxed">
                  Every human earns 1 TIME per day as birthright — a universal basic economic unit.
                  Up to 23 more TIME earned through labor. Max 24/day = 1 per hour of a human life.
                </p>
              </div>
              <div>
                <div className="font-display text-[var(--lime)] text-lg mb-2">VOTING = MOVING TIME</div>
                <p className="font-mono text-[11px] text-[var(--muted)] leading-relaxed">
                  Staking TIME in opposition to an official is a vote to remove them.
                  Governance by labor, not capital. Your time — the only resource distributed equally.
                </p>
              </div>
              <div>
                <div className="font-display text-[var(--lime)] text-lg mb-2">ON CELO · ERC-8004</div>
                <p className="font-mono text-[11px] text-[var(--muted)] leading-relaxed">
                  Registered on Celo's ERC-8004 Identity Registry. Discoverable, composable,
                  trustless. Sub-cent transactions. Stablecoin gas. Built for the real world.
                </p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-[10px] text-[var(--muted)]">
              GOVERNANCE AGENT · BUILT ON CELO · ERC-8004 · TIME PROTOCOL
            </div>
            <div className="flex gap-4">
              <a
                href="https://democracy.earth"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[10px] text-[var(--muted)] hover:text-[var(--lime)] transition-colors"
              >
                DEMOCRACY.EARTH ↗
              </a>
              <a
                href="https://8004scan.io"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[10px] text-[var(--muted)] hover:text-[var(--lime)] transition-colors"
              >
                8004SCAN.IO ↗
              </a>
              <a
                href="https://ai.celo.org"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[10px] text-[var(--muted)] hover:text-[var(--lime)] transition-colors"
              >
                AI.CELO.ORG ↗
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Loading state */}
      {geoLoading && !govData && (
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <div className="font-mono text-[11px] text-[var(--muted)] tracking-widest animate-pulse">
            RESOLVING JURISDICTION…
          </div>
        </div>
      )}
    </div>
  );
}
