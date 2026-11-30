# SinyalKoin — DESIGN

## Ringkasan

Bot Telegram alert harga kripto berbahasa Indonesia, harga dalam IDR, data live dari
CoinMarketCap API. Track: Markets & Trading Tools (Build with CMC).
Stack: Node.js 24, JavaScript ESM, grammy (Telegram), Express (landing page + webhook).
Tidak ada database — alert disimpan di file JSON lokal.

## Arsitektur

```
Telegram ──(long polling / webhook)──> src/bot.js ──> src/cmc.js ──> CoinMarketCap API
                                        │   ▲                    (Keyless / Pro)
                                        │   │ checkAlertsOnce tiap 60 detik
                                        ▼   │
                                     src/alerts.js (data/alerts.json)
                                        │
User ──(browser)──> src/server.js ──> landing page (top 10 live) + /health
```

- `src/cmc.js` — satu-satunya tempat yang bicara ke CMC. Menangani base URL
  (Keyless vs Pro), retry, cache, fallback, dan normalisasi respons.
- `src/format.js` — semua teks Indonesia + format Rupiah. Tidak ada logika API.
- `src/alerts.js` — store JSON + fungsi murni `checkAlert` / `movePercent`.
- `src/bot.js` — handler perintah diekspor sebagai fungsi (`createHandlers`)
  agar demo CLI dan unit test bisa memakainya tanpa token Telegram.
- `src/server.js` — Express. Tanpa token bot pun landing page tetap jalan.

## Model alert

- **One-shot**: alert terpicu sekali, lalu dihapus. Pengguna pasang ulang bila mau.
- Pemicu: `|hargaSekarang - hargaDasar| / hargaDasar * 100 >= persen`
  (naik ATAU turun — alert 5% terpicu di kedua arah).
- Harga dasar = harga saat `/alert` dikirim (diambil live dari CMC).
- Pengecekan: `setInterval` 60 detik, simbol dikelompokkan agar satu panggilan
  `quotesLatest` melayani semua alert dengan simbol yang sama.
- Penyimpanan: `data/alerts.json` (di-gitignore). Format per alert:
  `{ id, chatId, symbol, percent, basePriceIdr, createdAt }`.

## Caching

- `listings` / `quotes`: 60 detik di memori (Keyless rate-limited; harga juga
  hanya diperbarui tiap 15 detik oleh CMC).
- `fearGreed`: 5 menit (indeks ini diperbarui jauh lebih jarang).

## Keyless vs Pro key

| | Keyless (tanpa key) | Pro (dengan `CMC_API_KEY`) |
|---|---|---|
| Base | `pro-api.coinmarketcap.com/public-api` | `pro-api.coinmarketcap.com` |
| Auth | tanpa header | `X-CMC_PRO_API_KEY` |
| Endpoint | 35 (18 Standard + 17 DEX) | 60+ (Basic gratis) |
| Batas | rate-limited (tidak dipublikasikan) | 15.000 credits/bulan, 50 req/menit |

Perpindahan hanya ganti base + header; format respons JSON sama. Saat daftar
hackathon, peserta mendapat upgrade tier Startup gratis (dipakai bila perlu
endpoint di luar Basic, mis. OHLCV atau WebSocket — saat ini tidak dipakai).

## Temuan live saat build (30 Nov 2026)

1. **Endpoint quotes Keyless tidak stabil**: `/v3/cryptocurrency/quotes/latest`
   mengembalikan 500 `INTERNAL_SERVER_ERROR` secara acak (~2 dari 3 panggilan
   di satu pengujian). Mitigasi: retry 3x dengan backoff, lalu fallback ke
   `listings/latest` (limit 200) dan saring simbol di memori — kolom datanya
   identik. Sudah diuji unit test.
2. **Satu convert per panggilan**: Keyless menolak `convert=IDR,USD`.
   Semua harga diminta dalam IDR; harga USD pendamping diambil terpisah lewat
   `/v2/tools/price-conversion` (best-effort, gagal pun balasan tetap terkirim).
3. **Simbol ambigu — bug yang sempat lolos**: `symbol=BTC` di endpoint
   quotes/conversion mengembalikan BANYAK koin ("Bitcoin", "Bitcoin Base",
   "Bitcoin Second Chance", ...). Versi pertama mengambil entri terakhir
   dengan simbol yang sama dan sempat memicu alert palsu "BTC turun 100%"
   karena harga token sampah Rp0,04. Perbaikan:
   - `quotesLatest`/`listingsLatest`: dedupe per simbol, simpan yang market
     cap-nya terbesar (`dedupeBySymbol`).
   - `priceConversion`: selesaikan dulu id koin kanonis lewat listings, lalu
     panggil endpoint dengan `id`, bukan `symbol`.
   - Dua regression test mengunci perilaku ini.
4. **Bentuk `quote` berbeda antar versi**: v3 mengembalikan `quote` sebagai
   ARRAY `[{symbol:'IDR', ...}]`, v2 sebagai OBJECT `{IDR: {...}}`.
   `pickQuote()` menangani keduanya.
5. **Format Rupiah**: `Intl.NumberFormat('id-ID')` menyisipkan spasi
   non-breaking ("Rp 1.500.000") di ICU tertentu — dihapus agar konsisten
   ("Rp1.500.000").

## Deployment plan (tahap 2)

- Hosting: Vercel (sudah dipakai untuk Kambet Store) — serverless function
  untuk Express + webhook Telegram. Alternatif: Railway/VPS bila perlu
  scheduler 60 detik yang selalu hidup (Vercel serverless tidak menjamin
  interval; opsi: cron Vercel tiap menit yang memanggil endpoint `/check`
  internal, atau pindah scheduler ke worker terpisah).
- Token bot: buat via @BotFather, simpan sebagai env (bukan di repo).
- Setelah deploy: daftarkan webhook Telegram sekali, lalu submit ke DoraHacks
  (repo publik + URL demo live + video demo + posting X #BuildwithCMC).
  Deadline 10 Des 2026 07.00 WIB.

## Batasan yang diketahui

- Keyless rate limit tidak dipublikasikan; bila 429, bot membalas
  "API lagi sibuk, coba lagi" dan scheduler melewati putaran itu.
- Endpoint di luar Basic (OHLCV, trending, gainers/losers, market pairs,
  WebSocket) tidak dipakai — bila dibutuhkan, perlu tier Startup (gratis
  selama hackathon setelah registrasi).
- Alert tersimpan di file lokal: bila server restart di hosting serverless,
  alert hilang. Tahap 2: pindahkan ke KV/Redis bila deploy ke Vercel.
- Tidak ada autentikasi pengguna: siapa pun yang chat bot bisa memakai
  perintah. Rate limit per chat belum ada (di luar scope prototipe).
