'use strict';
// Template ideas for the day: when a calendar day has an occasion (a holiday,
// the start or end of a month, a campaign launch, a newsletter send day, your
// first day back from time off), PostIQ suggests a post template for it.
//
// Calm by design:
//   - the calendar only marks a day (✦) when it is in the next two weeks and
//     has nothing scheduled yet; busy days stay clean;
//   - the day drawer shows the ideas for any upcoming day;
//   - "Not for me" hides an occasion for good (reset from the ⋯ menu);
//   - using a template for a day clears that day's mark.
//
// Templates come from the offline Buffer pack (js/features/template-pack.js)
// and are always credited "Template by Buffer". Nothing here talks to Buffer:
// a template only becomes a draft in Compose, and is scheduled when you press
// Schedule.
window.PostIQOccasions = (() => {
  const KEY = 'postiq_occasion_ideas_v1';
  const WINDOW_DAYS = 14;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dateOf = key => new Date(`${key}T12:00:00`);
  const addDays = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); };
  const todayKey = () => keyOf(new Date());

  // Which Buffer templates fit which occasion. IDs refer to the offline pack.
  const OCCASIONS = {
    'campaign-launch': { label: 'Launch day', templates: ['69d7bd81b63c643db8b088ab', '69d7bd7f1574b874e9c449a6'] },
    'campaign-last-day': { label: 'Last day', templates: ['69d7bd7f1574b874e9c449a6'] },
    'newsletter-send': { label: 'Send day', templates: ['6abd0d74db917fd8b8d2825a'] },
    'new-year': { label: "New Year's Day", templates: ['69d7bd79b63c643db8b08618', '69d7bd7d1955a562611f0eff'] },
    thanksgiving: { label: 'Thanksgiving', templates: ['6a7afaa936b53bf4b42ccb34', '6a7afaac1ed8f47eb9be64a6', '6a0d9541569da3467cde62fb'] },
    'labor-day': { label: 'Labor Day', templates: ['6a7afaaa36b53bf4b42ccb3e', '6a7afab37a4b5ee7d0c83596'] },
    christmas: { label: 'Christmas', templates: ['6a0d9541569da3467cde62fb', '6a7afaac1ed8f47eb9be64a6'] },
    halloween: { label: 'Halloween', templates: ['69d7bd7ac0291cbc2ca01363', '69d7bd7aa020132651804594'] },
    'back-from-break': { label: 'Back from time off', templates: ['69d7bd780deda00180b5a0c3'] },
    'year-end': { label: 'Last day of the year', templates: ['69d7bd789adaa167e0d7139f', '69d7bd79bf59c0b1977340b3', '69d7bd78bf59c0b19773409b'] },
    'new-season': { label: 'New season', templates: ['69d7bd7d12846ac4b0d9afdf', '69d7bd7c1574b874e9c447b1'] },
    'mid-year': { label: 'Halfway through the year', templates: ['69d7bd7cc9f81473fe357ea2'] },
    'month-start': { label: 'New month', templates: ['69d7bd7a6e232c27151642ce'] },
    'month-end': { label: 'End of the month', templates: ['69d7bd82c9f81473fe3580a5'] },
  };
  // Equinoxes and solstices, close enough for a planning nudge.
  const SEASON_DAYS = ['03-20', '06-21', '09-22', '12-21'];
  const HALLOWEEN_COUNTRIES = ['US', 'CA', 'GB', 'IE'];

  // ── Stored choices ────────────────────────────────────────
  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      return { muted: Array.isArray(v.muted) ? v.muted : [], used: v.used && typeof v.used === 'object' ? v.used : {} };
    } catch { return { muted: [], used: {} }; }
  }
  function write(v) {
    // Forget used marks for days that have passed so the store stays small.
    const today = todayKey();
    const used = Object.fromEntries(Object.entries(v.used || {}).filter(([k]) => k >= today));
    try { localStorage.setItem(KEY, JSON.stringify({ muted: v.muted || [], used })); } catch {}
  }
  function mute(id) { const v = read(); if (!v.muted.includes(id)) v.muted.push(id); write(v); renderResetButton(); }
  function unmuteAll() { const v = read(); v.muted = []; write(v); renderResetButton(); }
  function markUsed(key) { const v = read(); v.used[key] = true; write(v); }
  const isMuted = id => read().muted.includes(id);

  // ── Occasions for a day ───────────────────────────────────
  function pack() { return window.PostIQTemplatePack?.templates || []; }
  function template(id) { return pack().find(t => t.id === id) || null; }

  function holidayOccasions(key) {
    const out = [];
    const list = window.PostIQHolidays?.forDate?.(key) || [];
    list.forEach(h => {
      const name = String(h.name || '').toLowerCase();
      if (/thanksgiving/.test(name)) out.push({ id: 'thanksgiving', label: h.name });
      else if (/^labou?r day/.test(name)) out.push({ id: 'labor-day', label: h.name });
      else if (/^christmas( day)?$/.test(name)) out.push({ id: 'christmas', label: h.name });
    });
    const country = window.PostIQHolidays?.country?.();
    if (key.slice(5) === '10-31' && HALLOWEEN_COUNTRIES.includes(country)) out.push({ id: 'halloween', label: 'Halloween' });
    return out;
  }

  function campaignOccasions(key) {
    const out = [];
    (window.PostIQCampaigns?.forDate?.(key) || []).forEach(({ c, role }) => {
      const title = c.title || (c.type === 'newsletter' ? 'Newsletter' : 'Campaign');
      if (c.type === 'newsletter') {
        if (role === 'end' || role === 'single') out.push({ id: 'newsletter-send', label: `${title} sends` });
      } else {
        if (role === 'start' || role === 'single') out.push({ id: 'campaign-launch', label: `${title} launches` });
        if (role === 'end') out.push({ id: 'campaign-last-day', label: `Last day of ${title}` });
      }
    });
    return out;
  }

  // The first day back after a break of three or more days off on every channel.
  function breakOccasions(key) {
    let settings = {};
    try { settings = typeof getPlanningSettings === 'function' ? getPlanningSettings() || {} : {}; } catch {}
    const periods = Array.isArray(settings.daysOff) ? settings.daysOff : [];
    const back = periods.some(p => p && p.channelId === '*' && p.start && p.end && addDays(p.end, 1) === key && addDays(p.start, 2) <= p.end);
    return back ? [{ id: 'back-from-break', label: OCCASIONS['back-from-break'].label }] : [];
  }

  function calendarOccasions(key) {
    const md = key.slice(5);
    const out = [];
    if (md === '01-01') out.push({ id: 'new-year', label: OCCASIONS['new-year'].label });
    if (md === '12-31') out.push({ id: 'year-end', label: OCCASIONS['year-end'].label });
    if (SEASON_DAYS.includes(md)) out.push({ id: 'new-season', label: OCCASIONS['new-season'].label });
    if (md === '07-01') out.push({ id: 'mid-year', label: OCCASIONS['mid-year'].label });
    if (md.endsWith('-01') && md !== '01-01') out.push({ id: 'month-start', label: OCCASIONS['month-start'].label });
    if (addDays(key, 1).endsWith('-01') && md !== '12-31') out.push({ id: 'month-end', label: OCCASIONS['month-end'].label });
    return out;
  }

  // Most specific first: your own plans, then holidays, then calendar moments.
  function occasionsFor(key, { includeMuted = false } = {}) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return [];
    const all = [...campaignOccasions(key), ...holidayOccasions(key), ...breakOccasions(key), ...calendarOccasions(key)];
    const seen = new Set();
    return all.filter(o => {
      if (!OCCASIONS[o.id] || seen.has(o.id)) return false;
      seen.add(o.id);
      return includeMuted || !isMuted(o.id);
    });
  }

  // Occasions with their templates; a template shows once per day.
  function suggestionsFor(key) {
    const shown = new Set();
    return occasionsFor(key).map(o => {
      const templates = OCCASIONS[o.id].templates.map(template).filter(t => t && !shown.has(t.id));
      templates.forEach(t => shown.add(t.id));
      return { ...o, templates };
    }).filter(o => o.templates.length);
  }

  // Does this day get the ✦ mark on the calendar?
  function shouldMark(key) {
    const today = todayKey();
    if (key < today || key > addDays(today, WINDOW_DAYS)) return false;
    if (read().used[key]) return false;
    let posts = [];
    try { posts = typeof postsForDateKey === 'function' ? postsForDateKey(key) || [] : []; } catch {}
    if (posts.length) return false;
    return suggestionsFor(key).length > 0;
  }

  // ── Placeholders ──────────────────────────────────────────
  // Buffer writes blanks as {{label}}, {{label: examples}} or {{label — examples}}.
  function placeholders(body) {
    const out = [];
    const seen = new Set();
    String(body || '').replace(/\{\{([^{}]+)\}\}/g, (_, inner) => {
      const raw = inner.trim();
      if (seen.has(raw)) return '';
      seen.add(raw);
      const m = raw.match(/^(.*?)(?::|\s[—–-]\s)(.*)$/);
      const label = (m ? m[1] : raw).trim();
      const examples = (m ? m[2] : '').trim();
      out.push({ raw, label, examples });
      return '';
    });
    return out;
  }
  function fill(body, values = {}) {
    return String(body || '').replace(/\{\{([^{}]+)\}\}/g, (_, inner) => {
      const raw = inner.trim();
      const value = String(values[raw] ?? '').trim();
      if (value) return value;
      const p = placeholders(`{{${raw}}}`)[0];
      return `[${p ? p.label : raw}]`;
    });
  }
  // Blanks PostIQ can fill from the day itself.
  function autofill(p, key) {
    if (/^month$/i.test(p.label)) return dateOf(key).toLocaleDateString(undefined, { month: 'long' });
    return '';
  }

  // ── Calendar markup ───────────────────────────────────────
  function sparkHtml(key) {
    if (!shouldMark(key)) return '';
    const label = suggestionsFor(key)[0].label;
    return `<button type="button" class="day-idea-spark" data-occasion-spark="${esc(key)}" aria-label="Template idea for ${esc(label)}" title="Template idea · ${esc(label)}">✦</button>`;
  }
  // Week and list views have room for words.
  function lineHtml(key) {
    if (!shouldMark(key)) return '';
    const label = suggestionsFor(key)[0].label;
    return `<button type="button" class="day-idea-line" data-occasion-spark="${esc(key)}"><span aria-hidden="true">✦</span> Template idea · ${esc(label)}</button>`;
  }

  // ── Day drawer ────────────────────────────────────────────
  function cardHtml(t, occasionId) {
    return `<article class="occasion-card" data-occasion-card="${esc(t.id)}">
      <div class="occasion-card-head"><span class="occasion-emoji" aria-hidden="true">${esc(t.emoji)}</span><div>
        <div class="occasion-card-title">${esc(t.title)}</div>
        <div class="occasion-card-desc">${esc(t.description)}</div>
      </div></div>
      <div class="occasion-card-actions"><button class="btn sm primary" type="button" data-occasion-use="${esc(t.id)}" data-occasion-id="${esc(occasionId)}">Use template</button></div>
      <div class="occasion-fill" data-occasion-fill hidden></div>
    </article>`;
  }
  function detailHtml(key) {
    if (key < todayKey()) return '';
    const groups = suggestionsFor(key);
    if (!groups.length) return '';
    return `<section class="occasion-ideas" id="occasionIdeas" aria-label="Template ideas for this day">
      <div class="day-cov-head">Template ideas</div>
      ${groups.map(g => `<div class="occasion-group">
        <div class="occasion-group-label">${esc(g.label)}</div>
        ${g.templates.map(t => cardHtml(t, g.id)).join('')}
        <div class="occasion-group-foot"><span class="occasion-credit">Template${g.templates.length > 1 ? 's' : ''} by Buffer</span><button type="button" class="more-link" data-occasion-mute="${esc(g.id)}">Not for me</button></div>
      </div>`).join('')}
    </section>`;
  }

  function fillFormHtml(t, key) {
    const fields = placeholders(t.body);
    return `<div class="occasion-fill-fields">${fields.map((p, i) => {
      const id = `occFill_${i}`;
      const value = autofill(p, key);
      return `<label class="label" for="${id}">${esc(p.label.charAt(0).toUpperCase() + p.label.slice(1))}</label>
        <input class="input" id="${id}" type="text" data-fill-raw="${esc(p.raw)}" value="${esc(value)}" placeholder="${esc(p.examples ? `e.g. ${p.examples}` : '')}">`;
    }).join('')}</div>
      <div class="occasion-preview-label">Preview</div>
      <div class="occasion-preview" data-occasion-preview></div>
      <p class="occasion-fill-hint">Leave a blank empty and it stays as [a reminder] in your draft.</p>
      <div class="occasion-fill-actions"><button class="btn sm primary" type="button" data-occasion-compose="${esc(t.id)}">Write it in Compose</button><button class="btn sm ghost" type="button" data-occasion-cancel>Cancel</button></div>`;
  }
  function valuesFrom(form) {
    const values = {};
    form.querySelectorAll('[data-fill-raw]').forEach(inp => { values[inp.dataset.fillRaw] = inp.value; });
    return values;
  }

  function insertIntoEditor(text) {
    const editor = document.getElementById('composerEditor');
    if (!editor) return false;
    const current = String(editor.innerText || editor.textContent || '').trim();
    editor.innerText = current ? `${current}\n\n${text}` : text;
    editor.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true }));
    if (typeof updateComposerClearButtonVisibility === 'function') updateComposerClearButtonVisibility();
    return true;
  }

  function toCompose(t, key, values) {
    const hasBlanks = placeholders(t.body).length > 0;
    window.CalendarExperience?.compose?.(key);
    if (hasBlanks) insertIntoEditor(fill(t.body, values));
    // Prompt-style templates are guidance, not post text: pin them above the
    // editor and leave the draft blank.
    else window.pinReferenceToComposer?.({ title: `${t.emoji} ${t.title} · Template by Buffer`, body: t.body });
    markUsed(key);
    try { if (typeof renderCalendar === 'function') renderCalendar(); } catch {}
    if (typeof showToast === 'function') showToast(hasBlanks ? 'Template by Buffer added to your draft' : 'Template by Buffer pinned above your draft', 'success');
    try { if (typeof safeTrack === 'function') safeTrack(() => GA4_Templates.templateUsed('buffer_occasion')); } catch {}
  }

  // Wire up the drawer section after it is rendered.
  function bindDetail(root, key) {
    const section = root?.querySelector('#occasionIdeas');
    if (!section) return;
    section.querySelectorAll('[data-occasion-use]').forEach(btn => btn.addEventListener('click', () => {
      const t = template(btn.dataset.occasionUse);
      if (!t) return;
      if (!placeholders(t.body).length) { toCompose(t, key, {}); return; }
      const card = btn.closest('[data-occasion-card]');
      const form = card.querySelector('[data-occasion-fill]');
      section.querySelectorAll('[data-occasion-fill]').forEach(f => { if (f !== form) { f.hidden = true; f.innerHTML = ''; } });
      form.innerHTML = fillFormHtml(t, key);
      form.hidden = false;
      const preview = form.querySelector('[data-occasion-preview]');
      const update = () => { preview.textContent = fill(t.body, valuesFrom(form)); };
      form.querySelectorAll('[data-fill-raw]').forEach(inp => inp.addEventListener('input', update));
      update();
      form.querySelector('[data-occasion-compose]').addEventListener('click', () => toCompose(t, key, valuesFrom(form)));
      form.querySelector('[data-occasion-cancel]').addEventListener('click', () => { form.hidden = true; form.innerHTML = ''; btn.focus(); });
      form.querySelector('[data-fill-raw]')?.focus();
    }));
    section.querySelectorAll('[data-occasion-mute]').forEach(btn => btn.addEventListener('click', () => {
      const id = btn.dataset.occasionMute;
      mute(id);
      try { if (typeof renderCalendar === 'function') renderCalendar(); } catch {}
      try { if (typeof openCalendarDayDetails === 'function') openCalendarDayDetails(dateOf(key)); } catch {}
      if (typeof showToast === 'function') showToast(`Hidden. Bring back ${OCCASIONS[id]?.label || 'these'} ideas from the calendar's ⋯ menu.`);
    }));
  }

  // ── ⋯ menu reset ──────────────────────────────────────────
  function renderResetButton() {
    const btn = document.getElementById('occasionIdeasReset');
    if (!btn) return;
    const n = read().muted.length;
    btn.hidden = !n;
    btn.textContent = `Show hidden template ideas (${n})`;
  }

  function init() {
    renderResetButton();
    document.getElementById('occasionIdeasReset')?.addEventListener('click', () => {
      unmuteAll();
      try { if (typeof renderCalendar === 'function') renderCalendar(); } catch {}
      if (typeof showToast === 'function') showToast('Template ideas are back', 'success');
    });
    // The ✦ mark sits inside a day, so its click also opens that day. Make sure
    // the drawer is open (list view rows don't open it themselves), then bring
    // the ideas into view.
    document.addEventListener('click', ev => {
      const spark = ev.target.closest?.('[data-occasion-spark]');
      if (!spark) return;
      const key = spark.dataset.occasionSpark;
      if (!document.getElementById('sharedDayModal')?.classList.contains('open') && typeof openCalendarDayDetails === 'function') openCalendarDayDetails(dateOf(key));
      const section = document.getElementById('occasionIdeas');
      section?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
      section?.querySelector('[data-occasion-use]')?.focus({ preventScroll: true });
    });
  }

  return { init, occasionsFor, suggestionsFor, shouldMark, sparkHtml, lineHtml, detailHtml, bindDetail, placeholders, fill, mute, unmuteAll, OCCASIONS, WINDOW_DAYS };
})();

document.addEventListener('DOMContentLoaded', () => { try { window.PostIQOccasions.init(); } catch (e) { console.warn('[PostIQ occasions]', e); } });
