# Build with CMC: API Hackathon (Plushie) — RESEARCH

Verified live 30 Nov 2026 ~19:53–19:56 WIB from the DoraHacks detail page, Tracks tab, Builds tab, and coinmarketcap.com/api/pricing/.

## Overview

- Hackathon: https://dorahacks.io/hackathon/coinmarketcap-api-202611
- Organizer: CoinMarketCap. Virtual. 230 hackers, 49 Builds. "Round 2".
- Schedule (WIB): pre-registration 11 Nov 07:00; submission opened 18 Nov 07:00; **deadline 10 Dec 2026 07:00 WIB** (9 Dec 23:59 UTC); judging 10–25 Dec 2026; **winners announced 30 Dec 2026**.
- Detail/Tracks/Q&A pages: …/detail, …/tracks, …/qa (Q&A empty).

## Requirements (verified)

- Must use the CoinMarketCap API meaningfully and show it: every submission must include a short description of the endpoints used and where they are used.
- **No static mock data** — submission must be live. Must include code AND a real API response sample.
- Public repo (GitHub/GitLab/Bitbucket link required). All projects must be open-source (approved OSS licence).
- Live demo URL required — "working demo, live deployment, or a detailed screen recording"; a dead demo link = not considered. Submit one link, not a directory.
- **Demo video required** ("A short demo video is required").
- **Public X/Twitter post required** — must include a link to the DoraHacks submission, hashtag #BuildwithCMC, and show the CMC API positively; the post URL goes in the submission form. "You must post about it on X to be considered." (Angga needs an X account — status unknown.)
- Description must include "a short note on what the API made possible, and where it got in the way" + what was built and why it matters. Choose exactly one track.
- Limits: one submission per person, but multiple teams/tracks/submissions per hackathon allowed; one team may submit to more than one track but each submission picks one track; previous CMC hackathon winners cannot re-submit; can only win a prize from one track; no changes after deadline.
- Registration asks for the **CMC account email** — must match the participant's CoinMarketCap account email (not necessarily the DoraHacks email). That email is used to grant the free Startup-tier API access during the hackathon.

## Tracks (4) + judging weights (out of 100, judged by the CMC team)

- Markets & Trading Tools — "tools that act on real market data, price alerts, screeners, trading dashboards, derivatives, market cycles". Weights: works 35 / useful 25 / interesting API use 15 / code 15 / presentation 10. **Only 7 Builds — least crowded track.**
- AI Agents & Automation — "agents, AI assistants, automation with the CMC API, sentiment analysis, AI trading signals, MCP integrations". Weights: 30 / 20 / 25 / 15 / 10. **18 Builds — most saturated.**
- Data & Visualisation — "dashboards, charting, data storytelling, market analytics, interactive explorers". Weights: 25 / 30 / 20 / 15 / 10. 12 Builds.
- Real World Assets — "tools for tokenized assets and issuers; track RWAs, issuers, or RWA trading venues". Weights: 30 / 25 / 20 / 15 / 10. 12 Builds.
- Base criteria in Detail: Does it work? 30%, Is it useful? 25%, Interesting use of the CMC API 20%, Code Quality 15%, Presentation 10%. Top 3/10/30 decided by judged rank.

## Prizes — NO cash

- Total pool "$10K worth of Prizes". Explicit: **"Prizes cannot be exchanged for cash."**
- Every participant: free Startup-tier API plan during the hackathon (granted after starting registration).
- Top 3: full-year CMC API grant — Professional, Growth, and Startup tiers (one each for ranks 1–3; page does not map rank→tier explicitly). List prices: Professional $699/mo, Growth $299/mo, Startup $79/mo.
- Top 10: exclusive CMC Plushie. Top 30: exclusive CMC Keyboard. One prize per person/team.
- Merch shipping: winners fill a shipping form; NOT shipped to 20 regions (Afghanistan, Belarus, Bolivia, Crimea, Cuba, Donetsk, Iran, Iraq, Libya, Luhansk, Myanmar, Nepal, North Korea, Russia, Somalia, South Sudan, Sudan, Syria, Venezuela, Yemen). **Indonesia is NOT on the exclusion list — eligible.**
- Correction vs earlier notes: the Detail page does NOT contain a "Startup Package $4,700" or "$10,000 any plan" grant. The verified $10K figure is the total prize-pool value only.

## Builds tab — 49 Builds (counted one by one)

Per track: AI Agents & Automation 18, Data & Visualisation 12, Real World Assets 12, Markets & Trading Tools 7.

- AI (18): CMC Market Agent, Scam Coin Detector, MarketMind, CMC Scout Agent, muse-cmc-agent, MarketReceipt MCP, Market Weather Agent, Market Morning Brief, SignalScope AI, AURA CoinCap, Successor, cmc-mcp, Samudra, Call Checker, CMC Risk & Portfolio Audit Dashboard, Signal Autopsy, Covex, CMC Research Agent.
- Data & Visualisation (12): Dilution, SITREP, CMC Live Radar, Autopsy, Regime Lens, CryptoPulser, RWA Watch, Ringgit Radar, Been Here Before, Momo, DÉJÀVU, Regime Radar.
- RWA (12): RWA Parity, Kyrionym, RWA Terminal, RWA Watch: Oracle Gap Alerts, NetMint, Pegwatch, RWA Radar, wrapwise, Obsidian Terminal, Signal Desk, Passage Watch, Parallax.
- Markets & Trading Tools (7): Crash Test, BottomRadar, MarketClarity AI, cmc-agent inspectable, Liquidity Risk Radar, CMC Market Pulse, Signal Atlas.

By type: AI agents/MCP/CLI/chatbots ~18 (most saturated; ≥5 MCP servers); dashboards/terminals/visualisation ~14; radar/screener/risk & spread alerts ~10; sentiment/signal analysis ~6.

Saturated: generic AI/MCP chatbots ("ask price/analysis"), price/sentiment dashboards, RWA spread/parity comparison across issuers (RWA Parity, RWA Radar, Parallax, Signal Desk, wrapwise, NetMint, Pegwatch, RWA Watch: Oracle Gap Alerts — 7–8 very similar), "autopsy"/post-mortem signals, "radar" naming.

RARE / MISSING: live-execution trading bot (Crash Test is only an Aave crash simulator); Telegram/Discord/WhatsApp bot; mobile app; multi-wallet portfolio tracker with real actions; education/game tools; tax/accounting tools; SDK/API wrapper; whale alerts; derivatives/options tools; pure DEX screener; **Indonesia/IDR localization** (only Samudra — Indonesian-language chatbot — and Ringgit Radar focused on Malaysia; nothing focused on the IDR market); tools for creators/influencers.

Strongest 5 by description (not tested): (1) RWA Parity — "institutional-grade", cryptographic receipt, cross-issuer spread comparison; (2) Crash Test — Aave loan survival simulation across 10 real historical crashes; (3) Dilution — new "dilution-adjusted market cap" metric; (4) Obsidian Terminal — 3D risk terminal, stress-testing, RWA exposure; (5) DÉJÀVU — historical pattern matching over 6.5 years + Fear & Greed + AI analyst + backtesting. Also: Been Here Before, SITREP.

## CMC API access

- Free tier: Basic — Free. 60+ endpoints, 15,000 call credits/month, 1 API key, 50 req/min, 15-second updates, 1 currency conversion per call, Basic email support, commercial use allowed.
- Paid for reference: Builder $29/mo (70+, 150K credits), Startup $79/mo (80+, 450K, WebSocket), Growth $299/mo (90+, 2M), Professional $699/mo (90+, 5M), Enterprise custom.
- Signup: https://pro.coinmarketcap.com/signup/?plan=0 — Email, Name, Password, Plan dropdown (default "Basic - Explore for free"). Key sent via header `X-CMC_PRO_API_KEY`.
- Basic tier INCLUDES: crypto price/volume/marketcap/rankings, metadata, categories, quotes latest, quotes historical intraday 1 month / daily 1 year, rankings historical daily 1 year; exchange assets/metadata/quotes historical; RWA metadata/issuers/quotes latest/historical hourly 1 month / daily 1 year; derivatives — all (exchanges, market pairs, liquidations latest/by crypto/by exchange); global metrics — Fear & Greed latest & historical, Altcoin Season Index, CMC 100 & CMC 20 latest & historical; DEX tokens — price/metadata/security, search, liquidity, pools, swap history, quotes latest, pairs listings, K-line candles, holder count/detail/list.
- Basic tier EXCLUDES: New Listings, OHLCV latest/historical, market pairs, Trending/Gainers & Losers/Most Visited, Airdrops, Price Performance Stats, exchange rankings/quotes latest, RWA market pairs, RWA quotes historical minute, Community & Content, WebSocket (from Startup), DEX trending/new/meme tokens, batch token prices, holder tags/trends.
- Keyless API (no account/key/email): https://coinmarketcap.com/api/keyless/ — call https://pro-api.coinmarketcap.com/public-api, rate-limited, 35 endpoints (18 Standard + 17 DEX). Standard includes listings latest, quotes latest, Fear & Greed, altcoin season, CMC 100/20, price conversion. No RWA endpoints in Keyless. Migration to Pro API: remove /public-api prefix + add key header; same JSON format.
- Also: x402 pay-per-call (0.01 USDC/call for quotes/listings latest, DEX pairs quotes, DEX search, MCP) and MCP server at mcp.coinmarketcap.com/mcp.

## BUIDL-limit note (for submission planning)

Angga's DoraHacks account already has 3 BUIDLs (minion-brief, arisan-aevum, arisan-gno) and cannot create a 4th until the new-user 7-day limit lifts (~6 Dec 2026 21:12 WIB) or support raises it. The CMC deadline is 10 Dec 07:00 WIB — after the limit lifts — so the CMC submission is NOT blocked by the limit even if the Reactive Omni support request fails.

## Proposed angle (to be approved by Angga)

1. **Telegram crypto-alert bot in Indonesian, prices in IDR** — Markets & Trading Tools (7 Builds only). Alerts on big moves + Fear & Greed regime changes; commands in Indonesian; prices in Rupiah. Uses quotes latest, listings latest, Fear & Greed. Fills two empty niches at once (no Telegram bot exists; no IDR focus exists). Angga already uses Telegram (085646316049) and Vercel (Kambet Store) for hosting the webhook.
2. **IDR-first portfolio/screener dashboard** ("KoinKu") — Data & Visualisation. Portfolio tracker + screener priced in IDR, with Indonesian crypto-tax note. Differentiated from the ~14 dashboards by localization.
3. Backup: derivatives liquidation alerts (Basic tier includes liquidations endpoints) — but Liquidity Risk Radar already exists in Markets track.
