/* آلية المصروفات الجديدة للتواصل الداخلي:
   - العمليات المسددة من المشتريات (أوامر الشراء) والعهدة تصل «مسدد · بانتظار تأكيد الاحتساب» وما تُخصم من الميزانية قبل التأكيد.
   - التأكيد يُحفظ في نفس سجل الربط (ic_archive بنوع link، معرّفه من مصدر العملية) فما يتكرر الخصم مهما تكرر الضغط.
   - أوامر الصرف المباشرة = حركات ic_requests بنوع order: المعتمد التزام، والمسدد مصروف فعلي (نفس السجل، فما يُخصم مرتين).
   - التفعيل باعتماد صريح من شاشة التسوية (hrConfig/icSpend): قبل التفعيل يبقى الاحتساب كما هو تمامًا.
     عند التفعيل تُحفظ لقطة «سابقة» بالعمليات المحتسبة حاليًا فتبقى معتمدة بمبالغها، وما يرجع شي قديم لبانتظار التأكيد إلا باختيارك.
   - ما يتغير أي سجل في المشتريات أو العهدة، ولا رصيد ميزانية المشتريات. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, PAGES, $, $$, esc, num, today, yOf, head, ico, onAct, toast, can, render, F, setF, openModal, closeModal, confirmBox } = X;
const EXT = new Set(['po', 'cust']);
const f2 = v => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SRC_L = { po: 'المشتريات · أمر شراء', cust: 'العهدة' };
const kOf = e => e.src + ':' + e.id;
const lnkId = (src, id) => I.fbId(`lnk-${src}-${id}`);

/* ---------- الإعداد (تفعيل الآلية ولقطة العمليات السابقة) ---------- */
function load() {
  if (S._icfSub || !S.db) return;
  S._icfSub = true;
  try { S.unsub && S.unsub.push(S.db.doc('hrConfig/icSpend').onSnapshot(s => { S.icSpendCfg = s.exists ? s.data() : {}; X.schedule && X.schedule(); }, () => { S.icSpendCfg = {}; })); } catch (e) {}
}
const cfg = () => S.icSpendCfg || {};
const active = () => !!cfg().active;

/* حركات عهدة التواصل الداخلي اللي ما انربطت (icLink غير محدد): في الآلية الجديدة تصل للتأكيد مثل غيرها */
function ctxLoose(memo) {
  const Xd = I.DASH(); if (!Xd) return [];
  const icCust = new Set(D.ic_requests.filter(r => r.custId && I.IC_COUNT.has(r.status)).map(r => r.custId));
  const out = [];
  for (const t of (Xd.D.ctx || [])) {
    if (t.cat !== 'التواصل الداخلي' || t.icLink !== undefined || !(t.type === 'exp' || t.type === 'fin') || t.icDupOf || icCust.has(t.id)) continue;
    const d = String(t.date || '').slice(0, 10); if (!d) continue;
    const b = budgetFor(d, t.icBudgetId), l = memo.links['cust:' + t.id];
    const e = { src: 'cust', id: t.id, title: t.desc || 'مصروف عهدة', amount: num(t.amount), paid: true, date: d, year: b ? Number(b.year) : yOf(d), budgetId: b ? b.id : '', lineId: t.icLineId || '', eventId: '', procId: '', invoice: t.invoice || '', category: 'التواصل الداخلي', loose: true };
    if (l) { const ln = l.lineId ? D.ic_lines.find(x => x.id === l.lineId) : null; if (ln) { e.lineId = ln.id; e.budgetId = ln.budgetId; } else if (l.budgetId) e.budgetId = l.budgetId;
      const bb = D.ic_budgets.find(x => x.id === e.budgetId); if (bb) e.year = Number(bb.year); e.empId = l.empId || ''; e.empName = l.empName || ''; e.eventId = l.eventId || ''; e.subItem = l.subItem || ''; e.linked = true; }
    out.push(e);
  }
  return out;
}
const budgetFor = (d, prefer) => (prefer && D.ic_budgets.find(x => x.id === prefer)) || D.ic_budgets.filter(x => (x.start || '') <= d && (x.end || '9999') >= d).sort((a, c) => (c.status === 'approved') - (a.status === 'approved'))[0] || null;

/* تفرقة العمليات: المحتسبة (داخلية + المؤكدة + السابقة)، وبانتظار التأكيد، والمستبعدة، وقيد التنفيذ في المشتريات، وتنبيهات التسوية */
function split(entries, links, legacy, loose) {
  const out = [], pend = [], ex = [], proc = [], rec = [], seen = new Set();
  for (const e of [...entries, ...loose]) {
    if (!EXT.has(e.src)) { out.push(e); continue; }
    const k = kOf(e); seen.add(k);
    const l = links[k], st = l && l.conf, lg = legacy[k];
    if (st === 'ok' || (lg && !st)) {
      const a = st === 'ok' ? num(l.confAmt) : num(lg.a);
      e.srcAmount = e.amount; e.conf = st === 'ok' ? 'ok' : 'legacy';
      if (Math.abs(a - e.amount) > 0.009) rec.push({ k, e, why: 'amt', from: a, to: e.amount });
      if (!e.paid) rec.push({ k, e, why: 'unpaid' });
      e.amount = a; e.paid = true; e.kind = 'actual'; out.push(e); continue;
    }
    if (st === 'no') { ex.push(e); continue; }
    if (e.paid) { e.later = st === 'later'; pend.push(e); } else proc.push(e);
  }
  /* عملية مؤكدة اختفت من مصدرها (إلغاء أو حذف): يبقى مبلغها المؤكد محتسبًا حتى تتم مراجعتها */
  const ghost = (k, src, id, t, a, d, b, l, conf) => { const bb = D.ic_budgets.find(x => x.id === b);
    const e = { src, id, title: t || 'عملية', amount: num(a), paid: true, kind: 'actual', date: d || '', year: bb ? Number(bb.year) : yOf(d), budgetId: b || '', lineId: l || '', eventId: '', procId: '', invoice: '', category: 'التواصل الداخلي', conf, gone: true };
    out.push(e); rec.push({ k, e, why: 'gone' }); };
  for (const [k, l] of Object.entries(links)) if (l.conf === 'ok' && EXT.has(l.src) && !seen.has(k)) ghost(k, l.src, l.srcId, l.confTitle, l.confAmt, l.confDate, l.budgetId, l.lineId, 'ok');
  for (const [k, g] of Object.entries(legacy)) if (!seen.has(k) && !(links[k] && links[k].conf)) { const [src, ...r] = k.split(':'); ghost(k, src, r.join(':'), g.t, g.a, g.d, g.b, g.l, 'legacy'); }
  return { out, pend, ex, proc, rec };
}

/* الربط داخل M(): يُستدعى بعد بناء العمليات والروابط والإقفال. قبل التفعيل ما يغيّر شي */
function gate(memo) {
  load();
  if (!active()) { memo.icf = null; return; }
  const r = split(memo.entries, memo.links || {}, cfg().legacy || {}, ctxLoose(memo));
  memo.entries = r.out;
  memo.icf = r;
}

/* ---------- الأرقام المالية الموحدة (اللوحة والمصروفات والتقارير) ---------- */
function agg(y, entries) {
  const bs = D.ic_budgets.filter(b => Number(b.year) === y), appr = bs.filter(b => b.status === 'approved' || b.status === 'closed'), ids = new Set(appr.map(b => b.id));
  let spent = 0, com = 0;
  for (const e of entries) { if (!ids.has(e.budgetId) || e.hist) continue; if (e.paid) spent += e.amount; else com += e.amount; }
  return { A: appr.reduce((s, b) => s + num(b.amount), 0), spent, com, appr, ids };
}
function fin(y) {
  const m = I.M(), a = agg(y, m.entries), f = m.icf;
  const pend = f ? f.pend.filter(e => a.ids.has(e.budgetId)) : [], pendS = pend.reduce((s, e) => s + e.amount, 0);
  const avail = a.A - a.spent - a.com;
  return { ...a, avail, pend, pendS, expected: avail - pendS, cons: a.A ? (a.spent + a.com) / a.A * 100 : null, active: !!f };
}
/* المصروفات السابقة للاعتماد: محتسبة في السنة لكن خارج الميزانيات المعتمدة (بدون ميزانية، أو ميزانية ما اعتُمدت، أو تاريخية).
   رقم مستقل يظهر بجانب أرقام الميزانية ولا يُخصم منها. نفس المصدر في الرئيسية وصفحة المصروفات ولوحة التواصل والتقارير */
function pre(y) {
  const ids = agg(y, []).ids, P = window.ICP, rows = (P && P.spRows ? P.spRows(y) : I.spendRows(y)).filter(r => r.counted && (!ids.has(r.budgetId) || r.hist));
  return { s: rows.reduce((t, r) => t + num(r.amount), 0), n: rows.length, rows };
}
/* رصيد البند والميزانية الحالي (بعد المؤكد والملتزم) */
function lineBal(lineId, y) {
  const l = D.ic_lines.find(x => x.id === lineId); if (!l) return null;
  const used = I.M().entries.filter(e => e.lineId === lineId && !e.hist).reduce((s, e) => s + e.amount, 0);
  return { amt: num(l.amount), used, left: num(l.amount) - used };
}
function budBal(budgetId) {
  const b = D.ic_budgets.find(x => x.id === budgetId); if (!b) return null;
  const used = I.M().entries.filter(e => e.budgetId === budgetId && !e.hist).reduce((s, e) => s + e.amount, 0);
  return { b, amt: num(b.amount), used, left: num(b.amount) - used, ok: b.status === 'approved' || b.status === 'closed' };
}

/* ---------- العمليات الواردة ---------- */
const inYear = (e, y) => e.year === y;
function pendList(y) { const f = I.M().icf; return f ? f.pend.filter(e => inYear(e, y)).sort((a, b) => (a.later - b.later) || String(b.date).localeCompare(String(a.date))) : []; }
const noOf = e => e.src === 'po' ? String(e.title).split(' · ')[0] : (e.invoice || '—');
const vendorOf = e => e.src === 'po' ? String(e.title).split(' · ')[1] || '' : '';
const empName = e => ((I.empById(e.empId) || {}).name) || e.empName || '';
const openSrc = e => e.src === 'po' ? I.poView(e.id) : I.custView(e.id);
const lineL = id => id ? I.lineName(id) : '';

function confDoc(e, patch) {
  const ex = (I.M().links || {})[kOf(e)] || D.ic_archive.find(a => a.id === lnkId(e.src, e.id)) || {};
  return { ...ex, id: ex.id || lnkId(e.src, e.id), kind: 'link', src: e.src, srcId: e.id, budgetId: e.budgetId || '', lineId: e.lineId || '', subItem: e.subItem || '', empId: e.empId || '', empName: e.empName || '', eventId: e.eventId || '', ...patch, at: X.nowISO() };
}

/* اقتراح الموظف من الاسم المسجل أو من البيان (مثل «هدية عيد ميلاد فلان») */
const empGuess = e => { const n = e.empName || (I.empFromDesc ? I.empFromDesc(e.title || '') : ''); const m = n && I.empMatchName ? I.empMatchName(n) : null; return m ? m.id : ''; };
const isBdLine = (lineId, title) => /ميلاد/.test((lineId ? I.lineName(lineId) : '') + ' ' + (lineId ? '' : title || ''));
/* تأكيد عملية واحدة: معاينة البند والرصيد قبل وبعد */
function confirmDlg(e) {
  if (!can('ic')) { toast('التأكيد لفريق التواصل الداخلي.', 'bad'); return; }
  const y = e.year || S.year, budgets = D.ic_budgets.filter(b => Number(b.year) === y);
  const empOpts = [['', '— بدون موظف —'], ...[...D.ic_employees].sort((a, b) => (a.status === 'left') - (b.status === 'left') || String(a.name).localeCompare(String(b.name), 'ar')).map(m => [m.id, m.name + (m.empNo ? ` · ${m.empNo}` : '')])];
  const opt = (v, l, c) => `<option value="${esc(v)}" ${v === c ? 'selected' : ''}>${esc(l)}</option>`;
  const e0 = e.empId || empGuess(e);
  openModal('تأكيد احتساب المصروف', `<div class="fl-cf">
      <div class="fl-cf-h"><b>${esc(e.title)}</b><span class="hint">${esc(SRC_L[e.src])} · <span class="num">${esc(e.date || '—')}</span>${noOf(e) !== '—' ? ` · <span class="num">${esc(noOf(e))}</span>` : ''}</span><b class="fl-amt num">${f2(e.amount)} <small>ريال</small></b></div>
      <div class="form"><label class="f"><span>الميزانية</span><select class="inp" id="cfB">${budgets.map(b => opt(b.id, b.label + (b.status === 'approved' || b.status === 'closed' ? '' : ' (غير معتمدة)'), e.budgetId)).join('')}</select></label>
        <label class="f"><span>البند</span><select class="inp" id="cfL"></select></label>
        <label class="f full"><span id="cfEl">الموظف المرتبط (اختياري)</span><select class="inp" id="cfE">${empOpts.map(([v, l]) => opt(v, l, e0)).join('')}</select></label></div>
      <div id="cfP" class="fl-prev"></div></div>`,
    `<span class="actions"><button class="btn" id="cfSrc" type="button">العملية الأصلية</button></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="cfOk" type="button">${ico('check')}تأكيد الاحتساب</button></span>`, m => {
      const fillL = () => { const b = $('#cfB', m).value; $('#cfL', m).innerHTML = [['', '— اختيار البند —'], ...I.lineOpts(b)].map(([v, l]) => opt(v, l, e.budgetId === b ? e.lineId || '' : '')).join(''); prev(); };
      const prev = () => {
        const b = $('#cfB', m).value, l = $('#cfL', m).value, lb = l ? lineBal(l) : null, bb = budBal(b);
        const row = (t, v, cls = '') => `<div class="fl-pr ${cls}"><span>${esc(t)}</span><b class="num">${v}</b></div>`;
        const lAfter = lb ? lb.left - e.amount : null, bAfter = bb ? bb.left - e.amount : null;
        $('#cfP', m).innerHTML = `${lb ? row('رصيد البند الحالي', f2(lb.left)) + row('رصيد البند بعد التأكيد', f2(lAfter), lAfter < 0 ? 'bad' : 'good') : '<p class="hint">اختيار البند لعرض رصيده.</p>'}
          ${bb ? row('رصيد الميزانية بعد التأكيد', f2(bAfter), bAfter < 0 ? 'bad' : '') : ''}
          ${bb && !bb.ok ? `<div class="banner warn">${ico('alert')}<span>هذه الميزانية غير معتمدة؛ المبلغ ما يدخل في رصيد الميزانية المعتمدة.</span></div>` : ''}
          ${lAfter !== null && lAfter < 0 ? `<div class="banner bad">${ico('alert')}<span>التأكيد يتجاوز رصيد البند بـ <b class="num">${f2(-lAfter)}</b> ريال.</span></div>` : ''}
          ${bAfter !== null && bAfter < 0 ? `<div class="banner bad">${ico('alert')}<span>التأكيد يتجاوز رصيد الميزانية بـ <b class="num">${f2(-bAfter)}</b> ريال.</span></div>` : ''}`;
        /* هدية عيد الميلاد: الموظف مطلوب عشان يتحدث استحقاقه تلقائيًا */
        const bd = isBdLine(l, e.title), em = $('#cfE', m).value;
        $('#cfEl', m).textContent = bd ? 'الموظف (مطلوب لهدية عيد الميلاد)' : 'الموظف المرتبط (اختياري)';
        if (bd && !em) $('#cfP', m).insertAdjacentHTML('beforeend', `<div class="banner warn">${ico('alert')}<span>اختيار الموظف صاحب عيد الميلاد عشان يتسجل استحقاقه «تم الصرف».</span></div>`);
        $('#cfOk', m).disabled = !l || (bd && !em);
      };
      $('#cfE', m).onchange = () => prev();
      $('#cfB', m).onchange = fillL; $('#cfL', m).onchange = prev; fillL();
      $('#cfSrc', m).onclick = () => { closeModal(); openSrc(e); };
      $('#cfOk', m).onclick = async ev => {
        const btn = ev.currentTarget; if (btn.disabled) return; btn.disabled = true;
        const empId = $('#cfE', m).value, em = I.empById(empId);
        try {
          await I.save('ic_archive', confDoc(e, { budgetId: $('#cfB', m).value, lineId: $('#cfL', m).value, empId, empName: em ? em.name : (e.empName || ''), conf: 'ok', confAmt: e.amount, confTitle: e.title, confDate: e.date || '', confAt: X.nowISO(), confBy: S.uid || '' }), 'تأكيد احتساب: ' + e.title);
          closeModal(); toast('تم الاحتساب على ميزانية التواصل الداخلي', 'good');
        } catch (err) { btn.disabled = false; }
      };
    });
}
async function setState(e, conf, label) {
  if (!can('ic')) return;
  try { await I.save('ic_archive', confDoc(e, { conf, confAt: X.nowISO(), confBy: S.uid || '' }), label + ': ' + e.title); } catch (err) {}
}
/* تأكيد جماعي بمعاينة: كل عملية على بندها المقترح؛ اللي بدون بند تُستبعد من الدفعة */
function bulkDlg(list) {
  const empOf = e => e.empId || empGuess(e), okE = e => e.lineId && !(isBdLine(e.lineId) && !empOf(e));
  const ok = list.filter(okE), miss = list.filter(e => !okE(e)), tot = ok.reduce((s, e) => s + e.amount, 0);
  const byB = {}; ok.forEach(e => { byB[e.budgetId] = (byB[e.budgetId] || 0) + e.amount; });
  openModal('تأكيد جماعي', `<p class="hint">مراجعة العمليات والبنود قبل التأكيد. كل عملية تُحتسب مرة واحدة على بندها.</p>
    ${X.table([{ h: 'البيان', v: e => `<b>${esc(e.title)}</b><div class="hint">${esc(SRC_L[e.src])} · <span class="num">${esc(e.date)}</span></div>` }, { h: 'البند', v: e => esc(lineL(e.lineId)) }, { h: 'المبلغ', n: 1, v: e => f2(e.amount) }], ok, { total: ['الإجمالي', '', f2(tot)] })}
    ${Object.entries(byB).map(([b, s]) => { const bb = budBal(b); return bb ? `<div class="fl-pr ${bb.left - s < 0 ? 'bad' : ''}"><span>${esc(bb.b.label)} · الرصيد بعد التأكيد</span><b class="num">${f2(bb.left - s)}</b></div>` : ''; }).join('')}
    ${miss.length ? `<div class="banner warn">${ico('alert')}<span>${miss.length} عملية بدون بند مقترح (أو هدية ميلاد بدون موظف) ما تدخل في الدفعة؛ تأكيدها منفردة.</span></div>` : ''}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button><button class="btn pri" id="bkOk" type="button" ${ok.length ? '' : 'disabled'}>تأكيد ${ok.length} عملية · ${f2(tot)} ريال</button></span>`, m => {
      $('#bkOk', m).onclick = async ev => { ev.currentTarget.disabled = true;
        const ops = ok.map(e => ({ col: 'ic_archive', data: JSON.parse(JSON.stringify({ ...confDoc(e, { empId: empOf(e), empName: (I.empById(empOf(e)) || {}).name || e.empName || '', conf: 'ok', confAmt: e.amount, confTitle: e.title, confDate: e.date || '', confAt: X.nowISO(), confBy: S.uid || '' }), updatedAt: X.nowISO(), updatedBy: S.uid || '' })) }));
        await I.writeMany(ops, 'جارٍ التأكيد'); I.audit && I.audit('ic', 'المصروفات', 'تأكيد جماعي', `${ok.length} عملية · ${f2(tot)} ريال`);
        S.flSel = new Set(); closeModal(); toast('تم التأكيد', 'good'); };
    });
}

/* ---------- أوامر الصرف المباشرة ---------- */
const ORDER_T = { y1: 'مكافأة الاستقرار الوظيفي', y5: 'مكافأة إكمال 5 سنوات', y10: 'تكريم إكمال 10 سنوات', birthday: 'هدية عيد ميلاد', cash: 'مكافأة نقدية', other: 'مصروف مباشر آخر' };
const ORDER_RE = { y1: /استقرار|سنة/, y5: /5 سنوات/, y10: /10 سنوات/, birthday: /ميلاد/, cash: /مكاف/ };
const isOrder = r => r.kind === 'order';
const orderNo = y => { const n = D.ic_requests.filter(r => isOrder(r) && String(r.orderNo || '').includes(`-${y}-`)).map(r => Number(String(r.orderNo).split('-').pop()) || 0); return `أص-${y}-${String((n.length ? Math.max(...n) : 0) + 1).padStart(3, '0')}`; };
const autoLine = (budgetId, k) => { const re = ORDER_RE[k]; if (!re) return ''; const ls = D.ic_lines.filter(l => l.budgetId === budgetId && re.test(l.name || '')); return ls.length ? ls[0].id : ''; };
const autoAmt = (k, lineId) => { const c = I.cfg ? I.cfg() : {}; const v = { y1: c.amtYear1, y5: c.amtYear5, y10: c.amtYear10, birthday: c.amtBirthday }[k]; if (num(v)) return num(v); const l = D.ic_lines.find(x => x.id === lineId); return l ? num(l.unit) : ''; };
const ST_OF = x => x.appr !== 'approved' ? 'draft' : x.pay === 'paid' ? 'paid' : 'awaiting_payment';

function orderForm(pre = {}) {
  const y = S.year, rec = pre.id ? pre : null;
  const ap = I.currentApproved(y) || D.ic_budgets.find(b => Number(b.year) === y && (b.status === 'approved' || b.status === 'closed')) || D.ic_budgets.find(b => Number(b.year) === y);
  const k0 = rec ? rec.entKind || 'other' : pre.entKind || 'y1', b0 = rec ? rec.budgetId : (pre.budgetId || (ap ? ap.id : '')), l0 = rec ? rec.lineId : autoLine(b0, k0);
  const v = rec ? { ...rec, appr: rec.status === 'draft' ? 'draft' : 'approved', pay: rec.status === 'paid' ? 'paid' : 'wait', docUrl: String(rec.links || '').split('\n')[0] || '' }
    : { id: X.newId('r'), orderNo: orderNo(y), entKind: k0, empId: pre.empId || '', budgetId: b0, lineId: l0, amount: pre.amount ?? autoAmt(k0, l0), date: yOf(today()) === y ? today() : `${y}-01-01`, appr: 'approved', pay: 'wait', paidDate: '', docUrl: '', note: pre.note || '' };
  const closed = rec && I.spClosed('ic', rec.id);
  I.openForm({
    title: rec ? `أمر صرف ${rec.orderNo || ''}` : 'أمر صرف مباشر', value: v, readonly: !can('ic') || closed,
    note: 'المعتمد يُحجز التزامًا على البند، والمسدد يتحول مصروفًا فعليًا من نفس الأمر بدون خصم ثاني.',
    fields: [
      { k: 'orderNo', l: 'رقم أمر الصرف', ro: 1 },
      { k: 'entKind', l: 'نوع المصروف', t: 'select', o: Object.entries(ORDER_T), req: 1 },
      { k: 'empId', l: 'الموظف', t: 'select', o: () => [['', '— اختيار الموظف —'], ...[...D.ic_employees].filter(m => m.status !== 'left' || m.id === v.empId).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar')).map(m => [m.id, m.name + (m.empNo ? ` · ${m.empNo}` : '')])], hint: x => { const m = I.empById(x.empId); return m ? [m.dept, m.empNo ? 'الرقم ' + m.empNo : ''].filter(Boolean).join(' · ') : ''; } },
      { k: 'budgetId', l: 'الميزانية', t: 'select', o: () => I.yBudgetOpts(0, false) },
      { k: 'lineId', l: 'البند', t: 'select', o: x => [['', '— البند —'], ...I.lineOpts(x.budgetId)], hint: x => { const b = x.lineId ? lineBal(x.lineId) : null; return b ? `رصيد البند ${f2(b.left)} ريال` : 'يتحدد تلقائيًا من نوع المصروف'; } },
      { k: 'amount', l: 'المبلغ (ريال)', t: 'number', req: 1 },
      { k: 'date', l: 'التاريخ', t: 'date', req: 1 },
      { k: 'appr', l: 'حالة الاعتماد', t: 'select', o: [['draft', 'مسودة'], ['approved', 'معتمد']] },
      { k: 'pay', l: 'حالة السداد', t: 'select', o: [['wait', 'بانتظار السداد'], ['paid', 'مسدد']], show: x => x.appr === 'approved' },
      { k: 'paidDate', l: 'تاريخ السداد', t: 'date', show: x => x.appr === 'approved' && x.pay === 'paid' },
      { k: 'docUrl', l: 'مستند الصرف (رابط خاص)', full: 1, hint: 'رابط OneDrive أو SharePoint بصلاحية الشركة' },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onChange: (x, k) => {
      if (k === 'entKind' || k === 'budgetId') { const lineId = autoLine(x.budgetId, x.entKind) || (k === 'budgetId' ? '' : x.lineId); return { lineId, amount: rec ? x.amount : autoAmt(x.entKind, lineId) }; }
      if (k === 'pay' && x.pay === 'paid' && !x.paidDate) return { paidDate: today() };
    },
    onSave: async x => {
      const em = I.empById(x.empId);
      if (['y1', 'y5', 'y10', 'birthday'].includes(x.entKind) && !em) { toast('اختيار الموظف لهذا النوع', 'bad'); throw new Error('emp'); }
      if (x.docUrl && !/^https:\/\//i.test(x.docUrl)) { toast('رابط المستند لازم يبدأ بـ https://', 'bad'); throw new Error('url'); }
      if (x.date && yOf(x.date) !== y && x.budgetId && Number((D.ic_budgets.find(b => b.id === x.budgetId) || {}).year) !== yOf(x.date)) { if (!confirm('تاريخ الأمر في سنة غير سنة الميزانية. متابعة؟')) throw new Error('yr'); }
      const status = ST_OF(x);
      const out = { ...(rec || {}), id: x.id, kind: 'order', orderNo: x.orderNo, entKind: x.entKind, type: ['cash', 'y1', 'y5', 'y10'].includes(x.entKind) ? 'reward' : 'request',
        title: `${ORDER_T[x.entKind]}${em ? ' — ' + em.name : ''}`, beneficiary: em ? em.name : (rec && rec.beneficiary) || '', empId: em ? em.id : '', dept: em ? em.dept || '' : '',
        budgetId: x.budgetId || '', lineId: x.budgetId ? x.lineId || '' : '', amount: num(x.amount), date: x.date, status, paidDate: status === 'paid' ? x.paidDate || today() : '', payMethod: (rec && rec.payMethod) || 'bank',
        links: x.docUrl || '', note: x.note || '' };
      delete out.appr; delete out.pay; delete out.docUrl;
      await I.save('ic_requests', out, out.title);
    },
    onDelete: rec && !closed ? x => I.remove('ic_requests', x, x.title).then(closeModal) : null
  });
}
async function markPaid(r) {
  if (!can('ic') || !r) return;
  const ok = await confirmBox(`تأكيد سداد «${r.title}» بمبلغ ${f2(r.amount)} ريال؟ يتحول من التزام إلى مصروف فعلي بدون خصم إضافي.`, 'تأكيد السداد');
  if (!ok) return;
  try { await I.save('ic_requests', { ...r, status: 'paid', paidDate: r.paidDate || today() }, 'سداد أمر صرف: ' + r.title); toast('تم تسجيل السداد', 'good'); } catch (e) {}
}

/* ---------- شاشة التسوية والتفعيل (قبل/بعد) ---------- */
function reconDlg() {
  const m0 = I.M(), act = active();
  if (act) return reconActive();
  /* قبل التفعيل: كل العمليات من المشتريات والعهدة كما تُحتسب اليوم */
  const ext = m0.entries.filter(e => EXT.has(e.src)), paid = ext.filter(e => e.paid), unpaid = ext.filter(e => !e.paid), loose = ctxLoose(m0);
  const ys = [...new Set(D.ic_budgets.map(b => Number(b.year)).filter(Boolean))].sort();
  const pick = new Set(paid.map(kOf));
  const after = () => { const leg = {}; paid.forEach(e => { if (pick.has(kOf(e))) leg[kOf(e)] = 1; }); return split(m0.entries.map(e => ({ ...e })), {}, leg, loose.map(e => ({ ...e }))); };
  const tbl = () => { const a = after(); return X.table([{ h: 'السنة', v: r => `<b class="num">${r.y}</b>` }, { h: 'المعتمد', n: 1, v: r => f2(r.b.A) },
      { h: 'المصروف (قبل ← بعد)', n: 1, v: r => `${f2(r.b.spent)} ← <b>${f2(r.a.spent)}</b>` }, { h: 'الالتزامات (قبل ← بعد)', n: 1, v: r => `${f2(r.b.com)} ← <b>${f2(r.a.com)}</b>` },
      { h: 'الرصيد المتاح (قبل ← بعد)', n: 1, v: r => `${f2(r.b.A - r.b.spent - r.b.com)} ← <b>${f2(r.a.A - r.a.spent - r.a.com)}</b>` },
      { h: 'بانتظار تأكيدك', n: 1, v: r => f2(a.pend.filter(e => e.year === r.y).reduce((s, e) => s + e.amount, 0)) }],
    ys.map(y => ({ y, b: agg(y, m0.entries), a: agg(y, a.out) }))); };
  const row = e => `<label class="fl-ck"><input type="checkbox" data-k="${esc(kOf(e))}" ${pick.has(kOf(e)) ? 'checked' : ''}><span><b>${esc(e.title)}</b><small class="hint"> · ${esc(SRC_L[e.src])} · <span class="num">${esc(e.date)}</span>${e.lineId ? ' · ' + esc(lineL(e.lineId)) : ''}</small></span><b class="num">${f2(e.amount)}</b></label>`;
  openModal('تسوية المصروفات وتفعيل آلية التأكيد', `<div class="fl-rc">
      <p>الآلية الجديدة: العمليات المسددة من المشتريات والعهدة تصل «بانتظار تأكيدك» وما تُخصم قبل التأكيد. هذه معاينة فقط، وما يتغير شي قبل الاعتماد.</p>
      <div id="rcT">${tbl()}</div>
      <h4>1. عمليات مسددة ومحتسبة حاليًا (${paid.length} · ${f2(paid.reduce((s, e) => s + e.amount, 0))} ريال)</h4>
      <p class="hint">المحددة تبقى معتمدة كسجل سابق بمبالغها الحالية. إلغاء تحديد أي عملية يلزم مراجعتها، وبتنتقل لـ«بانتظار التأكيد».</p>
      <div class="fl-ckl">${paid.map(row).join('') || '<p class="hint">لا يوجد</p>'}</div>
      <h4>2. عمليات معتمدة وغير مسددة في المشتريات (${unpaid.length} · ${f2(unpaid.reduce((s, e) => s + e.amount, 0))} ريال)</h4>
      <p class="hint">تخرج من الالتزامات، لأن طلب الشراء غير المسدد ما يُعتبر مصروفًا. لما تُسدد تصل لك للتأكيد.</p>
      <ul class="fl-ul">${unpaid.map(e => `<li>${esc(e.title)} · <span class="num">${f2(e.amount)}</span></li>`).join('') || '<li class="hint">لا يوجد</li>'}</ul>
      <h4>3. حركات عهدة غير مربوطة (${loose.length} · ${f2(loose.reduce((s, e) => s + e.amount, 0))} ريال)</h4>
      <p class="hint">ما كانت محتسبة، وتصل لـ«بانتظار التأكيد».</p>
      <ul class="fl-ul">${loose.map(e => `<li>${esc(e.title)} · <span class="num">${f2(e.amount)}</span></li>`).join('') || '<li class="hint">لا يوجد</li>'}</ul>
      <p class="hint">المصروفات المقفلة والتاريخية وحركات الصرف المباشرة ما تتأثر. ما يتغير أي سجل في المشتريات أو العهدة.</p></div>`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إلغاء</button>${can('ic') ? '<button class="btn pri" id="rcGo" type="button">اعتماد التسوية وتفعيل الآلية</button>' : ''}</span>`, m => {
      $('.dlg', m) && $('.dlg', m).classList.add('wide');
      $$('[data-k]', m).forEach(c => c.onchange = () => { if (c.checked) pick.add(c.dataset.k); else pick.delete(c.dataset.k); $('#rcT', m).innerHTML = tbl(); });
      const go = $('#rcGo', m); if (go) go.onclick = async () => {
        go.disabled = true;
        const legacy = {}; paid.forEach(e => { if (pick.has(kOf(e))) legacy[kOf(e)] = { a: e.amount, t: String(e.title).slice(0, 120), d: e.date || '', b: e.budgetId || '', l: e.lineId || '' }; });
        try { await S.db.doc('hrConfig/icSpend').set(JSON.parse(JSON.stringify({ active: true, activeFrom: today(), legacy, at: X.nowISO(), by: S.uid || '', legacyN: Object.keys(legacy).length })));
          I.audit && I.audit('ic', 'المصروفات', 'تفعيل آلية التأكيد', `${Object.keys(legacy).length} عملية سابقة معتمدة`);
          closeModal(); toast('تم تفعيل آلية التأكيد', 'good'); } catch (e) { go.disabled = false; toast('تعذّر الحفظ. التأكد من صلاحيتك.', 'bad'); }
      };
    });
}
function reconActive() {
  const c = cfg(), f = I.M().icf || { rec: [], ex: [] };
  openModal('تسوية المصروفات', `<p>آلية التأكيد مفعلة منذ <b class="num">${esc(c.activeFrom || '')}</b>، و<b class="num">${num(c.legacyN) || Object.keys(c.legacy || {}).length}</b> عملية سابقة معتمدة كسجل سابق.</p>
    ${recHtml(f.rec)}
    <h4>المستبعدة (لا تخص التواصل الداخلي)</h4>${X.table([{ h: 'البيان', v: e => esc(e.title) }, { h: 'المصدر', v: e => esc(SRC_L[e.src]) }, { h: 'المبلغ', n: 1, v: e => f2(e.amount) }, { h: '', nw: 1, v: e => can('ic') ? `<button class="btn sm" data-un="${esc(kOf(e))}">إرجاع للتأكيد</button>` : '' }], f.ex, { empty: 'لا يوجد' })}`,
    `<span class="actions">${X.can('sys') ? '<button class="btn" id="rcOff" type="button">إيقاف الآلية</button>' : ''}</span><span class="actions"><button class="btn" data-close type="button">إغلاق</button></span>`, m => {
      $('.dlg', m) && $('.dlg', m).classList.add('wide');
      bindRec(m);
      $$('[data-un]', m).forEach(b => b.onclick = () => { const e = f.ex.find(x => kOf(x) === b.dataset.un); if (e) setState(e, '', 'إرجاع للتأكيد').then(closeModal); });
      const off = $('#rcOff', m); if (off) off.onclick = async () => { if (!await confirmBox('إيقاف آلية التأكيد يرجع الاحتساب للطريقة السابقة (كل عمليات المشتريات والعهدة تُحتسب تلقائيًا). التأكيدات المحفوظة تبقى. متابعة؟', 'إيقاف')) return;
        try { await S.db.doc('hrConfig/icSpend').set(JSON.parse(JSON.stringify({ ...c, active: false, offAt: X.nowISO(), offBy: S.uid || '' }))); toast('تم إيقاف الآلية'); } catch (e) {} };
    });
}
const REC_L = { amt: 'تغيّر المبلغ في المصدر بعد التأكيد', unpaid: 'لم تعد مسددة في المصدر', gone: 'أُلغيت أو حُذفت من المصدر' };
function recHtml(rec) {
  if (!rec.length) return '';
  return `<div class="banner warn">${ico('alert')}<span><b>تنبيهات تسوية (${rec.length})</b>: عمليات مؤكدة تغيّرت في مصدرها. المبلغ المؤكد يبقى محتسبًا حتى تتم مراجعتها.</span></div>
    ${X.table([{ h: 'العملية', v: r => `<b>${esc(r.e.title)}</b><div class="hint">${esc(SRC_L[r.e.src] || '')}</div>` }, { h: 'التنبيه', v: r => `<span class="chip warn">${esc(REC_L[r.why])}</span>${r.why === 'amt' ? `<div class="hint num">${f2(r.from)} ← ${f2(r.to)}</div>` : ''}` },
      { h: '', nw: 1, v: r => can('ic') ? `<span class="al-acts">${r.why === 'amt' ? `<button class="btn sm" data-ra="${esc(r.k)}">اعتماد المبلغ الجديد</button>` : ''}<button class="btn sm" data-rx="${esc(r.k)}">إلغاء الاحتساب</button></span>` : '' }], rec)}`;
}
function bindRec(m) {
  const f = I.M().icf || { rec: [] }, find = k => f.rec.find(r => r.k === k);
  $$('[data-ra]', m).forEach(b => b.onclick = async () => { const r = find(b.dataset.ra); if (!r) return; await I.save('ic_archive', confDoc(r.e, { conf: 'ok', confAmt: r.to, confTitle: r.e.title, confDate: r.e.date || '', confAt: X.nowISO(), confBy: S.uid || '' }), 'تسوية مبلغ: ' + r.e.title).catch(() => {}); closeModal(); });
  $$('[data-rx]', m).forEach(b => b.onclick = async () => { const r = find(b.dataset.rx); if (!r) return; if (!await confirmBox(`إلغاء احتساب «${r.e.title}» من ميزانية التواصل الداخلي؟`, 'إلغاء الاحتساب')) return; setState(r.e, 'no', 'إلغاء احتساب'); });
}

/* ---------- صفحة المصروفات (4 تبويبات) ---------- */
const OLD = PAGES['ic-spend'];
if (OLD) PAGES['ic-spend-adv'] = OLD;   // العرض التفصيلي والأدوات المتقدمة (من «المزيد»)
const TABS = [['in', 'بانتظار التأكيد'], ['ord', 'أوامر الصرف'], ['ok', 'المصروفات المعتمدة'], ['old', 'السجل السابق']];
const pg = 'ic-spend';
const chip = (c, l) => `<span class="chip ${c}">${esc(l)}</span>`;
const kpi = (l, v, sub, cls = '', icon = 'wallet') => `<div class="fl-k ${cls}"><span class="fl-ki" aria-hidden="true">${ico(icon)}</span><span class="fl-kl">${esc(l)}</span><b class="num">${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;

PAGES[pg] = {
  html() {
    load();
    const y = S.year, act = active(), fn = fin(y), tab = TABS.some(t => t[0] === F(pg, 'tab')) ? F(pg, 'tab') : 'in', ed = can('ic'), q = F(pg, 'q');
    const rows = P.spRows(y), pend = pendList(y).filter(e => X.match(q, e.title, e.invoice, empName(e), lineL(e.lineId)));
    const orders = D.ic_requests.filter(r => (Number((D.ic_budgets.find(b => b.id === r.budgetId) || {}).year) || yOf(r.date)) === y && !r.custId && !r.poId && !r.procId && r.status !== 'rejected' && !I.spClosed('ic', r.id))
      .filter(r => X.match(q, r.title, r.orderNo, r.beneficiary, r.note)).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const okRows = rows.filter(r => r.counted && !r.closed && !r.hist && (r.src !== 'ic' || r.st === 'paid') && X.match(q, r.title, r.emp, r.vendor, r.no, r.invRaw));
    const oldRows = rows.filter(r => (r.closed || r.hist) && X.match(q, r.title, r.emp, r.vendor, r.no));
    const exL = (I.M().icf || { ex: [] }).ex.filter(e => e.year === y);
    const rec = (I.M().icf || { rec: [] }).rec.filter(r => r.e.year === y || !r.e.year);
    const ordOpen = orders.filter(r => r.status !== 'paid');
    const cnt = { in: act ? pendList(y).length : 0, ord: ordOpen.length, ok: okRows.length, old: oldRows.length };
    const more = `<details class="fl-more"><summary class="btn">المزيد ${ico('menu')}</summary><div class="fl-menu" role="menu">
        <button type="button" data-act="recon">${ico('shield')}تسوية المصروفات${act ? '' : ' وتفعيل الآلية'}</button>
        <button type="button" data-act="adv" data-id="cur">${P.ic2('cols')}العرض التفصيلي وتخصيص الأعمدة</button>
        <button type="button" data-act="adv" data-id="xl">${ico('download')}تصدير Excel وPDF</button>
        ${ed ? `<button type="button" data-act="adv" data-id="close">${P.ic2('lock')}الإقفال المالي</button>` : ''}
        <button type="button" data-act="adv" data-id="log">سجل الإقفالات</button>
        <button type="button" data-act="adv" data-id="fix">معالجة التكرار والملاحظات</button>
        ${ed ? `<button type="button" data-act="adv" data-id="hist">${P.ic2('hist')}المصروفات التاريخية</button>` : ''}
        ${ed ? `<a href="#ic-import" role="menuitem">${ico('upload')}استيراد Excel</a>` : ''}
        ${X.can('sys') ? `<a href="#sys-audit" role="menuitem">سجل التعديلات</a>` : ''}</div></details>`;
    const top = `<div class="fl-kpis">
        ${kpi('الميزانية المعتمدة', f2(fn.A), fn.A ? `${fn.appr.length} ميزانية معتمدة` : 'لا توجد ميزانية معتمدة', '', 'doc')}
        ${kpi('المصروفات المسددة المؤكدة', f2(fn.spent), '', 'good', 'check')}
        ${kpi('الالتزامات المحجوزة', f2(fn.com), 'أوامر صرف معتمدة غير مسددة', fn.com ? 'warn' : '', 'clock')}
        ${kpi('الرصيد المتاح', f2(fn.avail), fn.cons === null ? '' : `الاستهلاك ${Math.round(fn.cons)}%`, 'hero' + (fn.avail < 0 ? ' neg' : ''), 'coin')}
        ${kpi('بانتظار التأكيد', f2(fn.pendS), act ? `${fn.pend.length} عملية` : 'الآلية غير مفعلة', fn.pendS ? 'warn' : '', 'bell')}
        ${kpi('الرصيد المتوقع بعد التأكيد', f2(fn.expected), '', fn.expected < 0 ? 'bad' : '', 'line')}</div>
      <details class="fl-how"><summary>طريقة الحساب</summary><p>${(() => { const pr = pre(y); return pr.s > 0.005 ? `المصروفات السابقة للاعتماد (بدون ميزانية معتمدة أو تاريخية): ${f2(pr.s)} ريال في ${pr.n} حركة، تظهر في «السجل السابق» ولا تُخصم من الرصيد.<br>` : ''; })()}الرصيد المتاح = الميزانية المعتمدة − المصروفات المسددة المؤكدة − الالتزامات المعتمدة غير المسددة.<br>الرصيد المتوقع = الرصيد المتاح − المبالغ المسددة الواردة بانتظار تأكيدك على نفس الميزانية.<br>نسبة الاستهلاك = (المؤكد + الالتزامات) ÷ المعتمد. مصروفات ما قبل الاعتماد (التاريخية) ومصروفات ميزانية المشتريات ما تدخل.</p></details>`;
    const sel = S.flSel || (S.flSel = new Set());
    let body = '';
    if (tab === 'in') {
      if (!act) body = `<section class="card fl-empty"><h3>آلية التأكيد غير مفعلة بعد</h3><p>حاليًا تُحتسب عمليات المشتريات والعهدة تلقائيًا كما كانت. مراجعة شاشة التسوية (قبل/بعد) واعتمادها لتفعيل «بانتظار التأكيد».</p><button class="btn pri" data-act="recon">${ico('shield')}مراجعة التسوية</button></section>`;
      else {
        const ch = pend.filter(e => sel.has(kOf(e)));
        body = `${rec.length ? `<section class="card fl-rec">${recHtml(rec)}</section>` : ''}
          ${pend.length ? `<div class="fl-bar">${ed ? `<label class="fl-ck0"><input type="checkbox" data-act="selAll" ${ch.length === pend.length ? 'checked' : ''}> تحديد الكل</label>` : ''}${ch.length ? `<b>${ch.length} محددة · <span class="num">${f2(ch.reduce((s, e) => s + e.amount, 0))}</span> ريال</b><button class="btn sm pri" data-act="bulk">تأكيد جماعي</button>` : ''}</div>` : ''}
          <div class="fl-list">${pend.map(e => inCard(e, sel, ed)).join('') || `<section class="card fl-empty">${ico('check')}<h3>ما فيه عمليات بانتظار تأكيدك</h3><p class="hint">العمليات المسددة من المشتريات والعهدة تظهر هنا تلقائيًا.</p></section>`}</div>
          ${exL.length ? `<p class="hint mt">${exL.length} عملية مستبعدة (لا تخص التواصل الداخلي) · <button class="lnk" data-act="recon">عرض</button></p>` : ''}`;
      }
    } else if (tab === 'ord') {
      body = `<section class="card">${X.table([
        { h: 'رقم الأمر', nw: 1, v: r => `<b class="num">${esc(r.orderNo || r.number || '—')}</b>` },
        { h: 'البيان', v: r => `<b>${esc(r.title)}</b>${r.beneficiary && !String(r.title).includes(r.beneficiary) ? `<div class="hint">${esc(r.beneficiary)}</div>` : ''}` },
        { h: 'البند', v: r => r.lineId ? esc(lineL(r.lineId)) : chip('mut', 'خارج الميزانية') }, { h: 'التاريخ', nw: 1, v: r => `<span class="num">${esc(r.date || '—')}</span>` },
        { h: 'المبلغ', n: 1, v: r => f2(r.amount) },
        { h: 'الحالة', nw: 1, v: r => r.status === 'paid' ? chip('good', 'مسدد') : r.status === 'draft' ? chip('mut', 'مسودة') : chip('warn', 'معتمد · بانتظار السداد') },
        { h: '', nw: 1, v: r => `<span class="al-acts">${ed && I.IC_COUNT.has(r.status) && r.status !== 'paid' ? `<button class="btn sm pri" data-act="paid" data-id="${esc(r.id)}">تأكيد السداد</button>` : ''}<button class="btn sm" data-act="ord" data-id="${esc(r.id)}">فتح</button></span>` }],
        orders, { empty: 'لا توجد أوامر صرف', total: ['', 'الإجمالي (المعتمد والمسدد)', '', '', f2(orders.filter(r => I.IC_COUNT.has(r.status)).reduce((s, r) => s + num(r.amount), 0)), '', ''] })}</section>`;
    } else {
      const list = tab === 'ok' ? okRows : oldRows;
      body = `<section class="card">${X.table([
        { h: 'التاريخ', nw: 1, v: r => `<span class="num">${esc(r.date || '—')}</span>` },
        { h: 'البيان', v: r => `<b>${esc(r.title)}</b>${r.emp ? `<div class="hint">${esc(r.emp)}</div>` : ''}` },
        { h: 'المصدر', nw: 1, v: r => chip('mut', r.src === 'ic' ? (D.ic_requests.find(x => x.id === r.id) || {}).kind === 'order' ? 'أمر صرف' : 'صرف مباشر' : r.src === 'po' ? 'المشتريات' : r.src === 'cust' ? 'العهدة' : 'طلب شراء') },
        { h: 'البند', v: r => r.budgetId ? (r.lineId ? esc(lineL(r.lineId)) : chip('warn', 'بدون بند')) : chip('mut', 'خارج الميزانية') },
        { h: 'المبلغ', n: 1, v: r => f2(r.amount) },
        { h: 'الحالة', nw: 1, v: r => r.closed ? chip('mut', 'مقفل') : r.hist ? chip('mut', 'تاريخي') : r.paid ? chip('good', 'مسدد مؤكد') : chip('warn', 'ملتزم به') },
        { h: '', nw: 1, v: r => `<button class="btn sm" data-act="open" data-id="${esc(r.key)}">فتح</button>` }],
        list.sort((a, b) => String(b.date).localeCompare(String(a.date))), { empty: tab === 'ok' ? 'لا توجد مصروفات معتمدة' : 'لا يوجد سجل سابق', total: ['', 'الإجمالي', '', '', f2(list.reduce((s, r) => s + r.amount, 0)), '', ''] })}</section>`;
    }
    return head(`المصروفات ${y}`, '', `${more}${ed ? `<button class="btn pri" data-act="newOrd">${ico('plus')}أمر صرف مباشر</button>` : ''}`) + top +
      `<div class="fl-tabs" role="tablist">${TABS.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-act="tab" data-id="${k}">${esc(l)}${cnt[k] ? ` <span class="fl-n ${k === 'in' ? 'hot' : ''}">${cnt[k]}</span>` : ''}</button>`).join('')}</div>
      <div class="filters">${X.search(pg, 'بحث بالبيان أو الموظف أو الرقم')}</div>${body}`;
  },
  mount(root) {
    X.bindFilters(root, pg);
    const y = S.year, findP = k => pendList(y).find(e => kOf(e) === k);
    const md = $('.fl-more', root); if (md) document.addEventListener('click', ev => { if (md.open && !md.contains(ev.target)) md.open = false; }, { once: false });
    onAct(root, {
      tab: id => { setF(pg, 'tab', id); render(); },
      newOrd: () => orderForm({}),
      ord: id => orderForm(D.ic_requests.find(r => r.id === id)),
      paid: id => markPaid(D.ic_requests.find(r => r.id === id)),
      recon: () => reconDlg(),
      cf: k => { const e = findP(k); if (e) confirmDlg(e); },
      no: async k => { const e = findP(k); if (e && await confirmBox(`«${e.title}» لا تخص التواصل الداخلي؟ تُستبعد وما تُحتسب، ويبقى سجلها في المشتريات أو العهدة كما هو.`, 'استبعاد')) setState(e, 'no', 'استبعاد'); },
      later: k => { const e = findP(k); if (e) setState(e, e.later ? '' : 'later', e.later ? 'إرجاع للتأكيد' : 'مراجعة لاحقًا'); },
      src: k => { const e = findP(k); if (e) openSrc(e); },
      pick: (k, el) => { const s = S.flSel || (S.flSel = new Set()); if (el.checked) s.add(k); else s.delete(k); render(); },
      selAll: (_, el) => { const s = S.flSel || (S.flSel = new Set()); pendList(y).forEach(e => { if (el.checked) s.add(kOf(e)); else s.delete(kOf(e)); }); render(); },
      bulk: () => { const s = S.flSel || new Set(); bulkDlg(pendList(y).filter(e => s.has(kOf(e)))); },
      open: k => { const i = k.indexOf(':'), src = k.slice(0, i), id = k.slice(i + 1); if (src === 'ic') { const r = D.ic_requests.find(x => x.id === id); if (r && r.kind === 'order') orderForm(r); else I.icReqForm(r); } else if (src === 'po') I.poView(id); else if (src === 'cust') I.custView(id); else if (src === 'pr') I.prView(id); },
      adv: id => { const m = { cur: 'cur', xl: 'cur', close: 'cur', log: 'cur', fix: 'fix', hist: 'hist' }; setF(pg, 'tab', m[id] || 'cur'); S._advAct = id; location.hash = 'ic-spend-adv'; }
    });
    bindRec(root);
  }
};
function inCard(e, sel, ed) {
  const k = kOf(e), em = empName(e);
  return `<article class="fl-in ${e.later ? 'later' : ''}">
    ${ed ? `<input type="checkbox" class="fl-pick" data-act="pick" data-id="${esc(k)}" ${sel.has(k) ? 'checked' : ''} aria-label="تحديد ${esc(e.title)}">` : ''}
    <div class="fl-in-b"><div class="fl-in-t"><b>${esc(e.title)}</b>${e.later ? chip('mut', 'مراجعة لاحقًا') : ''}</div>
      <div class="fl-in-m"><span>${esc(SRC_L[e.src])}</span><span class="num">${esc(e.date || '—')}</span>${noOf(e) !== '—' ? `<span class="num">${esc(noOf(e))}</span>` : ''}${vendorOf(e) ? `<span>${esc(vendorOf(e))}</span>` : ''}${em ? `<span>${ico('users')}${esc(em)}</span>` : ''}</div>
      <div class="fl-in-m">${chip('good', 'مسدد من المصدر')}${chip('warn', 'بانتظار تأكيد الاحتساب')}${e.lineId ? `<span class="fl-sug">البند المقترح: <b>${esc(lineL(e.lineId))}</b></span>` : chip('mut', 'بدون بند مقترح')}</div></div>
    <div class="fl-in-a"><b class="fl-amt num">${f2(e.amount)}<small> ريال</small></b>
      <div class="al-acts">${ed ? `<button class="btn sm pri" data-act="cf" data-id="${esc(k)}">${ico('check')}تأكيد</button>` : ''}
        <details class="fl-more sm"><summary class="btn sm" aria-label="إجراءات أخرى">${ico('menu')}</summary><div class="fl-menu">
          ${ed ? `<button type="button" data-act="cf" data-id="${esc(k)}">تعديل البند أو ربط بموظف</button><button type="button" data-act="later" data-id="${esc(k)}">${e.later ? 'إرجاع لقائمة التأكيد' : 'مراجعة لاحقًا'}</button><button type="button" data-act="no" data-id="${esc(k)}">لا يخص التواصل الداخلي</button>` : ''}
          <button type="button" data-act="src" data-id="${esc(k)}">العملية الأصلية والمرفقات</button></div></details></div></div></article>`;
}

/* العرض التفصيلي القديم: زر رجوع، وفتح الأداة المطلوبة من «المزيد» */
if (OLD) PAGES['ic-spend-adv'] = { html() { return `<p class="fl-back"><a href="#ic-spend" class="btn sm">‹ رجوع للمصروفات</a> <span class="hint">العرض التفصيلي والأدوات المتقدمة</span></p>` + OLD.html(); },
  mount(root) { OLD.mount(root); const a = S._advAct; S._advAct = ''; const map = { xl: 'xl', close: 'closeDlg', log: 'log', hist: 'histDlg' }; if (a && map[a] && root._act && root._act[map[a]]) setTimeout(() => root._act[map[a]](), 0); } };

window.ICF = { gate, fin, pre, load, active, cfg, orderForm, confirmDlg, pendList, reconDlg, markPaid, ORDER_T, f2, isOrder, confDoc, empGuess, isBdLine, SRC_L, noOf };
})();
