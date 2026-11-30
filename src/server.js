/**
 * Server web SinyalKoin — landing page + health check + webhook Telegram.
 *
 * - GET  /        : landing page (top 10 live dari CMC, deskripsi bot, endpoint yang dipakai)
 * - GET  /health  : { ok: true, mode, time }
 * - POST /webhook : handler webhook grammy (bila WEBHOOK_URL diset)
 *
 * Tanpa TELEGRAM_BOT_TOKEN, server tetap jalan (landing page saja) dan
 * menulis peringatan di log — berguna untuk demo/penjurian.
 */

import express from 'express';
import { webhookCallback } from 'grammy';
import { CmcClient } from './cmc.js';
import { AlertStore } from './alerts.js';
import { createBot } from './bot.js';
import { formatIdr, formatChange } from './format.js';

const PORT = Number(process.env.PORT || 3000);
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const WEBHOOK_URL = process.env.WEBHOOK_URL || '';

const cmc = new CmcClient();
const store = new AlertStore();
const { bot, stop } = createBot({ token: TOKEN || null, cmc, store });

export function createApp({ cmcClient = cmc } = {}) {
  const app = express();
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ ok: true, mode: cmcClient.mode, bot: bot ? 'aktif' : 'nonaktif (tanpa token)', time: new Date().toISOString() });
  });

  app.get('/', async (req, res) => {
    try {
      let rows = '';
      let note = '';
      try {
        const top = await cmcClient.listingsLatest({ convert: 'IDR', limit: 10 });
        rows = top.map((c) => `
        <tr>
          <td>${c.rank ?? '—'}</td>
          <td><strong>${c.name}</strong> (${c.symbol})</td>
          <td>${formatIdr(c.priceIdr ?? c.price)}</td>
          <td>${formatChange(c.change24h)}</td>
          <td>${formatIdr(c.marketCapIdr ?? c.marketCap)}</td>
        </tr>`).join('');
      } catch (err) {
        note = `<p class="err">⚠️ Data harga belum bisa dimuat: ${err.message}</p>`;
      }

      res.send(`<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SinyalKoin — Bot Alert Kripto (IDR)</title>
<style>
  body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;color:#1a1a1a}
  h1{font-size:1.6rem} table{width:100%;border-collapse:collapse;margin:1rem 0}
  th,td{border-bottom:1px solid #ddd;padding:.45rem .3rem;text-align:left}
  code{background:#f2f2f2;padding:.1rem .35rem;border-radius:4px}
  .err{color:#b00020}
</style>
</head>
<body>
<h1>🪙 SinyalKoin</h1>
<p>Bot Telegram alert harga kripto <strong>berbahasa Indonesia</strong>, semua harga dalam
<strong>Rupiah (IDR)</strong>. Data live dari CoinMarketCap API — tanpa data mock.</p>
<h2>Perintah bot</h2>
<ul>
  <li><code>/harga BTC</code> — harga koin dalam IDR</li>
  <li><code>/top</code> — top 10 kripto berdasarkan market cap</li>
  <li><code>/feargreed</code> — indeks Fear &amp; Greed</li>
  <li><code>/alert BTC 5</code> — beri tahu saya kalau BTC bergerak 5%</li>
  <li><code>/alerts</code> — daftar alert aktif</li>
  <li><code>/konversi 0.01 BTC IDR</code> — konversi harga</li>
</ul>
<h2>Top 10 saat ini (IDR, live)</h2>
${note}
<table>
  <thead><tr><th>#</th><th>Koin</th><th>Harga (IDR)</th><th>24 jam</th><th>Market Cap</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<h2>Endpoint CoinMarketCap yang dipakai</h2>
<ul>
  <li><code>/v3/cryptocurrency/listings/latest</code> — top coin &amp; <code>/top</code></li>
  <li><code>/v3/cryptocurrency/quotes/latest</code> — <code>/harga</code> &amp; pengecekan alert</li>
  <li><code>/v3/fear-and-greed/latest</code> — <code>/feargreed</code></li>
  <li><code>/v2/tools/price-conversion</code> — <code>/konversi</code> &amp; harga USD pendamping</li>
</ul>
<p>Proyek untuk <strong>Build with CMC: API Hackathon</strong> (track Markets &amp; Trading Tools).
Lihat <a href="https://github.com/Angklers">repo GitHub</a> untuk kode sumber.</p>
</body>
</html>`);
    } catch (err) {
      // Jaring pengaman terakhir: halaman / tidak boleh mematikan function —
      // kirim halaman minimal daripada membiarkan error lolos ke runtime.
      console.error('[server] / gagal total:', err);
      if (!res.headersSent) {
        res.status(200).send(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>SinyalKoin</title></head>
<body><h1>🪙 SinyalKoin</h1>
<p>Bot Telegram alert harga kripto berbahasa Indonesia, semua harga dalam Rupiah (IDR).</p>
<p>⚠️ Data harga belum bisa dimuat saat ini. Coba lagi sebentar lagi.</p>
<p>Bot: <a href="https://t.me/SinyalKoinBot">@SinyalKoinBot</a></p>
</body></html>`);
      }
    }
  });

  if (bot && WEBHOOK_URL) {
    app.post('/webhook', webhookCallback(bot, 'express'));
  }

  return app;
}

// Satu instance aplikasi bersama, sekaligus default export.
// Penting untuk Vercel: runtime Vercel (preset Express + package.json "main"
// menunjuk ke file ini) memuat src/server.js sebagai entrypoint function dan
// menuntut default export berupa function/server — tanpa ini, setiap invokasi
// gagal dengan "Invalid export found in module .../src/server.js" dan proses
// Node.js keluar (exit 1). api/index.js memakai instance yang sama.
const app = createApp();
export default app;

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => {
    console.log(`[server] SinyalKoin jalan di http://localhost:${PORT} (mode CMC: ${cmc.mode})`);
    if (!TOKEN) console.warn('[server] TELEGRAM_BOT_TOKEN tidak diset — bot nonaktif, landing page tetap jalan.');
    if (TOKEN && !WEBHOOK_URL) console.log('[server] Mode long polling — jalankan bot.start() terpisah atau set WEBHOOK_URL.');
    if (bot && !WEBHOOK_URL) bot.start().catch((e) => console.error('[bot] gagal start:', e.message));
    if (bot && WEBHOOK_URL) console.log(`[server] Webhook aktif di ${WEBHOOK_URL}/webhook — set webhook Telegram ke URL itu.`);
  });

  const shutdown = () => { stop(); process.exit(0); };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
