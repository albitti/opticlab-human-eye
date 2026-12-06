import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';

const STATS_PATH = 'stats/students-v1.json';
const MAX_STUDENTS = 250;
const VALID_TABS = ['lobby', 'explore', 'labs', 'experiments', 'quiz', 'escape', 'finaltest', 'arcade', 'study'];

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

function sanitizeStudentId(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  return cleaned.length >= 4 ? cleaned : '';
}

function sanitizePinHash(value) {
  if (typeof value !== 'string') return '';
  return value.toLowerCase().replace(/[^a-f0-9]/g, '').slice(0, 16);
}

function createZeroedStudentProgress(student, nowIso) {
  const zeroTime = {};
  VALID_TABS.forEach((tab) => {
    zeroTime[tab] = 0;
  });
  return {
    studentId: student.studentId,
    name: sanitizeText(student.name, 22, 'Spieler/in'),
    classCode: sanitizeClassCode(student.classCode || ''),
    pinHash: sanitizePinHash(student.pinHash || ''),
    pinResetPending: Boolean(student.pinResetPending),
    pinUpdatedAt: sanitizeText(student.pinUpdatedAt || '', 32, ''),
    percentScore: 0,
    breakdown: {
      anatomyPct: 0,
      labsExpPct: 0,
      quizPct: 0,
      escapePct: 0,
      finalTestPct: 0,
      arcadePct: 0,
      exploredCount: 0,
      challengeCompleted: false,
      labsCount: 0,
      expCount: 0,
      bestQuizScore: null,
      escapeStations: 0,
      escapeCompleted: false,
      badgesCount: 0,
      xp: 0,
    },
    activeTimeTotalSec: 0,
    activeTimeByTab: zeroTime,
    visitLog: [],
    finalTest: null,
    rank: 'Augen-Neuling',
    progressResetAt: nowIso,
    updatedAt: nowIso,
  };
}

function normNameClassKey(name, classCode) {
  return (
    sanitizeText(name, 22, '').toLowerCase() +
    '|' +
    sanitizeClassCode(classCode || '').toLowerCase()
  );
}

function clampInt(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeBreakdown(raw) {
  const b = raw && typeof raw === 'object' ? raw : {};
  return {
    anatomyPct: clampInt(b.anatomyPct, 0, 100),
    labsExpPct: clampInt(b.labsExpPct, 0, 100),
    quizPct: clampInt(b.quizPct, 0, 100),
    escapePct: clampInt(b.escapePct, 0, 100),
    finalTestPct: clampInt(b.finalTestPct, 0, 100),
    arcadePct: clampInt(b.arcadePct, 0, 100),
    exploredCount: clampInt(b.exploredCount, 0, 13),
    challengeCompleted: Boolean(b.challengeCompleted),
    labsCount: clampInt(b.labsCount, 0, 3),
    expCount: clampInt(b.expCount, 0, 2),
    bestQuizScore: b.bestQuizScore === null || b.bestQuizScore === undefined ? null : clampInt(b.bestQuizScore, 0, 12),
    escapeStations: clampInt(b.escapeStations, 0, 5),
    escapeCompleted: Boolean(b.escapeCompleted),
    badgesCount: clampInt(b.badgesCount, 0, 10),
    xp: clampInt(b.xp, 0, 100000),
  };
}

function sanitizeTimeByTab(raw) {
  const t = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  VALID_TABS.forEach((tab) => {
    out[tab] = clampInt(t[tab], 0, 86400);
  });
  return out;
}

function sanitizeVisitLog(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  raw.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    const tab = typeof entry.tab === 'string' ? entry.tab.trim().toLowerCase() : '';
    if (!VALID_TABS.includes(tab)) return;
    const enteredAt = sanitizeText(entry.enteredAt, 32, '');
    if (!enteredAt) return;
    out.push({
      tab,
      enteredAt,
      durationSec: clampInt(entry.durationSec, 0, 86400),
    });
  });
  return out.slice(-80);
}

function mergeVisitLogs(prevLog, nextLog) {
  const map = new Map();
  [...prevLog, ...nextLog].forEach((entry) => {
    const key = `${entry.enteredAt}|${entry.tab}`;
    const existing = map.get(key);
    if (existing) {
      existing.durationSec = Math.max(existing.durationSec, entry.durationSec);
    } else {
      map.set(key, {
        tab: entry.tab,
        enteredAt: entry.enteredAt,
        durationSec: entry.durationSec,
      });
    }
  });
  return Array.from(map.values())
    .sort((a, b) => String(a.enteredAt).localeCompare(String(b.enteredAt)))
    .slice(-80);
}

function sanitizeTopicStat(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    correct: clampInt(s.correct, 0, 20),
    total: clampInt(s.total, 0, 20),
  };
}

function sanitizeFinalTest(raw) {
  if (!raw || typeof raw !== 'object' || !raw.completed) return null;
  const ts = raw.topicStats && typeof raw.topicStats === 'object' ? raw.topicStats : {};
  const qOrder = Array.isArray(raw.questionOrder)
    ? raw.questionOrder
        .map((id) => sanitizeText(String(id || ''), 12, ''))
        .filter(Boolean)
        .slice(0, 20)
    : [];
  return {
    completed: true,
    score: clampInt(raw.score, 0, 30),
    total: clampInt(raw.total, 1, 30),
    percent: clampInt(raw.percent, 0, 100),
    grade: clampInt(raw.grade, 1, 6),
    durationSec: clampInt(raw.durationSec, 0, 86400),
    attempts: clampInt(raw.attempts, 1, 99),
    variantCode: sanitizeText(raw.variantCode, 12, ''),
    completedAt: sanitizeText(raw.completedAt, 32, ''),
    topicStats: {
      anatomy: sanitizeTopicStat(ts.anatomy),
      optics: sanitizeTopicStat(ts.optics),
      experiments: sanitizeTopicStat(ts.experiments),
      protection: sanitizeTopicStat(ts.protection),
    },
    questionOrder: qOrder,
  };
}

function mergeFinalTest(prevFt, nextFt) {
  if (!prevFt && !nextFt) return null;
  if (!prevFt) return nextFt;
  if (!nextFt) return prevFt;
  const best =
    nextFt.percent > prevFt.percent ||
    (nextFt.percent === prevFt.percent && nextFt.score >= prevFt.score)
      ? nextFt
      : prevFt;
  return {
    ...best,
    attempts: Math.max(prevFt.attempts || 1, nextFt.attempts || 1),
  };
}

async function readStudents() {
  try {
    const result = await get(STATS_PATH, {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return [];
    }
    const parsed = await new Response(result.stream).json();
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error && (error.name === 'BlobNotFoundError' || error.status === 404)) {
      return [];
    }
    throw error;
  }
}

async function writeStudents(students) {
  await put(STATS_PATH, JSON.stringify(students), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function GET(request) {
  const startedAt = performance.now();

  try {
    const { searchParams } = new URL(request.url);
    const classFilter = sanitizeClassCode(searchParams.get('classCode') || '').toLowerCase();

    let students = await readStudents();
    if (classFilter && classFilter !== 'alle') {
      students = students.filter(
        (s) => typeof s.classCode === 'string' && s.classCode.toLowerCase() === classFilter
      );
    }

    students.sort((a, b) => {
      if ((b.percentScore || 0) !== (a.percentScore || 0)) {
        return (b.percentScore || 0) - (a.percentScore || 0);
      }
      return (b.activeTimeTotalSec || 0) - (a.activeTimeTotalSec || 0);
    });

    metric('stats.read', 1, { outcome: 'success' });
    return Response.json(
      {
        mode: 'online',
        storage: 'vercel-blob',
        students,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fehler beim Laden der Lehrer-Statistik:', error);
    metric('stats.read', 1, { outcome: 'error' });
    return Response.json(
      { error: 'Statistik konnte nicht geladen werden.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('stats.duration_ms', performance.now() - startedAt, { operation: 'get' });
  }
}

export async function POST(request) {
  const startedAt = performance.now();

  try {
    const body = await request.json();
    const action = typeof body?.action === 'string' ? body.action.trim() : '';

    if (action === 'resetPin') {
      const targetId = sanitizeStudentId(body?.studentId);
      if (!targetId) {
        return Response.json(
          { error: 'Ungültige Schüler-ID für PIN-Reset.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const pinResetPending = Boolean(body?.pinResetPending);
      const newPinHash = pinResetPending ? '' : sanitizePinHash(body?.newPinHash || '');
      if (!pinResetPending && newPinHash.length < 4) {
        return Response.json(
          { error: 'Ungültiger PIN-Hash.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const students = await readStudents();
      const idx = students.findIndex((s) => s.studentId === targetId);
      if (idx < 0) {
        return Response.json(
          { error: 'Schülerkonto nicht gefunden.' },
          { status: 404, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const nowIso = new Date().toISOString();
      students[idx] = {
        ...students[idx],
        pinHash: newPinHash,
        pinResetPending,
        pinUpdatedAt: nowIso,
        updatedAt: nowIso,
      };
      await writeStudents(students);

      metric('stats.pin_reset', 1, { mode: pinResetPending ? 'clear' : 'set' });
      return Response.json(
        { ok: true, student: students[idx] },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (action === 'resetProgress') {
      const targetId = sanitizeStudentId(body?.studentId);
      if (!targetId) {
        return Response.json(
          { error: 'Ungültige Schüler-ID.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const students = await readStudents();
      const idx = students.findIndex((s) => s.studentId === targetId);
      if (idx < 0) {
        return Response.json(
          { ok: true, skipped: true },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const nowIso = new Date().toISOString();
      students[idx] = createZeroedStudentProgress(students[idx], nowIso);
      await writeStudents(students);

      metric('stats.progress_reset', 1, { scope: 'single' });
      return Response.json(
        { ok: true, student: students[idx] },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (action === 'resetAllProgress') {
      const students = await readStudents();
      const nowIso = new Date().toISOString();
      const resetStudents = students.map((s) => createZeroedStudentProgress(s, nowIso));
      await writeStudents(resetStudents);

      metric('stats.progress_reset', 1, { scope: 'all' });
      return Response.json(
        { ok: true, count: resetStudents.length, students: resetStudents },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (action === 'login') {
      const name = sanitizeText(body?.name, 22, '');
      const classCode = sanitizeClassCode(body?.classCode || '');
      const incomingPinHash = sanitizePinHash(body?.pinHash || '');
      const fallbackId = sanitizeStudentId(body?.fallbackStudentId);

      if (name.length < 2 || incomingPinHash.length < 4 || !fallbackId) {
        return Response.json(
          { ok: false, error: 'Bitte Name und gültige 4-stellige PIN angeben.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const students = await readStudents();
      const targetKey = normNameClassKey(name, classCode);
      const matchingByName = students.filter(
        (s) => normNameClassKey(s.name, s.classCode) === targetKey
      );

      const pendingIdx = students.findIndex(
        (s) => normNameClassKey(s.name, s.classCode) === targetKey && s.pinResetPending === true
      );
      if (pendingIdx >= 0) {
        const nowIso = new Date().toISOString();
        students[pendingIdx] = {
          ...students[pendingIdx],
          pinHash: incomingPinHash,
          pinResetPending: false,
          pinUpdatedAt: nowIso,
          updatedAt: nowIso,
        };
        await writeStudents(students);
        return Response.json(
          { ok: true, status: 'pin_reset_completed', student: students[pendingIdx] },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const pinMatched = matchingByName.find(
        (s) => sanitizePinHash(s.pinHash || '') === incomingPinHash
      );
      if (pinMatched) {
        return Response.json(
          { ok: true, status: 'matched', student: pinMatched },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const fallbackIdx = students.findIndex((s) => s.studentId === fallbackId);
      if (fallbackIdx >= 0) {
        const existing = students[fallbackIdx];
        const existingHash = sanitizePinHash(existing.pinHash || '');
        if (existingHash && existingHash !== incomingPinHash) {
          return Response.json(
            {
              ok: false,
              status: 'pin_revoked',
              error: 'Deine bisherige PIN wurde von der Lehrkraft zurückgesetzt. Bitte gib deine neue 4-stellige PIN ein.',
            },
            { status: 200, headers: { 'Cache-Control': 'no-store' } }
          );
        }
        students[fallbackIdx] = {
          ...existing,
          pinHash: incomingPinHash,
          pinResetPending: false,
        };
        await writeStudents(students);
        return Response.json(
          { ok: true, status: 'legacy_matched', student: students[fallbackIdx] },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      return Response.json(
        { ok: true, status: 'new', studentId: fallbackId },
        { status: 200, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const studentId = sanitizeStudentId(body?.studentId);
    if (!studentId) {
      metric('stats.sync', 1, { outcome: 'invalid' });
      return Response.json(
        { error: 'Ungültige Schüler-ID.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const incomingPinHash = sanitizePinHash(body?.pinHash || '');
    const incomingAckResetAt = sanitizeText(body?.ackResetAt || '', 32, '');
    const nowIso = new Date().toISOString();
    const incoming = {
      studentId,
      name: sanitizeText(body?.name, 22, 'Spieler/in'),
      classCode: sanitizeClassCode(body?.classCode || ''),
      pinHash: incomingPinHash,
      pinResetPending: false,
      percentScore: clampInt(body?.percentScore, 0, 100),
      breakdown: sanitizeBreakdown(body?.breakdown),
      activeTimeTotalSec: clampInt(body?.activeTimeTotalSec, 0, 86400),
      activeTimeByTab: sanitizeTimeByTab(body?.activeTimeByTab),
      visitLog: sanitizeVisitLog(body?.visitLog),
      finalTest: sanitizeFinalTest(body?.finalTest),
      rank: sanitizeText(body?.rank, 32, 'Augen-Neuling'),
      updatedAt: nowIso,
    };

    const isReset = body?.reset === true;
    const students = await readStudents();
    const idx = students.findIndex((s) => s.studentId === studentId);

    let savedStudent = incoming;
    if (idx >= 0) {
      const prev = students[idx];
      const prevResetAt = sanitizeText(prev.progressResetAt || '', 32, '');
      if (prevResetAt && !isReset && (!incomingAckResetAt || incomingAckResetAt < prevResetAt)) {
        metric('stats.sync', 1, { outcome: 'force_local_reset' });
        return Response.json(
          {
            ok: true,
            forceLocalReset: true,
            progressResetAt: prevResetAt,
            student: prev,
          },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const prevPinHash = sanitizePinHash(prev.pinHash || '');
      const preserveResetPending = Boolean(prev.pinResetPending);
      const effectivePinHash = preserveResetPending
        ? ''
        : prevPinHash || incomingPinHash;

      if (isReset) {
        savedStudent = {
          ...incoming,
          pinHash: effectivePinHash,
          pinResetPending: preserveResetPending,
          pinUpdatedAt: prev.pinUpdatedAt || '',
          progressResetAt: nowIso,
        };
        students[idx] = savedStudent;
      } else {
        const prevBd = sanitizeBreakdown(prev.breakdown);
        const prevTime = sanitizeTimeByTab(prev.activeTimeByTab);
        const mergedTime = {};
        VALID_TABS.forEach((tab) => {
          mergedTime[tab] = Math.max(prevTime[tab] || 0, incoming.activeTimeByTab[tab] || 0);
        });

        const bestQuiz =
          prevBd.bestQuizScore === null
            ? incoming.breakdown.bestQuizScore
            : incoming.breakdown.bestQuizScore === null
              ? prevBd.bestQuizScore
              : Math.max(prevBd.bestQuizScore, incoming.breakdown.bestQuizScore);

        savedStudent = {
          studentId,
          name: incoming.name,
          classCode: incoming.classCode || prev.classCode || '',
          pinHash: effectivePinHash,
          pinResetPending: preserveResetPending,
          pinUpdatedAt: prev.pinUpdatedAt || '',
          progressResetAt: prevResetAt,
          percentScore: Math.max(prev.percentScore || 0, incoming.percentScore),
          breakdown: {
            anatomyPct: Math.max(prevBd.anatomyPct, incoming.breakdown.anatomyPct),
            labsExpPct: Math.max(prevBd.labsExpPct, incoming.breakdown.labsExpPct),
            quizPct: Math.max(prevBd.quizPct, incoming.breakdown.quizPct),
            escapePct: Math.max(prevBd.escapePct, incoming.breakdown.escapePct),
            finalTestPct: Math.max(prevBd.finalTestPct, incoming.breakdown.finalTestPct),
            arcadePct: Math.max(prevBd.arcadePct, incoming.breakdown.arcadePct),
            exploredCount: Math.max(prevBd.exploredCount, incoming.breakdown.exploredCount),
            challengeCompleted: prevBd.challengeCompleted || incoming.breakdown.challengeCompleted,
            labsCount: Math.max(prevBd.labsCount, incoming.breakdown.labsCount),
            expCount: Math.max(prevBd.expCount, incoming.breakdown.expCount),
            bestQuizScore: bestQuiz,
            escapeStations: Math.max(prevBd.escapeStations, incoming.breakdown.escapeStations),
            escapeCompleted: prevBd.escapeCompleted || incoming.breakdown.escapeCompleted,
            badgesCount: Math.max(prevBd.badgesCount, incoming.breakdown.badgesCount),
            xp: Math.max(prevBd.xp, incoming.breakdown.xp),
          },
          activeTimeTotalSec: Math.max(prev.activeTimeTotalSec || 0, incoming.activeTimeTotalSec),
          activeTimeByTab: mergedTime,
          visitLog: mergeVisitLogs(sanitizeVisitLog(prev.visitLog), incoming.visitLog),
          finalTest: mergeFinalTest(sanitizeFinalTest(prev.finalTest), incoming.finalTest),
          rank: incoming.rank,
          updatedAt: incoming.updatedAt,
        };
        students[idx] = savedStudent;
      }
    } else {
      students.push(incoming);
    }

    students.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    const trimmed = students.slice(0, MAX_STUDENTS);
    await writeStudents(trimmed);

    metric('stats.sync', 1, { outcome: 'success' });
    return Response.json(
      { ok: true, student: savedStudent },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fehler beim Speichern der Schüler-Statistik:', error);
    metric('stats.sync', 1, { outcome: 'error' });
    return Response.json(
      { error: 'Statistik konnte nicht gespeichert werden.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('stats.duration_ms', performance.now() - startedAt, { operation: 'post' });
  }
}
