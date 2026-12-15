'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('../scripts/smoke-browser');

const pad = n => String(n).padStart(2, '0');
const dayKey = x => { const t = new Date(); t.setDate(t.getDate() + x); return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); };

function seedHolidays(w, country = 'US') {
  w.localStorage.setItem('postiq_holidays_v1', JSON.stringify({
    country,
    cache: { 'US-2027': { ts: Date.now(), list: [
      { date: '2027-11-25', name: 'Thanksgiving Day' },
      { date: '2027-09-06', name: 'Labour Day' },
      { date: '2027-12-25', name: 'Christmas Day' },
      { date: '2027-07-04', name: 'Independence Day' },
    ] } },
  }));
}
function seedLaunch(w, offset = 3) {
  w.localStorage.setItem('postiq_campaigns_v1', JSON.stringify([
    { id: 'launch', type: 'campaign', title: 'Spring Sale', start: dayKey(offset), end: dayKey(offset + 4), stages: [] },
  ]));
}
const ids = list => Array.from(list, o => o.id);

test('every mapped template exists in the offline Buffer pack and is credited to Buffer', async () => {
  const dom = await loadApp('');
  try {
    const w = dom.window;
    const pack = w.PostIQTemplatePack;
    assert.equal(pack.source, 'buffer');
    assert.equal(pack.attribution, 'Template by Buffer');
    const packIds = new Set(pack.templates.map(t => t.id));
    for (const [id, o] of Object.entries(w.PostIQOccasions.OCCASIONS)) {
      assert.ok(o.templates.length, `${id} has templates`);
      o.templates.forEach(t => assert.ok(packIds.has(t), `${id} → ${t} is in the pack`));
    }
  } finally { dom.window.close(); }
});

test('calendar moments and holidays become occasions, most specific first', async () => {
  const dom = await loadApp('', w => seedHolidays(w));
  try {
    const O = dom.window.PostIQOccasions;
    assert.deepEqual(ids(O.occasionsFor('2027-01-01')), ['new-year'], 'New Year replaces the plain new-month idea');
    assert.deepEqual(ids(O.occasionsFor('2027-12-31')), ['year-end'], 'year end replaces the plain month-end idea');
    assert.deepEqual(ids(O.occasionsFor('2027-01-31')), ['month-end']);
    assert.deepEqual(ids(O.occasionsFor('2027-03-20')), ['new-season']);
    assert.deepEqual(ids(O.occasionsFor('2027-07-01')), ['mid-year', 'month-start']);
    assert.deepEqual(ids(O.occasionsFor('2027-11-25')), ['thanksgiving']);
    assert.deepEqual(ids(O.occasionsFor('2027-09-06')), ['labor-day']);
    assert.deepEqual(ids(O.occasionsFor('2027-12-25')), ['christmas']);
    assert.deepEqual(ids(O.occasionsFor('2027-07-04')), [], 'holidays without a good template stay quiet');
    assert.deepEqual(ids(O.occasionsFor('2027-10-31')), ['halloween', 'month-end']);
    assert.deepEqual(ids(O.occasionsFor('2027-06-15')), [], 'an ordinary day has no occasion');
    dom.window.PostIQHolidays.setCountry('off');
    assert.deepEqual(ids(O.occasionsFor('2027-11-25')), [], 'holidays off means no holiday ideas');
    assert.deepEqual(ids(O.occasionsFor('2027-10-31')), ['month-end'], 'Halloween follows the holiday setting');
    assert.deepEqual(ids(O.occasionsFor('2027-01-01')), ['new-year'], 'planning moments stay on');
  } finally { dom.window.close(); }
});

test('campaign launches, newsletter send days and the first day back from time off', async () => {
  const dom = await loadApp('', w => {
    w.localStorage.setItem('postiq_campaigns_v1', JSON.stringify([
      { id: 'c', type: 'campaign', title: 'Spring Sale', start: '2027-04-05', end: '2027-04-09', stages: [] },
      { id: 'n', type: 'newsletter', title: 'Issue 20', start: '2027-04-12', end: '2027-04-14', stages: [] },
    ]));
  });
  try {
    const w = dom.window, O = w.PostIQOccasions;
    const launch = O.occasionsFor('2027-04-05');
    assert.deepEqual(ids(launch), ['campaign-launch']);
    assert.equal(launch[0].label, 'Spring Sale launches');
    assert.deepEqual(ids(O.occasionsFor('2027-04-07')), [], 'the middle of a campaign stays quiet');
    assert.deepEqual(ids(O.occasionsFor('2027-04-09')), ['campaign-last-day']);
    assert.deepEqual(ids(O.occasionsFor('2027-04-14')), ['newsletter-send']);
    w.eval(`const s = getPlanningSettings(); s.daysOff = [{ channelId: '*', start: '2027-05-03', end: '2027-05-07' }, { channelId: '*', start: '2027-05-20', end: '2027-05-20' }]; setPlanningSettings(s);`);
    assert.deepEqual(ids(O.occasionsFor('2027-05-08')), ['back-from-break']);
    assert.deepEqual(ids(O.occasionsFor('2027-05-21')), [], 'a single day off is not a break');
  } finally { dom.window.close(); }
});

test("Buffer's blanks parse into fields; empty blanks stay as reminders", async () => {
  const dom = await loadApp('');
  try {
    const O = dom.window.PostIQOccasions;
    const body = 'My {{month}} goal: {{goal one: post weekly, ship it}}. For {{who it\'s for — new freelancers}}. Again {{month}}.';
    const fields = O.placeholders(body);
    assert.deepEqual(Array.from(fields, f => f.label), ['month', 'goal one', "who it's for"], 'repeated blanks are one field');
    assert.equal(fields[1].examples, 'post weekly, ship it');
    assert.equal(fields[2].examples, 'new freelancers');
    assert.equal(O.fill(body, { month: 'March', 'goal one: post weekly, ship it': 'Post daily' }),
      "My March goal: Post daily. For [who it's for]. Again March.");
  } finally { dom.window.close(); }
});

test('upcoming empty days get one quiet mark; busy, past, muted and used days do not', async () => {
  const dom = await loadApp('', w => seedLaunch(w));
  const w = dom.window, d = w.document;
  try {
    const key = dayKey(3);
    w.eval(`state.month = new Date('${key}T12:00:00'); state.calendarView = 'month'; renderCalendar();`);
    const cell = () => d.querySelector(`#calGrid [data-calendar-date="${key}"]`);
    assert.ok(cell().querySelector('.day-idea-spark'), 'the launch day is marked');
    assert.match(cell().querySelector('.day-idea-spark').getAttribute('aria-label'), /Spring Sale launches/);
    assert.equal(d.querySelectorAll('#calGrid .day-idea-spark').length >= 1, true);

    w.eval(`state.scheduled = [{ id: 'p1', text: 'Already planned', channelId: 'a', dueAt: new Date('${key}T15:00:00').toISOString() }]; renderCalendar();`);
    assert.equal(cell().querySelector('.day-idea-spark'), null, 'a day with a scheduled post stays clean');
    w.eval(`state.scheduled = []; renderCalendar();`);

    assert.equal(w.PostIQOccasions.shouldMark(dayKey(-1)), false, 'past days are never marked');
    assert.equal(w.PostIQOccasions.shouldMark(dayKey(w.PostIQOccasions.WINDOW_DAYS + 30)), false, 'far-off days are not marked');

    w.PostIQOccasions.mute('campaign-launch');
    w.eval('renderCalendar()');
    assert.equal(cell().querySelector('.day-idea-spark'), null, 'muted occasions disappear');
    const reset = d.getElementById('occasionIdeasReset');
    assert.equal(reset.hidden, false);
    assert.match(reset.textContent, /\(1\)/);
    reset.click();
    assert.ok(cell().querySelector('.day-idea-spark'), 'reset brings them back');
    assert.equal(reset.hidden, true);
  } finally { dom.window.close(); }
});

test('the day drawer fills a Buffer template and hands it to Compose for that day', async () => {
  const dom = await loadApp('', w => seedLaunch(w));
  const w = dom.window, d = w.document;
  try {
    const key = dayKey(3);
    w.eval(`state.month = new Date('${key}T12:00:00'); renderCalendar(); openCalendarDayDetails(new Date('${key}T12:00:00'));`);
    const section = d.getElementById('occasionIdeas');
    assert.ok(section, 'ideas show in the drawer');
    assert.match(section.textContent, /Spring Sale launches/);
    assert.match(section.textContent, /Templates by Buffer/, 'Buffer is credited');

    section.querySelector('[data-occasion-use="69d7bd81b63c643db8b088ab"]').click();
    const form = section.querySelector('[data-occasion-card="69d7bd81b63c643db8b088ab"] [data-occasion-fill]');
    assert.equal(form.hidden, false);
    const inputs = form.querySelectorAll('[data-fill-raw]');
    assert.equal(inputs.length, 4, 'one field per blank');
    assert.match(inputs[0].getAttribute('placeholder'), /^e\.g\. the audit/);
    inputs[0].value = 'the brand audit';
    inputs[0].dispatchEvent(new w.Event('input'));
    assert.match(form.querySelector('[data-occasion-preview]').textContent, /We don't talk about the brand audit enough/);

    form.querySelector('[data-occasion-compose]').click();
    assert.ok(d.querySelector('#composerView.active'), 'Compose opens');
    const text = d.getElementById('composerEditor').innerText || d.getElementById('composerEditor').textContent;
    assert.match(text, /We don't talk about the brand audit enough/);
    assert.match(text, /\[the reason\]/, 'unfilled blanks stay visible');
    assert.equal(d.getElementById('composerCalendarContext').dataset.date, key, 'the draft is for that day');
    assert.equal(w.PostIQOccasions.shouldMark(key), false, 'a used day loses its mark');
  } finally { dom.window.close(); }
});

test('prompt-style templates are pinned as guidance instead of pasted into the draft', async () => {
  const dom = await loadApp('', w => {
    const back = dayKey(4);
    w.localStorage.setItem('postiq_occasion_ideas_v1', '{}');
    w.__back = back;
  });
  const w = dom.window, d = w.document;
  try {
    const key = w.__back;
    w.eval(`const s = getPlanningSettings(); s.daysOff = [{ channelId: '*', start: '${dayKey(1)}', end: '${dayKey(3)}' }]; setPlanningSettings(s);`);
    w.eval(`openCalendarDayDetails(new Date('${key}T12:00:00'))`);
    assert.match(d.getElementById('occasionIdeas').textContent, /Back from time off/);
    // Swap in a prompt-only template to check the guidance path.
    const t = w.PostIQTemplatePack.templates.find(x => x.id === '6a7afab37a4b5ee7d0c83596');
    assert.equal(w.PostIQOccasions.placeholders(t.body).length, 0);
    w.PostIQOccasions.OCCASIONS['back-from-break'].templates.unshift(t.id);
    w.eval(`openCalendarDayDetails(new Date('${key}T12:00:00'))`);
    d.querySelector(`[data-occasion-use="${t.id}"]`).click();
    assert.equal(d.getElementById('refPin').style.display, 'block', 'the prompt is pinned above the editor');
    assert.match(d.getElementById('refPinTitle').textContent, /Template by Buffer/);
    assert.equal((d.getElementById('composerEditor').textContent || '').trim(), '', 'the draft stays blank');
  } finally { dom.window.close(); }
});
