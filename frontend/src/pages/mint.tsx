import Head from 'next/head';
import Navbar from '@/components/Navbar';
import { useWallet } from '@/hooks/useWallet';
import { useContract } from '@/hooks/useContract';
import { useState, useEffect } from 'react';
import { Zap, CheckCircle2, Loader2, ExternalLink, Info, AlertTriangle } from 'lucide-react';
import { CONTRACT_ADDRESS } from '@/hooks/useWallet';

export default function Mint() {
  const { isConnected, address, connect, isBase, switchToBase } = useWallet();
  const { mint, getTotalSupply, getMintedByWallet, isMintPaused } = useContract();

  const [loading, setLoading]     = useState(false);
  const [txHash, setTxHash]       = useState<string | null>(null);
  const [supply, setSupply]       = useState(0);
  const [minted, setMinted]       = useState(0);
  const [paused, setPaused]       = useState(false);
  const [previewSeed]             = useState(() => Math.floor(Math.random() * 9999));
  const [error, setError]         = useState<string | null>(null);

  useEffect(() => {
    getTotalSupply().then(setSupply).catch(() => {});
    isMintPaused().then(setPaused).catch(() => {});
    if (address) getMintedByWallet(address).then(setMinted).catch(() => {});
  }, [address]);

  const handleMint = async () => {
    if (!address) return;
    setLoading(true); setError(null); setTxHash(null);
    try {
      const receipt = await mint(address);
      setTxHash(receipt.hash);
      setSupply(s => s + 1);
      setMinted(m => m + 1);
    } catch (e: any) {
      setError(e?.reason || e?.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  const pct = ((supply / 10000) * 100).toFixed(1);

  return (
    <>
      <Head>
        <title>Mint — NeonGrid</title>
        <meta name="description" content="Mint your NeonGrid Cyberpunk NFT on Base. Free — gas only." />
      </Head>
      <div className="min-h-screen bg-ng-bg grid-bg">
        <Navbar />
        <main className="pt-28 pb-16 px-4 max-w-5xl mx-auto">
          <div className="mb-10">
            <p className="font-mono text-xs text-ng-muted tracking-widest mb-1">// mint_interface_v1.sol</p>
            <h1 className="font-display text-5xl text-ng">MINT <span className="text-ng-green">NEONGRID</span></h1>
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Preview */}
            <div className="space-y-4">
              <div className="relative aspect-square overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                <img
                  src={`https://api.dicebear.com/8.x/pixel-art/svg?seed=ng${previewSeed}&backgroundColor=020507&colorful=true`}
                  alt="NFT Preview" className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ng-bg/50 to-transparent" />
                <div className="absolute top-0 left-0 w-6 h-px bg-ng-green" />
                <div className="absolute top-0 left-0 w-px h-6 bg-ng-green" />
                <div className="absolute bottom-0 right-0 w-6 h-px bg-ng-red" />
                <div className="absolute bottom-0 right-0 w-px h-6 bg-ng-red" />
                <div className="absolute bottom-4 left-4"><span className="tag tag-dim">PREVIEW — RANDOMIZED ON MINT</span></div>
              </div>

              <div className="card-flat p-5">
                <p className="font-mono text-xs text-ng-muted tracking-widest mb-3">CONTRACT DATA</p>
                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  {[
                    ['ADDRESS', `${CONTRACT_ADDRESS.slice(0,10)}...`],
                    ['STANDARD', 'ERC-721'],
                    ['SUPPLY', `${supply.toLocaleString()} / 10,000`],
                    ['REMAINING', (10000 - supply).toLocaleString()],
                    ['ROYALTY', '5% EIP-2981'],
                    ['NETWORK', 'Base L2'],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-ng-bg border p-2.5" style={{ borderColor: 'var(--dim)' }}>
                      <p className="text-ng-muted">{k}</p>
                      <p className="text-ng-green mt-0.5">{v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Supply bar */}
              <div>
                <div className="flex justify-between font-mono text-xs text-ng-muted mb-1">
                  <span>SUPPLY</span><span>{pct}%</span>
                </div>
                <div className="h-1 bg-ng-surface border border-ng/10">
                  <div className="h-full bg-ng-green" style={{ width: `${pct}%`, boxShadow: '0 0 6px #00ff88' }} />
                </div>
              </div>
            </div>

            {/* Mint panel */}
            <div className="space-y-4">
              <p className="text-ng-muted text-sm leading-relaxed font-light">
                Each NeonGrid is a unique algorithmically generated cyberpunk NFT. 10,000 total.
                Free mint — pay only gas (~$0.002 on Base).
              </p>

              {/* Price card */}
              <div className="card p-5">
                <div className="flex justify-between items-center mb-4">
                  <span className="font-mono text-xs text-ng-muted">MINT PRICE</span>
                  <span className="tag tag-green">FREE MINT</span>
                </div>
                {[
                  ['PRICE',   '0 ETH',          'text-ng-green'],
                  ['GAS',     '~0.000001 ETH',   'text-ng-muted'],
                  ['NETWORK', 'Base Mainnet',     'text-ng-muted'],
                  ['WALLET',  `${minted} / 20 minted`, 'text-ng-muted'],
                ].map(([k, v, c]) => (
                  <div key={k} className="flex justify-between font-mono text-xs mb-2 last:mb-0">
                    <span className="text-ng-muted">{k}</span>
                    <span className={c}>{v}</span>
                  </div>
                ))}
              </div>

              {/* Info */}
              <div className="flex gap-2 p-3 bg-ng-blue/5 border border-ng-blue/20">
                <Info size={13} className="text-ng-blue shrink-0 mt-0.5" />
                <p className="font-mono text-xs text-ng-muted leading-relaxed">
                  Requires MetaMask on Base network. NFT appears in your wallet after ~2 seconds.
                </p>
              </div>

              {/* Error */}
              {error && (
                <div className="flex gap-2 p-3 bg-ng-red/5 border border-ng-red/20">
                  <AlertTriangle size={13} className="text-ng-red shrink-0 mt-0.5" />
                  <p className="font-mono text-xs text-ng-red">{error}</p>
                </div>
              )}

              {/* Success */}
              {txHash && (
                <div className="flex gap-2 p-3 bg-ng-green/5 border border-ng-green/20">
                  <CheckCircle2 size={13} className="text-ng-green shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-xs text-ng-green font-bold">MINT SUCCESS</p>
                    <a href={`https://basescan.org/tx/${txHash}`} target="_blank" rel="noopener noreferrer"
                       className="font-mono text-xs text-ng-muted hover:text-ng-green flex items-center gap-1 mt-1">
                      VIEW ON BASESCAN <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              )}

              {/* Paused */}
              {paused && (
                <div className="flex gap-2 p-3 bg-yellow-500/5 border border-yellow-500/20">
                  <AlertTriangle size={13} className="text-yellow-400 shrink-0" />
                  <p className="font-mono text-xs text-yellow-400">MINT IS CURRENTLY PAUSED</p>
                </div>
              )}

              {/* Button */}
              {!isConnected ? (
                <button onClick={connect} className="btn-primary w-full py-5 flex items-center justify-center gap-2">
                  <span>CONNECT WALLET</span>
                </button>
              ) : !isBase ? (
                <button onClick={switchToBase} className="btn-red w-full py-5 text-xs">
                  SWITCH TO BASE NETWORK
                </button>
              ) : (
                <button onClick={handleMint} disabled={loading || paused || supply >= 10000}
                  className="btn-primary w-full py-5 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                  {loading
                    ? <><Loader2 size={16} className="animate-spin" /><span>MINTING...</span></>
                    : <><Zap size={16} /><span>MINT FREE NFT</span></>
                  }
                </button>
              )}

              <p className="font-mono text-xs text-center text-ng-muted">GAS ONLY (~$0.002). MAX 20 PER WALLET.</p>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
