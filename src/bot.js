/**
 * Bot Telegram SinyalKoin — dibangun dengan grammy.
 *
 * Semua perintah berbahasa Indonesia, semua harga dalam IDR.
 * Handler perintah diekspor sebagai fungsi murni (createHandlers) agar bisa
 * dipakai demo CLI dan pengujian tanpa token Telegram.
 */

import { Bot } from 'grammy';
import { CmcClient, CmcError } from './cmc.js';
import { AlertStore, checkAlert } from './alerts.js';
import {
  formatHarga, formatTop, formatFearGreed, formatAlertList,
  formatAlertTriggered, formatIdr,
} from './format.js';

export const HELP_TEXT = [
  '👋 *Halo! Saya SinyalKoin* — bot alert harga kripto berbahasa Indonesia.',
  'Semua harga dalam Rupiah (IDR), data live dari CoinMarketCap API.\n',
  '*Perintah:*',
  '/harga <SIMBOL> — harga koin, contoh: /harga BTC',
  '/top — top 10 kripto berdasarkan market cap',
  '/feargreed — indeks Fear & Greed hari ini',
  '/alert <SIMBOL> <PERSEN> — pasang alert, contoh: /alert BTC 5',
  '/alerts — lihat alert aktif kamu',
  '/hapusalert <ID> — hapus alert',
  '/konversi <JUMLAH> <DARI> <KE> — contoh: /konversi 0.01 BTC IDR',
  '/bantuan — tampilkan pesan ini',
].join('\n');

/** Pesan error yang ramah untuk ditampilkan ke pengguna. */
function friendlyError(err) {
  if (err instanceof CmcError) return `⚠️ ${err.message}`;
  console.error('[bot] error:', err);
  return '⚠️ Terjadi kesalahan. Coba lagi sebentar lagi.';
}

/**
 * Handler perintah — tiap fungsi mengembalikan string balasan.
 * @param {object} deps { cmc: CmcClient, store: AlertStore }
 * @param {object} meta { chatId }
 */
export function createHandlers({ cmc, store }) {
  return {
    async start() {
      return HELP_TEXT;
    },

    async bantuan() {
      return HELP_TEXT;
    },

    async harga(args) {
      const symbol = (args[0] || '').toUpperCase();
      if (!symbol) return 'Tulis simbol koinnya, contoh: /harga BTC';
      const coins = await cmc.quotesLatest([symbol], 'IDR');
      const coin = coins[0];
      if (!coin) return `Koin ${symbol} tidak ditemukan. Coba simbol lain, contoh: BTC, ETH, SOL.`;
      // Harga USD sekunder (best-effort; gagal pun balasan tetap terkirim).
      let usd = null;
      try {
        const conv = await cmc.priceConversion(1, symbol, 'USD');
        usd = conv.unitPrice;
      } catch { /* abaikan */ }
      return formatHarga(coin, usd);
    },

    async top() {
      const coins = await cmc.listingsLatest({ convert: 'IDR', limit: 10 });
      return formatTop(coins);
    },

    async feargreed() {
      const data = await cmc.fearGreed();
      return formatFearGreed(data);
    },

    async alert(args, { chatId }) {
      const symbol = (args[0] || '').toUpperCase();
      const percent = Number(args[1]);
      if (!symbol || !Number.isFinite(percent) || percent < 0.1 || percent > 100) {
        return 'Format: /alert <SIMBOL> <PERSEN>\nContoh: /alert BTC 5\nPersen harus 0,1–100.';
      }
      const coins = await cmc.quotesLatest([symbol], 'IDR');
      const coin = coins[0];
      if (!coin || !coin.price) return `Koin ${symbol} tidak ditemukan. Coba simbol lain.`;
      const created = store.addAlert(chatId, symbol, percent, coin.price);
      return [
        `🔔 *Alert dibuat!*`,
        `${symbol} — beri tahu saya kalau harga bergerak ±${percent}% dari ${formatIdr(coin.price)}.`,
        `ID alert: ${created.id} (hapus dengan /hapusalert ${created.id})`,
      ].join('\n');
    },

    async alerts(args, { chatId }) {
      return formatAlertList(store.listAlerts(chatId));
    },

    async hapusalert(args, { chatId }) {
      const id = Number(args[0]);
      if (!Number.isFinite(id)) return 'Format: /hapusalert <ID>\nLihat ID alert kamu di /alerts.';
      const ok = store.removeAlert(chatId, id);
      return ok ? `✅ Alert ID ${id} sudah dihapus.` : `Alert ID ${id} tidak ditemukan.`;
    },

    async konversi(args) {
      const amount = Number(args[0]);
      const from = (args[1] || '').toUpperCase();
      const to = (args[2] || 'IDR').toUpperCase();
      if (!Number.isFinite(amount) || amount <= 0 || !from) {
        return 'Format: /konversi <JUMLAH> <DARI> <KE>\nContoh: /konversi 0.01 BTC IDR';
      }
      const conv = await cmc.priceConversion(amount, from, to);
      const toFormatted = to === 'IDR' ? formatIdr(conv.result) : `${conv.result.toLocaleString('id-ID', { maximumFractionDigits: 8 })} ${to}`;
      return `${amount} ${from} ≈ ${toFormatted}\n(1 ${from} = ${to === 'IDR' ? formatIdr(conv.unitPrice) : conv.unitPrice} ${to})`;
    },
  };
}

/**
 * Satu putaran pengecekan alert: ambil harga terbaru untuk semua simbol yang
 * punya alert, kirim pesan Telegram untuk alert yang terpicu, lalu hapus
 * alert tersebut (one-shot). Mengembalikan daftar alert yang terpicu.
 */
export async function checkAlertsOnce(bot, cmc, store) {
  const alerts = store.all();
  if (alerts.length === 0) return [];
  const symbols = [...new Set(alerts.map((a) => a.symbol))];
  let coins;
  try {
    coins = await cmc.quotesLatest(symbols, 'IDR');
  } catch (err) {
    console.error('[alerts] gagal ambil harga:', err.message);
    return [];
  }
  const bySymbol = new Map(coins.map((c) => [c.symbol, c]));
  const triggered = [];
  for (const alert of alerts) {
    const coin = bySymbol.get(alert.symbol);
    if (!coin || !coin.price) continue;
    if (!checkAlert(alert, coin.price)) continue;
    try {
      await bot.api.sendMessage(alert.chatId, formatAlertTriggered(alert, coin), { parse_mode: 'Markdown' });
    } catch (err) {
      console.error(`[alerts] gagal kirim ke ${alert.chatId}:`, err.message);
      continue;
    }
    store.remove(alert);
    triggered.push(alert);
  }
  return triggered;
}

/**
 * Buat bot grammy + scheduler alert.
 * @param {object} opts { token, cmc?, store?, alertIntervalMs? }
 * @returns { bot, handlers, checkAlertsOnce, stop }
 */
export function createBot({ token, cmc = new CmcClient(), store = new AlertStore(), alertIntervalMs = 60_000 } = {}) {
  const handlers = createHandlers({ cmc, store });
  const bot = token ? new Bot(token) : null;

  let timer = null;
  const check = () => (bot ? checkAlertsOnce(bot, cmc, store) : Promise.resolve([]));

  if (bot) {
    const wrap = (fn) => async (ctx) => {
      try {
        const args = (ctx.match || '').trim().split(/\s+/).filter(Boolean);
        const reply = await fn(args, { chatId: ctx.chat?.id });
        await ctx.reply(reply, { parse_mode: 'Markdown' });
      } catch (err) {
        await ctx.reply(friendlyError(err));
      }
    };

    bot.command('start', wrap(handlers.start));
    bot.command('bantuan', wrap(handlers.bantuan));
    bot.command('harga', wrap(handlers.harga));
    bot.command('top', wrap(handlers.top));
    bot.command('feargreed', wrap(handlers.feargreed));
    bot.command('alert', wrap(handlers.alert));
    bot.command('alerts', wrap(handlers.alerts));
    bot.command('hapusalert', wrap(handlers.hapusalert));
    bot.command('konversi', wrap(handlers.konversi));

    bot.on('message:text', async (ctx) => {
      await ctx.reply('Perintah tidak dikenal. Ketik /bantuan untuk daftar perintah.');
    });
    bot.catch((err) => console.error('[bot] grammy error:', err));

    timer = setInterval(() => {
      check().catch((err) => console.error('[alerts] scheduler error:', err));
    }, alertIntervalMs);
    if (timer.unref) timer.unref();
  }

  return {
    bot,
    handlers,
    checkAlertsOnce: check,
    stop() {
      if (timer) clearInterval(timer);
      if (bot) bot.stop();
    },
  };
}
