import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';
import { decryptBlobPayload, encryptBlobPayload, verifySessionToken } from '../lib/crypto.js';

const BOARDS = ['escape', 'clinic', 'lightpath', 'jumpnrun', 'anatomy', 'quiz'];
const MAX_ENTRIES = 25;
const ALL_BOARDS_PATH = 'highscores/all-boards-v1.json';
const CACHE_TTL_MS = 15000;

let boardsCache = null;
let boardsCacheAt = 0;

function legacyBoardPath(board) {
  return `highscores/board-${board}.json`;
}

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
  const cleaned = value
    .replace(/[^a-zA-Z0-9äöüÄÖÜß-]/g, '')
    .trim()
    .slice(0, 10);
  return cleaned;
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

async function readLegacyBoard(board) {
  try {
    const result = await get(legacyBoardPath(board), {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return [];
    }
    const parsed = await new Response(result.stream).json();
    const { data } = decryptBlobPayload(parsed);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    if (error && (error.name === 'BlobNotFoundError' || error.status === 404)) {
      return [];
    }
    throw error;
  }
}

async function readAllBoards(bypassCache = false) {
  if (!bypassCache && boardsCache && Date.now() - boardsCacheAt < CACHE_TTL_MS) {
    return { boards: boardsCache, fromLegacy: false, hadDuplicates: false };
  }

  try {
    const result = await get(ALL_BOARDS_PATH, {
      access: 'private',
      useCache: false,
    });
    if (result && result.statusCode === 200 && result.stream) {
      const parsed = await new Response(result.stream).json();
      const { data } = decryptBlobPayload(parsed);
      const boards = createEmptyBoards();
      let hadDuplicates = false;
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        for (const board of BOARDS) {
          const raw = Array.isArray(data[board]) ? data[board] : [];
          const deduped = deduplicateEntries(raw).slice(0, MAX_ENTRIES);
          if (deduped.length !== raw.length) hadDuplicates = true;
          boards[board] = deduped;
        }
      }
      boardsCache = boards;
      boardsCacheAt = Date.now();
      return { boards, fromLegacy: false, hadDuplicates };
    }
  } catch (error) {
    if (!(error && (error.name === 'BlobNotFoundError' || error.status === 404))) {
      throw error;
    }
  }

  // Fallback & Einmal-Migration von den alten Einzel-Dateien (board-*.json)
  const legacyResults = await Promise.all(BOARDS.map((board) => readLegacyBoard(board)));
  const boards = createEmptyBoards();
  let hasAnyData = false;
  BOARDS.forEach((board, idx) => {
    const deduped = deduplicateEntries(legacyResults[idx]).slice(0, MAX_ENTRIES);
    if (deduped.length > 0) hasAnyData = true;
    boards[board] = deduped;
  });

  boardsCache = boards;
  boardsCacheAt = Date.now();
  return { boards, fromLegacy: true, hasAnyLegacyData: hasAnyData, hadDuplicates: false };
}

async function writeAllBoards(boards) {
  const encryptedPayload = encryptBlobPayload(boards);
  await put(ALL_BOARDS_PATH, encryptedPayload, {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  boardsCache = boards;
  boardsCacheAt = Date.now();
}

function filterByClass(entries, classFilter) {
  const norm = sanitizeClassCode(classFilter).toLowerCase();
  if (!norm || norm === 'alle') return entries;
  return entries.filter(
    (entry) => typeof entry.classCode === 'string' && entry.classCode.toLowerCase() === norm
  );
}

export async function GET(request) {
  const startedAt = performance.now();

  try {
    const { searchParams } = new URL(request.url);
    const classCode = searchParams.get('classCode') || '';

    const { boards: allBoards, fromLegacy, hasAnyLegacyData } = await readAllBoards(false);
    if (fromLegacy && hasAnyLegacyData) {
      // Einmalig in die gebündelte Datei migrieren, damit künftige Reads nur 1 Blob-Abruf kosten
      await writeAllBoards(allBoards).catch(() => {});
    }

    const boards = {};
    BOARDS.forEach((board) => {
      boards[board] = filterByClass(allBoards[board], classCode)
        .slice(0, MAX_ENTRIES)
        .map(toPublicEntry);
    });

    metric('leaderboard.read', 1, { outcome: 'success' });
    return Response.json(
      {
        mode: 'online',
        storage: 'vercel-blob-encrypted',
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

    const rawPoints = Number(body?.points);
    const points = Number.isFinite(rawPoints)
      ? Math.max(0, Math.min(5000, Math.round(rawPoints)))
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

    const entry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: typeof tokenPayload?.sid === 'string' ? tokenPayload.sid : '',
      name: sanitizeText(body?.name, 22, 'Spieler/in'),
      classCode: sanitizeClassCode(body?.classCode),
      verified: Boolean(tokenPayload),
      points,
      detail: sanitizeText(body?.detail, 64, ''),
      timeSec,
      date: berlinParts,
    };

    const { boards: allBoards, fromLegacy, hadDuplicates } = await readAllBoards(true);
    const current = allBoards[board] || [];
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

    if (improvedPersonalBest || hadDuplicates || fromLegacy) {
      allBoards[board] = trimmed;
      await writeAllBoards(allBoards);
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
