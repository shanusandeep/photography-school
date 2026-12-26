import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('progress API keeps new fields when an older tab saves', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dk-')), port = 18092;
  const proc = spawn(process.execPath, ['server/server.mjs'], { cwd: path.join(import.meta.dirname, '..'), env: { ...process.env, PORT: port, DATA_DIR: dir, COOKIE_SECURE: '0', GOOGLE_CLIENT_ID: '' } });
  try {
    await new Promise((ok, no) => { proc.stdout.once('data', ok); proc.once('exit', () => no(new Error('server exited'))); });
    const base = `http://127.0.0.1:${port}/api`;
    const reg = await fetch(`${base}/auth/register`, { method: 'POST', body: JSON.stringify({ email: 'learner@example.test', name: 'Learner', password: 'test-pass-1' }) });
    const headers = { cookie: reg.headers.get('set-cookie').split(';')[0] };
    const put = async (progress) => assert.equal((await fetch(`${base}/progress`, { method: 'PUT', headers, body: JSON.stringify({ progress }) })).status, 200);
    const get = async () => (await (await fetch(`${base}/me`, { headers })).json()).progress;

    await put({ lessons: { 'a/b': true }, review: { x: { b: 2, d: '2026-03-09', t: 20 } }, days: { '2026-03-04': 1 }, shots: { 'a/b': { t: 5, note: 'hi' } }, track: 'people' });
    await put({ lessons: { 'a/b': true, 'a/c': true }, quizzes: {}, last: 'a/c' });       // the previous app version
    let p = await get();
    assert.equal(p.review.x.b, 2); assert.equal(p.track, 'people'); assert.equal(p.shots['a/b'].note, 'hi'); assert.ok(p.lessons['a/c']);

    await put({ review: { x: { b: 0, d: '2026-03-01', t: 10 }, y: { b: 1, d: '2026-03-05', t: 11 } }, days: { '2026-03-05': 2, junk: 1 }, shots: { 'a/b': { t: 6, gone: 1 } } });
    p = await get();
    assert.equal(p.review.x.b, 2, 'older answer does not overwrite a newer one');
    assert.equal(p.review.y.b, 1);
    assert.deepEqual(p.days, { '2026-03-04': 1, '2026-03-05': 2 });
    assert.equal(p.shots['a/b'].gone, 1);
  } finally { proc.kill(); rmSync(dir, { recursive: true, force: true }); }
});
