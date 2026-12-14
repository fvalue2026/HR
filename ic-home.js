/* لوحة القيادة المختصرة للتواصل الداخلي + ترتيب القائمة الجانبية.
   خمس صفوف: الأرقام الأساسية (المعتمد فقط)، يحتاج إجراء منك، مناسبات هذا الشهر، رسمان، ومؤشرات الأداء الأربعة.
   الأرقام كلها من ICF.fin (نفس حساب صفحة المصروفات)، فتتطابق بين اللوحة والمصروفات والميزانيات والتقارير.
   صفحة المؤشرات التفصيلية (#ic-kpi) واللوحة السابقة باقية للرجوع، وما تنحذف أي بيانات. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP, K = window.ICK, F = window.ICF;
if (!X || !I || !P || !K || !F) return;
const { S, D, PAGES, $, $$, esc, num, today, yOf, head, ico, onAct, render, can, toast, openModal, closeModal } = X;
const f2 = v => num(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const addD = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const days = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);

/* ---------- القائمة الجانبية: الترتيب والتسميات المعتمدة ---------- */
(() => {
  const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g) return;
  const by = k => g.items.find(i => i.k === k);
  const surv = by('ic-surveys') || g.items.find(i => i.external && /artifact/.test(i.href || ''));
  const def = [['ic-dashboard', 'لوحة القيادة', 'المؤشرات وما يحتاج إجراء'], ['ic-events', 'التقويم والمناسبات', 'الشهري والسنوي'],
    ['ic-employees', 'الموظفون والاستحقاقات', 'الميلاد والاستقرار وسنوات الخدمة'], ['ic-spend', 'المصروفات', 'تأكيد الوارد وأوامر الصرف'],
    ['ic-budget', 'إعداد واعتماد الميزانية', 'الإعداد والخطاب والاعتماد'], ['ic-plan', null], ['ic-request', null], ['ic-setup', 'الميزانيات والبنود', 'المعتمد والمستندات'], ['_surv'], ['ic-exec', null], ['ic-archive', null]];
  const items = def.map(([k, l, d]) => { const it = k === '_surv' ? surv : by(k); return it ? { ...it, ...(l ? { l } : {}), ...(d ? { d } : {}) } : null; }).filter(Boolean);
  const imp = by('ic-import');
  g.items.splice(0, g.items.length, ...items, { sep: 'أدوات البيانات' }, ...(imp ? [imp] : []));
  /* صفحات خارج القائمة تبقى بعناوينها (المؤشرات التفصيلية والعرض التفصيلي للمصروفات) */
  if (I.navSync) I.navSync([{ k: 'ic-kpi', l: 'مؤشرات الأداء', g: 'ic', gl: g.l }, { k: 'ic-spend-adv', l: 'المصروفات · العرض التفصيلي', g: 'ic', gl: g.l }]);
})();

/* ---------- أنواع المناسبات: لون وأيقونة لكل نوع (تُستخدم في التقويم كذلك) ---------- */
const OP = { flag: 'M5 21V4m0 0h11l-2 4 2 4H5', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3',
  bld: 'M4 21V5l8-2v18M12 9h8v12M3 21h18M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01', award: 'M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 13.9 7.5 21l4.5-2.5 4.5 2.5-1-7.1' };
const oico = k => OP[k] ? `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${OP[k]}"/></svg>` : ico(k);
const OCC = { nat: ['وطنية ودينية', 'flag'], world: ['أيام عالمية', 'globe'], co: ['مناسبات الشركة', 'bld'], bd: ['أعياد الميلاد', 'gift'], svc: ['سنوات الخدمة', 'award'] };
const occKind = e => { if (e.occType && OCC[e.occType]) return e.occType; const t = (e.type || '') + ' ' + (e.name || ''); if (/عالمي|دولي/.test(t)) return 'world'; return I.evKind(e) === 'nat' ? 'nat' : 'co'; };
const occChip = k => `<span class="oc-chip oc-${k}">${oico(OCC[k][1])}${esc(OCC[k][0])}</span>`;
/* المناسبات بين تاريخين: من التقويم ومن الموظفين (ميلاد وسنوات خدمة). تذكير فقط، ما لها حالة تأخير */
function occasions(a, b) {
  const out = [];
  for (const e of D.ic_events) if (e.date && e.date >= a && e.date <= b && e.status !== 'cancelled') out.push({ date: e.date, title: e.name, k: occKind(e), ev: e.id, ref: e });
  for (const yy of new Set([yOf(a), yOf(b)])) for (const x of I.annivs(yy)) if (x.date >= a && x.date <= b) out.push({ date: x.date, title: x.title, k: x.kind === 'birthday' ? 'bd' : 'svc', emp: x.emp.id, a: x });
  /* التذكير: للمناسبة المضافة حسب إعدادها، ولمناسبات الموظفين افتراضيًا (الميلاد قبل 7 أيام، والخدمة قبل 14 يومًا) */
  for (const o of out) { const r = o.ref ? o.ref.remindDays : o.k === 'bd' ? 7 : 14;
    o.remDays = r === undefined || r === null || r === '' ? null : num(r); o.remTime = o.ref ? o.ref.remindTime || '' : '';
    o.remOn = o.remDays === null ? null : addD(o.date, -o.remDays); o.remNow = !!o.remOn && today() >= o.remOn && today() <= o.date; }
  return out.sort((p, q) => p.date.localeCompare(q.date) || p.title.localeCompare(q.title, 'ar'));
}

/* ---------- يحتاج إجراء منك ---------- */
function todo(y) {
  const t = today(), pend = F.active() ? F.pendList(y) : [], pk = new Set(pend.map(e => e.src + ':' + e.id));
  const ords = D.ic_requests.filter(r => r.status === 'awaiting_payment' && !r.poId && !r.custId && !r.procId && yOf(r.date || `${y}`) === y && !I.spClosed('ic', r.id));
  const ents = I.annivs(y).filter(a => I.ENT_K[a.kind] && a.date <= addD(t, 14) && !I.entPaid(a, y) && !I.entPending(a, y));
  const rec = ((I.M().icf || {}).rec || []);
  const need = P.spRows(y).filter(r => r.need && !pk.has(r.key));
  return [
    { k: 'in', n: pend.length, amt: pend.reduce((s, e) => s + e.amount, 0), l: 'وارد بانتظار تأكيد الاحتساب', s: 'مسدد من المشتريات أو العهدة', icon: 'bell' },
    { k: 'ord', n: ords.length, amt: ords.reduce((s, r) => s + num(r.amount), 0), l: 'أوامر صرف بانتظار السداد', s: 'معتمدة ومحجوزة على البند', icon: 'clock' },
    { k: 'ent', n: ents.length, amt: null, l: 'استحقاقات تحتاج تنفيذ', s: 'حان موعدها أو خلال 14 يومًا', icon: 'gift' },
    { k: 'rev', n: need.length + rec.length, amt: null, l: 'مصروفات تحتاج مراجعة أو ربط', s: rec.length ? `${rec.length} تنبيه تسوية` : 'بدون بند أو غير مربوطة', icon: 'alert' }
  ].filter(x => x.n > 0);
}

/* ---------- الصفحة ---------- */
const ring = (v, o) => K.ring(v === null || v === undefined ? null : Math.max(0, Math.min(100, v)), o);
PAGES['ic-dashboard'] = {
  html() {
    K.load();
    const y = S.year, per = P.getPer(), fn = F.fin(y), t = today(), preS = F.pre ? F.pre(y).s : 0;
    const ids = new Set(fn.ids || []);
    /* الأرقام الأساسية: الميزانية المعتمدة فقط */
    const cons = fn.cons;
    const row1 = `<section class="hm-r1" aria-label="الأرقام الأساسية">
      <a class="hm-c" href="#ic-setup"><span class="hm-l">${ico('wallet')}الميزانية المعتمدة</span><b class="num">${f2(fn.A)}</b><small>${fn.appr && fn.appr.length ? esc(fn.appr.map(b => b.label).join('، ')) : 'لا توجد ميزانية معتمدة لهذه السنة'}</small></a>
      <button type="button" class="hm-c" data-act="sp" data-id="ok"><span class="hm-l">${ico('check')}المصروفات المسددة المؤكدة</span><b class="num good">${f2(fn.spent)}</b><small>ريال · بعد التأكيد فقط${preS > 0.005 ? ` · السابقة للاعتماد ${f2(preS)} (مستقلة)` : ''}</small></button>
      <div class="hm-c hm-hero"><span class="hm-l">${ico('coin')}الرصيد المتاح</span><b class="num">${f2(fn.avail)}</b>
        <small>الالتزامات المحجوزة <b class="num">${f2(fn.com)}</b> ريال</small>
        <details class="hm-how"><summary>طريقة الحساب</summary><p>المتاح = المعتمد − المسدد المؤكد − أوامر الصرف المعتمدة غير المسددة. الوارد بانتظار التأكيد (${f2(fn.pendS)} ريال) ما يُخصم إلا بعد تأكيده.${preS > 0.005 ? ` والمصروفات السابقة للاعتماد (${f2(preS)} ريال) رقم مستقل ما يُخصم من المعتمد.` : ''}</p></details></div>
      <a class="hm-c hm-ring" href="#ic-setup"><span class="hm-l">${ico('pie')}نسبة الاستهلاك</span>${cons === null ? '<p class="hint">تظهر بعد اعتماد الميزانية</p>' : ring(cons, { size: 104, stroke: 11, sub: 'من المعتمد', color: cons > 100 ? '#B42318' : 'var(--brand)' })}<small>${cons === null ? '' : 'المسدد + الالتزامات ÷ المعتمد'}</small></a>
    </section>`;

    /* يحتاج إجراء منك */
    const td = todo(y);
    const row2 = `<section class="card hm-sec"><div class="card-h"><h3>يحتاج إجراء منك</h3></div><div class="pad">${td.length ? `<div class="hm-todo">${td.map(x => `<button type="button" class="hm-t ${x.k}" data-act="todo" data-id="${x.k}"><span class="hm-ti">${ico(x.icon)}</span><span class="hm-tx"><b>${esc(x.l)}</b><small>${esc(x.s)}</small></span><span class="hm-tn"><b class="num">${x.n}</b>${x.amt !== null ? `<small class="num">${f2(x.amt)}</small>` : ''}</span></button>`).join('')}</div>`
      : `<p class="hm-ok">${ico('check')}ما فيه شي يحتاج إجراء الحين.</p>`}</div></section>`;

    /* مناسبات هذا الشهر */
    const mo = (yOf(t) === y ? t : `${y}-${t.slice(5)}`).slice(0, 7), a = mo + '-01', b = addD(addD(a, 32).slice(0, 7) + '-01', -1);
    const occ = occasions(a, b);
    const row3 = `<section class="card hm-sec"><div class="card-h"><h3>مناسبات ${esc(I.MONTHS[Number(mo.slice(5)) - 1])} ${y}<small>${occ.length} مناسبة</small></h3><a class="more" href="#ic-events">التقويم ‹</a></div>
      ${occ.length ? `<ul class="hm-occ">${occ.slice(0, 12).map(o => { const d = days(t, o.date); return `<li class="${d < 0 ? 'past' : ''}"><span class="num hm-od">${esc(o.date.slice(8))}<small>${esc(I.MONTHS[Number(o.date.slice(5, 7)) - 1].slice(0, 3))}</small></span>
        <span class="hm-ot"><b>${esc(o.title)}</b>${occChip(o.k)}</span><span class="hm-ol">${o.remNow && d > 0 ? `<span class="chip warn">${ico('bell')}تذكير</span> ` : ''}${d === 0 ? '<span class="chip good">اليوم</span>' : d > 0 ? `<span class="chip mut">بعد <b class="num">${d}</b> يوم</span>` : '<span class="hint">مضت</span>'}</span>
        <button type="button" class="btn sm" data-act="cal" data-id="${esc(o.date)}" aria-label="فتح في التقويم">${ico('cal')}</button></li>`; }).join('')}</ul>${occ.length > 12 ? `<p class="hint pad">و${occ.length - 12} مناسبة أخرى في التقويم.</p>` : ''}` : '<div class="empty">ما فيه مناسبات هذا الشهر.</div>'}</section>`;

    /* الرسمان: البنود والشهور (الميزانيات المعتمدة فقط، للفترة المختارة) */
    const rows = P.spRows(y).filter(r => r.counted && ids.has(r.budgetId) && P.inPer(r.date, y, per));
    const paid = rows.filter(r => r.paid), com = rows.filter(r => !r.paid);
    const g = {}; for (const r of rows) { const id = r.lineId || '_nl'; g[id] = (g[id] || 0) + r.amount; }
    const lst = Object.entries(g).sort((p, q) => q[1] - p[1]).map(([id, v]) => ({ id, v, l: id === '_nl' ? 'بدون بند' : I.lineName(id) || 'بند' }));
    const PAL = (window.ICD && ICD.PAL) || ['#442182'], top = lst.slice(0, 6).map((p, i) => ({ ...p, c: PAL[i % PAL.length] })), rest = lst.slice(6);
    if (rest.length) top.push({ id: '', l: `أخرى (${rest.length})`, v: rest.reduce((s, p) => s + p.v, 0), c: (window.ICD && ICD.OTHER) || '#B9B4C6' });
    const [pa, pb] = P.perRange(y, per), sum = rs => rs.reduce((s, r) => s + r.amount, 0);
    const charts = window.ICD ? `<div class="hm-charts">
        <section class="card"><div class="card-h"><h3>حسب البند<small>النقر على البند لعرض حركاته</small></h3></div><div class="pad">${ICD.donut(top, sum(rows))}</div></section>
        <section class="card"><div class="card-h"><h3>المصروفات الشهرية<small>النقر على الشهر لعرضه</small></h3></div><div class="pad">${ICD.barsVsBudget({ a: pa, b: pb, paid, com, A: fn.A })}</div></section></div>` : '';

    /* مؤشرات الأداء الأربعة */
    const Kc = K.compute(y, per), by = Kc.by;
    const kp = (k, lbl, sub) => { const x = by[k] || {}, v = x.v === undefined ? null : x.v, tg = x.t;
      return `<button type="button" class="hm-k" data-act="kpi" data-id="${k}">${ring(v, { size: 86, stroke: 9, sub: v === null ? '' : 'الفعلي', color: v === null ? 'var(--muted)' : x.ach >= 100 ? '#18794E' : x.ach >= 80 ? 'var(--brand)' : '#9A5B00' })}
        <span class="hm-kx"><b>${esc(lbl)}</b>${v === null ? '<span class="chip mut">بانتظار البيانات</span>' : `<span class="chip ${x.r.c}">${esc(x.r.l)}</span>`}
        <span class="hm-kb" aria-hidden="true"><i style="width:${v === null ? 0 : Math.max(0, Math.min(100, x.ach)).toFixed(1)}%"></i></span>
        <small>المستهدف <b class="num">${tg}%</b>${sub ? ' · ' + sub : ''}</small></span></button>`; };
    const row5 = `<section class="card hm-sec"><div class="card-h"><h3>مؤشرات الأداء ${y}<small>الاستهلاك المنخفض مو ضعف؛ الالتزام يقيس عدم التجاوز فقط</small></h3>${can('ic') ? `<button type="button" class="btn sm" data-act="tg">${ico('edit')}المستهدفات</button>` : ''}</div>
      <div class="pad hm-kpis">${kp('budget', 'الالتزام بالميزانية', '')}${kp('ent', 'الاستحقاقات في موعدها', by.ent && by.ent.den ? `${by.ent.num} من ${by.ent.den}` : '')}${kp('sat', 'رضا الموظفين', '')}${kp('resp', 'الاستجابة للاستبيانات', '')}</div></section>`;

    /* آخر 5 عمليات صرف مؤكدة */
    const last = P.spRows(y).filter(r => r.counted && r.paid).sort((p, q) => String(q.date).localeCompare(String(p.date))).slice(0, 5);
    const row6 = `<section class="card hm-sec"><div class="card-h"><h3>آخر عمليات الصرف</h3><button type="button" class="more lnk" data-act="sp" data-id="ok">الكل ‹</button></div>
      ${X.table([{ h: 'التاريخ', v: r => `<span class="num">${esc(r.date || '—')}</span>`, nw: 1 }, { h: 'البيان', v: r => `<b>${esc(r.title)}</b><div class="hint">${esc(I.lineName(r.lineId) || 'بدون بند')}</div>` }, { h: 'المبلغ', n: 1, v: r => f2(r.amount) }], last, { empty: 'لا توجد عمليات صرف مؤكدة' })}</section>`;

    const qa = `<details class="fl-more hm-qa"><summary class="btn pri">${ico('plus')}إجراء سريع</summary><div class="fl-menu" role="menu">
      ${can('ic') ? `<button type="button" role="menuitem" data-act="qa" data-id="ord">${ico('wallet')}أمر صرف مباشر</button><button type="button" role="menuitem" data-act="qa" data-id="in">${ico('bell')}تأكيد الوارد</button><button type="button" role="menuitem" data-act="qa" data-id="occ">${ico('cal')}مناسبة جديدة</button><button type="button" role="menuitem" data-act="qa" data-id="emp">${ico('users')}موظف جديد</button>` : ''}
      <button type="button" role="menuitem" data-act="qa" data-id="rep">${ico('doc')}التقرير التنفيذي</button><button type="button" role="menuitem" data-act="qa" data-id="kpi">${ico('target')}تفاصيل المؤشرات</button></div></details>`;
    return head(`لوحة القيادة ${y}`, `${esc(P.perLabel(y, per))} · الأرقام من الميزانية المعتمدة والمصروفات المؤكدة فقط`, P.perSel(per, 'f_icd_per') + qa) + row1 + row2 + row3 + charts + row5 + row6;
  },
  mount(root) {
    const y = S.year;
    const ps = $('[data-per]', root); if (ps) ps.addEventListener('change', () => { P.setPer(ps.value); render(); });
    const tab = (pg, id) => { I.setTab(pg, id); X.setF(pg, 'tab', id); };
    onAct(root, {
      todo: k => { if (k === 'in' || k === 'ord') { tab('ic-spend', k); location.hash = 'ic-spend'; }
        else if (k === 'ent') { const a = I.annivs(y).find(x => I.ENT_K[x.kind] && !I.entPaid(x, y) && !I.entPending(x, y) && x.date <= addD(today(), 14)); I.setTab('ic-employees', a ? (a.kind === 'y5' || a.kind === 'y10' ? 'svc' : a.kind) : 'birthday'); X.setF('ic-employees', 'est', ''); location.hash = 'ic-employees'; }
        else { tab('ic-spend', 'in'); location.hash = 'ic-spend'; } },
      sp: id => { tab('ic-spend', id); location.hash = 'ic-spend'; },
      cal: d => { S.calMonth = String(d).slice(0, 7); I.setTab('ic-events', 'cal'); location.hash = 'ic-events'; },
      ln: id => { if (id && id !== '_nl') I.spendGo({ ln: id }); },
      mon: m => { P.setPer('M' + String(m).padStart(2, '0')); render(); },
      kpi: k => K.detail(k, K.compute(y, P.getPer())),
      tg: () => targets(y),
      qa: id => { root.querySelectorAll('details.hm-qa').forEach(d => { d.open = false; });
        if (id === 'ord') F.orderForm();
        else if (id === 'in') { tab('ic-spend', 'in'); location.hash = 'ic-spend'; }
        else if (id === 'occ') { I.setTab('ic-events', 'cal'); S._occNew = true; location.hash = 'ic-events'; }
        else if (id === 'emp') I.empForm({});
        else if (id === 'rep') location.hash = 'ic-exec';
        else if (id === 'kpi') location.hash = 'ic-kpi'; }
    });
  }
};

/* تعديل مستهدفات المؤشرات الأربعة لسنة (الأوزان السابقة تبقى كما هي) */
function targets(y) {
  if (!can('ic')) return;
  const C = K.cfg(y), L = { budget: 'الالتزام بالميزانية', ent: 'الاستحقاقات في موعدها', sat: 'رضا الموظفين', resp: 'الاستجابة للاستبيانات' };
  openModal(`مستهدفات ${y}`, `<p class="hint">لكل سنة مستهدفاتها. التعديل ما يغير أي بيانات.</p><div class="form">${Object.entries(L).map(([k, l]) => { const c = C.find(x => x.k === k) || {}; return `<label class="f"><span>${esc(l)} %</span><input class="inp num" type="number" min="0" max="100" step="1" id="tg_${k}" value="${esc(c.t)}"></label>`; }).join('')}</div>`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="tgS" type="button">حفظ</button></span>`, m => {
      $('#tgS', m).onclick = async () => {
        const cur = { ...((S.icKpiCfg || {})[y] || {}) };
        for (const k of Object.keys(L)) { const v = num($('#tg_' + k, m).value); if (v < 0 || v > 100) { toast('المستهدف بين 0 و100', 'bad'); return; } const c = C.find(x => x.k === k) || {}; cur[k] = { t: v, w: cur[k] && cur[k].w !== undefined ? cur[k].w : c.w }; }
        for (const c of C) if (!cur[c.k]) cur[c.k] = { t: c.t, w: c.w };
        try { const years = { ...(S.icKpiCfg || {}), [y]: cur }; await S.db.doc('hrConfig/icKpi').set(JSON.parse(JSON.stringify({ years }))); S.icKpiCfg = years;
          I.audit && I.audit('ic', 'مؤشرات الأداء', 'تعديل', `المستهدفات ${y}`); closeModal(); toast('حُفظت المستهدفات', 'good'); render(); }
        catch (e) { toast('تعذّر الحفظ', 'bad'); }
      };
    });
}

window.ICH = { occasions, occKind, OCC, occChip, oico, todo, addD, days };
})();
