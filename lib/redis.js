import { Redis } from '@upstash/redis';
import { decryptBlobPayload, encryptBlobPayload } from './crypto.js';

const DEFAULT_MONTHLY_COMMAND_LIMIT = 500000;
const DEFAULT_MEMORY_LIMIT_BYTES = 256 * 1024 * 1024;
const USAGE_KEY_PREFIX = 'sehlabor:usage:';
const INFO_BASE_KEY_PREFIX = 'sehlabor:infobase:';
const USAGE_TTL_SEC = 45 * 86400;

let cachedRedis = null;

export function getRedisConfig() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  if (!url || !token) {
    throw new Error(
      '[SehLabor Redis] UPSTASH_REDIS_REST_URL / KV_REST_API_URL oder Token fehlt.'
    );
  }
  return { url, token };
}

export function getRedis() {
  if (cachedRedis) return cachedRedis;
  const { url, token } = getRedisConfig();
  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

export function encryptForRedis(data) {
  return encryptBlobPayload(data);
}

export function decryptFromRedis(raw, fallbackValue = null) {
  if (raw === null || raw === undefined) {
    return fallbackValue;
  }

  let parsed = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return fallbackValue;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return fallbackValue;
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return fallbackValue;
  }

  try {
    const { data } = decryptBlobPayload(parsed);
    return data ?? fallbackValue;
  } catch (error) {
    console.error('[SehLabor Redis] Entschlüsselungsfehler:', error);
    return fallbackValue;
  }
}

export function getCurrentMonthKey() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Berlin',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    if (year && month) return `${year}-${month}`;
  } catch {
    // Fallback below
  }
  return new Date().toISOString().slice(0, 7);
}

export async function recordRedisCommands(commandCount = 1) {
  try {
    const n = Math.max(1, Math.round(Number(commandCount) || 1));
    const key = `${USAGE_KEY_PREFIX}${getCurrentMonthKey()}`;
    const total = await getRedis().incrby(key, n + 1);
    if (total <= n + 20) {
      await getRedis().expire(key, USAGE_TTL_SEC);
    }
    return total;
  } catch {
    return null;
  }
}

function parseRedisInfoText(rawText) {
  if (typeof rawText !== 'string' || !rawText) return null;
  const map = {};
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf(':');
    if (idx <= 0) continue;
    map[trimmed.slice(0, idx)] = trimmed.slice(idx + 1);
  }

  const numOrNull = (val) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  let dbKeys = null;
  if (typeof map.db0 === 'string') {
    const m = /keys=(\d+)/.exec(map.db0);
    if (m) dbKeys = Number(m[1]);
  }

  return {
    usedMemory: numOrNull(map.used_memory),
    usedMemoryDataset: numOrNull(map.used_memory_dataset),
    maxMemory: numOrNull(map.maxmemory),
    totalCommandsProcessed: numOrNull(map.total_commands_processed),
    dbKeys,
  };
}

export async function fetchRedisInfo() {
  try {
    const { url, token } = getRedisConfig();
    const endpoint = url.replace(/\/+$/, '') + '/info';
    const fetchOpts = {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      fetchOpts.signal = AbortSignal.timeout(2500);
    }
    const res = await fetch(endpoint, fetchOpts);
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    if (!json || typeof json.result !== 'string') return null;
    return parseRedisInfoText(json.result);
  } catch {
    return null;
  }
}

export async function readRedisQuotaSnapshot(estimatedFallbackBytes = 0) {
  const monthKey = getCurrentMonthKey();
  const usageKey = `${USAGE_KEY_PREFIX}${monthKey}`;
  const infoBaseKey = `${INFO_BASE_KEY_PREFIX}${monthKey}`;

  const envCmdLimit = Number(process.env.UPSTASH_MONTHLY_COMMAND_LIMIT);
  const commandsLimit =
    Number.isFinite(envCmdLimit) && envCmdLimit > 0 ? Math.round(envCmdLimit) : DEFAULT_MONTHLY_COMMAND_LIMIT;

  const envMemLimit = Number(process.env.UPSTASH_MAX_MEMORY_BYTES);
  const fallbackMemLimit =
    Number.isFinite(envMemLimit) && envMemLimit > 0 ? Math.round(envMemLimit) : DEFAULT_MEMORY_LIMIT_BYTES;

  const [info, mgetValues] = await Promise.all([
    fetchRedisInfo(),
    getRedis().mget(usageKey, infoBaseKey).catch(() => [null, null]),
  ]);

  const rawUsage = Array.isArray(mgetValues) ? mgetValues[0] : null;
  const rawBase = Array.isArray(mgetValues) ? mgetValues[1] : null;
  const monthlyMeter = Math.max(0, Math.round(Number(rawUsage) || 0));

  let infoMonthlyDelta = 0;
  if (info && info.totalCommandsProcessed !== null) {
    const parsedBase = rawBase !== null && rawBase !== undefined ? Number(rawBase) : NaN;
    if (Number.isFinite(parsedBase) && parsedBase >= 0) {
      infoMonthlyDelta = Math.max(0, info.totalCommandsProcessed - parsedBase);
    } else {
      const initialBaseline =
        monthKey === '2026-12' && info.totalCommandsProcessed < 100000
          ? 0
          : info.totalCommandsProcessed;
      infoMonthlyDelta = Math.max(0, info.totalCommandsProcessed - initialBaseline);
      await getRedis().set(infoBaseKey, initialBaseline, { ex: USAGE_TTL_SEC }).catch(() => {});
    }
  }

  const commandsUsed = Math.max(monthlyMeter, infoMonthlyDelta);
  const commandsRemaining = Math.max(0, commandsLimit - commandsUsed);
  const commandsRemainingPct =
    Math.round(Math.max(0, Math.min(100, (commandsRemaining / commandsLimit) * 100)) * 100) / 100;

  const memoryLimitBytes =
    info && info.maxMemory && info.maxMemory > 0 ? info.maxMemory : fallbackMemLimit;
  const memoryUsedBytes =
    info && info.usedMemory && info.usedMemory > 0
      ? info.usedMemory
      : Math.max(0, Math.round(Number(estimatedFallbackBytes) || 0));
  const memoryRemainingBytes = Math.max(0, memoryLimitBytes - memoryUsedBytes);
  const memoryRemainingPct =
    Math.round(Math.max(0, Math.min(100, (memoryRemainingBytes / memoryLimitBytes) * 100)) * 100) / 100;

  return {
    provider: 'Upstash Redis',
    planLabel: 'Free-Tarif (500.000 Befehle/Monat · 256 MB)',
    monthKey,
    source: info ? 'upstash-info+meter' : 'app-meter',
    commandsLimit,
    commandsUsed,
    commandsRemaining,
    commandsRemainingPct,
    memoryLimitBytes,
    memoryUsedBytes,
    memoryRemainingBytes,
    memoryRemainingPct,
    dbKeys: info ? info.dbKeys : null,
    totalCommandsServer: info ? info.totalCommandsProcessed : null,
    checkedAt: new Date().toISOString(),
  };
}
