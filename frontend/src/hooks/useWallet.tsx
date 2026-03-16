'use client';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

declare global {
  interface Window {
    ethereum?: any;
  }
}

export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '0x356F95593A1dD9d28B6d93Ce2589c99009f51495';
export const BASE_CHAIN_ID    = 8453;
export const BASE_RPC         = process.env.NEXT_PUBLIC_RPC_URL || 'https://mainnet.base.org';
export const WC_PROJECT_ID    = process.env.NEXT_PUBLIC_WC_PROJECT_ID || '088bf1841d4345c4412bc2c5debf9ff9';

export const NEONGRID_ABI = [
  'function mint(address to) external returns (uint256)',
  'function totalSupply() external view returns (uint256)',
  'function MAX_SUPPLY() external view returns (uint256)',
  'function mintedPerWallet(address) external view returns (uint256)',
  'function MAX_PER_WALLET() external view returns (uint256)',
  'function mintPaused() external view returns (bool)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function tokenURI(uint256 tokenId) external view returns (string)',
  'function listings(uint256 tokenId) external view returns (uint256 price, address seller)',
  'function listNFT(uint256 tokenId, uint256 price) external',
  'function unlistNFT(uint256 tokenId) external',
  'function buyNFT(uint256 tokenId) external payable',
  'function remaining() external view returns (uint256)',
  'function name() external view returns (string)',
  'function symbol() external view returns (string)',
  'event Minted(address indexed to, uint256 indexed tokenId)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
];

interface WalletCtx {
  isConnected: boolean;
  address: string | null;
  chainId: number | null;
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToBase: () => Promise<void>;
  isBase: boolean;
}

const WalletContext = createContext<WalletCtx>({
  isConnected: false, address: null, chainId: null,
  provider: null, signer: null,
  connect: async () => {}, disconnect: () => {}, switchToBase: async () => {},
  isBase: false,
});

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress]   = useState<string | null>(null);
  const [chainId, setChainId]   = useState<number | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner]     = useState<ethers.JsonRpcSigner | null>(null);

  const isConnected = !!address;
  const isBase      = chainId === BASE_CHAIN_ID;

  const connect = useCallback(async () => {
    const eth = typeof window !== 'undefined' ? window.ethereum : undefined;
    if (!eth) {
      alert('MetaMask veya uyumlu bir cüzdan yükleyin!');
      return;
    }
    const prov = new ethers.BrowserProvider(eth);
    await prov.send('eth_requestAccounts', []);
    const sign = await prov.getSigner();
    const net  = await prov.getNetwork();
    setProvider(prov);
    setSigner(sign);
    setAddress(await sign.getAddress());
    setChainId(Number(net.chainId));
  }, []);

  const disconnect = useCallback(() => {
    setAddress(null); setChainId(null);
    setProvider(null); setSigner(null);
  }, []);

  const switchToBase = useCallback(async () => {
    const eth = typeof window !== 'undefined' ? window.ethereum : undefined;
    if (!eth) return;
    try {
      await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x2105' }] });
    } catch (e: any) {
      if (e.code === 4902) {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: '0x2105',
            chainName: 'Base',
            nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://mainnet.base.org'],
            blockExplorerUrls: ['https://basescan.org'],
          }],
        });
      }
    }
  }, []);

  useEffect(() => {
    const eth = typeof window !== 'undefined' ? window.ethereum : undefined;
    if (!eth) return;
    eth.on('accountsChanged', (accounts: string[]) => {
      if (accounts.length === 0) disconnect();
      else setAddress(accounts[0]);
    });
    eth.on('chainChanged', (chain: string) => {
      setChainId(parseInt(chain, 16));
    });
  }, [disconnect]);

  return (
    <WalletContext.Provider value={{ isConnected, address, chainId, provider, signer, connect, disconnect, switchToBase, isBase }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() { return useContext(WalletContext); }
