/**
 * Vercel serverless entrypoint untuk SinyalKoin.
 * Memakai instance aplikasi bersama dari src/server.js (yang juga merupakan
 * default export file itu — lihat penjelasan di sana). Env yang dibutuhkan
 * di Vercel: TELEGRAM_BOT_TOKEN, CMC_API_KEY, WEBHOOK_URL (URL deployment
 * ini, tanpa trailing slash).
 */
import app from '../src/server.js';

export default app;
