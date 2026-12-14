/* الموظفون والاستحقاقات (مبسطة): 4 تبويبات — سجل الموظفين، أعياد الميلاد، مكافأة الاستقرار، تكريم سنوات الخدمة.
   الاستحقاق يتحدث تلقائيًا من الصرف: المسدد المؤكد «تم الصرف»، وأمر الصرف المعتمد غير المسدد «بانتظار السداد».
   الربط بالموظف بمعرّفه (empId). مطابقة الصرف السابق بمعاينة قبل الحفظ، بدون تكرار، وتقبل أكثر من فاتورة للاستحقاق.
   ما تتغير أي بيانات إلا بعد ضغط «ربط المحدد». ملف الموظف ورحلته (ic-journey.js) باقية كما هي. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic;
if (!X || !I || !I.entPending) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, ico, onAct, toast, can, render, openModal, closeModal } = X;
const PG = 'ic-employees';
const TABS = [['emp', 'سجل الموظفين', 'users'], ['birthday', 'أعياد الميلاد', 'gift'], ['y1', 'مكافأة الاستقرار', 'coin'], ['svc', 'تكريم سنوات الخدمة', 'star']];
const KINDS = { birthday: ['birthday'], y1: ['y1'], svc: ['y5', 'y10'] };
const f2 = v => num(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const SRC = { ic: 'صرف مباشر', po: 'المشتريات', cust: 'العهدة', pr: 'طلب شراء' };
const tabNow = () => { const t = I.tabOf(PG, 'emp'); return KINDS[t] || t === 'emp' ? t : 'emp'; };

/* حالة الاستحقاق ومصدر صرفه */
function stOf(a, y) {
  const all = I.entReqs(a, y), paid = all.filter(I.entIsPaid), wait = paid.length ? [] : all;
  const k = paid.length ? 'paid' : wait.length ? 'wait' : a.date < today() ? 'due' : 'up';
  return { k, paid, wait, amt: (paid.length ? paid : wait).reduce((s, r) => s + num(r.amount), 0) };
}
const ST = { paid: ['تم الصرف', 'good'], wait: ['بانتظار السداد', 'warn'], due: ['مستحق — لم يُنفذ', 'bad'], up: ['قادم', 'mut'] };
const refOf = r => r.src ? `${SRC[r.src] || r.src} · ${String(r.title || '').split(' · ')[0]}` : `${r.orderNo ? r.orderNo : SRC.ic}${r.kind === 'order' ? ' · أمر صرف' : ''}`;
const srcHtml = s => [...s.paid, ...s.wait].map(r => `<div class="hint"><span class="num">${esc(refOf(r))}</span> · <span class="num">${esc(r.paidDate || r.date || '')}</span> · <span class="num">${f2(r.amount)}</span></div>`).join('');

function entTab(t) {
  const y = S.year, kinds = KINDS[t], rows = I.annivs(y).filter(a => kinds.includes(a.kind)).sort((a, b) => a.date.localeCompare(b.date)).map(a => ({ a, s: stOf(a, y) }));
  const n = k => rows.filter(r => r.s.k === k).length, sum = k => rows.filter(r => r.s.k === k).reduce((s, r) => s + r.s.amt, 0);
  const st = X.F(PG, 'est');
  const vis = rows.filter(r => !st || r.s.k === st);
  const tile = (k, l, v, sub) => `<button type="button" class="en-t ${st === k ? 'on' : ''} ${k}" data-act="est" data-id="${k}" aria-pressed="${st === k}"><span>${esc(l)}</span><b class="num">${v}</b><small>${sub}</small></button>`;
  const ro = !can('ic');
  return `<div class="en-tiles">${tile('', 'المستحقون', rows.length, `في ${y}`)}${tile('paid', 'تم الصرف', n('paid'), `${f2(sum('paid'))} ريال`)}${tile('wait', 'بانتظار السداد', n('wait'), `${f2(sum('wait'))} ريال`)}${tile('due', 'مستحق ولم يُنفذ', n('due'), 'مر موعده')}${tile('up', 'قادم', n('up'), 'خلال السنة')}</div>
    <section class="card">${X.table([
      { h: 'التاريخ', v: r => `<span class="num">${esc(r.a.date)}</span>${kinds.length > 1 ? `<div class="hint">${esc(I.ENT_K[r.a.kind])}</div>` : ''}`, nw: 1 },
      { h: 'الموظف', v: r => `<b>${esc(r.a.emp.name)}</b><div class="hint">${esc([r.a.emp.dept, r.a.emp.empNo ? '#' + r.a.emp.empNo : ''].filter(Boolean).join(' · '))}</div>` },
      { h: 'المبلغ', n: 1, v: r => r.s.amt ? f2(r.s.amt) : num(r.a.amount) ? `<span class="hint">${f2(r.a.amount)} تقديري</span>` : '<span class="hint">—</span>' },
      { h: 'الحالة', v: r => `<span class="chip ${ST[r.s.k][1]}">${ST[r.s.k][0]}</span>${srcHtml(r.s)}` },
      { h: '', v: r => ro ? '' : r.s.k === 'wait' && r.s.wait.some(q => q.kind === 'order') ? `<button class="btn sm" data-act="pay" data-id="${esc(r.s.wait.find(q => q.kind === 'order').id)}">${ico('check')}تم السداد</button>`
        : r.s.k === 'due' || r.s.k === 'up' ? `<button class="btn sm" data-act="ord" data-id="${esc(r.a.kind + '|' + r.a.emp.id)}">${ico('plus')}أمر صرف</button>` : '' }
    ], vis, { empty: 'لا يوجد مستحقون', click: r => r.a.emp.id, total: ['الإجمالي', `${vis.length} مستحق`, f2(vis.reduce((s, r) => s + r.s.amt, 0)), '', ''] })}</section>`;
}

PAGES[PG] = {
  html() {
    const y = S.year, t = tabNow();
    const act = can('ic') ? (t === 'emp' ? `<button class="btn" data-act="xl">${ico('download')}Excel</button>${I.addBtn('ic', 'new', 'موظف')}`
      : `<button class="btn" data-act="match">${ico('link')}مطابقة الصرف السابق</button>`) : '';
    return X.head(`الموظفون والاستحقاقات ${y}`, 'الاستحقاق يتحدث تلقائيًا بعد تأكيد الصرف المسدد.', act) +
      `<div class="fl-tabs" role="tablist">${TABS.map(([k, l]) => `<button type="button" role="tab" aria-selected="${t === k}" class="${t === k ? 'on' : ''}" data-act="tab" data-id="${k}">${esc(l)}</button>`).join('')}</div>` +
      (t === 'emp' ? I.empListHtml() : entTab(t));
  },
  mount(root) {
    X.bindFilters(root, PG);
    const prof = id => { const e = D.ic_employees.find(x => x.id === id); if (!e) return; if (window.ICJ) window.ICJ.profile(e); else I.empForm(e); };
    onAct(root, {
      tab: id => { I.setTab(PG, id); X.setF(PG, 'est', ''); render(); },
      est: id => { X.setF(PG, 'est', id); render(); },
      open: prof, new: () => I.empForm({}),
      ord: id => { const [k, e] = id.split('|'); orderFor(k, e); },
      pay: id => { const r = D.ic_requests.find(x => x.id === id); if (r && window.ICF) window.ICF.markPaid(r); },
      match: () => matchDlg(),
      xl: () => I.exportXlsx(`استحقاقات-${S.year}.xlsx`, Object.keys(I.ENT_K).map(kk => [I.ENT_K[kk], I.annivs(S.year).filter(a => a.kind === kk).map(a => { const s = stOf(a, S.year); return { 'التاريخ': a.date, 'الموظف': a.emp.name, 'الرقم': a.emp.empNo || '', 'الإدارة': a.emp.dept || '', 'المبلغ': s.amt || '', 'الحالة': ST[s.k][0], 'المصدر': [...s.paid, ...s.wait].map(refOf).join('، ') }; })]))
    });
  }
};

/* أمر صرف من الاستحقاق: النوع والموظف والمبلغ جاهزة */
function orderFor(kind, empId) {
  if (!window.ICF) { toast('أوامر الصرف غير متاحة', 'bad'); return; }
  const a = I.annivs(S.year).find(x => x.kind === kind && x.emp.id === empId);
  window.ICF.orderForm({ entKind: kind, empId, amount: a && num(a.amount) ? num(a.amount) : undefined, note: a ? `${I.ENT_K[kind]} · ${a.date}` : '' });
}

/* مطابقة الصرف السابق: يقترح ربط حركات صرف مسددة غير مربوطة بموظف باستحقاق مستحق لنفس الموظف والنوع */
function candidates(y) {
  const used = new Set(), out = [];
  const ents = I.annivs(y).filter(a => I.ENT_K[a.kind] && !I.entPaid(a, y));
  const pool = [
    ...D.ic_requests.filter(r => r.status === 'paid' && !r.empId && yOf(r.date || '') === y).map(r => ({ src: 'ic', id: r.id, r, title: r.title || '', name: r.beneficiary || '', line: r.lineId, amount: num(r.amount), date: r.date || '' })),
    ...I.M().entries.filter(e => e.src !== 'ic' && e.paid && !e.empId && (e.date ? yOf(e.date) : e.year) === y).map(e => ({ src: e.src, id: e.id, e, title: e.title || '', name: e.empName || '', line: e.lineId, amount: num(e.amount), date: e.date || '' }))];
  for (const c of pool) {
    const nm = c.name || (I.empFromDesc ? I.empFromDesc(c.title) : ''), m = nm ? I.empMatchName(nm) : null;
    if (!m) continue;
    const txt = I.lineName(c.line) + ' ' + c.title;
    const a = ents.find(x => x.emp.id === m.id && I.ENT_LINE[x.kind].test(txt));
    if (!a) continue;
    const key = c.src + ':' + c.id; if (used.has(key)) continue; used.add(key);
    out.push({ ...c, a, key });
  }
  return out;
}
function matchDlg() {
  if (!can('ic')) return;
  const y = S.year, list = candidates(y);
  const tot = list.reduce((s, c) => s + c.amount, 0);
  openModal('مطابقة الصرف السابق بالاستحقاقات', `<p class="hint">حركات صرف مسددة ومحتسبة في ${y} وما هي مربوطة بموظف، وبيانها أو بندها يطابق استحقاق مستحق لنفس الموظف. مراجعة وتحديد المطلوب؛ الربط يحفظ الموظف فقط وما يغير المبلغ أو الميزانية، والحركة ما تُربط مرتين. الاستحقاق يقبل أكثر من فاتورة.</p>
    ${list.length ? X.table([
      { h: '<input type="checkbox" id="mtAll" checked aria-label="تحديد الكل">', v: c => `<input type="checkbox" class="mtC" value="${esc(c.key)}" checked aria-label="تحديد">` },
      { h: 'الاستحقاق', v: c => `<b>${esc(I.ENT_K[c.a.kind])}</b><div class="hint"><span class="num">${esc(c.a.date)}</span></div>` },
      { h: 'الموظف', v: c => esc(c.a.emp.name) },
      { h: 'حركة الصرف', v: c => `${esc(c.title)}<div class="hint">${esc(SRC[c.src] || c.src)} · <span class="num">${esc(c.date)}</span> · ${esc(I.lineName(c.line) || 'بدون بند')}</div>` },
      { h: 'المبلغ', n: 1, v: c => f2(c.amount) }], list, { total: ['', 'الإجمالي', `${list.length} حركة`, '', f2(tot)] }) : '<div class="empty">ما فيه حركات تحتاج مطابقة.</div>'}`,
    `<span></span><span class="actions"><button class="btn" data-close type="button">إغلاق</button>${list.length ? `<button class="btn pri" id="mtGo" type="button">${ico('link')}ربط المحدد</button>` : ''}</span>`, m => {
      const all = $('#mtAll', m); if (all) all.onchange = () => $$('.mtC', m).forEach(c => { c.checked = all.checked; });
      const go = $('#mtGo', m); if (!go) return;
      go.onclick = async () => {
        const keys = new Set($$('.mtC:checked', m).map(c => c.value)), sel = list.filter(c => keys.has(c.key));
        if (!sel.length) { toast('تحديد حركة واحدة على الأقل', 'bad'); return; }
        go.disabled = true;
        const ops = sel.map(c => c.src === 'ic'
          ? { col: 'ic_requests', data: { ...c.r, empId: c.a.emp.id, beneficiary: c.r.beneficiary || c.a.emp.name } }
          : { col: 'ic_archive', data: window.ICF.confDoc(c.e, { empId: c.a.emp.id, empName: c.a.emp.name }) });
        try {
          await I.writeMany(ops.map(o => ({ col: o.col, data: JSON.parse(JSON.stringify({ ...o.data, updatedAt: X.nowISO(), updatedBy: S.uid || '' })) })), 'جارٍ الربط');
          I.audit && I.audit('ic', 'الاستحقاقات', 'مطابقة الصرف السابق', `${sel.length} حركة · ${f2(sel.reduce((s, c) => s + c.amount, 0))} ريال`);
          closeModal(); toast(`تم ربط ${sel.length} حركة`, 'good');
        } catch (e) { go.disabled = false; }
      };
    });
}

window.ICEN = { stOf, candidates, matchDlg, orderFor };
})();
