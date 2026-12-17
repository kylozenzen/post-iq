'use strict';

// ── CHANNEL SELECTS ──────────────────────────────────
function renderChannelSelects() {
  const sel = qs('composerChannel'); if (!sel) return;
  sel.innerHTML = '';
  const noChannels = qs('composerNoChannels');
  if (state.channels.length) {
    state.channels.forEach(c => {
      const o = document.createElement('option');
      o.value = c.id; o.textContent = `${c.displayName || c.name} (${window.PostIQChannelIcons?.tag?.(c.service) || c.service})`; sel.appendChild(o);
    });
    if (noChannels) noChannels.style.display = 'none'; sel.style.display = '';
  } else {
    if (noChannels) noChannels.style.display = 'block'; sel.style.display = 'none';
  }
  updateComposerButtonStates();
}

// ── CALENDAR ──────────────────────────────────────
function createNoteId() { return `note_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`; }
function normalizeNoteForDate(note, date) {
  if (!note || typeof note !== 'object') return null;
  const meta = getNoteTypeMeta(note);
  const text = String(note.text || '').trim();
  if (!text) return null;
  const createdAt = note.createdAt || note.updatedAt || new Date().toISOString();
  return {
    ...note,
    id: note.id || createNoteId(),
    date: note.date || date,
    typeId: note.typeId || note.type || meta.id || 'note',
    label: note.label || meta.label || 'Note',
    color: note.color || meta.color || DEFAULT_NOTE_TYPES[0].color,
    text,
    createdAt,
    updatedAt: note.updatedAt || createdAt
  };
}
function normalizeNotesStore(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const normalized = {};
  let changed = !source || Array.isArray(raw);
  Object.entries(source).forEach(([date, value]) => {
    const list = Array.isArray(value) ? value : [value];
    if (!Array.isArray(value)) changed = true;
    if (list.some(n => !n || typeof n !== 'object' || !n.id || !n.date || !(n.typeId || n.type))) changed = true;
    const notes = list.map(n => normalizeNoteForDate(n, date)).filter(Boolean);
    if (notes.length) normalized[date] = notes;
    if (notes.length !== list.length) changed = true;
  });
  return { notes: normalized, changed };
}
function getNotes() {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTE_KEY) || '{}');
    const { notes, changed } = normalizeNotesStore(raw);
    if (changed) setNotes(notes);
    return notes;
  } catch { return {}; }
}
function setNotes(v) { localStorage.setItem(NOTE_KEY, JSON.stringify(normalizeNotesStore(v).notes)); }
function getNotesForDate(dateKey, notes = getNotes()) { return Array.isArray(notes[dateKey]) ? notes[dateKey] : []; }
function getPlanningSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLANNING_KEY) || 'null') || {};
    const postingDays = Array.isArray(saved.postingDays) ? saved.postingDays.filter(d => DAY_CODES.includes(d)) : DEFAULT_PLANNING_SETTINGS.postingDays;
    return { ...saved, showQueueGaps: saved.showQueueGaps !== false, showWeekNumbers: saved.showWeekNumbers === true, postingDays, channelPostingDays: saved.channelPostingDays || {} };
  } catch { return { ...DEFAULT_PLANNING_SETTINGS }; }
}
function setPlanningSettings(v) { localStorage.setItem(PLANNING_KEY, JSON.stringify(v)); window.dispatchEvent(new Event('postiq:planning-changed')); }
function getNoteTypes() {
  try {
    const saved = JSON.parse(localStorage.getItem(NOTE_TYPES_KEY) || 'null');
    if (Array.isArray(saved) && saved.length) {
      const types = saved.map(t => ({ id: String(t.id || '').trim(), label: String(t.label || 'Note').trim() || 'Note', color: String(t.color || '#6366f1') })).filter(t => t.id);
      return ensureBuiltinNoteTypes(types);
    }
  } catch {}
  return DEFAULT_NOTE_TYPES.map(t => ({ ...t }));
}
// Saved lists predate the 'inspiration' and 'action' types. Add them once, so
// a user who later deletes them does not get them back on every read.
function ensureBuiltinNoteTypes(types) {
  try {
    if (localStorage.getItem(NOTE_TYPES_BUILTINS_FLAG) === '1') return types;
    const ids = new Set(types.map(t => t.id));
    const missing = DEFAULT_NOTE_TYPES.filter(t => BUILTIN_NOTE_TYPE_IDS.includes(t.id) && !ids.has(t.id)).map(t => ({ ...t }));
    localStorage.setItem(NOTE_TYPES_BUILTINS_FLAG, '1');
    if (!missing.length) return types;
    const merged = [...types, ...missing];
    localStorage.setItem(NOTE_TYPES_KEY, JSON.stringify(merged));
    return merged;
  } catch { return types; }
}
function setNoteTypes(types) { localStorage.setItem(NOTE_TYPES_KEY, JSON.stringify(types)); }
function getNoteTypeMeta(note, noteTypes = getNoteTypes()) {
  const fallback = noteTypes.find(t => t.id === 'note') || DEFAULT_NOTE_TYPES[0];
  if (!note) return fallback;
  const byId = noteTypes.find(t => t.id === note.typeId || t.id === note.type || t.id === note.id);
  if (byId) return byId;
  const byLabel = noteTypes.find(t => String(t.label).toLowerCase() === String(note.label || '').toLowerCase());
  if (byLabel) return byLabel;
  if (note.tag && LEGACY_NOTE_TYPES[note.tag]) return LEGACY_NOTE_TYPES[note.tag];
  return fallback;
}
function notePillStyle(meta) {
  const color = normalizeHexColor(meta?.color || DEFAULT_NOTE_TYPES[0].color);
  return `--note-color:${color};--note-tint:${rgbaFromHex(color, .07)};`;
}
function getDefaultNoteType() {
  const types = getNoteTypes();
  return types.find(t => t.id === 'note') || types[0] || DEFAULT_NOTE_TYPES[0];
}
function renderNoteTypeOptions(selectedId) {
  const sel = qs('noteTag'); if (!sel) return;
  const types = getNoteTypes();
  const defaultId = getDefaultNoteType().id;
  const activeId = selectedId || defaultId;
  sel.innerHTML = types.map(t => `<option value="${safeText(t.id)}" ${t.id === activeId ? 'selected' : ''}>${safeText(t.label)}</option>`).join('');
}
function calendarFilterAllowsPosts(filter = state.calendarFilter) { return filter === 'all' || filter === 'posts'; }
function calendarFilterNotes(notes, filter = state.calendarFilter) {
  const list = Array.isArray(notes) ? notes : [];
  if (filter === 'posts' || filter === 'targets') return [];
  if (filter === 'tasks') return list.filter(isActionNote);
  if (filter === 'tasks-open') return list.filter(note=>isActionNote(note) && !note.completedAt);
  if (filter === 'tasks-done') return list.filter(note=>isActionNote(note) && !!note.completedAt);
  if (filter === 'all' || filter === 'notes') return list;
  if (String(filter).startsWith('type:')) {
    const typeId = String(filter).slice(5);
    return list.filter(note => getNoteTypeMeta(note).id === typeId);
  }
  return list;
}
function renderCalendarFilter() {
  const sel = qs('calendarFilter'); if (!sel) return;
  const current = isContentCalendarMode() ? 'content' : state.calendarFilter || 'all';
  const options = [
    { value: 'all', label: 'All' },
    { value: 'posts', label: 'Posts only' },
    { value: 'notes', label: 'Notes & actions' },
    { value: 'tasks', label: 'All actions' },
    { value: 'tasks-open', label: 'To-do actions' },
    { value: 'tasks-done', label: 'Done actions' },
    { value: 'targets', label: 'Content targets' },
    { value: 'content', label: 'Content items' },
    ...getNoteTypes().map(t => ({ value: `type:${t.id}`, label: t.label }))
  ];
  const selected = options.some(o => o.value === current) ? current : 'all';
  if (selected !== current && selected !== 'content') state.calendarFilter = selected;
  sel.innerHTML = options.map(o => `<option value="${safeText(o.value)}" ${o.value === selected ? 'selected' : ''}>${safeText(o.label)}</option>`).join('');
  window.CalendarExperience?.updateFilterSummary();
}
function mediaUrlsFromAssets(assets) {
  const urls = [];
  if (!Array.isArray(assets)) return urls;
  assets.forEach(asset => {
    const item = asset?.image || asset?.video || asset?.document || asset?.link || asset;
    const url = item?.url || item?.thumbnailUrl || item?.previewUrl;
    if (url) urls.push(String(url));
  });
  return urls;
}
function getPostMediaUrls(post) {
  const candidates = [];
  ['mediaUrls','media_urls','media','imageUrls','image_urls'].forEach(k => { if (Array.isArray(post?.[k])) candidates.push(...post[k]); });
  ['mediaUrl','media_url','imageUrl','image_url','thumbnailUrl','thumbnail_url'].forEach(k => { if (post?.[k]) candidates.push(post[k]); });
  candidates.push(...mediaUrlsFromAssets(post?.assets));
  return [...new Set(candidates.map(x => String(x || '').trim()).filter(Boolean))];
}
function mediaPreviewHtml(post) {
  const urls = getPostMediaUrls(post);
  if (!urls.length) return '';
  const items = urls.map(url => isImageUrl(url)
    ? `<a class="post-media-preview" href="${safeText(url)}" target="_blank" rel="noopener"><img src="${safeText(url)}" alt="Attached media preview" loading="lazy" onerror="this.closest('a').classList.add('is-broken');this.remove();" /><span class="post-media-broken">Preview unavailable — open media</span></a>`
    : `<a class="post-media-link" href="${safeText(url)}" target="_blank" rel="noopener">Open media ↗</a>`).join('');
  return `<div class="post-media-list"><div class="post-detail-label">Media</div>${items}</div>`;
}
function postChannelLabel(p) {
  const ch = state.channels.find(c => c.id === (p?.channelId || p?.channel_id));
  return p?.channelName || p?.channel || ch?.displayName || ch?.name || '';
}
function postPlatformLabel(p) {
  const ch = state.channels.find(c => c.id === (p?.channelId || p?.channel_id));
  return p?.platform || p?.service || ch?.service || '';
}
function platformIdentity(post) {
  const raw = String(postPlatformLabel(post) || postChannelLabel(post) || 'Social post').trim();
  const key = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
  const platforms = [
    { match: ['twitter', 'x', 'xcom'], key: 'x', label: 'X', mark: 'X' },
    { match: ['linkedin'], key: 'linkedin', label: 'LinkedIn', mark: 'in' },
    { match: ['instagram'], key: 'instagram', label: 'Instagram', mark: '◎' },
    { match: ['facebook', 'facebookpage'], key: 'facebook', label: 'Facebook', mark: 'f' },
    { match: ['threads', 'threadsnet'], key: 'threads', label: 'Threads', mark: '@' },
    { match: ['tiktok'], key: 'tiktok', label: 'TikTok', mark: '♪' },
    { match: ['youtube', 'youtubeshorts'], key: 'youtube', label: 'YouTube', mark: '▶' },
    { match: ['pinterest'], key: 'pinterest', label: 'Pinterest', mark: 'P' },
    { match: ['bluesky'], key: 'bluesky', label: 'Bluesky', mark: '◇' },
    { match: ['mastodon'], key: 'mastodon', label: 'Mastodon', mark: 'M' }
  ];
  return platforms.find(item => item.match.includes(key)) || { key: 'social', label: raw || 'Social post', mark: '•' };
}
function platformLogoHtml(post) {
  const platform = platformIdentity(post);
  return `<span class="platform-logo platform-${platform.key}" role="img" aria-label="${safeText(platform.label)}" title="${safeText(platform.label)}"><span aria-hidden="true">${safeText(platform.mark)}</span></span>`;
}
function calendarPostPillHtml(post, dataAttribute, dateKey, limit) {
  const platform = platformIdentity(post);
  const published = isPublishedPost(post);
  const statusLabel = published ? 'Published' : 'Scheduled';
  return `<button type="button" class="day-post-pill${published ? ' is-published' : ''}"${published ? '' : ' draggable="true"'} ${dataAttribute}="${safeText(dateKey)}" data-post-id="${safeText(post.id)}" title="${safeText(statusLabel)} · ${safeText(platform.label)} · ${safeText(compact(post.text, 120))}">${platformLogoHtml(post)}${published ? '<span class="day-post-status" aria-hidden="true">✓</span>' : ''}<span class="sr-only">${statusLabel}: </span><span class="day-post-copy">${safeText(compact(post.text, limit))}</span></button>`;
}
function snapshotPostPayload(p) {
  const planningAt = getPostPlanningAt(p);
  return {
    dueAt: planningAt, dateKey: fmtDate(planningAt), sentAt: p.sentAt || null, externalLink: p.externalLink || '',
    text: p.text || '', status: isPublishedPost(p) ? 'sent' : 'scheduled',
    channelName: postChannelLabel(p), platform: postPlatformLabel(p), channelId: p.channelId || '',
    mediaUrls: getPostMediaUrls(p)
  };
}

function isContentCalendarMode() { return localStorage.getItem('postiq_content_calendar_mode') === 'content' && window.ContentItems?.enabled?.() !== false; }
function contentCalendarEntries() { return (window.Notebook?.getCards?.() || []).map(card=>window.ContentModel.calendarEntry(card,state.scheduled)).filter(entry => entry.date && (!state.calendarChannel || (entry.content.variants || []).some(v => String(v.channelId) === state.calendarChannel))); }
function isConfirmedContentEntry(entry) { return window.ContentModel.confirmedScheduling(entry.content,state.scheduled).length>0; }
function calendarTargetsForDate(key) {
  if (!['all','targets'].includes(state.calendarFilter || 'all')) return [];
  return contentCalendarEntries().filter(entry => entry.date === key && !isConfirmedContentEntry(entry));
}
function isActionNote(note) { return ['action','task'].includes(getNoteTypeMeta(note).id) || !!note.action; }
function calendarNoteClass(note) { return `day-note-pill${isActionNote(note) ? ' is-action' : ''}${note.completedAt ? ' is-done' : ''}`; }
function calendarNoteCopy(note, limit = 180) {
  const action=isActionNote(note);
  // No glyph legend: a to-do gets a small check circle, a plain note gets nothing.
  const mark=action ? `<span class="note-check${note.completedAt ? ' is-checked' : ''}" aria-hidden="true"></span>` : '';
  const spoken=action ? (note.completedAt ? 'Done: ' : 'To do: ') : 'Note: ';
  return `${mark}<span class="sr-only">${spoken}</span><span class="note-copy">${safeText(compact(note.text,limit))}</span>`;
}
function bindCalendarDate(root,date) {
  root.dataset.calendarDate=fmtDate(date); root.tabIndex=0;
  root.setAttribute('role','group'); root.setAttribute('aria-label',`Plans for ${formatDateOnly(fmtDate(date))}`);
  root.addEventListener('keydown',event=>{if(event.target===root && (event.key==='Enter' || event.key===' ')){event.preventDefault();openCalendarDayDetails(date);}});
}
function contentCalendarPill(entry) {
  const services = [...new Set(entry.variants.map(variant => variant.service || variant.channelName).filter(Boolean))];
  const range = entry.dates.length > 1 ? `${entry.dates[0].slice(5)}–${entry.dateEnd.slice(5)}` : '';
  return `<button class="day-post-pill content-calendar-pill" type="button" data-calendar-content="${safeText(entry.content.id)}"><span class="day-post-copy"><strong>${safeText(compact(entry.content.title, 55))}</strong><small>${safeText(services.join(' · ') || 'Source')}${range ? ` · ${safeText(range)}` : ''}</small></span><span class="content-status status-${safeText(entry.lifecycle)}">${isConfirmedContentEntry(entry) ? 'Buffer linked' : '◇ Target · not scheduled'}</span></button>`;
}
function bindContentCalendar(root) {
  root.querySelectorAll('[data-calendar-content]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); window.ContentDetail?.open(button.dataset.calendarContent, 'calendarView'); try { window.GA4?.track('content_calendar_item_opened', {}); } catch {} }));
}
function renderContentCalendar() {
  qs('monthLabel').textContent = monthLabel(state.month);
  const entries = contentCalendarEntries(); const grid = qs('calGrid'); const week = qs('calWeek');
  grid.innerHTML = ''; week.innerHTML = '';
  const first = monthStart(state.month); const start = new Date(first); start.setDate(1 - first.getDay()); const today = fmtDate(new Date());
  for (let i = 0; i < 42; i++) {
    const date = new Date(start); date.setDate(start.getDate() + i); const key = fmtDate(date); const items = entries.filter(entry => entry.date === key);
    const day = document.createElement('div'); day.className = `cal-day${date.getMonth() === state.month.getMonth() ? '' : ' other-month'}${key === today ? ' today' : ''}${items.length ? ' has-posts' : ''}`;
    day.innerHTML = `<div class="day-header"><div class="day-num">${date.getDate()}</div></div>${items.slice(0, 2).map(contentCalendarPill).join('')}${items.length > 2 ? `<div class="more-indicator">+${items.length - 2} more</div>` : ''}`; bindContentCalendar(day); bindCalendarDate(day,date); day.onclick=event=>{if(!event.target.closest('button'))openCalendarDayDetails(date);}; grid.appendChild(day);
  }
  const startWeek = weekStart(state.month); for (let i = 0; i < 7; i++) { const date = new Date(startWeek); date.setDate(startWeek.getDate() + i); const key = fmtDate(date); const items = entries.filter(entry => entry.date === key); const day = document.createElement('div'); day.className = 'cal-week-day'; day.innerHTML = `<div class="cal-week-day-title"><strong>${date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</strong></div>${items.map(contentCalendarPill).join('') || '<div class="cal-week-empty">No planned content</div>'}`; bindContentCalendar(day); bindCalendarDate(day,date); day.onclick=event=>{if(!event.target.closest('button'))openCalendarDayDetails(date);}; week.appendChild(day); }
  renderAgenda();
  renderCalendarFilter(); window.CalendarExperience?.renderChannelFilter(); window.CalendarExperience?.status(); qs('calendarFilter').style.removeProperty('display'); 
  qs('calendarPostsModeBtn')?.classList.remove('active'); qs('calendarContentModeBtn')?.classList.add('active');
  updateCalendarViewUI();
}
function setContentCalendarMode(mode) {
  localStorage.setItem('postiq_content_calendar_mode', mode === 'content' ? 'content' : 'posts');
  try { window.GA4?.track('content_calendar_view_selected', { mode }); } catch {}
  renderCalendar();
}

function renderCalendar() {
  return withPlannerDayIndex(renderCalendarView);
}

function renderCalendarView() {
  try { window.PostIQPlanHealth?.render?.(); } catch {}
  try { window.PostIQComposerResources?.refreshDayNotes?.(); } catch {}
  if (isContentCalendarMode()) return renderContentCalendar();
  qs('calendarFilter')?.style.removeProperty('display'); 
  qs('calendarPostsModeBtn')?.classList.add('active'); qs('calendarContentModeBtn')?.classList.remove('active');
  qs('monthLabel').textContent = monthLabel(state.month);
  renderCalendarFilter();
  window.CalendarExperience?.renderChannelFilter();
  window.CalendarExperience?.status();
  const grid = qs('calGrid'); grid.innerHTML = '';
  const week = qs('calWeek'); if (week) week.innerHTML = '';
  const first = monthStart(state.month);
  const start = new Date(first); start.setDate(1 - first.getDay());
  const notes = getNotes();
  const today = fmtDate(new Date());
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = fmtDate(d);
    const inMonth = d.getMonth() === state.month.getMonth();
    const allDayPosts = postsForDateKey(key);
    const allDayNotes = getNotesForDate(key, notes);
    const dayPosts = calendarFilterAllowsPosts() ? allDayPosts : [];
    const dayNotes = calendarFilterNotes(allDayNotes);
    const isToday = key === today;

    const day = document.createElement('div');
    let cls = 'cal-day';
    if (!inMonth) cls += ' other-month';
    if (isToday) cls += ' today';
    if (dayPosts.length) cls += ' has-posts';
    if (dayNotes.length) cls += ' has-notes';
    if (window.PostIQCampaigns?.covers?.(key)) cls += ' has-campaign';
    day.className = cls;

    // Ranges sit right under the date (before holidays and posts) so a band
    // lines up across its week row.
    const rowKey = new Date(start); rowKey.setDate(start.getDate() + i - (i % 7));
    const campaignBands = window.PostIQCampaigns?.cellHtml?.(key, { rowStart: i % 7 === 0, rowEnd: i % 7 === 6, rowKey: fmtDate(rowKey) }) || '';
    let html = `<div class="day-header"><div class="day-num">${d.getDate()}</div>${window.PostIQOccasions?.sparkHtml?.(key) || ''}<button type="button" class="day-add-note-btn" data-add-note-date="${key}" aria-label="Add plan for ${safeText(formatDateWithYear(d))}">+</button></div>${campaignBands}${window.PostIQHolidays?.cellHtml?.(key) || ''}`;
    const MAX_VISIBLE = 3;
    const pills = [
      ...dayPosts.map(p => calendarPostPillHtml(p, 'data-post-detail', key, 60)),
      ...dayNotes.map(note => { const meta = getNoteTypeMeta(note); return `<button type="button" class="${calendarNoteClass(note)}" draggable="true" data-note-detail="${safeText(note.id)}" style="${notePillStyle(meta)}" aria-label="Edit ${isActionNote(note) ? (note.completedAt ? 'completed action' : 'to-do action') : 'note'} for ${safeText(formatDateWithYear(d))}: ${safeText(compact(note.text,50))}">${calendarNoteCopy(note,50)}</button>`; }),
      ...calendarTargetsForDate(key).map(contentCalendarPill),
    ];
    html += pills.slice(0, MAX_VISIBLE).join('');
    if (pills.length > MAX_VISIBLE) html += `<div class="more-indicator">+${pills.length - MAX_VISIBLE} more</div>`;
    html += dayGapSlotHtml(d);
    day.innerHTML = html;
    bindContentCalendar(day);
    bindCalendarDate(day,d);
    day.querySelectorAll('[data-add-note-date]').forEach(el => {
      el.addEventListener('click', ev => { ev.stopPropagation(); window.CalendarExperience ? window.CalendarExperience.add(key) : openNewNoteForDate(d); });
    });
    day.querySelectorAll('[data-post-detail]').forEach(el => {
      el.addEventListener('click', ev => { ev.stopPropagation(); openCalendarPostDetails(key, allDayPosts.filter(p => String(p.id) === el.dataset.postId), []); });
    });
    day.querySelectorAll('[data-note-detail]').forEach(el => {
      el.addEventListener('click', ev => { ev.stopPropagation(); openEditNoteForDate(d, el.dataset.noteDetail); });
    });
    day.onclick = () => openCalendarDayDetails(d);
    grid.appendChild(day);
  }
  renderAgenda();
  renderWeekView();
  updateCalendarViewUI();
  try { window.PostIQToday?.render(); } catch {}
  try { window.PostIQAlerts?.render(); } catch (e) { console.error('[PostIQ] alerts render failed:', e); }
  try { window.PostIQGettingStarted?.render(); } catch (e) { console.error('[PostIQ] getting-started render failed:', e); }
}

// ISO-8601 week number for a date (weeks start Monday; week 1 contains the year's first Thursday).
function isoWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}
function weekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}
function renderWeekView() {
  const weekEl = qs('calWeek'); if (!weekEl) return;
  const notes = getNotes();
  const start = weekStart(state.month);
  const end = new Date(start); end.setDate(start.getDate() + 6);
  weekEl.innerHTML = '';
  weekEl.classList.toggle('has-campaign-bands', [0,1,2,3,4,5,6].some(n => { const x = new Date(start); x.setDate(start.getDate() + n); return window.PostIQCampaigns?.covers?.(fmtDate(x)); }));
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = fmtDate(d);
    const allDayPosts = postsForDateKey(key);
    const allDayNotes = getNotesForDate(key, notes);
    const dayPosts = calendarFilterAllowsPosts() ? allDayPosts : [];
    const dayNotes = calendarFilterNotes(allDayNotes);
    const card = document.createElement('div');
    card.className = `cal-week-day${key === fmtDate(new Date()) ? ' today' : ''}${dayPosts.length ? ' has-posts' : ''}`;
    let html = `<div class="cal-week-day-title"><span class="cal-week-day-name">${d.toLocaleDateString(undefined,{ weekday:'short'})}</span><div class="cal-week-day-title-right"><strong class="cal-week-day-date">${d.toLocaleDateString(undefined,{ month:'short', day:'numeric'})}</strong><button type="button" class="day-add-note-btn" data-add-note-date="${key}" aria-label="Add plan for ${safeText(formatDateWithYear(d))}">+</button></div></div><div class="cal-week-day-summary">${dayPosts.length ? plannerDaySummary(dayPosts) : ''}${dayNotes.length ? ` · ${dayNotes.length} note${dayNotes.length === 1 ? '' : 's'}` : ''}</div>`;
    html += window.PostIQCampaigns?.cellHtml?.(key, { rowStart: i === 0, rowEnd: i === 6, rowKey: fmtDate(start) }) || '';
    html += window.PostIQHolidays?.cellHtml?.(key) || '';
    html += window.PostIQOccasions?.lineHtml?.(key) || '';

    dayPosts.forEach(p => { html += calendarPostPillHtml(p, 'data-week-post', key, 160); });
    dayNotes.forEach(note => { const meta = getNoteTypeMeta(note); html += `<button type="button" class="${calendarNoteClass(note)}" draggable="true" data-week-note="${safeText(note.id)}" style="${notePillStyle(meta)}">${calendarNoteCopy(note,70)}</button>`; });
    html += calendarTargetsForDate(key).map(contentCalendarPill).join('');
    html += dayGapSlotHtml(d);
    card.innerHTML = html;
    bindContentCalendar(card);
    bindCalendarDate(card,d);
    card.querySelectorAll('[data-week-post]').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); openCalendarPostDetails(key, allDayPosts.filter(p => String(p.id) === el.dataset.postId), []); }));
    card.querySelectorAll('[data-week-note]').forEach(el => el.addEventListener('click', ev => { ev.stopPropagation(); openEditNoteForDate(d, el.dataset.weekNote); }));
    card.onclick = () => openCalendarDayDetails(d);

    // Bind add-note buttons same as month view
    card.querySelectorAll('[data-add-note-date]').forEach(el => {
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        window.CalendarExperience ? window.CalendarExperience.add(key) : openNewNoteForDate(d);
      });
    });

    weekEl.appendChild(card);
  }
}
function shiftCalendarRange(direction) {
  state.month = (state.calendarView !== 'month' || window.CalendarExperience?.narrow())
    ? new Date(state.month.getFullYear(), state.month.getMonth(), state.month.getDate()+7*direction)
    : new Date(state.month.getFullYear(), state.month.getMonth()+direction, 1);
}
function setCalendarView(view) {
  state.calendarView = ['week','agenda'].includes(view) ? view : 'month';
  localStorage.setItem(CALENDAR_VIEW_KEY, state.calendarView);
  renderCalendar();
  window.CalendarExperience?.remember();
  safeTrack(() => GA4_Calendar.viewModeChanged(state.calendarView));
}
// "Nov 1–7, 2026" · "Oct 29 – Nov 4" — short enough for a phone toolbar.
function weekRangeLabel(start,end,{year=true}={}) {
  const sameMonth=start.getMonth()===end.getMonth();
  const head=start.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const tail=sameMonth?String(end.getDate()):end.toLocaleDateString(undefined,{month:'short',day:'numeric'});
  return `${head}${sameMonth?'–':' – '}${tail}${year?`, ${end.getFullYear()}`:''}`;
}
// Today only shows when you've wandered away from the period containing today.
function updateTodayButton(mode) {
  const btn=qs('todayMonth'); if(!btn) return;
  const now=new Date();
  let showingToday;
  if(mode==='month') showingToday=state.month.getFullYear()===now.getFullYear() && state.month.getMonth()===now.getMonth();
  else { const s=weekStart(state.month), e=new Date(s); e.setDate(s.getDate()+6); showingToday=fmtDate(now)>=fmtDate(s) && fmtDate(now)<=fmtDate(e); }
  btn.hidden=showingToday;
}
function updateCalendarViewUI() {
  const mode = window.CalendarExperience?.narrow() ? 'agenda' : state.calendarView;
  const root=qs('calendarView'); if(!root) return;
  root.classList.toggle('is-week-view',mode==='week');
  root.classList.toggle('is-month-view',mode==='month');
  root.classList.toggle('is-agenda-view',mode==='agenda');
  qs('calGrid')?.style.setProperty('display',mode==='month'?'grid':'none');
  qs('calWeek')?.style.setProperty('display',mode==='week'?'grid':'none');
  qs('calAgenda')?.style.setProperty('display',mode==='agenda'?'block':'none');
  document.querySelectorAll('[data-calendar-view]').forEach(button=>{
    const active=button.dataset.calendarView===mode;
    button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active));
  });
  window.CalendarExperience?.highlight();
  updateTodayButton(mode);
  if(mode==='week' || mode==='agenda') {
    const start=weekStart(state.month), end=new Date(start); end.setDate(start.getDate()+6);
    const weekLabel=weekRangeLabel(start,end,{year:!window.CalendarExperience?.narrow()});
    // Monday anchors the ISO week, so a Sunday-start grid is numbered by the working week it mostly contains.
    const monday=new Date(start); monday.setDate(start.getDate()+1);
    qs('monthLabel').textContent=mode==='week' && getPlanningSettings().showWeekNumbers ? `${weekLabel} · Wk ${isoWeekNumber(monday)}` : weekLabel;
  }
}


function renderCalendarRunway() {
  const box = qs('calendarRunway'); if (!box) return;
  box.innerHTML = ''; box.className = 'calendar-runway';
  if (!getBufferConnectionState().connected) return; // nothing to measure until signed in
  if (typeof isPaceEnabled === 'function' && !isPaceEnabled()) return; // Pace is switched off
  const settings = getPlanningSettings();
  const scheduled = (state.channels || []).filter(ch => Array.isArray(settings.channelPostingDays?.[String(ch.id)]) && settings.channelPostingDays[String(ch.id)].length);
  if (!(state.channels || []).length) return;
  if (!scheduled.length) {
    box.classList.add('is-setup');
    box.innerHTML = `<div class="runway-prompt"><span class="runway-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3.5 17.5a8.5 8.5 0 1 1 17 0" stroke-linecap="round"/><path d="M12 17.5l4.2-5.2" stroke-linecap="round"/><circle cx="12" cy="17.5" r="1.3"/></svg></span><div><strong>See your days ahead.</strong> Set a posting schedule per channel and the calendar will show how many days you're covered.</div><button class="btn sm" type="button" data-open-schedule="runway">Set posting schedule</button></div>`;
    box.querySelector('[data-open-schedule]')?.addEventListener('click', () => window.YourPace?.open?.());
    return;
  }
  const coverage = getQueueCoverage(90);
  const today = PostIQCoverage.dayKey(new Date());
  const fmt = key => { try { return new Date(key + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); } catch { return key; } };
  const dups = window.PostIQChannelIcons?.duplicateNames?.();
  const label = ch => window.PostIQChannelIcons ? window.PostIQChannelIcons.label(ch, { dups }) : `<span class="ch-label">${safeText(ch.displayName || ch.name || ch.id)}</span>`;
  const infos = scheduled
    .map(ch => ({ ch, info: PostIQCoverage.runwayInfo(coverage.rows, ch.id, today) }))
    .filter(x => x.info.state === 'covered' || x.info.state === 'gap');
  if (!infos.length) return; // data not confident — connection strip handles it

  // One summary line; per-channel detail is tucked behind "Details".
  const gapInfos = infos.filter(x => x.info.state === 'gap').sort((a, b) => a.info.days - b.info.days);
  let tone = 'covered', headline;
  if (!gapInfos.length) {
    headline = `You're covered across your channels — a break is fine.`;
  } else {
    const soonest = gapInfos[0];
    tone = soonest.info.days === 0 ? 'now' : soonest.info.days < 3 ? 'low' : 'ok';
    const when = soonest.info.days === 0 ? 'today' : `in <strong>${soonest.info.days} day${soonest.info.days === 1 ? '' : 's'}</strong> (${fmt(soonest.info.date)})`;
    const more = gapInfos.length > 1 ? ` · ${gapInfos.length} channels need content` : '';
    headline = `Next content due ${when} — ${label(soonest.ch)}${more}`;
  }

  const lines = infos.map(({ ch, info }) => {
    if (info.state === 'covered') return `<li class="runway-line is-good"><span class="runway-dot"></span><span class="runway-ch">${label(ch)}</span><span class="runway-msg">Covered — nothing needed today.</span></li>`;
    const t = info.days === 0 ? 'now' : info.days < 3 ? 'low' : 'ok';
    const msg = info.days === 0 ? 'New content needed today.'
      : info.days < 3 ? `${info.days} day${info.days === 1 ? '' : 's'} left — add by <strong>${fmt(info.date)}</strong>.`
      : `Covered for <strong>${info.days} days</strong> — by <strong>${fmt(info.date)}</strong>.`;
    return `<li class="runway-line is-${t}"><span class="runway-dot"></span><span class="runway-ch">${label(ch)}</span><span class="runway-msg">${msg}</span></li>`;
  }).join('');

  box.classList.add('is-active', `tone-${tone}`);
  box.innerHTML = `<div class="runway-bar"><span class="runway-dot"></span><span class="runway-summary">${headline}</span>${infos.length > 1 ? '<button class="runway-toggle" type="button" aria-expanded="false">Details</button>' : ''}</div><ul class="runway-list" hidden>${lines}</ul>`;
  const toggle = box.querySelector('.runway-toggle'); const list = box.querySelector('.runway-list');
  toggle?.addEventListener('click', () => { const open = list.hidden; list.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.textContent = open ? 'Hide' : 'Details'; });
}

// Channels the user has given an explicit posting schedule (what coverage measures).
function scheduledPlanningChannels() {
  const settings = getPlanningSettings();
  return (state.channels || []).filter(ch => Array.isArray(settings.channelPostingDays?.[String(ch.id)]) && settings.channelPostingDays[String(ch.id)].length);
}
function dayCoverageRows(date) {
  const scheduled = scheduledPlanningChannels();
  if (!getBufferConnectionState().connected || !scheduled.length) return [];
  const daily = window.PostIQCoverage.calculate({ posts: state.scheduled, published: state.published, channels: state.channels, settings: getPlanningSettings(), now: date, days: 1, connected: true, meta: state.scheduledCoverage });
  const ids = new Set(scheduled.map(c => String(c.id)));
  return daily.rows.filter(r => ids.has(String(r.channelId)));
}
function dayGapSlotHtml(date) {
  if (fmtDate(date) < fmtDate(new Date())) return '';
  const { posts, channels, stale, names } = dayGapSummary(date);
  if (!posts) return '';
  // How many posts this day still needs, visible at a glance while planning.
  // On stale Buffer data the last-known count stays up, just marked unconfirmed.
  const label = `▲ ${posts} open slot${posts === 1 ? '' : 's'}`;
  const detail = names.length ? ` (${names.join(', ')})` : '';
  const title = `${posts} post${posts === 1 ? '' : 's'} still needed across ${channels} channel${channels === 1 ? '' : 's'}${detail}${stale ? ' · based on your last sync' : ''} — click to fill`;
  return `<button type="button" class="day-gap-slot${stale ? ' is-stale' : ''}" title="${safeText(title)}" aria-label="${safeText(title)}">${label}</button>`;
}
// Posts still missing on a day, summed across channels. Stale rows count with
// their last-known numbers so the per-day count doesn't vanish between syncs.
function dayGapSummary(date) {
  const rows = dayCoverageRows(date).filter(r => (r.status === 'gap' || r.status === 'stale') && (r.missingCount ?? 1) > 0);
  const names = rows.map(r => {
    const ch = (state.channels || []).find(c => String(c.id) === String(r.channelId));
    const name = (ch && window.PostIQChannelIcons?.plainName?.(ch)) || ch?.displayName || ch?.name || ch?.service || String(r.channelId);
    const n = r.missingCount ?? 1;
    return n > 1 ? `${name} ×${n}` : name;
  });
  return { posts: rows.reduce((sum, r) => sum + (r.missingCount ?? 1), 0), channels: rows.length, stale: rows.some(r => r.status === 'stale'), names };
}
function dayGapCount(date) { return dayCoverageRows(date).filter(r => r.status === 'gap').length; }
// Per-platform coverage breakdown for the day-detail view — this is where the
// gap detail and the "Add for this channel" action live.
function dayCoverageDetailHtml(date) {
  const rows = dayCoverageRows(date).filter(r => r.status === 'gap' || r.status === 'scheduled');
  if (!rows.length) return '';
  const dups = window.PostIQChannelIcons?.duplicateNames?.();
  const gaps = rows.filter(r => r.status === 'gap').length;
  const items = rows.sort((a, b) => (a.status === 'gap' ? 0 : 1) - (b.status === 'gap' ? 0 : 1)).map(r => {
    const ch = state.channels.find(c => String(c.id) === String(r.channelId));
    const label = window.PostIQChannelIcons ? window.PostIQChannelIcons.label(ch, { dups }) : safeText(ch?.displayName || r.channelId);
    const gap = r.status === 'gap';
    // One-tap reshare when the Shelf has something that fits this channel.
    const canReshare = gap && !!window.PostIQToday?.suggestionFor?.(fmtDate(date), String(r.channelId)) && !!window.PostIQToday?.slotTime?.(fmtDate(date), String(r.channelId));
    const actions = gap ? `${canReshare ? `<button class="btn sm" type="button" data-cov-reshare="${safeText(r.channelId)}" title="Queue a kept Shelf post on this day">Reshare</button>` : ''}<button class="btn sm${canReshare ? ' ghost' : ''}" type="button" data-cov-add="${safeText(r.channelId)}">Write</button>` : '';
    return `<li class="day-cov-row ${gap ? 'is-gap' : 'is-ok'}"><span class="day-cov-status" aria-hidden="true">${gap ? '▲' : '✓'}</span>${label}<span class="day-cov-msg">${gap ? 'needs content' : 'covered'}</span>${actions}</li>`;
  }).join('');
  const head = gaps ? `${gaps} channel${gaps === 1 ? ' needs' : 's need'} content` : 'All channels covered';
  return `<div style="margin-bottom:16px;"><div class="post-detail-label">Coverage · ${head}</div><ul class="day-cov-list">${items}</ul></div>`;
}

function detectQueueGaps() {
  const panel = qs('gapsPanel'); const list = qs('gapsList');
  if (!panel || !list || !getBufferConnectionState().connected) { if (panel) panel.style.display = 'none'; return; }
  const settings = getPlanningSettings();
  if (!settings.showQueueGaps) { panel.style.display = 'none'; return; }
  const coverage = getQueueCoverage(7);
  panel.style.display = 'block';
  list.innerHTML = '';
  coverage.rows.forEach(row => {
    if (row.status === 'scheduled' || row.status === 'off') return;
    const chip = document.createElement('button'); chip.className = 'gap-chip';
    const channel = state.channels.find(c => String(c.id) === row.channelId);
    chip.textContent = `${row.date} · ${channel?.displayName || channel?.name || row.channelId}: ${row.status}`;
    chip.onclick = () => { const date=new Date(row.date+'T12:00:00'); state.month=date; activateView('calendarView','queue_health_gap'); renderCalendar(); openDayNote(date); };
    list.appendChild(chip);
  });

}

function openDayNote(date) { openCalendarDayDetails(date); }

function populateNoteModal(date, existing = null) {
  const key = fmtDate(date);
  qs('noteDateLabel').textContent = `${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · ${existing ? 'Edit note' : 'Add note'}`;
  qs('noteText').value = existing ? existing.text || '' : '';
  renderNoteTypeOptions(existing ? getNoteTypeMeta(existing).id : getDefaultNoteType().id);
  const dayPosts = postsForDateKey(key);
  const noteCount = getNotesForDate(key).length;
  qs('dayPostPreview').innerHTML = `<div style="font-size:12px;color:var(--subtle);margin-bottom:8px;">${dayPosts.length} post${dayPosts.length === 1 ? '' : 's'} · ${noteCount} existing note${noteCount === 1 ? '' : 's'}</div>`;
  qs('noteStatus').textContent = '';
  const doneButton=qs('calendarNoteDone');
  if(doneButton) {
    doneButton.hidden=!(existing && isActionNote(existing));
    doneButton.textContent=existing?.completedAt?'Reopen action':'Mark action done';
    doneButton.setAttribute('aria-pressed',String(!!existing?.completedAt));
    doneButton.onclick=()=>{toggleNoteDone(key,existing.id);renderCalendar();openEditNoteForDate(date,existing.id);};
  }
  const completion=qs('noteCompletionStatus');
  completion.hidden=!(existing && isActionNote(existing));
  completion.textContent=existing?.completedAt?'✓ Done — this action is complete.':'□ To do — this action is not complete.';
  completion.setAttribute('role','status');
  openModal('noteModal');
}

function openNewNoteForDate(date) {
  window.CalendarExperience?.remember(fmtDate(date));
  state.selectedDate = date;
  state.editingNoteId = null;
  populateNoteModal(date, null);
}

function openEditNoteForDate(date, noteId) {
  window.CalendarExperience?.remember(fmtDate(date));
  const key = fmtDate(date);
  const existing = getNotesForDate(key).find(n => n.id === noteId);
  if (!existing) { openNewNoteForDate(date); return; }
  state.selectedDate = date;
  state.editingNoteId = existing.id;
  populateNoteModal(date, existing);
}

function openAddNoteForDate(date, noteId = null) {
  if (noteId) openEditNoteForDate(date, noteId);
  else openNewNoteForDate(date);
}

function resetNoteForm() {
  const textEl = qs('noteText'); if (textEl) textEl.value = '';
  renderNoteTypeOptions(getDefaultNoteType().id);
  const preview = qs('dayPostPreview'); if (preview) preview.innerHTML = '';
  const status = qs('noteStatus'); if (status) status.textContent = '';
  state.selectedDate = null;
  state.editingNoteId = null;
}

function saveNote() {
  if (!state.selectedDate) return;
  const key = fmtDate(state.selectedDate);
  const text = qs('noteText').value.trim();
  if (!text) { qs('noteStatus').textContent = 'Add note text first.'; return; }
  const typeId = qs('noteTag').value || 'note';
  const typeMeta = getNoteTypes().find(t => t.id === typeId) || DEFAULT_NOTE_TYPES[0];
  const notes = getNotes();
  const list = getNotesForDate(key, notes);
  const now = new Date().toISOString();
  const existingIdx = state.editingNoteId ? list.findIndex(n => n.id === state.editingNoteId) : -1;
  const nextNote = {
    ...(existingIdx >= 0 ? list[existingIdx] : {}),
    id: existingIdx >= 0 ? list[existingIdx].id : createNoteId(),
    date: key,
    text,
    typeId: typeMeta.id,
    label: typeMeta.label,
    color: typeMeta.color,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : now,
    updatedAt: now
  };
  if (existingIdx >= 0) list[existingIdx] = nextNote;
  else list.push(nextNote);
  notes[key] = list;
  setNotes(notes);
  renderCalendar();
  closeModal('noteModal');
  resetNoteForm();
  activateView('calendarView');

  showToast(existingIdx >= 0 ? 'Note updated' : 'Note saved', 'success');
  if (existingIdx < 0) safeTrack(() => GA4_Calendar.noteAdded(['note', 'idea', 'reminder'].includes(typeMeta.id) ? typeMeta.id : 'note'));
}

function deleteNote() {
  if (!state.selectedDate || !state.editingNoteId) { resetNoteForm(); closeModal('noteModal'); return; }
  const key = fmtDate(state.selectedDate);
  const notes = getNotes();
  const next = getNotesForDate(key, notes).filter(n => n.id !== state.editingNoteId);
  if (next.length) notes[key] = next; else delete notes[key];
  setNotes(notes);
  renderCalendar();
  closeModal('noteModal');
  resetNoteForm();
  activateView('calendarView');
  showToast('Note deleted');
}

// Adds a note to a date without opening the note modal. Used by the Notebook
// "save to date" action. Returns the stored note.
function addNoteForDateKey(dateKey, text, typeId = 'inspiration') {
  const clean = String(text || '').trim();
  if (!dateKey || !clean) return null;
  const typeMeta = getNoteTypes().find(t => t.id === typeId) || getDefaultNoteType();
  const notes = getNotes();
  const list = getNotesForDate(dateKey, notes);
  const now = new Date().toISOString();
  const note = { id: createNoteId(), date: dateKey, text: clean, typeId: typeMeta.id, label: typeMeta.label, color: typeMeta.color, createdAt: now, updatedAt: now };
  list.push(note);
  notes[dateKey] = list;
  setNotes(notes);
  return note;
}

function appendTextToCompose(label, dateKey, text) {
  const editor = qs('composerEditor');
  if (!editor) return false;
  const payload = `[${label}] ${dateKey}\n${text}`;
  editor.innerText = editor.innerText ? `${editor.innerText}\n\n${payload}` : payload;
  editor.dispatchEvent(new InputEvent('input', { bubbles: true, cancelable: true }));
  updateComposerClearButtonVisibility();
  return true;
}

function sendNoteToDraft() {
  if (!state.selectedDate) return;
  const text = qs('noteText').value.trim();
  if (!text) { qs('noteStatus').textContent = 'Add a note first.'; return; }
  const typeMeta = getNoteTypes().find(t => t.id === qs('noteTag').value) || DEFAULT_NOTE_TYPES[0];
  appendTextToCompose(typeMeta.label, fmtDate(state.selectedDate), text);
  closeModal('noteModal'); resetNoteForm(); activateView('composerView');
  showToast('Note sent to Compose');
}

// Planned-action notes: done state lives on the note itself (completedAt), so it
// survives reloads and is carried through normalizeNoteForDate's spread.
function toggleNoteDone(dateKey, noteId) {
  const notes = getNotes();
  const list = getNotesForDate(dateKey, notes);
  const note = list.find(n => n.id === noteId);
  if (!note) return null;
  note.completedAt = note.completedAt ? null : new Date().toISOString();
  note.updatedAt = new Date().toISOString();
  notes[dateKey] = list;
  setNotes(notes);
  return note;
}

function calendarFiltersActive() {
  return !!state.calendarChannel || isContentCalendarMode() || (state.calendarFilter || 'all') !== 'all';
}
function renderAgenda() {
  const agenda=qs('calAgenda'); if(!agenda) return;
  agenda.innerHTML='';
  const first=weekStart(state.month);
  const count=7;
  for(let i=0;i<count;i++) {
    const date=new Date(first.getFullYear(),first.getMonth(),first.getDate()+i), key=fmtDate(date);
    const posts=!isContentCalendarMode() && calendarFilterAllowsPosts()?postsForDateKey(key):[];
    const notes=isContentCalendarMode()?[]:calendarFilterNotes(getNotesForDate(key));
    const targets=isContentCalendarMode()?contentCalendarEntries().filter(entry=>entry.date===key):calendarTargetsForDate(key);
    const day=document.createElement('section');day.className='calendar-agenda-day';
    day.innerHTML=`<div class="calendar-agenda-heading"><strong>${safeText(date.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}))}</strong><button type="button" class="btn sm ghost" data-agenda-add aria-label="Add a plan for ${key}">+ Add</button></div>${window.PostIQHolidays?.cellHtml?.(key) || ''}${window.PostIQOccasions?.lineHtml?.(key) || ''}`
      +posts.map(p=>calendarPostPillHtml(p,'data-agenda-post',key,180)).join('')
      +notes.map(n=>`<button type="button" class="${calendarNoteClass(n)}" data-agenda-note="${safeText(n.id)}" style="${notePillStyle(getNoteTypeMeta(n))}">${calendarNoteCopy(n)}</button>`).join('')
      +targets.map(contentCalendarPill).join('')
      +(isContentCalendarMode()?'':(window.PostIQCampaigns?.detailHtml?.(key,{heading:false})||''))
      +dayGapSlotHtml(date);
    const empty=!posts.length&&!notes.length&&!targets.length&&!window.PostIQCampaigns?.covers?.(key);
    day.classList.toggle('is-empty',empty);
    if(empty && !day.querySelector('.day-gap-slot')) day.insertAdjacentHTML('beforeend',`<p class="calendar-agenda-empty">${calendarFiltersActive()?'Nothing matches your filters':'Nothing planned'}</p>`);
    bindCalendarDate(day,date);bindContentCalendar(day);
    day.querySelector('[data-agenda-add]').onclick=()=>window.CalendarExperience.add(key);
    day.querySelectorAll('[data-agenda-post]').forEach(button=>button.onclick=()=>openCalendarPostDetails(key,posts.filter(p=>String(p.id)===button.dataset.postId),[]));
    day.querySelectorAll('[data-agenda-note]').forEach(button=>button.onclick=()=>openEditNoteForDate(date,button.dataset.agendaNote));
    agenda.appendChild(day);
  }
}

// Calendar snapshot share
function showShareCopyError() {
  if (typeof showGlobalStatus === 'function') {
    showGlobalStatus('Could not copy the snapshot link. Select the link and copy it manually.', { type: 'error', title: 'Copy failed' });
  } else if (typeof showToast === 'function') {
    showToast('Could not copy', 'error');
  }
}
function setGenerateShareText(text) {
  const generate = qs('generateShare');
  if (generate) generate.textContent = text;
}
function updateShareUrlWarning(link = qs('shareLink')?.value || '') {
  const warning = qs('shareUrlWarning');
  if (!warning) return;
  const len = String(link || '').length;
  warning.classList.toggle('strong', len > 10000);
  if (len > 10000) {
    warning.textContent = 'This snapshot link is very long and may not work in every app. Try sharing a week view or excluding planning notes.';
    warning.style.display = 'block';
  } else if (len > 6000) {
    warning.textContent = 'This snapshot link is getting long. It should still work, but a week view may be easier to share.';
    warning.style.display = 'block';
  } else {
    warning.textContent = '';
    warning.style.display = 'none';
  }
}
function resetShareForm({ resetRange = true } = {}) {
  const title = qs('shareCustomTitle'); if (title) title.value = '';
  const note = qs('shareNote'); if (note) note.value = '';
  const link = qs('shareLink'); if (link) link.value = '';
  shareState.dirty = true;
  shareState.lastLink = '';
  const meta = qs('shareLinkMeta'); if (meta) meta.style.display = 'none';
  const empty = qs('shareEmptyHint'); if (empty) empty.style.display = 'none';
  updateShareUrlWarning('');
  setGenerateShareText('Generate link');
  const copy = qs('copyShare'); if (copy) copy.textContent = 'Copy';
  const range = qs('shareRange'); if (range && resetRange) range.value = 'month';
}
function openShareSnapshotModal() {
  if (!getFeatureFlag('snapshots')) { showFeaturePaused('snapshots'); return; }
  resetShareForm();
  updateShareSummary();
  openModal('shareModal');
}

function visibleWeekBounds() {
  const base = new Date(state.month);
  const today = new Date();
  if (today.getFullYear() === state.month.getFullYear() && today.getMonth() === state.month.getMonth()) base.setDate(today.getDate());
  const start = new Date(base); start.setHours(0,0,0,0); start.setDate(base.getDate() - base.getDay());
  const end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23,59,59,999);
  return { start, end };
}
function rangeLabelForSnapshot(range) {
  if (range === 'week') {
    const { start, end } = visibleWeekBounds();
    return `This week · ${start.toLocaleDateString(undefined, { month:'short', day:'numeric' })}–${end.toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' })}`;
  }
  return monthLabel(state.month);
}
function defaultSnapshotTitle(range, label) {
  if (range === 'week') return String(label || '').replace(/^This week\s*·\s*/i, '') + ' content plan';
  return `${monthLabel(state.month)} content plan`;
}
function snapshotDisplayTitle(snap) {
  if (snap.customTitle) return snap.customTitle;
  const range = getSnapshotRange(snap);
  if (range === 'week') return String(snap.rangeLabel || snap.title || 'This week').replace(/^This week\s*·\s*/i, '').replace(/\s*content plan$/i, '') + ' content plan';
  return snap.title || (snap.month ? `${snap.month} content plan` : 'Content Plan');
}
function buildSnapshotPayload() {
  const include     = !!qs('includeNotes')?.checked;
  const customTitle = (qs('shareCustomTitle')?.value || '').trim();
  const message     = (qs('shareNote')?.value || '').trim();
  const range       = qs('shareRange')?.value || 'month';
  const bounds      = range === 'week' ? visibleWeekBounds() : null;
  const inRange = value => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return false;
    if (range === 'week') return d >= bounds.start && d <= bounds.end;
    return d.getFullYear() === state.month.getFullYear() && d.getMonth() === state.month.getMonth();
  };
  const posts = getPlannerPosts().filter(p => inRange(getPostPlanningAt(p)));
  const allNotes   = getNotes();
  const rangeNotes = Object.entries(allNotes)
    .filter(([k]) => inRange(k + 'T12:00:00'))
    .flatMap(([date, list]) => getNotesForDate(date, allNotes).map(note => ({ ...note, date, ...getNoteTypeMeta(note) })));
  const label      = rangeLabelForSnapshot(range);
  const snapshotId = generateSnapshotId();
  const title      = customTitle || defaultSnapshotTitle(range, label);
  return {
    payload: {
      snapshotId, createdAt: Date.now(), period: range, month: range === 'month' ? monthLabel(state.month) : '', rangeLabel: label,
      rangeStart: range === 'week' ? fmtDate(bounds.start) : '', rangeEnd: range === 'week' ? fmtDate(bounds.end) : '', title, customTitle, message,
      includeNotes: include,
      noteTypes: getNoteTypes(),
      posts: posts.map(snapshotPostPayload),
      notes: include ? rangeNotes : []
    },
    label,
    posts,
    rangeNotes,
    include
  };
}
function updateShareSummary() {
  const { label, posts, rangeNotes, include } = buildSnapshotPayload();
  const name = qs('shareMonthName'); if (name) name.textContent = label;
  const count = qs('sharePostCount'); if (count) count.textContent = posts.length;
  const empty = qs('shareEmptyHint'); if (empty) empty.style.display = posts.length === 0 ? 'block' : 'none';
  return { posts, rangeNotes, include };
}
function markShareNeedsRefresh() {
  updateShareSummary();
  const link = qs('shareLink')?.value || '';
  shareState.dirty = !!link;
  if (link) setGenerateShareText('Refresh link');
  else setGenerateShareText('Generate link');
  const meta = qs('shareLinkMeta');
  if (meta && link) meta.textContent = 'Snapshot settings changed. Refresh the link before sharing.';
  updateShareUrlWarning(link);
}
function shareSnapshot() {
  if (!getFeatureFlag('snapshots')) { showFeaturePaused('snapshots'); return ''; }
  const { payload } = buildSnapshotPayload();
  updateShareSummary();
  const encoded = toBase64Url(JSON.stringify(payload));
  const link = location.origin + location.pathname + '#share=' + payload.snapshotId + '.' + encoded;
  const linkInput = qs('shareLink'); if (linkInput) linkInput.value = link;
  shareState.dirty = false;
  shareState.lastLink = link;
  safeTrack(() => GA4_Calendar.snapshotCreated({ range: qs('shareRange')?.value || 'month', channelCount: state.channels.length, postCount: getPlannerPosts().length }));
  const meta = qs('shareLinkMeta');
  if (meta) {
    meta.textContent = 'Anyone with this link can view the snapshot. No PostIQ account needed.';
    meta.style.display = 'block';
  }
  updateShareUrlWarning(link);
  setGenerateShareText('Link ready');
  if (shareState.readyTimer) clearTimeout(shareState.readyTimer);
  shareState.readyTimer = setTimeout(() => setGenerateShareText('Refresh link'), 2200);
  return link;
}
async function copyCurrentShareLink() {
  if (!getFeatureFlag('snapshots')) { showFeaturePaused('snapshots'); return; }
  let link = qs('shareLink')?.value || '';
  if (!link || shareState.dirty) link = shareSnapshot();
  if (!link) { showShareCopyError(); return; }
  const ok = await copyTextSafe(link);
  const btn = qs('copyShare');
  if (ok) {
    if (btn) btn.textContent = 'Copied!';
    if (shareState.copyTimer) clearTimeout(shareState.copyTimer);
    shareState.copyTimer = setTimeout(() => { const nextBtn = qs('copyShare'); if (nextBtn) nextBtn.textContent = 'Copy'; }, 1800);
    safeTrack(() => GA4_Calendar.snapshotLinkCopied());
    safeTrack(() => GA4_Calendar.snapshotShared('copy_link'));
  } else {
    showShareCopyError();
  }
}


function postDetailCardsHtml(posts, { editable = false } = {}) {
  return posts.map((p, idx) => {
    const platform = postPlatformLabel(p) || postChannelLabel(p);
    const channel = postChannelLabel(p);
    const published = isPublishedPost(p);
    const statusLabel = published ? 'Published' : 'Scheduled';
    const externalLink = toSafeExternalUrl(p.externalLink);
    const collapsible = (p.text || '').length > 240 || (p.text || '').split('\n').length > 4;
    return `<div class="snap-modal-post${published ? ' is-published' : ''}">
      <div class="snap-modal-post-hdr">
        <div class="snap-modal-post-meta">
          ${platformLogoHtml(p)}
          <span class="snap-post-num">Post ${idx + 1}</span>
          ${platform ? '<span class="snap-platform-badge">' + safeText(platform) + '</span>' : ''}
          ${channel && channel !== platform ? '<span class="snap-platform-badge">' + safeText(channel) + '</span>' : ''}
          <span class="snap-platform-badge${published ? ' is-published' : ''}">${statusLabel}</span>
        </div>
        <span class="snap-scheduled-time">${safeText(formatDateTime(getPostPlanningAt(p)))}</span>
      </div>
      ${published ? `<details class="snap-sent-details"><summary><span class="snap-sent-preview">${safeText(p.text || '(no copy)')}</span><span class="snap-sent-open">Open post</span><span class="snap-sent-close">Close post</span></summary>` : ''}
      <div class="snap-modal-post-body${!published && collapsible ? ' is-collapsed' : ''}" id="detail-post-copy-${idx}">${safeText(p.text || '(no copy)')}</div>
      ${!published && collapsible ? `<button type="button" class="btn sm ghost snap-post-expand" data-expand-post aria-expanded="false" aria-controls="detail-post-copy-${idx}">See more</button>` : ''}
      ${mediaPreviewHtml(p)}
      <div class="snap-modal-post-copy">
        ${editable && !published && p.id ? `<button type="button" class="btn sm primary" data-edit-scheduled="${safeText(p.id)}">Edit / reschedule</button>` : ''}
        <button class="btn sm ghost" data-copy="${safeText(p.text || '')}">Copy post</button>
        ${externalLink ? `<a class="btn sm ghost" href="${safeText(externalLink)}" target="_blank" rel="noopener">View post ↗</a>` : ''}
      </div>
      <div class="scheduled-post-editor" data-scheduled-editor hidden></div>
      ${published ? '</details>' : ''}
    </div>`;
  }).join('');
}
function noteCardsHtml(notes, noteTypes = getNoteTypes()) {
  return (notes || []).map(n => {
    const meta = getNoteTypeMeta(n, noteTypes);
    return `<div class="snap-modal-note" style="background:${rgbaFromHex(meta.color, .06)};border-color:${rgbaFromHex(meta.color, .24)};"><div class="snap-modal-note-label" style="color:${normalizeHexColor(meta.color)};">${safeText(meta.label || 'Note')}</div><div class="snap-modal-note-text">${safeText(n.text || '')}</div></div>`;
  }).join('');
}
function bindPostDetailCopy(bodyEl) {
  window.PostIQPostEditor?.bind(bodyEl);
  bodyEl.querySelectorAll('[data-expand-post]').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') !== 'true';
      btn.previousElementSibling.classList.toggle('is-collapsed', !expanded);
      btn.setAttribute('aria-expanded', String(expanded));
      btn.textContent = expanded ? 'See less' : 'See more';
    });
  });
  bodyEl.querySelectorAll('[data-copy]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ok = await copyTextSafe(btn.dataset.copy);
      if (ok) { btn.textContent = 'Copied!'; setTimeout(() => { btn.textContent = 'Copy post'; }, 1800); }
      else showToast('Could not copy', 'error');
    });
  });
}
function editableNoteCardsHtml(notes, noteTypes = getNoteTypes()) {
  return (notes || []).map(n => {
    const meta = getNoteTypeMeta(n, noteTypes);
    const isAction = isActionNote(n);
    const done = !!n.completedAt;
    const actionButtons = isAction
      ? `<button class="btn sm" data-draft-note="${safeText(n.id || '')}">Draft</button><button class="btn sm ghost" data-toggle-done="${safeText(n.id || '')}">${done ? 'Reopen' : 'Mark done'}</button>`
      : '';
    return `<div class="snap-modal-note${done ? ' is-done' : ''}" style="background:${rgbaFromHex(meta.color, .06)};border-color:${rgbaFromHex(meta.color, .24)};${done ? 'opacity:.6;' : ''}"><div class="snap-modal-note-label" style="color:${normalizeHexColor(meta.color)};">${safeText(meta.label || 'Note')}${isAction ? (done ? ' · ✓ Done' : ' · □ To do') : ''}</div><div class="snap-modal-note-text">${safeText(n.text || '')}</div><div class="snap-modal-note-actions">${actionButtons}<button class="btn sm ghost" data-edit-note="${safeText(n.id || '')}">Edit note</button></div></div>`;
  }).join('');
}
function openCalendarDayDetails(date) {
  const key = fmtDate(date);
  window.CalendarExperience?.remember(key);
  const posts = postsForDateKey(key);
  const notes = getNotesForDate(key);
  const titleEl = qs('sharedDayTitle');
  const bodyEl = qs('sharedDayBody');
  if (!titleEl || !bodyEl) return;
  titleEl.textContent = formatDateOnly(key);
  const sections = [];
  sections.push('<div class="day-detail-actions" role="group" aria-label="Plan this day"><button class="btn primary" data-add-note>Add planning note</button><button class="btn" data-start-draft>Start draft</button><button class="btn" data-plan-campaign>Plan a campaign / newsletter</button></div><p class="calendar-state">Plans stay separate from scheduled Buffer posts. Schedule only when you are ready.</p>');
  const coverageHtml = dayCoverageDetailHtml(date);
  if (coverageHtml) sections.push(coverageHtml);
  const campHtml = window.PostIQCampaigns?.detailHtml?.(key);
  if (campHtml) sections.push(campHtml);
  const ideasHtml = window.PostIQOccasions?.detailHtml?.(key);
  if (ideasHtml) sections.push(ideasHtml);
  if (posts.length) sections.push(`<div style="margin-bottom:16px;"><div class="post-detail-label">${posts.length} post${posts.length > 1 ? 's' : ''}</div>${postDetailCardsHtml(posts, { editable: true })}</div>`);
  if (notes.length) sections.push(`<div style="margin-bottom:16px;"><div class="post-detail-label">${notes.length} Planning note${notes.length > 1 ? 's' : ''}</div>${editableNoteCardsHtml(notes)}</div>`);
  if (!posts.length && !notes.length && !campHtml) sections.push('<div class="empty-state day-empty-state"><div class="empty-title">No plans yet</div><div class="empty-desc">Start with a note or draft. Nothing is scheduled until you choose to send it to Buffer.</div><button class="btn sm primary" type="button" onclick="window.activateView?.(\'composerView\', \'empty_calendar\')">Write your first post</button></div>');
  sections.push(calendarTargetsForDate(key).map(contentCalendarPill).join(''));
  bodyEl.innerHTML = sections.join('');
  bindPostDetailCopy(bodyEl);
  bindContentCalendar(bodyEl);
  window.PostIQOccasions?.bindDetail?.(bodyEl, key);
  bodyEl.querySelector('[data-start-draft]')?.addEventListener('click',()=>window.CalendarExperience.compose(key));
  bodyEl.querySelector('[data-plan-campaign]')?.addEventListener('click',()=>{ closeModal('sharedDayModal'); window.PostIQCampaigns?.open(null, key); });
  bodyEl.querySelectorAll('[data-cov-add]').forEach(btn => btn.addEventListener('click', () => {
    const chId = String(btn.dataset.covAdd);
    closeModal('sharedDayModal');
    // Pass the channel to Compose; don't touch the calendar's channel filter,
    // or the calendar comes back quietly filtered to this one channel.
    window.CalendarExperience?.compose(key, chId);
    const sel = qs('composerChannel'); if (sel) sel.dispatchEvent(new Event('change'));
  }));
  bodyEl.querySelectorAll('[data-cov-reshare]').forEach(btn => btn.addEventListener('click', async () => {
    await window.PostIQToday?.queue?.(key, String(btn.dataset.covReshare), btn);
    if (qs('sharedDayModal')?.classList.contains('open')) openCalendarDayDetails(date);
  }));
  bodyEl.querySelector('[data-add-note]')?.addEventListener('click', () => { closeModal('sharedDayModal'); openAddNoteForDate(date); });
  bodyEl.querySelectorAll('[data-edit-note]').forEach(btn => btn.addEventListener('click', () => { closeModal('sharedDayModal'); openAddNoteForDate(date, btn.dataset.editNote); }));
  bodyEl.querySelectorAll('[data-toggle-done]').forEach(btn => btn.addEventListener('click', () => {
    toggleNoteDone(key, btn.dataset.toggleDone);
    openCalendarDayDetails(date);
    renderCalendar();
  }));
  bodyEl.querySelectorAll('[data-draft-note]').forEach(btn => btn.addEventListener('click', () => {
    const note = getNotesForDate(key).find(n => n.id === btn.dataset.draftNote);
    if (!note) return;
    closeModal('sharedDayModal');
    appendTextToCompose(getNoteTypeMeta(note).label, key, note.text);
    window.CalendarExperience?.compose(key);
    showToast('Note sent to Compose');
  }));
  openModal('sharedDayModal');
}
function openCalendarPostDetails(key, posts, notes = []) {
  window.CalendarExperience?.remember(key);
  openPostDetails(key, { posts, notes }, { title: formatDateOnly(key), noteTypes: getNoteTypes(), editable: true });
}
function openPostDetails(key, data, options = {}) {
  const titleEl = qs('sharedDayTitle');
  const bodyEl  = qs('sharedDayBody');
  if (!titleEl || !bodyEl) return;
  titleEl.textContent = options.title || formatDateOnly(key);
  const sections = [];
  if (data.posts && data.posts.length) {
    sections.push(`<div style="margin-bottom:16px;"><div class="post-detail-label">${data.posts.length} post${data.posts.length > 1 ? 's' : ''}</div>${postDetailCardsHtml(data.posts, { editable: !!options.editable })}</div>`);
  } else {
    sections.push('<div class="empty-state" style="padding:20px 16px 10px;"><div class="empty-title">No post on this day</div><div class="empty-desc">No loaded post on this day. Check sync completeness before treating it as empty.</div></div>');
  }
  if (data.notes && data.notes.length) {
    sections.push(`<div><div class="post-detail-label">Planning notes</div>${noteCardsHtml(data.notes, options.noteTypes || getNoteTypes())}</div>`);
  }
  bodyEl.innerHTML = sections.join('');
  bindPostDetailCopy(bodyEl);
  openModal('sharedDayModal');
}
function openSharedDayDetails(key, data, snap = {}) {
  openPostDetails(key, { posts: data.posts || [], notes: snap.includeNotes !== false ? (data.notes || []) : [] }, { title: formatDateOnly(key), noteTypes: snap.noteTypes || DEFAULT_NOTE_TYPES });
}

function getSnapshotRange(snap) {
  return snap?.period || snap?.range || 'month';
}
function getSharedBaseDate(snap) {
  if (snap.rangeStart) {
    const d = new Date(snap.rangeStart + 'T00:00:00');
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (snap.posts?.[0]?.dueAt) {
    const d = new Date(snap.posts[0].dueAt);
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (snap.notes?.[0]?.date) {
    const d = new Date(snap.notes[0].date + 'T00:00:00');
    if (!Number.isNaN(d.getTime())) return d;
  }
  if (snap.month) {
    const d = new Date(snap.month + ' 1');
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}
function renderSharedDayCell(grid, key, date, data, snap, { inMonth = true } = {}) {
  const visibleNotes = snap.includeNotes !== false ? (data.notes || []) : [];
  const hasContent = (data.posts || []).length > 0 || visibleNotes.length > 0;
  const day = document.createElement('div');
  day.className = 'cal-day' + (!inMonth ? ' other-month' : '') + (hasContent ? ' has-content' : ' empty-day');
  let inner = '<div class="day-num">' + date.getDate() + '</div>';
  if (data.posts.length) {
    inner += '<div class="day-count">' + data.posts.length + '</div>';
    data.posts.slice(0,2).forEach(post => { const published = isPublishedPost(post); inner += '<div class="day-post-pill' + (published ? ' is-published' : '') + '">' + (published ? '✓ ' : '') + safeText((post.text||'').slice(0,60)) + '</div>'; });
    if (data.posts.length > 2) inner += '<div class="more-indicator">+' + (data.posts.length - 2) + ' more</div>';
  }
  if (visibleNotes.length) {
    visibleNotes.slice(0,1).forEach(n => { const meta = getNoteTypeMeta(n, snap.noteTypes || DEFAULT_NOTE_TYPES); inner += '<div class="day-note-pill" style="' + notePillStyle(meta) + '">' + safeText((n.text||'').slice(0,50)) + '</div>'; });
  }
  day.innerHTML = inner;
  if (hasContent) day.onclick = () => openSharedDayDetails(key, { posts: data.posts || [], notes: visibleNotes }, snap);
  grid.appendChild(day);
}
function renderSharedCalendarGrid(snap, map) {
  const grid = qs('sharedGrid');
  grid.innerHTML = '';
  const range = getSnapshotRange(snap);
  const baseDate = getSharedBaseDate(snap);
  if (range === 'week') {
    const start = new Date(baseDate);
    start.setHours(0,0,0,0);
    if (!snap.rangeStart) start.setDate(start.getDate() - start.getDay());
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const key = fmtDate(d);
      renderSharedDayCell(grid, key, d, map[key] || { posts: [], notes: [] }, snap, { inMonth: true });
    }
    return;
  }
  const first = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = fmtDate(d);
    renderSharedDayCell(grid, key, d, map[key] || { posts: [], notes: [] }, snap, { inMonth: d.getMonth() === baseDate.getMonth() });
  }
}

function renderSharedErrorView(err) {
  console.error('Failed to render shared snapshot', err);
  qs('app')?.classList.add('hidden');
  qs('sharedView')?.classList.add('hidden');
  qs('sharedErrorView')?.classList.remove('hidden');
}
function parseSharedSnapshotFromHash() {
  const raw = location.hash.slice(7);
  if (!raw) throw new Error('Missing shared snapshot payload');
  const dot = raw.indexOf('.');
  const encoded = dot >= 0 ? raw.slice(dot + 1) : raw;
  if (!encoded) throw new Error('Missing encoded shared snapshot payload');
  const snap = JSON.parse(fromBase64Url(encoded));
  if (!snap || typeof snap !== 'object') throw new Error('Shared snapshot payload was not an object');
  return snap;
}
function renderSharedFromHash() {
  if (!location.hash.startsWith('#share=')) return false;
  try {
    const snap = parseSharedSnapshotFromHash();
    const posts = Array.isArray(snap.posts) ? snap.posts : [];
    const notes = snap.includeNotes !== false && Array.isArray(snap.notes) ? snap.notes : [];
    const hasPosts = posts.length > 0;
    const hasNotes = notes.length > 0;
    qs('app')?.classList.add('hidden');
    qs('sharedErrorView')?.classList.add('hidden');
    qs('sharedView')?.classList.remove('hidden');
    const titleEl = qs('sharedTitle');
    if (titleEl) titleEl.textContent = snapshotDisplayTitle(snap);
    const countEl = qs('sharedPostCount');
    if (countEl) {
      countEl.textContent = posts.length;
      if (countEl.parentElement) countEl.parentElement.innerHTML = '<strong id="sharedPostCount">' + posts.length + '</strong> post' + (posts.length === 1 ? '' : 's');
    }
    const noteEl = qs('sharedSnapshotNote');
    if (noteEl) {
      if (snap.message) {
        noteEl.textContent = snap.message;
      } else if (!hasPosts && hasNotes) {
        noteEl.textContent = 'This snapshot mainly contains planning notes for the selected range.';
      } else if (!hasPosts) {
        noteEl.textContent = 'This shared view does not include posts or planning notes for the selected range.';
      } else {
        noteEl.textContent = '';
      }
      noteEl.style.display = noteEl.textContent ? 'block' : 'none';
    }
    if (!hasPosts && !hasNotes && titleEl) titleEl.textContent = 'No posts in this snapshot';
    if (!hasPosts && hasNotes && titleEl && !snap.customTitle && !snap.title) titleEl.textContent = 'Planning notes snapshot';
    const periodEl = qs('sharedPeriodStat'); if (periodEl) periodEl.innerHTML = '<strong>' + safeText(snap.rangeLabel || snap.month || 'Snapshot') + '</strong>';
    const dot2 = qs('sharedNotesDot'); if (dot2) dot2.style.display = hasNotes ? 'block' : 'none';
    const stat = qs('sharedNotesStat');
    if (stat) {
      stat.style.display = hasNotes ? 'flex' : 'none';
      stat.innerHTML = hasNotes ? '<strong>' + notes.length + '</strong>&nbsp;planning note' + (notes.length > 1 ? 's' : '') : '';
    }
    const calLabel = qs('sharedCalLabel');
    if (calLabel) {
      if (hasPosts) calLabel.textContent = 'Click any highlighted day to read the full post';
      else if (hasNotes) calLabel.textContent = 'Click highlighted days to read planning notes';
      else calLabel.textContent = 'No posts in this snapshot';
    }
    const closeBtn = qs('closeSharedDay'); if (closeBtn) closeBtn.onclick = () => closeModal('sharedDayModal');
    const map = {};
    posts.forEach(p => { const k = p.dateKey || fmtDate(p.dueAt); if (!k) return; if (!map[k]) map[k]={posts:[],notes:[]}; map[k].posts.push(p); });
    notes.forEach(n => { if (!n.date) return; if (!map[n.date]) map[n.date]={posts:[],notes:[]}; map[n.date].notes.push(n); });
    renderSharedCalendarGrid({ ...snap, posts, notes }, map);
    return true;
  } catch(err) {
    renderSharedErrorView(err);
    return true;
  }
}
