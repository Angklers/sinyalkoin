/**
 * Demo CLI SinyalKoin — simulasi percakapan tanpa token Telegram.
 *
 * Menjalankan handler bot yang sama dengan bot Telegram asli, melawan
 * Keyless API CoinMarketCap yang LIVE. Tidak ada data mock di sini.
 * Transkrip ditulis ke out/local-demo.log dan dicetak ke console.
 *
 * Jalankan: npm run demo
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CmcClient } from './cmc.js';
import { AlertStore } from './alerts.js';
import { createHandlers, checkAlertsOnce } from './bot.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'out', 'local-demo.log');

const lines = [];
const log = (s = '') => { lines.push(s); console.log(s); };

const cmc = new CmcClient();
const store = new AlertStore(join(__dirname, '..', 'out', 'demo-alerts.json'));
const h = createHandlers({ cmc, store });
const CHAT = { chatId: 'demo' };

const say = async (userMsg, fn) => {
  log(`\n👤 ${userMsg}`);
  try {
    const reply = await fn();
    for (const line of String(reply).split('\n')) log(`🤖 ${line}`);
  } catch (err) {
    log(`🤖 ⚠️ ${err.message}`);
  }
};

async function main() {
  log('=== Demo SinyalKoin (API CoinMarketCap LIVE, Keyless, tanpa token Telegram) ===');
  log(`Mode CMC: ${cmc.mode} | Waktu: ${new Date().toISOString()}`);

  await say('/start', () => h.start());
  await say('/harga BTC', () => h.harga(['BTC']));
  await say('/top', () => h.top());
  await say('/feargreed', () => h.feargreed());
  await say('/alert BTC 5', () => h.alert(['BTC', '5'], CHAT));
  await say('/alerts', () => h.alerts([], CHAT));
  await say('/konversi 0.01 BTC IDR', () => h.konversi(['0.01', 'BTC', 'IDR']));

  // Satu putaran pengecekan alert (seperti scheduler 60 detik di bot asli).
  log('\n--- Pengecekan alert terjadwal (1 putaran) ---');
  const fakeBot = { api: { sendMessage: async (chatId, text) => { for (const line of String(text).split('\n')) log(`📩 [kirim ke ${chatId}] ${line}`); } } };
  const triggered = await checkAlertsOnce(fakeBot, cmc, store);
  if (triggered.length === 0) {
    log('Tidak ada alert yang terpicu (harga belum bergerak 5% dari harga dasar).');
  }

  await say('/hapusalert 1', () => h.hapusalert(['1'], CHAT));
  await say('/bantuan', () => h.bantuan());

  log('\n=== Demo selesai ===');

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, lines.join('\n') + '\n');
  console.log(`\nTranskrip tersimpan di ${OUT}`);
}

main().catch((err) => {
  console.error('Demo gagal:', err);
  process.exit(1);
});
