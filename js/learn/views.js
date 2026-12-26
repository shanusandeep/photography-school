// ============================================================
// Practice, shot log and roll pages, plus the "Today" panel.
// ctx = { app, progress(), save(), setNav(), userId() }
// ============================================================
import { MODULES, getModule, getLesson } from '../data/index.js';
import { CARDS, TRACKS, SHOT_CHECKS } from '../data/learn.js';
import { dayKey, grade, practiceQueue, nextDue, weekStrip, weeksKept, nextInTrack, trackDone, shuffleOptions, WEEK_TARGET } from './core.js';
import { openPhoto, observe, exifLine, putPhoto, getPhoto, deletePhoto } from './photo.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const split = (key) => key.split('/');
const lessonOf = (key) => getLesson(...split(key));
const assignmentOf = (key) => lessonOf(key)?.blocks.find(b => b.type === 'assignment');
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const niceDay = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }); };
const liveShots = (p) => Object.entries(p.shots).filter(([k, s]) => !s.gone && lessonOf(k)).sort((a, b) => b[1].t - a[1].t);

export const markActive = (progress) => { const k = dayKey(); progress.days[k] = (progress.days[k] || 0) + 1; };

// any answer, in a quiz or in practice, feeds the review schedule
export function recordAnswer(progress, id, correct) {
  progress.review[id] = grade(progress.review[id], correct, dayKey());
}

/* ---------------- Today (home, signed in) ---------------- */
export function todayHtml(progress) {
  const today = dayKey();
  const track = TRACKS.find(t => t.id === progress.track) || TRACKS[0];
  const next = nextInTrack(track, progress);
  const { session, due } = practiceQueue(CARDS, progress, today);
  const toShoot = Object.keys(progress.lessons).reverse().find(k => assignmentOf(k) && (!progress.shots[k] || progress.shots[k].gone));
  const strip = weekStrip(progress.days, today);
  const active = strip.filter(d => d.on).length;
  const kept = weeksKept(progress.days, today);
  const task = (label, title, sub, href, cta) => `
    <a class="today-task" href="${href}"><span class="mono">${label}</span><b>${title}</b><small>${sub}</small><span class="today-go">${cta} ▸</span></a>`;
  const nextDay = nextDue(progress);

  return `
  <section class="today" aria-labelledby="todayH">
    <div class="today-head">
      <h2 id="todayH">Today in the darkroom</h2>
      <div class="week">
        <div class="week-dots" role="img" aria-label="${plural(active, 'active day')} this week">
          ${strip.map((d, i) => `<i class="${d.on ? 'on' : ''}${d.today ? ' now' : ''}">${'MTWTFSS'[i]}</i>`).join('')}
        </div>
        <small>${active >= WEEK_TARGET ? `Week kept${kept > 1 ? `, ${kept} in a row` : ''}.` : `${active} of ${WEEK_TARGET} days this week${kept ? ` · ${plural(kept, 'week')} kept` : ''}`}</small>
      </div>
    </div>
    <div class="today-grid">
      ${next ? task('Learn', esc(lessonOf(next).title), `${trackDone(track, progress)} of ${track.lessons.length} · ${esc(track.name)}`, `#/lesson/${next}`, 'Open lesson')
        : task('Learn', 'Path finished', 'Choose another path below, or revisit any lesson.', '#/syllabus', 'Syllabus')}
      ${session.length ? task('Practise', plural(session.length, 'question'), due.length ? `${due.length} due for review` : 'New from lessons you finished', '#/practice', 'Start')
        : task('Practise', nextDay ? 'All caught up' : 'Unlocks with a lesson', nextDay ? `Next review: ${niceDay(nextDay)}` : 'Finish one lesson and its questions appear here.', nextDay ? '#/practice' : `#/lesson/${next || TRACKS[0].lessons[0]}`, nextDay ? 'See practice' : 'Open lesson')}
      ${toShoot ? task('Shoot', esc(lessonOf(toShoot).title), 'Do the field assignment, then log your frame.', `#/shot/${toShoot}`, 'Log a shot')
        : task('Shoot', 'My roll', liveShots(progress).length ? `${plural(liveShots(progress).length, 'assignment')} logged` : 'Your field assignments will collect here.', '#/roll', 'Open roll')}
    </div>
    <div class="track-row" role="group" aria-label="Choose a learning path">
      <span class="mono">My path</span>
      ${TRACKS.map(t => `<button class="chip ${t === track ? 'on' : ''}" data-track="${t.id}" aria-pressed="${t === track}" title="${esc(t.blurb)}">${esc(t.name)}</button>`).join('')}
    </div>
  </section>`;
}

/* ---------------- Practice ---------------- */
export function viewPractice(ctx) {
  ctx.setNav('practice');
  const progress = ctx.progress();
  const { session, due } = practiceQueue(CARDS, progress, dayKey());
  const next = nextInTrack(TRACKS.find(t => t.id === progress.track) || TRACKS[0], progress);
  const nextDay = nextDue(progress);
  const learned = Object.values(progress.review).filter(c => c.b >= 3).length;

  ctx.app.innerHTML = `
  <div class="view quiz-shell">
    <div class="crumbs"><a href="#/">Studio</a> / <span>Practice</span></div>
    <div class="practice-head">
      <h1>Practice</h1>
      <p>Short mixed sessions from lessons you have finished. Miss one and it returns tomorrow; get it right and it comes back after 3 days, then 7, 16, 35 and 90.</p>
      <p class="mono">${learned} of ${CARDS.length} questions well learned · <a href="#/roll">My roll</a></p>
    </div>
    <div data-body></div>
  </div>`;
  const body = ctx.app.querySelector('[data-body]');

  if (!session.length) {
    body.innerHTML = `<div class="empty-card"><h2>${nextDay ? 'All caught up' : 'Nothing to practise yet'}</h2>
      <p>${nextDay ? `Your next review is ${niceDay(nextDay)}. A new lesson adds fresh questions sooner.` : 'Finish a lesson and its questions will appear here.'}</p>
      <a class="btn btn-primary" href="${next ? `#/lesson/${next}` : '#/syllabus'}">${next ? 'Open next lesson' : 'Browse syllabus'}</a></div>`;
    return;
  }

  const queue = session.map(c => ({ c, again: false }));
  const missed = [];
  let i = 0, right = 0;
  const show = () => {
    const { c, again } = queue[i];
    const opts = shuffleOptions(c);
    body.innerHTML = `
      <div class="quiz-progress" aria-hidden="true">${queue.map((_, n) => `<i class="${n < i ? 'done' : ''}"></i>`).join('')}</div>
      <span class="mono practice-tag">${again ? 'Once more' : c.shot ? 'Fix the shot' : 'Recall'} · ${esc(getModule(c.mod).title)} · ${i + 1} of ${queue.length}</span>
      ${c.shot ? `<div class="exif-strip">${esc(c.shot)}</div>` : ''}
      <h2 class="quiz-q" tabindex="-1">${c.q}</h2>
      <div class="quiz-opts">${opts.map((o, n) => `<button class="quiz-opt" data-n="${n}"><span class="key">${'ABCD'[n]}</span><span>${o.text}</span></button>`).join('')}</div>
      <div data-why role="status"></div>`;
    if (i) body.querySelector('.quiz-q').focus({ preventScroll: true });
    const buttons = [...body.querySelectorAll('.quiz-opt')];
    buttons.forEach(btn => btn.addEventListener('click', () => {
      const ok = opts[+btn.dataset.n].correct;
      buttons.forEach((b, n) => { b.disabled = true; if (opts[n].correct) b.classList.add('correct'); else if (b === btn) b.classList.add('incorrect'); });
      if (!again) {                                  // only the first try is scored
        recordAnswer(progress, c.id, ok); ctx.save();
        if (ok) right++; else { missed.push(c); queue.push({ c, again: true }); }
      }
      const last = i + 1 >= queue.length;
      body.querySelector('[data-why]').innerHTML = `
        <div class="quiz-why"><b class="${ok ? 'is-right' : 'is-wrong'}">${ok ? 'Correct.' : 'Not quite.'}</b> ${c.why}
          <a href="#/lesson/${c.mod}/${c.lesson}">Reread the lesson</a></div>
        <div class="practice-next"><button class="btn btn-primary btn-small" data-next>${last ? 'Finish' : 'Next'} ▸</button></div>`;
      const go = body.querySelector('[data-next]');
      go.addEventListener('click', () => { i++; last ? finish() : show(); });
      go.focus({ preventScroll: true });
    }));
  };
  const finish = () => {
    markActive(progress); ctx.save();
    const more = practiceQueue(CARDS, progress, dayKey()).session.length;
    const lessons = [...new Set(missed.map(c => `${c.mod}/${c.lesson}`))];
    body.innerHTML = `
      <div class="quiz-result">
        <div class="big">${right} / ${session.length}</div>
        <p>${missed.length ? 'The ones you missed will be back tomorrow.' : 'Clean sheet. These will come back after a longer gap.'}</p>
        ${lessons.length ? `<div class="reread"><span class="mono">Worth rereading</span>${lessons.map(k => `<a href="#/lesson/${k}">${esc(lessonOf(k).title)}</a>`).join('')}</div>` : ''}
        <div class="btn-row">${more ? '<button class="btn btn-ghost" data-more>Another round</button>' : ''}<a class="btn btn-primary" href="#/">Done for today</a></div>
      </div>`;
    body.querySelector('[data-more]')?.addEventListener('click', () => viewPractice(ctx));
  };
  show();
}

/* ---------------- one assignment: log, read, check, reshoot ---------------- */
const photoKey = (ctx, key, slot) => `${ctx.userId()}/${key}/${slot}`;

async function fillPhoto(img, key) {
  const blob = await getPhoto(key);
  if (!img.isConnected) return;
  if (!blob) { img.closest('.shot-photo').classList.add('missing'); return; }
  const url = URL.createObjectURL(blob);
  img.onload = img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
}

function readHtml(r) {
  const notes = observe(r, r.x || {});
  return `
    <div class="shot-hist" role="img" aria-label="Histogram, shadows on the left and highlights on the right">${r.bins.map(h => `<i style="height:${Math.max(1, +h || 0)}%"></i>`).join('')}</div>
    <p class="mono shot-exif">${esc(exifLine(r.x || {})) || 'No camera settings in this file'}</p>
    <ul class="shot-notes">${notes.length ? notes.map(n => `<li>${n.text} <a href="#/lesson/${n.lesson}">Lesson</a></li>`).join('')
      : '<li>Nothing technical stands out: tones are well spread and neither end is clipped.</li>'}</ul>`;
}

export function viewShot(ctx, mid, lid) {
  const key = `${mid}/${lid}`, mod = getModule(mid), les = getLesson(mid, lid), task = les && assignmentOf(key);
  if (!task) { location.hash = '#/roll'; return; }
  ctx.setNav('practice');
  const progress = ctx.progress();
  const saved = progress.shots[key] && !progress.shots[key].gone ? progress.shots[key] : null;
  const shot = saved || { checks: [false, false, false], note: '' };
  const slot = (id, title, prompt) => `
    <section class="shot-slot">
      <h2>${title}</h2>
      ${shot[id] ? `
        <div class="shot-photo"><img alt="${title} for ${esc(les.title)}" data-img="${id}"><p>This photo is on the device where you logged it. Its notes are below.</p></div>
        ${readHtml(shot[id])}` : `<p>${prompt}</p>`}
      <label class="btn ${shot[id] ? 'btn-ghost' : 'btn-primary'} btn-small file-btn">${shot[id] ? 'Replace photo' : 'Choose photo'}<input type="file" accept="image/*" data-file="${id}"></label>
    </section>`;

  ctx.app.innerHTML = `
  <div class="view shot-shell">
    <div class="crumbs"><a href="#/">Studio</a> / <a href="#/roll">My roll</a> / <span>${esc(les.title)}</span></div>
    <h1>${esc(les.title)}</h1>
    <div class="callout assignment"><span class="callout-label">Field assignment</span><p>${task.html}</p></div>
    <p class="shot-privacy">Your photo stays in this browser and is never uploaded. Your notes, checklist and its tone reading are saved to your account.</p>
    <p class="shot-status" role="status" data-status></p>
    <div class="shot-slots ${shot.a ? 'two' : ''}">
      ${slot('a', 'First frame', 'Pick the frame you want to learn from. You will get its camera settings, a tone reading and lessons that match.')}
      ${shot.a ? slot('b', 'Reshoot', 'Change one thing, shoot it again, and compare the two side by side.') : ''}
    </div>
    <form class="shot-form">
      <fieldset><legend>Look for these in your frame</legend>
        ${SHOT_CHECKS[mid].map((c, i) => `<label><input type="checkbox" data-check="${i}" ${shot.checks[i] ? 'checked' : ''}><span>${c}</span></label>`).join('')}
      </fieldset>
      <label class="shot-note" for="shotNote">What would you change next time?</label>
      <textarea id="shotNote" maxlength="400" rows="3">${esc(shot.note)}</textarea>
      <div class="btn-row">
        <button class="btn btn-primary" type="submit">Save to my roll</button>
        <a class="btn btn-ghost" href="#/lesson/${key}">Back to lesson</a>
        ${saved ? '<button class="btn btn-ghost" type="button" data-remove>Remove</button>' : ''}
      </div>
    </form>
  </div>`;
  const $ = (s) => ctx.app.querySelector(s);
  const status = (t, bad) => { const s = $('[data-status]'); if (s) { s.textContent = t; s.classList.toggle('bad', !!bad); } };
  ctx.app.querySelectorAll('[data-img]').forEach(img => fillPhoto(img, photoKey(ctx, key, img.dataset.img)));

  const store = (patch = {}) => {
    const first = !progress.shots[key] || progress.shots[key].gone;
    progress.shots[key] = {
      ...shot, ...patch, t: Date.now(),
      checks: [0, 1, 2].map(i => $(`[data-check="${i}"]`).checked), note: $('#shotNote').value.trim().slice(0, 400),
    };
    if (first || patch.b || patch.a) markActive(progress);
    ctx.save();
  };

  ctx.app.querySelectorAll('[data-file]').forEach(inp => inp.addEventListener('change', async () => {
    const file = inp.files[0], id = inp.dataset.file, form = $('form'), pk = photoKey(ctx, key, id);
    if (!file) return;
    status('Reading your photo…');
    let opened;
    try { opened = await openPhoto(file); }
    catch { if (form.isConnected) status('This browser could not open that file. Try a JPEG or PNG.', true); return; }
    let kept = true;
    try { await putPhoto(pk, opened.blob); } catch { kept = false; }
    if (!form.isConnected) return;                   // left the page while reading
    store({ [id]: { ...opened.read, d: dayKey() } });
    viewShot(ctx, mid, lid);
    const s = ctx.app.querySelector('[data-status]');
    s.textContent = kept ? 'Saved to your roll.' : 'The reading is saved, but this browser would not store the photo itself.';
    s.classList.toggle('bad', !kept);
  }));

  $('form').addEventListener('submit', (e) => {
    e.preventDefault(); store(); location.hash = '#/roll';
  });
  $('[data-remove]')?.addEventListener('click', async () => {
    if (!confirm('Remove this assignment from your roll? Its photos and notes will be deleted.')) return;
    progress.shots[key] = { gone: 1, t: Date.now() }; ctx.save();
    await Promise.allSettled(['a', 'b'].map(s => deletePhoto(photoKey(ctx, key, s))));
    location.hash = '#/roll';
  });
}

/* ---------------- My roll ---------------- */
export function viewRoll(ctx) {
  ctx.setNav('practice');
  const progress = ctx.progress();
  const shots = liveShots(progress);
  const total = MODULES.reduce((n, m) => n + m.lessons.filter(l => assignmentOf(`${m.id}/${l.id}`)).length, 0);
  const open = MODULES.flatMap(m => m.lessons.map(l => `${m.id}/${l.id}`)).filter(k => assignmentOf(k) && (!progress.shots[k] || progress.shots[k].gone));
  open.sort((a, b) => !!progress.lessons[b] - !!progress.lessons[a]);
  ctx.app.innerHTML = `
  <div class="view">
    <div class="crumbs"><a href="#/">Studio</a> / <a href="#/practice">Practice</a> / <span>My roll</span></div>
    <div class="practice-head"><h1>My roll</h1>
      <p>Your field assignments, your own notes, and how each reshoot compared. ${shots.length} of ${total} logged.</p></div>
    ${shots.length ? `<div class="roll">${shots.map(([k, s]) => `
      <a class="roll-card" href="#/shot/${k}">
        <div class="shot-photo">${s.b || s.a ? `<img alt="" data-key="${k}" data-slot="${s.b ? 'b' : 'a'}">` : ''}<p>${s.a ? 'Photo is on another device' : 'Notes only'}</p></div>
        <b>${esc(lessonOf(k).title)}</b>
        <small>${s.checks.filter(Boolean).length} of 3 checks${s.b ? ' · reshot' : ''}</small>
        ${s.note ? `<p class="roll-note">${esc(s.note)}</p>` : ''}
      </a>`).join('')}</div>` : `<div class="empty-card"><h2>An empty roll</h2><p>Choose an assignment below, shoot it, and log the frame that taught you most.</p></div>`}
    ${open.length ? `<div class="section-head"><h2>Still to shoot</h2></div>
    <div class="lesson-list">${open.slice(0, 8).map(k => `
      <a class="lesson-row" href="#/shot/${k}"><span class="idx">${getModule(split(k)[0]).num}</span><span class="t">${esc(lessonOf(k).title)}</span><span class="dur">${progress.lessons[k] ? 'LESSON DONE' : ''}</span></a>`).join('')}</div>` : ''}
  </div>`;
  ctx.app.querySelectorAll('.roll-card').forEach(card => {
    const img = card.querySelector('img');
    if (img) fillPhoto(img, photoKey(ctx, img.dataset.key, img.dataset.slot)); else card.querySelector('.shot-photo').classList.add('missing');
  });
}
