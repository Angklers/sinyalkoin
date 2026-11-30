/**
 * Unit test SinyalKoin — node:test, TANPA network.
 * Semua data berasal dari test/fixtures/ (bentuk JSON asli respons CMC).
 *
 * Jalankan: npm test
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeCoin, pickQuote, CmcClient } from '../src/cmc.js';
import {
  formatIdr, formatChange, formatHarga, formatTop, formatFearGreed,
  formatAlertList, fearGreedEmoji, FEAR_GREED_ID,
} from '../src/format.js';
import { AlertStore, checkAlert, movePercent } from '../src/alerts.js';
import { createHandlers } from '../src/bot.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));

describe('formatIdr (Rupiah)', () => {
  it('harga besar tanpa desimal: 1500000 -> Rp1.500.000', () => {
    assert.equal(formatIdr(1500000), 'Rp1.500.000');
  });
  it('harga BTC ~1,09 miliar diformat tanpa desimal', () => {
    assert.equal(formatIdr(1095270562.7579389), 'Rp1.095.270.563');
  });
  it('harga kecil 2 desimal: 250,75 -> Rp250,75', () => {
    assert.equal(formatIdr(250.75), 'Rp250,75');
  });
  it('harga sangat kecil 4 desimal: 0,5 -> Rp0,5000', () => {
    assert.equal(formatIdr(0.5), 'Rp0,5000');
  });
  it('null -> tanda strip', () => {
    assert.equal(formatIdr(null), '—');
  });
});

describe('formatChange', () => {
  it('positif memakai ▲', () => {
    assert.match(formatChange(1.1335), /▲.*1,13%/);
  });
  it('negatif memakai ▼ dan nilai absolut', () => {
    assert.match(formatChange(-2.6788), /▼.*2,68%/);
  });
  it('null -> tanda strip', () => {
    assert.equal(formatChange(null), '—');
  });
});

describe('normalizeCoin (bentuk respons CMC)', () => {
  it('parsing fixture listings (quote berupa ARRAY v3)', () => {
    const { data } = fixture('listings.json');
    const btc = normalizeCoin(data[0], 'IDR');
    assert.equal(btc.symbol, 'BTC');
    assert.equal(btc.name, 'Bitcoin');
    assert.equal(btc.rank, 1);
    assert.equal(btc.priceIdr, 1095270562.7579389);
    assert.equal(btc.change24h, 1.133550978166);
    assert.equal(btc.marketCapIdr, 2.2034571036272004e16);
  });

  it('parsing fixture quotes (satu koin)', () => {
    const { data } = fixture('quotes.json');
    const btc = normalizeCoin(data[0], 'IDR');
    assert.equal(btc.symbol, 'BTC');
    assert.equal(btc.price, 1095270562.7579389);
  });

  it('pickQuote menangani quote berupa OBJECT (v1/v2)', () => {
    const raw = { quote: { IDR: { price: 12345, percent_change_24h: 1.5 } } };
    assert.equal(pickQuote(raw, 'IDR').price, 12345);
    assert.equal(normalizeCoin(raw, 'IDR').price, 12345);
  });

  it('pickQuote mengembalikan null bila mata uang tidak ada', () => {
    const raw = { quote: [{ symbol: 'USD', price: 99 }] };
    assert.equal(pickQuote(raw, 'IDR'), null);
  });
});

describe('CmcClient (dengan fetch palsu, tanpa network)', () => {
  it('fearGreed() mem-parsing fixture', async () => {
    const body = fixture('fear-greed.json');
    const fakeFetch = async () => ({ ok: true, json: async () => body });
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    const fg = await cmc.fearGreed();
    assert.equal(fg.value, 10);
    assert.equal(fg.classification, 'Extreme fear');
  });

  it('priceConversion() mengambil entri pertama (koin kanonis)', async () => {
    const body = fixture('conversion.json');
    const fakeFetch = async () => ({ ok: true, json: async () => body });
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    const conv = await cmc.priceConversion(0.01, 'BTC', 'IDR');
    assert.equal(conv.from, 'BTC');
    assert.equal(conv.result, 0.01 * 10952705.627579387);
  });

  it('melempar CmcError yang jelas saat API 429', async () => {
    const fakeFetch = async () => ({
      ok: false, status: 429,
      json: async () => ({ status: { error_code: 429, error_message: 'Too Many Requests' } }),
    });
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    await assert.rejects(() => cmc.fearGreed(), /sibuk/);
  });

  it('quotesLatest fallback ke listings saat endpoint quotes 500', async () => {
    const listings = fixture('listings.json');
    let calls = 0;
    const fakeFetch = async (url) => {
      calls++;
      if (url.includes('/quotes/latest')) {
        return { ok: false, status: 500, json: async () => ({ status: { error_code: 500, error_message: 'INTERNAL_SERVER_ERROR' } }) };
      }
      return { ok: true, json: async () => listings };
    };
    const cmc = new CmcClient({ fetchImpl: fakeFetch, cacheTtlMs: { listings: 0, fearGreed: 0 } });
    const coins = await cmc.quotesLatest(['ETH'], 'IDR');
    assert.equal(coins.length, 1);
    assert.equal(coins[0].symbol, 'ETH');
    assert.ok(calls >= 2, 'seharusnya mencoba quotes lalu listings');
  });

  it('REGRESI: simbol duplikat (BTC asli vs token sampah) -> hanya koin kanonis', async () => {
    // Respons quotes yang berisi BTC asli (market cap besar) DAN "Bitcoin Base" (Rp0,21).
    const dupQuotes = {
      data: [
        { id: 1, name: 'Bitcoin', symbol: 'BTC', slug: 'bitcoin', cmc_rank: 1, quote: [{ symbol: 'IDR', price: 1095270562.75, market_cap: 2.2e16, percent_change_24h: 1.13 }] },
        { id: 38552, name: 'Bitcoin Base', symbol: 'BTC', slug: 'bitcoin-base', cmc_rank: 5000, quote: [{ symbol: 'IDR', price: 0.21, market_cap: 1000, percent_change_24h: 0 }] },
      ],
      status: { error_code: '0', error_message: '' },
    };
    const fakeFetch = async () => ({ ok: true, json: async () => dupQuotes });
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    const coins = await cmc.quotesLatest(['BTC'], 'IDR');
    assert.equal(coins.length, 1, 'harus tinggal satu BTC');
    assert.equal(coins[0].id, 1, 'yang dipertahankan harus Bitcoin asli');
    assert.equal(coins[0].price, 1095270562.75);
  });

  it('REGRESI: priceConversion memilih entri kanonis dari array simbol ambigu (bukan entri pertama)', async () => {
    // Keyless price-conversion dengan id=1 mengembalikan 500 (terverifikasi live
    // 30 Nov 2026 20.06 WIB), sedangkan dengan symbol=BTC mengembalikan 200
    // berupa array [Bitcoin Base, Bitcoin, ...]. Kode harus memakai symbol
    // dan memilih entri id kanonis dari array, bukan entri pertama.
    const listings = fixture('listings.json');
    const dupConversion = {
      data: [
        { id: 38552, name: 'Bitcoin Base', symbol: 'BTC', amount: 0.01, quote: { IDR: { price: 0.21342097090818421262669, last_updated: '2026-11-30T13:05:05.000Z' } }, last_updated: '2026-11-30T13:06:18.146Z' },
        { id: 1, name: 'Bitcoin', symbol: 'BTC', amount: 0.01, quote: { IDR: { price: 10947315.526761714, last_updated: '2026-11-30T13:05:05.000Z' } }, last_updated: '2026-11-30T13:06:18.024Z' },
      ],
      status: { error_code: '0', error_message: '' },
    };
    const seenUrls = [];
    const fakeFetch = async (url) => {
      seenUrls.push(url);
      if (url.includes('price-conversion')) return { ok: true, json: async () => dupConversion };
      return { ok: true, json: async () => listings };
    };
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    const conv = await cmc.priceConversion(0.01, 'BTC', 'IDR');
    assert.equal(conv.name, 'Bitcoin', 'harus memilih Bitcoin asli, bukan Bitcoin Base');
    assert.equal(conv.result, 0.01 * 10947315.526761714);
    const convUrl = seenUrls.find((u) => u.includes('price-conversion'));
    assert.match(convUrl, /symbol=BTC/, 'panggilan konversi harus memakai symbol (param id 500 di Keyless)');
    assert.doesNotMatch(convUrl, /(^|[?&])id=/, 'tidak boleh memakai param id');
  });

  it('REGRESI: priceConversion tetap jalan bila listings gagal (fallback entri pertama)', async () => {
    const conversion = fixture('conversion.json');
    const fakeFetch = async (url) => {
      if (url.includes('listings')) {
        return { ok: false, status: 500, json: async () => ({ status: { error_code: 500, error_message: 'INTERNAL_SERVER_ERROR' } }) };
      }
      return { ok: true, json: async () => conversion };
    };
    const cmc = new CmcClient({ fetchImpl: fakeFetch });
    const conv = await cmc.priceConversion(0.01, 'BTC', 'IDR');
    assert.equal(conv.name, 'Bitcoin');
    assert.equal(conv.result, 0.01 * 10952705.627579387);
  });
});

describe('alert: matematika pemicu', () => {
  const alert = { basePriceIdr: 1_000_000, percent: 5 };
  it('tepat di ambang (naik 5%) -> terpicu', () => {
    assert.equal(checkAlert(alert, 1_050_000), true);
  });
  it('di bawah ambang (naik 4,9%) -> tidak terpicu', () => {
    assert.equal(checkAlert(alert, 1_049_000), false);
  });
  it('tepat di ambang (turun 5%) -> terpicu', () => {
    assert.equal(checkAlert(alert, 950_000), true);
  });
  it('turun 4% -> tidak terpicu', () => {
    assert.equal(checkAlert(alert, 960_000), false);
  });
  it('movePercent bertanda (+ naik, - turun)', () => {
    assert.equal(movePercent(alert, 1_100_000), 10);
    assert.equal(movePercent(alert, 900_000), -10);
  });
});

describe('AlertStore (file sementara)', () => {
  const tmpFile = join(tmpdir(), `sinyalkoin-test-${Date.now()}.json`);
  it('tambah -> daftar -> hapus', () => {
    const store = new AlertStore(tmpFile);
    const a = store.addAlert('123', 'BTC', 5, 1_000_000);
    assert.equal(a.id, 1);
    assert.equal(a.symbol, 'BTC');
    assert.equal(store.listAlerts('123').length, 1);
    assert.equal(store.listAlerts('999').length, 0);
    assert.equal(store.removeAlert('123', 1), true);
    assert.equal(store.listAlerts('123').length, 0);
    assert.equal(store.removeAlert('123', 1), false);
  });
});

describe('message builders', () => {
  it('formatHarga memuat simbol + harga IDR', () => {
    const coin = normalizeCoin(fixture('quotes.json').data[0], 'IDR');
    const msg = formatHarga(coin, 65432.1);
    assert.match(msg, /BTC/);
    assert.match(msg, /Rp1\.095\.270\.563/);
    assert.match(msg, /\$65,432\.10/);
    assert.match(msg, /▲/);
  });

  it('formatTop memuat peringkat dan harga', () => {
    const coins = fixture('listings.json').data.map((c) => normalizeCoin(c, 'IDR'));
    const msg = formatTop(coins);
    assert.match(msg, /1\. \*BTC\*/);
    assert.match(msg, /2\. \*ETH\*/);
    assert.match(msg, /Rp48\.250\.001/); // 48.250.000,5 dibulatkan 0 desimal
  });

  it('formatFearGreed menerjemahkan klasifikasi', () => {
    const msg = formatFearGreed({ value: 10, classification: 'Extreme fear', updateTime: '2026-11-30T12:53:10.000Z' });
    assert.match(msg, /10\/100/);
    assert.match(msg, /Ketakutan ekstrem/);
    assert.match(msg, /😱/);
  });

  it('fearGreedEmoji + peta terjemahan lengkap', () => {
    assert.equal(FEAR_GREED_ID['Extreme greed'], 'Keserakahan ekstrem');
    assert.equal(fearGreedEmoji(90), '🤑');
    assert.equal(fearGreedEmoji(50), '😐');
  });

  it('formatAlertList kosong memberi petunjuk /alert', () => {
    assert.match(formatAlertList([]), /\/alert BTC 5/);
  });
});

describe('command handlers (dengan CMC palsu, tanpa network)', () => {
  const listings = fixture('listings.json');
  const quotes = fixture('quotes.json');
  const fg = fixture('fear-greed.json');
  const fakeFetch = async (url) => {
    if (url.includes('fear-and-greed')) return { ok: true, json: async () => fg };
    if (url.includes('quotes/latest')) return { ok: true, json: async () => quotes };
    if (url.includes('price-conversion')) return { ok: true, json: async () => fixture('conversion.json') };
    return { ok: true, json: async () => listings };
  };
  const cmc = new CmcClient({ fetchImpl: fakeFetch });
  const store = new AlertStore(join(tmpdir(), `sinyalkoin-h-${Date.now()}.json`));
  const h = createHandlers({ cmc, store });

  it('/harga BTC membalas harga live (palsu)', async () => {
    const msg = await h.harga(['BTC']);
    assert.match(msg, /Bitcoin \(BTC\)/);
    assert.match(msg, /Rp1\.095\.270\.563/);
  });

  it('/harga tanpa simbol meminta simbol', async () => {
    assert.match(await h.harga([]), /\/harga BTC/);
  });

  it('/alert BTC 5 membuat alert dari harga saat ini', async () => {
    const msg = await h.alert(['BTC', '5'], { chatId: '123' });
    assert.match(msg, /Alert dibuat/);
    assert.equal(store.listAlerts('123').length, 1);
  });

  it('/alert dengan persen tidak valid ditolak', async () => {
    assert.match(await h.alert(['BTC', 'abc'], { chatId: '123' }), /Format/);
    assert.match(await h.alert(['BTC', '500'], { chatId: '123' }), /Format/);
  });

  it('/konversi menghitung dengan benar', async () => {
    const msg = await h.konversi(['0.01', 'BTC', 'IDR']);
    assert.match(msg, /0\.01 BTC ≈ Rp109\.527/);
    assert.match(msg, /1 BTC = Rp10\.952\.706/);
  });
});
