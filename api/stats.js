import { metric } from '@vercel/functions';
import {
  authFailDelay,
  hashPin,
  legacyFnv1a,
  randomStudentId,
  signSessionToken,
  verifyPin,
  verifySessionToken,
} from '../lib/crypto.js';
import {
  clearRateLimit,
  decryptFromRedis,
  encryptForRedis,
  getClientIp,
  getRateLimitStatus,
  getRedis,
  readRedisQuotaSnapshot,
  recordRateLimitHit,
  recordRedisCommands,
} from '../lib/redis.js';

const STUDENTS_HASH_KEY = 'sehlabor:students:v1';
const STUDENT_INDEX_HASH_KEY = 'sehlabor:student-index:v1';
const TEACHER_AUTH_KEY = 'sehlabor:teacher-auth:v1';
const CLASS_LOCKS_KEY = 'sehlabor:class-locks:v1';
const LOCKS_CACHE_TTL_MS = 10000;
const LOCKABLE_TABS = ['arcade', 'finaltest', 'escape'];
const DEFAULT_TEACHER_PIN = '8888';
const MAX_STUDENTS = 250;
const TOKEN_TTL_SEC = 4 * 3600;
const VALID_TABS = ['lobby', 'explore', 'labs', 'experiments', 'quiz', 'escape', 'finaltest', 'arcade', 'study'];
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

let locksCache = null;
let locksCacheAt = 0;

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
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return cleaned.length >= 4 ? cleaned : '';
}

function sanitizeStudentPin(value) {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/\D/g, '');
  return digits.length === 4 ? digits : '';
}

function sanitizeTeacherPinInput(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.trim();
  if (cleaned.length < 4 || cleaned.length > 24) return '';
  return cleaned;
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
  const total = clampInt(s.total, 0, 20);
  const correct = clampInt(s.correct, 0, total);
  return { correct, total };
}

function sanitizeWrongIds(raw, maxItems = 20) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  raw.forEach((id) => {
    const clean = sanitizeText(String(id || ''), 16, '');
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  });
  return out.slice(0, maxItems);
}

function sanitizeLocksMap(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  LOCKABLE_TABS.forEach((t) => {
    out[t] = Boolean(obj[t]);
  });
  return out;
}

function sanitizeClassLocksConfig(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const byClassOut = {};
  if (obj.byClass && typeof obj.byClass === 'object' && !Array.isArray(obj.byClass)) {
    Object.keys(obj.byClass).slice(0, 40).forEach((k) => {
      const ck = sanitizeClassCode(k).toLowerCase();
      if (ck && ck !== 'alle') {
        byClassOut[ck] = sanitizeLocksMap(obj.byClass[k]);
      }
    });
  }
  return {
    lockedTabs: sanitizeLocksMap(obj.lockedTabs),
    byClass: byClassOut,
    updatedAt: sanitizeText(obj.updatedAt || '', 32, ''),
  };
}

async function readClassLocks(bypassCache = false) {
  if (!bypassCache && locksCache && Date.now() - locksCacheAt < LOCKS_CACHE_TTL_MS) {
    return { locks: locksCache, fromCache: true };
  }
  try {
    const raw = await getRedis().get(CLASS_LOCKS_KEY);
    if (!raw) {
      const empty = sanitizeClassLocksConfig({});
      locksCache = empty;
      locksCacheAt = Date.now();
      return { locks: empty, fromCache: false };
    }
    const parsed = decryptFromRedis(raw, null);
    const clean = sanitizeClassLocksConfig(parsed && typeof parsed === 'object' ? parsed : raw);
    locksCache = clean;
    locksCacheAt = Date.now();
    return { locks: clean, fromCache: false };
  } catch {
    return { locks: locksCache || sanitizeClassLocksConfig({}), fromCache: true };
  }
}

async function writeClassLocks(cfg) {
  const clean = sanitizeClassLocksConfig(cfg);
  await getRedis().set(CLASS_LOCKS_KEY, encryptForRedis(clean));
  locksCache = clean;
  locksCacheAt = Date.now();
  return clean;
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
  const wrongQuestionIds = sanitizeWrongIds(raw.wrongQuestionIds, 20);
  const total = clampInt(raw.total, 1, 30);
  const score = clampInt(raw.score, 0, total);
  const computedPct = clampInt(Math.round((score / total) * 100), 0, 100);
  return {
    completed: true,
    score,
    total,
    percent: computedPct,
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
    wrongQuestionIds,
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

function recomputeBreakdownAndScore(rawBreakdown, finalTest) {
  const b = rawBreakdown && typeof rawBreakdown === 'object' ? rawBreakdown : {};
  const exploredCount = clampInt(b.exploredCount, 0, 13);
  const challengeCompleted = Boolean(b.challengeCompleted);
  const labsCount = clampInt(b.labsCount, 0, 4);
  const expCount = clampInt(b.expCount, 0, 4);
  const bestQuizScore =
    b.bestQuizScore === null || b.bestQuizScore === undefined
      ? null
      : clampInt(b.bestQuizScore, 0, 12);
  const escapeStations = clampInt(b.escapeStations, 0, 5);
  const escapeCompleted = Boolean(b.escapeCompleted);
  const badgesCount = clampInt(b.badgesCount, 0, 10);
  const xp = clampInt(b.xp, 0, 100000);

  const anatomyPct = Math.round(
    Math.min(1, exploredCount / 13) * 75 + (challengeCompleted ? 25 : 0)
  );
  const labsExpPct = Math.round(
    Math.min(1, labsCount / 4) * 60 + Math.min(1, expCount / 4) * 40
  );
  const quizPct =
    bestQuizScore !== null ? Math.round(Math.min(1, bestQuizScore / 12) * 100) : 0;
  const escapePct = escapeCompleted
    ? 100
    : Math.round(Math.min(1, escapeStations / 5) * 80);
  const finalTestPct =
    finalTest && finalTest.completed ? clampInt(finalTest.percent, 0, 100) : 0;
  const arcadePct = Math.min(
    100,
    Math.round(Math.min(1, badgesCount / 10) * 60 + Math.min(1, xp / 600) * 40)
  );

  const percentScore = Math.round(
    anatomyPct * 0.15 +
      labsExpPct * 0.15 +
      quizPct * 0.20 +
      escapePct * 0.20 +
      finalTestPct * 0.20 +
      arcadePct * 0.10
  );

  return {
    percentScore,
    breakdown: {
      anatomyPct,
      labsExpPct,
      quizPct,
      escapePct,
      finalTestPct,
      arcadePct,
      exploredCount,
      challengeCompleted,
      labsCount,
      expCount,
      bestQuizScore,
      escapeStations,
      escapeCompleted,
      badgesCount,
      xp,
    },
  };
}

function sanitizeProgressState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  const allowedKeys = [
    'lernstand',
    'game',
    'escape',
    'escapeRun',
    'easteregg',
    'jumpnrun',
    'finalTest',
    'ear',
    'flashcards',
    'quizWrong',
  ];
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(raw, key) && raw[key] !== undefined && raw[key] !== null) {
      out[key] = raw[key];
    }
  }
  try {
    const serialized = JSON.stringify(out);
    if (serialized.length > 24576) return null;
    return JSON.parse(serialized);
  } catch {
    return null;
  }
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
    pinSalt: typeof student.pinSalt === 'string' ? student.pinSalt : '',
    pinScrypt: typeof student.pinScrypt === 'string' ? student.pinScrypt : '',
    pinHash: typeof student.pinHash === 'string' ? student.pinHash : '',
    pinResetPending: Boolean(student.pinResetPending),
    pinUpdatedAt: sanitizeText(student.pinUpdatedAt || '', 32, ''),
    percentScore: 0,
    breakdown: recomputeBreakdownAndScore({}, null).breakdown,
    activeTimeTotalSec: 0,
    activeTimeByTab: zeroTime,
    visitLog: [],
    finalTest: null,
    quizWrongIds: [],
    progressState: null,
    rank: 'Augen-Neuling',
    progressResetAt: nowIso,
    updatedAt: nowIso,
  };
}

function sanitizeStudentBase(s) {
  const finalTest = sanitizeFinalTest(s.finalTest);
  const recomputed = recomputeBreakdownAndScore(s.breakdown, finalTest);
  return {
    studentId: s.studentId,
    name: sanitizeText(s.name, 22, 'Spieler/in'),
    classCode: sanitizeClassCode(s.classCode || ''),
    pinResetPending: Boolean(s.pinResetPending),
    pinUpdatedAt: sanitizeText(s.pinUpdatedAt || '', 32, ''),
    percentScore: recomputed.percentScore,
    breakdown: recomputed.breakdown,
    activeTimeTotalSec: clampInt(s.activeTimeTotalSec, 0, 86400),
    activeTimeByTab: sanitizeTimeByTab(s.activeTimeByTab),
    visitLog: sanitizeVisitLog(s.visitLog),
    finalTest,
    quizWrongIds: sanitizeWrongIds(s.quizWrongIds, 15),
    rank: sanitizeText(s.rank, 32, 'Augen-Neuling'),
    progressResetAt: sanitizeText(s.progressResetAt || '', 32, ''),
    updatedAt: sanitizeText(s.updatedAt || '', 32, ''),
    hasEncryptedPin: Boolean(s.pinScrypt),
  };
}

function sanitizeStudentForTeacher(s) {
  return sanitizeStudentBase(s);
}

function sanitizeStudentForClient(s) {
  return {
    ...sanitizeStudentBase(s),
    progressState: sanitizeProgressState(s.progressState),
  };
}

async function readStudentById(studentId) {
  if (!studentId) return null;
  const raw = await getRedis().hget(STUDENTS_HASH_KEY, studentId);
  const parsed = decryptFromRedis(raw, null);
  return parsed && typeof parsed === 'object' && parsed.studentId ? parsed : null;
}

async function readStudentIdsByIndex(targetKey) {
  if (!targetKey) return [];
  try {
    const raw = await getRedis().hget(STUDENT_INDEX_HASH_KEY, targetKey);
    if (!raw) return [];
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((id) => sanitizeStudentId(id)).filter(Boolean);
  } catch {
    return [];
  }
}

async function upsertStudentIndex(student) {
  if (!student || !student.studentId) return;
  const key = normNameClassKey(student.name, student.classCode);
  if (!key || key === '|') return;
  try {
    const cur = await readStudentIdsByIndex(key);
    if (!cur.includes(student.studentId)) {
      cur.push(student.studentId);
      await getRedis().hset(STUDENT_INDEX_HASH_KEY, { [key]: JSON.stringify(cur.slice(-15)) });
    }
  } catch {
    // Index-Pflege optional
  }
}

async function removeStudentFromIndex(student) {
  if (!student || !student.studentId) return;
  const key = normNameClassKey(student.name, student.classCode);
  if (!key || key === '|') return;
  try {
    const cur = await readStudentIdsByIndex(key);
    const next = cur.filter((id) => id !== student.studentId);
    if (next.length === 0) {
      await getRedis().hdel(STUDENT_INDEX_HASH_KEY, key);
    } else if (next.length !== cur.length) {
      await getRedis().hset(STUDENT_INDEX_HASH_KEY, { [key]: JSON.stringify(next) });
    }
  } catch {
    // Index-Bereinigung optional
  }
}

async function writeStudent(student, updateIndex = false) {
  if (!student || !student.studentId) return;
  await getRedis().hset(STUDENTS_HASH_KEY, {
    [student.studentId]: encryptForRedis(student),
  });
  if (updateIndex) {
    await upsertStudentIndex(student);
  }
}

async function deleteStudentById(studentId) {
  if (!studentId) return 0;
  const existing = await readStudentById(studentId).catch(() => null);
  const deleted = await getRedis().hdel(STUDENTS_HASH_KEY, studentId);
  if (existing) {
    await removeStudentFromIndex(existing);
  }
  return deleted;
}

async function readAllStudents() {
  const map = await getRedis().hgetall(STUDENTS_HASH_KEY);
  if (!map || typeof map !== 'object') return [];
  const list = [];
  for (const raw of Object.values(map)) {
    const stu = decryptFromRedis(raw, null);
    if (stu && typeof stu === 'object' && stu.studentId) {
      list.push(stu);
    }
  }
  return list;
}

async function writeAllStudentsBatch(students) {
  if (!Array.isArray(students) || students.length === 0) return;
  const batch = {};
  for (const stu of students) {
    if (stu && stu.studentId) {
      batch[stu.studentId] = encryptForRedis(stu);
    }
  }
  if (Object.keys(batch).length > 0) {
    await getRedis().hset(STUDENTS_HASH_KEY, batch);
  }
}

async function trimExcessStudents(students) {
  if (!Array.isArray(students) || students.length <= MAX_STUDENTS) return;
  const sorted = students
    .slice()
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  const excessIds = sorted
    .slice(MAX_STUDENTS)
    .map((s) => s.studentId)
    .filter(Boolean);
  if (excessIds.length > 0) {
    await getRedis().hdel(STUDENTS_HASH_KEY, ...excessIds);
  }
}

async function readTeacherAuth() {
  const raw = await getRedis().get(TEACHER_AUTH_KEY);
  const data = decryptFromRedis(raw, null);
  if (!data || typeof data !== 'object' || !data.pinSalt || !data.pinScrypt) {
    return null;
  }
  return data;
}

async function writeTeacherAuth(authObj) {
  await getRedis().set(TEACHER_AUTH_KEY, encryptForRedis(authObj));
}

async function requireTeacherAuth(request) {
  const token = request.headers.get('x-teacher-token') || '';
  const payload = verifySessionToken(token, 'teacher');
  if (!payload) return null;
  const auth = await readTeacherAuth();
  const expectedVer = auth?.updatedAt || 'default';
  if (payload.pinVer !== expectedVer) return null;
  return { payload, auth };
}

function verifyStudentRecordPin(record, pinDigits) {
  if (record.pinSalt && record.pinScrypt) {
    return verifyPin(pinDigits, record.pinSalt, record.pinScrypt);
  }
  if (record.pinHash) {
    return String(record.pinHash).toLowerCase() === legacyFnv1a(pinDigits).toLowerCase();
  }
  return false;
}

export async function GET(request) {
  const startedAt = performance.now();

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get('action') === 'locks') {
      const { locks, fromCache } = await readClassLocks(false);
      if (!fromCache) {
        await recordRedisCommands(1);
      }
      return Response.json(
        { ok: true, locks },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const teacherCtx = await requireTeacherAuth(request);
    if (!teacherCtx) {
      metric('stats.read', 1, { outcome: 'unauthorized' });
      return Response.json(
        { error: 'Lehrer-Anmeldung erforderlich.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const classFilter = sanitizeClassCode(searchParams.get('classCode') || '').toLowerCase();

    const [allStudents, locksRes] = await Promise.all([
      readAllStudents(),
      readClassLocks(true),
    ]);
    const classLocks = locksRes.locks;
    const estimatedBytes = Buffer.byteLength(JSON.stringify(allStudents), 'utf8');
    const redisQuota = await readRedisQuotaSnapshot(estimatedBytes).catch(() => null);
    await recordRedisCommands(3);

    let students = allStudents;
    if (classFilter && classFilter !== 'alle') {
      students = students.filter(
        (s) => typeof s.classCode === 'string' && s.classCode.toLowerCase() === classFilter
      );
    }

    const sanitized = students.map(sanitizeStudentForTeacher);
    sanitized.sort((a, b) => {
      if ((b.percentScore || 0) !== (a.percentScore || 0)) {
        return (b.percentScore || 0) - (a.percentScore || 0);
      }
      return (b.activeTimeTotalSec || 0) - (a.activeTimeTotalSec || 0);
    });

    metric('stats.read', 1, { outcome: 'success' });
    return Response.json(
      {
        mode: 'online',
        storage: 'upstash-redis-encrypted',
        encrypted: true,
        redisQuota,
        classLocks,
        students: sanitized,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Fehler beim Laden der Lehrer-Statistik:', error);
    metric('stats.read', 1, { outcome: 'error' });
    return Response.json(
      { error: 'Statistik konnte nicht geladen werden.' },
      { status: 500, headers: NO_STORE_HEADERS }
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

    if (action === 'teacherAuth') {
      const ip = getClientIp(request);
      const teacherRlBucket = `teacher:${ip}`;
      const rlStatus = await getRateLimitStatus(teacherRlBucket, 5, 300);
      if (!rlStatus.allowed) {
        metric('stats.teacher_auth', 1, { outcome: 'rate_limited' });
        return Response.json(
          {
            ok: false,
            error: `Zu viele Fehlversuche. Bitte warte ${Math.max(1, Math.ceil((rlStatus.retryAfterSec || 60) / 60))} Minuten und versuche es erneut.`,
          },
          {
            status: 429,
            headers: {
              ...NO_STORE_HEADERS,
              'Retry-After': String(rlStatus.retryAfterSec || 300),
            },
          }
        );
      }

      const pin = sanitizeTeacherPinInput(body?.pin || '');
      if (!pin) {
        await authFailDelay();
        await recordRateLimitHit(teacherRlBucket, 5, 300);
        return Response.json(
          { ok: false, error: 'Bitte gültige Lehrer-PIN eingeben.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      let auth = await readTeacherAuth();
      if (!auth) {
        if (pin !== DEFAULT_TEACHER_PIN) {
          await authFailDelay();
          await recordRateLimitHit(teacherRlBucket, 5, 300);
          metric('stats.teacher_auth', 1, { outcome: 'failed' });
          return Response.json(
            { ok: false, error: 'Falsche Lehrer-PIN. Bitte erneut versuchen.' },
            { status: 401, headers: NO_STORE_HEADERS }
          );
        }
        const hashed = hashPin(pin);
        auth = {
          pinSalt: hashed.salt,
          pinScrypt: hashed.hash,
          updatedAt: new Date().toISOString(),
        };
        await writeTeacherAuth(auth);
      } else if (!verifyPin(pin, auth.pinSalt, auth.pinScrypt)) {
        await authFailDelay();
        await recordRateLimitHit(teacherRlBucket, 5, 300);
        metric('stats.teacher_auth', 1, { outcome: 'failed' });
        return Response.json(
          { ok: false, error: 'Falsche Lehrer-PIN. Bitte erneut versuchen.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      await clearRateLimit(teacherRlBucket);
      const teacherToken = signSessionToken(
        { role: 'teacher', pinVer: auth.updatedAt || 'default' },
        TOKEN_TTL_SEC
      );
      await recordRedisCommands(2);
      metric('stats.teacher_auth', 1, { outcome: 'success' });
      return Response.json(
        { ok: true, teacherToken, encrypted: true },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'setLocks') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
      const { locks: prevLocks } = await readClassLocks(true);
      const targetClass = sanitizeClassCode(body?.classCode || '').toLowerCase();
      const nextTabs = sanitizeLocksMap(body?.lockedTabs);
      const nextConfig = {
        lockedTabs: targetClass && targetClass !== 'alle' ? prevLocks.lockedTabs : nextTabs,
        byClass: { ...(prevLocks.byClass || {}) },
        updatedAt: new Date().toISOString(),
      };
      if (targetClass && targetClass !== 'alle') {
        nextConfig.byClass[targetClass] = nextTabs;
      }
      const savedLocks = await writeClassLocks(nextConfig);
      await recordRedisCommands(2);
      metric('stats.set_locks', 1, { scope: targetClass || 'all' });
      return Response.json(
        { ok: true, locks: savedLocks },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'changeTeacherPin') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const newPin = sanitizeTeacherPinInput(body?.newPin || '');
      if (!newPin) {
        return Response.json(
          { error: 'Neue Lehrer-PIN muss zwischen 4 und 24 Zeichen lang sein.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const hashed = hashPin(newPin);
      const auth = {
        pinSalt: hashed.salt,
        pinScrypt: hashed.hash,
        updatedAt: new Date().toISOString(),
      };
      await writeTeacherAuth(auth);

      const teacherToken = signSessionToken(
        { role: 'teacher', pinVer: auth.updatedAt },
        TOKEN_TTL_SEC
      );
      metric('stats.teacher_pin_change', 1, { outcome: 'success' });
      return Response.json(
        { ok: true, teacherToken },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'resetPin') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const targetId = sanitizeStudentId(body?.studentId);
      if (!targetId) {
        return Response.json(
          { error: 'Ungültige Schüler-ID für PIN-Reset.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const pinResetPending = Boolean(body?.pinResetPending);
      const newPinDigits = pinResetPending ? '' : sanitizeStudentPin(body?.newPin || '');
      if (!pinResetPending && !newPinDigits) {
        return Response.json(
          { error: 'Ungültige 4-stellige PIN.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const existing = await readStudentById(targetId);
      if (!existing) {
        return Response.json(
          { error: 'Schülerkonto nicht gefunden.' },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      }

      const nowIso = new Date().toISOString();
      const hashed = pinResetPending ? { salt: '', hash: '' } : hashPin(newPinDigits);
      const updatedStudent = {
        ...existing,
        pinSalt: hashed.salt,
        pinScrypt: hashed.hash,
        pinHash: '',
        pinResetPending,
        pinUpdatedAt: nowIso,
        updatedAt: nowIso,
      };
      await writeStudent(updatedStudent);

      metric('stats.pin_reset', 1, { mode: pinResetPending ? 'clear' : 'set' });
      return Response.json(
        { ok: true, student: sanitizeStudentForTeacher(updatedStudent) },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'resetProgress') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const targetId = sanitizeStudentId(body?.studentId);
      if (!targetId) {
        return Response.json(
          { error: 'Ungültige Schüler-ID.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const existing = await readStudentById(targetId);
      if (!existing) {
        return Response.json(
          { ok: true, skipped: true },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }

      const nowIso = new Date().toISOString();
      const zeroedStudent = createZeroedStudentProgress(existing, nowIso);
      await writeStudent(zeroedStudent);

      metric('stats.progress_reset', 1, { scope: 'single' });
      return Response.json(
        { ok: true, student: sanitizeStudentForTeacher(zeroedStudent) },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'resetAllProgress') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const students = await readAllStudents();
      const nowIso = new Date().toISOString();
      const resetStudents = students.map((s) => createZeroedStudentProgress(s, nowIso));
      await writeAllStudentsBatch(resetStudents);

      metric('stats.progress_reset', 1, { scope: 'all' });
      return Response.json(
        {
          ok: true,
          count: resetStudents.length,
          students: resetStudents.map(sanitizeStudentForTeacher),
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'deleteStudent') {
      const teacherCtx = await requireTeacherAuth(request);
      if (!teacherCtx) {
        return Response.json(
          { error: 'Lehrer-Anmeldung erforderlich.' },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }

      const targetId = sanitizeStudentId(body?.studentId);
      if (!targetId) {
        return Response.json(
          { error: 'Ungültige Schüler-ID.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const deletedCount = await deleteStudentById(targetId);
      if (!deletedCount) {
        return Response.json(
          { error: 'Schülerkonto nicht gefunden.' },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      }
      const remainingCount = await getRedis().hlen(STUDENTS_HASH_KEY);

      metric('stats.student_delete', 1, { outcome: 'success' });
      return Response.json(
        { ok: true, deletedStudentId: targetId, remainingCount },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    if (action === 'login') {
      const name = sanitizeText(body?.name, 22, '');
      const classCode = sanitizeClassCode(body?.classCode || '');
      const pinDigits = sanitizeStudentPin(body?.pin || '');
      const fallbackId = sanitizeStudentId(body?.fallbackStudentId);

      if (name.length < 2 || !pinDigits) {
        return Response.json(
          { ok: false, error: 'Bitte Name und gültige 4-stellige Zahlen-PIN angeben.' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      const ip = getClientIp(request);
      const targetKey = normNameClassKey(name, classCode);
      const accountRlBucket = `student:${ip}:${targetKey}`;
      const ipRlBucket = `studentip:${ip}`;
      const [acctRl, ipRl] = await Promise.all([
        getRateLimitStatus(accountRlBucket, 6, 300),
        getRateLimitStatus(ipRlBucket, 25, 300),
      ]);
      if (!acctRl.allowed || !ipRl.allowed) {
        const retrySec = Math.max(acctRl.retryAfterSec || 0, ipRl.retryAfterSec || 0, 60);
        metric('stats.student_login', 1, { status: 'rate_limited' });
        return Response.json(
          {
            ok: false,
            error: `Zu viele Fehlversuche bei der PIN-Eingabe. Bitte warte ${Math.max(1, Math.ceil(retrySec / 60))} Minuten.`,
          },
          {
            status: 429,
            headers: {
              ...NO_STORE_HEADERS,
              'Retry-After': String(retrySec),
            },
          }
        );
      }

      const indexedIds = await readStudentIdsByIndex(targetKey);
      let students = [];
      let loadedAllStudents = false;
      if (indexedIds.length > 0) {
        const idsToFetch = fallbackId && !indexedIds.includes(fallbackId)
          ? [...indexedIds, fallbackId]
          : indexedIds;
        const fetched = await Promise.all(idsToFetch.map((id) => readStudentById(id)));
        students = fetched.filter(Boolean);
      }
      if (students.length === 0) {
        students = await readAllStudents();
        loadedAllStudents = true;
      }

      const nowIso = new Date().toISOString();

      const pendingIdx = students.findIndex(
        (s) => normNameClassKey(s.name, s.classCode) === targetKey && s.pinResetPending === true
      );
      if (pendingIdx >= 0) {
        const hashed = hashPin(pinDigits);
        const updatedStu = {
          ...students[pendingIdx],
          pinSalt: hashed.salt,
          pinScrypt: hashed.hash,
          pinHash: '',
          pinResetPending: false,
          pinUpdatedAt: nowIso,
          updatedAt: nowIso,
        };
        await writeStudent(updatedStu, true);
        await clearRateLimit(accountRlBucket);
        const studentToken = signSessionToken(
          {
            role: 'student',
            sid: updatedStu.studentId,
            pinVer: updatedStu.pinUpdatedAt || '',
            name: updatedStu.name,
            cls: updatedStu.classCode || '',
          },
          TOKEN_TTL_SEC
        );
        metric('stats.student_login', 1, { status: 'pin_reset_completed' });
        return Response.json(
          {
            ok: true,
            status: 'pin_reset_completed',
            student: sanitizeStudentForClient(updatedStu),
            studentToken,
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }

      const matchingIndices = [];
      students.forEach((s, idx) => {
        if (normNameClassKey(s.name, s.classCode) === targetKey) {
          matchingIndices.push(idx);
        }
      });

      let matchedIdx = -1;
      for (const idx of matchingIndices) {
        if (verifyStudentRecordPin(students[idx], pinDigits)) {
          matchedIdx = idx;
          break;
        }
      }

      if (matchedIdx >= 0) {
        let stu = students[matchedIdx];
        if (!stu.pinScrypt) {
          const upgraded = hashPin(pinDigits);
          stu = {
            ...stu,
            pinSalt: upgraded.salt,
            pinScrypt: upgraded.hash,
            pinHash: '',
            pinUpdatedAt: stu.pinUpdatedAt || nowIso,
          };
          await writeStudent(stu, true);
        } else if (loadedAllStudents) {
          await upsertStudentIndex(stu);
        }
        await clearRateLimit(accountRlBucket);
        const studentToken = signSessionToken(
          {
            role: 'student',
            sid: stu.studentId,
            pinVer: stu.pinUpdatedAt || '',
            name: stu.name,
            cls: stu.classCode || '',
          },
          TOKEN_TTL_SEC
        );
        metric('stats.student_login', 1, { status: 'matched' });
        return Response.json(
          {
            ok: true,
            status: 'matched',
            student: sanitizeStudentForClient(stu),
            studentToken,
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }

      const fallbackIdx = fallbackId ? students.findIndex((s) => s.studentId === fallbackId) : -1;
      if (fallbackIdx >= 0) {
        const existing = students[fallbackIdx];
        if (verifyStudentRecordPin(existing, pinDigits)) {
          let stu = existing;
          if (!stu.pinScrypt) {
            const upgraded = hashPin(pinDigits);
            stu = {
              ...stu,
              pinSalt: upgraded.salt,
              pinScrypt: upgraded.hash,
              pinHash: '',
              pinUpdatedAt: stu.pinUpdatedAt || nowIso,
            };
            await writeStudent(stu, true);
          } else if (loadedAllStudents) {
            await upsertStudentIndex(stu);
          }
          await clearRateLimit(accountRlBucket);
          const studentToken = signSessionToken(
            {
              role: 'student',
              sid: stu.studentId,
              pinVer: stu.pinUpdatedAt || '',
              name: stu.name,
              cls: stu.classCode || '',
            },
            TOKEN_TTL_SEC
          );
          return Response.json(
            {
              ok: true,
              status: 'legacy_matched',
              student: sanitizeStudentForClient(stu),
              studentToken,
            },
            { status: 200, headers: NO_STORE_HEADERS }
          );
        }
        await authFailDelay();
        await Promise.all([
          recordRateLimitHit(accountRlBucket, 6, 300),
          recordRateLimitHit(ipRlBucket, 25, 300),
        ]);
        return Response.json(
          {
            ok: false,
            status: 'pin_revoked',
            error: 'Deine bisherige PIN wurde von der Lehrkraft zurückgesetzt. Bitte gib deine neue 4-stellige PIN ein.',
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }

      if (matchingIndices.length > 0) {
        await authFailDelay();
        await Promise.all([
          recordRateLimitHit(accountRlBucket, 6, 300),
          recordRateLimitHit(ipRlBucket, 25, 300),
        ]);
        metric('stats.student_login', 1, { status: 'wrong_pin' });
        return Response.json(
          {
            ok: false,
            status: 'wrong_pin',
            error: 'Falsche PIN für dieses Schülerkonto. Falls jemand in deiner Klasse denselben Namen hat, ergänze bitte z. B. den Nachnamensbuchstaben („Lukas M.“).',
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }

      const hashed = hashPin(pinDigits);
      const newStudentId = randomStudentId();
      const created = createZeroedStudentProgress(
        {
          studentId: newStudentId,
          name,
          classCode,
          pinSalt: hashed.salt,
          pinScrypt: hashed.hash,
          pinHash: '',
          pinResetPending: false,
          pinUpdatedAt: nowIso,
        },
        nowIso
      );
      created.progressResetAt = '';

      await writeStudent(created, true);
      if (!loadedAllStudents) {
        students = await readAllStudents();
      }
      await trimExcessStudents(students.some((s) => s.studentId === created.studentId) ? students : [created, ...students]);
      await recordRedisCommands(2);
      await clearRateLimit(accountRlBucket);

      const studentToken = signSessionToken(
        {
          role: 'student',
          sid: created.studentId,
          pinVer: created.pinUpdatedAt,
          name: created.name,
          cls: created.classCode || '',
        },
        TOKEN_TTL_SEC
      );
      metric('stats.student_login', 1, { status: 'new' });
      return Response.json(
        {
          ok: true,
          status: 'new',
          studentId: created.studentId,
          student: sanitizeStudentForClient(created),
          studentToken,
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    // Default: authenticated student progress sync
    const studentTokenHeader = request.headers.get('x-student-token') || '';
    const tokenPayload = verifySessionToken(studentTokenHeader, 'student');
    const studentId = sanitizeStudentId(body?.studentId);

    if (!studentId) {
      metric('stats.sync', 1, { outcome: 'invalid' });
      return Response.json(
        { error: 'Ungültige Schüler-ID.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!tokenPayload || tokenPayload.sid !== studentId) {
      metric('stats.sync', 1, { outcome: 'unauthorized' });
      return Response.json(
        {
          ok: false,
          sessionExpired: true,
          error: 'Sitzung abgelaufen oder ungültig. Bitte melde dich erneut mit Name & PIN an.',
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const prev = await readStudentById(studentId);
    if (!prev) {
      metric('stats.sync', 1, { outcome: 'account_deleted' });
      return Response.json(
        {
          ok: false,
          accountDeleted: true,
          error: 'Dieses Schülerkonto wurde von der Lehrkraft gelöscht.',
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
    if (prev.pinResetPending || (prev.pinUpdatedAt || '') !== (tokenPayload.pinVer || '')) {
      metric('stats.sync', 1, { outcome: 'pin_changed' });
      return Response.json(
        {
          ok: false,
          pinChanged: true,
          error: 'Deine PIN wurde von der Lehrkraft geändert. Bitte melde dich neu an.',
        },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const incomingAckResetAt = sanitizeText(body?.ackResetAt || '', 32, '');
    const isReset = body?.reset === true;
    const prevResetAt = sanitizeText(prev.progressResetAt || '', 32, '');

    if (prevResetAt && !isReset && (!incomingAckResetAt || incomingAckResetAt < prevResetAt)) {
      metric('stats.sync', 1, { outcome: 'force_local_reset' });
      return Response.json(
        {
          ok: true,
          forceLocalReset: true,
          progressResetAt: prevResetAt,
          student: sanitizeStudentForClient(prev),
        },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }

    const nowIso = new Date().toISOString();
    const incomingFinalTest = sanitizeFinalTest(body?.finalTest);
    const incomingComputed = recomputeBreakdownAndScore(body?.breakdown, incomingFinalTest);
    const incomingTimeByTab = sanitizeTimeByTab(body?.activeTimeByTab);
    const incomingVisitLog = sanitizeVisitLog(body?.visitLog);
    const hasQuizWrongArray = Array.isArray(body?.quizWrongIds);
    const incomingQuizWrong = isReset ? [] : hasQuizWrongArray ? sanitizeWrongIds(body.quizWrongIds, 15) : null;
    const incomingProgressState = isReset ? null : sanitizeProgressState(body?.progressState);

    let savedStudent;
    if (isReset) {
      savedStudent = {
        ...prev,
        name: prev.name || 'Spieler/in',
        classCode: prev.classCode || '',
        percentScore: incomingComputed.percentScore,
        breakdown: incomingComputed.breakdown,
        activeTimeTotalSec: clampInt(body?.activeTimeTotalSec, 0, 86400),
        activeTimeByTab: incomingTimeByTab,
        visitLog: incomingVisitLog,
        finalTest: incomingFinalTest,
        quizWrongIds: [],
        progressState: null,
        rank: sanitizeText(body?.rank, 32, 'Augen-Neuling'),
        progressResetAt: nowIso,
        updatedAt: nowIso,
      };
    } else {
      const prevFinalTest = sanitizeFinalTest(prev.finalTest);
      const mergedFinalTest = mergeFinalTest(prevFinalTest, incomingFinalTest);
      const prevComputed = recomputeBreakdownAndScore(prev.breakdown, prevFinalTest);
      const prevBd = prevComputed.breakdown;
      const inBd = incomingComputed.breakdown;
      const bestQuiz =
        prevBd.bestQuizScore === null
          ? inBd.bestQuizScore
          : inBd.bestQuizScore === null
            ? prevBd.bestQuizScore
            : Math.max(prevBd.bestQuizScore, inBd.bestQuizScore);

      const mergedCounts = {
        exploredCount: Math.max(prevBd.exploredCount, inBd.exploredCount),
        challengeCompleted: prevBd.challengeCompleted || inBd.challengeCompleted,
        labsCount: Math.max(prevBd.labsCount, inBd.labsCount),
        expCount: Math.max(prevBd.expCount, inBd.expCount),
        bestQuizScore: bestQuiz,
        escapeStations: Math.max(prevBd.escapeStations, inBd.escapeStations),
        escapeCompleted: prevBd.escapeCompleted || inBd.escapeCompleted,
        badgesCount: Math.max(prevBd.badgesCount, inBd.badgesCount),
        xp: Math.max(prevBd.xp, inBd.xp),
      };
      const mergedComputed = recomputeBreakdownAndScore(mergedCounts, mergedFinalTest);

      const prevTime = sanitizeTimeByTab(prev.activeTimeByTab);
      const mergedTime = {};
      VALID_TABS.forEach((tab) => {
        mergedTime[tab] = Math.max(prevTime[tab] || 0, incomingTimeByTab[tab] || 0);
      });

      savedStudent = {
        ...prev,
        name: prev.name || 'Spieler/in',
        classCode: prev.classCode || '',
        progressResetAt: prevResetAt,
        percentScore: mergedComputed.percentScore,
        breakdown: mergedComputed.breakdown,
        activeTimeTotalSec: Math.max(
          clampInt(prev.activeTimeTotalSec, 0, 86400),
          clampInt(body?.activeTimeTotalSec, 0, 86400)
        ),
        activeTimeByTab: mergedTime,
        visitLog: mergeVisitLogs(sanitizeVisitLog(prev.visitLog), incomingVisitLog),
        finalTest: mergedFinalTest,
        quizWrongIds: incomingQuizWrong !== null ? incomingQuizWrong : sanitizeWrongIds(prev.quizWrongIds, 15),
        progressState: incomingProgressState || prev.progressState || null,
        rank: sanitizeText(body?.rank, 32, prev.rank || 'Augen-Neuling'),
        updatedAt: nowIso,
      };
    }

    const unchanged =
      !isReset &&
      JSON.stringify({
        name: prev.name,
        classCode: prev.classCode,
        percentScore: prev.percentScore,
        breakdown: prev.breakdown,
        activeTimeTotalSec: prev.activeTimeTotalSec,
        activeTimeByTab: prev.activeTimeByTab,
        visitLog: prev.visitLog,
        finalTest: prev.finalTest,
        quizWrongIds: prev.quizWrongIds,
        progressState: prev.progressState,
        rank: prev.rank,
      }) ===
        JSON.stringify({
          name: savedStudent.name,
          classCode: savedStudent.classCode,
          percentScore: savedStudent.percentScore,
          breakdown: savedStudent.breakdown,
          activeTimeTotalSec: savedStudent.activeTimeTotalSec,
          activeTimeByTab: savedStudent.activeTimeByTab,
          visitLog: savedStudent.visitLog,
          finalTest: savedStudent.finalTest,
          quizWrongIds: savedStudent.quizWrongIds,
          progressState: savedStudent.progressState,
          rank: savedStudent.rank,
        });

    if (!unchanged) {
      await writeStudent(savedStudent);
      await recordRedisCommands(2);
    } else {
      await recordRedisCommands(1);
    }

    const { locks: classLocks } = await readClassLocks(false);
    metric('stats.sync', 1, { outcome: unchanged ? 'unchanged' : 'success' });
    return Response.json(
      {
        ok: true,
        skippedWrite: unchanged,
        classLocks,
        student: sanitizeStudentForClient(unchanged ? prev : savedStudent),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Fehler beim Speichern der Schüler-Statistik:', error);
    metric('stats.sync', 1, { outcome: 'error' });
    return Response.json(
      { error: 'Statistik konnte nicht gespeichert werden.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  } finally {
    metric('stats.duration_ms', performance.now() - startedAt, { operation: 'post' });
  }
}
