'use client';
import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { useState } from 'react';
import { Menu, X, Wallet, LogOut, Copy, Check, AlertTriangle } from 'lucide-react';

export default function Navbar() {
  const { isConnected, address, connect, disconnect, isBase, switchToBase } = useWallet();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied]     = useState(false);

  const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : '';

  const copy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b bg-ng-bg/95 backdrop-blur-xl" style={{ borderColor: 'var(--border)' }}>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-ng-green to-transparent opacity-50" />

      {/* Wrong network warning */}
      {isConnected && !isBase && (
        <div className="bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-1.5 flex items-center justify-center gap-2">
          <AlertTriangle size={12} className="text-yellow-400" />
          <span className="font-mono text-xs text-yellow-400">WRONG NETWORK — </span>
          <button onClick={switchToBase} className="font-mono text-xs text-yellow-300 underline">SWITCH TO BASE</button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative w-8 h-8 border border-ng-green/40 group-hover:border-ng-green flex items-center justify-center transition-all group-hover:glow-green">
              <div className="w-3 h-3 bg-ng-green opacity-80 group-hover:opacity-100 transition-opacity" style={{ clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)' }} />
            </div>
            <span className="font-display text-xl tracking-widest text-ng group-hover:text-ng-green transition-colors">
              NEON<span className="text-ng-green text-glow-green">GRID</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            {[
              { href: '/explore',    label: 'EXPLORE' },
              { href: '/mint',       label: 'MINT' },
              { href: '/auto-mint',  label: 'AUTO MINT' },
              { href: '/multi-mint', label: 'MULTI MINT', hot: true },
            ].map(({ href, label, hot }) => (
              <Link key={href} href={href}
                className={hot
                  ? 'font-mono text-xs tracking-wider text-ng-red border border-ng-red/30 hover:border-ng-red px-3 py-1.5 transition-all hover:bg-ng-red/10 hover:glow-red'
                  : 'font-mono text-xs tracking-widest text-ng-muted hover:text-ng-green transition-colors'
                }>
                {hot ? `⚡ ${label}` : label}
              </Link>
            ))}
            {isConnected && (
              <Link href="/my-nfts" className="font-mono text-xs tracking-widest text-ng-muted hover:text-ng-green transition-colors">MY NFTS</Link>
            )}
          </div>

          {/* Wallet */}
          <div className="hidden md:flex items-center gap-2">
            {isConnected ? (
              <>
                <button onClick={copy}
                  className="flex items-center gap-2 px-3 py-1.5 border border-ng/20 hover:border-ng-green font-mono text-xs text-ng-muted hover:text-ng-green transition-all">
                  <div className="w-1.5 h-1.5 bg-ng-green animate-pulse" />
                  {short}
                  {copied ? <Check size={11} className="text-ng-green" /> : <Copy size={11} />}
                </button>
                <button onClick={disconnect}
                  className="p-2 border border-ng/20 hover:border-ng-red text-ng-muted hover:text-ng-red transition-all">
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <button onClick={connect} className="btn-primary flex items-center gap-2 px-5 py-2">
                <Wallet size={13} />
                <span>CONNECT</span>
              </button>
            )}
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 text-ng-muted hover:text-ng-green">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t bg-ng-surface px-4 py-4 space-y-3" style={{ borderColor: 'var(--border)' }}>
          {['/explore', '/mint', '/auto-mint', '/multi-mint'].map(href => (
            <Link key={href} href={href} onClick={() => setMenuOpen(false)}
              className="block font-mono text-xs tracking-widest text-ng-muted hover:text-ng-green py-2">
              {href.replace('/', '').replace('-', ' ').toUpperCase()}
            </Link>
          ))}
          {isConnected && <Link href="/my-nfts" className="block font-mono text-xs text-ng-muted py-2">MY NFTS</Link>}
          <div className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            {isConnected ? (
              <div className="flex justify-between items-center">
                <span className="font-mono text-xs text-ng-muted">{short}</span>
                <button onClick={disconnect} className="font-mono text-xs text-ng-red">DISCONNECT</button>
              </div>
            ) : (
              <button onClick={connect} className="btn-primary w-full py-2 text-xs">CONNECT WALLET</button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
