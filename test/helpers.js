// Fake Google: answers the token endpoint and the Classroom REST API, no network.
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({
  client_id: 'id',
  client_secret: 'secret',
  refresh_token: 'refresh',
  due_soon_hours: 48,
});

export const NOW = Date.parse('2026-03-10T12:00:00Z');

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

export function fakeGoogle({ failToken = false, extraWork = [] } = {}) {
  const calls = [];
  const signals = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push(String(url));
    signals.push(options.signal);
    if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
      return failToken ? json({}, 400) : json({ access_token: 'tok', expires_in: 3600 });
    }
    if (url.includes('/studentSubmissions')) {
      return json({
        studentSubmissions: [
          { courseWorkId: 'w3', state: 'TURNED_IN' },
          { courseWorkId: 'w1', state: 'NEW' },
        ],
      });
    }
    if (url.includes('/courseWork')) {
      return json({
        courseWork: [
          // overdue
          {
            id: 'w1',
            title: 'Essay',
            dueDate: { year: 2026, month: 3, day: 9 },
            dueTime: { hours: 8 },
            alternateLink: 'https://classroom.google.com/c/1/a/w1',
          },
          // due soon (tomorrow, no time = end of day)
          { id: 'w2', title: 'Maths', dueDate: { year: 2026, month: 3, day: 11 } },
          // already turned in
          { id: 'w3', title: 'Done', dueDate: { year: 2026, month: 3, day: 11 } },
          // far away
          { id: 'w4', title: 'Project', dueDate: { year: 2026, month: 4, day: 1 } },
          // no deadline
          { id: 'w5', title: 'Reading' },
          ...extraWork,
        ],
      });
    }
    if (url.includes('/courses?')) {
      return json({ courses: [{ id: 'c1', name: 'History' }] });
    }
    return json({}, 404);
  };
  return { fetchImpl, calls, signals };
}
