// ============================================================
// Learning engine (pure, DOM-free): spaced review, practice
// sessions, weekly rhythm, learning paths, option shuffling.
// Dates are local-calendar keys, 'YYYY-MM-DD', so they sort as text.
// ============================================================

export const INTERVALS = [1, 3, 7, 16, 35, 90];   // days until the next review, by box
export const SESSION_SIZE = 8;
export const WEEK_TARGET = 3;                      // active days that make a "kept" week

/* ---------------- dates ---------------- */
export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
export function weekStart(key) {                   // Monday
  const [y, m, d] = key.split('-').map(Number);
  return addDays(key, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

/* ---------------- progress shape ---------------- */
export const emptyProgress = () => ({ lessons: {}, quizzes: {}, last: null, review: {}, days: {}, shots: {}, track: null });
export const normalizeProgress = (p) => {
  const out = emptyProgress();
  for (const k of Object.keys(out)) if (p && p[k] != null) out[k] = p[k];
  return out;
};

/* ---------------- spaced review ---------------- */
// card = { b: box, d: due day, t: last-answer timestamp }
export function grade(card, correct, today, now = Date.now()) {
  if (!correct) return { b: 0, d: addDays(today, INTERVALS[0]), t: now };
  if (!card) return { b: 1, d: addDays(today, INTERVALS[1]), t: now };
  if (card.d > today) return card;                 // early repeats don't inflate the gap
  const b = Math.min(card.b + 1, INTERVALS.length - 1);
  return { b, d: addDays(today, INTERVALS[b]), t: now };
}

// A card is in play once its lesson is finished or it has been answered before.
export const inPlay = (cards, progress) =>
  cards.filter(c => progress.review[c.id] || progress.lessons[`${c.mod}/${c.lesson}`]);

export function practiceQueue(cards, progress, today) {
  const pool = inPlay(cards, progress);
  const due = pool.filter(c => progress.review[c.id] && progress.review[c.id].d <= today)
    .sort((a, b) => progress.review[a.id].b - progress.review[b.id].b || (progress.review[a.id].d < progress.review[b.id].d ? -1 : 1));
  const fresh = pool.filter(c => !progress.review[c.id]);
  return { due, fresh, session: [...due, ...fresh].slice(0, SESSION_SIZE) };
}

export function nextDue(progress) {
  const days = Object.values(progress.review).map(c => c.d).sort();
  return days[0] || null;
}

/* ---------------- weekly rhythm ---------------- */
export function weekStrip(days, today) {
  const start = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const key = addDays(start, i);
    return { key, on: !!days[key], today: key === today };
  });
}
const activeInWeek = (days, start) => Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter(k => days[k]).length;

// Consecutive kept weeks. The current week counts once kept and never breaks the run.
export function weeksKept(days, today, target = WEEK_TARGET) {
  let start = weekStart(today);
  let n = activeInWeek(days, start) >= target ? 1 : 0;
  for (start = addDays(start, -7); activeInWeek(days, start) >= target; start = addDays(start, -7)) n++;
  return n;
}

/* ---------------- paths ---------------- */
export const nextInTrack = (track, progress) => track.lessons.find(k => !progress.lessons[k]) || null;
export const trackDone = (track, progress) => track.lessons.filter(k => progress.lessons[k]).length;

/* ---------------- quiz options ---------------- */
export function shuffleOptions(q, rnd = Math.random) {
  const opts = q.options.map((text, i) => ({ text, correct: i === q.answer }));
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return opts;
}
