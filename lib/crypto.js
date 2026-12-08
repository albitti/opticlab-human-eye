import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

const BLOB_ENC_HEADER = 'sehlabor-aes256gcm-v1';
let warnedMissingKey = false;

function getMasterSecret() {
  const key = process.env.SEHLABOR_ENCRYPTION_KEY;
  if (typeof key === 'string' && key.trim().length >= 16) {
    return key.trim();
  }
  const fallback =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.BLOB_READ_WRITE_TOKEN;
  if (typeof fallback === 'string' && fallback.trim().length > 0) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn('[SehLabor Crypto] SEHLABOR_ENCRYPTION_KEY fehlt – nutze abgeleiteten Fallback-Schlüssel.');
    }
    return fallback.trim();
  }
  if (process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production') {
    throw new Error('[SehLabor Crypto] SEHLABOR_ENCRYPTION_KEY fehlt in Produktion.');
  }
  if (!warnedMissingKey) {
    warnedMissingKey = true;
    console.warn('[SehLabor Crypto] SEHLABOR_ENCRYPTION_KEY fehlt – nutze lokalen Dev-Schlüssel.');
  }
  return 'sehlabor-dev-fallback';
}

function deriveKey(purpose) {
  return createHash('sha256')
    .update(`${purpose}|${getMasterSecret()}`)
    .digest();
}

export function encryptBlobPayload(data) {
  const plaintext = JSON.stringify(data);
  const encKey = deriveKey('blob-aes256gcm-v1');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encKey, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return JSON.stringify({
    enc: BLOB_ENC_HEADER,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    ct: encrypted.toString('base64'),
  });
}

export function decryptBlobPayload(parsed) {
  if (
    parsed &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    parsed.enc === BLOB_ENC_HEADER &&
    typeof parsed.iv === 'string' &&
    typeof parsed.tag === 'string' &&
    typeof parsed.ct === 'string'
  ) {
    const encKey = deriveKey('blob-aes256gcm-v1');
    const iv = Buffer.from(parsed.iv, 'base64');
    const tag = Buffer.from(parsed.tag, 'base64');
    const ct = Buffer.from(parsed.ct, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', encKey, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
    return {
      data: JSON.parse(plain),
      encrypted: true,
    };
  }

  return {
    data: parsed,
    encrypted: false,
  };
}

export function hashPin(pin) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(pin), salt, 32, { N: 16384, r: 8, p: 1 }).toString('hex');
  return { salt, hash };
}

export function verifyPin(pin, salt, expectedHashHex) {
  if (!pin || !salt || !expectedHashHex) return false;
  try {
    const actual = scryptSync(String(pin), String(salt), 32, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(String(expectedHashHex), 'hex');
    if (actual.length !== expected.length) return false;
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function legacyFnv1a(str) {
  const s = String(str || '');
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function signSessionToken(payload, ttlSec) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + Math.max(60, Math.round(Number(ttlSec) || 3600)),
  };
  const bodyB64 = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const hmacKey = deriveKey('session-hmac-v1');
  const sigB64 = createHmac('sha256', hmacKey).update(bodyB64).digest('base64url');
  return `${bodyB64}.${sigB64}`;
}

export function verifySessionToken(token, expectedRole) {
  if (typeof token !== 'string' || !token) return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [bodyB64, sigB64] = parts;
  if (!bodyB64 || !sigB64) return null;

  try {
    const hmacKey = deriveKey('session-hmac-v1');
    const expectedSig = createHmac('sha256', hmacKey).update(bodyB64).digest('base64url');
    const actualBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object') return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (expectedRole && payload.role !== expectedRole) return null;
    return payload;
  } catch {
    return null;
  }
}

export function randomStudentId() {
  return `stu_${randomBytes(8).toString('hex')}`;
}

export function authFailDelay() {
  return new Promise((resolve) => setTimeout(resolve, 320));
}
