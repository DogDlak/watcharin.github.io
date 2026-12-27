// ฉากหลัง: วิวข้างทาง ถนน และรถ วาดขึ้นเองทั้งหมด อยู่บนหน้าเว็บตลอด รถจึงวิ่งต่อเนื่องระหว่างข้อ
(() => {
  const root = document.getElementById('scene');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const uri = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}")`;

  // ── ชิ้นส่วนวิว ──
  const karst = (x, w, h, c, H) => {
    const p = `M${x - w} ${H}C${x - w * .85} ${H - h * .85} ${x - w * .6} ${H - h} ${x} ${H - h}C${x + w * .45} ${H - h} ${x + w * .7} ${H - h * .72} ${x + w} ${H}Z`;
    return `<path d="${p}" fill="${c}"/>`;
  };
  const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2.5 0Q-1-30 0-58h3Q3-30 3.5 0z" fill="#8a6a45"/><circle cx="1" cy="-66" r="15" fill="#3f8f57"/><path d="M1-66l-20-4M1-66l-15-15M1-66l1-21M1-66l17-13M1-66l20-2M1-66l-14 12M1-66l16 12" stroke="#2f7547" stroke-width="3" stroke-linecap="round"/></g>`;
  const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3" y="-16" width="6" height="16" fill="#7d5b3c"/><circle cx="-10" cy="-24" r="12" fill="#4c9a5b"/><circle cx="10" cy="-24" r="12" fill="#3f8a50"/><circle cx="0" cy="-34" r="14" fill="#5aab68"/></g>`;
  const chedi = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-30 0h60v-7h-6v-6h-6v-6h-36v6h-6v6h-6z" fill="#fff6dc"/><path d="M-18-19h36q0-8-5-14-6-8-6-18H-7q0 10-6 18-5 6-5 14z" fill="#f4c542"/><path d="M-7-51H7L5-58H-5z" fill="#e0ab22"/><path d="M-5-58H5L0-92z" fill="#f4c542"/></g>`;
  const house = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 0v-14M-8 0v-14M8 0v-14M22 0v-14" stroke="#6d4a30" stroke-width="4"/><rect x="-26" y="-38" width="52" height="25" fill="#b9794a"/><rect x="-7" y="-33" width="13" height="20" fill="#6d4a30"/><rect x="12" y="-33" width="9" height="10" fill="#ffe9a8"/><rect x="-21" y="-33" width="9" height="10" fill="#ffe9a8"/><path d="M-34-36L0-66 34-36z" fill="#c4452f"/><path d="M-5-60L0-72 5-60z" fill="#a43422"/></g>`;

  const far = uri(1000, 200, [[90, 95, 120], [205, 70, 172], [300, 90, 104], [450, 75, 146], [540, 85, 92], [690, 80, 182], [800, 95, 118], [900, 80, 142]].map(([x, w, h], i) => karst(x, w, h, i % 2 ? '#86bfb4' : '#97cbbd', 200)).join('') + '<rect y="186" width="1000" height="14" fill="#97cbbd"/>');
  const mid = uri(1200, 170, `<path d="M0 170V96Q150 40 300 92T600 88T900 94T1200 96V170z" fill="#74b86b"/><path d="M0 170V126Q200 84 400 124T800 122T1200 126V170z" fill="#8cc873"/>` + chedi(300, 104, .95) + palm(90, 112, .85) + palm(118, 118, .65) + tree(400, 126) + tree(436, 130, .8) + house(560, 124, .85) + palm(640, 122, .9) + tree(760, 124, 1.1) + palm(900, 122, .75) + palm(930, 128, .95) + house(1040, 130, .7) + tree(1130, 128));
  const near = uri(420, 120, `<path d="M0 30Q210 58 420 30M0 38Q210 66 420 38" fill="none" stroke="#5c5550" stroke-width="1.6"/><path d="M30 120V16" stroke="#a7a29a" stroke-width="7"/><path d="M12 30h36M16 40h28" stroke="#8b857c" stroke-width="4"/><g fill="#5fa851"><circle cx="150" cy="118" r="13"/><circle cx="168" cy="114" r="16"/><circle cx="188" cy="119" r="11"/><circle cx="330" cy="118" r="12"/><circle cx="346" cy="116" r="15"/></g><g fill="#f28ab2"><circle cx="160" cy="108" r="2.6"/><circle cx="172" cy="105" r="2.6"/><circle cx="180" cy="113" r="2.6"/><circle cx="342" cy="107" r="2.6"/><circle cx="350" cy="112" r="2.6"/></g>`);
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="0" cy="0" r="18"/><circle cx="24" cy="-9" r="24"/><circle cx="52" cy="0" r="18"/><rect x="0" y="-2" width="52" height="20" rx="10"/></g>`;
  const clouds = uri(1000, 160, cloud(90, 60, 1) + cloud(420, 100, .7) + cloud(700, 48, 1.15) + cloud(900, 112, .6));
  const stars = uri(300, 200, [[20, 30], [70, 90], [120, 20], [160, 140], [210, 60], [260, 110], [285, 25], [40, 160], [190, 180]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.2 : 2}" fill="#fff"/>`).join(''));

  const wheel = x => `<g class="wheel"><circle cx="${x}" cy="55" r="11.5" fill="#22262b"/><circle cx="${x}" cy="55" r="5.5" fill="#d9dee3"/><path d="M${x} 49.5v11M${x - 5.5} 55h11" stroke="#7c868f" stroke-width="2"/></g>`;
  const car = `<svg viewBox="0 0 200 68" aria-hidden="true">
    <path class="beam" d="M114 38L200 24V68L114 45z" fill="#fff3b0"/>
    <rect x="42" y="3" width="42" height="13" rx="3" fill="#f6c21c"/><text x="63" y="13" font-size="9.5" font-weight="600" text-anchor="middle" fill="#17181a">ฝึกขับ</text>
    <path d="M6 50q-3-15 8-19l14-3 13-9q4-3 9-3h26q6 0 10 3l14 10 15 4q8 2 8 11v6q0 4-4 4H10q-4 0-4-4z" fill="#e5383b"/>
    <path d="M6 46h117v4q0 4-4 4H10q-4 0-4-4z" fill="#b92a2f"/>
    <path d="M36 30l9-7q2-2 6-2h10v9zM66 21h9q4 0 6 2l10 7H66z" fill="#d7f0fb"/>
    <circle cx="71" cy="27" r="4" fill="#3a2b22"/>
    <rect x="114" y="36" width="8" height="7" rx="3" fill="#ffe79a"/><rect class="tail" x="6" y="36" width="6" height="7" rx="2" fill="#ffb3a7"/>
    ${wheel(31)}${wheel(98)}</svg>`;

  const bird = (x, y) => `<svg style="left:${x}px;top:${y}px" viewBox="0 0 24 12"><path d="M1 4Q7 0 12 8Q17 0 23 4" fill="none" stroke="#33505f" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const tuktuk = `<g><path d="M22 74V40q0-10 10-10h50q8 0 12 8l14 24q4 4 4 12z" fill="#1d7fc4"/><path d="M26 34h66l-6-10H34z" fill="#f4c542"/><path d="M32 40h22v18H32zM60 40h20l9 18H60z" fill="#eaf7ff"/><rect x="20" y="62" width="92" height="6" fill="#f4c542"/><circle cx="40" cy="78" r="12" fill="#22262b"/><circle cx="40" cy="78" r="5" fill="#d9dee3"/><circle cx="98" cy="78" r="12" fill="#22262b"/><circle cx="98" cy="78" r="5" fill="#d9dee3"/></g>`;

  root.innerHTML = `<div class="stars"></div><div class="birds">${bird(0, 14)}${bird(26, 4)}${bird(48, 18)}</div><div class="orb"></div><div class="clouds"></div><div class="far"></div><div class="mid"></div><div class="near"></div>
    <div class="road"><div class="lane"></div></div><div class="posts"><i></i><i></i></div><div class="drive"><div class="car">${car}</div></div><div class="oncoming"><svg viewBox="0 0 130 100">${tuktuk}</svg></div>`;
  const $ = s => root.querySelector(s);
  Object.entries({ stars, clouds, far, mid, near }).forEach(([k, v]) => { $('.' + k).style.backgroundImage = v; });

  let timer;
  const roll = ms => {
    root.classList.add('moving');
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.remove('moving'), ms);
  };
  window.SCENE = {
    // view: 'home' | 'quiz' | 'result', spot: ตำแหน่งรถ 0-1
    set(view, spot, lane = '') {
      document.body.dataset.view = view;
      $('.lane').innerHTML = lane;
      const el = $('.car'), left = `calc((100% - var(--car)) * ${spot})`;
      if (el.dataset.spot === `${spot}`) return;
      el.dataset.spot = spot;
      el.style.left = left;
      root.style.setProperty('--shift', `${-spot * 1800}px`);
      if (!calm.matches) roll(900);
    },
    // เปิดเว็บครั้งแรก: รถขับเข้ามาจอดใต้ป้าย
    intro() {
      if (calm.matches) return;
      roll(1500);
      $('.car').animate([{ transform: 'translateX(-70vw)' }, { transform: 'none' }], { duration: 1500, easing: 'cubic-bezier(.15,.75,.3,1)' });
    },
    // ตอบถูก: รถกระโดดดีใจ
    hop() {
      if (calm.matches) return;
      $('.car svg').animate([
        { transform: 'none' }, { transform: 'translateY(-20px) rotate(-7deg)', offset: .35 },
        { transform: 'translateY(0) rotate(2deg)', offset: .7 }, { transform: 'translateY(-5px)', offset: .84 }, { transform: 'none' },
      ], { duration: 620, easing: 'ease-out' });
    },
    // ตอบผิด: เบรก ไฟท้ายแดง
    brake() {
      if (calm.matches) return;
      $('.car svg').animate([{ transform: 'none' }, { transform: 'translateX(7px) rotate(2.5deg)', offset: .3 }, { transform: 'translateX(4px) rotate(-1deg)', offset: .7 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' });
      $('.tail').animate([{ fill: '#ff2b1c' }, { fill: '#ff2b1c', offset: .8 }, { fill: '#ffb3a7' }], { duration: 1100 });
    },
    // สลับกลางวัน/กลางคืน: พระอาทิตย์หรือพระจันทร์ขึ้น
    rise() {
      if (calm.matches) return;
      $('.orb').animate([{ transform: 'translate(-40px, 190px)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.3,1.1)' });
    },
  };

  // ── ของประดับบนแผนที่ในหน้าแรก ──
  const prop = (b, w = 130, h = 100) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
  window.PROPS = [
    prop(palm(38, 96, 1) + palm(72, 98, .75) + tree(102, 98, .9)),
    prop(chedi(65, 97, 1)),
    prop(house(62, 96, 1.15) + tree(116, 97, .6)),
    prop(`<ellipse cx="65" cy="66" rx="60" ry="28" fill="#6cc3e0"/><ellipse cx="65" cy="62" rx="48" ry="20" fill="#8ad4ec"/><g class="bob"><path d="M36 60h56q-6 14-16 14H52q-12 0-16-14z" fill="#9b5b32"/><path d="M52 60q0-16 14-16t14 16z" fill="#f4c542"/></g>`),
    prop(tuktuk),
    prop(karst(40, 34, 78, '#6fa79a', 98) + karst(84, 38, 58, '#86bfb4', 98) + tree(64, 98, .6)),
    prop(`<rect x="14" y="18" width="102" height="14" rx="3" fill="#e5383b"/><path d="M28 32v64M102 32v64" stroke="#c9d0d6" stroke-width="7"/><rect x="50" y="48" width="30" height="48" rx="4" fill="#fff"/><rect x="55" y="54" width="20" height="13" rx="2" fill="#1257b8"/><path d="M80 60q12 0 12 12v10q0 6-6 6" fill="none" stroke="#22262b" stroke-width="4"/>`),
    prop([0, 1, 2, 3].map(r => `<path d="M${8 + r * 4} ${94 - r * 16}h${114 - r * 8}" stroke="${r % 2 ? '#e2c94f' : '#c9b53d'}" stroke-width="11" stroke-linecap="round"/>`).join('') + palm(104, 44, .6)),
    prop(tree(34, 97, 1.1) + tree(70, 98, .8) + palm(104, 97, .95)),
  ];
  window.FLAG = prop(`<path d="M20 98V8" stroke="#8b857c" stroke-width="6"/><g class="wave">${Array.from({ length: 24 }, (_, i) => `<rect x="${23 + (i % 6) * 13}" y="${8 + Math.floor(i / 6) * 13}" width="13" height="13" fill="${(i % 6 + Math.floor(i / 6)) % 2 ? '#fff' : '#17181a'}"/>`).join('')}</g>`);
  // รถมองจากด้านบน วิ่งบนถนนแผนที่ตามการเลื่อนหน้าจอ
  window.TOPCAR = `<svg viewBox="-12 -21 24 42" aria-hidden="true"><rect x="-9" y="-19" width="18" height="38" rx="6" fill="#e5383b"/><rect x="-6.5" y="-10" width="13" height="7" rx="2" fill="#d7f0fb"/><rect x="-6.5" y="9" width="13" height="4.5" rx="2" fill="#d7f0fb"/><rect x="-5" y="-1" width="10" height="6" rx="1.5" fill="#f6c21c"/><circle cx="-6" cy="-18" r="1.8" fill="#ffe79a"/><circle cx="6" cy="-18" r="1.8" fill="#ffe79a"/></svg>`;
})();
