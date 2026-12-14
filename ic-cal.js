/* التقويم والمناسبات (مبسط): عرض شهري وسنوي فقط. المناسبة تذكير: اسم وتاريخ ونوع ووقت تذكير وملاحظة.
   الأنواع: وطنية ودينية، أيام عالمية، مناسبات الشركة (تُضاف هنا)، وأعياد الميلاد وسنوات الخدمة (من سجل الموظفين تلقائيًا).
   ما فيه حالات ولا تأخير ولا ميزانية ولا تكلفة، والمناسبة ما تنشئ أي ميزانية أو التزام أو مهمة.
   الحقول القديمة في سجلات الفعاليات (الميزانية والحضور والمهام...) تبقى محفوظة كما هي وما تنحذف. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, H = window.ICH;
if (!X || !I || !H) return;
const { S, D, PAGES, $, $$, esc, num, today, yOf, head, onAct, render, can, toast, openModal, closeModal, F, setF } = X;
const ico = H.oico, PG = 'ic-events', OCC = H.OCC, MON = I.MONTHS;
const DOW = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ADDABLE = ['nat', 'world', 'co'];
/* النوع القديم المكتوب (للتوافق مع باقي النظام اللي يقرأ type) */
const TYPE_OF = { nat: 'مناسبة وطنية', world: 'يوم عالمي', co: 'مناسبة مؤسسية' };
const REM = [['', 'بدون تذكير'], ['0', 'يوم المناسبة'], ['1', 'قبل يوم'], ['3', 'قبل 3 أيام'], ['7', 'قبل أسبوع'], ['14', 'قبل أسبوعين'], ['30', 'قبل شهر']];
const remL = o => { const n = o.remDays; return n === null ? '' : n === 0 ? 'يوم المناسبة' : n === 1 ? 'قبل يوم' : n === 2 ? 'قبل يومين' : n <= 10 ? `قبل ${n} أيام` : `قبل ${n} يومًا`; };
const pad = n => String(n).padStart(2, '0');
const hidden = () => new Set(String(F(PG, 'hide') || '').split(',').filter(Boolean));
const itemsIn = (a, b) => { const h = hidden(); return H.occasions(a, b).filter(o => !h.has(o.k)); };
const pill = (o, cls = '') => `<button type="button" class="oc-pill oc-${o.k} ${cls}" data-act="o" data-id="${esc(o.ev ? 'ev:' + o.ev : 'emp:' + o.emp)}" title="${esc(o.title)}">${ico(OCC[o.k][1])}<span>${esc(o.title)}</span>${o.remNow ? '<i class="oc-bell" aria-label="تذكير"></i>' : ''}</button>`;

function monthHtml(y) {
  const t = today();
  if (!S.calMonth || typeof S.calMonth !== 'string' || yOf(S.calMonth) !== y) S.calMonth = yOf(t) === y ? t.slice(0, 7) : `${y}-01`;
  const [cy, cm] = S.calMonth.split('-').map(Number), a = `${cy}-${pad(cm)}-01`, dim = new Date(cy, cm, 0).getDate(), b = `${cy}-${pad(cm)}-${pad(dim)}`;
  const its = itemsIn(a, b), start = new Date(cy, cm - 1, 1).getDay(), cells = [];
  for (let i = 0; i < start; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const ed = can('ic');
  return `<div class="oc-wrap"><section class="card oc-cal"><div class="oc-h"><div class="oc-nav"><button type="button" class="btn sm" data-act="mv" data-id="-1" aria-label="الشهر السابق">›</button><b>${esc(MON[cm - 1])} ${cy}</b><button type="button" class="btn sm" data-act="mv" data-id="1" aria-label="الشهر التالي">‹</button></div>
      <button type="button" class="btn sm" data-act="now">اليوم</button></div>
    <div class="oc-grid" role="grid">${DOW.map(d => `<div class="oc-dow" role="columnheader">${d}</div>`).join('')}${cells.map(d => {
      if (!d) return '<div class="oc-day out" aria-hidden="true"></div>';
      const ds = `${cy}-${pad(cm)}-${pad(d)}`, di = its.filter(o => o.date === ds);
      return `<div class="oc-day ${ds === t ? 'today' : ''} ${ds < t ? 'past' : ''}" role="gridcell"><div class="oc-dn"><span class="num">${d}</span>${ed ? `<button type="button" class="oc-add" data-act="add" data-id="${ds}" aria-label="إضافة مناسبة ${d} ${esc(MON[cm - 1])}">+</button>` : ''}</div>
        ${di.slice(0, 3).map(o => pill(o)).join('')}${di.length > 3 ? `<button type="button" class="oc-more" data-act="day" data-id="${ds}">+${di.length - 3}</button>` : ''}</div>`; }).join('')}</div></section>
    <aside class="card oc-side"><div class="card-h"><h3>مناسبات الشهر<small>${its.length}</small></h3></div>
      ${its.length ? `<ul class="hm-occ">${its.map(o => { const dd = H.days(t, o.date); return `<li class="${dd < 0 ? 'past' : ''}"><span class="num hm-od">${esc(o.date.slice(8))}<small>${esc(MON[Number(o.date.slice(5, 7)) - 1].slice(0, 3))}</small></span>
        <span class="hm-ot"><button type="button" class="lnk" data-act="o" data-id="${esc(o.ev ? 'ev:' + o.ev : 'emp:' + o.emp)}"><b>${esc(o.title)}</b></button>${H.occChip(o.k)}${o.remDays !== null ? `<span class="hint">تذكير ${esc(remL(o))}${o.remTime ? ' · ' + esc(o.remTime) : ''}</span>` : ''}</span>
        <span class="hm-ol">${dd === 0 ? '<span class="chip good">اليوم</span>' : dd > 0 ? `${o.remNow ? '<span class="chip warn">تذكير</span> ' : ''}<span class="chip mut">بعد <b class="num">${dd}</b></span>` : '<span class="hint">مضت</span>'}</span></li>`; }).join('')}</ul>` : '<div class="empty">ما فيه مناسبات هذا الشهر.</div>'}</aside></div>`;
}
function yearHtml(y) {
  const t = today(), its = itemsIn(`${y}-01-01`, `${y}-12-31`);
  return `<div class="oc-year">${MON.map((m, i) => { const mm = `${y}-${pad(i + 1)}`, mi = its.filter(o => o.date.startsWith(mm));
    return `<section class="card oc-ym ${mm === t.slice(0, 7) ? 'now' : ''}"><button type="button" class="oc-ymh" data-act="toM" data-id="${mm}"><b>${esc(m)}</b><span class="num hint">${mi.length || ''}</span></button>
      <div class="oc-yl">${mi.slice(0, 6).map(o => `<div class="oc-yi ${o.date < t ? 'past' : ''}"><span class="num">${o.date.slice(8)}</span>${pill(o, 'sm')}</div>`).join('')}${mi.length > 6 ? `<button type="button" class="oc-more" data-act="toM" data-id="${mm}">+${mi.length - 6} في الشهر</button>` : ''}${mi.length ? '' : '<span class="hint">—</span>'}</div></section>`; }).join('')}</div>`;
}

PAGES[PG] = {
  html() {
    const y = S.year, v = I.tabOf(PG, 'cal') === 'year' ? 'year' : 'cal', h = hidden(), ed = can('ic');
    const all = H.occasions(`${y}-01-01`, `${y}-12-31`);
    const legend = `<div class="oc-legend" role="group" aria-label="أنواع المناسبات">${Object.entries(OCC).map(([k, [l]]) => `<button type="button" class="oc-chip oc-${k} ${h.has(k) ? 'off' : ''}" data-act="tg" data-id="${k}" aria-pressed="${!h.has(k)}">${ico(OCC[k][1])}${esc(l)} <b class="num">${all.filter(o => o.k === k).length}</b></button>`).join('')}</div>`;
    const more = ed ? `<details class="fl-more"><summary class="btn">${X.ico('menu')}المزيد</summary><div class="fl-menu" role="menu"><button type="button" role="menuitem" data-act="copyY">${X.ico('cal')}تكرار مناسبات ${y} إلى ${y + 1}</button></div></details>` : '';
    return head(`التقويم والمناسبات ${y}`, 'المناسبات تذكير فقط: ما لها حالة ولا تأخير، وما تنشئ ميزانية أو التزام.', more + (ed ? `<button class="btn pri" data-act="add">${X.ico('plus')}مناسبة</button>` : '')) +
      `<div class="oc-bar"><div class="fl-tabs" role="tablist">${[['cal', 'شهري'], ['year', 'سنوي']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${v === k}" class="${v === k ? 'on' : ''}" data-act="view" data-id="${k}">${l}</button>`).join('')}</div>${legend}</div>` +
      (v === 'year' ? yearHtml(y) : monthHtml(y));
  },
  mount(root) {
    onAct(root, {
      view: id => { I.setTab(PG, id); render(); },
      tg: k => { const h = hidden(); h.has(k) ? h.delete(k) : h.add(k); setF(PG, 'hide', [...h].join(',')); render(); },
      mv: n => { const [a, b] = S.calMonth.split('-').map(Number), d = new Date(a, b - 1 + Number(n), 1); if (d.getFullYear() !== S.year) { S.year = d.getFullYear(); X.lsSet('vc-hr-year', S.year); } S.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); },
      now: () => { const t = today(); if (yOf(t) !== S.year) { S.year = yOf(t); X.lsSet('vc-hr-year', S.year); } S.calMonth = t.slice(0, 7); render(); },
      toM: mm => { S.calMonth = mm; I.setTab(PG, 'cal'); render(); },
      add: d => occForm({ date: d || (yOf(today()) === S.year ? today() : `${S.year}-01-01`) }),
      day: d => dayDlg(d),
      o: id => openOcc(id),
      copyY: () => copyDlg(S.year)
    });
    if (S._occNew) { S._occNew = false; if (can('ic')) occForm({ date: today() }); }
  }
};
function openOcc(id) {
  const [k, v] = String(id).split(':');
  if (k === 'ev') { const e = D.ic_events.find(x => x.id === v); if (e) occForm(e); return; }
  const e = D.ic_employees.find(x => x.id === v); if (!e) return;
  if (window.ICJ) window.ICJ.profile(e); else I.empForm(e);
}
function dayDlg(d) {
  const its = itemsIn(d, d);
  openModal(`مناسبات ${d}`, `<div class="oc-dl">${its.map(o => pill(o)).join('')}</div>`, '', m => { $$('[data-act="o"]', m).forEach(b => b.onclick = () => { closeModal(); openOcc(b.dataset.id); }); });
}

/* إضافة وتعديل مناسبة: الاسم والتاريخ والنوع والتذكير والملاحظة. باقي حقول السجل القديم تبقى كما هي */
function occForm(rec) {
  const isNew = !rec.id, k0 = isNew ? 'co' : H.occKind(rec);
  const v = { ...rec, id: rec.id || X.newId('ev'), occType: ADDABLE.includes(k0) ? k0 : 'co', remindDays: rec.remindDays === undefined || rec.remindDays === null ? (isNew ? '1' : '') : String(rec.remindDays), remindTime: rec.remindTime || '09:00', note: rec.note || '' };
  const linked = !isNew && I.eventCost(rec.id).length > 0;
  I.openForm({
    title: isNew ? 'مناسبة جديدة' : rec.name, value: v, readonly: !can('ic'),
    note: 'المناسبة تذكير فقط؛ ما تنشئ ميزانية أو التزام أو مهمة.',
    fields: [
      { k: 'name', l: 'اسم المناسبة', req: 1, full: 1 },
      { k: 'date', l: 'التاريخ', t: 'date', req: 1 },
      { k: 'occType', l: 'النوع', t: 'select', o: ADDABLE.map(x => [x, OCC[x][0]]) },
      { k: 'remindDays', l: 'التذكير', t: 'select', o: REM },
      { k: 'remindTime', l: 'وقت التذكير', t: 'time', show: x => x.remindDays !== '' },
      { k: 'note', l: 'ملاحظة', t: 'textarea', full: 1 }],
    onSave: x => {
      if (!/^\d{4}-\d\d-\d\d$/.test(x.date || '')) { toast('اختيار التاريخ', 'bad'); throw new Error('date'); }
      const keepType = !isNew && H.occKind(rec) === x.occType && rec.type;
      return I.save('ic_events', { ...rec, id: v.id, name: String(x.name || '').trim(), date: x.date, year: yOf(x.date), occType: x.occType, type: keepType ? rec.type : TYPE_OF[x.occType],
        remindDays: x.remindDays === '' ? '' : num(x.remindDays), remindTime: x.remindDays === '' ? '' : x.remindTime || '', note: x.note || '' }, x.name);
    },
    onDelete: isNew ? null : x => { if (linked) { toast('المناسبة مرتبطة بمصروفات، فما تنحذف. تعديلها بدال الحذف.', 'bad'); throw new Error('linked'); } return I.remove('ic_events', rec, rec.name).then(closeModal); }
  });
}

/* تكرار مناسبات السنة للسنة القادمة (الاسم والتاريخ والنوع والتذكير فقط) بدون تكرار الموجود */
function copyDlg(y) {
  const ny = y + 1, have = new Set(D.ic_events.filter(e => yOf(e.date) === ny).map(e => String(e.name).trim()));
  const src = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date));
  const shift = d => { const [, b, c] = d.split('-'); return b === '02' && c === '29' ? `${ny}-02-28` : `${ny}-${b}-${c}`; };
  openModal(`تكرار المناسبات إلى ${ny}`, `<p class="hint">تنسخ الاسم والنوع والتذكير بنفس اليوم والشهر. الموجود في ${ny} ما يتكرر. التواريخ الهجرية تتغير كل سنة، مراجعتها بعد النسخ.</p>
    ${src.length ? X.table([{ h: '<input type="checkbox" id="cpAll" checked aria-label="تحديد الكل">', v: e => `<input type="checkbox" class="cpC" value="${esc(e.id)}" ${have.has(String(e.name).trim()) ? 'disabled' : 'checked'} aria-label="${esc(e.name)}">` },
      { h: 'التاريخ الجديد', v: e => `<span class="num">${esc(shift(e.date))}</span>`, nw: 1 }, { h: 'المناسبة', v: e => `${esc(e.name)} ${H.occChip(H.occKind(e))}` },
      { h: '', v: e => have.has(String(e.name).trim()) ? '<span class="chip mut">موجودة</span>' : '' }], src) : '<div class="empty">ما فيه مناسبات.</div>'}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button>${src.length ? '<button class="btn pri" id="cpGo" type="button">نسخ المحدد</button>' : ''}</span>`, m => {
      const all = $('#cpAll', m); if (all) all.onchange = () => $$('.cpC:not(:disabled)', m).forEach(c => { c.checked = all.checked; });
      const go = $('#cpGo', m); if (!go) return;
      go.onclick = async () => {
        const ids = new Set($$('.cpC:checked', m).map(c => c.value)), sel = src.filter(e => ids.has(e.id));
        if (!sel.length) { toast('تحديد مناسبة واحدة على الأقل', 'bad'); return; }
        go.disabled = true;
        const ops = sel.map(e => { const k = H.occKind(e), d = shift(e.date); return { col: 'ic_events', data: JSON.parse(JSON.stringify({ id: X.newId('ev'), name: e.name, date: d, year: ny, occType: k, type: e.type || TYPE_OF[k] || '', remindDays: e.remindDays ?? '', remindTime: e.remindTime || '', note: e.note || '', copiedFrom: e.id, createdAt: X.nowISO(), createdBy: S.uid || '' })) }; });
        try { await I.writeMany(ops, 'جارٍ النسخ'); I.audit && I.audit('ic', 'التقويم', 'تكرار للسنة القادمة', `${sel.length} مناسبة إلى ${ny}`); closeModal(); toast(`نُسخت ${sel.length} مناسبة`, 'good'); }
        catch (err) { go.disabled = false; }
      };
    });
}

window.ICC = { occForm, monthHtml, yearHtml };
})();
