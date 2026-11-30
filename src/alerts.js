/**
 * Penyimpanan alert harga — SinyalKoin.
 *
 * Alert bersifat one-shot: sekali terpicu, alert dihapus.
 * Data disimpan di data/alerts.json (di-gitignore; bukan bagian repo).
 * Logika pemicu (checkAlert) adalah fungsi murni agar mudah diuji.
 */

import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_ALERTS_FILE = join(__dirname, '..', 'data', 'alerts.json');

/**
 * Apakah alert terpicu? Terpicu bila pergerakan absolut dari harga dasar
 * mencapai atau melebihi persen yang diminta (naik ATAU turun).
 * @param {object} alert { basePriceIdr, percent }
 * @param {number} currentPrice - harga saat ini (IDR)
 */
export function checkAlert(alert, currentPrice) {
  if (!alert || !currentPrice || !alert.basePriceIdr) return false;
  const move = (Math.abs(currentPrice - alert.basePriceIdr) / alert.basePriceIdr) * 100;
  return move >= alert.percent;
}

/** Persen pergerakan saat ini dari harga dasar (bertanda). */
export function movePercent(alert, currentPrice) {
  if (!alert || !currentPrice || !alert.basePriceIdr) return null;
  return ((currentPrice - alert.basePriceIdr) / alert.basePriceIdr) * 100;
}

export class AlertStore {
  constructor(filePath = DEFAULT_ALERTS_FILE) {
    this.filePath = filePath;
  }

  _readAll() {
    try {
      if (!existsSync(this.filePath)) return [];
      const raw = JSON.parse(readFileSync(this.filePath, 'utf8'));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  _writeAll(alerts) {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(alerts, null, 2));
  }

  all() {
    return this._readAll();
  }

  /**
   * @returns alert yang dibuat { id, chatId, symbol, percent, basePriceIdr, createdAt }
   */
  addAlert(chatId, symbol, percent, basePriceIdr) {
    const alerts = this._readAll();
    const nextId = alerts.reduce((max, a) => Math.max(max, a.id || 0), 0) + 1;
    const alert = {
      id: nextId,
      chatId: String(chatId),
      symbol: String(symbol).toUpperCase(),
      percent: Number(percent),
      basePriceIdr: Number(basePriceIdr),
      createdAt: new Date().toISOString(),
    };
    alerts.push(alert);
    this._writeAll(alerts);
    return alert;
  }

  listAlerts(chatId) {
    return this._readAll().filter((a) => String(a.chatId) === String(chatId));
  }

  /** @returns true bila ada alert yang terhapus */
  removeAlert(chatId, id) {
    const alerts = this._readAll();
    const kept = alerts.filter((a) => !(String(a.chatId) === String(chatId) && a.id === Number(id)));
    if (kept.length === alerts.length) return false;
    this._writeAll(kept);
    return true;
  }

  /** Hapus satu alert berdasarkan objeknya (dipakai setelah terpicu). */
  remove(alert) {
    return this.removeAlert(alert.chatId, alert.id);
  }
}
