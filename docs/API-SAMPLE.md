# Contoh Respons Asli CoinMarketCap API (Keyless)

Diambil live pada 30 Nov 2026 ~20.00 WIB dari Keyless API — tanpa API key:

```
GET https://pro-api.coinmarketcap.com/public-api/v3/cryptocurrency/listings/latest?limit=2&convert=IDR
```

Respons di bawah ini adalah JSON asli yang dikembalikan server (hanya daftar `tags` yang dipotong agar mudah dibaca; semua angka harga/market cap asli).

```json
{
  "data": [
    {
      "tags": [
        "mineable",
        "pow",
        "sha-256",
        "store-of-value",
        "state-channel",
        "... (dipotong, total 37 tag)"
      ],
      "id": 1,
      "name": "Bitcoin",
      "symbol": "BTC",
      "slug": "bitcoin",
      "infinite_supply": false,
      "circulating_supply": 20117925,
      "total_supply": 20117925,
      "max_supply": 21000000,
      "date_added": "2010-07-13T00:00:00.000Z",
      "num_market_pairs": 12795,
      "cmc_rank": 1,
      "last_updated": "2026-11-30T13:02:03.050Z",
      "tvl_ratio": null,
      "platform": null,
      "self_reported_circulating_supply": null,
      "self_reported_market_cap": null,
      "minted_market_cap": 1197067011021.25,
      "quote": [
        {
          "id": 2794,
          "symbol": "IDR",
          "price": 1094304869.1516166,
          "volume_24h": 459493223040723.75,
          "volume_change_24h": 71.242613803816,
          "cex_volume_24h": 458976186711324.2,
          "dex_volume_24h": 517036329399.5794,
          "percent_change_1h": 0.443205122173,
          "percent_change_24h": 0.904974614809,
          "percent_change_7d": -2.811376051831,
          "percent_change_30d": -23.108390800934,
          "percent_change_60d": -28.897785779249,
          "percent_change_90d": -23.571365593727,
          "market_cap": 2.2015143284727036e+16,
          "market_cap_dominance": 58.4395,
          "fully_diluted_market_cap": 2.2980402252183932e+16,
          "minted_market_cap": 2.201514328472712e+16,
          "tvl": null,
          "last_updated": "2026-11-30T13:01:05.000Z"
        }
      ]
    },
    {
      "tags": [
        "pos",
        "smart-contracts",
        "ethereum-ecosystem",
        "coinbase-ventures-portfolio",
        "three-arrows-capital-portfolio",
        "... (dipotong, total 44 tag)"
      ],
      "id": 1027,
      "name": "Ethereum",
      "symbol": "ETH",
      "slug": "ethereum",
      "infinite_supply": true,
      "circulating_supply": 122265557.40508547,
      "total_supply": 122265557.40508547,
      "max_supply": null,
      "date_added": "2015-08-07T00:00:00.000Z",
      "num_market_pairs": 14492,
      "cmc_rank": 2,
      "last_updated": "2026-11-30T13:02:03.242Z",
      "tvl_ratio": null,
      "platform": null,
      "self_reported_circulating_supply": null,
      "self_reported_market_cap": null,
      "minted_market_cap": 202552002620.98,
      "quote": [
        {
          "id": 2794,
          "symbol": "IDR",
          "price": 30467404.81791555,
          "volume_24h": 155434648299888.25,
          "volume_change_24h": 31.601370931862,
          "cex_volume_24h": 152714015613597.25,
          "dex_volume_24h": 2720632686291.0186,
          "percent_change_1h": 0.303688266308,
          "percent_change_24h": 1.315549768853,
          "percent_change_7d": -3.660604863011,
          "percent_change_30d": -26.30719296674,
          "percent_change_60d": -38.430358800915,
          "percent_change_90d": -32.166157706877,
          "market_cap": 3725114232748831.5,
          "market_cap_dominance": 9.8817,
          "fully_diluted_market_cap": 3725114232748779.5,
          "minted_market_cap": 3725114232748779.5,
          "tvl": null,
          "last_updated": "2026-11-30T13:01:05.000Z"
        }
      ]
    }
  ],
  "status": {
    "timestamp": "2026-11-30T13:02:09.071Z",
    "error_code": "0",
    "error_message": "",
    "elapsed": 6,
    "credit_count": 1
  }
}
```

Catatan: endpoint yang sama dipakai bot untuk perintah `/top` dan sebagai fallback `/harga` bila endpoint quotes sedang 500 (lihat `src/cmc.js`).
