/**
 * Vercel serverless entrypoint untuk SinyalKoin.
 * Mengekspor Express app dari src/server.js; Vercel menjalankan ini
 * sebagai serverless function untuk semua route (lihat vercel.json).
 * Env yang dibutuhkan di Vercel: TELEGRAM_BOT_TOKEN, CMC_API_KEY,
 * WEBHOOK_URL (URL deployment ini, tanpa trailing slash).
 */
import { createApp } from '../src/server.js';

const app = createApp();

export default app;
