/**
 * Format pesan berbahasa Indonesia — SinyalKoin.
 * Semua harga utama dalam IDR; USD hanya pendamping.
 */

const idr0 = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const idr2 = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const idr4 = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 4, maximumFractionDigits: 4 });
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Intl id-ID menyisipkan spasi non-breaking ("Rp 1.500.000") di sebagian ICU;
// hilangkan agar tampil konsisten "Rp1.500.000" di Telegram.
const noNbsp = (s) => s.replace(/ /g, '');

/** Format harga IDR: 0 desimal untuk harga besar, 2–4 desimal untuk harga kecil. */
export function formatIdr(price) {
  if (price === null || price === undefined || Number.isNaN(price)) return '—';
  if (price >= 1000) return noNbsp(idr0.format(price));
  if (price >= 1) return noNbsp(idr2.format(price));
  return noNbsp(idr4.format(price));
}

export function formatUsd(price) {
  if (price === null || price === undefined || Number.isNaN(price)) return '—';
  return usd2.format(price);
}

/** Panah + persen perubahan 24 jam, mis. "▲ 1,13%" / "▼ 2,45%". */
export function formatChange(pct) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return '—';
  const arrow = pct >= 0 ? '▲' : '▼';
  const sign = pct >= 0 ? '' : '';
  return `${arrow} ${sign}${Math.abs(pct).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function formatPct(pct) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return '—';
  return `${pct.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

/** Terjemahan klasifikasi Fear & Greed ke Bahasa Indonesia. */
export const FEAR_GREED_ID = {
  'Extreme fear': 'Ketakutan ekstrem',
  Fear: 'Takut',
  Neutral: 'Netral',
  Greed: 'Serakah',
  'Extreme greed': 'Keserakahan ekstrem',
};

export function fearGreedEmoji(value) {
  if (value === null || value === undefined) return '❓';
  if (value <= 20) return '😱';
  if (value <= 40) return '😨';
  if (value <= 60) return '😐';
  if (value <= 80) return '🙂';
  return '🤑';
}

export function formatWib(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** Detail satu koin: /harga BTC */
export function formatHarga(coin, usdPrice = null) {
  const lines = [
    `💰 *${coin.name} (${coin.symbol})*`,
    coin.rank ? `Peringkat: #${coin.rank}` : null,
    `Harga: ${formatIdr(coin.priceIdr ?? coin.price)}`,
    usdPrice ? `≈ ${formatUsd(usdPrice)}` : null,
    `24 jam: ${formatChange(coin.change24h)}`,
    coin.change7d !== null && coin.change7d !== undefined ? `7 hari: ${formatChange(coin.change7d)}` : null,
    coin.marketCapIdr || coin.marketCap ? `Market cap: ${formatIdr(coin.marketCapIdr ?? coin.marketCap)}` : null,
    coin.lastUpdated ? `Diperbarui: ${formatWib(coin.lastUpdated)} WIB` : null,
  ].filter(Boolean);
  return lines.join('\n');
}

/** Daftar top coin: /top */
export function formatTop(coins) {
  if (!coins || coins.length === 0) return 'Belum ada data top coin. Coba lagi sebentar lagi.';
  const lines = ['🏆 *Top 10 Kripto (berdasarkan market cap)*\n'];
  for (const c of coins) {
    lines.push(`${c.rank ?? '•'}. *${c.symbol}* — ${formatIdr(c.priceIdr ?? c.price)} ${formatChange(c.change24h)}`);
  }
  lines.push('\nHarga dalam Rupiah (IDR). Data: CoinMarketCap API.');
  return lines.join('\n');
}

/** Indeks Fear & Greed: /feargreed */
export function formatFearGreed(data) {
  if (data?.value === null || data?.value === undefined) {
    return 'Indeks Fear & Greed belum tersedia. Coba lagi sebentar lagi.';
  }
  const id = FEAR_GREED_ID[data.classification] ?? data.classification ?? '—';
  return [
    `${fearGreedEmoji(data.value)} *Indeks Fear & Greed: ${data.value}/100*`,
    `Artinya: *${id}*`,
    data.value <= 20
      ? 'Pasar sedang sangat takut — biasanya momen yang diperhatikan pembeli jangka panjang.'
      : data.value >= 80
        ? 'Pasar sedang sangat serakah — hati-hati, euforia sering diikuti koreksi.'
        : 'Sentimen pasar sedang di tengah.',
    data.updateTime ? `Diperbarui: ${formatWib(data.updateTime)} WIB` : null,
  ].filter(Boolean).join('\n');
}

/** Daftar alert aktif: /alerts */
export function formatAlertList(alerts) {
  if (!alerts || alerts.length === 0) {
    return 'Kamu belum punya alert aktif.\n\nBuat dengan: /alert BTC 5\nArtinya: beri tahu saya kalau harga BTC bergerak 5% dari harga saat ini.';
  }
  const lines = ['🔔 *Alert aktif:*\n'];
  for (const a of alerts) {
    lines.push(
      `• ID ${a.id} — *${a.symbol}* ±${a.percent}% dari ${formatIdr(a.basePriceIdr)} (dibuat ${formatWib(a.createdAt)})`,
    );
  }
  lines.push('\nHapus dengan: /hapusalert <ID>');
  return lines.join('\n');
}

/** Pesan saat alert terpicu. */
export function formatAlertTriggered(alert, coin) {
  const move = ((coin.price - alert.basePriceIdr) / alert.basePriceIdr) * 100;
  const arah = move >= 0 ? 'naik' : 'turun';
  return [
    `🚨 *Alert ${alert.symbol} terpicu!*`,
    `Harga ${alert.symbol} ${arah} ${formatPct(Math.abs(move))} dari ${formatIdr(alert.basePriceIdr)} menjadi ${formatIdr(coin.priceIdr ?? coin.price)}.`,
    `Perubahan 24 jam: ${formatChange(coin.change24h)}`,
  ].join('\n');
}
