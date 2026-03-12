import { createConfig, http } from "wagmi";
import { injected, metaMask } from "wagmi/connectors";
import { defineChain } from "viem";

// ── Celo Sepolia (current testnet) ─────────────────────────────────────────
export const celoSepolia = defineChain({
  id: 11142220,
  name: "Celo Sepolia",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://forno.celo-sepolia.celo-testnet.org"] },
  },
  blockExplorers: {
    default: { name: "Celoscan", url: "https://sepolia.celoscan.io" },
  },
  testnet: true,
});

// ── Celo Alfajores (legacy testnet) ────────────────────────────────────────
export const celoAlfajores = defineChain({
  id: 44787,
  name: "Celo Alfajores",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://alfajores-forno.celo-testnet.org"] },
  },
  blockExplorers: {
    default: { name: "Celoscan Alfajores", url: "https://alfajores.celoscan.io" },
  },
  testnet: true,
});

// ── Celo Mainnet ────────────────────────────────────────────────────────────
export const celo = defineChain({
  id: 42220,
  name: "Celo",
  nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://forno.celo.org"] },
  },
  blockExplorers: {
    default: { name: "Celoscan", url: "https://celoscan.io" },
  },
});

export const wagmiConfig = createConfig({
  chains: [celoSepolia, celoAlfajores, celo],
  connectors: [
    metaMask(),
    injected(),
  ],
  transports: {
    [celoSepolia.id]:   http("https://forno.celo-sepolia.celo-testnet.org"),
    [celoAlfajores.id]: http("https://alfajores-forno.celo-testnet.org"),
    [celo.id]:          http("https://forno.celo.org"),
  },
});
