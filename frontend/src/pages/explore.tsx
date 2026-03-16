import Head from 'next/head';
import Navbar from '@/components/Navbar';
import NFTCard from '@/components/NFTCard';
import { useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

const MOCK = Array.from({ length: 24 }, (_, i) => ({
  tokenId:  i + 1,
  name:     `NeonGrid #${String(i + 1).padStart(4, '0')}`,
  image:    `https://api.dicebear.com/8.x/pixel-art/svg?seed=ng${i + 1}&backgroundColor=020507&colorful=true`,
  owner:    `0x${Math.random().toString(16).slice(2, 12).toUpperCase()}...`,
  price:    Math.random() > 0.4 ? BigInt(Math.floor(Math.random() * 100) * 10 ** 15) : undefined,
  isListed: Math.random() > 0.4,
}));

export default function Explore() {
  const [search, setSearch]             = useState('');
  const [sort, setSort]                 = useState('RECENTLY LISTED');
  const [filterListed, setFilterListed] = useState(false);

  const filtered = MOCK
    .filter(n => {
      if (filterListed && !n.isListed) return false;
      if (search && !n.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'PRICE: LOW TO HIGH') return Number(a.price || BigInt(0)) - Number(b.price || BigInt(0));
      if (sort === 'PRICE: HIGH TO LOW') return Number(b.price || BigInt(0)) - Number(a.price || BigInt(0));
      if (sort === 'TOKEN ID')            return a.tokenId - b.tokenId;
      return b.tokenId - a.tokenId;
    });

  return (
    <>
      <Head><title>Explore — NeonGrid</title></Head>
      <div className="min-h-screen bg-ng-bg">
        <Navbar />
        <main className="pt-24 pb-16 px-4 max-w-7xl mx-auto">
          <div className="mb-8">
            <p className="font-mono text-xs text-ng-muted tracking-widest mb-1">// collection_explorer.sol</p>
            <h1 className="font-display text-4xl text-ng">EXPLORE <span className="text-ng-green">COLLECTION</span></h1>
            <p className="font-mono text-xs text-ng-muted mt-1">{filtered.length} NFTS · {MOCK.filter(n => n.isListed).length} LISTED</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-8">
            <div className="relative flex-1">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-ng-muted" />
              <input type="text" placeholder="SEARCH BY NAME OR ID..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="w-full bg-ng-surface border pl-9 pr-4 py-2.5 font-mono text-xs text-ng placeholder-ng-muted focus:outline-none focus:border-ng-green transition-colors tracking-widest"
                style={{ borderColor: 'var(--border)' }} />
            </div>
            <select value={sort} onChange={e => setSort(e.target.value)}
              className="bg-ng-surface border px-4 py-2.5 font-mono text-xs text-ng focus:outline-none tracking-widest"
              style={{ borderColor: 'var(--border)' }}>
              {['RECENTLY LISTED', 'PRICE: LOW TO HIGH', 'PRICE: HIGH TO LOW', 'TOKEN ID'].map(o => <option key={o}>{o}</option>)}
            </select>
            <button onClick={() => setFilterListed(!filterListed)}
              className={`flex items-center gap-2 px-4 py-2.5 font-mono text-xs tracking-widest border transition-all ${
                filterListed ? 'border-ng-green text-ng-green bg-ng-green/10' : 'text-ng-muted hover:border-ng-green hover:text-ng-green'
              }`} style={{ borderColor: filterListed ? undefined : 'var(--border)' }}>
              <SlidersHorizontal size={12} /> LISTED ONLY
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filtered.map(nft => <NFTCard key={nft.tokenId} {...nft} />)}
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-24 font-mono text-ng-muted text-xs tracking-widest">// NO_RESULTS_FOUND</div>
          )}
        </main>
      </div>
    </>
  );
}
