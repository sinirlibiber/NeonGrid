import Head from 'next/head';
import Navbar from '@/components/Navbar';
import { useState, useRef } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, NEONGRID_ABI, BASE_RPC } from '@/hooks/useWallet';
import { Play, Square, AlertTriangle, CheckCircle2, XCircle, Clock, Terminal } from 'lucide-react';

interface Log { time: string; msg: string; type: 'ok' | 'err' | 'info'; }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export default function AutoMint() {
  const [privKey, setPrivKey]   = useState('');
  const [totalTx, setTotalTx]   = useState(100);
  const [delay, setDelay]       = useState(500);
  const [running, setRunning]   = useState(false);
  const [logs, setLogs]         = useState<Log[]>([]);
  const [sent, setSent]         = useState(0);
  const [ok, setOk]             = useState(0);
  const [err, setErr]           = useState(0);
  const [progress, setProgress] = useState(0);
  const stopFlag = useRef(false);
  const logRef   = useRef<HTMLDivElement>(null);

  const addLog = (msg: string, type: Log['type'] = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time, msg, type }].slice(-400));
    setTimeout(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, 10);
  };

  const start = async () => {
    if (running || !privKey.trim()) { addLog('ERROR: Private key required', 'err'); return; }
    stopFlag.current = false;
    setRunning(true); setLogs([]); setSent(0); setOk(0); setErr(0); setProgress(0);

    let wallet: ethers.Wallet;
    try {
      const provider = new ethers.JsonRpcProvider(BASE_RPC);
      const key = privKey.startsWith('0x') ? privKey : `0x${privKey}`;
      wallet = new ethers.Wallet(key, provider);
      addLog(`WALLET: ${wallet.address}`, 'ok');
    } catch (e: any) {
      addLog('ERR: Invalid private key', 'err');
      setRunning(false); return;
    }

    const contract = new ethers.Contract(CONTRACT_ADDRESS, NEONGRID_ABI, wallet);
    let nonce = await wallet.provider!.getTransactionCount(wallet.address, 'pending');
    addLog(`NONCE: ${nonce} | TOTAL: ${totalTx}`, 'info');

    let okCount = 0, errCount = 0;

    for (let i = 0; i < totalTx; i++) {
      if (stopFlag.current) { addLog('// TERMINATED', 'info'); break; }
      try {
        const tx = await contract.mint(wallet.address, { nonce: nonce + i, gasLimit: 150000 });
        okCount++;
        addLog(`TX_${String(i+1).padStart(4,'0')} OK · ${tx.hash.slice(0,18)}...`, 'ok');
      } catch (e: any) {
        errCount++;
        addLog(`TX_${String(i+1).padStart(4,'0')} FAIL · ${e?.reason || e?.message?.slice(0,60)}`, 'err');
      }
      setSent(i+1); setOk(okCount); setErr(errCount);
      setProgress(Math.round(((i+1)/totalTx)*100));
      if (i < totalTx - 1 && !stopFlag.current) await sleep(delay);
    }

    addLog(`// DONE · ${okCount} OK · ${errCount} FAIL`, okCount > 0 ? 'ok' : 'err');
    setRunning(false);
  };

  return (
    <>
      <Head><title>Auto Mint — NeonGrid</title></Head>
      <div className="min-h-screen bg-ng-bg grid-bg">
        <Navbar />
        <main className="pt-28 pb-16 px-4 max-w-xl mx-auto">
          <div className="mb-8">
            <p className="font-mono text-xs text-ng-muted mb-1">// auto_mint_base.js</p>
            <h1 className="font-display text-4xl text-ng">AUTO <span className="text-ng-green">MINT</span></h1>
            <p className="font-mono text-xs text-ng-muted mt-1">{CONTRACT_ADDRESS.slice(0,12)}...neongrid</p>
          </div>

          <div className="flex gap-2 p-3 mb-5 border border-yellow-500/20 bg-yellow-500/5">
            <AlertTriangle size={13} className="text-yellow-400 shrink-0 mt-0.5" />
            <p className="font-mono text-xs text-yellow-400/80">PRIVATE KEY NEVER LEAVES YOUR BROWSER. USE A DEDICATED MINT WALLET ONLY.</p>
          </div>

          <div className="card-flat p-4 mb-3">
            <label className="block font-mono text-xs text-ng-muted tracking-widest mb-2">// PRIVATE_KEY (0x...)</label>
            <input type="password" value={privKey} onChange={e => setPrivKey(e.target.value)}
              placeholder="0x..." disabled={running}
              className="w-full bg-ng-bg border px-3 py-2 font-mono text-xs text-ng placeholder-ng-muted focus:outline-none focus:border-ng-green disabled:opacity-40"
              style={{ borderColor: 'var(--border)' }} />
          </div>

          <div className="card-flat p-4 mb-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-xs text-ng-muted tracking-widest mb-2">TOTAL_TX</label>
                <input type="number" value={totalTx} onChange={e => setTotalTx(parseInt(e.target.value))}
                  min={1} disabled={running}
                  className="w-full bg-ng-bg border px-3 py-2 font-mono text-xs text-ng focus:outline-none focus:border-ng-green disabled:opacity-40"
                  style={{ borderColor: 'var(--border)' }} />
              </div>
              <div>
                <label className="block font-mono text-xs text-ng-muted tracking-widest mb-2">DELAY_MS</label>
                <input type="number" value={delay} onChange={e => setDelay(parseInt(e.target.value))}
                  min={100} disabled={running}
                  className="w-full bg-ng-bg border px-3 py-2 font-mono text-xs text-ng focus:outline-none focus:border-ng-green disabled:opacity-40"
                  style={{ borderColor: 'var(--border)' }} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label: 'SENT', val: sent, color: 'text-ng-green', icon: <Clock size={11}/> },
              { label: 'OK',   val: ok,   color: 'text-green-400', icon: <CheckCircle2 size={11}/> },
              { label: 'FAIL', val: err,  color: 'text-ng-red',   icon: <XCircle size={11}/> },
            ].map(({ label, val, color, icon }) => (
              <div key={label} className="card-flat p-3">
                <div className={`flex items-center gap-1 ${color} mb-1`}>{icon}<span className="font-mono text-xs text-ng-muted">{label}</span></div>
                <div className={`font-display text-2xl ${color}`}>{val}</div>
              </div>
            ))}
          </div>

          <div className="mb-4">
            <div className="h-px bg-ng-surface mb-1">
              <div className="h-full bg-ng-green transition-all" style={{ width: `${progress}%`, boxShadow: '0 0 6px #00ff88' }} />
            </div>
            <div className="flex justify-between font-mono text-xs text-ng-muted">
              <span>{sent} / {totalTx}</span><span>{progress}%</span>
            </div>
          </div>

          <div ref={logRef} className="h-52 overflow-y-auto bg-ng-bg border p-3 font-mono text-xs mb-4"
               style={{ borderColor: 'var(--border)', fontFamily: "'DM Mono', monospace" }}>
            <div className="text-ng-muted mb-2">NeonGrid Auto-Mint Terminal v1.0 // Base Network</div>
            <div className="text-ng-muted mb-2 border-b pb-2" style={{ borderColor: 'var(--border)' }}>{'>'} Awaiting input...</div>
            {logs.map((l, i) => (
              <div key={i} className={l.type === 'ok' ? 'text-green-400' : l.type === 'err' ? 'text-ng-red' : 'text-ng-muted'}>
                <span className="text-ng-muted/40">[{l.time}]</span> {l.msg}
              </div>
            ))}
            {running && <div className="text-ng-green animate-pulse mt-1">▋</div>}
          </div>

          {!running ? (
            <button onClick={start} className="btn-primary w-full py-4 flex items-center justify-center gap-2">
              <Play size={14} /><span>START AUTO MINT</span>
            </button>
          ) : (
            <button onClick={() => { stopFlag.current = true; }}
              className="btn-red w-full py-4 flex items-center justify-center gap-2 text-xs">
              <Square size={12} fill="currentColor" /> TERMINATE
            </button>
          )}
        </main>
      </div>
    </>
  );
}
