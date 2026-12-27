// ภาพประกอบทั้งหมดวาดใหม่เป็น SVG ไม่ได้คัดลอกภาพจากคลิป
(() => {
  const BLUE = '#1257b8', RED = '#cf2027', YEL = '#f6c21c', ORG = '#f0791e', INK = '#17181a';
  const ROAD = '#5d646b', LINE = '#ffffff', LANE = '#f4c430', GRASS = '#b9d3a4';

  const r1 = n => Math.round(n * 10) / 10;
  const poly = (pts, fill) => `<polygon points="${pts.map(p => p.map(r1).join(',')).join(' ')}" fill="${fill}"/>`;
  const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const line = (x1, y1, x2, y2, c, w, extra = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const path = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}/>`;
  const text = (x, y, s, size, fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="600" fill="${fill}" text-anchor="middle">${s}</text>`;

  // หัวลูกศรที่ปลาย (x,y) ชี้ตามมุม deg (0 = ขวา, 90 = ลง)
  const head = (x, y, deg, size, c) => {
    const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), h = size, w = size * 0.8;
    return poly([[x, y], [x - h * ca - w * sa, y - h * sa + w * ca], [x - h * ca + w * sa, y - h * sa - w * ca]], c);
  };
  const arrow = (x1, y1, x2, y2, w, c, size = w * 1.9) => {
    const d = Math.atan2(y2 - y1, x2 - x1), k = size * 0.9;
    return line(r1(x1), r1(y1), r1(x2 - k * Math.cos(d)), r1(y2 - k * Math.sin(d)), c, w) + head(x2, y2, d * 180 / Math.PI, size, c);
  };

  const svg = (body, w = 200, h = 200) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
  const blue = b => svg(`<circle cx="100" cy="100" r="96" fill="${BLUE}"/><circle cx="100" cy="100" r="89" fill="none" stroke="#fff" stroke-width="4"/>${b}`);
  const ring = b => svg(`<circle cx="100" cy="100" r="87" fill="#fff" stroke="${RED}" stroke-width="18"/>${b}`);
  const ban = (b, flip) => svg(`<circle cx="100" cy="100" r="87" fill="#fff"/>${b}<line x1="${flip ? 160 : 40}" y1="40" x2="${flip ? 40 : 160}" y2="160" stroke="${RED}" stroke-width="15"/><circle cx="100" cy="100" r="87" fill="none" stroke="${RED}" stroke-width="18"/>`);
  const dia = (b, c = YEL) => svg(`<rect x="33" y="33" width="134" height="134" rx="9" transform="rotate(45 100 100)" fill="${c}"/><rect x="39" y="39" width="122" height="122" rx="6" transform="rotate(45 100 100)" fill="none" stroke="${INK}" stroke-width="4"/>${b}`);
  const org = b => dia(b, ORG);
  const board = b => svg(`<rect x="22" y="4" width="156" height="192" rx="12" fill="${BLUE}"/><rect x="29" y="11" width="142" height="178" rx="8" fill="none" stroke="#fff" stroke-width="4"/>${b}`);

  // รถมองจากด้านบน หันขึ้นเป็นค่าเริ่มต้น
  const car = (x, y, c, rot = 0, label = '') =>
    `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-11" y="-20" width="22" height="40" rx="6" fill="${c}"/><rect x="-8" y="-11" width="16" height="7" rx="2" fill="#fff" opacity=".85"/><rect x="-8" y="9" width="16" height="5" rx="2" fill="#fff" opacity=".55"/></g>` +
    (label ? `<circle cx="${x}" cy="${y + 2}" r="9.5" fill="#fff"/>${text(x, y + 7, label, 14)}` : '');
  const RC = '#d0312d', BC = '#2f6fd0', GC = '#2b8a57', PC = '#8a4fb0', YC = '#f1c40f', SC = '#aab2ba';

  const scene = (b, w = 260, h = 200) => svg(`<defs><clipPath id="sc${w}"><rect width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#sc${w})">${b}</g>`, w, h);
  const cross = () => rect(0, 0, 260, 200, GRASS) + rect(95, 0, 70, 200, ROAD) + rect(0, 65, 260, 70, ROAD) +
    `<g stroke="${LANE}" stroke-width="3">${line(130, 0, 130, 60, LANE, 3)}${line(130, 140, 130, 200, LANE, 3)}${line(0, 100, 90, 100, LANE, 3)}${line(170, 100, 260, 100, LANE, 3)}</g>`;
  const slab = b => svg(`<rect width="260" height="130" rx="8" fill="${ROAD}"/>${b}`, 260, 130);

  const horn = `<g fill="${INK}"><rect x="42" y="78" width="16" height="44" rx="4"/><path d="M58 86h52l34 6v16l-34 6H58z"/><rect x="144" y="84" width="10" height="32" rx="3"/></g><path d="M76 114q14 22 34 0" fill="none" stroke="${INK}" stroke-width="7"/>`;
  const bend = (dir, c, x0 = 80) => { // ลูกศรเลี้ยว dir: 1 ขวา, -1 ซ้าย
    const m = x => 100 + dir * (x - 100);
    return path(`M${m(x0)} 146V92q0-16 16-16H${m(118)}`.replace('q0-16 16-16', `q0-16 ${dir * 16}-16`), c, 18) + head(m(150), 76, dir > 0 ? 0 : 180, 34, c);
  };
  const waves = [82, 94, 106, 118].map(y => path(`M52 ${y}q8-8 16 0t16 0t16 0t16 0t16 0t16 0`, INK, 4)).join('');
  const person = (x, y, s = 1, c = INK) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="-34" r="9"/><path d="M-7-24h14l12 20-6 4-9-12v12l12 28-8 4L0 8l-10 24-8-4L-8 0v-12l-8 12-6-4z"/></g>`;
  const carSide = `<path d="M54 112v-14l14-4 12-20h40l12 20 14 4v14z" fill="${INK}"/><path d="M84 92l8-12h16l8 12z" fill="#f6c21c"/><circle cx="74" cy="113" r="9" fill="${INK}"/><circle cx="126" cy="113" r="9" fill="${INK}"/>`;

  window.SIGNS = {
    b_keepR: blue(arrow(62, 58, 142, 142, 18, '#fff', 40)),
    b_keepL: blue(arrow(138, 58, 58, 142, 18, '#fff', 40)),
    b_keepLR: blue(arrow(88, 62, 42, 128, 15, '#fff', 32) + arrow(112, 62, 158, 128, 15, '#fff', 32)),
    b_oneL: blue(arrow(160, 100, 38, 100, 20, '#fff', 42)),
    b_oneR: blue(arrow(40, 100, 162, 100, 20, '#fff', 42)),
    b_turnLR: blue(path('M100 160V128Q100 82 66 82M100 128Q100 82 134 82', '#fff', 16) + head(36, 82, 180, 34, '#fff') + head(164, 82, 0, 34, '#fff')),
    b_straightR: blue(line(84, 158, 84, 70, '#fff', 16) + head(84, 36, 270, 36, '#fff') + path('M84 150Q84 108 122 108', '#fff', 16) + head(154, 108, 0, 34, '#fff')),
    b_turnR: blue(bend(1, '#fff')),

    r_horn: ban(horn),
    r_left: ban(bend(-1, INK), true),
    r_right: ban(bend(1, INK)),
    r_leftU: ban(path('M128 142V82q0-14-14-14H74', INK, 14) + head(48, 68, 180, 28, INK) + path('M110 78q-20 2-20 20v18', INK, 12) + head(90, 142, 90, 26, INK), true),
    r_rightU: ban(path('M72 142V82q0-14 14-14h40', INK, 14) + head(152, 68, 0, 28, INK) + path('M90 78q20 2 20 20v18', INK, 12) + head(110, 142, 90, 26, INK)),
    r_uturnL: ban(path('M124 144V86a24 24 0 0 0-48 0v26', INK, 16) + head(76, 146, 90, 36, INK)),
    r_laneR: ban(path('M80 140v-22l36-32v-14', INK, 14) + head(116, 44, 270, 32, INK) + rect(108, 134, 16, 20, INK) + rect(72, 46, 16, 20, INK)),
    r_nostop: svg(`<circle cx="100" cy="100" r="87" fill="${BLUE}"/>${line(38, 38, 162, 162, RED, 17)}${line(162, 38, 38, 162, RED, 17)}<circle cx="100" cy="100" r="87" fill="none" stroke="${RED}" stroke-width="18"/>`),
    r_truck: ban(`<g fill="${INK}"><rect x="78" y="70" width="80" height="46"/><path d="M44 116V96l10-16h20v36z"/><rect x="42" y="114" width="116" height="8"/><circle cx="62" cy="124" r="11"/><circle cx="118" cy="124" r="11"/><circle cx="142" cy="124" r="11"/></g>`),
    r_car: ban(`<path d="M58 100l10-26q2-6 8-6h48q6 0 8 6l10 26q8 4 8 12v26h-18v-8H68v8H50v-26q0-8 8-12z" fill="${INK}"/><path d="M70 98l7-20h46l7 20z" fill="#fff"/><circle cx="66" cy="114" r="6" fill="#fff"/><circle cx="134" cy="114" r="6" fill="#fff"/>`),
    r_moto: ban(`<g stroke="${INK}" fill="none" stroke-width="9"><circle cx="66" cy="124" r="17"/><circle cx="136" cy="124" r="17"/><path d="M66 124l24-26h30l16 26M120 98l-6-18h14" stroke-linejoin="round"/></g><path d="M84 92h36v16H92z" fill="${INK}"/><circle cx="100" cy="52" r="9" fill="${INK}"/><path d="M92 62l-10 30h16l6-14 14 8 4-7-16-12z" fill="${INK}"/>`),
    r_10t: ring(text(100, 104, '10', 62) + text(100, 146, 'ตัน', 34)),
    r_50: ring(text(100, 126, '50', 76)),
    r_oncoming: ring(arrow(76, 146, 76, 52, 15, RED, 32) + arrow(124, 54, 124, 148, 15, INK, 32)),
    r_end: svg(`<circle cx="100" cy="100" r="90" fill="#fff" stroke="${INK}" stroke-width="9"/>${[-16, -8, 0, 8, 16].map(k => line(44 + k, 152 + k, 152 + k, 44 + k, INK, 3.5)).join('')}`),

    y_shift: dia(path('M78 138v-16l40-30V78', INK, 13) + head(118, 48, 270, 30, INK) + rect(71, 52, 14, 14, INK) + rect(111, 134, 14, 14, INK)),
    y_stagL: dia(rect(91, 40, 18, 120, INK) + rect(60, 112, 40, 16, INK) + rect(100, 70, 40, 16, INK)),
    y_stagR: dia(rect(91, 40, 18, 120, INK) + rect(100, 112, 40, 16, INK) + rect(60, 70, 40, 16, INK)),
    y_yL: dia(rect(98, 42, 18, 116, INK) + line(108, 116, 64, 72, INK, 16)),
    y_mergeR: dia(rect(84, 42, 18, 116, INK) + line(94, 84, 138, 128, INK, 16)),
    y_windL: dia(path('M112 154V142Q112 130 98 124Q84 116 98 104Q116 96 104 84Q98 78 98 72', INK, 14) + head(98, 40, 270, 34, INK)),
    y_windR: dia(path('M88 154V142Q88 130 102 124Q116 116 102 104Q84 96 96 84Q102 78 102 72', INK, 14) + head(102, 40, 270, 34, INK)),
    y_round: dia([0, 120, 240].map(a => `<g transform="rotate(${a} 100 100)">${path('M72 79A35 35 0 0 1 119 70.6', INK, 12)}${head(141, 87, 52, 27, INK)}</g>`).join('')),
    y_uturnL: dia(path('M124 146V88a24 24 0 0 0-48 0v26', INK, 15) + head(76, 146, 90, 34, INK)),
    y_divided: dia(`<path d="M90 46h20v22a10 10 0 0 1-20 0z" fill="${INK}"/>` + path('M80 148v-18q0-10-7-17t-7-17V88', INK, 12) + head(66, 62, 270, 28, INK) + path('M134 62v12q0 10-7 17t-7 17v12', INK, 12) + head(120, 148, 90, 28, INK)),
    y_two: dia(arrow(90, 76, 52, 114, 13, INK, 30) + arrow(110, 76, 148, 114, 13, INK, 30)),
    y_exit: dia(line(112, 152, 112, 74, INK, 13) + head(112, 44, 270, 30, INK) + path('M112 144Q112 116 90 102T76 82', INK, 12) + head(72, 54, 268, 28, INK)),
    y_stop: dia(arrow(100, 92, 100, 40, 13, INK, 30) + poly([[86, 102], [114, 102], [131, 119], [131, 141], [114, 158], [86, 158], [69, 141], [69, 119]], RED) + text(100, 137, 'หยุด', 21, '#fff')),
    y_yield: dia(arrow(100, 88, 100, 38, 13, INK, 30) + `<path d="M62 100h76l-38 62z" fill="#fff" stroke="${RED}" stroke-width="7" stroke-linejoin="round"/>` + text(100, 121, 'ให้ทาง', 14)),
    y_light: dia(rect(80, 46, 40, 108, INK, 'rx="6"') + `<circle cx="100" cy="66" r="13" fill="#e0281f"/><circle cx="100" cy="100" r="13" fill="#ffd21f"/><circle cx="100" cy="134" r="13" fill="#22a052"/>`),
    y_bridge: dia(path('M66 54l14 16v60l-14 16M134 54l-14 16v60l14 16', INK, 13)),
    y_gravel: dia(`<g transform="translate(18 -8)">${carSide}</g>` + [[60, 112], [48, 100], [52, 116], [40, 110], [62, 122], [46, 122], [36, 98]].map(([x, y]) => `<circle cx="${x + 4}" cy="${y}" r="3.6" fill="${INK}"/>`).join('')),
    y_slip: dia(`<g transform="translate(0 -26)">${carSide}</g>` + path('M78 104q18 10 0 22t0 24M122 104q18 10 0 22t0 24', INK, 7)),
    y_zip: svg(`<rect x="18" y="4" width="164" height="192" rx="10" fill="${YEL}"/><rect x="25" y="11" width="150" height="178" rx="6" fill="none" stroke="${INK}" stroke-width="4"/>` + path('M52 172V104l28-54V28M148 172V104l-28-54V28', INK, 9) + line(100, 172, 100, 96, INK, 5, 'stroke-dasharray="14 10"') + arrow(78, 170, 78, 134, 7, INK, 18) + arrow(122, 170, 122, 134, 7, '#8a6d00', 18) + arrow(82, 116, 90, 86, 7, INK, 18) + arrow(118, 116, 110, 86, 7, '#8a6d00', 18) + arrow(100, 72, 100, 34, 7, INK, 18)),

    o_worker: org(`<circle cx="92" cy="58" r="10" fill="${INK}"/><path d="M80 56h26v-5q-4-9-14-9t-12 9z" fill="${INK}"/><path d="M84 70h16l8 20 18 8-4 8-22-8-2-6v14l8 42H94l-6-32-6 32H70l6-44z" fill="${INK}"/>${line(72, 90, 134, 112, INK, 5)}<path d="M130 106l22 6q-4 14-18 10z" fill="${INK}"/>`),
    o_dozer: org(`<g fill="${INK}"><rect x="62" y="104" width="66" height="26" rx="13"/><rect x="66" y="88" width="56" height="18"/><rect x="72" y="66" width="28" height="24"/><path d="M130 96l8 0 10 34h-16z"/><rect x="118" y="108" width="18" height="6"/></g><g fill="${ORG}"><circle cx="76" cy="117" r="7"/><circle cx="95" cy="117" r="5"/><circle cx="114" cy="117" r="7"/><rect x="77" y="71" width="18" height="13"/></g>`),
    o_survey: org(`<g fill="${INK}"><circle cx="78" cy="62" r="10"/><path d="M66 74h16l20-4 2 8-18 8 2 24 4 44H80l-4-34-8 34H56l8-46z"/><rect x="110" y="64" width="24" height="14" rx="2"/><circle cx="108" cy="71" r="5"/></g>` + path('M122 80v14M122 94l-16 60M122 94l16 60M122 94v58', INK, 5)),
    o_detourR: org(waves + path('M92 152v-8l38-14V70L92 56v-8', INK, 15)),
    o_detourL: org(waves + path('M108 152v-8L70 130V70l38-14v-8', INK, 15)),

    s_cross: board(`<path d="M100 30l62 112H38z" fill="#fff"/>` + person(100, 102, .82) + [58, 74, 90, 106, 122].map(x => poly([[x + 5, 128], [x + 15, 128], [x + 18, 140], [x + 2, 140]], INK)).join('') + text(100, 174, 'ทางข้าม', 22, '#fff')),
    s_uturn: board(path('M70 144V88a30 30 0 0 1 60 0v22', '#fff', 17) + head(130, 146, 90, 38, '#fff')),
    s_motorway: board(`<path d="M54 160L92 40h16l38 120h-24l-14-60h-16l-14 60z" fill="#fff"/><rect x="97" y="46" width="6" height="104" fill="${BLUE}"/><rect x="40" y="84" width="120" height="14" fill="#fff"/><path d="M48 98v14h12zM152 98v14h-12z" fill="#fff"/>`),

    p_redwhite: scene(rect(0, 0, 70, 200, GRASS) + rect(70, 0, 190, 200, ROAD) + Array.from({ length: 10 }, (_, i) => rect(60, i * 20, 16, 20, i % 2 ? '#fff' : RED)).join('') + line(180, 0, 180, 200, LINE, 4, 'stroke-dasharray="22 18"') + car(108, 104, RC)),
    p_dash: slab(line(0, 65, 260, 65, LINE, 6, 'stroke-dasharray="26 18"')),
    p_dashArrow: slab(line(0, 65, 260, 65, LINE, 5, 'stroke-dasharray="26 18"') + arrow(70, 33, 180, 33, 10, LINE, 24) + arrow(70, 97, 180, 97, 10, LINE, 24)),
    p_solidArrow: slab(line(0, 65, 260, 65, LINE, 5) + arrow(70, 33, 180, 33, 10, LINE, 24) + arrow(70, 97, 180, 97, 10, LINE, 24)),
    p_mix: slab(line(0, 60, 260, 60, LANE, 6) + line(0, 72, 260, 72, LANE, 6, 'stroke-dasharray="26 18"')),
    p_stopline: svg(`<rect width="260" height="170" rx="8" fill="${ROAD}"/>` + path('M20 30H62Q86 30 86 54V170M240 30H198Q174 30 174 54V170', LINE, 4) + line(130, 60, 130, 170, LINE, 4) + rect(88, 48, 42, 11, LINE), 260, 170),
    p_giveline: svg(`<rect width="260" height="170" rx="8" fill="${ROAD}"/>` + path('M20 30H62Q86 30 86 54V170M240 30H198Q174 30 174 54V170', LINE, 4) + line(130, 60, 130, 170, LINE, 4) + [90, 104, 118].map(x => rect(x, 48, 9, 11, LINE)).join(''), 260, 170),
    p_triangle: svg(`<rect width="200" height="150" rx="8" fill="${ROAD}"/><path d="M72 24h56l-28 102z" fill="none" stroke="#fff" stroke-width="10"/>`, 200, 150),
    p_box: svg(`<defs><clipPath id="bx"><rect x="16" y="16" width="228" height="128"/></clipPath></defs><rect width="260" height="160" rx="8" fill="${ROAD}"/><g clip-path="url(#bx)">${Array.from({ length: 17 }, (_, i) => line(-144 + i * 28, 16, -16 + i * 28, 144, LANE, 4) + line(-16 + i * 28, 16, -144 + i * 28, 144, LANE, 4)).join('')}</g><rect x="16" y="16" width="228" height="128" fill="none" stroke="${LANE}" stroke-width="5"/>`, 260, 160),
    p_rumble: scene(rect(0, 0, 260, 200, GRASS) + rect(55, 0, 150, 200, ROAD) + line(130, 0, 130, 200, LANE, 4) + [150, 138, 126, 114, 102, 74, 64, 54, 44, 24, 16].map(y => rect(60, y, 66, 6, LINE)).join('')),
    p_island: svg(`<rect width="260" height="170" rx="8" fill="${ROAD}"/><defs><clipPath id="isl"><path d="M106 10L154 10L164 120Q130 168 96 120z"/></clipPath></defs><g clip-path="url(#isl)">${Array.from({ length: 16 }, (_, i) => line(70, i * 18 - 40, 190, i * 18 - 100, LINE, 6)).join('')}</g><path d="M106 10L154 10L164 120Q130 168 96 120z" fill="none" stroke="#fff" stroke-width="5"/>` + arrow(50, 150, 50, 50, 8, LINE, 20) + arrow(210, 30, 210, 130, 8, LINE, 20), 260, 170),

    x_kkk: scene(cross() + car(112, 166, RC, 0, 'ก') + car(48, 82, BC, 90, 'ข') + car(218, 118, PC, 270, 'ค') + `<circle cx="196" cy="129" r="4" fill="#ffae00"/>` + arrow(112, 140, 112, 110, 4, LINE, 11) + arrow(74, 82, 104, 82, 4, LINE, 11)),
    x_kk: scene(cross() + car(112, 166, RC, 0, 'ก') + car(48, 82, BC, 90, 'ข') + arrow(112, 140, 112, 110, 4, LINE, 11) + arrow(74, 82, 104, 82, 4, LINE, 11)),
    x_four: scene(cross() + car(48, 82, SC, 90, 'ก') + car(148, 32, GC, 180, 'ข') + car(218, 118, BC, 270, 'ค') + car(112, 168, RC, 0, 'ง') + arrow(74, 82, 108, 82, 4, LINE, 11)),
    x_redyellow: scene(cross() + car(112, 168, RC) + car(148, 30, YC, 180) + path('M112 144V130Q112 82 176 82', LINE, 4) + head(196, 82, 0, 12, LINE) + arrow(148, 54, 148, 176, 4, LINE, 12)),
    x_merge: scene(cross() + car(148, 30, GC, 180) + car(112, 168, BC) + path('M148 54V84Q148 118 84 118', LINE, 4) + head(66, 118, 180, 12, LINE) + path('M112 144Q112 126 88 126', LINE, 4)),
    x_jam: scene(cross() + car(112, 42, GC, 0, 'ข') + car(112, 168, RC, 0, 'ก') + car(112, -2, SC) + arrow(112, 142, 112, 78, 4, LINE, 12)),
    x_crosswalk: scene(rect(0, 0, 260, 200, GRASS) + rect(70, 0, 120, 200, ROAD) + [76, 92, 108, 124, 140, 156, 172].map(x => rect(x, 24, 9, 30, LINE)).join('') + line(130, 60, 130, 200, LANE, 6) + car(100, 92, '#e8eaed') + car(100, 158, RC) + person(52, 44, .7)),
    x_whopass: scene(rect(0, 0, 260, 200, GRASS) + rect(60, 0, 140, 200, ROAD) + line(125, 0, 125, 200, LANE, 5) + line(135, 0, 135, 200, LANE, 5, 'stroke-dasharray="20 16"') + `<g><rect x="89" y="22" width="8" height="34" rx="4" fill="${INK}"/><rect x="82" y="30" width="22" height="4" rx="2" fill="${INK}"/><circle cx="93" cy="42" r="7" fill="${RC}"/></g>` + car(93, 142, BC, 0, 'ก') + car(168, 64, RC, 180, 'ข') + arrow(93, 114, 93, 84, 4, LINE, 11) + arrow(168, 92, 168, 124, 4, LINE, 11)),
    x_solidside: scene(rect(0, 0, 260, 200, GRASS) + rect(60, 0, 140, 200, ROAD) + line(125, 0, 125, 200, LANE, 6) + line(136, 0, 136, 200, LANE, 5, 'stroke-dasharray="20 16"') + car(93, 120, BC) + arrow(93, 92, 93, 58, 4, LINE, 11)),
    x_stop: scene(rect(0, 0, 260, 200, GRASS) + rect(0, 20, 260, 66, ROAD) + rect(95, 80, 70, 120, ROAD) + line(0, 53, 260, 53, LINE, 4, 'stroke-dasharray="22 16"') + line(130, 96, 130, 200, LANE, 4) + rect(97, 90, 31, 5, LINE) + car(112, 128, GC) + poly([[60, 100], [74, 100], [83, 109], [83, 123], [74, 132], [60, 132], [51, 123], [51, 109]], RED) + text(67, 121, 'หยุด', 13, '#fff')),
  };

  // ── ป้ายและภาพที่เพิ่มจากคลิป มี.ค. ถึง ส.ค. 2569 ──
  const W = '#fff';
  const moto = c => `<g stroke="${c}" fill="none" stroke-width="9"><circle cx="66" cy="124" r="17"/><circle cx="136" cy="124" r="17"/><path d="M66 124l24-26h30l16 26M120 98l-6-18h14" stroke-linejoin="round"/></g><path d="M84 92h36v16H92z" fill="${c}"/><circle cx="100" cy="52" r="9" fill="${c}"/><path d="M92 62l-10 30h16l6-14 14 8 4-7-16-12z" fill="${c}"/>`;
  const truckHill = up => `<g transform="translate(100 100)"><path d="${up ? 'M-52 40H52V-4z' : 'M-52-4V40H52z'}" fill="${INK}"/><g transform="translate(0 17) rotate(${up ? -23 : 23}) translate(0 -24)"><rect x="-34" y="-24" width="40" height="28" fill="${INK}"/><path d="M9 4v-22h12l9 11v11z" fill="${INK}"/><circle cx="-22" cy="8" r="6.5" fill="${INK}"/><circle cx="18" cy="8" r="6.5" fill="${INK}"/></g></g>`;
  const dims = (a, b) => `${poly(a, INK)}${poly(b, INK)}`;
  Object.assign(window.SIGNS, {
    b_straightL: blue(line(116, 158, 116, 70, W, 16) + head(116, 36, 270, 36, W) + path('M116 150Q116 108 78 108', W, 16) + head(46, 108, 180, 34, W)),
    b_moto: blue(moto(W)),
    b_bus: blue(`<rect x="38" y="70" width="124" height="54" rx="9" fill="#fff"/><g fill="${BLUE}">${[48, 70, 92, 114].map(x => `<rect x="${x}" y="80" width="17" height="17" rx="2"/>`).join('')}<path d="M137 80h15v28h-15z"/></g><circle cx="66" cy="126" r="11" fill="#fff" stroke="${BLUE}" stroke-width="4"/><circle cx="134" cy="126" r="11" fill="#fff" stroke="${BLUE}" stroke-width="4"/>`),
    b_hov3: blue(`<path d="M100 32l46 68-46 68-46-68z" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>` + text(100, 122, '3', 62, W)),
    r_nopass: ban(line(72, 146, 72, 92, INK, 15) + head(72, 58, 270, 32, INK) + path('M108 148v-16q0-10 10-18t10-18V84', INK, 15) + head(128, 44, 270, 34, INK)),
    r_uturnR: ban(path('M76 144V86a24 24 0 0 1 48 0v26', INK, 16) + head(124, 146, 90, 36, INK), true),
    r_nopark: svg(`<circle cx="100" cy="100" r="87" fill="${BLUE}"/>${line(38, 38, 162, 162, RED, 17)}<circle cx="100" cy="100" r="87" fill="none" stroke="${RED}" stroke-width="18"/>`),
    y_railgate: dia(`<g fill="${INK}">${[58, 76, 94, 112, 130].map(x => `<path d="M${x} 130V74l6-9 6 9v56z"/>`).join('')}<rect x="50" y="82" width="100" height="9"/><rect x="50" y="110" width="100" height="9"/></g>`),
    y_leftclosed: dia(line(118, 150, 118, 72, INK, 15) + head(118, 40, 270, 34, INK) + line(80, 150, 80, 108, INK, 15) + rect(60, 92, 40, 17, RED)),
    y_down: dia(truckHill(false)),
    y_up: dia(truckHill(true)),
    y_drawbridge: dia(`<g fill="${INK}"><path d="M48 108h24l24-36-15-10-33 34z"/><path d="M152 108h-24l-24-36 15-10 33 34z"/></g>` + [122, 134, 146].map((y, i) => path(`M${64 + i * 10} ${y}q6-6 12 0t12 0t12 0t12 0${i < 2 ? 't12 0' : ''}`, INK, 4)).join('')),
    y_width: dia(text(100, 113, '2.5 ม.', 34) + dims([[42, 86], [42, 114], [56, 100]], [[158, 86], [158, 114], [144, 100]])),
    y_height: dia(text(100, 118, '2.5', 50) + dims([[84, 46], [116, 46], [100, 64]], [[84, 154], [116, 154], [100, 136]])),
    y_joinL: dia(line(106, 156, 106, 72, INK, 17) + head(106, 38, 270, 38, INK) + path('M72 146Q74 118 104 104', INK, 15)),
    y_nopass: svg(`<path d="M14 90L236 14v152z" fill="${YEL}" stroke="${YEL}" stroke-width="12" stroke-linejoin="round"/><path d="M28 90L230 22v136z" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + text(150, 104, 'ห้ามแซง', 38), 250, 180),
    y_curveR: dia(path('M80 150V118Q80 92 104 84', INK, 17) + head(142, 68, -24, 42, INK)),
    y_sharpL: dia(path('M128 146V96q0-14-14-14H92', INK, 17) + head(54, 82, 180, 38, INK)),
    y_school: dia(person(86, 104, 1.05) + person(128, 118, .74)),
    y_mergeL: dia(rect(98, 42, 18, 116, INK) + line(106, 84, 62, 128, INK, 16)),
    y_animal: dia(`<path d="M52 92q4-10 16-10h46q8-8 18-6l4-9 6 3-2 8 10 8-4 8-14 0-8 14v24h-9v-20H80l-4 20h-9l2-26q-8-4-8-12l-4 16-5-1z" fill="${INK}"/>`),
    x_ab: scene(cross() + car(112, 166, RC, 0, 'A') + car(48, 82, BC, 90, 'B') + arrow(112, 140, 112, 110, 4, LINE, 11) + arrow(74, 82, 104, 82, 4, LINE, 11)),
    x_main: scene(rect(0, 0, 260, 200, GRASS) + rect(0, 20, 260, 76, ROAD) + rect(95, 90, 70, 110, ROAD) + line(0, 58, 260, 58, LANE, 4) + line(130, 108, 130, 200, LANE, 4) + [98, 109, 120].map(x => rect(x, 98, 7, 6, LINE)).join('') + car(48, 39, '#d6409f', 90, 'ข') + car(112, 138, '#e58a1f', 0, 'ก') + arrow(76, 39, 112, 39, 4, LINE, 12) + `<path d="M52 122h34l-17 30z" fill="#fff" stroke="${RED}" stroke-width="5" stroke-linejoin="round"/>`),
    c_gauge: svg(`<rect width="260" height="170" rx="12" fill="#1c1f24"/>${[-62, -38, -14, 14, 38].map(a => `<path transform="rotate(${a} 130 160)" d="M130 42v20" stroke="#fff" stroke-width="6"/>`).join('')}<path transform="rotate(62 130 160)" d="M130 38v28" stroke="#ff3b2e" stroke-width="16"/><path transform="rotate(-62 130 160)" d="M130 38v28" stroke="#4aa3ff" stroke-width="16"/><path transform="rotate(58 130 160)" d="M130 160V56" stroke="#ff7a3d" stroke-width="8" stroke-linecap="round"/><circle cx="130" cy="160" r="15" fill="#4a5058"/>${text(26, 152, 'C', 24, '#8fc4ff')}${text(236, 152, 'H', 24, '#ff8a80')}<path d="M130 84v34M130 90h10M130 101h10" stroke="#fff" stroke-width="6"/><circle cx="130" cy="122" r="9" fill="#fff"/>`, 260, 170),
  });

  // ป้ายประจำหมวดในหน้าแรก
  const tile = b => svg(`<rect x="8" y="8" width="184" height="184" rx="22" fill="${BLUE}"/><rect x="17" y="17" width="166" height="166" rx="15" fill="none" stroke="#fff" stroke-width="5"/>${b}`);
  window.CAT_ICONS = {
    junction: window.SIGNS.y_light,
    overtake: tile(line(100, 40, 100, 160, '#fff', 7, 'stroke-dasharray="22 14"') + arrow(66, 156, 66, 48, 14, '#fff', 34) + arrow(134, 156, 134, 48, 14, '#fff', 34)),
    sign: window.SIGNS.r_uturnL,
    people: window.SIGNS.s_cross,
    condition: window.SIGNS.y_slip,
    emergency: dia(`<path d="M88 50h24l-5 66H93z" fill="${INK}"/><circle cx="100" cy="138" r="12" fill="${INK}"/>`),
    habit: window.SIGNS.r_50,
    car: tile(`<path d="M58 96l11-30q2-7 10-7h42q8 0 10 7l11 30q9 4 9 14v32h-20v-12H69v12H49v-32q0-10 9-14z" fill="#fff"/><path d="M71 94l8-23h42l8 23z" fill="${BLUE}"/><circle cx="67" cy="113" r="7" fill="${BLUE}"/><circle cx="133" cy="113" r="7" fill="${BLUE}"/>`),
    law: tile(`<rect x="42" y="62" width="116" height="78" rx="9" fill="#fff"/><circle cx="71" cy="90" r="11" fill="${BLUE}"/><path d="M52 124q3-19 19-19t19 19z" fill="${BLUE}"/>` + line(102, 84, 146, 84, BLUE, 7) + line(102, 101, 146, 101, BLUE, 7) + line(102, 118, 130, 118, BLUE, 7)),
    rule: ring(text(100, 112, '30', 62) + text(100, 146, 'เมตร', 26)),
  };
})();
