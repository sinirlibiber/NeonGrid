/**
 * NeonGrid — Multi-Wallet Auto-Mint (Base Network)
 * ══════════════════════════════════════════════════
 * Master wallet → generates sub-wallets → funds them
 * → all mint in parallel → repeat until balance gone
 *
 * Setup:
 *   npm install ethers
 *
 * Run:
 *   PRIVATE_KEY="0x..." node auto-mint.js
 */

const { ethers } = require('ethers');

// ── CONFIG ────────────────────────────────────────
const CONFIG = {
  contractAddress: '0x356F95593A1dD9d28B6d93Ce2589c99009f51495',
  rpcUrl:          process.env.RPC_URL || 'https://mainnet.base.org',

  ethPerWallet:    '0.0005',  // Her alt cüzdana gönderilecek ETH
  mintsPerWallet:  20,         // Her alt cüzdan kaç mint atacak
  parallelWorkers: 5,          // Aynı anda kaç cüzdan çalışacak

  gasLimitMint:    150_000,
  gasLimitFund:    21_000,

  delayBetweenMints:    300,
  delayFundingConfirm:  5_000,
  retryDelay:           3_000,
  maxRetries:           3,
};

const ABI = [
  'function mint(address to) external returns (uint256)',
  'function totalSupply() external view returns (uint256)',
  'function mintPaused() external view returns (bool)',
  'function remaining() external view returns (uint256)',
];

const sleep   = ms => new Promise(r => setTimeout(r, ms));
const fmt     = ms => { const s=Math.floor(ms/1000),m=Math.floor(s/60),h=Math.floor(m/60); return h>0?`${h}h${m%60}m`:m>0?`${m}m${s%60}s`:`${s}s`; };

const GAS_PER_MINT = 0.000002;
const COST_PER_WALLET = parseFloat(CONFIG.ethPerWallet) + GAS_PER_MINT * CONFIG.mintsPerWallet;

async function mintOne(contract, wallet, nonce) {
  for (let t = 0; t <= CONFIG.maxRetries; t++) {
    try {
      const tx = await contract.mint(wallet.address, { nonce, gasLimit: CONFIG.gasLimitMint });
      return { ok: true, hash: tx.hash };
    } catch (e) {
      if (t < CONFIG.maxRetries) { await sleep(CONFIG.retryDelay); continue; }
      return { ok: false, error: e?.reason || e?.message?.slice(0, 60) };
    }
  }
}

async function runWorker(id, wallet, provider, stats) {
  const contract = new ethers.Contract(CONFIG.contractAddress, ABI, wallet);
  let nonce = await provider.getTransactionCount(wallet.address, 'pending');
  let ok = 0, fail = 0;

  for (let i = 0; i < CONFIG.mintsPerWallet; i++) {
    const r = await mintOne(contract, wallet, nonce + i);
    if (r.ok) { ok++; stats.minted++; }
    else       { fail++; stats.failed++; }
    if (i < CONFIG.mintsPerWallet - 1) await sleep(CONFIG.delayBetweenMints);
  }
  console.log(`  [W${id}] ${wallet.address.slice(0,14)}... → ✅${ok} ❌${fail}`);
}

async function main() {
  console.log('\n' + '═'.repeat(54));
  console.log('  ⚡  NeonGrid — Multi-Wallet Auto-Mint (Base)');
  console.log('═'.repeat(54));

  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) { console.error('❌ PRIVATE_KEY env variable required'); process.exit(1); }

  const provider     = new ethers.JsonRpcProvider(CONFIG.rpcUrl);
  const masterWallet = new ethers.Wallet(privateKey, provider);

  console.log(`\n📍 Master  : ${masterWallet.address}`);
  console.log(`👥 Workers : ${CONFIG.parallelWorkers}`);
  console.log(`🎯 Mints   : ${CONFIG.mintsPerWallet}/wallet`);
  console.log(`💸 Cost    : ~${COST_PER_WALLET.toFixed(5)} ETH/wallet`);
  console.log(`📄 Contract: ${CONFIG.contractAddress}`);

  const stats = { minted: 0, failed: 0, wallets: 0, rounds: 0, start: Date.now() };
  let round = 0;

  while (true) {
    round++;
    const bal    = await provider.getBalance(masterWallet.address);
    const balEth = parseFloat(ethers.formatEther(bal));
    const affordable   = Math.floor(balEth / COST_PER_WALLET);
    const active       = Math.min(CONFIG.parallelWorkers, affordable);

    console.log(`\n${'─'.repeat(54)}`);
    console.log(`  ROUND #${round} | BAL: ${balEth.toFixed(6)} ETH | WORKERS: ${active}`);
    console.log(`${'─'.repeat(54)}`);

    if (active === 0) { console.log('\n⛔ Balance depleted. Done.'); break; }

    // Generate sub-wallets
    const batch = Array.from({ length: active }, () => ethers.Wallet.createRandom().connect(provider));

    // Fund wallets
    console.log(`\n  📤 Funding ${active} wallets...`);
    const fundAmount = ethers.parseEther(CONFIG.ethPerWallet);
    const funded = [];
    let masterNonce = await provider.getTransactionCount(masterWallet.address, 'pending');

    for (let i = 0; i < batch.length; i++) {
      try {
        const tx = await masterWallet.sendTransaction({
          to: batch[i].address, value: fundAmount,
          nonce: masterNonce++, gasLimit: CONFIG.gasLimitFund,
        });
        funded.push(batch[i]);
        stats.wallets++;
        console.log(`  ✅ ${batch[i].address.slice(0,16)}... tx:${tx.hash.slice(0,12)}...`);
      } catch (e) {
        console.log(`  ❌ ${e?.reason || e?.message?.slice(0,40)}`);
      }
      await sleep(200);
    }

    if (funded.length === 0) { await sleep(10_000); continue; }

    console.log(`\n  ⏳ Waiting ${CONFIG.delayFundingConfirm/1000}s...`);
    await sleep(CONFIG.delayFundingConfirm);

    console.log(`\n  🔥 Launching ${funded.length} parallel workers...\n`);
    await Promise.all(funded.map((w, i) => runWorker(i + 1, w, provider, stats)));
    stats.rounds++;

    const elapsed = Date.now() - stats.start;
    console.log(`\n  📊 ${stats.minted} minted | ${stats.failed} failed | ${fmt(elapsed)} | ${(stats.minted/(elapsed/1000)).toFixed(2)} tx/s`);
  }

  const total = Date.now() - stats.start;
  console.log('\n' + '═'.repeat(54));
  console.log('  📊  FINAL');
  console.log('═'.repeat(54));
  console.log(`  ✅ Minted  : ${stats.minted}`);
  console.log(`  ❌ Failed  : ${stats.failed}`);
  console.log(`  👛 Wallets : ${stats.wallets}`);
  console.log(`  🔄 Rounds  : ${stats.rounds}`);
  console.log(`  ⏱  Time    : ${fmt(total)}`);
  console.log(`  📈 Speed   : ${(stats.minted/(total/1000)).toFixed(2)} tx/s`);
  console.log('═'.repeat(54) + '\n');
}

main().catch(e => { console.error('💥', e); process.exit(1); });
