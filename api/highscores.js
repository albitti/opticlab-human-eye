import { metric } from '@vercel/functions';
import { verifySessionToken } from '../lib/crypto.js';
import {
  checkRateLimit,
  decryptFromRedis,
  encryptForRedis,
  getRedis,
  recordRedisCommands,
} from '../lib/redis.js';

const BOARDS = ['escape', 'clinic', 'lightpath', 'jumpnrun', 'sniper', 'pupil', 'cones', 'anatomy', 'quiz'];
const MAX_POINTS_BY_BOARD = {
  escape: 3500,
  clinic: 4500,
  lightpath: 1500,
  jumpnrun: 5000,
  sniper: 4000,
  pupil: 3500,
  cones: 3500,
  anatomy: 3000,
  quiz: 3000,
};
const MAX_ENTRIES = 25;
const HIGHSCORES_HASH_KEY = 'sehlabor:highscores:v1';
const CACHE_TTL_MS = 15000;

let boardsCache = null;
let boardsCacheAt = 0;

function createEmptyBoards() {
  const out = {};
  for (const board of BOARDS) {
    out[board] = [];
  }
  return out;
}

function sanitizeText(value, maxLen, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[<>&"'\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function sanitizeClassCode(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, '')
    .trim()
    .slice(0, 10);
}

function compareEntries(a, b) {
  const pointsDiff = (Number(b?.points) || 0) - (Number(a?.points) || 0);
  if (pointsDiff !== 0) return pointsDiff;
  const aHasTime = typeof a?.timeSec === 'number' && Number.isFinite(a.timeSec);
  const bHasTime = typeof b?.timeSec === 'number' && Number.isFinite(b.timeSec);
  if (aHasTime && bHasTime && a.timeSec !== b.timeSec) {
    return a.timeSec - b.timeSec;
  }
  if (aHasTime !== bHasTime) {
    return aHasTime ? -1 : 1;
  }
  return 0;
}

function normalizeUserKey(entry) {
  const name = sanitizeText(entry?.name, 22, 'Spieler/in').toLowerCase();
  const classCode = sanitizeClassCode(entry?.classCode || '').toLowerCase();
  return `${name}|${classCode}`;
}

function deduplicateEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return [];
  const sorted = entries.slice().sort(compareEntries);
  const seenStudentIds = new Set();
  const seenUserKeys = new Set();
  const unique = [];

  for (const item of sorted) {
    if (!item || typeof item !== 'object') continue;
    const sid = typeof item.studentId === 'string' ? item.studentId.trim() : '';
    const userKey = normalizeUserKey(item);
    if ((sid && seenStudentIds.has(sid)) || seenUserKeys.has(userKey)) {
      continue;
    }
    if (sid) seenStudentIds.add(sid);
    seenUserKeys.add(userKey);
    unique.push(item);
  }
  return unique;
}

function toPublicEntry(entry) {
  const { studentId: _omit, ...rest } = entry;
  return rest;
}

async function readAllBoards(bypassCache = false) {
  if (!bypassCache && boardsCache && Date.now() - boardsCacheAt < CACHE_TTL_MS) {
    return boardsCache;
  }

  const rawMap = await getRedis().hgetall(HIGHSCORES_HASH_KEY);
  await recordRedisCommands(1);
  const boards = createEmptyBoards();
  if (rawMap && typeof rawMap === 'object') {
    for (const board of BOARDS) {
      const rawArr = decryptFromRedis(rawMap[board], []);
      boards[board] = deduplicateEntries(Array.isArray(rawArr) ? rawArr : []).slice(0, MAX_ENTRIES);
    }
  }

  boardsCache = boards;
  boardsCacheAt = Date.now();
  return boards;
}

async function readSingleBoard(board) {
  const raw = await getRedis().hget(HIGHSCORES_HASH_KEY, board);
  const arr = decryptFromRedis(raw, []);
  const rawList = Array.isArray(arr) ? arr : [];
  const entries = deduplicateEntries(rawList).slice(0, MAX_ENTRIES);
  return {
    entries,
    hadDuplicates: entries.length !== rawList.length,
  };
}

async function writeSingleBoard(board, entries) {
  await getRedis().hset(HIGHSCORES_HASH_KEY, {
    [board]: encryptForRedis(entries),
  });
  if (boardsCache) {
    boardsCache[board] = entries;
    boardsCacheAt = Date.now();
  }
}

function filterByClass(entries, classFilter) {
  const norm = sanitizeClassCode(classFilter).toLowerCase();
  if (!norm || norm === 'alle') return entries;
  return entries.filter(
    (entry) => typeof entry.classCode === 'string' && entry.classCode.toLowerCase() === norm
  );
}

function computeTotalBoard(boardsMap) {
  const byPlayer = new Map();
  const keyByUserNorm = new Map();

  for (const board of BOARDS) {
    const entries = Array.isArray(boardsMap?.[board]) ? boardsMap[board] : [];
    const seenInBoard = new Set();

    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const pts = Math.max(0, Math.round(Number(entry.points) || 0));
      if (pts <= 0) continue;

      const sid = typeof entry.studentId === 'string' ? entry.studentId.trim() : '';
      const userNorm = normalizeUserKey(entry);
      let canonKey = '';
      if (sid && byPlayer.has('sid:' + sid)) {
        canonKey = 'sid:' + sid;
      } else if (keyByUserNorm.has(userNorm)) {
        canonKey = keyByUserNorm.get(userNorm);
      } else {
        canonKey = sid ? 'sid:' + sid : 'usr:' + userNorm;
      }

      if (seenInBoard.has(canonKey)) continue;
      seenInBoard.add(canonKey);
      keyByUserNorm.set(userNorm, canonKey);

      const cur = byPlayer.get(canonKey) || {
        id: 'total-' + canonKey,
        studentId: sid,
        name: sanitizeText(entry.name, 22, 'Spieler/in'),
        classCode: sanitizeClassCode(entry.classCode || ''),
        verified: Boolean(entry.verified),
        points: 0,
        boardsPlayed: 0,
        timeSec: null,
        date: entry.date || '',
      };

      cur.points += pts;
      cur.boardsPlayed += 1;
      if (entry.verified) cur.verified = true;
      if (entry.classCode && !cur.classCode) cur.classCode = sanitizeClassCode(entry.classCode);
      if (entry.date && (!cur.date || String(entry.date) > String(cur.date))) {
        cur.date = entry.date;
      }
      byPlayer.set(canonKey, cur);
    }
  }

  return Array.from(byPlayer.values())
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.boardsPlayed !== a.boardsPlayed) return b.boardsPlayed - a.boardsPlayed;
      return String(a.name || '').localeCompare(String(b.name || ''), 'de');
    })
    .slice(0, MAX_ENTRIES)
    .map((item) =>
      toPublicEntry({
        id: item.id,
        studentId: item.studentId,
        name: item.name,
        classCode: item.classCode,
        verified: item.verified,
        points: item.points,
        detail: `${item.boardsPlayed}/${BOARDS.length} Disziplin${item.boardsPlayed === 1 ? '' : 'en'}`,
        timeSec: null,
        date: item.date,
      })
    );
}

export async function GET(request) {
  const startedAt = performance.now();

  try {
    const { searchParams } = new URL(request.url);
    const classCode = searchParams.get('classCode') || '';

    const allBoards = await readAllBoards(false);
    const filteredRawBoards = {};
    const boards = {};
    BOARDS.forEach((board) => {
      const filtered = filterByClass(allBoards[board], classCode).slice(0, MAX_ENTRIES);
      filteredRawBoards[board] = filtered;
      boards[board] = filtered.map(toPublicEntry);
    });
    boards.total = computeTotalBoard(filteredRawBoards);

    metric('leaderboard.read', 1, { outcome: 'success' });
    return Response.json(
      {
        mode: 'online',
        storage: 'upstash-redis-encrypted',
        encrypted: true,
        boards,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error) {
    console.error('Fehler beim Laden der Online-Bestenliste:', error);
    metric('leaderboard.read', 1, { outcome: 'error' });
    return Response.json(
      { error: 'Bestenliste konnte nicht geladen werden.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('leaderboard.duration_ms', performance.now() - startedAt, { operation: 'get' });
  }
}

export async function POST(request) {
  const startedAt = performance.now();
  let boardForMetric = 'unknown';

  try {
    const body = await request.json();
    const board = typeof body?.board === 'string' ? body.board.trim() : '';

    if (!BOARDS.includes(board)) {
      metric('leaderboard.submit', 1, { outcome: 'invalid', board: 'invalid' });
      return Response.json(
        { error: 'Ungültige Disziplin.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    boardForMetric = board;

    const studentTokenHeader = request.headers.get('x-student-token') || '';
    const tokenPayload = studentTokenHeader
      ? verifySessionToken(studentTokenHeader, 'student')
      : null;

    if (!tokenPayload || typeof tokenPayload.sid !== 'string' || !tokenPayload.sid) {
      metric('leaderboard.submit', 1, { outcome: 'unauthorized', board });
      return Response.json(
        {
          ok: false,
          authRequired: true,
          error: 'Für die Online-Bestenliste bitte zuerst in der Lobby mit Name & PIN anmelden.',
        },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const rl = await checkRateLimit(`hs:${tokenPayload.sid}`, 20, 300);
    if (!rl.allowed) {
      metric('leaderboard.submit', 1, { outcome: 'rate_limited', board });
      return Response.json(
        { ok: false, error: 'Zu viele Highscore-Übermittlungen in kurzer Zeit. Bitte kurz warten.' },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'Retry-After': String(rl.retryAfterSec || 60),
          },
        }
      );
    }

    const maxBoardPoints = MAX_POINTS_BY_BOARD[board] || 5000;
    const rawPoints = Number(body?.points);
    const points = Number.isFinite(rawPoints)
      ? Math.max(0, Math.min(maxBoardPoints, Math.round(rawPoints)))
      : 0;

    const rawTime = body?.timeSec;
    const timeSec =
      typeof rawTime === 'number' && Number.isFinite(rawTime) && rawTime >= 0 && rawTime <= 3600
        ? Math.round(rawTime * 10) / 10
        : null;

    const now = new Date();
    const berlinParts = new Intl.DateTimeFormat('de-DE', {
      timeZone: 'Europe/Berlin',
      day: '2-digit',
      month: '2-digit',
    }).format(now);

    const authName =
      typeof tokenPayload.name === 'string' && tokenPayload.name.trim()
        ? tokenPayload.name
        : body?.name;
    const authClass =
      typeof tokenPayload.cls === 'string' ? tokenPayload.cls : body?.classCode;

    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: tokenPayload.sid,
      name: sanitizeText(authName, 22, 'Spieler/in'),
      classCode: sanitizeClassCode(authClass),
      verified: true,
      points,
      detail: sanitizeText(body?.detail, 64, ''),
      timeSec,
      date: berlinParts,
    };

    const { entries: current, hadDuplicates } = await readSingleBoard(board);
    const prevBest = current.length > 0 ? Number(current[0].points) || 0 : -1;

    const updated = deduplicateEntries(current.concat([entry]));
    const trimmed = updated.slice(0, MAX_ENTRIES);

    const rankIdx = trimmed.findIndex((item) => item.id === entry.id);
    const improvedPersonalBest = rankIdx >= 0;
    const userKey = normalizeUserKey(entry);
    const bestRankIdx = trimmed.findIndex(
      (item) =>
        (entry.studentId && item.studentId === entry.studentId) ||
        normalizeUserKey(item) === userKey
    );

    if (improvedPersonalBest || hadDuplicates) {
      await writeSingleBoard(board, trimmed);
      await recordRedisCommands(2);
    } else {
      await recordRedisCommands(1);
    }

    const rank = rankIdx >= 0 ? rankIdx + 1 : null;
    const bestRank = bestRankIdx >= 0 ? bestRankIdx + 1 : null;
    const isNewRecord = entry.points > 0 && rank === 1 && entry.points > prevBest;

    metric('leaderboard.submit', 1, { outcome: 'success', board });
    return Response.json(
      {
        ok: true,
        board,
        entry: toPublicEntry(entry),
        rank,
        bestRank,
        improvedPersonalBest,
        isNewRecord,
        entries: trimmed.slice(0, MAX_ENTRIES).map(toPublicEntry),
      },
      {
        status: 201,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (error) {
    console.error('Fehler beim Speichern des Highscores:', error);
    metric('leaderboard.submit', 1, { outcome: 'error', board: boardForMetric });
    return Response.json(
      { error: 'Highscore konnte nicht gespeichert werden.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('leaderboard.duration_ms', performance.now() - startedAt, { operation: 'post' });
  }
}
