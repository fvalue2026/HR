/* =====================================================================
   التواصل الداخلي (احترافي) — وحدة إضافية فوق hr-app.js تستخدم window.HRX
   المرحلة 1: المصروفات — تبويبات المتابعة، والإقفال المالي وإعادة الفتح، والمصروفات التاريخية،
   وتحتاج معالجة (تعريف موحد)، وكشف التكرار، وجدول بأعمدة قابلة للتخصيص، وتصدير Excel وPDF.
   الحفظ: ic_archive بنوع spmeta (حالة الحركة) وclosure (سجل الإقفال). لا تتغير المبالغ ولا التواريخ ولا الربط.
   ===================================================================== */
(function () {
'use strict';
const X = window.HRX; if (!X || !X.ic) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, nowISO, newId, dateAr, yOf, head, stat, ico, openModal, closeModal, confirmBox, toast, onAct, F, setF, lsGet, lsSet, can } = X;
const I = X.ic;
const render = () => X.render();

/* ---------- أيقونات إضافية بنفس أسلوب النظام ---------- */
const P2 = {
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 7.5-2',
  cols: 'M4 4h16v16H4zM9.5 4v16M14.5 4v16',
  hist: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  sort: 'M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4',
  clip: 'M21 11.5 12.5 20a5 5 0 0 1-7-7l9-9a3.3 3.3 0 0 1 4.7 4.7l-9 9a1.7 1.7 0 0 1-2.4-2.4l8.3-8.3',
  printer: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
};
const ic2 = (k, cls = '') => P2[k] ? `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P2[k]}"/></svg>` : ico(k, cls);

/* ---------- الفترة: السنة كاملة أو نصف أو ربع أو شهر (تُستخدم في كل صفحات التواصل) ---------- */
const PER = [['', 'السنة كاملة'], ['H1', 'النصف الأول'], ['H2', 'النصف الثاني'], ['Q1', 'الربع الأول'], ['Q2', 'الربع الثاني'], ['Q3', 'الربع الثالث'], ['Q4', 'الربع الرابع'],
  ...I.MONTHS.map((m, i) => ['M' + String(i + 1).padStart(2, '0'), m])];
const pad2 = n => String(n).padStart(2, '0');
const lastDay = (y, m) => new Date(y, m, 0).getDate();
function perRange(y, p) {
  /* فترة مخصصة للتقارير: R<من>~<إلى> داخل نفس السنة (ما تظهر في فلتر الصفحات) */
  const c = /^R(\d{4}-\d\d-\d\d)~(\d{4}-\d\d-\d\d)$/.exec(p || '');
  if (c) { const lo = `${y}-01-01`, hi = `${y}-12-31`, a0 = c[1] < lo ? lo : c[1] > hi ? hi : c[1], b0 = c[2] > hi ? hi : c[2] < a0 ? a0 : c[2]; return [a0, b0]; }
  let a = 1, b = 12;
  if (/^H[12]$/.test(p)) { a = p === 'H1' ? 1 : 7; b = a + 5; }
  else if (/^Q[1-4]$/.test(p)) { a = (Number(p[1]) - 1) * 3 + 1; b = a + 2; }
  else if (/^M\d\d$/.test(p)) { a = b = Number(p.slice(1)); }
  return [`${y}-${pad2(a)}-01`, `${y}-${pad2(b)}-${pad2(lastDay(y, b))}`];
}
const perLabel = (y, p) => /^R/.test(p || '') ? (([a, b]) => `الفترة من ${a} إلى ${b}`)(perRange(y, p)) : p ? `${(PER.find(x => x[0] === p) || [, p])[1]} ${y}` : `سنة ${y}`;
const getPer = () => { const p = S.icPer ?? lsGet('vc-ic-per', ''); return PER.some(x => x[0] === p) ? p : ''; };
const setPer = p => { S.icPer = p; lsSet('vc-ic-per', p); };
const perSel = (per, id = 'f_ic_per') => `<select class="inp" data-per="1" id="${id}" aria-label="الفترة">${PER.map(([a, b]) => `<option value="${a}" ${a === per ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
const inPer = (d, y, p) => { if (!p) return true; if (!d) return false; const [a, b] = perRange(y, p); return d >= a && d <= b; };

/* ---------- صفوف المصروفات: نفس spendRows (كل مبلغ مرة واحدة) + حالة الإقفال والتصنيف والمعالجة ---------- */
const lineRe = /فعاليات|مناسبات|احتفال/;
const normT = s => I.empNorm(String(s || '').toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, '');
const APPR = { draft: ['mut', 'بانتظار الاعتماد'], approved: ['good', 'معتمد'], awaiting_payment: ['good', 'معتمد'], paid: ['good', 'معتمد'], rejected: ['bad', 'مرفوض'] };
function spRows(y) {
  const sm = I.spMetaMap(), E = I.M(), ent = {}, icById = {}, prById = E.prById || {};
  for (const e of E.entries) ent[e.src + ':' + e.id] = e;
  for (const r of D.ic_requests) icById[r.id] = r;
  const bud = Object.fromEntries(D.ic_budgets.map(b => [b.id, b]));
  return I.spendRows(y).map(r => {
    const i = r.key.indexOf(':'), src = r.key.slice(0, i), id = r.key.slice(i + 1), m = sm[r.key] || null, e = ent[r.key], ic = src === 'ic' ? icById[id] : null, p = src === 'pr' ? prById[id] : null;
    const paid = r.counted && r.st === 'paid';
    const links = ic ? String(ic.links || '').split(/\s*\n\s*/).filter(x => /^https?:\/\//i.test(x)) : [];
    const no = ic ? ic.number || '' : (src === 'po' || src === 'ppr') ? String(r.title).split(' · ')[0] : p ? p.number || '' : src === 'cust' ? 'عهدة' : '';
    const pay = ic ? (I.PAY_M[ic.payMethod] || (ic.custId ? 'عهدة' : ic.poId ? 'أمر شراء' : '')) : src === 'cust' ? 'عهدة' : src === 'po' ? 'أمر شراء' : 'طلب شراء';
    const appr = src === 'ppr' ? ['warn', 'معتمد · بانتظار أمر الشراء'] : ic ? (APPR[ic.status] || ['mut', ic.status]) : p && !r.counted ? (['rejected', 'cancelled'].includes(p.status) ? ['bad', 'مرفوض'] : ['mut', 'بانتظار الاعتماد']) : ['good', src === 'cust' ? 'معتمد (عهدة)' : src === 'po' ? 'معتمد (أمر شراء)' : 'معتمد'];
    return Object.assign(r, { src, id, meta: m, closed: !!(m && m.closed), hist: !!(m && m.hist), paid, links, no, pay, appr,
      vendor: r.vendor || (src === 'po' ? r.who : ''), invRaw: ic ? ic.invoiceNo || '' : e ? e.invoice || '' : p ? p.invoiceNo || '' : '',
      bud: bud[r.budgetId] || null, evN: r.eventId ? I.evName(r.eventId) : '' });
  });
}
/* احتمال التكرار: نفس المبلغ مع (نفس رقم الفاتورة) أو (نفس المورد وخلال 3 أيام) أو (نفس البيان ونفس اليوم). «ليس تكرارًا» يُحفظ في الحركة */
function dupMap(rows) {
  const out = {}, g = {};
  for (const r of rows) if (r.counted && r.amount > 0) (g[Math.round(r.amount * 100)] ||= []).push(r);
  for (const rs of Object.values(g)) {
    if (rs.length < 2) continue;
    for (let a = 0; a < rs.length; a++) for (let b = a + 1; b < rs.length; b++) {
      const x = rs[a], z = rs[b], ia = I.invKey(x.invRaw), ib = I.invKey(z.invRaw);
      const near = x.date && z.date && Math.abs(I.daysBetween(x.date, z.date)) <= 3;
      const same = (ia && ia === ib) || (near && x.vendor && normT(x.vendor) === normT(z.vendor)) || (x.date && x.date === z.date && normT(x.title) && normT(x.title) === normT(z.title));
      if (!same) continue;
      const nd = k => ((rows.find(q => q.key === k) || {}).meta || {}).notDup || [];
      if (nd(x.key).includes(z.key) || nd(z.key).includes(x.key)) continue;
      (out[x.key] ||= []).push(z); (out[z.key] ||= []).push(x);
    }
  }
  return out;
}
/* تحتاج معالجة — تعريف موحد في كل الصفحات. ما يدخل فيها: المقفل والتاريخي والمرفوض */
const ISS = {
  nodate: ['بدون تاريخ', 'الحركة بدون تاريخ، فما تظهر في الشهور والفترات.'],
  yearout: ['تاريخ خارج سنة الميزانية', 'تاريخ الحركة في سنة غير سنة الميزانية المربوطة فيها، فتُحتسب على سنة الميزانية. مراجعة التاريخ أو الميزانية (ما يتغير شي تلقائيًا).'],
  noline: ['على ميزانية بدون بند', 'الحركة على ميزانية بدون بند، فما تظهر في استهلاك البنود.'],
  noemp: ['صرف فردي بدون موظف', 'البند خاص بالموظفين (ميلاد، تكريم…) والحركة بدون موظف.'],
  noev: ['صرف جماعي بدون فعالية', 'البند للفعاليات والمناسبات والحركة غير مربوطة بفعالية.'],
  dup: ['احتمال تكرار', 'نفس المبلغ مع نفس الفاتورة، أو نفس المورد خلال 3 أيام، أو نفس البيان في نفس اليوم.']
};
function issuesOf(r, y, dm) {
  if (r.closed || r.hist || r.st === 'rejected' || r.src === 'ppr') return [];
  const o = [];
  if (!r.date) o.push('nodate'); else if (r.budgetId && yOf(r.date) !== y) o.push('yearout');
  if (r.budgetId && !r.lineId) o.push('noline');
  if (r.lineId && I.isEmpLine(r.lineId) && !r.emp) o.push('noemp');
  if (r.lineId && lineRe.test(I.lineName(r.lineId)) && !r.eventId && !I.isEmpLine(r.lineId)) o.push('noev');
  if (dm[r.key]) o.push('dup');
  return o;
}
/* المرشحة للتصنيف التاريخي: محتسبة وغير مصنفة، وقبل اعتماد الميزانية (ميزانية «بدون اعتماد»، أو بدون ميزانية قبل أول اعتماد، أو تاريخها قبل بداية الميزانية المعتمدة) */
function histCands(rows, y) {
  const ap = D.ic_budgets.filter(b => Number(b.year) === y && (b.status === 'approved' || b.status === 'closed')), start = ap.map(b => b.start || `${y}-01-01`).sort()[0] || '';
  return rows.filter(r => r.counted && !r.hist && !r.closed && (
    (r.bud && r.bud.status === 'unknown') ||
    (!r.budgetId && start && r.date && r.date < start) ||
    (r.bud && (r.bud.status === 'approved' || r.bud.status === 'closed') && r.date && r.date < (r.bud.start || '')) ));
}
const histWhy = (r) => r.bud && r.bud.status === 'unknown' ? `ميزانية «${r.bud.label}» بدون اعتماد` : !r.budgetId ? 'بدون ميزانية وقبل أول اعتماد' : `قبل بداية «${r.bud.label}» (${r.bud.start})`;

/* ---------- التبويبات ---------- */
const TABS = [
  ['cur', 'المصروفات الحالية', r => !r.closed && !r.hist && r.st !== 'rejected'],
  ['appr', 'بانتظار الاعتماد', r => !r.closed && r.st === 'draft'],
  ['pay', 'بانتظار السداد', r => !r.closed && r.counted && !r.paid],
  ['paid', 'المسددة', r => !r.closed && !r.hist && r.paid],
  ['fix', 'تحتاج معالجة', r => r.iss.length > 0],
  ['closed', 'المقفلة', r => r.closed],
  ['hist', 'المصروفات السابقة', r => r.hist],
  ['all', 'جميع المصروفات', () => true]
];
const tabFn = k => (TABS.find(t => t[0] === k) || TABS[0])[2];

/* ---------- الأعمدة: إظهار وإخفاء وترتيب (تنحفظ في المتصفح) ---------- */
const chip = (c, t) => `<span class="chip ${c}">${esc(t)}</span>`;
const COLS = [
  { k: 'no', h: 'رقم العملية', x: r => r.no, v: r => r.no ? `<span class="num">${esc(r.no)}</span>` : '<span class="hint">—</span>', s: r => r.no },
  { k: 'date', h: 'التاريخ', nw: 1, x: r => r.date, v: r => r.date ? `<span class="num">${esc(r.date)}</span>` : chip('warn', 'بدون تاريخ'), s: r => r.date || '0' },
  { k: 'title', h: 'البيان', x: r => r.title, v: r => `<b>${esc(r.title)}</b> ${r.link || ''}`, s: r => r.title },
  { k: 'who', h: 'الموظف أو الفعالية', x: r => [r.emp, r.evN].filter(Boolean).join(' · '), v: r => [r.emp ? esc(r.emp) : '', r.evN ? `<span class="chip occ">${esc(r.evN)}</span>` : ''].filter(Boolean).join(' ') || '<span class="hint">—</span>', s: r => r.emp || r.evN },
  { k: 'vendor', h: 'المورد', x: r => r.vendor, v: r => r.vendor ? esc(r.vendor) : '<span class="hint">—</span>', s: r => r.vendor },
  { k: 'line', h: 'البند', x: r => r.budgetId ? I.lineName(r.lineId) + (r.sub ? ' › ' + r.sub : '') : 'خارج الميزانية', v: r => !r.budgetId ? chip('mut', 'خارج الميزانية') : r.lineId ? `${esc(I.lineName(r.lineId))}${r.sub ? ` <span class="hint">› ${esc(r.sub)}</span>` : ''}` : chip('warn', 'بدون بند'), s: r => I.lineName(r.lineId) },
  { k: 'budget', h: 'الميزانية', x: r => r.bud ? r.bud.label : '', v: r => r.bud ? `${esc(r.bud.label)} ${r.bud.status === 'unknown' ? chip('bad', 'بدون اعتماد') : ''}` : '<span class="hint">—</span>', s: r => r.bud ? r.bud.label : '' },
  { k: 'amount', h: 'المبلغ', n: 1, x: r => r.amount, v: r => r.noAmt ? '<span class="hint" title="طلب الشراء ما فيه أسعار؛ المبلغ ينحسب من أمر الشراء">يتحدد بأمر الشراء</span>' : r.counted ? `<b class="num">${fmt(r.amount)}</b>` : `<span class="hint num" title="غير محتسب">${fmt(r.amount)}</span>`, s: r => r.amount },
  { k: 'pay', h: 'طريقة الدفع', x: r => r.pay, v: r => r.pay ? esc(r.pay) : '<span class="hint">—</span>', s: r => r.pay },
  { k: 'appr', h: 'حالة الاعتماد', x: r => r.appr[1], v: r => chip(r.appr[0], r.appr[1]), s: r => r.appr[1] },
  { k: 'paid', h: 'حالة السداد', x: r => r.paid ? 'مسدد' : r.counted ? 'بانتظار السداد' : '—', v: r => r.paid ? chip('good', 'مسدد') : r.counted ? chip('warn', r.src === 'po' ? 'ملتزم به' : 'بانتظار السداد') : '<span class="hint">—</span>', s: r => r.paid ? 2 : r.counted ? 1 : 0 },
  { k: 'close', h: 'حالة الإقفال', x: r => r.closed ? 'مقفل' : r.hist ? 'تاريخي' : 'مفتوح', v: r => [r.closed ? `<span class="chip co" title="${esc(`أقفلها ${(r.meta.closedBy || '').split('@')[0]} في ${String(r.meta.closedAt || '').slice(0, 10)}`)}">${ic2('lock')} مقفل</span>` : '', r.hist ? `<span class="chip occ" title="مصروف تاريخي قبل اعتماد الميزانية">${ic2('hist')} تاريخي</span>` : '', !r.closed && !r.hist ? '<span class="hint">مفتوح</span>' : ''].join(' '), s: r => (r.closed ? 2 : 0) + (r.hist ? 1 : 0) },
  { k: 'att', h: 'المرفقات', x: r => r.links.length, v: r => r.links.length ? `<button class="btn sm" type="button" data-act="att" data-id="${esc(r.key)}" title="المرفقات">${ic2('clip')} <span class="num">${r.links.length}</span></button>` : '<span class="hint">—</span>', s: r => r.links.length },
  { k: 'iss', h: 'الملاحظة', x: r => r.iss.map(k => ISS[k][0]).join('، '), v: r => r.iss.map(k => `<span class="chip ${k === 'dup' ? 'bad' : 'warn'}" title="${esc(ISS[k][1])}">${esc(ISS[k][0])}</span>`).join(' ') || '<span class="hint">—</span>', s: r => r.iss.length },
  { k: 'act', h: 'الإجراءات', fixed: 1, v: r => rowActs(r) }
];
const COLDEF = { hidden: ['no', 'vendor', 'budget', 'pay', 'att'] };
const colCfg = () => { try { const c = JSON.parse(lsGet('vc-ic-spcols', '') || 'null'); if (c && Array.isArray(c.order)) return c; } catch (e) {} return { order: COLS.map(c => c.k), hidden: COLDEF.hidden }; };
const visCols = () => { const c = colCfg(), order = [...c.order.filter(k => COLS.some(x => x.k === k)), ...COLS.map(x => x.k).filter(k => !c.order.includes(k))];
  return order.map(k => COLS.find(x => x.k === k)).filter(x => x && (x.fixed || !(c.hidden || []).includes(x.k))); };

const isOwnerEd = () => S.isOwner && can('ic');
function rowActs(r) {
  const b = [];
  b.push(`<button class="btn sm" type="button" data-act="open" data-id="${esc(r.key)}" title="فتح">${ic2('eye')}</button>`);
  if (can('ic') && !r.closed && r.paid) b.push(`<button class="btn sm" type="button" data-act="close1" data-id="${esc(r.key)}" title="إقفال">${ic2('lock')}</button>`);
  if (r.closed && isOwnerEd()) b.push(`<button class="btn sm" type="button" data-act="reopen" data-id="${esc(r.key)}" title="إعادة فتح">${ic2('unlock')}</button>`);
  if (can('ic') && r.iss && r.iss.includes('dup')) b.push(`<button class="btn sm" type="button" data-act="dup" data-id="${esc(r.key)}" title="مراجعة التكرار">${ic2('copy')}</button>`);
  return `<span class="sp-acts">${b.join('')}</span>`;
}

/* ---------- جدول مع تحديد متعدد وفرز ---------- */
const SEL = () => S.spSel || (S.spSel = new Set());
function gridHtml(rows, cols, { limit = 200, total = true } = {}) {
  if (!rows.length) return '<div class="empty">لا توجد حركات في هذا التبويب</div>';
  const sel = SEL(), srt = S.spSort || {}, shown = rows.slice(0, limit), allOn = shown.every(r => sel.has(r.key));
  const th = c => c.fixed ? `<th>${esc(c.h)}</th>` : `<th class="${c.n ? 'n' : ''}"><button type="button" class="sp-sort ${srt.k === c.k ? 'on' : ''}" data-act="sort" data-id="${c.k}" aria-label="فرز حسب ${esc(c.h)}">${esc(c.h)}${srt.k === c.k ? (srt.d > 0 ? ' ▲' : ' ▼') : ''}</button></th>`;
  const tot = rows.filter(r => r.counted).reduce((a, r) => a + r.amount, 0);
  return `<div class="tw sp-grid"><table><thead><tr><th class="sp-ck"><input type="checkbox" data-act="selAll" aria-label="تحديد الكل" ${allOn ? 'checked' : ''}></th>${cols.map(th).join('')}</tr></thead><tbody>
    ${shown.map(r => `<tr class="click ${sel.has(r.key) ? 'sel' : ''} ${r.closed ? 'is-closed' : ''}" data-open="${esc(r.key)}" tabindex="0"><td class="sp-ck"><input type="checkbox" data-act="sel" data-id="${esc(r.key)}" aria-label="تحديد ${esc(r.title)}" ${sel.has(r.key) ? 'checked' : ''}></td>${cols.map(c => `<td class="${c.n ? 'n' : ''} ${c.nw ? 'nw' : ''}">${c.v(r)}</td>`).join('')}</tr>`).join('')}
    ${total ? `<tr class="tot"><td></td>${cols.map((c, i) => `<td class="${c.n ? 'n' : ''}">${c.k === 'amount' ? `<b class="num">${fmt(tot)}</b>` : i === 0 ? `الإجمالي المحتسب · ${rows.length} حركة` : ''}</td>`).join('')}</tr>` : ''}</tbody></table></div>
    ${rows.length > limit ? `<div class="pad" style="text-align:center"><button class="btn" type="button" data-act="more">عرض المزيد (${rows.length - limit} حركة)</button></div>` : ''}`;
}
function sortRows(rows) {
  const s = S.spSort; if (!s || !s.k) return rows;
  const c = COLS.find(x => x.k === s.k); if (!c || !c.s) return rows;
  return [...rows].sort((a, b) => { const x = c.s(a), z = c.s(b); return (typeof x === 'number' && typeof z === 'number' ? x - z : String(x ?? '').localeCompare(String(z ?? ''), 'ar')) * s.d; });
}

/* ---------- تجهيز بيانات الصفحة ---------- */
function spData() {
  const y = S.year, per = getPer(), all = spRows(y), dm = dupMap(all);
  for (const r of all) r.iss = issuesOf(r, y, dm);
  const inP = all.filter(r => inPer(r.date, y, per));
  return { y, per, all, dm, inP };
}
const sumC = rs => rs.filter(r => r.counted).reduce((a, r) => a + r.amount, 0);
const nC = rs => rs.filter(r => r.counted).length;

/* فلاتر الصفحة: فلتر «الملاحظة» يُهمل إذا ما بقي له حركات (مثلًا بعد معالجة التكرار) */
function spFilter(pg, inP) {
  const q = F(pg, 'q'), bf = F(pg, 'b'), ln = F(pg, 'ln'), em = F(pg, 'emp'), ty = F(pg, 'ty');
  let iss = F(pg, 'iss'); if (iss && !inP.some(r => r.iss.includes(iss))) { setF(pg, 'iss', ''); iss = ''; }
  return r => (!bf || (bf === '_out' ? !r.budgetId : r.budgetId === bf)) && (!ln || (ln === '_out' ? !r.budgetId : ln === '_need' ? r.iss.some(k => k === 'noline' || k === 'nodate') : r.lineId === ln))
    && (!em || r.empKey === em) && (!ty || r.type === ty) && (!iss || r.iss.includes(iss)) && X.match(q, r.title, r.who, r.inv, r.emp, r.sub, r.vendor, r.no, r.evN, r.invRaw);
}

PAGES['ic-spend'] = {
  html() {
    const pg = 'ic-spend', { y, per, all, inP } = spData();
    const tab = TABS.some(t => t[0] === F(pg, 'tab')) ? F(pg, 'tab') : 'cur';
    const flt = spFilter(pg, inP), q = F(pg, 'q'), bf = F(pg, 'b'), ln = F(pg, 'ln'), em = F(pg, 'emp'), ty = F(pg, 'ty'), iss = F(pg, 'iss'), grp = F(pg, 'grp');
    const base = inP.filter(flt), rows = sortRows(base.filter(tabFn(tab)));
    const cnt = t => base.filter(tabFn(t)).length;
    /* الملخص المالي للفترة (حسب الفلاتر، بدون التبويب) */
    const live = base.filter(r => r.st !== 'rejected'), paidS = sumC(live.filter(r => r.paid)), totS = sumC(live), fixR = base.filter(r => r.iss.length);
    const closedR = base.filter(r => r.closed), histR = base.filter(r => r.hist), draftR = base.filter(r => r.st === 'draft');
    const ic = I.icYear(y), cols = visCols(), sel = SEL();
    const selR = all.filter(r => sel.has(r.key));
    const empOpts = [...new Map(all.filter(r => r.empKey).map(r => [r.empKey, (I.empById(r.empKey) || {}).name || r.emp])).entries()].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'ar'));
    const fixHead = tab === 'fix' ? fixPanel(base, all, y) : tab === 'hist' ? `<div class="banner info">${ico('doc')}<span><b>مصروفات تاريخية – قبل اعتماد الميزانية.</b> تظهر ضمن إنفاق ${y} الفعلي، وما تُخصم من الميزانية المعتمدة، وما تظهر كتنبيه. تقرير مستقل لها من زري Excel وPDF بالأعلى.</span></div>` : '';
    let body;
    if (!grp) body = `<section class="card">${gridHtml(rows, cols, { limit: S.spLim || 200 })}</section>`;
    else {
      const key = r => grp === 'line' ? (r.lineId || (r.budgetId ? '_nl' : '_out')) : grp === 'ev' ? (r.eventId || '_none') : (String(r.date).slice(0, 7) || '_nd');
      const lab = k => grp === 'line' ? (k === '_nl' ? 'بدون بند' : k === '_out' ? 'خارج الميزانية' : I.lineName(k) || 'بند محذوف') : grp === 'ev' ? (k === '_none' ? 'بدون فعالية' : I.evName(k) || 'فعالية') : (k === '_nd' ? 'بدون تاريخ' : `${I.MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`);
      const g = {}; rows.forEach(r => (g[key(r)] ||= []).push(r));
      const keys = Object.keys(g).sort((a, b) => grp === 'month' ? b.localeCompare(a) : sumC(g[b]) - sumC(g[a]));
      const open = S.spOpen || (S.spOpen = new Set());
      body = keys.map(k => `<details class="card mt" data-g="${esc(grp + ':' + k)}" ${open.has(grp + ':' + k) ? 'open' : ''}><summary class="sp-sum"><b style="flex:1;min-width:160px">${esc(lab(k))}</b><span class="chip mut">${g[k].length} حركة</span>${g[k].some(r => r.iss.length) ? '<span class="chip warn">تحتاج معالجة</span>' : ''}<b class="num">${fmt(sumC(g[k]))} <small class="hint">ريال</small></b></summary>${gridHtml(g[k], cols, { limit: 500 })}</details>`).join('') || '<div class="card empty">لا توجد حركات في هذا التبويب</div>';
    }
    const tools = `${can('ic') ? `<button class="btn" type="button" data-act="closeDlg">${ic2('lock')}الإقفال المالي</button><button class="btn" type="button" data-act="histDlg">${ic2('hist')}المصروفات التاريخية</button>` : ''}
      <button class="btn" type="button" data-act="log">سجل الإقفالات</button><button class="btn" type="button" data-act="cols">${ic2('cols')}الأعمدة</button>
      <button class="btn" type="button" data-act="xl">${ico('download')}Excel</button><button class="btn" type="button" data-act="pdf">${ic2('printer')}PDF</button>${I.addBtn('ic', 'new', 'حركة صرف')}`;
    return head(`المصروفات ${y}`, `${perLabel(y, per)} · كل مبلغ يُحتسب مرة واحدة · الأرقام والتواريخ ما تتغير إلا من الحركة نفسها`, tools) +
      `<div class="grid g4f sp-kpis">${stat({ icon: 'wallet', val: fmt(totS), unit: 'ريال', lbl: 'إجمالي المحتسب', delta: `${nC(live)} حركة · الفعلي والملتزم به` })}
        ${stat({ icon: 'coin', val: fmt(paidS), unit: 'ريال', lbl: 'المسدد', delta: totS ? `${Math.round(paidS / totS * 100)}% من المحتسب` : '—' })}
        ${stat({ icon: 'clock', val: fmt(totS - paidS), unit: 'ريال', lbl: 'بانتظار السداد', delta: `${nC(live.filter(r => !r.paid))} حركة ملتزم بها`, tone: totS - paidS > 0 ? '' : '' })}
        ${stat({ icon: 'alert', val: String(fixR.length), unit: 'حركة', lbl: 'تحتاج معالجة', tone: fixR.length ? 'bad' : '', delta: fixR.length ? `بمبلغ ${fmt(sumC(fixR))} ريال` : 'لا يوجد' })}</div>
      <div class="sp-strip"><span>${ic2('lock')} مقفل <b class="num">${fmt(sumC(closedR))}</b> ريال (${closedR.length})</span><span>${ic2('hist')} تاريخي <b class="num">${fmt(sumC(histR))}</b> ريال (${histR.length})</span><span>${ico('doc')} بانتظار الاعتماد <b class="num">${fmt(draftR.reduce((a, r) => a + r.amount, 0))}</b> ريال (${draftR.length})</span></div>
      <div class="sp-tabs" role="tablist" aria-label="تبويبات المصروفات">${TABS.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''} ${k === 'fix' && cnt('fix') ? 'warn' : ''}" data-act="tab" data-id="${k}">${l}<span class="num">${cnt(k)}</span></button>`).join('')}</div>
      <div class="filters">${perSel(per)}
        ${X.search(pg, 'بحث: البيان، الموظف، المورد، الفاتورة، الرقم')}${X.sel(pg, 'b', [...ic.budgets.map(b => [b.id, b.label]), ['_out', 'خارج الميزانية']], 'كل الميزانيات')}
        ${X.sel(pg, 'ln', [['_need', 'تحتاج ربط (بدون بند أو تاريخ)'], ['_out', 'خارج الميزانية'], ...ic.lines.filter(l => !bf || l.budgetId === bf).map(l => [l.id, l.name + (ic.budgets.length > 1 && !bf ? ' — ' + I.budName(l.budgetId) : '')])], 'كل البنود')}
        ${X.sel(pg, 'emp', empOpts, 'كل الموظفين')}${X.sel(pg, 'ty', Object.entries(I.SP_TYPES), 'كل الأنواع')}
        ${X.sel(pg, 'grp', [['line', 'تجميع حسب البند'], ['ev', 'تجميع حسب الفعالية'], ['month', 'تجميع حسب الشهر']], 'بدون تجميع')}
        ${[q, bf, ln, em, ty, iss, grp].some(Boolean) ? '<button class="btn sm" type="button" data-act="clr">مسح الفلاتر</button>' : ''}</div>
      ${selR.length ? `<div class="sp-bulk" role="region" aria-label="الحركات المحددة"><b>${selR.length} محددة · <span class="num">${fmt(sumC(selR))}</span> ريال</b>
        ${can('ic') ? `<button class="btn sm" type="button" data-act="closeSel">${ic2('lock')}إقفال المحدد</button><button class="btn sm" type="button" data-act="histSel">${ic2('hist')}تصنيف تاريخي</button>` : ''}
        ${isOwnerEd() && selR.some(r => r.closed) ? `<button class="btn sm" type="button" data-act="reopenSel">${ic2('unlock')}إعادة فتح</button>` : ''}
        <button class="btn sm" type="button" data-act="xlSel">${ico('download')}Excel</button><button class="btn sm" type="button" data-act="pdfSel">${ic2('printer')}PDF</button><button class="btn sm" type="button" data-act="selNone">إلغاء التحديد</button></div>` : ''}
      ${fixHead}${body}`;
  },
  mount(root) {
    const pg = 'ic-spend';
    X.bindFilters(root, pg);
    const ps = $('[data-per]', root); if (ps) ps.addEventListener('change', () => { setPer(ps.value); S.spLim = 200; render(); });
    $$('details[data-g]', root).forEach(d => d.addEventListener('toggle', () => { const o = S.spOpen || (S.spOpen = new Set()); if (d.open) o.add(d.dataset.g); else o.delete(d.dataset.g); }));
    const rowsNow = () => { const d = spData(); return d.all; };
    const byKey = k => rowsNow().find(r => r.key === k);
    const openKey = id => { const i = id.indexOf(':'), k = id.slice(0, i), x = id.slice(i + 1); if (k === 'ic') I.icReqForm(D.ic_requests.find(r => r.id === x)); else if (k === 'pr') I.prView(x); else if (k === 'po') I.poView(x); else if (k === 'ppr') { const X = window.DASH, p = X && X.D && X.D.prs.find(q => q.id === x); if (p) location.href = PROC.prLink(p.id); } else if (k === 'cust') I.custView(x); };
    const curRows = () => { const { inP } = spData(); return inP; };
    onAct(root, {
      tab: id => { setF(pg, 'tab', id); S.spLim = 200; render(); },
      sort: k => { const s = S.spSort || {}; S.spSort = { k, d: s.k === k ? -s.d || 1 : 1 }; render(); },
      sel: (id, el) => { const s = SEL(); if (el.checked) s.add(id); else s.delete(id); render(); },
      selAll: (_, el) => { const s = SEL(); $$('input[data-act="sel"]', root).forEach(c => { if (el.checked) s.add(c.dataset.id); else s.delete(c.dataset.id); }); render(); },
      selNone: () => { SEL().clear(); render(); },
      more: () => { S.spLim = (S.spLim || 200) + 300; render(); },
      clr: () => { const t = F(pg, 'tab'); S.f[pg] = { tab: t }; render(); },
      new: () => I.icReqForm({}),
      open: openKey,
      att: k => { const r = byKey(k); if (r) openModal('المرفقات', `<ul class="sp-links">${r.links.map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\//, '').slice(0, 70))}</a></li>`).join('')}</ul>`, '<span></span><span class="actions"><button class="btn" data-close>إغلاق</button></span>'); },
      close1: k => { const r = byKey(k); if (r) closeFlow({ scope: 'expense', rows: [r], label: `مصروف: ${r.title}` }); },
      closeSel: () => { const s = SEL(); closeFlow({ scope: 'selection', rows: rowsNow().filter(r => s.has(r.key)), label: `${s.size} حركة محددة` }); },
      closeDlg: () => closeDlg(),
      reopen: k => { const r = byKey(k); if (r) reopenFlow([r]); },
      reopenSel: () => { const s = SEL(); reopenFlow(rowsNow().filter(r => s.has(r.key) && r.closed)); },
      histDlg: () => histDlg(),
      histSel: () => { const s = SEL(); histDlg(rowsNow().filter(r => s.has(r.key))); },
      dup: k => dupDlg(k),
      fIss: k => { setF(pg, 'iss', F(pg, 'iss') === k ? '' : k); render(); },
      cols: () => colsDlg(),
      log: () => logDlg(),
      xl: () => exportRows(curView(), 'xl'), pdf: () => exportRows(curView(), 'pdf'),
      xlSel: () => { const s = SEL(); exportRows({ rows: rowsNow().filter(r => s.has(r.key)), title: 'مصروفات محددة' }, 'xl'); },
      pdfSel: () => { const s = SEL(); exportRows({ rows: rowsNow().filter(r => s.has(r.key)), title: 'مصروفات محددة' }, 'pdf'); }
    });
    function curView() {
      const tab = F(pg, 'tab') || 'cur', { inP, y, per } = spData(), t = TABS.find(x => x[0] === tab) || TABS[0];
      /* كل الصفوف المطابقة للتبويب والفلاتر (حتى غير المعروضة بسبب «عرض المزيد») */
      const rows = sortRows(inP.filter(spFilter(pg, inP)).filter(t[2]));
      return { rows, title: tab === 'hist' ? 'تقرير المصروفات التاريخية – قبل اعتماد الميزانية' : `المصروفات — ${t[1]}`, sub: perLabel(y, per) };
    }
  }
};

/* ---------- لوحة «تحتاج معالجة»: الأنواع بأرقامها، وشرح الملاحظات ---------- */
function fixPanel(base, all, y) {
  const by = k => base.filter(r => r.iss.includes(k)), cur = F('ic-spend', 'iss');
  const nl = all.filter(r => r.iss.includes('noline'));
  const src = s => nl.filter(r => r.src === s), SRC = { ic: 'حركات صرف', po: 'أوامر شراء', cust: 'عهدة', pr: 'طلبات شراء' };
  return `<section class="card sp-fix"><div class="sp-fix-grid">${Object.keys(ISS).map(k => { const rs = by(k); return `<button type="button" class="sp-fix-i ${cur === k ? 'on' : ''} ${rs.length ? '' : 'zero'}" data-act="fIss" data-id="${k}" aria-pressed="${cur === k}" title="${esc(ISS[k][1])}"><b class="num">${rs.length}</b><span>${esc(ISS[k][0])}</span><small class="num">${fmt(sumC(rs))} ريال</small></button>`; }).join('')}</div>
    <details class="sp-why"><summary>ليش تظهر هذه الحركات؟ (شرح الملاحظات)</summary><ul>
      <li><b>تاريخ خارج سنة الميزانية:</b> الحركة تُحتسب على سنة <u>الميزانية</u> المربوطة فيها، مو على تاريخها؛ فحركة بتاريخ ${y + 1} مربوطة بميزانية ${y} تظهر في ${y}. مراجعة التاريخ أو الميزانية من الحركة نفسها.</li>
      <li><b>المبلغ غير المربوط ببند (${fmt(sumC(nl))} ريال):</b> ${['ic', 'po', 'cust', 'pr'].filter(s => src(s).length).map(s => `${SRC[s]} <span class="num">${fmt(sumC(src(s)))}</span> ريال (${src(s).length})`).join('، ') || 'لا يوجد'}. أوامر الشراء والعهدة تنحسب تلقائيًا من مصدرها وبندها يجي من الفعالية، فتُربط من زر «ربط بالموظف والبند» داخل الحركة.</li>
      <li><b>تعريف موحّد:</b> «تحتاج معالجة» = الحركات المفتوحة غير المرفوضة وغير التاريخية اللي فيها ملاحظة من القائمة فوق، من كل المصادر. سابقًا كان العداد في العنوان يحسب حركات الصرف فقط (حتى المسودات) والكرت يحسب المحتسب فقط، فيختلف الرقمان.</li>
      <li><b>التاريخية مو ناقصة:</b> المصروف قبل اعتماد الميزانية يُعتمد تصنيفه من «المصروفات التاريخية» فيطلع من هذا التبويب ويبقى في إنفاق السنة.</li>
      <li>ما يتغير أي تاريخ أو مبلغ أو ربط تلقائيًا: كل تصحيح من الحركة نفسها.</li></ul></details></section>`;
}

/* ---------- الإقفال المالي ---------- */
function closeDlg() {
  const y = S.year, { inP, all } = spData(), evs = D.ic_events.filter(e => yOf(e.date) === y).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const sel = SEL();
  const SC = [['month', 'إقفال شهر'], ['quarter', 'إقفال ربع سنوي'], ['half', 'إقفال نصف سنوي'], ['year', 'إقفال السنة المالية'], ['event', 'إقفال فعالية'], ...(sel.size ? [['selection', `الحركات المحددة (${sel.size})`]] : [])];
  void inP;
  openModal('الإقفال المالي', `<p class="hint" style="margin:0 0 10px">الإقفال يشيل الحركة من المتابعة اليومية ويقفل تعديلها، وتبقى في السجل والتقارير ومحتسبة مرة واحدة. ما يُقفل إلا المسدد؛ الالتزامات غير المسددة تبقى مفتوحة.</p>
    <form class="form" id="clF" novalidate><label class="f" for="clS"><span>نطاق الإقفال</span><select class="inp" id="clS">${SC.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
      <label class="f" for="clV"><span>الفترة أو الفعالية</span><select class="inp" id="clV"></select></label></form><div id="clP" class="mt"></div>`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="clGo" type="button" disabled>معاينة</button></span>`, m => {
      const vOpts = sc => sc === 'month' ? I.MONTHS.map((n, i) => ['M' + pad2(i + 1), `${n} ${y}`]) : sc === 'quarter' ? [1, 2, 3, 4].map(n => ['Q' + n, PER.find(x => x[0] === 'Q' + n)[1] + ' ' + y]) : sc === 'half' ? [['H1', 'النصف الأول ' + y], ['H2', 'النصف الثاني ' + y]]
        : sc === 'year' ? [['', `السنة المالية ${y}`]] : sc === 'event' ? evs.map(e => [e.id, `${e.date || ''} · ${e.name}`]) : [['', 'الحركات المحددة']];
      const fill = () => { const sc = $('#clS', m).value; $('#clV', m).innerHTML = vOpts(sc).map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''); prev(); };
      const pick = () => {
        const sc = $('#clS', m).value, v = $('#clV', m).value;
        const rs = sc === 'selection' ? all.filter(r => sel.has(r.key)) : sc === 'event' ? all.filter(r => r.eventId === v) : all.filter(r => inPer(r.date, y, sc === 'year' ? '' : v) && (sc !== 'year' || true));
        const label = sc === 'selection' ? `${rs.length} حركة محددة` : sc === 'event' ? `فعالية: ${I.evName(v)}` : sc === 'year' ? `السنة المالية ${y}` : perLabel(y, v);
        return { scope: sc, rows: rs, label, value: v };
      };
      const prev = () => { const p = pick(), c = closeSplit(p.rows); $('#clP', m).innerHTML = closePreview(c); $('#clGo', m).disabled = !c.ok.length; $('#clGo', m).textContent = c.ok.length ? `اعتماد الإقفال (${c.ok.length} حركة · ${fmt(sumC(c.ok))} ريال)` : 'لا توجد حركات قابلة للإقفال'; };
      $('#clS', m).onchange = fill; $('#clV', m).onchange = prev; fill();
      $('#clGo', m).onclick = async () => { const p = pick(); await doClose(p); };
    });
}
/* تقسيم الحركات: القابلة للإقفال (مسددة وغير مقفلة) والمستبعدة مع السبب */
function closeSplit(rows) {
  const ok = [], skip = [];
  for (const r of rows) {
    if (r.closed) skip.push([r, 'مقفلة سابقًا']);
    else if (r.st === 'rejected') skip.push([r, 'مرفوضة']);
    else if (!r.counted) skip.push([r, 'غير معتمدة']);
    else if (!r.paid) skip.push([r, 'التزام غير مسدد']);
    else ok.push(r);
  }
  return { ok, skip };
}
const miniTbl = (rs, extra) => `<div class="tw sp-mini"><table><thead><tr><th>التاريخ</th><th>البيان</th><th class="n">المبلغ</th>${extra ? `<th>${extra[0]}</th>` : ''}</tr></thead><tbody>${rs.slice(0, 60).map(x => { const r = Array.isArray(x) ? x[0] : x; return `<tr><td class="nw num">${esc(r.date || '—')}</td><td>${esc(r.title)}</td><td class="n num">${fmt(r.amount)}</td>${extra ? `<td>${esc(extra[1](x))}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>${rs.length > 60 ? `<p class="hint">و${rs.length - 60} حركة أخرى…</p>` : ''}`;
function closePreview(c) {
  const blocked = c.skip.filter(([, w]) => w === 'التزام غير مسدد');
  return `<div class="sp-prev"><div class="sp-prev-k"><span>تُقفل</span><b class="num">${c.ok.length}</b><small class="num">${fmt(sumC(c.ok))} ريال</small></div><div class="sp-prev-k warn"><span>التزامات غير مسددة (تبقى مفتوحة)</span><b class="num">${blocked.length}</b><small class="num">${fmt(sumC(blocked.map(x => x[0])))} ريال</small></div><div class="sp-prev-k mut"><span>مستبعدة لأسباب أخرى</span><b class="num">${c.skip.length - blocked.length}</b></div></div>
    ${c.ok.length ? `<h4 class="sp-h4">الحركات اللي بتُقفل</h4>${miniTbl(c.ok)}` : ''}${c.skip.length ? `<details class="mt"><summary class="hint">المستبعدة وسبب الاستبعاد (${c.skip.length})</summary>${miniTbl(c.skip, ['السبب', x => x[1]])}</details>` : ''}`;
}
async function doClose(p) {
  if (!can('ic')) { toast('صلاحيتك عرض فقط في هذا القسم.', 'bad'); return; }
  const c = closeSplit(p.rows); if (!c.ok.length) return;
  const at = nowISO(), by = S.uid || '', cid = newId('cl'), total = sumC(c.ok);
  const ops = c.ok.map(r => ({ col: 'ic_archive', data: metaRec(r, { closed: true, closedAt: at, closedBy: by, closureId: cid, closeScope: p.label }) }));
  ops.push({ col: 'ic_archive', data: { id: cid, kind: 'closure', scope: p.scope, label: p.label, year: S.year, keys: c.ok.map(r => r.key), count: c.ok.length, total, at, by, createdAt: at, createdBy: by } });
  const res = await I.writeMany(ops, 'جارٍ الإقفال');
  await I.audit('ic', 'الإقفال المالي', 'إقفال', p.label, `${c.ok.length} حركة · ${fmt(total)} ريال${res.failed ? ` · فشل ${res.failed}` : ''}`);
  SEL().clear(); toast(res.failed ? `تم مع ${res.failed} فشل — إعادة المحاولة للباقي` : `تم إقفال ${c.ok.length} حركة`, res.failed ? 'bad' : undefined);
}
/* سجل الحالة لكل حركة (ic_archive بنوع spmeta): يحفظ القديم ويضيف الجديد */
function metaRec(r, patch) {
  const ex = I.spMeta(r.src, r.id) || {};
  return { ...JSON.parse(JSON.stringify(ex)), id: ex.id || I.fbId(`spm-${r.src}-${r.id}`), kind: 'spmeta', src: r.src, srcId: r.id, title: r.title, amount: r.amount, date: r.date || '', ...patch, updatedAt: nowISO(), updatedBy: S.uid || '' };
}
function closeFlow({ scope, rows, label }) {
  const c = closeSplit(rows);
  openModal('معاينة الإقفال', `<p class="hint" style="margin:0 0 10px">${esc(label)}</p>${closePreview(c)}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="clGo1" type="button" ${c.ok.length ? '' : 'disabled'}>${c.ok.length ? `اعتماد الإقفال (${c.ok.length} · ${fmt(sumC(c.ok))} ريال)` : 'لا توجد حركات قابلة للإقفال'}</button></span>`,
    m => { $('#clGo1', m).onclick = () => doClose({ scope, rows, label }); });
}
/* إعادة الفتح: لإدارة النظام فقط، مع ذكر السبب */
function reopenFlow(rows) {
  if (!isOwnerEd()) { toast('إعادة الفتح لإدارة النظام فقط.', 'bad'); return; }
  rows = rows.filter(r => r.closed); if (!rows.length) return;
  openModal('إعادة فتح مصروفات مقفلة', `<p style="margin:0 0 8px">${rows.length} حركة بمبلغ <b class="num">${fmt(sumC(rows))}</b> ريال ترجع للمتابعة ويصير تعديلها ممكن.</p>
    <label class="f full" for="roR"><span>سبب إعادة الفتح *</span><textarea class="inp" id="roR" rows="3"></textarea></label>`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn danger" id="roGo" type="button">إعادة الفتح</button></span>`, m => {
      $('#roGo', m).onclick = async () => {
        const reason = $('#roR', m).value.trim(); if (!reason) { toast('إدخال سبب إعادة الفتح.', 'bad'); return; }
        const at = nowISO(), by = S.uid || '';
        const ops = rows.map(r => { const ex = r.meta || {}; return { col: 'ic_archive', data: metaRec(r, { closed: false, closedAt: '', closedBy: '', closureId: '', reopenLog: [...(ex.reopenLog || []), { at, by, reason, closedAt: ex.closedAt || '', closedBy: ex.closedBy || '', closureId: ex.closureId || '' }] }) }; });
        const res = await I.writeMany(ops, 'جارٍ إعادة الفتح');
        await I.audit('ic', 'الإقفال المالي', 'إعادة فتح', `${rows.length} حركة`, `السبب: ${reason} · ${fmt(sumC(rows))} ريال${res.failed ? ` · فشل ${res.failed}` : ''}`);
        SEL().clear(); toast('أُعيد فتح الحركات');
      };
    });
}
/* سجل الإقفالات */
function logDlg() {
  const cl = D.ic_archive.filter(a => a.kind === 'closure').sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const open = id => D.ic_archive.filter(a => a.kind === 'spmeta' && a.closed && a.closureId === id).length;
  openModal('سجل الإقفالات المالية', cl.length ? `<div class="tw"><table><thead><tr><th>التاريخ</th><th>النطاق</th><th class="n">الحركات</th><th class="n">المبلغ</th><th>بواسطة</th><th>ما زال مقفلًا</th></tr></thead><tbody>${cl.map(c => `<tr><td class="nw num">${esc(String(c.at).slice(0, 10))}</td><td>${esc(c.label)}</td><td class="n num">${c.count}</td><td class="n num">${fmt(c.total)}</td><td>${esc(String(c.by || '').split('@')[0])}</td><td class="num">${open(c.id)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">ما فيه إقفالات مسجلة.</div>',
    '<span></span><span class="actions"><button class="btn" data-close>إغلاق</button></span>');
}

/* ---------- المصروفات التاريخية: معاينة ثم اعتماد ---------- */
function histDlg(pre) {
  const y = S.year, { all } = spData();
  const cands = pre ? pre.filter(r => r.counted && !r.hist) : histCands(all, y), undo = pre ? pre.filter(r => r.hist) : [];
  const chk = new Set(cands.map(r => r.key));
  openModal('المصروفات التاريخية – قبل اعتماد الميزانية', `<p class="hint" style="margin:0 0 10px">التصنيف يخلي الحركة <b>سجلًا تاريخيًا مكتملًا</b>: تبقى ضمن إنفاق ${y} الفعلي، وما تُخصم من الميزانية المعتمدة، وما تؤثر على ${y + 1}، وما تظهر في «تحتاج معالجة». ما يتغير مبلغها ولا تاريخها ولا ربطها، والتصنيف يتلغى متى ما احتجتي.</p>
    ${pre ? '' : `<p class="hint" style="margin:0 0 10px"><b>المرشحة:</b> حركات محتسبة على ميزانية «بدون اعتماد»، أو بدون ميزانية وقبل أول اعتماد، أو تاريخها قبل بداية الميزانية المعتمدة.</p>`}
    <div id="hsK"></div>${cands.length ? `<div class="tw"><table><thead><tr><th class="sp-ck"><input type="checkbox" id="hsAll" checked aria-label="تحديد الكل"></th><th>التاريخ</th><th>البيان</th><th>السبب</th><th class="n">المبلغ</th></tr></thead><tbody>
      ${cands.map(r => `<tr><td class="sp-ck"><input type="checkbox" data-hk="${esc(r.key)}" checked aria-label="${esc(r.title)}"></td><td class="nw num">${esc(r.date || '—')}</td><td>${esc(r.title)}</td><td class="hint">${esc(pre ? 'محددة يدويًا' : histWhy(r))}</td><td class="n num">${fmt(r.amount)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">ما فيه حركات مرشحة.</div>'}
    ${undo.length ? `<p class="hint mt">${undo.length} من المحددة مصنفة تاريخيًا أصلًا: <button class="btn sm" type="button" id="hsUndo">إلغاء تصنيفها</button></p>` : ''}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="hsGo" type="button">اعتماد التصنيف</button></span>`, m => {
      const upd = () => { const rs = cands.filter(r => chk.has(r.key)); $('#hsK', m).innerHTML = `<div class="sp-prev"><div class="sp-prev-k"><span>تُصنف تاريخية</span><b class="num">${rs.length}</b><small class="num">${fmt(sumC(rs))} ريال</small></div></div>`; $('#hsGo', m).disabled = !rs.length; };
      $$('[data-hk]', m).forEach(c => c.onchange = () => { if (c.checked) chk.add(c.dataset.hk); else chk.delete(c.dataset.hk); upd(); });
      const a = $('#hsAll', m); if (a) a.onchange = () => { $$('[data-hk]', m).forEach(c => { c.checked = a.checked; if (a.checked) chk.add(c.dataset.hk); else chk.delete(c.dataset.hk); }); upd(); };
      upd();
      $('#hsGo', m).onclick = async () => {
        const rs = cands.filter(r => chk.has(r.key)); if (!rs.length || !can('ic')) return;
        const at = nowISO(), by = S.uid || '';
        const res = await I.writeMany(rs.map(r => ({ col: 'ic_archive', data: metaRec(r, { hist: true, histAt: at, histBy: by, histWhy: pre ? 'تحديد يدوي' : histWhy(r) }) })), 'جارٍ التصنيف');
        await I.audit('ic', 'المصروفات التاريخية', 'تصنيف تاريخي', `${rs.length} حركة`, `${fmt(sumC(rs))} ريال${res.failed ? ` · فشل ${res.failed}` : ''}`);
        SEL().clear(); toast(`صُنفت ${rs.length} حركة تاريخية`);
      };
      const u = $('#hsUndo', m); if (u) u.onclick = async () => {
        if (!await confirmBox(`إلغاء التصنيف التاريخي لـ ${undo.length} حركة؟ ترجع تُخصم من الميزانية المرتبطة فيها.`, 'إلغاء التصنيف')) return;
        const at = nowISO(), by = S.uid || '';
        await I.writeMany(undo.map(r => ({ col: 'ic_archive', data: metaRec(r, { hist: false, histLog: [...((r.meta || {}).histLog || []), { at, by, action: 'إلغاء', histAt: (r.meta || {}).histAt || '' }] }) })), 'جارٍ الحفظ');
        await I.audit('ic', 'المصروفات التاريخية', 'إلغاء التصنيف', `${undo.length} حركة`, `${fmt(sumC(undo))} ريال`);
        SEL().clear();
      };
    });
}

/* ---------- مراجعة التكرار ---------- */
function dupDlg(k) {
  const { all, dm } = spData(), r = all.find(x => x.key === k), ds = dm[k] || []; if (!r) return;
  const card = x => `<div class="sp-dup"><b>${esc(x.title)}</b><span class="hint">${esc({ ic: 'حركة صرف', po: 'أمر شراء', cust: 'عهدة', pr: 'طلب شراء' }[x.src])} · <span class="num">${esc(x.date || '—')}</span> · ${esc(x.vendor || '—')} · فاتورة ${esc(x.invRaw || '—')}</span><b class="num">${fmt(x.amount)} ريال</b><button class="btn sm" type="button" data-o="${esc(x.key)}">فتح</button></div>`;
  openModal('احتمال تكرار', `<p class="hint" style="margin:0 0 10px">${esc(ISS.dup[1])} إذا كانت فعلًا نفس المصروف: فتح حركة الصرف وربطها بأمر الشراء أو العهدة (يُحتسب مرة واحدة)، أو تغيير حالتها. ما يُحذف شي تلقائيًا.</p>${card(r)}<p class="hint">مشابهة لـ:</p>${ds.map(card).join('')}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إغلاق</button>${can('ic') ? '<button class="btn" id="ndGo" type="button">ليست تكرارًا</button>' : ''}</span>`, m => {
      $$('[data-o]', m).forEach(b => b.onclick = () => { const key = b.dataset.o, i = key.indexOf(':'), s = key.slice(0, i), id = key.slice(i + 1); closeModal(); if (s === 'ic') I.icReqForm(D.ic_requests.find(q => q.id === id)); else if (s === 'po') I.poView(id); else if (s === 'cust') I.custView(id); else I.prView(id); });
      const b = $('#ndGo', m); if (b) b.onclick = async () => {
        const ops = [{ col: 'ic_archive', data: metaRec(r, { notDup: [...new Set([...((r.meta || {}).notDup || []), ...ds.map(x => x.key)])] }) }];
        await I.writeMany(ops, 'جارٍ الحفظ'); await I.audit('ic', 'المصروفات', 'ليست تكرارًا', r.title, ds.map(x => x.title).join('، ').slice(0, 200));
      };
    });
}

/* ---------- الأعمدة ---------- */
function colsDlg() {
  let c = colCfg(); c = { order: [...c.order.filter(k => COLS.some(x => x.k === k)), ...COLS.map(x => x.k).filter(k => !c.order.includes(k))], hidden: [...(c.hidden || [])] };
  const draw = m => { $('#colL', m).innerHTML = c.order.map((k, i) => { const col = COLS.find(x => x.k === k); return `<li><label><input type="checkbox" data-ck="${k}" ${c.hidden.includes(k) ? '' : 'checked'} ${col.fixed ? 'disabled checked' : ''}> ${esc(col.h)}</label><span><button type="button" class="btn sm" data-mv="${i}:-1" aria-label="أعلى" ${i ? '' : 'disabled'}>${ic2('up')}</button><button type="button" class="btn sm" data-mv="${i}:1" aria-label="أسفل" ${i < c.order.length - 1 ? '' : 'disabled'}>${ic2('down')}</button></span></li>`; }).join('');
    $$('[data-ck]', m).forEach(b => b.onchange = () => { const k = b.dataset.ck; c.hidden = b.checked ? c.hidden.filter(x => x !== k) : [...c.hidden, k]; });
    $$('[data-mv]', m).forEach(b => b.onclick = () => { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; [c.order[i], c.order[j]] = [c.order[j], c.order[i]]; draw(m); }); };
  openModal('أعمدة الجدول', `<p class="hint" style="margin:0 0 8px">اختيار الأعمدة الظاهرة وترتيبها. يُحفظ على هذا المتصفح.</p><ul class="sp-cols" id="colL"></ul>`,
    `<span><button class="btn" type="button" id="colR">الافتراضي</button></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" type="button" id="colS">حفظ</button></span>`, m => {
      draw(m);
      $('#colS', m).onclick = () => { lsSet('vc-ic-spcols', JSON.stringify(c)); closeModal(); render(); };
      $('#colR', m).onclick = () => { lsSet('vc-ic-spcols', ''); closeModal(); render(); };
    });
}

/* ---------- التصدير: Excel بالأعمدة الظاهرة، وPDF بهوية قيمة المالية ---------- */
function exportRows({ rows, title, sub }, kind) {
  const xc = visCols().filter(c => c.x);
  if (!rows.length) { toast('ما فيه حركات للتصدير.', 'bad'); return; }
  if (kind === 'xl') {
    const data = rows.map(r => Object.fromEntries(xc.map(c => [c.h, c.x(r)])));
    data.push(Object.fromEntries(xc.map((c, i) => [c.h, c.k === 'amount' ? sumC(rows) : i === 0 ? 'الإجمالي المحتسب' : ''])));
    I.exportXlsx(`${title.replace(/[\\/:*?"<>|]+/g, '-')}-${S.year}.xlsx`, [[title.slice(0, 31), data]]);
    return;
  }
  const html = `<table><thead><tr>${xc.map(c => `<th>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${xc.map(c => `<td class="${c.n ? 'n' : ''}">${esc(c.k === 'amount' ? fmt(r.amount) : c.x(r))}</td>`).join('')}</tr>`).join('')}
    <tr class="tot">${xc.map((c, i) => `<td class="${c.n ? 'n' : ''}">${c.k === 'amount' ? fmt(sumC(rows)) : i === 0 ? 'الإجمالي المحتسب' : ''}</td>`).join('')}</tr></tbody></table>`;
  printDoc({ title, sub: `${sub || perLabel(S.year, getPer())} · ${rows.length} حركة · المحتسب ${fmt(sumC(rows))} ريال`, body: html, landscape: xc.length > 7 });
}
/* نافذة طباعة/PDF بهوية قيمة المالية (مشتركة لكل تقارير التواصل) */
function printDoc({ title, sub = '', body, landscape }) {
  const w = window.open('', '_blank');
  if (!w) { toast('المتصفح منع نافذة الطباعة. السماح بالنوافذ المنبثقة وإعادة المحاولة.', 'bad'); return null; }
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap">
    <style>@page{size:A4 ${landscape ? 'landscape' : 'portrait'};margin:12mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#1D1733;font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;font-size:12px;line-height:1.7;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .hd{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #442182;padding-bottom:10px;margin-bottom:14px}.hd img{height:48px}.hd h1{margin:0;font-size:19px;color:#442182}.hd p{margin:2px 0 0;color:#6B6585}
    table{width:100%;border-collapse:collapse}th,td{border:1px solid #E3DDF0;padding:5px 7px;text-align:right;vertical-align:top}th{background:#F1EDF8;color:#442182;font-weight:700}td.n{direction:ltr;text-align:left;white-space:nowrap}tr{break-inside:avoid}tr.tot td{background:#F1EDF8;font-weight:800}
    h2,h3{color:#442182;font-size:15px;margin:18px 0 8px}.kgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:6px}.k{border:1px solid #E3DDF0;border-radius:10px;padding:8px 10px;break-inside:avoid}.k span{display:block;color:#6B6585;font-size:11px}.k b{font-size:16px;color:#442182}.k small{font-size:10px;color:#6B6585;font-weight:400}.ft{margin-top:16px;color:#8A84A3;font-size:10.5px;display:flex;justify-content:space-between;border-top:1px solid #E3DDF0;padding-top:6px}
    h2,h3,thead{break-after:avoid}tr,.hd,.ft{break-inside:avoid}
    th,td{overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    img,svg{max-width:100%}
    @media screen{body{max-width:940px;margin:16px auto;padding:16px}}
    @media screen and (max-width:680px){.hd,.ft{flex-wrap:wrap}.kgrid{grid-template-columns:repeat(2,minmax(0,1fr))}table{display:block;overflow-x:auto}}
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.rp-reprint{display:none}thead{display:table-header-group}}
    .rp-reprint{font:inherit;background:#442182;color:#fff;border:0;border-radius:10px;padding:10px 18px;margin-bottom:16px;cursor:pointer}
    </style></head>
    <body><button class="rp-reprint" onclick="window.print()">طباعة أو حفظ PDF</button><div class="hd"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div><img src="${esc(I.LOGO)}" alt="قيمة المالية"></div>${body}
    <div class="ft"><span>قيمة المالية · Value Capital · الموارد البشرية — التواصل الداخلي</span><span>أُصدر ${esc(dateAr(today()))}</span></div></body></html>`);
  w.document.close();
  const go = () => { try { w.focus(); w.print(); } catch (e) {} };
  const imgs = [...w.document.images].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }));
  Promise.all([...imgs, w.document.fonts ? w.document.fonts.ready : 0]).then(() => setTimeout(go, 200));
  return w;
}

/* أدوات مشتركة للمراحل التالية */
window.ICP = { perSel, PER, perRange, perLabel, getPer, setPer, inPer, spRows, spData, issuesOf, ISS, printDoc, ic2, sumC };
})();
