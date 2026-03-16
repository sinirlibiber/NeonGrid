# NeonGrid — Cyberpunk NFT on Base

10,000 unique cyberpunk ERC-721 NFTs on Base L2. Free mint. Near-zero gas fees.

## Structure

```
NeonGrid/
├── contracts/
│   └── NeonGrid.sol           ← Solidity ERC-721 contract
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── index.tsx      ← Homepage
│       │   ├── mint.tsx       ← Single mint
│       │   ├── explore.tsx    ← NFT gallery
│       │   ├── my-nfts.tsx    ← User's NFTs
│       │   ├── auto-mint.tsx  ← Auto-mint bot (browser)
│       │   └── multi-mint.tsx ← Multi-wallet mint (browser)
│       ├── components/
│       │   ├── Navbar.tsx
│       │   └── NFTCard.tsx
│       └── hooks/
│           ├── useWallet.tsx  ← MetaMask / Base connection
│           └── useContract.ts ← Contract interactions
└── scripts/
    └── auto-mint.js           ← Node.js multi-wallet bot
```

## Deploy Contract (Remix IDE)

1. Go to [remix.ethereum.org](https://remix.ethereum.org)
2. Create new file → paste `contracts/NeonGrid.sol`
3. Compile → Solidity 0.8.20
4. Deploy → Environment: "Injected Provider - MetaMask"
5. Make sure MetaMask is on **Base Mainnet** (Chain ID: 8453)
6. Click Deploy → confirm in MetaMask
7. Copy the deployed contract address

## Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local — add your contract address
npm run dev
```

### Environment Variables

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...your_contract...
NEXT_PUBLIC_RPC_URL=https://mainnet.base.org
```

## Vercel Deploy

1. Push to GitHub
2. Import in Vercel → Root Directory: `frontend`
3. Add env variables
4. Deploy

## Auto-Mint Script (Node.js)

```bash
cd scripts
npm install ethers
PRIVATE_KEY="0x..." node auto-mint.js

# Custom RPC (recommended for high volume)
RPC_URL="https://base-mainnet.g.alchemy.com/v2/YOUR_KEY" PRIVATE_KEY="0x..." node auto-mint.js
```

## Contract Features

- ERC-721 + EIP-2981 royalties
- Free mint (gas only ~$0.002 on Base)
- 10,000 max supply
- 20 max per wallet
- Mint pause/unpause (admin)
- Built-in marketplace (list/unlist/buy)
- 5% on-chain royalties to original minter

## Recommended RPC for High Volume

Get a free key from [alchemy.com](https://alchemy.com) — much higher rate limits than public RPC.

```
https://base-mainnet.g.alchemy.com/v2/YOUR_KEY
```
