/* لوحة قيادة التواصل الداخلي: ملخص تنفيذي بفلتر موحّد للفترة.
   البطاقة البنفسجية للأداء العام، وثلاث صفوف مؤشرات (مالية، تشغيل، تجربة الموظف)، والرسوم،
   وتحتها كل أقسام اللوحة السابقة (الميزانيات والبنود وملاحظات المطابقة) بدون حذف. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP, K = window.ICK;
if (!X || !I || !P || !K) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, head, ico, onAct, render } = X;
const OLD = PAGES['ic-dashboard'];
if (!OLD) return;
const fmt0 = I.fmt0, MONTHS = I.MONTHS;
const pctS = v => v === null || v === undefined || !isFinite(v) ? '—' : Math.round(v) + '%';
const evDone = K.evDone, evOff = K.evOff;
/* درجات البنفسجي الرسمية للرسوم (من الأغمق للأفتح)، والرمادي لـ«أخرى» */
const PAL = ['#442182', '#5B3A9A', '#7457B2', '#8E77C4', '#A996D3', '#C4B7E2'], OTHER = '#B9B4C6';

/* ---------- البيانات حسب الفترة ---------- */
function data(y, per) {
  const [a, b] = P.perRange(y, per), t = today();
  const rows = P.spRows(y).filter(r => r.counted && P.inPer(r.date, y, per));
  const paid = rows.filter(r => r.paid), com = rows.filter(r => !r.paid);
  const ic = I.icYear(y), appr = ic.budgets.filter(x => x.status === 'approved' || x.status === 'closed');
  const A = appr.reduce((s, x) => s + num(x.amount), 0), used = appr.reduce((s, x) => s + ic.byB[x.id].spent + ic.byB[x.id].committed, 0);
  const evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.date >= a && e.date <= b && !evOff(e));
  const ents = I.annivs(y).filter(x => I.ENT_K[x.kind] && x.date >= a && x.date <= b);
  const act = D.ic_employees.filter(e => e.status !== 'left').length;
  /* خارج المعتمد (سنوي): ميزانيات بدون اعتماد + خارج الميزانية + التاريخية */
  const outside = ic.budgets.filter(x => x.status === 'unknown').reduce((s, x) => s + ic.byB[x.id].spent + ic.byB[x.id].committed, 0)
    + I.M().entries.filter(e => e.src === 'ic' && !e.budgetId && e.year === y).reduce((s, e) => s + e.amount, 0) + (ic.histAppr || []).reduce((s, e) => s + e.amount, 0);
  return { y, per, a, b, t, rows, paid, com, ic, appr, A, used, outside,
    paidS: sum(paid), comS: sum(com), evs, done: evs.filter(evDone), up: evs.filter(e => !evDone(e) && e.date >= t && e.status !== 'postponed'),
    late: evs.filter(e => !evDone(e) && e.date < t && e.status !== 'postponed'), post: evs.filter(e => e.status === 'postponed'),
    ents, entDone: ents.filter(x => I.entPaid(x, y)), entUp: ents.filter(x => !I.entPaid(x, y) && x.date >= t), act };
}
const sum = rs => rs.reduce((s, r) => s + r.amount, 0);

/* ---------- عناصر العرض ---------- */
/* بطاقة مؤشر: قابلة للضغط لفتح التفاصيل */
const tile = ({ k, icon, lbl, val, unit = '', sub = '', tone = '', tr = '', act = 'go', id = '', bar = null }) =>
  `<button type="button" class="ik-tile ${tone}" data-act="${act}" data-id="${esc(id || k)}" aria-label="${esc(lbl)}: ${esc(String(val).replace(/<[^>]+>/g, ''))} ${esc(unit)}">
    <span class="ik-ic" aria-hidden="true">${ico(icon)}</span><span class="ik-l">${esc(lbl)}</span>
    <span class="ik-v"><b class="num">${val}</b>${unit ? `<small>${esc(unit)}</small>` : ''}</span>
    ${bar !== null ? `<span class="ik-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, bar)).toFixed(1)}%"></i></span>` : ''}
    <span class="ik-s">${sub}${tr ? ' ' + tr : ''}</span></button>`;
const rowSec = (title, sub, tiles, cls = '') => `<section class="ik-row ${cls}" aria-label="${esc(title)}"><div class="ik-row-h"><h3>${esc(title)}</h3>${sub ? `<span class="hint">${sub}</span>` : ''}</div><div class="ik-tiles">${tiles.join('')}</div></section>`;
const naTxt = 'لا توجد بيانات';

/* البطاقة البنفسجية: الأداء العام وبجانبها أربعة مؤشرات */
function hero(Kc, d) {
  const o = Kc.overall, by = Kc.by, cons = d.A ? d.used / d.A * 100 : null;
  const consR = cons === null ? { l: 'لا توجد ميزانية معتمدة', k: 'na' } : cons > 100 ? { l: 'تجاوز للميزانية', k: 'low' } : cons >= 90 ? { l: 'قريب من الحد', k: 'imp' } : { l: 'ضمن الميزانية', k: 'ok' };
  const mini = (k, lbl, v, r, icon) => `<button type="button" class="ik-hm" data-act="kpi" data-id="${k}"><span class="ik-hm-l">${ico(icon)}${esc(lbl)}</span><b class="num">${pctS(v)}</b><span class="ik-hm-s r-${r.k}">${esc(r.l)}</span></button>`;
  return `<section class="ik-hero" aria-label="الأداء العام للتواصل الداخلي">
    <div class="ik-hero-main">
      <div><span class="ik-hero-k">مؤشر الأداء العام</span><h3>الأداء العام للتواصل الداخلي ${d.y}</h3>
        <p>${esc(P.perLabel(d.y, d.per))} · محسوب من الأوزان ونسبة تحقيق كل مستهدف، وكل مؤشر بسقف وزنه.</p>
        <p class="ik-cov"><span class="ik-cov-b"><i style="width:${o.coverage.toFixed(0)}%"></i></span> اكتمال البيانات <b class="num">${Math.round(o.coverage)}%</b> · <b>${esc(o.lvl ? o.lvl.l : '')}</b>${o.v === null && o.raw !== null ? ` · النتيجة على المتوفر ${K.pct1(o.raw)}` : ''}</p>
        <button type="button" class="ik-hero-go" data-act="kpiAll">تفاصيل المؤشرات ‹</button></div>
      ${K.ring(o.v, { size: 150, stroke: 14, color: '#fff', track: 'rgba(255,255,255,.18)', sub: o.r.l })}
    </div>
    <div class="ik-hero-side">
      ${mini('_all', 'الأداء العام', o.v, o.r, 'chart')}
      ${mini('sat', 'رضا الموظفين', by.sat.v, by.sat.r, 'users')}
      ${mini('plan', 'تنفيذ الخطة', by.plan.v, by.plan.r, 'cal')}
      <button type="button" class="ik-hm" data-act="kpi" data-id="budget"><span class="ik-hm-l">${ico('wallet')}استهلاك الميزانية</span><b class="num">${pctS(cons)}</b><span class="ik-hm-s r-${consR.k}">${esc(consR.l)}</span></button>
    </div></section>`;
}

/* رسم دائري (دونات) لتوزيع المصروفات حسب البنود */
function donut(parts, total) {
  if (!total) return `<div class="empty">لا توجد مصروفات في الفترة</div>`;
  const R = 70, C = 2 * Math.PI * R; let off = 0;
  const arcs = parts.map((p, i) => { const len = C * p.v / total, s = `<circle cx="90" cy="90" r="${R}" fill="none" stroke="${p.c}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 90 90)" class="ik-seg" data-act="ln" data-id="${esc(p.id)}"><title>${esc(p.l)}: ${fmt(p.v)} ريال (${Math.round(p.v / total * 100)}%)</title></circle>`; off += len; return s; }).join('');
  return `<div class="ik-donut"><svg viewBox="0 0 180 180" role="img" aria-label="توزيع المصروفات حسب البنود">${arcs}<text x="90" y="84" text-anchor="middle" class="ik-dv">${esc(fmt0(total))}</text><text x="90" y="104" text-anchor="middle" class="ik-ds">ريال</text></svg>
    <ul class="ik-leg">${parts.map(p => `<li><button type="button" data-act="ln" data-id="${esc(p.id)}"><i style="background:${p.c}"></i><span>${esc(p.l)}</span><b class="num">${Math.round(p.v / total * 100)}%</b></button></li>`).join('')}</ul></div>`;
}

/* أعمدة شهرية (مسدد + ملتزم) مقابل متوسط الميزانية الشهري */
function barsVsBudget(d) {
  const [ma, mb] = [Number(d.a.slice(5, 7)), Number(d.b.slice(5, 7))], ms = [];
  for (let m = ma; m <= mb; m++) ms.push(m);
  const pm = ms.map(m => sum(d.paid.filter(r => Number(String(r.date).slice(5, 7)) === m))), cm = ms.map(m => sum(d.com.filter(r => Number(String(r.date).slice(5, 7)) === m)));
  /* متوسط الميزانية الشهري = المعتمد ÷ عدد أشهر فترات الميزانيات المعتمدة فعليًا (مثلًا النصف الثاني = 6 أشهر)، والخط يظهر في أشهرها فقط */
  const y0 = Number(String(d.a).slice(0, 4)), cov = new Set();
  D.ic_budgets.filter(b => Number(b.year) === y0 && (b.status === 'approved' || b.status === 'closed')).forEach(b => {
    const s0 = String(b.start || `${y0}-01-01`).slice(0, 10), e0 = String(b.end || `${y0}-12-31`).slice(0, 10);
    for (let m = 1; m <= 12; m++) { const mm = `${y0}-${String(m).padStart(2, '0')}`; if (`${mm}-31` >= s0 && `${mm}-01` <= e0) cov.add(m); }
  });
  const nM = cov.size || 12, avg = d.A ? d.A / nM : 0, maxV = Math.max(1, avg, ...ms.map((_, i) => pm[i] + cm[i]));
  if (!pm.some(Boolean) && !cm.some(Boolean)) return `<div class="empty">لا توجد مصروفات مؤرخة في الفترة</div>`;
  const W = 640, H = 230, pl = 46, pr = 10, pt = 14, pb = 30, cw = (W - pl - pr) / ms.length, bw = Math.min(34, cw * .56);
  const step = I.niceStep ? I.niceStep(maxV / 4) : maxV / 4, top = Math.ceil(maxV / step) * step;
  const yy = v => pt + (H - pt - pb) * (1 - v / top);
  /* RTL: الشهر الأول على اليمين */
  const xx = i => W - pr - cw * (i + .5) - (pl - pr) * 0;
  let g = '';
  for (let v = 0; v <= top + 1e-9; v += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${yy(v)}" y2="${yy(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${yy(v) + 4}" text-anchor="end" class="ik-ax">${esc(I.fmtK ? I.fmtK(v) : v)}</text>`;
  ms.forEach((m, i) => {
    const x = xx(i) - bw / 2, h1 = (H - pt - pb) * pm[i] / top, h2 = (H - pt - pb) * cm[i] / top;
    g += `<g class="ik-bg" data-act="mon" data-id="${m}"><rect x="${xx(i) - cw / 2}" y="${pt}" width="${cw}" height="${H - pt - pb}" fill="transparent"/>
      <rect x="${x}" y="${yy(pm[i])}" width="${bw}" height="${Math.max(0, h1)}" rx="4" fill="#442182"/><rect x="${x}" y="${yy(pm[i] + cm[i])}" width="${bw}" height="${Math.max(0, h2)}" rx="4" fill="#B3A5DA"/>
      <title>${esc(MONTHS[m - 1])}: مسدد ${fmt(pm[i])} · ملتزم ${fmt(cm[i])} ريال</title></g>
      <text x="${xx(i)}" y="${H - 9}" text-anchor="middle" class="ik-ax">${esc(ms.length > 6 ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1])}</text>`;
  });
  if (avg) { const on = ms.map((m, i) => cov.size ? cov.has(m) : true);
    ms.forEach((m, i) => { if (on[i]) g += `<line x1="${xx(i) - cw / 2}" x2="${xx(i) + cw / 2}" y1="${yy(avg)}" y2="${yy(avg)}" stroke="#C8327A" stroke-width="2" stroke-dasharray="6 5"><title>متوسط الميزانية الشهري ${fmt(avg)} ريال (${nM} أشهر)</title></line>`; }); }
  if (avg && ms.some((m) => cov.size ? cov.has(m) : true)) g += `<text x="${pl + 4}" y="${yy(avg) - 6}" class="ik-ax" fill="#C8327A" style="fill:#C8327A">متوسط الميزانية الشهري ${esc(fmt0(avg))}</text>`;
  return `<svg class="ik-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="المصروفات الشهرية مقابل الميزانية" style="direction:ltr">${g}</svg>
    <div class="ik-key"><span><i style="background:#442182"></i>مسدد</span><span><i style="background:#B3A5DA"></i>ملتزم به</span>${avg ? '<span><i class="dash"></i>متوسط الميزانية الشهري</span>' : ''}</div>`;
}

/* المخطط مقابل المنفذ لكل شهر (عدد الفعاليات) */
function planVsDone(d) {
  const [ma, mb] = [Number(d.a.slice(5, 7)), Number(d.b.slice(5, 7))], ms = [];
  for (let m = ma; m <= mb; m++) ms.push(m);
  const pl = ms.map(m => d.evs.filter(e => Number(e.date.slice(5, 7)) === m).length), dn = ms.map(m => d.done.filter(e => Number(e.date.slice(5, 7)) === m).length);
  if (!pl.some(Boolean)) return `<div class="empty">لا توجد فعاليات في الفترة</div>`;
  const max = Math.max(1, ...pl);
  /* الأشهر اللي فيها فعاليات فقط (أوضح من صفوف فاضية) */
  return `<div class="ik-pvd" role="table" aria-label="المخطط مقابل المنفذ">${ms.map((m, i) => !pl[i] ? '' : `<div class="ik-pvd-r" role="row"><span role="cell">${esc(MONTHS[m - 1])}</span>
      <span class="ik-pvd-b" role="cell"><i class="p" style="width:${(pl[i] / max * 100).toFixed(1)}%"></i><i class="d" style="width:${(dn[i] / max * 100).toFixed(1)}%"></i></span><b class="num" role="cell">${dn[i]}/${pl[i]}</b></div>`).join('')}</div>
    <div class="ik-key"><span><i style="background:#D6CDEE"></i>مخطط</span><span><i style="background:#442182"></i>منفذ</span></div>`;
}

/* خريطة حرارية: أنواع الفعاليات × أشهر السنة */
function heat(y) {
  const evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && !evOff(e));
  if (!evs.length) return `<div class="empty">لا توجد فعاليات في ${y}</div>`;
  const types = [...new Set(evs.map(e => e.type || e.dept || 'أخرى'))].slice(0, 8);
  const cnt = (t, m) => evs.filter(e => (e.type || e.dept || 'أخرى') === t && Number(e.date.slice(5, 7)) === m).length;
  const max = Math.max(1, ...types.flatMap(t => MONTHS.map((_, i) => cnt(t, i + 1))));
  const lvl = v => v ? Math.min(4, Math.ceil(v / max * 4)) : 0;
  return `<div class="ik-heat-w"><table class="ik-heat"><thead><tr><th></th>${MONTHS.map(m => `<th scope="col" title="${esc(m)}">${esc(m.slice(0, 3))}</th>`).join('')}</tr></thead>
    <tbody>${types.map(t => `<tr><th scope="row">${esc(t)}</th>${MONTHS.map((m, i) => { const v = cnt(t, i + 1); return `<td><span class="h${lvl(v)}" title="${esc(t)} · ${esc(m)}: ${v}">${v || ''}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="ik-key"><span>أقل</span>${[0, 1, 2, 3, 4].map(l => `<span class="h${l} sw"></span>`).join('')}<span>أكثر</span></div>`;
}

/* تطور رضا الموظفين (من وحدة الاستبيانات عند توفرها) */
function satLine(y) {
  const s = window.ICS && typeof window.ICS.series === 'function' ? window.ICS.series(y) : null;
  if (!s || !s.length) return `<div class="empty">تظهر بعد استيراد نتائج الاستبيانات من Excel.</div>`;
  const W = 640, H = 200, pl = 36, pr = 14, pt = 14, pb = 34, n = s.length;
  const xx = i => n === 1 ? W / 2 : W - pr - (W - pl - pr) * i / (n - 1), yy = v => pt + (H - pt - pb) * (1 - v / 100);
  let g = [0, 25, 50, 75, 100].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${yy(v)}" y2="${yy(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${yy(v) + 4}" text-anchor="end" class="ik-ax">${v}%</text>`).join('');
  g += `<path d="${s.map((p, i) => `${i ? 'L' : 'M'}${xx(i)},${yy(p.v)}`).join(' ')}" fill="none" stroke="#442182" stroke-width="2.6"/>`;
  g += s.map((p, i) => `<circle cx="${xx(i)}" cy="${yy(p.v)}" r="4" fill="#442182"><title>${esc(p.l)}: ${pctS(p.v)}</title></circle><text x="${xx(i)}" y="${H - 10}" text-anchor="middle" class="ik-ax">${esc(String(p.l).slice(0, 14))}</text>`).join('');
  return `<svg class="ik-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="تطور رضا الموظفين" style="direction:ltr">${g}</svg>`;
}

/* مقارنة السنوات المتاحة */
function yearsCmp(y) {
  const ys = [...new Set(D.ic_budgets.map(b => Number(b.year)).filter(Boolean))].filter(v => v <= y).sort((a, b) => b - a).slice(0, 3);
  if (ys.length < 2) return `<div class="empty">تظهر المقارنة عند توفر بيانات سنة سابقة.</div>`;
  const R = ys.map(v => { const d = data(v, ''), kk = K.compute(v, ''); return { y: v, A: d.A, paid: d.paidS, done: d.done.length, ev: d.evs.length, ov: kk.overall.v, ent: kk.by.ent.v }; });
  return X.table([{ h: 'السنة', v: r => `<b class="num">${r.y}</b>` }, { h: 'المعتمد', n: 1, v: r => fmt0(r.A) }, { h: 'المسدد', n: 1, v: r => fmt0(r.paid) },
    { h: 'الفعاليات المنفذة', n: 1, v: r => `${r.done}/${r.ev}` }, { h: 'الاستحقاقات في موعدها', n: 1, v: r => pctS(r.ent) }, { h: 'الأداء العام', n: 1, v: r => pctS(r.ov) }], R);
}

/* ---------- الصفحة ---------- */
PAGES['ic-dashboard'] = {
  html() {
    K.load();
    const y = S.year, per = P.getPer(), d = data(y, per), Kc = K.compute(y, per);
    const [py, pp] = K.prevPer(y, per), pd = data(py, pp), Kp = K.compute(py, pp);
    const by = Kc.by, cons = d.A ? d.used / d.A * 100 : null, avail = d.A - d.used;
    const trK = k => K.trend(by[k].v, Kp.by[k].v);
    const trA = (c, p) => p ? K.trend(c, p, { good: null, unit: 'ريال' }) : '';
    const trN = (c, p, good = true) => (c || p) ? K.trend(c, p, { good, unit: '' }) : '';
    const parts = OLD.html.call(OLD, true);
    const save = by.save;

    /* الصف الأول: المالية */
    const fin = [
      tile({ k: 'appr', icon: 'wallet', lbl: 'الميزانية المعتمدة', val: fmt0(d.A), unit: 'ريال', sub: d.appr.length ? d.appr.map(b => esc(b.label)).join('، ') : 'لا توجد ميزانية معتمدة', act: 'nav', id: 'ic-setup' }),
      tile({ k: 'paid', icon: 'coin', lbl: 'المصروفات المسددة', val: fmt0(d.paidS), unit: 'ريال', sub: `${d.paid.length} حركة`, tr: trA(d.paidS, pd.paidS), act: 'sp', id: 'paid' }),
      tile({ k: 'com', icon: 'clock', lbl: 'الالتزامات المالية', val: fmt0(d.comS), unit: 'ريال', sub: `${d.com.length} حركة بانتظار السداد`, act: 'sp', id: 'pay' }),
      tile({ k: 'avail', icon: 'chart', lbl: 'الميزانية المتاحة', val: fmt0(avail), unit: 'ريال', tone: d.A && avail < 0 ? 'bad' : '', sub: d.A ? 'للسنة بعد الفعلي والملتزم' + (d.outside ? ` · خارج المعتمد ${fmt0(d.outside)}` : '') : naTxt, act: 'nav', id: 'ic-setup' }),
      tile({ k: 'cons', icon: 'pie', lbl: 'نسبة الاستهلاك', val: pctS(cons), tone: cons > 100 ? 'bad' : cons >= 90 ? 'warn' : '', sub: d.A ? `${fmt0(d.used)} من ${fmt0(d.A)}` : naTxt, bar: cons, act: 'kpi', id: 'budget' }),
      tile({ k: 'save', icon: 'line', lbl: 'المتبقي من مخطط الفعاليات', val: save.v === null ? '—' : fmt0(save.amt), unit: save.v === null ? '' : 'ريال', tone: save.v !== null && save.amt < 0 ? 'bad' : '', sub: (save.v === null ? 'غير متاح · لا توجد فعاليات قابلة للمقارنة' : `${K.pct1(save.v)} من التكلفة المرجعية`) + (save.rev && save.rev.length ? ` · ${save.rev.length} تحتاج مراجعة` : ''), act: 'kpi', id: 'save' })
    ];
    /* الصف الثاني: التشغيل */
    const ops = [
      tile({ k: 'evs', icon: 'cal', lbl: 'الفعاليات المخطط لها', val: d.evs.length, sub: 'بدون الملغاة', tr: trN(d.evs.length, pd.evs.length), act: 'nav', id: 'ic-events' }),
      tile({ k: 'done', icon: 'check', lbl: 'الفعاليات المنفذة', val: d.done.length, sub: d.evs.length ? `${pctS(d.done.length / d.evs.length * 100)} من المخطط` : naTxt, bar: d.evs.length ? d.done.length / d.evs.length * 100 : null, tr: trN(d.done.length, pd.done.length), act: 'kpi', id: 'plan' }),
      tile({ k: 'up', icon: 'clock', lbl: 'الفعاليات القادمة', val: d.up.length, sub: d.up[0] ? `الأقرب: ${esc(d.up.sort((a, b) => a.date.localeCompare(b.date))[0].name)}` : 'لا توجد', act: 'nav', id: 'ic-events' }),
      tile({ k: 'late', icon: 'alert', lbl: 'الفعاليات المتأخرة', val: d.late.length, tone: d.late.length ? 'bad' : '', sub: d.late.length ? 'مر تاريخها ولم تُسجل منفذة' : 'لا يوجد تأخير', act: 'kpi', id: 'plan' }),
      tile({ k: 'entD', icon: 'gift', lbl: 'الاستحقاقات المنفذة', val: d.entDone.length, sub: d.ents.length ? `من ${d.ents.length} في الفترة` : naTxt, bar: d.ents.length ? d.entDone.length / d.ents.length * 100 : null, act: 'kpi', id: 'ent' }),
      tile({ k: 'entU', icon: 'bell', lbl: 'الاستحقاقات القادمة', val: d.entUp.length, sub: 'لم يحن موعدها', act: 'nav', id: 'ic-employees' })
    ];
    /* الصف الثالث: تجربة الموظف */
    const perEmp = d.act ? (d.paidS + d.comS) / d.act : null;
    const emp = [
      tile({ k: 'sat', icon: 'users', lbl: 'رضا الموظفين', val: pctS(by.sat.v), tone: 'r-' + by.sat.r.k, sub: by.sat.v === null ? 'بانتظار استيراد الاستبيانات' : by.sat.r.l, tr: trK('sat'), act: 'kpi', id: 'sat', bar: by.sat.v }),
      tile({ k: 'part', icon: 'cal', lbl: 'المشاركة بالفعاليات', val: pctS(by.part.v), tone: 'r-' + by.part.r.k, sub: by.part.v === null ? 'تسجيل الحضور في الفعاليات' : `${fmt(by.part.num)} من ${fmt(by.part.den)} مستهدف`, tr: trK('part'), act: 'kpi', id: 'part', bar: by.part.v }),
      tile({ k: 'resp', icon: 'doc', lbl: 'الاستجابة للاستبيانات', val: pctS(by.resp.v), tone: 'r-' + by.resp.r.k, sub: by.resp.v === null ? 'بانتظار استيراد الاستبيانات' : by.resp.r.l, tr: trK('resp'), act: 'kpi', id: 'resp', bar: by.resp.v }),
      tile({ k: 'pe', icon: 'coin', lbl: 'متوسط التكلفة لكل موظف', val: perEmp === null ? '—' : fmt0(perEmp), unit: perEmp === null ? '' : 'ريال', sub: d.act ? `${d.act} موظف على رأس العمل` : 'لا يوجد موظفون', act: 'nav', id: 'ic-employees' }),
      tile({ k: 'ent', icon: 'check', lbl: 'الاستحقاقات في موعدها', val: pctS(by.ent.v), tone: 'r-' + by.ent.r.k, sub: by.ent.v === null ? 'لا توجد استحقاقات مستحقة' : `${by.ent.num} من ${by.ent.den}`, tr: trK('ent'), act: 'kpi', id: 'ent', bar: by.ent.v })
    ];

    /* توزيع المصروفات حسب البنود */
    const g = {}; for (const r of d.rows) { const id = r.budgetId ? (r.lineId || '_nl') : '_out'; g[id] = (g[id] || 0) + r.amount; }
    const lst = Object.entries(g).sort((a, b) => b[1] - a[1]).map(([id, v]) => ({ id, v, l: id === '_out' ? 'خارج الميزانية' : id === '_nl' ? 'بدون بند' : I.lineName(id) || 'بند' }));
    const top = lst.slice(0, 6).map((p, i) => ({ ...p, c: PAL[i] })), rest = lst.slice(6);
    if (rest.length) top.push({ id: '', l: `أخرى (${rest.length})`, v: rest.reduce((s, p) => s + p.v, 0), c: OTHER });
    const yrK = K.compute(y, ''), ydone = yrK.by.plan;
    const yAll = D.ic_events.filter(e => e.date && yOf(e.date) === y && !evOff(e)), yDone = yAll.filter(evDone).length;

    const sub = `${esc(P.perLabel(y, per))} · مقارنة بـ${esc(P.perLabel(py, pp))} · كل مبلغ يُحتسب مرة واحدة`;
    return head(`لوحة قيادة التواصل الداخلي ${y}`, sub,
        `${P.perSel(per, 'f_icd_per')}<button class="btn" data-act="xl">${ico('download')}Excel</button><button class="btn" data-act="pdf">${P.ic2('printer')}PDF</button>` + I.addBtn('ic', 'newReq', 'حركة صرف')) +
      hero(Kc, d) +
      rowSec('المؤشرات المالية', 'الميزانية والمتاح للسنة، والمسدد والملتزم للفترة', fin, 'fin') +
      rowSec('مؤشرات التشغيل', 'الفعاليات والاستحقاقات في الفترة', ops, 'ops') +
      rowSec('تجربة الموظف', 'تُحسب من البيانات المسجّلة فقط؛ الناقص يظهر «—»', emp, 'emp') +
      `<div class="ik-charts">
        <section class="card ik-c"><div class="card-h"><h3>توزيع المصروفات حسب البنود<small>النقر على البند لعرض حركاته</small></h3></div><div class="pad">${donut(top, d.paidS + d.comS)}</div></section>
        <section class="card ik-c w2"><div class="card-h"><h3>المصروفات الشهرية مقابل الميزانية<small>النقر على الشهر لعرضه</small></h3></div><div class="pad">${barsVsBudget(d)}</div></section>
        <section class="card ik-c"><div class="card-h"><h3>نسبة الإنجاز السنوي<small>الفعاليات المنفذة من خطة ${y}</small></h3></div><div class="pad ik-center">${K.ring(yAll.length ? yDone / yAll.length * 100 : null, { size: 150, stroke: 14, sub: `${yDone} من ${yAll.length}` })}
          <p class="hint">تنفيذ الخطة حتى اليوم: <b class="num">${pctS(ydone.v)}</b></p></div></section>
        <section class="card ik-c"><div class="card-h"><h3>المخطط مقابل المنفذ</h3></div><div class="pad">${planVsDone(d)}</div></section>
        <section class="card ik-c"><div class="card-h"><h3>تطور رضا الموظفين</h3></div><div class="pad">${satLine(y)}</div></section>
        <section class="card ik-c w2"><div class="card-h"><h3>خريطة الفعاليات على مدار السنة</h3><a class="more" href="#ic-events">التقويم ‹</a></div><div class="pad">${heat(y)}</div></section>
        <section class="card ik-c"><div class="card-h"><h3>مقارنة السنوات</h3></div>${yearsCmp(y)}</section>
      </div>
      <h3 class="ik-sec-h">تفاصيل الميزانية والبنود</h3><div class="ik-old">${parts.body}</div>`;
  },
  mount(root) {
    OLD.mount(root);
    const base = root._act || {}, y = S.year;
    const ps = $('[data-per]', root); if (ps) ps.addEventListener('change', () => { P.setPer(ps.value); render(); });
    onAct(root, { ...base,
      go: () => {}, nav: id => { location.hash = id; },
      sp: tab => { S.f['ic-spend'] = { tab }; location.hash = 'ic-spend'; },
      ln: id => { if (id) I.spendGo({ ln: id }); },
      mon: m => { P.setPer('M' + String(m).padStart(2, '0')); render(); },
      kpi: k => { const Kc = K.compute(y, P.getPer()); if (k === '_all') allDlg(Kc); else K.detail(k, Kc); },
      kpiAll: () => allDlg(K.compute(y, P.getPer())),
      pdf: () => pdf()
    });
  }
};

/* كل المؤشرات وأوزانها ومساهماتها */
function allDlg(Kc) {
  const o = Kc.overall;
  X.openModal('مؤشر الأداء العام للتواصل الداخلي', `<div class="ik-det"><div class="ik-det-top">${K.ring(o.v, { size: 110, stroke: 11, color: K.RC[o.r.k], sub: o.r.l })}
      <dl class="kv"><dt>الفترة</dt><dd>${esc(P.perLabel(Kc.y, Kc.per))}</dd><dt>تغطية البيانات</dt><dd class="num">${Math.round(o.coverage)}% من الأوزان</dd>
      <dt>النتيجة على المتوفر</dt><dd class="num">${o.raw === null ? '—' : K.pct1(o.raw)}</dd></dl></div>
      <p class="hint">الأداء العام = مجموع (نسبة تحقيق كل مؤشر بسقف 100% × وزنه) ÷ أوزان المؤشرات المتوفرة. المؤشر بدون بيانات ما يُحسب صفرًا، ويظهر أثره في نسبة التغطية. إذا التغطية أقل من 50% ما تُعرض نتيجة عامة.</p>
      ${X.table([{ h: 'المؤشر', v: x => `<button type="button" class="lnk" data-k="${x.k}">${esc(x.n)}</button>` }, { h: 'الفعلي', n: 1, v: x => K.pct1(x.v) }, { h: 'المستهدف', n: 1, v: x => K.pct1(x.t) },
        { h: 'التحقيق', n: 1, v: x => K.pct1(x.ach) }, { h: 'الوزن', n: 1, v: x => x.w + '%' }, { h: 'المساهمة', n: 1, v: x => x.v === null ? '—' : (Math.round(x.contrib * 10) / 10).toLocaleString('en-US') }, { h: 'التقييم', v: x => `<span class="chip ${x.r.c}">${x.r.l}</span>` }], Kc.list)}</div>`,
    '', m => { $$('[data-k]', m).forEach(b => b.onclick = () => K.detail(b.dataset.k, Kc)); });
}

K.allDlg = allDlg;
/* الرسمان يُستخدمان في لوحة القيادة المختصرة (ic-home.js) */
window.ICD = { donut, barsVsBudget, PAL, OTHER };

/* ملخص تنفيذي PDF للوحة */
function pdf() {
  const y = S.year, per = P.getPer(), d = data(y, per), Kc = K.compute(y, per), o = Kc.overall;
  const kv = (l, v) => `<div class="k"><span>${esc(l)}</span><b>${v}</b></div>`;
  const body = `<div class="kgrid">${kv('الأداء العام', pctS(o.v) + ` <small>(تغطية ${Math.round(o.coverage)}%)</small>`)}${kv('الميزانية المعتمدة', fmt0(d.A) + ' ريال')}${kv('المسدد', fmt0(d.paidS) + ' ريال')}${kv('الملتزم به', fmt0(d.comS) + ' ريال')}
      ${kv('المتاح', fmt0(d.A - d.used) + ' ريال')}${kv('الفعاليات المنفذة', `${d.done.length} من ${d.evs.length}`)}${kv('الاستحقاقات المنفذة', `${d.entDone.length} من ${d.ents.length}`)}${kv('المتأخرة', d.late.length)}</div>
    <h3>مؤشرات الأداء</h3><table><thead><tr><th>المؤشر</th><th>الفعلي</th><th>المستهدف</th><th>التحقيق</th><th>الوزن</th><th>التقييم</th></tr></thead><tbody>
      ${Kc.list.map(x => `<tr><td>${esc(x.n)}</td><td class="n">${K.pct1(x.v)}</td><td class="n">${K.pct1(x.t)}</td><td class="n">${K.pct1(x.ach)}</td><td class="n">${x.w}%</td><td>${esc(x.r.l)}</td></tr>`).join('')}</tbody></table>`;
  P.printDoc({ title: `ملخص لوحة قيادة التواصل الداخلي ${y}`, sub: P.perLabel(y, per), body });
}
})();
