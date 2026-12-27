(() => {
  const app = document.getElementById('app');
  const ALL = window.QUESTIONS, CATS = window.CATEGORIES, SIGNS = window.SIGNS, CLIPS = window.CLIPS;
  const ICONS = window.CAT_ICONS, SCENE = window.SCENE, PROPS = window.PROPS;
  const EXAM_SIZE = 50;

  // ── จำข้อที่ตอบถูกและตอบผิดล่าสุดไว้ในเครื่อง ──
  const KEY = 'driving-quiz-wrong', KEY_RIGHT = 'driving-quiz-right';
  // ใช้ตัวโจทย์ คำตอบ และภาพเป็นกุญแจ เพื่อให้ยังตรงกันแม้มีการเพิ่มข้อสอบภายหลัง
  const keyOf = q => [q.q, q.choices[0], q.img || ''].join('|');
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
  const pic = q => (q.img ? `<div class="pic">${SIGNS[q.img]}</div>` : '');
  const source = q => q.src.split(', ').map(s => {
    const [code, ...rest] = s.split(' ');
    const where = rest.join(' ');
    const t = where.match(/^(\d+):(\d+)$/);
    const url = `https://youtu.be/${CLIPS[code]}` + (t ? `?t=${Math.max(0, t[1] * 60 + +t[2] - 12)}` : '');
    return `<a href="${url}" target="_blank" rel="noopener">${code} ${t ? 'นาที' : 'ข้อ'} ${where}</a>`;
  }).join(', ');

  const mk = d => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const TICK = mk('M3.5 8.5l3 3 6-7').replace('<path', '<path pathLength="1"'), CROSS = mk('M4 4l8 8M12 4l-8 8');

  let streak = 0; // ตอบถูกติดกันในโหมดฝึก
  let run = null; // { mode, title, items: [{ q, order, pick }], at }

  const start = (mode, title, questions) => {
    streak = 0;
    run = {
      mode, title, at: 0,
      items: questions.map(q => ({ q, order: shuffle([0, 1, 2, 3]), pick: null })),
    };
    showQuestion();
  };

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
    const missed = wrongList();
    const done = rightIn(ALL);
    const names = Object.entries(CATS), way = roadMap(names.length);
    SCENE.set('home', done / ALL.length);
    show(`
      <div class="home">
        <header class="hero">
          ${themeBtn()}
          <div class="board">
            <h1>ฝึกทำข้อสอบใบขับขี่</h1>
            <p>${ALL.length} ข้อ พร้อมเฉลยจากคลิปติว</p>
          </div>
        </header>
        <div class="go">
          <p>${done ? `ตอบถูกแล้ว ${done} จาก ${ALL.length} ข้อ` : 'ยิ่งตอบถูก รถยิ่งวิ่งไปไกล'}</p>
          <div class="starts">
            <button class="btn main big" data-exam>ทำข้อสอบ ${EXAM_SIZE} ข้อ</button>
            ${missed.length ? `<button class="btn big" data-wrong>ทบทวนข้อที่ตอบผิด ${missed.length} ข้อ</button>` : ''}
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
          <p>โจทย์ ตัวเลือก และเฉลยรวบรวมจากคลิปติวของช่อง <a href="https://youtu.be/HSgTCWDRD5M" target="_blank" rel="noopener">ครูเทพ Driver</a> 8 คลิป ภาพป้ายวาดขึ้นใหม่ อาจต่างจากภาพในข้อสอบเล็กน้อย</p>
          <p>เว็บนี้ทำไว้ฝึกส่วนตัว ไม่ใช่ของกรมการขนส่งทางบก</p>
        </footer>
      </div>`);
    bindTheme();
    driveMap(way);
    on('[data-exam]', () => start('exam', 'ข้อสอบจำลอง', shuffle(ALL).slice(0, EXAM_SIZE)));
    on('[data-wrong]', () => start('practice', 'ข้อที่ตอบผิด', shuffle(missed)));
    on('[data-cat]', el => start('practice', CATS[el.dataset.cat], shuffle(ALL.filter(q => q.cat === el.dataset.cat))));
  }

  // ── หน้าการ์ดข้อสอบ ──
  function showQuestion(fresh = false, dir = 1) {
    const { mode, items, at, title } = run;
    const { q, order, pick } = items[at];
    const reveal = mode === 'practice' && pick !== null;
    const last = at === items.length - 1;

    const lane = items.map((it, i) => {
      if (i === at) return '<i class="now"></i>';
      if (it.pick === null) return '<i></i>';
      return `<i class="${mode === 'exam' ? 'done' : it.pick === 0 ? 'ok' : 'no'}"></i>`;
    }).join('');

    const choices = order.map((c, i) => {
      let cls = '', tag = '';
      if (reveal && c === 0) { cls = 'ok'; tag = '<b>คำตอบที่ถูก</b>'; }
      else if (reveal && c === pick) { cls = 'no'; tag = '<b>ที่คุณเลือก</b>'; }
      else if (!reveal && c === pick) cls = 'picked';
      return `<button class="choice ${cls}" data-pick="${c}" ${reveal ? 'disabled' : `aria-pressed="${c === pick}"`}><span class="n">${reveal && c === 0 ? TICK : reveal && c === pick ? CROSS : i + 1}</span><span>${tag}${esc(q.choices[c])}</span></button>`;
    }).join('');

    const hot = reveal && pick === 0 && streak > 1;
    SCENE.set('quiz', items.length > 1 ? at / (items.length - 1) : 0, lane);
    show(`
      <div class="bar"><button class="pill" data-home>ออก</button><span class="pill now">${esc(title)}</span><span class="pill">${at + 1} / ${items.length}</span>${themeBtn()}</div>
      <article class="card ${fresh ? 'fresh' : dir > 0 ? 'ahead' : 'behind'}">
        <div class="cat">${ICONS[q.cat]}<span>${CATS[q.cat]}</span>${hot ? `<span class="streak">ถูกติดกัน ${streak} ข้อ</span>` : ''}</div>
        <div class="in${q.img ? ' haspic' : ''}">
        <p class="q">${esc(q.q)}</p>
        ${pic(q)}
        <div class="choices">${choices}</div>
        ${reveal ? `<div class="after" role="status">${q.note ? `<p>${esc(q.note)}</p>` : ''}${q.en ? '<p>ข้อนี้แปลจากข้อสอบภาษาอังกฤษ ถ้อยคำในข้อสอบไทยอาจต่างไป</p>' : ''}<p>ที่มา ${source(q)}</p></div>` : ''}
        </div>
      </article>
      <div class="nav">
        ${at > 0 ? '<button class="btn" data-prev>ข้อก่อนหน้า</button>' : ''}
        <button class="btn main" data-next>${last ? (mode === 'exam' ? 'ส่งคำตอบ' : 'ดูผล') : pick === null ? 'ข้าม' : 'ข้อต่อไป'}</button>
      </div>`);

    bindTheme();
    on('[data-pick]', el => choose(+el.dataset.pick));
    on('[data-next]', next);
    on('[data-prev]', prev);
    on('[data-home]', leave);
  }

  function choose(c) {
    const it = run.items[run.at];
    if (run.mode === 'practice') {
      if (it.pick !== null) return;
      it.pick = c;
      mark(it.q, c === 0);
      streak = c === 0 ? streak + 1 : 0;
    } else {
      it.pick = c;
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
  function next() {
    if (run.at < run.items.length - 1) { run.at++; showQuestion(); return; }
    const blank = run.items.filter(it => it.pick === null).length;
    if (run.mode === 'exam' && blank && !confirm(`ยังไม่ได้ตอบ ${blank} ข้อ ส่งคำตอบเลยไหม`)) {
      run.at = run.items.findIndex(it => it.pick === null);
      showQuestion();
      return;
    }
    showResult();
  }
  function prev() { if (run.at > 0) { run.at--; showQuestion(false, -1); } }
  function leave() {
    const answered = run.items.some(it => it.pick !== null);
    if (run.mode === 'exam' && answered && !confirm('ออกจากข้อสอบชุดนี้ไหม คำตอบชุดนี้จะหายไป')) return;
    showHome();
  }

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
    const score = items.filter(it => it.pick === 0).length;
    const missed = items.filter(it => it.pick !== 0 && (mode === 'exam' || it.pick !== null));
    const skipped = mode === 'practice' ? items.filter(it => it.pick === null).length : 0;
    if (mode === 'exam') items.forEach(it => mark(it.q, it.pick === 0));

    const byCat = Object.entries(CATS).map(([k, name]) => {
      const list = items.filter(it => it.q.cat === k);
      return [k, name, list.filter(it => it.pick === 0).length, list.length];
    }).filter(c => c[3]);

    run = { mode: 'result' };
    SCENE.set('result', 1, items.map(it => `<i class="${it.pick === 0 ? 'ok' : it.pick === null ? '' : 'no'}"></i>`).join(''));
    show(`
      <div class="result">
        <header class="dash">
          <h1>${esc(title)}</h1>
          ${gauge(score, items.length)}
          <p class="score">${score} / ${items.length}</p>
          <p class="sum">${missed.length ? `${mode === 'exam' ? 'ตอบผิดหรือไม่ได้ตอบ' : 'ตอบผิด'} ${missed.length} ข้อ` : 'ไม่มีข้อที่ตอบผิด'}${skipped ? ` ข้ามไป ${skipped} ข้อ` : ''}</p>
        </header>
        <div class="starts">
          ${missed.length ? '<button class="btn main" data-again>ทำข้อที่ผิดอีกครั้ง</button>' : ''}
          <button class="btn ${missed.length ? '' : 'main'}" data-home>กลับหน้าแรก</button>
        </div>
        ${byCat.length > 1 ? `<section><h2>คะแนนแยกตามหมวด</h2><ul class="tally">${byCat.map(([k, name, ok, n]) => `
          <li>${ICONS[k]}<div><div class="row"><span>${name}</span><span>${ok} / ${n}</span></div>${meter(ok, n)}</div></li>`).join('')}</ul></section>` : ''}
        ${missed.length ? `<section><h2>ข้อที่ควรทบทวน</h2><ol class="review">${missed.map(({ q, pick }) => `
          <li>
            <p class="rq">${esc(q.q)}</p>
            ${pic(q)}
            <p class="you">${pick === null ? 'ไม่ได้ตอบ' : `คุณเลือก: ${esc(q.choices[pick])}`}</p>
            <p class="ans">คำตอบที่ถูก: ${esc(q.choices[0])}</p>
            <div class="after">${q.note ? `<p>${esc(q.note)}</p>` : ''}<p>ที่มา ${source(q)}</p></div>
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
    on('[data-home]', showHome);
  }

  // ── คีย์ลัด: 1-4 เลือก, ลูกศรซ้ายขวาเปลี่ยนข้อ ──
  document.addEventListener('keydown', e => {
    if (!run || run.mode === 'result' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-4]$/.test(e.key)) choose(run.items[run.at].order[e.key - 1]);
    else if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
  });

  // ทำให้ปุ่มตอบสนองตอนแตะใน Safari บน iOS
  document.addEventListener('touchstart', () => {}, { passive: true });

  showHome();
  if (!calm.matches) {
    document.body.classList.add('intro');
    setTimeout(() => document.body.classList.remove('intro'), 1800);
    SCENE.intro();
  }
})();
