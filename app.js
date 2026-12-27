(() => {
  const app = document.getElementById('app');
  const BASE = window.QUESTIONS, CATS = window.CATEGORIES, SIGNS = window.SIGNS, CLIPS = window.CLIPS;
  const ICONS = window.CAT_ICONS, SCENE = window.SCENE, PROPS = window.PROPS;
  const EXAM_SIZE = 50;
  // ข้อที่มากับเว็บ รวมกับชุดส่วนตัวที่ผู้ใช้นำเข้าไว้ในเครื่อง (ถ้ามี)
  let ALL = BASE, MINE = [], pack = null;
  const examPool = () => ALL.filter(q => q.cat !== 'rule'); // หมวดที่เขียนขึ้นใหม่ไม่รวมอยู่ในข้อสอบจำลอง

  // ── จำข้อที่ตอบถูกและตอบผิดล่าสุดไว้ในเครื่อง ──
  const KEY = 'driving-quiz-wrong', KEY_RIGHT = 'driving-quiz-right';
  // ใช้ตัวโจทย์ คำตอบ และภาพเป็นกุญแจ เพื่อให้ยังตรงกันแม้มีการเพิ่มข้อสอบภายหลัง
  const keyOf = q => [q.q, q.choices[0], q.img || ''].join('|');
  // รหัสสั้นของแต่ละข้อ (FNV-1a 32 บิต) ใช้จับคู่คำอธิบายและย้ายความคืบหน้าข้ามเครื่อง
  const idOf = q => { let h = 0x811c9dc5; for (const c of keyOf(q)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  // เหตุผลของตัวเลือกที่ i: ลำดับตรงกับ choices ตัวแรกคือเหตุผลที่คำตอบถูก
  const why = (q, i) => { const w = q.why || (window.WHY || {})[idOf(q).toString(36)]; return w && w[i] ? esc(w[i]) : ''; };
  const load = k => { try { return new Set(JSON.parse(localStorage.getItem(k)) || []); } catch { return new Set(); } };
  const wrong = load(KEY), right = load(KEY_RIGHT);
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...wrong]));
      localStorage.setItem(KEY_RIGHT, JSON.stringify([...right]));
    } catch {}
  };
  const mark = (q, ok) => {
    const k = keyOf(q);
    (ok ? right : wrong).add(k);
    (ok ? wrong : right).delete(k);
    save();
  };
  const rightIn = list => list.filter(q => right.has(keyOf(q))).length;
  const wrongList = () => ALL.filter(q => wrong.has(keyOf(q)));

  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pic = q => (q.img ? `<div class="pic">${SIGNS[q.img]}</div>` : q.photo ? `<div class="pic"><img src="${q.photo}" alt="ภาพประกอบโจทย์"></div>` : '');
  // ── ที่มา: ลิงก์เปิดคลิปตรงวินาทีที่ข้อนั้นเริ่ม ──
  const clock = s => `${Math.floor(s / 60)}.${String(s % 60).padStart(2, '0')}`;
  const refs = q => (q.src ? q.src.split(', ') : []).map(s => {
    const [code, at] = s.split(' '), clip = CLIPS[code];
    const [m, sec] = at.split(':');
    const t = clip.starts ? clip.starts[at - 1] : m * 60 + +sec;
    return `<a href="https://www.youtube.com/watch?v=${clip.id}&amp;t=${t}s" target="_blank" rel="noopener">${PLAY}<span>${clip.name}${clip.starts ? ` ข้อ ${at}` : ''} <b>นาทีที่ ${clock(t)}</b></span></a>`;
  });
  function source(q) {
    if (q.from) return `<div class="from"><p>ที่มา ${esc(q.from)}</p><p>จากชุดส่วนตัวที่คุณนำเข้าไว้ในเครื่องนี้</p></div>`;
    if (q.ref) return `<div class="from"><p>อ้างอิง ${q.url ? `<a href="${q.url}" target="_blank" rel="noopener">${esc(q.ref)}</a>` : esc(q.ref)}</p><p>ข้อนี้เขียนขึ้นใหม่จากตัวบทกฎหมาย ไม่ได้มาจากคลิป</p></div>`;
    const list = refs(q), more = list.slice(2);
    return `<div class="from"><p>ที่มา${list.length > 2 ? ` ข้อนี้ออกใน ${list.length} จุดของคลิป` : ''}</p>${list.slice(0, 2).join('')}${more.length ? `<details><summary>ดูอีก ${more.length} ลิงก์</summary>${more.join('')}</details>` : ''}</div>`;
  }

  const mk = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const PLAY = '<svg class="play" viewBox="0 0 20 20" aria-hidden="true"><rect width="20" height="20" rx="5" fill="#d9261c"/><path d="M8 6l6 4-6 4z" fill="#fff"/></svg>';
  const TICK = mk('M3.5 8.5l3 3 6-7').replace('<path', '<path pathLength="1"'), CROSS = mk('M4 4l8 8M12 4l-8 8');

  let streak = 0; // ตอบถูกติดกันในโหมดฝึก
  let run = null; // { mode, title, items: [{ q, order, pick, first }], at }

  // ── ชุดที่ทำค้างไว้ และประวัติการทำ ──
  const KEY_RUN = 'driving-quiz-run', KEY_LOG = 'driving-quiz-log';
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  let byKey = new Map(ALL.map(q => [keyOf(q), q]));
  let log = Array.isArray(get(KEY_LOG)) ? get(KEY_LOG) : []; // { t, mode, title, score, n, cats: { หมวด: [ถูก, ทั้งหมด] } }
  const saveRun = () => put(KEY_RUN, { mode: run.mode, title: run.title, at: run.at, items: run.items.map(it => [keyOf(it.q), it.order, it.pick, it.first]) });
  function savedRun() {
    const r = get(KEY_RUN);
    if (!r || !Array.isArray(r.items) || !r.items.some(x => x[2] !== null || x[3] !== null)) return null;
    const items = r.items.map(([k, order, pick, first]) => ({ q: byKey.get(k), order, pick, first }));
    return items.every(it => it.q) ? { mode: r.mode, title: r.title, at: Math.min(r.at, items.length - 1), items } : null;
  }

  // ── ชุดข้อสอบส่วนตัว: อ่านจากไฟล์ในเครื่อง เก็บใน IndexedDB ของเบราว์เซอร์ ไม่ส่งออกไปที่ใด ──
  const store = (mode, act) => new Promise((ok, no) => {
    const open = indexedDB.open('driving-quiz', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('pack');
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction('pack', mode), req = act(tx.objectStore('pack'));
      tx.oncomplete = () => { db.close(); ok(req.result); };
      tx.onerror = tx.onabort = () => { db.close(); no(tx.error); };
    };
  });
  const PHOTO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const text = v => typeof v === 'string' && v.trim() !== '';
  function readPack(data) {
    if (!data || data.format !== 'driving-quiz-pack' || !Array.isArray(data.questions)) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์ชุดข้อสอบของเว็บนี้ เลือกไฟล์ที่ลงท้ายด้วย .json ที่ได้รับมา');
    const seen = new Set(BASE.map(keyOf)), pics = data.pics || {};
    const questions = data.questions.filter(q => q && text(q.q) && Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.length <= 4 && q.choices.every(text)).map(q => ({
      cat: q.cat !== 'rule' && Object.hasOwn(CATS, q.cat) ? q.cat : 'law',
      q: q.q, choices: q.choices, from: text(q.from) ? q.from : 'ไฟล์ของคุณ',
      ...(q.pic && PHOTO.test(pics[q.pic]) ? { photo: pics[q.pic] } : {}),
      ...(Array.isArray(q.why) && q.why.length === q.choices.length && q.why.every(text) ? { why: q.why } : {}),
    })).filter(q => !seen.has(keyOf(q)) && seen.add(keyOf(q)));
    if (!questions.length) throw new Error('ไม่พบข้อสอบในไฟล์นี้');
    return { name: text(data.name) ? data.name : 'ชุดของฉัน', questions };
  }
  function usePack(p) {
    pack = p; MINE = p ? p.questions : [];
    ALL = p ? [...BASE, ...MINE] : BASE;
    byKey = new Map(ALL.map(q => [keyOf(q), q]));
  }
  async function keepPack(data, from) {
    const p = { ...readPack(data), ...from };
    try { await store('readwrite', s => s.put(p, 'mine')); } catch { throw new Error('เบราว์เซอร์นี้เก็บข้อสอบไม่ได้ ถ้าเปิดแบบส่วนตัวอยู่ ให้เปิดหน้าต่างปกติแล้วลองใหม่'); }
    usePack(p);
    showHome();
    return p.questions.length;
  }
  // ไฟล์บนเว็บถูกเข้ารหัส AES-256-GCM ไว้ เปิดได้ด้วยรหัสในลิงก์เท่านั้น รหัสอยู่หลัง # จึงไม่ถูกส่งไปที่เซิร์ฟเวอร์
  const codeIn = v => (v.trim().match(/(?:^|[#&]pack=)([A-Za-z0-9_-]{43})$/) || [])[1];
  async function unlockPack(code) {
    let file, tag;
    try {
      const res = await fetch('pack.bin', { cache: 'no-cache' });
      if (!res.ok) throw 0;
      tag = res.headers.get('etag');
      file = await res.arrayBuffer();
    } catch { throw new Error('โหลดชุดข้อสอบไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'); }
    try {
      const raw = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const open = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: file.slice(0, 12) }, key, file.slice(12));
      return [JSON.parse(new TextDecoder().decode(open)), { code, tag }]; // จำรหัสไว้ในเครื่อง เพื่อรับชุดที่แก้ไขใหม่ได้เอง
    } catch { throw new Error('รหัสไม่ถูกต้อง คัดลอกลิงก์มาทั้งบรรทัดแล้วลองใหม่'); }
  }
  function importPack(code) {
    const box = document.createElement('dialog');
    box.className = 'sheet';
    box.setAttribute('aria-labelledby', 'sheet-title');
    box.innerHTML = `
      <form method="dialog">
        <h2 id="sheet-title">นำเข้าชุดข้อสอบ</h2>
        <label for="sheet-code">วางลิงก์หรือรหัสที่ได้รับ</label>
        <input id="sheet-code" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <p class="say" role="status"></p>
        <div class="acts"><button class="btn main" type="submit" data-go>นำเข้า</button><button class="btn" type="button" data-file>เลือกไฟล์ .json</button><button class="btn" type="button" data-shut>ปิด</button></div>
        <input type="file" accept=".json,application/json" hidden>
      </form>`;
    document.body.append(box);
    const $ = q => box.querySelector(q), say = $('.say'), input = $('#sheet-code'), file = $('[type=file]');
    const work = async job => {
      box.querySelectorAll('.acts .btn').forEach(b => { b.disabled = true; });
      say.textContent = 'กำลังนำเข้า';
      try {
        const n = await keepPack(...await job());
        say.textContent = `นำเข้าแล้ว ${n} ข้อ เปิดเว็บครั้งต่อไปในเบราว์เซอร์นี้ใช้ได้เลย`;
        box.querySelectorAll('label, #sheet-code, [data-go], [data-file]').forEach(el => el.remove());
        $('[data-shut]').textContent = 'เริ่มฝึก';
        $('[data-shut]').classList.add('main');
      } catch (e) { say.textContent = e.message; }
      box.querySelectorAll('.acts .btn').forEach(b => { b.disabled = false; });
    };
    const go = v => { const c = codeIn(v); if (c) work(() => unlockPack(c)); else say.textContent = 'ลิงก์หรือรหัสไม่ครบ คัดลอกมาทั้งบรรทัดแล้วลองใหม่'; };
    $('form').addEventListener('submit', e => { e.preventDefault(); if ($('[data-go]')) go(input.value); else box.close(); });
    $('[data-file]').addEventListener('click', () => file.click());
    file.addEventListener('change', () => { if (file.files[0]) work(async () => { try { return [JSON.parse(await file.files[0].text())]; } catch { return [null]; } }); });
    $('[data-shut]').addEventListener('click', () => box.close());
    box.addEventListener('close', () => box.remove());
    box.addEventListener('keydown', e => e.stopPropagation()); // ไม่ให้คีย์ลัดของหน้าข้อสอบทำงานขณะพิมพ์
    box.showModal();
    if (code) { input.value = code; go(code); }
  }
  // มีชุดใหม่บนเว็บก็รับมาแทนของเดิม ถ้าไม่มีอินเทอร์เน็ตก็ใช้ของเดิมต่อ
  async function freshPack() {
    if (!pack || !pack.code) return;
    try {
      const res = await fetch('pack.bin', { method: 'HEAD', cache: 'no-cache' }), tag = res.headers.get('etag');
      if (!res.ok || !tag || tag === pack.tag) return;
      const [data, from] = await unlockPack(pack.code), p = { ...readPack(data), ...from };
      await store('readwrite', s => s.put(p, 'mine'));
      if (run === null) { usePack(p); showHome(); } // กำลังทำข้อสอบอยู่ก็รอเปิดเว็บครั้งหน้า
    } catch {}
  }
  function linkPack() {
    const code = codeIn(location.hash);
    if (!code) return false;
    history.replaceState(null, '', location.pathname + location.search); // เอารหัสออกจากแถบที่อยู่
    importPack(code);
    return true;
  }
  async function dropPack() {
    if (!window.confirm(`เอาชุด ${pack.name} ${MINE.length} ข้อ ออกจากเครื่องนี้ไหม นำเข้าใหม่ได้จากลิงก์หรือไฟล์เดิม`)) return;
    try { await store('readwrite', s => s.delete('mine')); } catch { window.alert('เอาออกไม่สำเร็จ ลองใหม่อีกครั้ง'); return; }
    usePack(null);
    showHome();
  }

  const start = (mode, title, questions) => {
    streak = 0;
    run = {
      mode, title, at: 0,
      items: questions.map(q => ({ q, order: shuffle(q.choices.map((_, i) => i)), pick: null, first: null })),
    };
    showQuestion();
  };
  const startExam = () => start('exam', 'ข้อสอบจำลอง', shuffle(examPool()).slice(0, EXAM_SIZE));
  const startCat = k => start('practice', CATS[k], shuffle(ALL.filter(q => q.cat === k)));

  const show = html => {
    stopMap();
    app.innerHTML = html;
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  };
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));

  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ── สลับกลางวัน/กลางคืน ──
  const html = document.documentElement;
  const SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
  const themeLabel = () => `เปลี่ยนเป็น${html.dataset.theme === 'night' ? 'กลางวัน' : 'กลางคืน'}`;
  const themeIcon = () => (html.dataset.theme === 'night' ? SUN : MOON);
  const tint = () => document.querySelector('meta[name="theme-color"]').setAttribute('content', html.dataset.theme === 'night' ? '#0b1637' : '#5cbdea');
  const themeBtn = () => `<button class="pill round" data-theme-toggle aria-label="${themeLabel()}">${themeIcon()}</button>`;
  tint();
  const bindTheme = () => on('[data-theme-toggle]', el => {
    html.dataset.theme = html.dataset.theme === 'night' ? 'day' : 'night';
    try { localStorage.setItem('driving-quiz-theme', html.dataset.theme); } catch {}
    el.innerHTML = themeIcon();
    el.setAttribute('aria-label', themeLabel());
    tint();
    SCENE.rise();
  });
  const meter = (ok, n) => `<span class="meter"><i style="width:${(ok / n) * 100}%"></i></span>`;

  // ── ถนนคดเคี้ยวในหน้าแรก ──
  const ROW = 152;
  function roadMap(n) {
    const h = n * ROW + 40, x = i => (i % 2 ? 92 : 48);
    let d = 'M70 0', px = 70, py = 0;
    for (let i = 0; i < n; i++) {
      const y = i * ROW + 90, m = (y - py) / 2;
      d += `C${px} ${py + m} ${x(i)} ${y - m} ${x(i)} ${y}`;
      px = x(i); py = y;
    }
    d += `C${px} ${py + 50} 70 ${h - 50} 70 ${h}`;
    const s = (c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
    return { h, d, svg: `<svg class="way" viewBox="0 0 140 ${h}" height="${h}" aria-hidden="true">${s('var(--edge)', 46)}${s('var(--road)', 38)}${s('var(--yellow)', 3.5, 'stroke-dasharray="15 12"')}</svg>` };
  }

  // รถคันเล็กวิ่งตามถนนเมื่อเลื่อนหน้าจอ
  let stopMap = () => {};
  function driveMap(way) {
    const map = app.querySelector('.map'), el = app.querySelector('.mapcar');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', way.d);
    const total = path.getTotalLength(), pts = [];
    for (let i = 0; i <= 240; i++) { const p = path.getPointAtLength(total * i / 240); pts.push([p.x, p.y]); }
    let now = null, frame = 0;
    const draw = () => {
      frame = 0;
      const box = map.getBoundingClientRect();
      const goal = Math.min(way.h - 24, Math.max(46, innerHeight * .55 - box.top));
      if (now === null || calm.matches) now = goal;
      now += (goal - now) * .16;
      let i = pts.findIndex(p => p[1] >= now);
      if (i < 1) i = 1;
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], t = (now - ay) / (by - ay || 1);
      const len = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / len, dy = (by - ay) / len;
      // ขับชิดซ้าย: เลื่อนไปทางซ้ายของทิศที่รถวิ่ง
      const x = ax + (bx - ax) * t + dy * 9.5, y = ay + (by - ay) * t - dx * 9.5;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI + 90).toFixed(1)}deg)`;
      if (Math.abs(goal - now) > .4) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    draw();

    // ป้ายข้างทางเด้งขึ้นเมื่อขับมาถึง (ชื่อหมวดเห็นตลอด)
    let io;
    if (!calm.matches && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(list => list.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.replace('wait', 'up');
        io.unobserve(e.target);
      }), { rootMargin: '0px 0px -12% 0px' });
      app.querySelectorAll('.stop').forEach(li => { li.classList.add('wait'); io.observe(li); });
    }
    stopMap = () => { removeEventListener('scroll', wake); removeEventListener('resize', wake); cancelAnimationFrame(frame); if (io) io.disconnect(); stopMap = () => {}; };
  }

  // ── หน้าแรก ──
  function showHome() {
    run = null;
    const missed = wrongList(), held = savedRun();
    const fresh = ALL.filter(q => !right.has(keyOf(q)) && !wrong.has(keyOf(q)));
    const often = ALL.filter(q => q.src && q.src.split(', ').length >= 3);
    const done = rightIn(ALL);
    const names = Object.entries(CATS), way = roadMap(names.length);
    SCENE.set('home', done / ALL.length);
    show(`
      <div class="home">
        <header class="hero">
          <div class="top">${themeBtn()}<button class="pill" data-stats>ผลของฉัน</button></div>
          <div class="board">
            <h1>ฝึกทำข้อสอบใบขับขี่</h1>
            <p>${ALL.length} ข้อ พร้อมเฉลยและคลิปอธิบาย</p>
          </div>
        </header>
        <div class="go">
          <p>${done ? `ตอบถูกแล้ว ${done} จาก ${ALL.length} ข้อ` : 'ยิ่งตอบถูก รถยิ่งวิ่งไปไกล'}</p>
          <div class="starts">
            ${held ? `<button class="btn main big" data-resume>ทำต่อ ${esc(held.title)} ข้อ ${held.at + 1} / ${held.items.length}</button>` : ''}
            <button class="btn ${held ? '' : 'main'} big" data-exam>ทำข้อสอบ ${EXAM_SIZE} ข้อ</button>
          </div>
          <div class="ways">
            ${missed.length ? `<button data-set="wrong"><b>ข้อที่ตอบผิด</b><span>${missed.length} ข้อ ทวนได้เรื่อยๆ จนกว่าจะถูก</span></button>` : ''}
            <button data-set="often"><b>ข้อที่ออกบ่อย</b><span>${often.length} ข้อ ที่ซ้ำตั้งแต่ 3 ครั้งขึ้นไปในคลิป</span></button>
            ${fresh.length && done + missed.length ? `<button data-set="fresh"><b>ข้อที่ยังไม่เคยทำ</b><span>${fresh.length} ข้อ</span></button>` : ''}
            ${pack ? `<button data-set="mine"><b>ชุด ${esc(pack.name)}</b><span>${MINE.length} ข้อ ถูกแล้ว ${rightIn(MINE)}</span></button>` : '<button data-import><b>นำเข้าชุดข้อสอบของฉัน</b><span>ใช้ลิงก์ รหัส หรือไฟล์ เก็บไว้ในเครื่องนี้เท่านั้น</span></button>'}
          </div>
        </div>
        <section>
          <h2 class="maphead">เลือกฝึกทีละหมวดก่อนถึงสนามสอบ</h2>
          <ul class="map" style="height:${way.h}px">
            ${names.map(([k, name], i) => {
              const list = ALL.filter(q => q.cat === k), ok = rightIn(list), side = i % 2 ? 'right' : 'left', other = i % 2 ? 'left' : 'right';
              return `
              <li class="stop ${side}" style="top:${i * ROW}px"><button data-cat="${k}"><span class="post"><span class="icon">${ICONS[k]}</span><span class="stick"></span></span><span class="plate"><span class="name">${name}</span><span class="count">${ok ? `ถูกแล้ว ${ok} / ${list.length}` : `${list.length} ข้อ`}</span>${meter(ok, list.length)}</span></button></li>
              <li class="prop ${other}" aria-hidden="true" style="top:${i * ROW + 56}px">${PROPS[i % PROPS.length]}</li>`;
            }).join('')}
            <li class="wayside" aria-hidden="true">${way.svg}<div class="mapcar">${window.TOPCAR}</div></li>
          </ul>
          <div class="finish">
            ${window.FLAG}
            <h2>สนามสอบ</h2>
            <button class="btn main big" data-exam>ทำข้อสอบ ${EXAM_SIZE} ข้อ</button>
          </div>
        </section>
        <footer class="about">
          ${pack ? `<div class="mine"><p>ชุด ${esc(pack.name)} ${MINE.length} ข้อ อยู่ในเครื่องนี้เท่านั้น และรวมอยู่ในข้อสอบจำลองกับทุกหมวดแล้ว</p><button class="btn" data-import>นำเข้าใหม่</button><button class="btn" data-drop>เอาออกจากเครื่องนี้</button></div>` : ''}
          <p>โจทย์ ตัวเลือก และเฉลยรวบรวมจากคลิปติวของช่อง <a href="https://youtu.be/HSgTCWDRD5M" target="_blank" rel="noopener">ครูเทพ Driver</a> ${Object.keys(CLIPS).length} คลิป กดลิงก์ที่มาใต้เฉลยเพื่อดูครูอธิบายข้อนั้นได้ ภาพป้ายวาดขึ้นใหม่ อาจต่างจากภาพในข้อสอบเล็กน้อย</p>
          <p>หมวด ${CATS.rule} เขียนโจทย์ขึ้นใหม่จากตัวบทกฎหมาย จึงไม่รวมอยู่ในข้อสอบจำลอง</p>
          <p>คำอธิบายว่าแต่ละตัวเลือกถูกหรือผิดเพราะอะไร เขียนเสริมขึ้นเพื่อช่วยให้เข้าใจ ไม่ได้ถอดมาจากคลิป</p>
          <p>เว็บนี้ทำไว้ฝึกส่วนตัว ไม่ใช่ของกรมการขนส่งทางบก</p>
        </footer>
      </div>`);
    bindTheme();
    driveMap(way);
    const sets = { wrong: ['ข้อที่ตอบผิด', missed], often: ['ข้อที่ออกบ่อย', often], fresh: ['ข้อที่ยังไม่เคยทำ', fresh], mine: [pack ? `ชุด ${pack.name}` : '', MINE] };
    on('[data-exam]', startExam);
    on('[data-resume]', () => { streak = 0; run = held; showQuestion(); });
    on('[data-stats]', showStats);
    on('[data-import]', () => importPack());
    on('[data-drop]', dropPack);
    on('[data-set]', el => { const [title, list] = sets[el.dataset.set]; start('practice', title, shuffle(list)); });
    on('[data-cat]', el => startCat(el.dataset.cat));
  }

  // ── หน้าการ์ดข้อสอบ ──
  function showQuestion(fresh = false, dir = 1) {
    const { mode, items, at, title } = run;
    const { q, order, pick, first } = items[at];
    saveRun();
    const reveal = mode === 'practice' && pick !== null;
    const last = at === items.length - 1;

    const lane = items.map((it, i) => {
      if (i === at) return '<i class="now"></i>';
      if ((mode === 'exam' ? it.pick : it.first) === null) return '<i></i>';
      return `<i class="${mode === 'exam' ? 'done' : it.first === 0 ? 'ok' : 'no'}"></i>`;
    }).join('');

    const choices = order.map((c, i) => {
      let cls = '', tag = '';
      if (reveal && c === 0) { cls = 'ok'; tag = '<b>คำตอบที่ถูก</b>'; }
      else if (reveal && c === pick) { cls = 'no'; tag = '<b>ที่คุณเลือก</b>'; }
      else if (!reveal && c === pick) cls = 'picked';
      return `<button class="choice ${cls}" data-pick="${c}" ${reveal ? 'disabled' : `aria-pressed="${c === pick}"`}><span class="n">${reveal && c === 0 ? TICK : reveal && c === pick ? CROSS : i + 1}</span><span>${tag}${esc(q.choices[c])}${reveal && why(q, c) ? `<small><i>${c === 0 ? 'ถูกเพราะ' : 'ผิดเพราะ'}</i> ${why(q, c)}</small>` : ''}</span></button>`;
    }).join('');

    const hot = reveal && pick === 0 && streak > 1;
    SCENE.set('quiz', items.length > 1 ? at / (items.length - 1) : 0, lane);
    show(`
      <div class="bar"><button class="pill" data-home>ออก</button><span class="pill now">${esc(title)}</span><span class="pill">${at + 1} / ${items.length}</span>${themeBtn()}</div>
      <article class="card ${fresh ? 'fresh' : dir > 0 ? 'ahead' : 'behind'}">
        <div class="cat">${ICONS[q.cat]}<span>${CATS[q.cat]}</span>${hot ? `<span class="streak">ถูกติดกัน ${streak} ข้อ</span>` : ''}</div>
        <div class="in${q.img || q.photo ? ' haspic' : ''}">
        <p class="q">${esc(q.q)}</p>
        ${pic(q)}
        <div class="choices">${choices}</div>
        ${reveal ? `<div class="after" role="status">${q.note ? `<p>${esc(q.note)}</p>` : ''}${q.en ? '<p>ข้อนี้แปลจากข้อสอบภาษาอังกฤษ ถ้อยคำในข้อสอบไทยอาจต่างไป</p>' : ''}${source(q)}</div>` : ''}
        </div>
      </article>
      <div class="nav">
        ${at > 0 ? '<button class="btn" data-prev>ก่อนหน้า</button>' : ''}
        ${reveal && pick !== 0 ? '<button class="btn" data-retry>ลองใหม่</button>' : ''}
        <button class="btn main" data-next>${last ? (mode === 'exam' ? 'ส่งคำตอบ' : 'ดูผล') : pick === null ? 'ข้าม' : 'ข้อต่อไป'}</button>
      </div>`);

    bindTheme();
    on('[data-pick]', el => choose(+el.dataset.pick));
    on('[data-next]', next);
    on('[data-prev]', prev);
    on('[data-retry]', retry);
    on('[data-home]', leave);
  }

  function choose(c) {
    const it = run.items[run.at];
    if (run.mode === 'practice') {
      if (it.pick !== null) return;
      it.pick = c;
      // นับคะแนนจากครั้งแรกเท่านั้น ลองใหม่จนถูกแล้วข้อนี้ยังอยู่ในรายการทบทวน
      if (it.first === null) { it.first = c; mark(it.q, c === 0); streak = c === 0 ? streak + 1 : 0; }
    } else {
      it.pick = it.first = c;
    }
    const y = window.scrollY;
    showQuestion(true);
    window.scrollTo(0, y);
    if (run.mode !== 'practice') return;
    if (c === 0) { SCENE.hop(); cheer(app.querySelector('.choice.ok')); } else SCENE.brake();
    app.querySelector('[data-next]').focus({ preventScroll: true });
  }
  // กระดาษสีเล็กๆ ตอนตอบถูก
  function cheer(el) {
    if (calm.matches || !el.animate) return;
    const box = el.getBoundingClientRect(), colors = ['#f6c21c', '#e5383b', '#1257b8', '#27a35f', '#fff'];
    for (let i = 0; i < 26; i++) {
      const bit = document.createElement('span');
      bit.className = 'bit';
      bit.style.cssText = `left:${box.left + 24 + Math.random() * 60}px;top:${box.top + 10}px;background:${colors[i % 5]}`;
      document.body.append(bit);
      const x = Math.random() * 340 - 60, up = 70 + Math.random() * 130;
      bit.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * .6}px, ${-up}px) rotate(${x * 2}deg)`, opacity: 1, offset: .4, easing: 'ease-in' },
        { transform: `translate(${x}px, ${160}px) rotate(${x * 5}deg)`, opacity: 0 },
      ], { duration: 900 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => bit.remove();
    }
  }
  function retry() {
    const it = run.items[run.at], y = window.scrollY;
    it.pick = null;
    it.order = shuffle(it.order);
    showQuestion(true);
    window.scrollTo(0, y);
  }
  function next() {
    if (run.at < run.items.length - 1) { run.at++; showQuestion(); return; }
    const blank = run.items.filter(it => it.pick === null).length;
    if (run.mode === 'exam' && blank && !window.confirm(`ยังไม่ได้ตอบ ${blank} ข้อ ส่งคำตอบเลยไหม`)) {
      run.at = run.items.findIndex(it => it.pick === null);
      showQuestion();
      return;
    }
    showResult();
  }
  function prev() { if (run.at > 0) { run.at--; showQuestion(false, -1); } }
  function leave() { showHome(); } // ชุดที่ค้างเก็บไว้แล้ว กลับมาทำต่อได้จากหน้าแรก

  // ── หน้าปัดคะแนน ──
  const SWEEP = 240;
  function gauge(score, n) {
    const pt = (f, r) => { const a = (150 + f * SWEEP) * Math.PI / 180; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)].map(v => v.toFixed(1)); };
    const arc = (f, c) => { const [x1, y1] = pt(0, 122), [x2, y2] = pt(f, 122); return f ? `<path d="M${x1} ${y1}A122 122 0 ${f * SWEEP > 180 ? 1 : 0} 1 ${x2} ${y2}" fill="none" stroke="${c}" stroke-width="16" stroke-linecap="round"/>` : ''; };
    const step = n % 10 === 0 ? 10 : n % 5 === 0 ? n / 5 : n;
    let marks = '';
    for (let i = 0; i <= 50; i++) { const [a, b] = pt(i / 50, 108), [c, d] = pt(i / 50, i % 5 ? 101 : 95); marks += `<path d="M${a} ${b}L${c} ${d}" stroke="#8fa0b0" stroke-width="${i % 5 ? 1.5 : 3}"/>`; }
    for (let v = 0; v <= n; v += step) { const [x, y] = pt(v / n, 79); marks += `<text x="${x}" y="${+y + 6}" font-size="16" fill="#e8eef4" text-anchor="middle">${v}</text>`; }
    return `<svg class="gauge" viewBox="0 0 300 222" aria-hidden="true">${arc(1, '#2c3846')}${arc(score / n, '#f6c21c')}${marks}
      <g class="needle" style="transform-origin:150px 150px;transform:rotate(${(score / n) * SWEEP}deg)"><path d="M150 150L${pt(0, 92).join(' ')}" stroke="#ff5a4d" stroke-width="5" stroke-linecap="round"/></g><circle cx="150" cy="150" r="11" fill="#ff5a4d"/><circle cx="150" cy="150" r="4" fill="#161d27"/></svg>`;
  }

  // ── หน้าผลคะแนน ──
  function showResult() {
    const { items, mode, title } = run;
    const score = items.filter(it => it.first === 0).length;
    const missed = items.filter(it => it.first !== 0 && (mode === 'exam' || it.first !== null));
    const skipped = mode === 'practice' ? items.filter(it => it.first === null).length : 0;
    if (mode === 'exam') items.forEach(it => mark(it.q, it.first === 0));

    const byCat = Object.entries(CATS).map(([k, name]) => {
      const list = items.filter(it => it.q.cat === k);
      return [k, name, list.filter(it => it.first === 0).length, list.filter(it => mode === 'exam' || it.first !== null).length];
    }).filter(c => c[3]);

    // เก็บประวัติ (ฝึกแบบข้ามทุกข้อไม่นับ)
    const total = items.length - skipped;
    const before = log.filter(a => a.mode === 'exam').slice(-1)[0];
    if (total) { log = [...log, { t: Date.now(), mode, title, score, n: total, cats: Object.fromEntries(byCat.map(c => [c[0], [c[2], c[3]]])) }].slice(-200); put(KEY_LOG, log); }
    put(KEY_RUN, null);
    const same = items.map(it => it.q);
    const diff = mode === 'exam' && before ? score - before.score : null;
    const trend = diff === null ? '' : diff > 0 ? ` ดีขึ้นจากครั้งก่อน ${diff} ข้อ` : diff < 0 ? ` น้อยกว่าครั้งก่อน ${-diff} ข้อ` : ' เท่ากับครั้งก่อน';

    run = { mode: 'result' };
    SCENE.set('result', 1, items.map(it => `<i class="${it.first === 0 ? 'ok' : it.first === null ? '' : 'no'}"></i>`).join(''));
    show(`
      <div class="result">
        <header class="dash">
          <h1>${esc(title)}</h1>
          ${gauge(score, items.length)}
          <p class="score">${score} / ${items.length}</p>
          <p class="sum">${missed.length ? `${mode === 'exam' ? 'ตอบผิดหรือไม่ได้ตอบ' : 'ตอบผิด'} ${missed.length} ข้อ` : 'ไม่มีข้อที่ตอบผิด'}${skipped ? ` ข้ามไป ${skipped} ข้อ` : ''}${trend}</p>
        </header>
        <div class="starts">
          ${missed.length ? '<button class="btn main" data-again>ทำข้อที่ผิดอีกครั้ง</button>' : ''}
          <button class="btn ${missed.length ? '' : 'main'}" data-same>ทำชุดเดิมอีกครั้ง</button>
          ${mode === 'exam' ? '<button class="btn" data-exam>สุ่มข้อสอบชุดใหม่</button>' : ''}
          <button class="btn" data-stats>ผลของฉัน</button>
          <button class="btn" data-home>กลับหน้าแรก</button>
        </div>
        ${byCat.length > 1 ? `<section><h2>คะแนนแยกตามหมวด</h2><ul class="tally">${byCat.map(([k, name, ok, n]) => `
          <li>${ICONS[k]}<div><div class="row"><span>${name}</span><span>${ok} / ${n}</span></div>${meter(ok, n)}</div></li>`).join('')}</ul></section>` : ''}
        ${missed.length ? `<section><h2>ข้อที่ควรทบทวน</h2><ol class="review">${missed.map(({ q, first: pick }) => `
          <li>
            <p class="rq">${esc(q.q)}</p>
            ${pic(q)}
            <p class="you">${pick === null ? 'ไม่ได้ตอบ' : `คุณเลือก: ${esc(q.choices[pick])}`}</p>
            ${pick !== null && why(q, pick) ? `<p class="because">ผิดเพราะ ${why(q, pick)}</p>` : ''}
            <p class="ans">คำตอบที่ถูก: ${esc(q.choices[0])}</p>
            ${why(q, 0) ? `<p class="because">ถูกเพราะ ${why(q, 0)}</p>` : ''}
            <div class="after">${q.note ? `<p>${esc(q.note)}</p>` : ''}${source(q)}</div>
          </li>`).join('')}</ol></section>` : ''}
      </div>`);
    // คะแนนนับขึ้นพร้อมเข็ม
    const label = app.querySelector('.score');
    if (!calm.matches) {
      const t0 = performance.now();
      const count = t => {
        const f = Math.min(1, Math.max(0, (t - t0) / 1100));
        label.textContent = `${Math.round(score * (1 - (1 - f) ** 3))} / ${items.length}`;
        if (f < 1 && label.isConnected) requestAnimationFrame(count);
      };
      requestAnimationFrame(count);
    }
    if (!calm.matches) app.querySelector('.needle').animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${(score / items.length) * SWEEP}deg)` }], { duration: 1300, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    on('[data-again]', () => start('practice', 'ข้อที่ตอบผิด', shuffle(missed.map(it => it.q))));
    on('[data-same]', () => start(mode, title, shuffle(same)));
    on('[data-exam]', startExam);
    on('[data-stats]', showStats);
    on('[data-home]', showHome);
  }

  // ── ย้ายความคืบหน้าไปเครื่องอื่น: รหัสข้อความ คัดลอกจากเครื่องหนึ่งไปวางอีกเครื่อง ──
  const b64 = bytes => { let t = ''; bytes.forEach(b => { t += String.fromCharCode(b); }); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const packIds = set => { const u = new Uint8Array(set.size * 4), v = new DataView(u.buffer); [...set].forEach((id, i) => v.setUint32(i * 4, id)); return b64(u); };
  const readIds = t => { const u = unb64(t), v = new DataView(u.buffer); return Array.from({ length: u.length >> 2 }, (_, i) => v.getUint32(i * 4)); };
  function progressCode() {
    const ids = set => new Set([...set].map(k => byKey.get(k)).filter(Boolean).map(idOf));
    const runs = log.slice(-30).map(a => [a.t, a.score, a.n, a.mode, a.title]);
    return ['DQ1', packIds(ids(right)), packIds(ids(wrong)), b64(new TextEncoder().encode(JSON.stringify(runs)))].join('.');
  }
  function takeProgress(code) {
    const [head, r, w, l] = code.replace(/\s+/g, '').split('.');
    if (head !== 'DQ1' || l === undefined) throw new Error('รหัสไม่ครบ คัดลอกมาทั้งหมดแล้วลองใหม่');
    let R, W, L;
    try { R = readIds(r); W = readIds(w); L = JSON.parse(new TextDecoder().decode(unb64(l))); } catch { throw new Error('รหัสไม่ถูกต้อง คัดลอกมาทั้งหมดแล้วลองใหม่'); }
    const byId = new Map(ALL.map(q => [idOf(q), q]));
    let got = 0, lost = 0;
    const take = (ids, add, del) => ids.forEach(id => { const q = byId.get(id); if (!q) { lost++; return; } add.add(keyOf(q)); del.delete(keyOf(q)); got++; });
    take(R, right, wrong); take(W, wrong, right);
    const seen = new Set(log.map(a => a.t));
    const runs = (Array.isArray(L) ? L : []).filter(a => Array.isArray(a) && a.length === 5 && a.slice(0, 3).every(Number.isFinite) && a[2] > 0 && ['exam', 'practice'].includes(a[3]) && text(a[4]) && !seen.has(a[0]))
      .map(([t, score, n, mode, title]) => ({ t, mode, title, score, n, cats: {} }));
    log = [...log, ...runs].sort((a, b) => a.t - b.t).slice(-200);
    save(); put(KEY_LOG, log);
    return { got, lost };
  }
  function moveBox(give) {
    const box = document.createElement('dialog');
    box.className = 'sheet';
    box.setAttribute('aria-labelledby', 'move-title');
    box.innerHTML = `
      <form method="dialog">
        <h2 id="move-title">${give ? 'ส่งความคืบหน้าไปเครื่องอื่น' : 'รับความคืบหน้าจากเครื่องอื่น'}</h2>
        <label for="move-code">${give ? 'คัดลอกรหัสนี้ แล้วไปกดรับในอีกเครื่อง' : 'วางรหัสที่คัดลอกมาจากอีกเครื่อง ข้อที่เคยทำทั้งสองเครื่องจะใช้ผลจากเครื่องที่ส่งมา'}</label>
        <textarea id="move-code" rows="4" ${give ? 'readonly' : ''} autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
        <p class="say" role="status"></p>
        <div class="acts"><button class="btn main" type="submit" data-go>${give ? 'คัดลอก' : 'รับ'}</button><button class="btn" type="button" data-shut>ปิด</button></div>
      </form>`;
    document.body.append(box);
    const area = box.querySelector('textarea'), say = box.querySelector('.say');
    if (give) area.value = progressCode();
    box.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      if (give) {
        area.select();
        try { await navigator.clipboard.writeText(area.value); say.textContent = 'คัดลอกแล้ว'; } catch { say.textContent = 'เลือกข้อความในช่องแล้วคัดลอกเอง'; }
        return;
      }
      try {
        const { got, lost } = takeProgress(area.value);
        showStats();
        say.textContent = `รับแล้ว ${got} ข้อ${lost ? ` อีก ${lost} ข้อไม่มีในเครื่องนี้ ถ้าเป็นข้อจากชุดส่วนตัว ให้นำเข้าชุดนั้นก่อนแล้วกดรับอีกครั้ง` : ''}`;
      } catch (err) { say.textContent = err.message; }
    });
    box.querySelector('[data-shut]').addEventListener('click', () => box.close());
    box.addEventListener('close', () => box.remove());
    box.addEventListener('keydown', e => e.stopPropagation());
    box.showModal();
  }

  // ── หน้าผลของฉัน ──
  const when = t => new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  // กราฟคะแนนสอบจำลอง: เส้นเดียว แกน 0-100% แตะหรือชี้ที่จุดเพื่อดูรายละเอียด
  function chart(list) {
    const small = innerWidth < 560; // ตัวอักษรในกราฟใหญ่ขึ้นบนมือถือ
    const W = 600, H = small ? 360 : 250, L = small ? 68 : 44, R = 20, T = small ? 44 : 28, B = small ? 44 : 34;
    const x = i => (list.length === 1 ? (L + W - R) / 2 : L + 14 + (i * (W - L - R - 28)) / (list.length - 1));
    const y = v => T + (1 - v / 100) * (H - T - B);
    const vals = list.map(a => pct(a.score, a.n)), last = list.length - 1, best = vals.indexOf(Math.max(...vals));
    const step = Math.ceil(list.length / (small ? 6 : 10)), first = log.filter(a => a.mode === 'exam').length - list.length + 1;
    const lab = i => `<text class="val" x="${x(i)}" y="${y(vals[i]) - (small ? 17 : 13)}" text-anchor="middle">${vals[i]}%</text>`;
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="คะแนนสอบจำลอง ${list.length} ครั้งล่าสุด ครั้งล่าสุดได้ ${vals[last]} เปอร์เซ็นต์ สูงสุด ${vals[best]} เปอร์เซ็นต์">
      ${[0, 25, 50, 75, 100].map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + (small ? 8 : 5)}" text-anchor="end">${v}%</text>`).join('')}
      ${list.map((_, i) => ((last - i) % step ? '' : `<text x="${x(i)}" y="${H - 9}" text-anchor="middle">${first + i}</text>`)).join('')}
      ${list.length > 1 ? `<path class="trend" pathLength="1" d="M${vals.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}"/>` : ''}
      ${vals.map((v, i) => `<circle class="dot" cx="${x(i)}" cy="${y(v)}" r="6"/>`).join('')}
      ${lab(last)}${best !== last && Math.abs(x(best) - x(last)) > 46 ? lab(best) : ''}
      ${list.map((a, i) => { const w = list.length === 1 ? W - L - R : (W - L - R - 28) / (list.length - 1); return `<rect class="hit" tabindex="0" data-i="${i}" x="${x(i) - w / 2}" y="${T}" width="${w}" height="${H - T - B}" aria-label="ครั้งที่ ${first + i} ${when(a.t)} ได้ ${a.score} จาก ${a.n}"/>`; }).join('')}
    </svg><div class="tip" hidden></div></div>`;
  }
  function wireChart(list) {
    const box = app.querySelector('.chart');
    if (!box) return;
    const tip = box.querySelector('.tip'), dots = box.querySelectorAll('.dot'), first = log.filter(a => a.mode === 'exam').length - list.length + 1;
    const open = i => {
      const a = list[i], d = dots[i], k = box.clientWidth / 600;
      tip.innerHTML = `<b>${a.score} / ${a.n}</b> ครั้งที่ ${first + i}<br>${when(a.t)}`;
      tip.hidden = false;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.min(box.clientWidth - half, Math.max(half, d.getAttribute('cx') * k))}px`;
      tip.style.top = `${d.getAttribute('cy') * k}px`;
      tip.classList.toggle('below', d.getAttribute('cy') * k < 80);
      dots.forEach((o, j) => o.classList.toggle('on', j === i));
    };
    const close = () => { tip.hidden = true; dots.forEach(o => o.classList.remove('on')); };
    box.querySelectorAll('.hit').forEach(h => {
      const i = +h.dataset.i;
      ['pointerenter', 'focus', 'click'].forEach(ev => h.addEventListener(ev, () => open(i)));
      h.addEventListener('blur', close);
    });
    box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') close(); });
  }

  function showStats() {
    run = { mode: 'result' };
    const exams = log.filter(a => a.mode === 'exam'), recent = exams.slice(-20);
    const done = rightIn(ALL), missed = wrongList();
    const cats = Object.entries(CATS).map(([k, name]) => {
      const list = ALL.filter(q => q.cat === k), ok = rightIn(list), no = list.filter(q => wrong.has(keyOf(q))).length;
      return { k, name, n: list.length, ok, no };
    });
    // หมวดที่ควรทวนก่อน: สัดส่วนตอบผิดสูงสุดในข้อที่เคยทำ (ต้องเคยทำอย่างน้อย 3 ข้อ)
    const weak = cats.filter(c => c.no && c.ok + c.no >= 3).sort((a, b) => b.no / (b.ok + b.no) - a.no / (a.ok + a.no))[0];
    SCENE.set('result', done / ALL.length);
    show(`
      <div class="result stats">
        <div class="starts left"><button class="btn" data-home>กลับหน้าแรก</button></div>
        <header>
          <h1>ผลของฉัน</h1>
          <p>ตอบถูกแล้ว ${done} จาก ${ALL.length} ข้อ${missed.length ? ` ยังผิดอยู่ ${missed.length} ข้อ` : ''}${exams.length ? ` สอบจำลองไปแล้ว ${exams.length} ครั้ง` : ''}</p>
        </header>
        <section class="panel">
          <h2>คะแนนสอบจำลอง</h2>
          ${recent.length ? `${chart(recent)}<p class="hint">${recent.length > 1 ? 'เลขด้านล่างคือครั้งที่สอบ แตะที่กราฟเพื่อดูคะแนนแต่ละครั้ง' : 'สอบอีกครั้งเพื่อดูว่าคะแนนขึ้นหรือลง'}</p>` : `<p>ยังไม่มีคะแนน ทำข้อสอบจำลองให้จบสักชุด กราฟจะขึ้นตรงนี้</p><div class="starts left"><button class="btn main" data-exam>ทำข้อสอบ ${EXAM_SIZE} ข้อ</button></div>`}
        </section>
        ${weak ? `<section class="panel tipbox"><span class="icon">${ICONS[weak.k]}</span><div><h2>ทวนหมวดนี้ก่อน</h2><p>${weak.name} ตอบผิด ${weak.no} จาก ${weak.ok + weak.no} ข้อที่เคยทำ</p></div><button class="btn main" data-weak="${weak.k}">ทวนข้อที่ผิดในหมวดนี้</button></section>` : ''}
        <section>
          <h2>ความคืบหน้าแต่ละหมวด</h2>
          <ul class="tally">${cats.map(c => `
            <li>${ICONS[c.k]}<button data-cat="${c.k}"><span class="row"><span>${c.name}</span><span>${c.ok} / ${c.n}</span></span>${meter(c.ok, c.n)}<span class="sub">${c.no ? `ยังผิด ${c.no} ข้อ` : c.ok === c.n ? 'ถูกครบแล้ว' : c.ok ? 'ไม่มีข้อผิดค้าง' : 'ยังไม่เริ่ม'}</span></button></li>`).join('')}</ul>
        </section>
        <section class="panel">
          <h2>ใช้หลายเครื่อง</h2>
          <p>คะแนนและข้อที่ผิดเก็บแยกในแต่ละเครื่อง ย้ายไปทำต่อเครื่องอื่นได้ด้วยรหัส</p>
          <div class="starts left"><button class="btn" data-give>ส่งไปเครื่องอื่น</button><button class="btn" data-take>รับจากเครื่องอื่น</button></div>
        </section>
        ${log.length ? `<section>
          <h2>ประวัติการทำ</h2>
          <ol class="log">${log.slice(-15).reverse().map(a => `<li><span>${esc(a.title)}<small>${when(a.t)}</small></span><b>${a.score} / ${a.n}</b></li>`).join('')}</ol>
          <p class="hint">ผลทั้งหมดเก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น</p>
          <button class="btn" data-clear>ล้างประวัติและเริ่มใหม่</button>
        </section>` : ''}
      </div>`);
    wireChart(recent);
    on('[data-home]', showHome);
    on('[data-exam]', startExam);
    on('[data-cat]', el => startCat(el.dataset.cat));
    on('[data-weak]', el => start('practice', `ทวน ${CATS[el.dataset.weak]}`, shuffle(missed.filter(q => q.cat === el.dataset.weak))));
    on('[data-give]', () => moveBox(true));
    on('[data-take]', () => moveBox(false));
    on('[data-clear]', () => {
      if (!window.confirm('ล้างคะแนน ประวัติ และความคืบหน้าทั้งหมดในเครื่องนี้ไหม ย้อนกลับไม่ได้')) return;
      log = []; right.clear(); wrong.clear(); save(); put(KEY_LOG, null); put(KEY_RUN, null);
      showStats();
    });
  }

  // ── คีย์ลัด: 1-4 เลือก, ลูกศรซ้ายขวาเปลี่ยนข้อ ──
  document.addEventListener('keydown', e => {
    if (!run || run.mode === 'result' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) { const c = run.items[run.at].order[e.key - 1]; if (c !== undefined) choose(c); }
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
  });

  // ทำให้ปุ่มตอบสนองตอนแตะใน Safari บน iOS
  document.addEventListener('touchstart', () => {}, { passive: true });

  showHome();
  // ชุดส่วนตัวโหลดตามมาทีหลัง หน้าแรกจึงขึ้นทันที
  const linked = linkPack();
  addEventListener('hashchange', linkPack);
  store('readonly', s => s.get('mine')).then(p => {
    if (!p || linked) return;
    usePack(p);
    if (run === null) showHome();
    freshPack();
  }).catch(() => {});
  if (!calm.matches) {
    document.body.classList.add('intro');
    setTimeout(() => document.body.classList.remove('intro'), 1800);
    SCENE.intro();
  }
})();
