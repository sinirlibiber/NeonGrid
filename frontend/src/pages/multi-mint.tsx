import Head from 'next/head';
import Navbar from '@/components/Navbar';
import { useState, useRef } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, NEONGRID_ABI, BASE_RPC } from '@/hooks/useWallet';
import { Zap, Wallet, Play, Square, AlertTriangle, CheckCircle2, XCircle, Info } from 'lucide-react';

interface Log   { time: string; msg: string; type: 'ok' | 'err' | 'info'; }
interface Stats { minted: number; failed: number; wallets: number; rounds: number; }

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export default function MultiMint() {
  const [privKey, setPrivKey]               = useState('');
  const [ethPerWallet, setEthPerWallet]     = useState(0.0005);
  const [mintsPerWallet, setMintsPerWallet] = useState(20);
  const [parallelWorkers, setParallelWorkers] = useState(5);
  const [running, setRunning]               = useState(false);
  const [logs, setLogs]                     = useState<Log[]>([]);
  const [stats, setStats]                   = useState<Stats>({ minted: 0, failed: 0, wallets: 0, rounds: 0 });
  const [balance, setBalance]               = useState<number | null>(null);
  const [phase, setPhase]                   = useState<'idle'|'funding'|'minting'|'done'>('idle');
  const [round, setRound]                   = useState(0);
  const stopFlag = useRef(false);
  const statsRef = useRef<Stats>({ minted: 0, failed: 0, wallets: 0, rounds: 0 });
  const logRef   = useRef<HTMLDivElement>(null);

  const addLog = (msg: string, type: Log['type'] = 'info') => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { time, msg, type }].slice(-500));
    setTimeout(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, 10);
  };

  const GAS_PER_MINT    = 0.000002;
  const costPerWallet   = ethPerWallet + GAS_PER_MINT * mintsPerWallet;
  const estimatedMints  = balance ? Math.floor(balance / costPerWallet) * mintsPerWallet : 0;

  const startMultiMint = async () => {
    if (running || !privKey.trim()) { addLog('ERROR: Private key required', 'err'); return; }
    stopFlag.current = false;
    setRunning(true); setLogs([]);
    statsRef.current = { minted: 0, failed: 0, wallets: 0, rounds: 0 };
    setStats({ ...statsRef.current }); setPhase('idle'); setRound(0);

    const provider = new ethers.JsonRpcProvider(BASE_RPC);
    let masterWallet: ethers.Wallet;

    try {
      const key = privKey.startsWith('0x') ? privKey : `0x${privKey}`;
      masterWallet = new ethers.Wallet(key, provider);
      addLog(`MASTER: ${masterWallet.address}`, 'ok');
    } catch {
      addLog('ERR: Invalid private key', 'err');
      setRunning(false); return;
    }

    const fundAmount = ethers.parseEther(ethPerWallet.toFixed(18));
    let roundNum = 0;

    while (!stopFlag.current) {
      roundNum++;
      setRound(roundNum);

      const bal    = await provider.getBalance(masterWallet.address);
      const balEth = parseFloat(ethers.formatEther(bal));
      setBalance(balEth);
      addLog(`\n=== ROUND_${roundNum} | BAL: ${balEth.toFixed(6)} ETH ===`, 'info');

      if (balEth < costPerWallet) { addLog('BALANCE_DEPLETED — done', 'info'); break; }

      const affordable    = Math.floor(balEth / costPerWallet);
      const activeWorkers = Math.min(parallelWorkers, affordable);
      if (activeWorkers === 0) { addLog('BALANCE_DEPLETED', 'info'); break; }

      // Generate sub-wallets as plain Wallet instances
      const batch: ethers.Wallet[] = Array.from({ length: activeWorkers }, () => {
        const w = ethers.Wallet.createRandom();
        return new ethers.Wallet(w.privateKey, provider);
      });

      setPhase('funding');
      addLog(`FUNDING ${activeWorkers} wallets...`, 'info');
      let masterNonce = await provider.getTransactionCount(masterWallet.address, 'pending');
      const funded: ethers.Wallet[] = [];

      for (let i = 0; i < batch.length; i++) {
        if (stopFlag.current) break;
        try {
          const tx = await masterWallet.sendTransaction({
            to: batch[i].address,
            value: fundAmount,
            nonce: masterNonce++,
            gasLimit: 21000,
          });
          funded.push(batch[i]);
          statsRef.current.wallets++;
          addLog(`FUNDED #${i+1}: ${batch[i].address.slice(0,14)}... tx:${tx.hash.slice(0,12)}...`, 'ok');
        } catch (e: any) {
          addLog(`FUND_FAIL #${i+1}: ${e?.reason || e?.message?.slice(0,40)}`, 'err');
        }
        await sleep(200);
      }

      if (funded.length === 0) { await sleep(5000); continue; }

      addLog('Waiting 5s for funding confirmation...', 'info');
      await sleep(5000);

      setPhase('minting');
      addLog(`LAUNCHING ${funded.length} parallel workers...`, 'info');

      await Promise.all(funded.map(async (wallet, idx) => {
        const contract = new ethers.Contract(CONTRACT_ADDRESS, NEONGRID_ABI, wallet);
        let nonce = await provider.getTransactionCount(wallet.address, 'pending');
        let ok = 0, fail = 0;

        for (let i = 0; i < mintsPerWallet; i++) {
          if (stopFlag.current) break;
          try {
            const tx = await (contract.mint as any)(wallet.address, { nonce: nonce + i, gasLimit: 150000 });
            ok++; statsRef.current.minted++;
            addLog(`[W${idx+1}] TX_${i+1} OK · ${tx.hash.slice(0,14)}...`, 'ok');
          } catch (e: any) {
            fail++; statsRef.current.failed++;
            addLog(`[W${idx+1}] TX_${i+1} FAIL · ${e?.reason || e?.message?.slice(0,40)}`, 'err');
          }
          setStats({ ...statsRef.current });
          if (i < mintsPerWallet - 1) await sleep(300);
        }
        addLog(`[W${idx+1}] DONE → OK:${ok} FAIL:${fail}`, ok > 0 ? 'ok' : 'err');
      }));

      statsRef.current.rounds++;
      setStats({ ...statsRef.current });
      if (stopFlag.current) break;
    }

    setPhase('done'); setRunning(false);
    addLog(`\n=== COMPLETE | MINTED:${statsRef.current.minted} | WALLETS:${statsRef.current.wallets} ===`, 'ok');
  };

  return (
    <>
      <Head><title>Multi Mint — NeonGrid</title></Head>
      <div className="min-h-screen bg-ng-bg grid-bg">
        <Navbar />
        <main className="pt-28 pb-16 px-4 max-w-2xl mx-auto">
          <div className="mb-8 flex items-start gap-4">
            <div className="w-12 h-12 border border-ng-red/40 flex items-center justify-center shrink-0">
              <Zap size={20} className="text-ng-red" />
            </div>
            <div>
              <p className="font-mono text-xs text-ng-muted mb-1">// multi_wallet_mint_base.js</p>
              <h1 className="font-display text-3xl text-ng">MULTI <span className="text-ng-red">MINT</span></h1>
              <p className="font-mono text-xs text-ng-muted mt-1">MASTER → GENERATE WALLETS → FUND → PARALLEL MINT</p>
            </div>
          </div>

          <div className="flex gap-2 p-3 mb-5 border border-yellow-500/20 bg-yellow-500/5">
            <AlertTriangle size={13} className="text-yellow-400 shrink-0 mt-0.5" />
            <p className="font-mono text-xs text-yellow-400/80">PRIVATE KEY PROCESSED LOCALLY. USE DEDICATED WALLET WITH ENOUGH ETH.</p>
          </div>

          <div className="card-flat p-4 mb-3">
            <label className="font-mono text-xs text-ng-muted tracking-widest mb-2 flex items-center gap-1.5">
              <Wallet size={11}/> // MASTER_WALLET PRIVATE KEY
            </label>
            <input type="password" value={privKey} onChange={e => setPrivKey(e.target.value)}
              placeholder="0x..." disabled={running}
              className="w-full bg-ng-bg border px-3 py-2 font-mono text-xs text-ng placeholder-ng-muted focus:outline-none focus:border-ng-green disabled:opacity-40 mt-2"
              style={{ borderColor: 'var(--border)' }} />
          </div>

          <div className="card-flat p-4 mb-4">
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'ETH_PER_WALLET',   val: ethPerWallet,     set: (v: string) => setEthPerWallet(parseFloat(v)),    step: '0.0001', min: '0.0001' },
                { label: 'MINTS_PER_WALLET', val: mintsPerWallet,   set: (v: string) => setMintsPerWallet(parseInt(v)),    step: '1',      min: '1' },
                { label: 'PARALLEL_WORKERS', val: parallelWorkers,  set: (v: string) => setParallelWorkers(parseInt(v)),   step: '1',      min: '1' },
              ].map(({ label, val, set, step, min }) => (
                <div key={label}>
                  <label className="block font-mono text-xs text-ng-muted tracking-wider mb-2">{label}</label>
                  <input type="number" value={val} onChange={e => set(e.target.value)}
                    step={step} min={min} disabled={running}
                    className="w-full bg-ng-bg border px-3 py-2 font-mono text-xs text-ng focus:outline-none focus:border-ng-green disabled:opacity-40"
                    style={{ borderColor: 'var(--border)' }} />
                </div>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t flex justify-between font-mono text-xs text-ng-muted" style={{ borderColor: 'var(--border)' }}>
              <span><Info size={10} className="inline mr-1"/>COST/WALLET: <span className="text-ng-green">{costPerWallet.toFixed(5)} ETH</span></span>
              {balance !== null && <span>EST MINTS: <span className="text-ng-red font-bold">{estimatedMints.toLocaleString()}</span></span>}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 mb-3">
            {[
              { label: 'MINTED',  val: stats.minted,  color: 'text-green-400', icon: <CheckCircle2 size={11}/> },
              { label: 'FAILED',  val: stats.failed,  color: 'text-ng-red',    icon: <XCircle size={11}/> },
              { label: 'WALLETS', val: stats.wallets, color: 'text-ng-green',  icon: <Wallet size={11}/> },
              { label: 'ROUNDS',  val: round,         color: 'text-ng-red',    icon: <Zap size={11}/> },
            ].map(({ label, val, color, icon }) => (
              <div key={label} className="card-flat p-3">
                <div className={`flex items-center gap-1 ${color} mb-1`}>{icon}<span className="font-mono text-xs text-ng-muted">{label}</span></div>
                <div className={`font-display text-xl ${color}`}>{val}</div>
              </div>
            ))}
          </div>

          {running && (
            <div className="mb-3 p-3 border flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
              <div className="w-2 h-2 bg-ng-green animate-pulse" />
              <span className="font-mono text-xs text-ng-muted">
                {phase === 'funding' && `FUNDING WALLETS (ROUND ${round})`}
                {phase === 'minting' && `ROUND_${round} — PARALLEL MINT ACTIVE`}
              </span>
              {balance !== null && <span className="ml-auto font-mono text-xs text-ng-muted">BAL: {balance.toFixed(5)} ETH</span>}
            </div>
          )}

          <div ref={logRef} className="h-56 overflow-y-auto bg-ng-bg border p-3 font-mono text-xs mb-4"
               style={{ borderColor: 'var(--border)', fontFamily: "'DM Mono', monospace" }}>
            <div className="text-ng-muted mb-1">NeonGrid Multi-Wallet Mint v1.0 // Base Network</div>
            <div className="text-ng-muted mb-2 border-b pb-2" style={{ borderColor: 'var(--border)' }}>
              {'>'} {parallelWorkers} workers x {mintsPerWallet} mints = {parallelWorkers * mintsPerWallet} tx/round
            </div>
            {logs.length === 0 && <div className="text-ng-muted">{'>'} Awaiting start...</div>}
            {logs.map((l, i) => (
              <div key={i} className={l.type === 'ok' ? 'text-green-400' : l.type === 'err' ? 'text-ng-red' : 'text-ng-muted'}>
                <span className="text-ng-muted/40">[{l.time}]</span> {l.msg}
              </div>
            ))}
            {running && <div className="text-ng-green animate-pulse mt-1">&#9607;</div>}
          </div>

          {!running ? (
            <button onClick={startMultiMint} className="btn-red w-full py-5 flex items-center justify-center gap-2 font-display tracking-widest text-sm">
              <Zap size={16}/> START MULTI-WALLET MINT
            </button>
          ) : (
            <button onClick={() => { stopFlag.current = true; }}
              className="w-full py-5 border border-ng-red/50 text-ng-red font-mono text-xs tracking-widest hover:bg-ng-red/10 transition-all flex items-center justify-center gap-2">
              <Square size={12} fill="currentColor"/> TERMINATE ALL WORKERS
            </button>
          )}

          {phase === 'done' && (
            <div className="mt-3 p-3 border border-ng-green/20 bg-ng-green/5 text-ng-green font-mono text-xs text-center tracking-widest">
              COMPLETE · {stats.minted} MINTED · {stats.wallets} WALLETS
            </div>
          )}
        </main>
      </div>
    </>
  );
}
