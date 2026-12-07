import { Redis } from '@upstash/redis';
import { decryptBlobPayload, encryptBlobPayload } from './crypto.js';

let cachedRedis = null;

export function getRedis() {
  if (cachedRedis) return cachedRedis;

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
