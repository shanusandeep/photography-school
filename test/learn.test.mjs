import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, addDays, weekStart, weekStrip, weeksKept, practiceQueue, normalizeProgress, nextInTrack, shuffleOptions, SESSION_SIZE } from '../js/learn/core.js';
import { CARDS, TRACKS, QUIZ_LESSONS, SHOT_CHECKS } from '../js/data/learn.js';
import { MODULES, getLesson } from '../js/data/index.js';
import { readExif, exifLine, measure, observe } from '../js/learn/photo.js';

const T = '2026-03-04';                            // a Wednesday

test('dates cross months and years; weeks start on Monday', () => {
  assert.equal(addDays('2026-02-27', 2), '2026-03-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(weekStart(T), '2026-03-02');
  assert.equal(weekStart('2026-03-08'), '2026-03-02');
  assert.equal(weekStrip({ [T]: 1 }, T).filter(d => d.on && d.today).length, 1);
});

test('reviews spread out when right, return tomorrow when wrong', () => {
  let c = grade(null, true, T);
  assert.equal(c.d, addDays(T, 3));
  assert.equal(grade(c, true, T), c, 'answering early does not extend the gap');
  c = grade(c, true, c.d);
  assert.equal(c.d, addDays(addDays(T, 3), 7));
  c = grade(c, false, c.d);
  assert.equal(c.b, 0); assert.equal(c.d, addDays(addDays(T, 10), 1));
  for (let i = 0; i < 12; i++) c = grade(c, true, c.d);
  assert.equal(c.b, 5, 'box is capped');
});

test('practice draws only on finished lessons, due and weakest first', () => {
  const p = normalizeProgress(null);
  assert.equal(practiceQueue(CARDS, p, T).session.length, 0);
  for (const k of TRACKS[0].lessons) p.lessons[k] = true;
  p.review['light:q0'] = { b: 3, d: T, t: 1 };
  p.review['focus:q0'] = { b: 0, d: T, t: 1 };
  p.review['focus:q1'] = { b: 0, d: addDays(T, 1), t: 1 };
  const q = practiceQueue(CARDS, p, T);
  assert.deepEqual(q.due.map(c => c.id), ['focus:q0', 'light:q0']);
  assert.equal(q.session.length, SESSION_SIZE);
  assert.ok(!q.session.some(c => c.id === 'focus:q1'));
});

test('a week needs three days, and the current week never breaks the run', () => {
  const days = {};
  for (const n of [-7, -6, -5, -14, -13, -12]) days[addDays('2026-03-02', n)] = 1;
  assert.equal(weeksKept(days, T), 2);
  for (const n of [0, 1, 2]) days[addDays('2026-03-02', n)] = 1;
  assert.equal(weeksKept(days, T), 3);
  assert.equal(weeksKept({}, T), 0);
});

test('every card, path and checklist points at real content', () => {
  assert.equal(new Set(CARDS.map(c => c.id)).size, CARDS.length);
  for (const m of MODULES) { assert.equal(QUIZ_LESSONS[m.id].length, m.quiz.length); assert.equal(SHOT_CHECKS[m.id].length, 3); }
  for (const c of CARDS) { assert.ok(getLesson(c.mod, c.lesson), c.id); assert.ok(c.options[c.answer] && c.why, c.id); }
  for (const t of TRACKS) for (const k of t.lessons) assert.ok(getLesson(...k.split('/')), k);
  assert.equal(nextInTrack(TRACKS[1], normalizeProgress({ lessons: { [TRACKS[1].lessons[0]]: true } })), TRACKS[1].lessons[1]);
  for (const o of [observe({ mean: 10, range: 10, white: 50, black: 50, warm: 90 }, { s: .1, fl: 100, iso: 6400, f: 22 }), observe({ mean: 250, range: 200, white: 0, black: 0, warm: -90 })].flat()) assert.ok(getLesson(...o.lesson.split('/')), o.lesson);
});

test('shuffling keeps exactly one right answer and uses every position', () => {
  const q = CARDS[0], seen = new Set();
  for (let i = 0; i < 300; i++) {
    const o = shuffleOptions(q);
    assert.equal(o.filter(x => x.correct).length, 1);
    assert.equal(o.find(x => x.correct).text, q.options[q.answer]);
    seen.add(o.findIndex(x => x.correct));
  }
  assert.equal(seen.size, q.options.length);
});

// a minimal JPEG header with an Exif block, in either byte order
export function exifJpeg(le) {
  const b = new ArrayBuffer(200), v = new DataView(b), base = 12;
  v.setUint16(0, 0xffd8); v.setUint16(2, 0xffe1); v.setUint16(4, 190); v.setUint32(6, 0x45786966);
  v.setUint16(base, le ? 0x4949 : 0x4d4d); v.setUint16(base + 2, 42, le); v.setUint32(base + 4, 8, le);
  const entry = (o, tag, type, val) => { v.setUint16(base + o, tag, le); v.setUint16(base + o + 2, type, le); v.setUint32(base + o + 4, 1, le); type === 3 ? v.setUint16(base + o + 8, val, le) : v.setUint32(base + o + 8, val, le); };
  v.setUint16(base + 8, 1, le); entry(10, 0x8769, 4, 30);
  v.setUint16(base + 30, 5, le);
  entry(32, 0x829a, 5, 110); entry(44, 0x829d, 5, 118); entry(56, 0x8827, 3, 400); entry(68, 0x920a, 5, 126); entry(80, 0xa405, 3, 75);
  [[110, 1, 60], [118, 28, 10], [126, 50, 1]].forEach(([o, n, d]) => { v.setUint32(base + o, n, le); v.setUint32(base + o + 4, d, le); });
  return b;
}
test('EXIF is read in both byte orders; bad files give nothing', () => {
  for (const le of [true, false]) assert.equal(exifLine(readExif(exifJpeg(le))), 'f/2.8 · 1/60s · ISO 400 · 75mm equiv.');
  assert.deepEqual(readExif(new ArrayBuffer(4)), {});
  assert.deepEqual(readExif(exifJpeg(true).slice(0, 40)), {});
});

test('tone reading: clipping, balance and a clean frame', () => {
  const px = (...cols) => Uint8ClampedArray.from(cols.flatMap(([c, n]) => Array.from({ length: n }, () => [...c, 255]).flat()));
  const m = measure(px([[255, 255, 255], 10], [[0, 0, 0], 10], [[128, 128, 128], 80]));
  assert.equal(m.white, 10); assert.equal(m.black, 10);
  assert.equal(observe(m).length, 2);
  const clean = measure(px([[40, 40, 40], 30], [[120, 120, 120], 40], [[210, 210, 210], 30]));
  assert.deepEqual(observe(clean, { s: 1 / 200, fl35: 50, iso: 200, f: 4 }), []);
  assert.match(observe(clean, { s: 1 / 30, fl35: 75 })[0].text, /1\/30s at 75mm/);
});
