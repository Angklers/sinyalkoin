/**
 * Klien CoinMarketCap API — SinyalKoin.
 *
 * Dua mode, satu jalur kode:
 *  - Tanpa CMC_API_KEY  -> Keyless API:  https://pro-api.coinmarketcap.com/public-api (tanpa header auth)
 *  - Dengan CMC_API_KEY -> Pro API:      https://pro-api.coinmarketcap.com + header X-CMC_PRO_API_KEY
 *
 * Catatan dari pengujian live (30 Nov 2026):
 *  - Keyless /v3/cryptocurrency/quotes/latest kadang mengembalikan 500
 *    (INTERNAL_SERVER_ERROR) secara acak — klien ini me-retry sampai 3x,
 *    lalu fallback ke listings/latest dan menyaring simbol di memori.
 *  - Keyless hanya mengizinkan SATU mata uang convert per panggilan
 *    (convert=IDR,USD ditolak). Karena itu semua harga diminta dalam IDR;
 *    harga USD sekunder diambil lewat /v2/tools/price-conversion.
 *  - Bentuk `quote` di respons v3 adalah ARRAY [{symbol:'IDR', price, ...}],
 *    sedangkan di v2 berupa OBJECT {IDR: {...}}. Normalizer menangani keduanya.
 *  - /v2/tools/price-conversion mengembalikan `data` sebagai ARRAY (semua koin
 *    dengan simbol yang sama, mis. BTC vs "Bitcoin Base"). Karena itu
 *    priceConversion() menyelesaikan dulu id koin kanonis lewat listings
 *    (market cap terbesar) dan memanggil endpoint dengan `id`, bukan `symbol`.
 */

const KEYLESS_BASE = 'https://pro-api.coinmarketcap.com/public-api';
const PRO_BASE = 'https://pro-api.coinmarketcap.com';

const RETRYABLE_STATUS = [429, 500, 502, 503, 504];

export class CmcError extends Error {
  constructor(message, status = null, errorCode = null) {
    super(message);
    this.name = 'CmcError';
    this.status = status;
    this.errorCode = errorCode;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Ambil satu entri quote untuk mata uang tertentu dari bentuk array (v3)
 * atau object (v1/v2). Mengembalikan null bila tidak ditemukan.
 */
export function pickQuote(raw, convert) {
  const q = raw?.quote;
  if (!q) return null;
  if (Array.isArray(q)) {
    return q.find((x) => x?.symbol === convert) ?? null;
  }
  return q[convert] ?? null;
}

/** Normalisasi satu koin dari respons CMC menjadi objek polos. */
export function normalizeCoin(raw, convert = 'IDR') {
  const q = pickQuote(raw, convert) ?? {};
  const usd = convert === 'USD' ? q : null;
  return {
    id: raw.id,
    name: raw.name,
    symbol: raw.symbol,
    slug: raw.slug,
    rank: raw.cmc_rank ?? null,
    price: q.price ?? null,
    priceIdr: convert === 'IDR' ? (q.price ?? null) : null,
    priceUsd: usd ? (usd.price ?? null) : null,
    change1h: q.percent_change_1h ?? null,
    change24h: q.percent_change_24h ?? null,
    change7d: q.percent_change_7d ?? null,
    marketCap: q.market_cap ?? null,
    marketCapIdr: convert === 'IDR' ? (q.market_cap ?? null) : null,
    volume24h: q.volume_24h ?? null,
    lastUpdated: q.last_updated ?? raw.last_updated ?? null,
  };
}

/**
 * Beberapa simbol dipakai banyak koin (mis. "BTC" juga dipakai "Bitcoin Base",
 * "Bitcoin Second Chance"). Bila ada duplikat, simpan yang market cap-nya
 * terbesar — itulah koin kanonis. Tanpa ini, alert bisa terpicu palsu karena
 * harga token sampah (mis. Rp0,04) disangka harga BTC.
 */
export function dedupeBySymbol(coins) {
  const best = new Map();
  for (const c of coins) {
    const prev = best.get(c.symbol);
    if (!prev || (c.marketCap ?? 0) > (prev.marketCap ?? 0)) best.set(c.symbol, c);
  }
  return [...best.values()];
}

export class CmcClient {
  /**
   * @param {object} opts
   * @param {string} [opts.apiKey] - bila kosong, memakai Keyless API.
   * @param {function} [opts.fetchImpl] - untuk pengujian (default: global fetch).
   * @param {object} [opts.cacheTtlMs] - { listings: 60000, fearGreed: 300000 }.
   */
  constructor({ apiKey = process.env.CMC_API_KEY || '', fetchImpl = globalThis.fetch, cacheTtlMs = {} } = {}) {
    this.apiKey = apiKey;
    this.base = apiKey ? PRO_BASE : KEYLESS_BASE;
    this.mode = apiKey ? 'pro' : 'keyless';
    this.fetchImpl = fetchImpl;
    this.cache = new Map();
    this.cacheTtlMs = { listings: 60_000, fearGreed: 300_000, ...cacheTtlMs };
  }

  _cacheGet(key) {
    const hit = this.cache.get(key);
    if (!hit) return null;
    if (Date.now() - hit.at > hit.ttl) {
      this.cache.delete(key);
      return null;
    }
    return hit.value;
  }

  _cacheSet(key, value, ttl) {
    this.cache.set(key, { value, at: Date.now(), ttl });
  }

  /**
   * Satu panggilan HTTP ke CMC dengan retry untuk error sementara.
   * Melempar CmcError dengan pesan berbahasa Indonesia yang ramah.
   */
  async request(path, params = {}, { retries = 3 } = {}) {
    const url = new URL(this.base + path);
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
    const headers = { Accept: 'application/json' };
    if (this.apiKey) headers['X-CMC_PRO_API_KEY'] = this.apiKey;

    let lastErr = null;
    for (let attempt = 1; attempt <= retries; attempt++) {
      let res;
      try {
        // Timeout per percobaan: tanpa ini, fetch yang menggantung bisa
        // menghabiskan batas waktu function serverless (dan CMC kadang lambat).
        res = await this.fetchImpl(url.toString(), {
          headers,
          signal: AbortSignal.timeout(8000),
        });
      } catch (err) {
        lastErr = new CmcError(`Tidak bisa menghubungi CoinMarketCap: ${err.message}`);
        await sleep(500 * attempt);
        continue;
      }
      const body = await res.json().catch(() => ({}));
      const status = body?.status ?? {};

      if (res.ok && String(status.error_code ?? '0') === '0') {
        return body.data;
      }
      const code = Number(status.error_code ?? res.status);
      const msg = status.error_message || `HTTP ${res.status}`;
      lastErr = new CmcError(msg, res.status, code);

      // 429 / 5xx: error sementara -> retry dengan backoff.
      if (RETRYABLE_STATUS.includes(res.status) || (code >= 500 && code < 600)) {
        await sleep(500 * attempt);
        continue;
      }
      // Error lain (mis. 400/401/403): jangan retry, langsung lempar.
      throw lastErr;
    }
    // Habis retry: lempar dengan pesan yang bisa ditampilkan ke pengguna.
    if (lastErr?.status === 429 || lastErr?.errorCode === 429) {
      throw new CmcError('API CoinMarketCap lagi sibuk (rate limit). Coba lagi sebentar lagi.', 429, 429);
    }
    throw new CmcError('API CoinMarketCap lagi sibuk, coba lagi sebentar lagi.', lastErr?.status ?? null, lastErr?.errorCode ?? null);
  }

  /**
   * GET /v3/cryptocurrency/listings/latest — top coin berdasarkan market cap.
   * @param {object} opts { convert='IDR', limit=10, sort='market_cap', sortDir='desc' }
   */
  async listingsLatest({ convert = 'IDR', limit = 10, sort = 'market_cap', sortDir = 'desc' } = {}) {
    const key = `listings:${convert}:${limit}:${sort}:${sortDir}`;
    const hit = this._cacheGet(key);
    if (hit) return hit;
    const data = await this.request('/v3/cryptocurrency/listings/latest', {
      convert, limit, sort, sort_dir: sortDir,
    });
    const coins = dedupeBySymbol((Array.isArray(data) ? data : []).map((c) => normalizeCoin(c, convert)));
    this._cacheSet(key, coins, this.cacheTtlMs.listings);
    return coins;
  }

  /**
   * GET /v3/cryptocurrency/quotes/latest — harga terbaru untuk 1+ simbol.
   * Fallback: bila endpoint quotes gagal berulang, ambil listings (limit 200)
   * dan saring simbolnya di memori (kolom datanya identik).
   */
  async quotesLatest(symbols, convert = 'IDR') {
    const list = (Array.isArray(symbols) ? symbols : [symbols])
      .map((s) => String(s).trim().toUpperCase())
      .filter(Boolean);
    if (list.length === 0) return [];

    const key = `quotes:${convert}:${list.join(',')}`;
    const hit = this._cacheGet(key);
    if (hit) return hit;

    try {
      const data = await this.request('/v3/cryptocurrency/quotes/latest', {
        symbol: list.join(','), convert,
      });
      const coins = dedupeBySymbol(
        (Array.isArray(data) ? data : Object.values(data ?? {}))
          .map((c) => normalizeCoin(c, convert))
          .filter((c) => list.includes(c.symbol)),
      );
      this._cacheSet(key, coins, this.cacheTtlMs.listings);
      return coins;
    } catch (err) {
      // Fallback ke listings: endpoint quotes Keyless kadang 500.
      const top = await this.listingsLatest({ convert, limit: 200 });
      const found = top.filter((c) => list.includes(c.symbol));
      if (found.length > 0) return found;
      throw err;
    }
  }

  /** GET /v3/fear-and-greed/latest — indeks Fear & Greed terbaru. */
  async fearGreed() {
    const key = 'fearGreed';
    const hit = this._cacheGet(key);
    if (hit) return hit;
    const data = await this.request('/v3/fear-and-greed/latest', {});
    const result = {
      value: data?.value ?? null,
      classification: data?.value_classification ?? null,
      updateTime: data?.update_time ?? null,
    };
    this._cacheSet(key, result, this.cacheTtlMs.fearGreed);
    return result;
  }

  /**
   * GET /v2/tools/price-conversion — konversi jumlah dari satu simbol ke mata uang lain.
   * Simbol bisa ambigu (mis. "BTC" juga dipakai token-token lain), jadi
   * panggilan selalu memakai `symbol` dan entri kanonis dipilih dari array
   * hasil di memori: entri dengan id koin kanonis (market cap terbesar,
   * dicari lewat listings) bila diketahui, kalau tidak entri pertama.
   * Alasan memakai symbol, bukan id: panggilan dengan param `id` mengembalikan
   * 500 INTERNAL_SERVER_ERROR di Keyless API (terverifikasi live 30 Nov 2026
   * 20.06 WIB: id=1 -> 500, symbol=BTC -> 200).
   */
  async priceConversion(amount, fromSymbol, convert = 'IDR') {
    const symbol = String(fromSymbol).toUpperCase();
    let canonicalId = null;
    try {
      const top = await this.listingsLatest({ convert: 'IDR', limit: 200 });
      const matches = top.filter((c) => c.symbol === symbol);
      if (matches.length > 0) {
        canonicalId = matches.reduce((best, c) => ((c.marketCap ?? 0) > (best.marketCap ?? 0) ? c : best)).id;
      }
    } catch { /* lanjut tanpa id kanonis */ }
    const data = await this.request('/v2/tools/price-conversion', { amount, symbol, convert });
    const entries = Array.isArray(data) ? data : Object.values(data ?? {});
    const entry = (canonicalId ? entries.find((e) => e.id === canonicalId) : null) ?? entries[0];
    if (!entry) throw new CmcError(`Simbol ${fromSymbol} tidak ditemukan.`);
    const q = pickQuote(entry, convert);
    if (!q?.price) throw new CmcError(`Tidak bisa mengonversi ${fromSymbol} ke ${convert}.`);
    return {
      from: symbol,
      to: convert,
      amount: Number(amount),
      result: Number(amount) * q.price,
      unitPrice: q.price,
      name: entry.name,
    };
  }
}
