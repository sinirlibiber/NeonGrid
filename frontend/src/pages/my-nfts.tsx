import Head from 'next/head';
import Navbar from '@/components/Navbar';
import NFTCard from '@/components/NFTCard';
import { useWallet } from '@/hooks/useWallet';

export default function MyNFTs() {
  const { isConnected, address, connect } = useWallet();

  const MOCK = Array.from({ length: 6 }, (_, i) => ({
    tokenId:  i + 1,
    name:     `NeonGrid #${String(i + 1).padStart(4, '0')}`,
    image:    `https://api.dicebear.com/8.x/pixel-art/svg?seed=my${i+1}&backgroundColor=020507&colorful=true`,
    owner:    address || '',
    isListed: i % 3 === 0,
    price:    i % 3 === 0 ? BigInt(Math.floor(Math.random() * 50) * 10**15) : undefined,
  }));

  return (
    <>
      <Head><title>My NFTs — NeonGrid</title></Head>
      <div className="min-h-screen bg-ng-bg">
        <Navbar />
        <main className="pt-24 pb-16 px-4 max-w-7xl mx-auto">
          <div className="mb-8">
            <p className="font-mono text-xs text-ng-muted mb-1">// my_wallet.sol</p>
            <h1 className="font-display text-4xl text-ng">MY <span className="text-ng-green">NFTS</span></h1>
            {address && <p className="font-mono text-xs text-ng-muted mt-1">{address}</p>}
          </div>
          {!isConnected ? (
            <div className="text-center py-32">
              <p className="font-mono text-ng-muted text-xs tracking-widest mb-6">// WALLET_NOT_CONNECTED</p>
              <button onClick={connect} className="btn-primary px-10 py-4"><span>CONNECT WALLET</span></button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {MOCK.map(nft => <NFTCard key={nft.tokenId} {...nft} />)}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
