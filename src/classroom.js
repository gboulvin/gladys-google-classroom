// -----------------------------------------------------------------------------
// Google Classroom client (REST API v1, student view) and assignment maths.
//
// Access is OAuth 2.0: the user creates their own OAuth client and gives a
// refresh token (scopes `classroom.courses.readonly` and
// `classroom.coursework.me.readonly`); the short-lived access token is derived
// from it here and kept in memory only. Tokens are never logged.
// -----------------------------------------------------------------------------

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_URL = 'https://classroom.googleapis.com/v1';

// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this deadline instead.
export const REQUEST_TIMEOUT_MS = 15_000;

// Submission states meaning "the student has handed it in".
const DONE_STATES = new Set(['TURNED_IN', 'RETURNED']);

let cachedToken = null;

/** Forget the cached access token (tests, or after a config change). */
export function resetTokenCache() {
  cachedToken = null;
}

async function getAccessToken(config, fetchImpl) {
  if (
    cachedToken &&
    cachedToken.key === config.refresh_token &&
    cachedToken.expiresAt > Date.now()
  ) {
    return cachedToken.value;
  }
  const response = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: config.client_id,
      client_secret: config.client_secret,
      refresh_token: config.refresh_token,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Google refused the credentials (HTTP ${response.status})`);
  }
  const { access_token: value, expires_in: expiresIn } = await response.json();
  // Renew a minute early so a token never expires mid-sync.
  cachedToken = {
    key: config.refresh_token,
    value,
    expiresAt: Date.now() + (Number(expiresIn ?? 3600) - 60) * 1000,
  };
  return value;
}

// Read every page of a list endpoint, `field` being the array of the response.
async function listAll(path, params, field, token, fetchImpl) {
  const items = [];
  let pageToken;
  do {
    const query = new URLSearchParams(params);
    if (pageToken) query.set('pageToken', pageToken);
    const response = await fetchImpl(`${API_URL}${path}?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Google Classroom API error (HTTP ${response.status})`);
    }
    const page = await response.json();
    items.push(...(page[field] ?? []));
    pageToken = page.nextPageToken;
  } while (pageToken);
  return items;
}

/**
 * Convert the API due date/time (UTC) to an ISO string, or null without
 * deadline. A date without time means the end of that day.
 */
export function dueToIso(dueDate, dueTime) {
  if (!dueDate?.year) return null;
  const { hours = 0, minutes = 0 } = dueTime ?? {};
  const [h, m] = dueTime ? [hours, minutes] : [23, 59];
  return new Date(Date.UTC(dueDate.year, dueDate.month - 1, dueDate.day, h, m)).toISOString();
}

/**
 * Read the open assignments of the active courses of the student.
 * @returns {Promise<Array<{id, courseId, course, title, dueAt, link}>>}
 */
export async function fetchAssignments(config, fetchImpl = globalThis.fetch) {
  const token = await getAccessToken(config, fetchImpl);
  const courses = await listAll(
    '/courses',
    { studentId: 'me', courseStates: 'ACTIVE' },
    'courses',
    token,
    fetchImpl,
  );
  const perCourse = await Promise.all(
    courses.map(async (course) => {
      const [work, submissions] = await Promise.all([
        listAll(`/courses/${course.id}/courseWork`, {}, 'courseWork', token, fetchImpl),
        listAll(
          `/courses/${course.id}/courseWork/-/studentSubmissions`,
          { userId: 'me' },
          'studentSubmissions',
          token,
          fetchImpl,
        ),
      ]);
      const done = new Set(
        submissions.filter((s) => DONE_STATES.has(s.state)).map((s) => s.courseWorkId),
      );
      return work
        .filter((w) => !done.has(w.id))
        .map((w) => ({
          id: `${course.id}:${w.id}`,
          courseId: course.id,
          course: course.name,
          title: w.title,
          dueAt: dueToIso(w.dueDate, w.dueTime),
          link: w.alternateLink ?? null,
        }));
    }),
  );
  return perCourse.flat();
}

/** Counters of the open assignments, relative to `now` (a Date or a number). */
export function summarize(assignments, config, now = Date.now()) {
  const limit = now + config.due_soon_hours * 3_600_000;
  const overdue = assignments.filter((a) => a.dueAt && Date.parse(a.dueAt) < now);
  const dueSoon = assignments.filter((a) => {
    const due = a.dueAt ? Date.parse(a.dueAt) : NaN;
    return due >= now && due <= limit;
  });
  return { pending: assignments.length, dueSoon, overdue };
}

/** Assignments sorted by deadline (those without deadline last). */
export function sortByDue(assignments) {
  return [...assignments].sort(
    (a, b) =>
      (a.dueAt ? Date.parse(a.dueAt) : Infinity) - (b.dueAt ? Date.parse(b.dueAt) : Infinity),
  );
}
