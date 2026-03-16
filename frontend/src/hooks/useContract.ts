import { ethers } from 'ethers';
import { useWallet, CONTRACT_ADDRESS, NEONGRID_ABI, BASE_RPC } from './useWallet';

export function useContract() {
  const { signer, provider } = useWallet();

  const getReadContract = () => {
    const prov = provider || new ethers.JsonRpcProvider(BASE_RPC);
    return new ethers.Contract(CONTRACT_ADDRESS, NEONGRID_ABI, prov);
  };

  const getWriteContract = () => {
    if (!signer) throw new Error('Wallet not connected');
    return new ethers.Contract(CONTRACT_ADDRESS, NEONGRID_ABI, signer);
  };

  const mint = async (to: string) => {
    const contract = getWriteContract();
    const tx = await contract.mint(to);
    return await tx.wait();
  };

  const getTotalSupply = async () => {
    const contract = getReadContract();
    return Number(await contract.totalSupply());
  };

  const getRemaining = async () => {
    const contract = getReadContract();
    return Number(await contract.remaining());
  };

  const getMintedByWallet = async (address: string) => {
    const contract = getReadContract();
    return Number(await contract.mintedPerWallet(address));
  };

  const isMintPaused = async () => {
    const contract = getReadContract();
    return await contract.mintPaused();
  };

  const listNFT = async (tokenId: number, priceEth: string) => {
    const contract = getWriteContract();
    const tx = await contract.listNFT(tokenId, ethers.parseEther(priceEth));
    return await tx.wait();
  };

  const buyNFT = async (tokenId: number, priceWei: bigint) => {
    const contract = getWriteContract();
    const tx = await contract.buyNFT(tokenId, { value: priceWei });
    return await tx.wait();
  };

  return { mint, getTotalSupply, getRemaining, getMintedByWallet, isMintPaused, listNFT, buyNFT, getReadContract };
}
