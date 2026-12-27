(() => {
  const app = document.getElementById('app');
  const ALL = window.QUESTIONS, CATS = window.CATEGORIES, SIGNS = window.SIGNS, CLIPS = window.CLIPS;
  const ICONS = window.CAT_ICONS, CAR = window.CAR;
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
  const TICK = mk('M3.5 8.5l3 3 6-7'), CROSS = mk('M4 4l8 8M12 4l-8 8');

  let run = null; // { mode, title, items: [{ q, order, pick }], at }

  const start = (mode, title, questions) => {
    lastSpot.run = 0;
    run = {
      mode, title, at: 0,
      items: questions.map(q => ({ q, order: shuffle([0, 1, 2, 3]), pick: null })),
    };
    showQuestion();
  };

  const show = html => {
    app.innerHTML = html;
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  };
  const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));

  // ── รถบนถนน: เลื่อนจากตำแหน่งเดิมไปตำแหน่งใหม่ (0-1) ──
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const lastSpot = {};
  function drive(name, spot) {
    const el = app.querySelector('.car');
    const from = lastSpot[name] ?? 0;
    lastSpot[name] = spot;
    const at = v => `calc((100% - var(--car)) * ${v})`;
    el.style.left = at(spot);
    if (from !== spot && !calm.matches) el.animate([{ left: at(from) }, { left: at(spot) }], { duration: 450, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }

  // ── หน้าแรก ──
  function showHome() {
    run = null;
    const missed = wrongList();
    const done = rightIn(ALL);
    show(`
      <div class="home">
        <header>
          <div class="board">
            <h1>ฝึกทำข้อสอบใบขับขี่</h1>
            <p>${ALL.length} ข้อ พร้อมเฉลย ลำดับข้อและตัวเลือกสลับใหม่ทุกครั้ง</p>
          </div>
          <div class="posts" aria-hidden="true"><i></i><i></i></div>
          <div class="road wide" aria-hidden="true"><div class="track">${CAR}</div></div>
          <p class="far">${done ? `ตอบถูกแล้ว ${done} จาก ${ALL.length} ข้อ` : 'รถจะวิ่งไปข้างหน้าทุกครั้งที่ตอบถูกข้อใหม่'}</p>
        </header>
        <div class="starts">
          <button class="btn main" data-exam>ทำข้อสอบ ${EXAM_SIZE} ข้อ</button>
          ${missed.length ? `<button class="btn" data-wrong>ทบทวนข้อที่ตอบผิด ${missed.length} ข้อ</button>` : ''}
        </div>
        <section>
          <h2>ฝึกทีละหมวด</h2>
          <ul class="cats">
            ${Object.entries(CATS).map(([k, name]) => {
              const list = ALL.filter(q => q.cat === k), ok = rightIn(list);
              return `
              <li><button data-cat="${k}"><span class="icon">${ICONS[k]}</span><span class="name">${name}</span><span class="count">${ok ? `ถูก ${ok} / ${list.length}` : `${list.length} ข้อ`}</span></button></li>`;
            }).join('')}
          </ul>
        </section>
        <footer class="about">
          <p>โจทย์ ตัวเลือก และเฉลยรวบรวมจากคลิปติวของช่อง <a href="https://youtu.be/HSgTCWDRD5M" target="_blank" rel="noopener">ครูเทพ Driver</a> 8 คลิป ภาพป้ายวาดขึ้นใหม่ อาจต่างจากภาพในข้อสอบเล็กน้อย</p>
          <p>เว็บนี้ทำไว้ฝึกส่วนตัว ไม่ใช่ของกรมการขนส่งทางบก</p>
        </footer>
      </div>`);
    drive('home', done / ALL.length);
    on('[data-exam]', () => start('exam', 'ข้อสอบจำลอง', shuffle(ALL).slice(0, EXAM_SIZE)));
    on('[data-wrong]', () => start('practice', 'ข้อที่ตอบผิด', shuffle(missed)));
    on('[data-cat]', el => start('practice', CATS[el.dataset.cat], shuffle(ALL.filter(q => q.cat === el.dataset.cat))));
  }

  // ── หน้าการ์ดข้อสอบ ──
  function showQuestion() {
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

    show(`
      <div class="bar"><button class="plain" data-home>ออก</button><span>${esc(title)}</span><span>${at + 1} / ${items.length}</span></div>
      <div class="road" aria-hidden="true"><div class="lane">${lane}</div><div class="track">${CAR}</div></div>
      <article class="card">
        <p class="q">${esc(q.q)}</p>
        ${pic(q)}
        <div class="choices">${choices}</div>
        ${reveal ? `<div class="after" role="status">${q.note ? `<p>${esc(q.note)}</p>` : ''}${q.en ? '<p>ข้อนี้แปลจากข้อสอบภาษาอังกฤษ ถ้อยคำในข้อสอบไทยอาจต่างไป</p>' : ''}<p>ที่มา ${source(q)}</p></div>` : ''}
      </article>
      <div class="nav">
        ${at > 0 ? '<button class="btn" data-prev>ข้อก่อนหน้า</button>' : ''}
        <button class="btn main" data-next>${last ? (mode === 'exam' ? 'ส่งคำตอบ' : 'ดูผล') : pick === null ? 'ข้าม' : 'ข้อต่อไป'}</button>
      </div>`);

    drive('run', items.length > 1 ? at / (items.length - 1) : 0);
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
    } else {
      it.pick = c;
    }
    const y = window.scrollY;
    showQuestion();
    window.scrollTo(0, y);
    app.querySelector('[data-next]').focus({ preventScroll: true });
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
  function prev() { if (run.at > 0) { run.at--; showQuestion(); } }
  function leave() {
    const answered = run.items.some(it => it.pick !== null);
    if (run.mode === 'exam' && answered && !confirm('ออกจากข้อสอบชุดนี้ไหม คำตอบชุดนี้จะหายไป')) return;
    showHome();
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
    show(`
      <div class="result">
        <header class="board">
          <h1>${esc(title)}</h1>
          <p class="score">${score} / ${items.length}</p>
          <p>${missed.length ? `${mode === 'exam' ? 'ตอบผิดหรือไม่ได้ตอบ' : 'ตอบผิด'} ${missed.length} ข้อ` : 'ไม่มีข้อที่ตอบผิด'}${skipped ? ` ข้ามไป ${skipped} ข้อ` : ''}</p>
        </header>
        <div class="starts">
          ${missed.length ? '<button class="btn main" data-again>ทำข้อที่ผิดอีกครั้ง</button>' : ''}
          <button class="btn ${missed.length ? '' : 'main'}" data-home>กลับหน้าแรก</button>
        </div>
        ${byCat.length > 1 ? `<section><h2>คะแนนแยกตามหมวด</h2><ul class="cats still">${byCat.map(([k, name, ok, n]) => `
          <li><span class="icon">${ICONS[k]}</span><span class="name">${name}</span><span class="count">${ok} / ${n}</span></li>`).join('')}</ul></section>` : ''}
        ${missed.length ? `<section><h2>ข้อที่ควรทบทวน</h2><ol class="review" style="margin-top:.75rem">${missed.map(({ q, pick }) => `
          <li>
            <p class="rq">${esc(q.q)}</p>
            ${pic(q)}
            <p class="you">${pick === null ? 'ไม่ได้ตอบ' : `คุณเลือก: ${esc(q.choices[pick])}`}</p>
            <p class="ans">คำตอบที่ถูก: ${esc(q.choices[0])}</p>
            <div class="after">${q.note ? `<p>${esc(q.note)}</p>` : ''}<p>ที่มา ${source(q)}</p></div>
          </li>`).join('')}</ol></section>` : ''}
      </div>`);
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

  showHome();
})();
