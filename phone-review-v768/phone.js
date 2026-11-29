// Phone specimen v768 (35-entry directory + narrative guidance + 177 forecast Easter egg) — operation specimen only (Proposed). Not wired to the game, not a save.
// Static fake router over window.PhoneDirectory: no tel:, no window.open, no navigator call APIs, no storage.
// The ONLY network use: dialling 177 sends one GET to the project's own JMA forecast proxy (WEATHER_URL). No account, no position, no TTS.
(() => {
  'use strict';
  const MAX_DIGITS = 13;
  const PRESS_GUARD_MS = 500;   // call/hang-up toggle ignores a second tap this soon after a state change
  const DIAL_DELAY = 700, RING_CYCLE = 3000, NO_ANSWER_RINGS = 4;
  const DIR = window.PhoneDirectory;
  if (!DIR || !Array.isArray(DIR.rows)) throw new Error('directory.js must load before phone.js');
  const ROWS = DIR.rows, T = DIR.templates;
  const SHEETS = Math.max(...ROWS.map(r => r.sheet));
  const byDigits = new Map(ROWS.map(r => [r.digits, r]));

  const LINES = {
    e110: [
      {kind: 'dialogue', speaker: '接線員', text: '這裡是警察。發生了什麼事？'},
      {kind: 'dialogue', speaker: '我', text: '抱歉……我按錯號碼了。'},
      {kind: 'dialogue', speaker: '接線員', text: '如果沒有需要協助的事情，請不要試撥緊急電話。'}
    ],
    e119: [
      {kind: 'dialogue', speaker: '接線員', text: '消防局。是火災，還是需要救護車？'},
      {kind: 'dialogue', speaker: '我', text: '對不起，沒有急事，是我撥錯了。'},
      {kind: 'dialogue', speaker: '接線員', text: '明白了。請留意撥號，讓需要的人能及時打進來。'}
    ],
    unknown: [{kind: 'recording', speaker: '錄音', text: '您撥的號碼目前無法接通，請確認後再撥。'}]
  };
  const INTERCEPT = '沒緊急的事情還是別打比較好吧。';          // Creator Approved 2026-11-30
  const ALREADY = '剛才已經打過這個號碼了。';                  // Proposed
  const FAINT = '看著這個名字，想不起是什麼樣的人。';            // Proposed, light reaction for several no_clear_memory names
  // v766 narrative guidance (all Proposed). Recognition only: no task labels, arrows, counters or celebration.
  const OPENING = ['大多數的名字，想不起臉。', '只有幾個名字，讓視線停了一下。'];   // first open only; step 2 lets the eye linger
  const RECOGNIZE = '這個名字，還記得。';                       // first tap on a name that still means something (familiar_name)
  const CLOSURE = '記得的那幾個名字，都打過了。';                 // once, after each remembered name has a presented result
  const FAMILIAR = ROWS.filter(r => r.recall === 'familiar_name').map(r => r.id);
  // Paper marks appear only after the result has actually been presented.
  const MARKS = {no_answer: {tel: false, text: '未接'}, invalid_number: {tel: true, text: '空號'}, disconnected: {tel: true, text: '停用'},
    no_memory: {tel: false, text: '已問・不記得'}, new_subscriber: {tel: false, text: '換人使用'}};
  const markFor = row => row.result === 'connected' ? {tel: false, text: row.note} : MARKS[row.result];
  // v768 177 Easter egg: latest PUBLISHED Tokyo forecast from JMA via the project proxy (not current observation). Lines Proposed.
  const WEATHER_URL = 'https://amako-player-feedback.vercel.app/api/weather';
  const WEATHER_TIMEOUT = 8000, WEATHER_STALE_MS = 15 * 60 * 1000, WEATHER_MAX_TEXT = 1000, WEATHER_FUTURE_MS = 60 * 60 * 1000, WEATHER_OLD_ISSUE_MS = 24 * 60 * 60 * 1000;
  const WX = {
    loading: '這裡是天氣預報。正在取得東京地方最新發布的預報……',   // Proposed
    unavailable: '現在無法取得天氣預報。',                           // Proposed (honest failure; › ends the call)
    unavailableSub: '過一會兒再撥試試。'
  };
  const tokyoDay = new Intl.DateTimeFormat('en-CA', {timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit'});
  const tokyoStamp = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'});
  const mdLabel = ymd => { const [, m, d] = ymd.split('-'); return `${+m}月${+d}日`; };
  function stampLabel(ms) {
    const p = Object.fromEntries(tokyoStamp.formatToParts(new Date(ms)).filter(x => x.type !== 'literal').map(x => [x.type, x.value]));
    return `${+p.month}月${+p.day}日 ${p.hour}:${p.minute}`;
  }
  // only the JMA forecast page may become a link; anything else is shown as plain text
  function safeSourceUrl(u) {
    try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'www.jma.go.jp' && !x.username && !x.password ? x.href : null; } catch (e) { return null; }
  }
  // strict contract check; anything off is "unavailable", never a guess
  function parseWeather(raw, now) {
    const d = JSON.parse(raw);
    const str = v => typeof v === 'string' && v.trim() !== '';
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('not an object');
    if (!str(d.location) || d.location.length > 40) throw new Error('location');
    if (typeof d.forecastDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.forecastDate)) throw new Error('forecastDate');
    const issued = Date.parse(d.issuedAt), retrieved = Date.parse(d.retrievedAt);
    if (!str(d.issuedAt) || !Number.isFinite(issued)) throw new Error('issuedAt');
    if (!str(d.retrievedAt) || !Number.isFinite(retrieved)) throw new Error('retrievedAt');
    if (Number.isFinite(now) && issued > now + WEATHER_FUTURE_MS) throw new Error('issuedAt in the future');   // same 60 min nominal-bulletin window as the proxy
    if (!str(d.forecastText) || d.forecastText.length > WEATHER_MAX_TEXT) throw new Error('forecastText');
    if (!d.source || !str(d.source.name) || d.source.name.length > 40 || typeof d.source.url !== 'string') throw new Error('source');
    return {location: d.location, forecastDate: d.forecastDate, issued, retrieved, forecastText: d.forecastText, sourceName: d.source.name, sourceUrl: safeSourceUrl(d.source.url)};
  }
  // chrome shown around the untouched JMA text; stale data is always said out loud
  function weatherCard(w, now, sample) {
    const notes = [];
    const today = tokyoDay.format(new Date(now));
    if (w.forecastDate !== today) notes.push(`這是${mdLabel(w.forecastDate)}的預報，不是今天的。`);
    if (now - w.issued > WEATHER_OLD_ISSUE_MS) notes.push(`這份預報發布已超過一天。`);
    if (now - w.retrieved > WEATHER_STALE_MS) notes.push(`資料是日本時間${stampLabel(w.retrieved)}取得的，可能不是最新。`);
    return {title: `${w.location}・天氣預報`, meta: `${mdLabel(w.forecastDate)}的預報｜日本時間 ${stampLabel(w.issued)} 發布`,
      text: w.forecastText, sourceName: w.sourceName, sourceUrl: w.sourceUrl, stale: notes, sample: !!sample};
  }

  function callPlan(row) {
    const rec = text => [{kind: 'recording', speaker: '錄音', text, decisive: true}];
    switch (row.result) {
      case 'invalid_number': case 'disconnected': return {rings: 0, lines: rec(T[row.result].draft[0])};
      case 'no_answer': return {rings: NO_ANSWER_RINGS, lines: [{kind: 'narrative', text: T.no_answer.draft[0], decisive: true}]};
      case 'no_memory': case 'new_subscriber': {
        const [a, b] = T[row.result].draft;
        return {rings: 2, lines: [{kind: 'dialogue', speaker: '對方', text: a, decisive: true}, {kind: 'dialogue', speaker: '我', text: b}]};
      }
      case 'connected': return {rings: 2, lines: row.lines.map(([who, text], i) => ({kind: 'dialogue', speaker: who === 'self' ? '我' : '對方', text, decisive: i === 0}))};
    }
    throw new Error('unknown result ' + row.result);
  }
  function route(digits) {
    if (digits === '110') return {key: 'e110', type: 'emergency', rings: 1};
    if (digits === '119') return {key: 'e119', type: 'emergency', rings: 1};
    if (digits === '117') return {key: 't117', type: 'time', rings: 0};
    if (digits === '177') return {key: 'w177', type: 'weather', rings: 0};   // Easter egg (Creator Approved v768); not an operating NTT line
    const row = byDigits.get(digits);
    if (row) { const p = callPlan(row); return {key: row.id, type: 'contact', row, rings: p.rings, lines: p.lines}; }
    return {key: 'unknown', type: 'unknown', rings: 0};   // includes 104/+886 — no normal service in this specimen
  }

  const tokyo = new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'});
  function tokyoParts(ms) {
    const p = Object.fromEntries(tokyo.formatToParts(new Date(ms)).filter(x => x.type !== 'literal').map(x => [x.type, x.value]));
    return {h: String(+p.hour), m: p.minute, s: p.second, hms: `${p.hour}:${p.minute}:${p.second}`};
  }
  const timeLine = ms => { const t = tokyoParts(ms); return `下一個訊號，日本時間是${t.h}點${t.m}分${t.s}秒。`; };

  function manualTimers(start) {
    let now = start, seq = 0; const q = new Map();
    return {
      now: () => now,
      set(fn, ms) { const id = ++seq; q.set(id, {at: now + Math.max(0, ms), fn}); return id; },
      clear(id) { q.delete(id); },
      run(ms) {
        const end = now + ms;
        for (;;) {
          let next = null;
          for (const [id, t] of q) if (t.at <= end && (!next || t.at < next[1].at)) next = [id, t];
          if (!next) break;
          q.delete(next[0]); now = next[1].at; next[1].fn();
        }
        now = end;
      }
    };
  }

  // Gentle synthesized tones. The AudioContext is only created inside a user gesture (never on load).
  function makeAudio(state) {
    let ctx = null, master = null; const live = new Set();
    return {
      created: () => !!ctx,
      gesture() {
        if (!state.sound) return;
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        if (!ctx) { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      },
      tone(freqs, dur, delay = 0, level = 0.12) {
        if (!state.sound || !ctx || ctx.state !== 'running') return;
        const t0 = ctx.currentTime + Math.max(0, delay / 1000);
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(level, t0 + 0.012);
        g.gain.setValueAtTime(level, t0 + dur - 0.03); g.gain.linearRampToValueAtTime(0, t0 + dur); g.connect(master);
        for (const f of [].concat(freqs)) { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(t0); o.stop(t0 + dur + 0.02); live.add(o); o.onended = () => live.delete(o); }
      },
      stop() { for (const o of live) { try { o.stop(); } catch (e) {} } live.clear(); }
    };
  }
  const DTMF = {1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], 0: [941, 1336]};

  const KEYS = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['0', '']];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // Blurred print: each ■ becomes a soft ink blot (decorative); the accessible name says the address is partly illegible.
  function addressNode(text) {
    const s = el('span', 'pa-addr'); s.setAttribute('aria-hidden', 'true');
    for (const part of text.split(/(■+)/)) { if (!part) continue; s.append(/^■+$/.test(part) ? Object.assign(el('span', 'pa-blot'), {textContent: part}) : document.createTextNode(part)); }
    return s;
  }

  function mount(root, opts = {}) {
    if (typeof root.__paDispose === 'function') root.__paDispose();   // a remount retires the previous instance (timers, listeners, in-flight 177)
    const timers = opts.timers || {now: () => Date.now(), set: (f, ms) => setTimeout(f, ms), clear: id => clearTimeout(id)};
    const interactive = opts.interactive !== false;
    const weatherUrl = opts.weatherUrl || WEATHER_URL;
    const doFetch = opts.fetch || ((u, o) => window.fetch(u, o));
    let alive = true;
    // guide memory = what the chapter save would hold; a remount with the same object never replays the opening
    const guide = opts.guide || {};
    guide.recognized = guide.recognized || {};
    const state = {digits: '', linger: false, phase: 'idle', status: '輸入號碼', call: null, card: null, notes: {}, faintShown: {}, emergencySeen: {},   // per number: Creator 2026-11-30 — 110 and 119 each connect once
      page: 1, textSize: opts.textSize || 'normal', sound: opts.sound !== false, calls: 0, log: [], lastToggle: -Infinity};
    const audio = makeAudio(state);
    let timer = null, callSeq = 0;

    root.classList.add('pa'); root.dataset.text = state.textSize; root.innerHTML = '';
    const grid = el('div', 'pa-grid');
    const bar = el('header', 'pa-bar');
    const tag = el('div', 'pa-tag'); tag.append(el('strong', '', '操作樣張・對話候選'), el('span', '', '未接遊戲｜重整即重置，不是存檔'));
    const tText = el('button', 'pa-toggle', '大字'); tText.type = 'button'; tText.dataset.act = 'text';
    const tSound = el('button', 'pa-toggle', '音效'); tSound.type = 'button'; tSound.dataset.act = 'sound';
    bar.append(tag, tText, tSound);
    // Paper: pager (fixed) + list (the only scroll owner)
    const paperWrap = el('section', 'pa-paperwrap'); paperWrap.setAttribute('aria-label', '紙本名單');
    const pager = el('nav', 'pa-pager'); pager.setAttribute('aria-label', '翻頁');
    const pPrev = el('button', 'pa-pg', '‹ 前頁'); pPrev.type = 'button'; pPrev.dataset.act = 'prev';
    const pLabel = el('span', 'pa-pglabel'); pLabel.setAttribute('aria-live', 'polite');
    const pNext = el('button', 'pa-pg', '次頁 ›'); pNext.type = 'button'; pNext.dataset.act = 'next';
    pager.append(pPrev, pLabel, pNext);
    const scroller = el('div', 'pa-scroll');
    const sheet = el('div', 'pa-sheet');
    const head = el('div', 'pa-sheet-head'); head.append(el('span', 'pa-sheet-title', '川邊小學　舊名單'), el('span', 'pa-sheet-sub', '候選名冊・號碼不會連線'));   // school name Approved 2026-11-30 (fictional)
    const list = el('ol', 'pa-list');
    const slots = [];
    for (let i = 0; i < 7; i++) {
      const li = el('li'); const b = el('button', 'pa-entry'); b.type = 'button';
      const nm = el('span', 'pa-name'), rd = el('span', 'pa-reading'), tel = el('span', 'pa-tel'), note = el('span', 'pa-note'), ad = el('span', 'pa-addrslot');
      const nameLine = el('span', 'pa-nameline'); nameLine.append(nm, rd);
      b.append(el('span', 'pa-no'), nameLine, tel, note, ad); li.append(b); list.append(li); slots.push(b);
    }
    sheet.append(head, list);
    const help = el('p', 'pa-help', '點號碼只會填入撥號盤，不會自動撥出。鍵盤：0–9 輸入、Backspace 退格、Enter 撥出、Esc 掛斷、PageUp／PageDown 翻頁。');
    scroller.append(sheet, help);
    const card = el('div', 'pa-card'); card.hidden = true; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
    const cSpeaker = el('div', 'pa-speaker'), cText = el('p', 'pa-text'), cSub = el('p', 'pa-subline');
    const cNext = el('button', 'pa-next'); cNext.type = 'button'; cNext.setAttribute('aria-label', '繼續'); cNext.append(el('span', '', '›'));
    // 177 forecast block inside the same card: brief zh-Hant chrome around the untouched Japanese JMA text
    const cWx = el('div', 'pa-wx'); cWx.hidden = true;
    const wxSample = el('span', 'pa-wx-sample', '範例畫面・不是實際天氣');
    const wxTitle = el('div', 'pa-wx-title'), wxMeta = el('div', 'pa-wx-meta');
    const wxText = el('p', 'pa-wx-text'); wxText.lang = 'ja';
    const wxStale = el('p', 'pa-wx-stale');
    const wxSrc = el('div', 'pa-wx-src'); const wxSrcLabel = el('span', '', '資料：'); const wxLink = el('a', 'pa-wx-link'); const wxSrcText = el('span', 'pa-wx-srcname');
    wxLink.target = '_blank'; wxLink.rel = 'noopener noreferrer'; wxLink.referrerPolicy = 'no-referrer';
    wxSrc.append(wxSrcLabel, wxLink, wxSrcText);
    cWx.append(wxSample, wxTitle, wxMeta, wxText, wxStale, wxSrc);
    card.append(cSpeaker, cText, cSub, cWx, cNext);
    paperWrap.append(pager, scroller, card);
    // Phone
    const phone = el('section', 'pa-phone'); phone.setAttribute('aria-label', '手機撥號');
    const screen = el('div', 'pa-screen');
    const status = el('div', 'pa-status'); status.setAttribute('aria-live', 'polite');
    const number = el('output', 'pa-number'); number.tabIndex = 0; number.setAttribute('aria-label', '撥號號碼');
    screen.append(status, number);
    const keys = el('div', 'pa-keys'); const keyBtn = {};
    for (const [d, sub] of KEYS) { const b = el('button', 'pa-key'); b.type = 'button'; b.dataset.key = d; b.style.gridArea = 'k' + d; b.append(el('span', 'pa-digit', d), el('span', 'pa-letters', sub)); keys.append(b); keyBtn[d] = b; }
    const bBack = el('button', 'pa-key pa-fn', '退格'); bBack.type = 'button'; bBack.dataset.act = 'back'; bBack.style.gridArea = 'back';
    const bClear = el('button', 'pa-key pa-fn', '清除'); bClear.type = 'button'; bClear.dataset.act = 'clear'; bClear.style.gridArea = 'clear';
    const bCall = el('button', 'pa-call'); bCall.type = 'button'; bCall.dataset.act = 'call'; bCall.style.gridArea = 'call';
    keys.append(bBack, bClear, bCall);
    phone.append(screen, keys);
    grid.append(bar, paperWrap, phone); root.append(grid);

    const inCall = () => state.phase !== 'idle';
    const fmtDuration = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    function setTimer(fn, ms) { clearTimer(); timer = timers.set(() => { timer = null; fn(); }, ms); }
    function clearTimer() { if (timer != null) timers.clear(timer); timer = null; }
    const extra = new Set();
    function later(fn, ms) { const id = timers.set(() => { extra.delete(id); fn(); }, ms); extra.add(id); }
    function clearExtra() { for (const id of extra) timers.clear(id); extra.clear(); }
    const record = (type, detail = {}) => state.log.push({type, at: timers.now(), ...detail});
    let renderedPage = 0;

    function render() {
      root.dataset.text = state.textSize; root.dataset.phase = state.phase; root.dataset.page = state.page; root.dataset.linger = String(state.linger);
      tText.setAttribute('aria-pressed', String(state.textSize === 'large')); tText.textContent = state.textSize === 'large' ? '大字・開' : '大字';
      tSound.setAttribute('aria-pressed', String(state.sound)); tSound.textContent = state.sound ? '音效・開' : '音效・關';
      number.textContent = state.digits || '';
      number.dataset.empty = String(!state.digits); number.dataset.long = String(state.digits.length > 10);
      status.textContent = state.status;
      const idle = !inCall(), blocked = idle && !!state.card;
      for (const b of [...Object.values(keyBtn), bBack, bClear]) b.disabled = !idle || blocked;
      if (!state.digits) { bBack.disabled = true; bClear.disabled = true; }
      bCall.classList.toggle('hang', !idle);
      bCall.textContent = idle ? '撥出' : '掛斷';
      bCall.setAttribute('aria-label', idle ? (state.digits ? '撥出' : '撥出（先輸入號碼）') : '掛斷');
      bCall.disabled = idle && (!state.digits || blocked);
      // pager: flipping is reading, so it stays available during calls
      pLabel.textContent = `第${state.page}頁／共${SHEETS}頁`;
      pPrev.disabled = state.page <= 1; pNext.disabled = state.page >= SHEETS;
      const rows = ROWS.filter(r => r.sheet === state.page);
      slots.forEach((b, i) => {
        const r = rows[i]; b.closest('li').hidden = !r; if (!r) return;
        const n = state.notes[r.id];
        b.dataset.id = r.id;
        b.querySelector('.pa-no').textContent = String(r.row);
        b.querySelector('.pa-name').textContent = r.name;
        b.querySelector('.pa-reading').textContent = r.reading || '';
        b.querySelector('.pa-tel').textContent = r.tel;
        b.querySelector('.pa-note').textContent = n ? n.text : '';
        b.classList.toggle('tel-struck', !!(n && n.tel));
        // the eye lingers (transient, only during the opening's second line): other rows recede, nothing is drawn on the paper
        b.classList.toggle('recede', state.linger && r.recall !== 'familiar_name');
        b.querySelector('.pa-addrslot').replaceChildren(addressNode(r.address));
        b.disabled = !idle || blocked;
        b.setAttribute('aria-label', `${r.row}號，${r.name}，${r.tel}，地址部分模糊${n ? '，備註：' + n.text : ''}，填入撥號盤`);
      });
      if (renderedPage !== state.page) { scroller.scrollTop = 0; renderedPage = state.page; }
      if (state.card) {
        card.hidden = false; card.dataset.kind = state.card.kind; card.dataset.dock = state.card.guide === 'open' || state.card.kind === 'weather' ? 'top' : 'bottom';
        cSpeaker.textContent = state.card.speaker || ''; cSpeaker.hidden = !state.card.speaker;
        cText.textContent = state.card.text || ''; cText.hidden = !state.card.text; cSub.textContent = state.card.sub || ''; cSub.hidden = !state.card.sub;
        const w = state.card.weather; cWx.hidden = !w;
        if (w) {
          wxSample.hidden = !w.sample; wxTitle.textContent = w.title; wxMeta.textContent = w.meta;
          wxText.textContent = w.text;                                   // exact JMA text, never rewritten
          wxStale.textContent = w.stale.join(''); wxStale.hidden = !w.stale.length;
          if (w.sourceUrl) { wxLink.href = w.sourceUrl; wxLink.textContent = w.sourceName; wxLink.hidden = false; wxSrcText.hidden = true; }
          else { wxLink.removeAttribute('href'); wxLink.hidden = true; wxSrcText.textContent = w.sourceName; wxSrcText.hidden = false; }
        }
        cNext.hidden = !state.card.canAdvance;
        fitCard();
      } else card.hidden = true;
    }
    function fitCard() {
      const w = card.offsetWidth || paperWrap.offsetWidth;
      const base = w && w < 300 ? 22 : 24; card.style.setProperty('--card-fs', (base + (state.textSize === 'large' ? 4 : 0)) + 'px');
      // the opening narration talks about names at the top of the paper, so it sits over the header/pager instead of over those names
      const top = bar.offsetTop - paperWrap.offsetTop;
      card.style.top = card.dataset.dock === 'top' ? top + 'px' : '';
      card.style.maxHeight = card.dataset.dock === 'top' ? Math.max(120, paperWrap.clientHeight - top - 8) + 'px' : '';
    }

    function press(d) {
      if (inCall() || state.card) return;
      if (state.digits.length >= MAX_DIGITS) { state.status = `最多 ${MAX_DIGITS} 位`; render(); return; }
      audio.gesture(); audio.tone(DTMF[d], 0.09, 0, 0.06);
      state.digits += d; state.status = '輸入號碼'; render();
    }
    function back() { if (inCall() || state.card || !state.digits) return; state.digits = state.digits.slice(0, -1); state.status = '輸入號碼'; render(); }
    function clearDigits() { if (inCall() || state.card) return; state.digits = ''; state.status = '輸入號碼'; render(); }
    function goPage(p) { if (state.card && state.card.guide === 'open') return;   // the opening is about page 1; flipping waits until it is read
      const n = Math.min(SHEETS, Math.max(1, p)); if (n === state.page) return; state.page = n; record('page', {page: n}); render(); }
    function fill(id) {
      if (inCall() || state.card) return;
      const r = ROWS.find(x => x.id === id); if (!r) return;
      state.digits = r.digits; state.status = '已填入・尚未撥出'; record('fill', {id});
      if (r.recall === 'familiar_name' && !guide.recognized[r.id] && !state.notes[r.id]) {
        guide.recognized[r.id] = true; showInner(RECOGNIZE, 'recognize'); return;     // reaction only; the number waits, nothing dials
      }
      render(); focusNumber();
    }
    function guideStep(step) {
      state.linger = step === 1;
      state.card = {kind: 'inner', text: OPENING[step], canAdvance: true, guide: 'open', step};
      record('guide', {step}); render(); focusNext();
    }
    function showInner(text, why) {
      state.card = {kind: 'inner', text, canAdvance: true}; record('inner', {why, digits: state.digits}); render(); focusNext();
    }
    function dial() {
      if (inCall() || state.card || !state.digits) return;
      if (timers.now() - state.lastToggle < PRESS_GUARD_MS) return;
      const r = route(state.digits);
      if (r.type === 'emergency' && state.emergencySeen[state.digits]) { state.status = '未撥出'; showInner(INTERCEPT, 'emergency_seen'); return; }
      if (r.type === 'contact' && state.notes[r.row.id] && ['no_memory', 'new_subscriber', 'connected'].includes(r.row.result)) { state.status = '未撥出'; showInner(ALREADY, 'already_talked'); return; }
      audio.gesture();
      state.lastToggle = timers.now(); state.calls++;
      state.call = {id: ++callSeq, route: r, digits: state.digits, rings: 0, lineIndex: -1, resultReached: false, startedAt: timers.now()};
      state.phase = 'dialing'; state.status = '撥號中…'; record('dial', {id: state.call.id, digits: state.digits, route: r.key});
      if (r.type === 'weather') startWeather(state.call);              // the request goes out on the actual dial, never before
      render(); focusCall();
      setTimer(() => (r.rings > 0 ? ring() : connect()), DIAL_DELAY);
    }
    // One GET per 177 call. Every late answer (after hang-up, a newer call, a remount or the timeout) is dropped.
    function startWeather(call) {
      const ac = typeof AbortController === 'function' ? new AbortController() : null;
      call.wx = {status: 'loading', abort: () => { if (ac) ac.abort(); }};
      const current = () => alive && state.call === call && call.wx.status === 'loading';
      const settle = (status, data, why) => {
        if (!current()) { record('weather_ignored', {id: call.id, status, why}); return; }
        clearWeatherTimeout(call);
        call.wx.status = status; call.wx.data = data || null; call.wx.why = why || null;
        record('weather', {id: call.id, status, why: why || null});
        if (state.phase === 'weather') showWeather();               // otherwise connect() shows it
      };
      call.wx.timeout = timers.set(() => { call.wx.timeout = null; if (!current()) return; call.wx.abort(); settle('unavailable', null, 'timeout'); }, WEATHER_TIMEOUT);
      record('weather_request', {id: call.id, url: weatherUrl});
      let p;
      try { p = Promise.resolve(doFetch(weatherUrl, {method: 'GET', signal: ac ? ac.signal : undefined, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'})); }
      catch (e) { p = Promise.reject(e); }
      p.then(async res => {
        if (!res || !res.ok) throw new Error('http ' + (res ? res.status : '?'));
        const raw = await res.text(); if (raw.length > 20000) throw new Error('too large');
        let w; try { w = parseWeather(raw, timers.now()); } catch (e) { const x = new Error('malformed: ' + e.message); x.malformed = true; throw x; }
        settle('ok', w);
      }).catch(e => settle('unavailable', null, e && e.name === 'AbortError' ? 'aborted' : e && e.malformed ? 'malformed' : String(e && e.message || e)));
    }
    function clearWeatherTimeout(call) { if (call.wx && call.wx.timeout != null) { timers.clear(call.wx.timeout); call.wx.timeout = null; } }
    function showWeather() {
      const call = state.call, wx = call.wx;
      if (wx.status === 'loading') { state.card = {kind: 'weather', text: WX.loading, canAdvance: false}; state.status = '天氣預報・取得中'; render(); focusCall(); return; }
      call.resultReached = true;
      if (wx.status === 'ok') { state.card = {kind: 'weather', weather: weatherCard(wx.data, timers.now(), opts.weatherSample), canAdvance: true}; state.status = '天氣預報'; }
      else { state.card = {kind: 'weather', text: WX.unavailable, sub: WX.unavailableSub, canAdvance: true}; state.status = '無法取得預報'; }
      render(); focusNext();
    }
    function ring() {
      const call = state.call; call.rings++; state.phase = 'ringing'; state.status = `鈴聲 第${call.rings}聲`;
      audio.tone(400, 1.0, 0, 0.07); render();
      setTimer(() => (call.rings >= call.route.rings ? connect() : ring()), RING_CYCLE);
    }
    function connect() {
      const call = state.call; call.connectedAt = timers.now();
      if (call.route.type === 'emergency') { state.emergencySeen[call.digits] = true; record('emergency_seen', {id: call.id, digits: call.digits}); }
      if (call.route.type === 'time') { state.phase = 'time'; record('connect', {id: call.id}); announce(); return; }
      if (call.route.type === 'weather') { state.phase = 'weather'; record('connect', {id: call.id, phase: 'weather'}); showWeather(); return; }
      const lines = call.route.type === 'contact' ? call.route.lines : LINES[call.route.type === 'unknown' ? 'unknown' : call.route.key];
      state.phase = lines[0].kind === 'recording' ? 'recording' : lines[0].kind === 'narrative' ? 'noanswer' : 'connected';
      call.lines = lines; record('connect', {id: call.id, phase: state.phase}); showLine(0);
      if (state.phase !== 'noanswer') tick(); else { state.status = '無人接聽'; render(); }
    }
    function tick() {
      const call = state.call; if (!call || state.phase === 'time' || state.phase === 'noanswer') return;
      state.status = (state.phase === 'recording' ? '錄音 ' : '通話中 ') + fmtDuration(timers.now() - call.connectedAt); render();
      setTimer(tick, 1000);
    }
    function showLine(i) {
      const call = state.call, line = call.lines[i]; call.lineIndex = i;
      if (line.decisive) call.resultReached = true;
      state.card = {kind: line.kind, speaker: line.speaker, text: line.text, canAdvance: true};
      record('line', {id: call.id, i}); render(); focusNext();
    }
    function advance() {
      if (!state.card || !state.card.canAdvance) return;
      if (state.card.guide === 'open') {
        if (state.card.step + 1 < OPENING.length) { guideStep(state.card.step + 1); return; }
        state.linger = false; state.card = null; state.status = '輸入號碼'; record('guide', {step: 'done'}); render(); focusNumber(); return;
      }
      if (!inCall()) { state.card = null; state.status = '輸入號碼'; render(); focusNumber(); return; }   // inner monologue closes
      const call = state.call;
      if (call.route.type === 'weather') { end('remote'); return; }
      if (call.lineIndex + 1 < call.lines.length) showLine(call.lineIndex + 1); else end('remote');
    }
    function announce() {
      const call = state.call; const now = timers.now();
      const target = Math.ceil((now + 3000) / 10000) * 10000;
      call.time = {target, announced: tokyoParts(target).hms};
      state.card = {kind: 'time', speaker: '報時', text: timeLine(target), canAdvance: false};
      state.status = '報時・日本時間'; record('announce', {id: call.id, target, announced: call.time.announced}); render(); focusCall();
      for (const lead of [2000, 1000]) if (target - lead > now) later(() => audio.tone(880, 0.1, 0, 0.08), target - lead - now);
      setTimer(() => {
        const actual = timers.now(), t = tokyoParts(actual);       // value taken at the actual signal moment
        call.time.signalAt = actual; call.time.signaled = t.hms;
        state.card = {kind: 'time', speaker: '報時', text: `日本時間${t.h}點${t.m}分${t.s}秒。`, sub: '嗶、嗶、嗶——', canAdvance: false};
        state.status = '報時 ' + t.hms; record('signal', {id: call.id, target, announced: call.time.announced, actual, signaled: t.hms});
        audio.tone(880, 0.5, 0, 0.09); render();
        setTimer(announce, 2000);
      }, target - now);
    }
    function end(reason) {
      const call = state.call; if (!call) return;
      clearTimer(); clearExtra(); audio.stop();
      if (call.wx) { clearWeatherTimeout(call); if (call.wx.status === 'loading') { call.wx.status = 'cancelled'; call.wx.abort(); } }
      let faint = false, closure = false;
      if (call.resultReached && call.route.type === 'contact') {
        const row = call.route.row; state.notes[row.id] = markFor(row); record('note', {id: call.id, contact: row.id, text: state.notes[row.id].text});
        if (row.recall === 'no_clear_memory' && !state.faintShown[row.id] && reason !== 'left_page') { state.faintShown[row.id] = true; faint = true; }
        if (row.recall === 'familiar_name' && !guide.closure && reason !== 'left_page' && FAMILIAR.every(id => state.notes[id])) { guide.closure = true; closure = true; }
      }
      record('end', {id: call.id, reason, resultReached: call.resultReached});
      state.call = null; state.card = null; state.phase = 'idle'; state.lastToggle = timers.now();
      state.status = reason === 'left_page' ? '已離開頁面・通話結束' : '通話結束';
      if (faint) { showInner(FAINT, 'faint_memory'); return; }
      if (closure) { showInner(CLOSURE, 'closure'); return; }
      render(); focusNumber();
    }
    function hangup() {
      if (!inCall()) return;
      if (timers.now() - state.lastToggle < PRESS_GUARD_MS) return;
      end('hangup');
    }
    function focusNumber() { if (interactive && document.activeElement !== number) number.focus({preventScroll: true}); }
    function focusNext() { if (interactive && !cNext.hidden) cNext.focus({preventScroll: true}); }
    function focusCall() { if (interactive) bCall.focus({preventScroll: true}); }

    const listeners = [];
    const on = (t, type, fn, cap) => { t.addEventListener(type, fn, cap); listeners.push([t, type, fn, cap]); };
    if (interactive) {
      on(root, 'pointerdown', e => { const b = e.target.closest('.pa-key,.pa-call'); if (b && e.pointerType === 'mouse') e.preventDefault(); });
      on(root, 'click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.key) press(b.dataset.key);
        else if (b.dataset.act === 'back') back();
        else if (b.dataset.act === 'clear') clearDigits();
        else if (b.dataset.act === 'call') (inCall() ? hangup() : dial());
        else if (b.dataset.act === 'prev') goPage(state.page - 1);
        else if (b.dataset.act === 'next') goPage(state.page + 1);
        else if (b.dataset.act === 'text') { state.textSize = state.textSize === 'large' ? 'normal' : 'large'; render(); }
        else if (b.dataset.act === 'sound') { state.sound = !state.sound; if (!state.sound) audio.stop(); else audio.gesture(); render(); }
        else if (b.classList.contains('pa-entry')) fill(b.dataset.id);
        else if (b === cNext) advance();
      });
      on(document, 'keydown', e => {
        if (e.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
        const t = e.target;
        if (e.repeat && (e.key === 'Enter' || e.key === ' ' || /^[0-9]$/.test(e.key))) { e.preventDefault(); return; }
        // typing on the keyboard returns focus to the number area, so a later Enter dials instead of re-pressing a focused key
        const typing = /^[0-9]$/.test(e.key) || e.key === 'Backspace';
        if (typing && t && t.closest && t.closest('button') && root.contains(t) && !inCall() && !state.card) focusNumber();
        if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); return; }
        if (e.key === 'Backspace') { e.preventDefault(); back(); return; }
        if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); goPage(state.page + (e.key === 'PageDown' ? 1 : -1)); return; }
        if (e.key === 'Escape') { e.preventDefault(); if (state.card && !inCall()) advance(); else hangup(); return; }
        if (e.key === 'Enter') {
          if (t && t.closest && t.closest('button')) return;     // a focused button handles its own Enter
          e.preventDefault();
          if (state.card && state.card.canAdvance) advance(); else if (!inCall()) dial();
        }
      }, true);
      on(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden' && inCall()) { state.lastToggle = -Infinity; end('left_page'); } });
      on(window, 'pagehide', () => { if (inCall()) { state.lastToggle = -Infinity; end('left_page'); } });
      on(window, 'resize', () => { if (state.card) fitCard(); });
    }
    root.__paDispose = () => {
      alive = false; root.__paDispose = null;
      if (state.call) { const c = state.call; if (c.wx) { clearWeatherTimeout(c); if (c.wx.status === 'loading') { c.wx.status = 'cancelled'; c.wx.abort(); } } }
      clearTimer(); clearExtra(); audio.stop();
      for (const [t, type, fn, cap] of listeners) t.removeEventListener(type, fn, cap); listeners.length = 0;
    };
    if (!guide.opened) { guide.opened = true; guideStep(0); } else render();
    const snapshot = () => JSON.parse(JSON.stringify({digits: state.digits, phase: state.phase, status: state.status, card: state.card, page: state.page,
      notes: state.notes, linger: state.linger, guide, faintShown: state.faintShown, emergencySeen: state.emergencySeen, calls: state.calls, textSize: state.textSize, sound: state.sound,
      audioCreated: audio.created(), call: state.call && {id: state.call.id, route: state.call.route.key, rings: state.call.rings, lineIndex: state.call.lineIndex, time: state.call.time || null, wx: state.call.wx ? state.call.wx.status : null}, log: state.log}));
    return {state: snapshot, guide, press, back, clear: clearDigits, fill, dial, hangup, advance, end, render, goPage, dispose: () => { if (root.__paDispose) root.__paDispose(); },
      setText(v) { state.textSize = v; render(); }};
  }

  // Board frames: the same engine driven by a manual clock, so every pictured state is a real engine state.
  const typeIn = (p, s) => { for (const d of s) p.press(d); };
  const PRESETS = {
    typing: p => typeIn(p, '05560'),
    page3: (p, t) => { p.goPage(3); p.fill('background_classmate_13'); },
    dialing: (p, t) => { p.fill('background_classmate_01'); p.dial(); t.run(4000); },
    dialogue: (p, t) => { p.goPage(2); p.fill('background_classmate_05'); p.dial(); t.run(6800); },
    faint: (p, t) => { p.goPage(2); p.fill('background_classmate_05'); p.dial(); t.run(6800); p.advance(); p.advance(); },
    emergency: (p, t) => { typeIn(p, '110'); p.dial(); t.run(4000); },
    hungup: (p, t) => { p.fill('background_classmate_02'); p.dial(); t.run(4000); t.run(600); p.hangup(); },
    intercept: (p, t) => { typeIn(p, '110'); p.dial(); t.run(4000); p.advance(); p.advance(); p.advance(); t.run(800); p.dial(); },   // same number again
    notes: (p, t) => {
      const call = (id, ms) => { p.fill(id); t.run(800); p.dial(); t.run(ms); };
      call('old_kawahara', 900); p.advance();
      call('old_morita', 900); p.advance();
      call('old_arai', 6800); p.advance(); p.advance();
      call('background_classmate_01', 13000); p.advance(); p.advance();   // no answer, then the light reaction closes
      call('background_classmate_02', 4000); t.run(600); p.hangup();         // cancelled while ringing: nothing written
    },
    open1: () => {},
    open2: p => p.advance(),
    recognize: p => p.fill('old_morita'),
    after: (p, t) => { p.advance(); p.advance(); p.fill('old_morita'); p.advance(); p.dial(); t.run(900); p.advance(); p.goPage(1); },
    closure: (p, t) => {
      const call = (id, ms, n) => { p.fill(id); t.run(800); p.dial(); t.run(ms); for (let i = 0; i < n; i++) p.advance(); };
      call('old_kawahara', 900, 1); call('old_morita', 900, 1); call('old_arai', 6800, 2); call('old_ishida', 6800, 2);
    },
    time117: (p, t) => { typeIn(p, '117'); p.dial(); t.run(700 + 4300); },
    w177loading: (p, t) => { typeIn(p, '177'); p.dial(); t.run(900); },
    w177: (p, t) => { typeIn(p, '177'); p.dial(); t.run(900); },
    w177stale: (p, t) => { typeIn(p, '177'); p.dial(); t.run(900); },
    w177down: (p, t) => { typeIn(p, '177'); p.dial(); t.run(900); },
    unknown: (p, t) => { typeIn(p, '0312345678'); p.dial(); t.run(900); }
  };
  // frames that show the guidance itself start from a fresh (or partly read) guide memory
  const GUIDED = {open1: () => ({}), open2: () => ({}), recognize: () => ({opened: true}), after: () => ({}),
    closure: () => ({opened: true, recognized: Object.fromEntries(FAMILIAR.map(id => [id, true]))})};
  // Board frames for 177 never touch the network: the card is driven by an in-page stand-in and the success frames carry a visible
  // "範例畫面" badge. The sample is NOT a forecast; the real JMA text only ever appears on an actual dial in specimen.html.
  const SAMPLE_AT = Date.UTC(2026, 10, 30, 3, 34, 55, 200);
  const sampleBody = retrievedAt => JSON.stringify({location: '東京地方', forecastDate: '2026-11-30', issuedAt: '2026-11-30T11:00:00+09:00',
    forecastText: '（範例）ここに気象庁の予報文がそのまま表示されます', source: {name: '気象庁', url: 'https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=130000'}, retrievedAt});
  const standIn = body => () => Promise.resolve({ok: true, status: 200, text: () => Promise.resolve(body)});
  const WX_PRESET = {w177loading: () => new Promise(() => {}), w177: standIn(sampleBody(new Date(SAMPLE_AT - 60000).toISOString())),
    w177stale: standIn(sampleBody(new Date(SAMPLE_AT - 50 * 60000).toISOString())), w177down: () => Promise.resolve({ok: false, status: 503, text: () => Promise.resolve('{}')})};
  function preset(root, name, o = {}) {
    const t = manualTimers(o.start ?? SAMPLE_AT);
    const seen = {opened: true, recognized: Object.fromEntries(FAMILIAR.map(id => [id, true]))};
    const p = mount(root, {timers: t, interactive: false, sound: false, textSize: o.textSize, guide: GUIDED[name] ? GUIDED[name]() : seen,
      fetch: WX_PRESET[name] || (() => Promise.reject(new Error('board frames do not use the network'))), weatherSample: !!WX_PRESET[name]});
    PRESETS[name](p, t); p.render(); root.setAttribute('inert', ''); return p;
  }

  window.PhoneSpecimen = Object.freeze({mount, preset, route, tokyoParts, timeLine, parseWeather, weatherCard, safeSourceUrl, WEATHER_URL, WEATHER_TIMEOUT, WEATHER_STALE_MS, WX, ROWS, SHEETS, LINES, INTERCEPT, ALREADY, FAINT, OPENING, RECOGNIZE, CLOSURE, FAMILIAR, MAX_DIGITS});
})();
