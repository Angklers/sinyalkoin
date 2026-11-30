# 🪙 SinyalKoin

Bot Telegram alert harga kripto **berbahasa Indonesia**, semua harga dalam **Rupiah (IDR)**.
Data live dari CoinMarketCap API — tanpa data mock di jalur mana pun.

Dibangun untuk **Build with CMC: API Hackathon** (track **Markets & Trading Tools**).
Deadline submission: 10 Des 2026 07.00 WIB.

## Yang bisa dilakukan bot

| Perintah | Contoh | Fungsi |
|---|---|---|
| `/start`, `/bantuan` | — | Sapaan + daftar perintah |
| `/harga <SIMBOL>` | `/harga BTC` | Harga koin dalam IDR (+ USD pendamping) |
| `/top` | — | Top 10 kripto berdasarkan market cap |
| `/feargreed` | — | Indeks Fear & Greed (diterjemahkan ke Indonesia) |
| `/alert <SIMBOL> <PERSEN>` | `/alert BTC 5` | Beri tahu saya kalau harga bergerak ±5% |
| `/alerts` | — | Daftar alert aktif |
| `/hapusalert <ID>` | `/hapusalert 1` | Hapus alert |
| `/konversi <JUMLAH> <DARI> <KE>` | `/konversi 0.01 BTC IDR` | Konversi harga antar koin/mata uang |

Alert bersifat **one-shot**: sekali terpicu, alert dihapus dan bot mengirim pesan ke Telegram.
Pengecekan berjalan tiap 60 detik.

## Endpoints CMC yang dipakai

| Endpoint | Dipakai di | Untuk |
|---|---|---|
| `GET /v3/cryptocurrency/listings/latest` | `src/cmc.js` → `listingsLatest()` | `/top`, dan fallback `/harga` + alert bila endpoint quotes sedang error |
| `GET /v3/cryptocurrency/quotes/latest` | `src/cmc.js` → `quotesLatest()` | `/harga`, pengecekan alert tiap 60 detik |
| `GET /v3/fear-and-greed/latest` | `src/cmc.js` → `fearGreed()` | `/feargreed` |
| `GET /v2/tools/price-conversion` | `src/cmc.js` → `priceConversion()` | `/konversi`, dan harga USD pendamping di `/harga` |

Contoh respons asli dari API live ada di [docs/API-SAMPLE.md](docs/API-SAMPLE.md).
Arsitektur dan batasan: [docs/DESIGN.md](docs/DESIGN.md). Riset hackathon: [docs/RESEARCH.md](docs/RESEARCH.md).

## Cara jalanin lokal

```bash
npm install
cp .env.example .env   # isi TELEGRAM_BOT_TOKEN (lihat bawah)
npm test               # unit test, tanpa network
npm run demo           # demo CLI melawan API live (tanpa token Telegram)
npm start              # server + bot (butuh token)
```

### Dapat token bot Telegram (gratis)

1. Buka Telegram, chat dengan **@BotFather**.
2. Kirim `/newbot`, ikuti langkahnya (nama + username bot).
3. Tempel token yang diberikan ke `.env` sebagai `TELEGRAM_BOT_TOKEN`.

### API key CoinMarketCap (opsional)

Tanpa key, bot memakai **Keyless API** (tanpa akun, 35 endpoint, rate-limited) — cukup untuk prototipe ini.
Bila mau batas lebih longgar, daftar gratis di https://pro.coinmarketcap.com/signup/ (tier Basic: 15.000 credits/bulan),
lalu isi `CMC_API_KEY` di `.env`. Kode yang sama dipakai, hanya base URL + header yang berubah.

## Deploy (webhook)

Server ini jalan di mana saja yang bisa menjalankan Node.js (Vercel, Railway, VPS):

1. Set env: `TELEGRAM_BOT_TOKEN`, `CMC_API_KEY` (opsional), `WEBHOOK_URL=https://domain-kamu` (tanpa trailing slash), `PORT`.
2. Jalankan `npm start`.
3. Daftarkan webhook ke Telegram (sekali saja):
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=<WEBHOOK_URL>/webhook"
   ```
4. Cek `GET /health` → `{"ok":true}`.

Tanpa `WEBHOOK_URL`, bot jalan dengan long polling (cocok untuk lokal).

## Struktur proyek

```
src/
  cmc.js     # klien CMC (Keyless/Pro, retry, cache, fallback, dedupe simbol)
  format.js  # format pesan Indonesia + format Rupiah
  alerts.js  # simpan alert (data/alerts.json) + logika pemicu
  bot.js     # perintah grammy + scheduler alert 60 detik
  server.js  # Express: landing page, /health, /webhook
  demo.mjs   # demo CLI tanpa token Telegram
test/        # unit test (node:test) + fixtures bentuk JSON asli CMC
scripts/local-demo.sh  # install -> test -> demo
docs/        # RESEARCH.md, DESIGN.md, API-SAMPLE.md
```

## Catatan

- Tidak ada data harga palsu di jalur live. Fixture hanya ada di `test/fixtures/` dan hanya dipakai unit test.
- Jangan pernah commit file `.env` atau token apa pun. `data/` (alert tersimpan) juga di-gitignore.
- Lisensi: MIT.
