import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';
import { decryptBlobPayload, encryptBlobPayload, verifySessionToken } from '../lib/crypto.js';

const BOARDS = ['escape', 'clinic', 'lightpath', 'anatomy', 'quiz'];
const MAX_ENTRIES = 25;

function boardPath(board) {
  return `highscores/board-${board}.json`;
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

async function readBoard(board) {
  try {
    const result = await get(boardPath(board), {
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

async function writeBoard(board, entries) {
  const encryptedPayload = encryptBlobPayload(entries);
  await put(boardPath(board), encryptedPayload, {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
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

    const results = await Promise.all(BOARDS.map((board) => readBoard(board)));
    const boards = {};
    BOARDS.forEach((board, idx) => {
      boards[board] = filterByClass(results[idx], classCode).slice(0, 10);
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
      name: sanitizeText(body?.name, 22, 'Spieler/in'),
      classCode: sanitizeClassCode(body?.classCode),
      verified: Boolean(tokenPayload),
      points,
      detail: sanitizeText(body?.detail, 64, ''),
      timeSec,
      date: berlinParts,
    };

    const current = await readBoard(board);
    const prevBest = current.length > 0 ? Number(current[0].points) || 0 : -1;

    const updated = current.concat([entry]);
    updated.sort((a, b) => {
      if ((b.points || 0) !== (a.points || 0)) return (b.points || 0) - (a.points || 0);
      if (typeof a.timeSec === 'number' && typeof b.timeSec === 'number') {
        return a.timeSec - b.timeSec;
      }
      return 0;
    });

    const trimmed = updated.slice(0, MAX_ENTRIES);
    await writeBoard(board, trimmed);

    const rankIdx = trimmed.findIndex((item) => item.id === entry.id);
    const rank = rankIdx >= 0 ? rankIdx + 1 : null;
    const isNewRecord = entry.points > 0 && rank === 1 && entry.points > prevBest;

    metric('leaderboard.submit', 1, { outcome: 'success', board });
    return Response.json(
      {
        ok: true,
        board,
        entry,
        rank,
        isNewRecord,
        entries: trimmed.slice(0, 10),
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
