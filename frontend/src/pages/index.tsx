import Head from 'next/head';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import NFTCard from '@/components/NFTCard';
import { useWallet } from '@/hooks/useWallet';
import { useEffect, useState } from 'react';
import { useContract } from '@/hooks/useContract';
import { ArrowRight, Zap, Shield, TrendingUp, Terminal, Activity, Cpu } from 'lucide-react';
import { ethers } from 'ethers';

const FEATURES = [
  { icon: Zap,        title: 'FREE MINT',        desc: 'Gas only. No price, no whitelist. Just connect and mint.', color: 'text-ng-green', border: 'rgba(0,255,136,0.2)' },
  { icon: Shield,     title: 'ON-CHAIN ROYALTY',  desc: 'EIP-2981 royalties enforced directly in the contract. 5% to original minter.', color: 'text-ng-blue', border: 'rgba(0,153,255,0.2)' },
  { icon: TrendingUp, title: 'BASE NETWORK',      desc: 'Built on Base L2. Ethereum security, near-zero gas fees.', color: 'text-ng-red', border: 'rgba(255,51,102,0.2)' },
];

const FEATURED = Array.from({ length: 6 }, (_, i) => ({
  tokenId:  i + 1,
  name:     `NeonGrid #${String(i + 1).padStart(4, '0')}`,
  image:    `https://api.dicebear.com/8.x/pixel-art/svg?seed=ng${i + 200}&backgroundColor=020507&colorful=true`,
  isListed: Math.random() > 0.5,
  price:    BigInt(Math.floor(Math.random() * 50) * 10 ** 15),
}));

export default function Home() {
  const { isConnected, connect } = useWallet();
  const { getTotalSupply }        = useContract();
  const [supply, setSupply]       = useState(0);

  useEffect(() => {
    getTotalSupply().then(setSupply).catch(() => {});
  }, []);

  const pct = ((supply / 10000) * 100).toFixed(1);

  return (
    <>
      <Head>
        <title>NeonGrid — Cyberpunk NFT Collection on Base</title>
        <meta name="description" content="10,000 cyberpunk NFTs. Free mint on Base. Near-zero gas fees." />
      </Head>

      <div className="min-h-screen bg-ng-bg grid-bg">
        <Navbar />

        {/* HERO */}
        <section className="relative pt-36 pb-28 px-4 overflow-hidden">
          <div className="absolute top-20 left-1/3 w-[500px] h-[500px] rounded-full bg-ng-green/3 blur-3xl pointer-events-none" />
          <div className="absolute top-40 right-1/4 w-[300px] h-[300px] rounded-full bg-ng-blue/3 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-ng-green/20 to-transparent" />

          <div className="relative max-w-5xl mx-auto">
            <div className="grid md:grid-cols-2 gap-16 items-center">
              <div>
                <div className="tag tag-green mb-6">
                  <Terminal size={9} className="mr-1" /> BASE MAINNET · ERC-721 · 10,000 SUPPLY
                </div>

                <h1 className="font-display leading-none mb-6">
                  <span className="block text-7xl md:text-9xl text-ng flicker">NEON</span>
                  <span className="block text-7xl md:text-9xl text-ng-green text-glow-green">GRID</span>
                  <span className="block text-sm md:text-base font-mono text-ng-muted tracking-[0.4em] mt-3">CYBERPUNK NFT COLLECTION</span>
                </h1>

                <p className="text-ng-muted text-base leading-relaxed mb-10 font-light max-w-sm">
                  10,000 unique cyberpunk NFTs on Base. Free mint — pay only gas (~$0.002). Secured by Ethereum.
                </p>

                <div className="flex gap-4">
                  <Link href="/mint" className="btn-primary inline-flex items-center gap-2 px-8 py-3.5 pulse-green">
                    <span>MINT FREE</span>
                    <ArrowRight size={15} />
                  </Link>
                  <Link href="/explore" className="btn-outline inline-flex items-center gap-2 px-8 py-3.5">
                    EXPLORE
                  </Link>
                </div>

                {/* Supply bar */}
                <div className="mt-10 max-w-sm">
                  <div className="flex justify-between font-mono text-xs text-ng-muted mb-2">
                    <span>MINTED</span>
                    <span>{supply.toLocaleString()} / 10,000</span>
                  </div>
                  <div className="h-1 bg-ng-surface border border-ng/10">
                    <div className="h-full bg-ng-green transition-all duration-1000"
                         style={{ width: `${pct}%`, boxShadow: '0 0 8px #00ff88' }} />
                  </div>
                  <p className="font-mono text-xs text-ng-muted mt-1">{(10000 - supply).toLocaleString()} REMAINING</p>
                </div>
              </div>

              {/* Featured grid */}
              <div className="grid grid-cols-3 gap-2">
                {FEATURED.map((nft) => (
                  <NFTCard key={nft.tokenId} {...nft} />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section className="py-10 border-y" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { label: 'MINTED',      value: supply.toLocaleString(), unit: 'tokens' },
              { label: 'REMAINING',   value: (10000 - supply).toLocaleString(), unit: 'available' },
              { label: 'MAX SUPPLY',  value: '10,000', unit: 'total' },
              { label: 'GAS / MINT',  value: '~$0.002', unit: 'on Base' },
            ].map((s) => (
              <div key={s.label} className="text-center">
                <p className="font-display text-3xl text-ng-green text-glow-green">{s.value}</p>
                <p className="font-mono text-xs text-ng-muted mt-1 tracking-widest">{s.label}</p>
                <p className="font-mono text-xs text-ng-muted/50">{s.unit}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section className="py-24 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <p className="font-mono text-xs text-ng-muted tracking-widest mb-2">// WHY_NEONGRID</p>
              <h2 className="font-display text-4xl text-ng">BUILT <span className="text-ng-green">DIFFERENT</span></h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {FEATURES.map((f) => (
                <div key={f.title} className="card p-6">
                  <div className="w-10 h-10 border flex items-center justify-center mb-4"
                       style={{ borderColor: f.border }}>
                    <f.icon size={20} className={f.color} />
                  </div>
                  <h3 className="font-display text-sm text-ng tracking-widest mb-2">{f.title}</h3>
                  <p className="text-ng-muted text-sm leading-relaxed font-light">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 px-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="max-w-lg mx-auto text-center">
            <div className="card p-12 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-ng-green/3 to-ng-blue/3" />
              <Cpu size={32} className="text-ng-green mx-auto mb-4 relative" />
              <h2 className="font-display text-3xl text-ng mb-3 relative">READY TO MINT?</h2>
              <p className="text-ng-muted text-sm mb-8 relative font-mono leading-relaxed">
                Connect MetaMask · Switch to Base · Mint for free
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center relative">
                {!isConnected ? (
                  <button onClick={connect} className="btn-primary px-10 py-4 pulse-green">
                    <span>CONNECT WALLET</span>
                  </button>
                ) : (
                  <Link href="/mint" className="btn-primary px-10 py-4">
                    <span>MINT NOW — FREE</span>
                  </Link>
                )}
                <Link href="/multi-mint" className="btn-red px-10 py-4 text-xs">⚡ MULTI MINT</Link>
              </div>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t py-8 px-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <span className="font-display text-sm tracking-widest">NEON<span className="text-ng-green">GRID</span> <span className="font-mono text-xs text-ng-muted">© 2025</span></span>
            <div className="flex gap-6 font-mono text-xs text-ng-muted">
              {[['/', 'HOME'], ['/explore', 'EXPLORE'], ['/mint', 'MINT'], ['/multi-mint', 'MULTI MINT'], ['https://basescan.org', 'BASESCAN']].map(([href, label]) => (
                <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined}
                   rel="noopener noreferrer" className="hover:text-ng-green transition-colors tracking-widest">{label}</a>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
