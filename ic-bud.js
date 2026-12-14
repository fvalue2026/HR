/* إعداد واعتماد الميزانية: صفحة وحدة بثلاث خطوات تجمع «تخطيط الميزانية» و«طلب اعتماد الميزانية» السابقين.
   1) الإعداد: السنة والفترة والبنود والعدد وتكلفة الوحدة والإجمالي التلقائي (يُحفظ تلقائيًا كمسودة).
   2) مراجعة الخطاب: يتحدث من البنود، والمقدمة قابلة للتعديل، وPDF وطباعة.
   3) الاعتماد والحفظ: التاريخ واسم المعتمد ورقم الاعتماد والتوقيع ورابط المستند، وتنتقل للميزانيات والبنود.
   الميزانية المعتمدة ما تتعدل إلا باعتماد جديد موثق (إلغاء الاعتماد لإدارة النظام كما كان، ويبقى في السجل).
   ومستندات الاعتماد (أساسي، إضافي، تعديل، مناقلة، داعم) روابط خاصة لـ OneDrive أو SharePoint داخل سجل الميزانية،
   وإضافتها ما تغيّر أي مبلغ. ما فيه مجموعة بيانات جديدة ولا تعديل على firestore.rules. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic;
if (!X || !I || !I.letterData) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, head, ico, onAct, toast, can, render, F, setF, openModal, closeModal, confirmBox } = X;
const OPLAN = PAGES['ic-plan'], OREQ = PAGES['ic-request'], OSETUP = PAGES['ic-setup'];
if (!OPLAN || !OREQ || !OSETUP) return;
const PG = 'ic-budget';
const f2 = v => num(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const isAppr = b => !!b && (b.status === 'approved' || b.status === 'closed' || !!b.approval);
const lines = b => D.ic_lines.filter(l => l.budgetId === b.id).sort((a, c) => (a.order ?? 99) - (c.order ?? 99));
const DOC_T = { base: 'اعتماد أساسي', add: 'اعتماد إضافي', amend: 'تعديل', transfer: 'مناقلة', support: 'مستند داعم' };
const okUrl = u => /^https:\/\//i.test(String(u || '').trim());
const dlUrl = u => /sharepoint\.com|1drv\.ms|onedrive/i.test(u) ? u + (u.includes('?') ? '&' : '?') + 'download=1' : u;
/* يقطع رأس الصفحة (page-head) من HTML صفحة قديمة عشان نستخدم محتواها داخل الخطوة */
const body = s => { const i = s.indexOf('<div class="page-head">'); if (i < 0) return s; const a = s.indexOf('<div class="actions">', i), e = s.indexOf('</div></div>', a); return e < 0 ? s : s.slice(0, i) + s.slice(e + 12); };

/* ---------- القائمة: «إعداد واعتماد الميزانية» بدل الصفحتين ---------- */
(() => {
  const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g) return;
  const at = g.items.findIndex(i => i.k === 'ic-plan');
  const it = { k: PG, l: 'إعداد واعتماد الميزانية', i: 'list', d: 'الإعداد والخطاب والاعتماد' };
  g.items = g.items.filter(i => i.k !== 'ic-request' && i.k !== 'ic-plan');
  g.items.splice(at < 0 ? g.items.length : at, 0, it);
  if (I.navSync) I.navSync();
})();

/* ---------- الصفحة ---------- */
function curB(y) {
  const bs = D.ic_budgets.filter(b => Number(b.year) === y);
  const id = F(PG, 'b');
  return bs.find(b => b.id === id) || bs.find(b => b.status === 'proposed' || b.status === 'draft') || bs.find(b => b.status === 'approved') || bs[0] || null;
}
const STEPS = [['1', 'الإعداد'], ['2', 'مراجعة الخطاب'], ['3', 'الاعتماد والحفظ']];
PAGES[PG] = {
  html() {
    const y = S.year, b = curB(y), ed = can('ic');
    const step = STEPS.some(s => s[0] === I.tabOf(PG, '1')) ? I.tabOf(PG, '1') : '1';
    const bs = D.ic_budgets.filter(x => Number(x.year) === y);
    const sel = bs.length ? `<select class="inp" id="bdSel" aria-label="الميزانية">${bs.map(x => `<option value="${esc(x.id)}" ${b && x.id === b.id ? 'selected' : ''}>${esc(x.label)} · ${esc(I.B_ST[x.status] || x.status || '')}</option>`).join('')}</select>` : '';
    const acts = sel + (ed ? `<button class="btn" data-act="newB">${ico('plus')}مسودة ميزانية</button>` : '');
    if (!b) return head(`إعداد واعتماد الميزانية ${y}`, 'البدء بمسودة ميزانية للسنة.', acts) + `<div class="card empty">لا توجد ميزانية لسنة ${y}.${ed ? ' النقر على «مسودة ميزانية».' : ''}</div>`;
    const ap = isAppr(b), total = lines(b).reduce((s, l) => s + num(l.amount), 0);
    const stepper = `<ol class="bd-steps" role="tablist">${STEPS.map(([k, l], i) => `<li><button type="button" role="tab" aria-selected="${k === step}" class="${k === step ? 'on' : ''} ${Number(k) < Number(step) || (ap && k !== '3') ? 'done' : ''}" data-act="step" data-id="${k}"><span class="num">${i + 1}</span>${esc(l)}</button></li>`).join('')}</ol>`;
    const info = `<div class="bd-info"><span><small>السنة</small><b class="num">${esc(b.year)}</b></span><span><small>الفترة</small><b class="num">${esc(b.start || '—')} ← ${esc(b.end || '—')}</b></span><span><small>الحالة</small>${I.stChip(I.B_ST, b.status, ['approved'], ['closed'])}</span><span><small>الإجمالي</small><b class="num">${f2(ap && b.approval && b.approval.snapshot ? b.approval.snapshot.total : total)}</b></span>
      ${ed && !ap ? `<button type="button" class="btn sm" data-act="editB">${ico('edit')}السنة والفترة والمقدمة</button>` : ''}</div>`;
    let main = '';
    if (step === '1') main = step1(b, ap);
    else if (step === '2') main = step2(b, ap);
    else main = step3(b, ap);
    return head(`إعداد واعتماد الميزانية ${y}`, 'ثلاث خطوات: الإعداد، ثم مراجعة الخطاب، ثم الاعتماد والحفظ.', acts) + stepper + info +
      (ap && step !== '3' ? `<div class="banner warn">${ico('alert')}<span>الميزانية معتمدة؛ البنود للعرض فقط، وأي تعديل يحتاج اعتماد جديد موثق. ${esc(I.apDiff(b))}</span></div>` : '') + main;
  },
  mount(root) {
    const y = S.year, b = curB(y), step = I.tabOf(PG, '1');
    if (b && step === '1' && !isAppr(b)) OPLAN.mount(root);
    if (b && step === '2') { setF('ic-request', 'b', b.id); OREQ.mount(root); }
    const base = root._act || {};
    const s = $('#bdSel', root); if (s) s.onchange = () => { setF(PG, 'b', s.value); render(); };
    onAct(root, { ...base,
      step: id => { I.setTab(PG, id); render(); },
      next: id => { I.setTab(PG, id); render(); },
      newB: () => { I.budgetForm({}); },
      editB: () => { if (b && !isAppr(b)) I.budgetForm(b); },
      approve: () => approve(root, b),
      unsign: () => I.unsignBudget(b),
      toSetup: () => { setF('ic-setup', 'b', b.id); location.hash = 'ic-setup'; }
    });
    if (b && step === '3' && !isAppr(b) && can('ic') && window.BC && window.BC.sigPad) { const cv = $('#apC', root); if (cv) requestAnimationFrame(() => { root._pad = window.BC.sigPad(cv); const x = $('#apX', root); if (x) x.onclick = () => root._pad && root._pad.clear(); }); }
  }
};

/* الخطوة 1: جدول البنود (نفس آلية «تخطيط الميزانية»: الحفظ عند الخروج من الخانة، والمبلغ = العدد × الوحدة) */
function step1(b, ap) {
  const ls = lines(b), ed = can('ic') && !ap, all = I.annivs(Number(b.year));
  const elig = l => { for (const [k, re] of Object.entries(I.ENT_LINE)) if (re.test(l.name)) { const r = all.filter(a => a.kind === k); return { n: r.length, exp: r.reduce((s, a) => s + a.amount, 0) }; } return null; };
  const inp = (l, k, n) => ed ? `<input class="inp pl-inp${n ? ' num' : ''}" id="pl_${esc(k)}_${esc(l.id)}" data-pl="${k}" data-id="${esc(l.id)}" value="${esc(l[k] ?? '')}" aria-label="${esc({ name: 'اسم البند', qty: 'العدد', unit: 'تكلفة الوحدة', amount: 'المبلغ' }[k])} — ${esc(l.name)}">` : (k === 'amount' ? f2(l[k]) : esc(l[k] ?? ''));
  return `<section class="card"><div class="card-h"><h3>البنود<small>${ed ? 'يُحفظ تلقائيًا كمسودة عند الخروج من الخانة' : 'للعرض'}</small></h3></div>
    ${X.table([{ h: 'البند', v: l => ed ? inp(l, 'name') : `<b>${esc(l.name)}</b>` }, { h: 'العدد', v: l => inp(l, 'qty') }, { h: 'تكلفة الوحدة', v: l => inp(l, 'unit') }, { h: 'الإجمالي', n: 1, v: l => inp(l, 'amount', 1) },
      { h: 'المستحقون', n: 1, v: l => { const e = elig(l); return e ? `${e.n} <span class="hint">· ${fmt(e.exp)}</span>` : '<span class="hint">—</span>'; } },
      { h: '', v: l => ed ? `<span class="actions" style="flex-wrap:nowrap">${(() => { const e = elig(l); return e && Math.abs(num(l.amount) - e.exp) >= 1 ? `<button class="btn sm" data-act="fix" data-id="${esc(l.id)}">مطابقة المستحقين</button>` : ''; })()}<button class="btn sm danger" data-act="del" data-id="${esc(l.id)}" aria-label="حذف ${esc(l.name)}">${ico('trash')}</button></span>` : '' }],
      ls, { empty: 'لا توجد بنود بعد', total: ['الإجمالي', '', '', f2(ls.reduce((s, l) => s + num(l.amount), 0)), '', ''] })}
    <div class="pad bd-foot">${ed ? `<button class="btn" data-act="add" data-id="${esc(b.id)}">${ico('plus')}إضافة بند</button>` : '<span></span>'}<button class="btn pri" data-act="next" data-id="2">التالي: مراجعة الخطاب ‹</button></div></section>`;
}
/* الخطوة 2: الخطاب (من صفحة الطلب السابقة بدون رأسها واختيار الميزانية) */
function step2(b, ap) {
  setF('ic-request', 'b', b.id);
  const h = body(OREQ.html());
  return `<div class="bd-acts">${!ap && can('ic') ? `<button class="btn" data-act="edit">${ico('edit')}تعديل المقدمة والملاحظات</button>` : ''}<button class="btn" data-act="copy">نسخ النص</button><button class="btn" data-act="print">${ico('file')}طباعة</button><button class="btn" data-act="pdf">${ico('download')}PDF</button>
    <span style="flex:1"></span><button class="btn pri" data-act="next" data-id="3">التالي: الاعتماد ‹</button></div>${h}`;
}
/* الخطوة 3: الاعتماد والحفظ، أو ملخص الاعتماد إذا كانت معتمدة */
function step3(b, ap) {
  if (ap) {
    const a = b.approval || {}, docs = Array.isArray(b.approvalDocs) ? b.approvalDocs : [], hist = Array.isArray(b.approvalHistory) ? b.approvalHistory : [];
    return `<section class="card"><div class="card-h"><h3>الاعتماد</h3><span class="actions">${S.isOwner && can('ic') && b.approval ? '<button class="btn danger sm" data-act="unsign">إلغاء الاعتماد (لاعتماد جديد)</button>' : ''}<button class="btn pri sm" data-act="toSetup">الميزانيات والبنود ‹</button></span></div>
      <div class="pad"><dl class="kv bd-kv"><dt>المعتمد</dt><dd>${esc(a.name || '—')}${a.title ? ' · ' + esc(a.title) : ''}</dd><dt>تاريخ الاعتماد</dt><dd class="num">${esc(b.approvedOn || String(a.at || '').slice(0, 10) || '—')}</dd>
        <dt>رقم الاعتماد</dt><dd class="num">${esc(b.approvalNo || a.no || '—')}</dd><dt>المبلغ المعتمد</dt><dd class="num">${f2(b.amount)} ريال</dd><dt>المستندات</dt><dd>${docs.length ? `${docs.length} مستند` : 'لا يوجد'} · <button type="button" class="lnk" data-act="toSetup"><b>عرضها</b></button></dd></dl>
        ${hist.length ? `<details class="mt"><summary>اعتمادات سابقة ملغاة (${hist.length})</summary><ul>${hist.map(h => `<li>${esc(h.name || '')} · <span class="num">${esc(String(h.at || '').slice(0, 10))}</span> · <span class="num">${f2(h.snapshot ? h.snapshot.total : 0)}</span> ريال · أُلغي <span class="num">${esc(String(h.cancelledAt || '').slice(0, 10))}</span></li>`).join('')}</ul></details>` : ''}</div></section>`;
  }
  if (!can('ic')) return '<div class="card empty">الاعتماد لفريق التواصل الداخلي.</div>';
  const { total } = I.letterData(b);
  return `<section class="card"><div class="card-h"><h3>اعتماد «${esc(b.label)}»<small>الإجمالي <b class="num">${f2(total)}</b> ريال</small></h3></div>
    <form class="form pad" id="apF" novalidate onsubmit="return false">
      <label class="f"><span>تاريخ الاعتماد *</span><input class="inp" type="date" id="apD" value="${today()}"></label>
      <label class="f"><span>رقم الاعتماد</span><input class="inp" id="apNo" value="${esc(b.approvalNo || '')}" autocomplete="off"></label>
      <label class="f"><span>اسم جهة الاعتماد / المعتمد *</span><input class="inp" id="apN" value="${esc(b.signName || '')}" autocomplete="off"></label>
      <label class="f"><span>المسمى</span><input class="inp" id="apT" value="الرئيس التنفيذي"></label>
      <label class="f full"><span>رابط مستند الاعتماد الموقّع (OneDrive أو SharePoint)</span><input class="inp" id="apU" type="url" dir="ltr" placeholder="https://" autocomplete="off"><span class="hint">رابط خاص بصلاحية الشركة. الملف نفسه ما يُرفع للنظام.</span></label>
      <div class="f full"><span>التوقيع</span><canvas id="apC" class="sig-pad" aria-label="مساحة التوقيع"></canvas><span class="hint">التوقيع بالإصبع أو الفأرة، أو إرفاق رابط المستند الموقّع بدل التوقيع. <button type="button" class="btn sm" id="apX">مسح</button></span></div>
    </form>
    <div class="pad bd-foot"><span class="hint">يُحفظ الخطاب كما هو الآن، وتصير الحالة «معتمدة»، وتنتقلين للميزانيات والبنود.</span><button class="btn pri" type="button" data-act="approve">${ico('check')}اعتماد وحفظ</button></div></section>`;
}
async function approve(root, b) {
  if (!b || !can('ic') || isAppr(b)) return;
  const date = $('#apD', root).value, no = $('#apNo', root).value.trim(), name = $('#apN', root).value.trim(), title = $('#apT', root).value.trim(), url = $('#apU', root).value.trim(), pad = root._pad;
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) { toast('اختيار تاريخ الاعتماد.', 'bad'); return; }
  if (!name) { toast('إدخال اسم المعتمد.', 'bad'); return; }
  if (url && !okUrl(url)) { toast('رابط المستند لازم يبدأ بـ https://', 'bad'); return; }
  const sig = pad && !pad.isEmpty() ? pad.data() : '';
  if (!sig && !url) { toast('التوقيع أو إضافة رابط المستند الموقّع.', 'bad'); return; }
  const cur = D.ic_budgets.find(x => x.id === b.id) || b, d = I.letterData({ ...cur, approval: null }), at = X.nowISO();
  if (!await confirmBox(`اعتماد «${cur.label}» بإجمالي ${f2(d.total)} ريال بتاريخ ${date}؟ بعد الاعتماد ما تتعدل البنود إلا باعتماد جديد.`, 'اعتماد')) return;
  const approval = { name, title, sig, at, by: S.uid || '', no, date, docUrl: url,
    snapshot: { lines: d.ls.map(l => ({ id: l.id, name: l.name || '', qty: l.qty ?? '', unit: l.unit ?? '', amount: num(l.amount) })), total: d.total, intro: d.intro, letterTo: d.st.letterTo || '', letterFrom: d.st.letterFrom || '' } };
  const docs = [...(Array.isArray(cur.approvalDocs) ? cur.approvalDocs : []), ...(url ? [{ id: X.newId('ad'), type: 'base', title: 'خطاب الاعتماد الأساسي', url, date, no, at, by: S.uid || '' }] : [])];
  try {
    await I.save('ic_budgets', { ...cur, status: 'approved', approvedOn: date, approvalNo: no, amount: d.total, approval, approvalDocs: docs }, cur.label);
    I.audit && I.audit('ic', 'ميزانية', 'اعتماد', cur.label, `المعتمد: ${name}${no ? ' · رقم ' + no : ''} · ${f2(d.total)} ريال`);
    if (pad && pad.stop) pad.stop();
    toast('تم اعتماد الميزانية', 'good'); setF('ic-setup', 'b', cur.id); location.hash = 'ic-setup';
  } catch (e) {}
}

/* ---------- الميزانيات والبنود: ملخص الميزانية ومستندات الاعتماد ---------- */
function setupPanel(b) {
  const y = Number(b.year), ic = I.icYear(y), bb = ic.byB[b.id] || { spent: 0, committed: 0 }, A = num(b.amount), ap = isAppr(b);
  const left = A - bb.spent - bb.committed, cons = ap && A ? (bb.spent + bb.committed) / A * 100 : null;
  const docs = Array.isArray(b.approvalDocs) ? b.approvalDocs : [];
  const kv = (l, v, c = '') => `<div class="bd-k ${c}"><small>${esc(l)}</small><b class="num">${v}</b></div>`;
  return `<section class="card bd-panel"><div class="card-h"><h3>${esc(b.label)} ${I.stChip(I.B_ST, b.status, ['approved'], ['closed'])}<small class="num">${esc(b.year)} · ${esc(b.start || '')} ← ${esc(b.end || '')}</small></h3>
      ${can('ic') && !ap ? `<button class="btn sm" data-act="toPrep">${ico('list')}إعداد واعتماد</button>` : ''}</div>
    <div class="bd-ks">${kv(ap ? 'المعتمد' : 'المقترح', f2(A))}${kv('الفعلي المسدد', f2(bb.spent), 'good')}${kv('الالتزامات', f2(bb.committed), 'warn')}${kv('المتبقي', f2(left), left < 0 ? 'bad' : '')}${kv('الاستهلاك', cons === null ? '—' : Math.round(cons) + '%')}
      ${kv('تاريخ الاعتماد', esc(b.approvedOn || '—'))}${kv('رقم الاعتماد', esc(b.approvalNo || (b.approval && b.approval.no) || '—'))}</div>
    <div class="card-h bd-dh"><h3>مستندات الاعتماد<small>${docs.length}</small></h3>${can('ic') ? `<button class="btn sm" data-act="addDoc">${ico('link')}إضافة مستند</button>` : ''}</div>
    ${docs.length ? X.table([{ h: 'النوع', v: d => `<span class="chip co">${esc(DOC_T[d.type] || d.type)}</span>`, nw: 1 }, { h: 'المستند', v: d => `<b>${esc(d.title || '')}</b>${d.no ? `<div class="hint">رقم ${esc(d.no)}</div>` : ''}${d.note ? `<div class="hint">${esc(d.note)}</div>` : ''}` },
      { h: 'تاريخ المستند', v: d => `<span class="num">${esc(d.date || '—')}</span>`, nw: 1 },
      { h: '', nw: 1, v: d => `<span class="actions" style="flex-wrap:nowrap"><button class="btn sm" data-act="pvDoc" data-id="${esc(d.id)}">معاينة</button><button class="btn sm" data-act="opDoc" data-id="${esc(d.id)}">فتح</button><button class="btn sm" data-act="dlDoc" data-id="${esc(d.id)}" aria-label="تنزيل">${ico('download')}</button>${can('ic') ? `<button class="btn sm" data-act="rmDoc" data-id="${esc(d.id)}" aria-label="حذف الرابط">${ico('trash')}</button>` : ''}</span>` }], docs)
      : `<div class="empty">ما فيه مستندات. إضافة روابط خطابات الاعتماد السابقة (PDF على OneDrive أو SharePoint).</div>`}</section>`;
}
PAGES['ic-setup'] = {
  html() {
    const s = OSETUP.html(), b = setupB(); if (!b) return s;
    const i = s.indexOf('<div class="grid g12">');
    return i < 0 ? s + setupPanel(b) : s.slice(0, i) + setupPanel(b) + s.slice(i);
  },
  mount(root) {
    OSETUP.mount(root);
    const base = root._act || {}, b = setupB(), ap = isAppr(b) && !(S.isOwner && b && !b.approval);   // معتمدة قديمة بدون توقيع: المالك يعدّلها كالسابق
    const docOf = id => (b && Array.isArray(b.approvalDocs) ? b.approvalDocs : []).find(d => d.id === id);
    const blocked = () => toast('الميزانية معتمدة؛ تعديل البنود والمبالغ يحتاج اعتماد جديد موثق.', 'bad');
    onAct(root, { ...base,
      /* الميزانية المعتمدة: البنود للعرض، وتعديل البيانات العامة فقط (الاسم والمصدر والملاحظات) */
      newL: () => ap ? blocked() : base.newL(),
      editB: () => ap ? metaForm(b) : base.editB(),
      open: id => { if (ap && String(id).startsWith('l:')) { const l = D.ic_lines.find(x => x.id === id.slice(2)); if (l) lineView(l); return; } base.open(id); },
      toPrep: () => { setF(PG, 'b', b.id); I.setTab(PG, '1'); location.hash = PG; },
      addDoc: () => docForm(b),
      pvDoc: id => { const d = docOf(id); if (d) preview(d); },
      opDoc: id => { const d = docOf(id); if (d && okUrl(d.url)) window.open(d.url, '_blank', 'noopener,noreferrer'); },
      dlDoc: id => { const d = docOf(id); if (d && okUrl(d.url)) window.open(dlUrl(d.url), '_blank', 'noopener,noreferrer'); },
      rmDoc: async id => { const d = docOf(id); if (!d) return; if (!await confirmBox(`حذف رابط «${d.title}» من الميزانية؟ الملف نفسه ما يتأثر.`, 'حذف')) return;
        const cur = D.ic_budgets.find(x => x.id === b.id); try { await I.save('ic_budgets', { ...cur, approvalDocs: (cur.approvalDocs || []).filter(x => x.id !== id) }, cur.label); } catch (e) {} }
    });
  }
};
function setupB() { const bs = D.ic_budgets, id = F('ic-setup', 'b') || (bs.find(b => Number(b.year) === S.year) || bs[0] || {}).id; return bs.find(x => x.id === id) || null; }
function metaForm(b) {
  I.openForm({ title: 'بيانات الميزانية المعتمدة', value: { ...b }, readonly: !can('ic'), note: 'المبلغ والحالة والفترة ما تتعدل بعد الاعتماد.',
    fields: [{ k: 'label', l: 'الاسم', req: 1, full: 1 }, { k: 'source', l: 'المصدر', full: 1 }, { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => { const cur = D.ic_budgets.find(z => z.id === b.id) || b; return I.save('ic_budgets', { ...cur, label: x.label, source: x.source || '', note: x.note || '' }, x.label); } });
}
function lineView(l) {
  openModal(l.name, `<div class="banner warn">${ico('alert')}<span>البند في ميزانية معتمدة؛ للعرض فقط.</span></div><dl class="kv"><dt>العدد</dt><dd>${esc(l.qty || '—')}</dd><dt>تكلفة الوحدة</dt><dd>${esc(l.unit || '—')}</dd><dt>المبلغ</dt><dd class="num">${f2(l.amount)} ريال</dd></dl>`);
}
function docForm(b) {
  const v = { id: X.newId('ad'), type: b.approval || (b.approvalDocs || []).some(d => d.type === 'base') ? 'support' : 'base', title: '', url: '', date: '', no: '', note: '' };
  I.openForm({ title: 'إضافة مستند اعتماد', value: v, note: 'إضافة المستند ما تغيّر مبلغ الميزانية ولا حالتها.',
    fields: [{ k: 'type', l: 'النوع', t: 'select', o: Object.entries(DOC_T) }, { k: 'date', l: 'تاريخ المستند', t: 'date' }, { k: 'title', l: 'العنوان', req: 1, full: 1 },
      { k: 'url', l: 'الرابط (OneDrive أو SharePoint)', req: 1, full: 1, hint: 'رابط خاص يبدأ بـ https://، والملف يبقى في مكانه' }, { k: 'no', l: 'رقم المستند' }, { k: 'note', l: 'ملاحظة', t: 'textarea', full: 1 }],
    onSave: x => {
      if (!okUrl(x.url)) { toast('الرابط لازم يبدأ بـ https://', 'bad'); throw new Error('url'); }
      const cur = D.ic_budgets.find(z => z.id === b.id) || b;
      return I.save('ic_budgets', { ...cur, approvalDocs: [...(Array.isArray(cur.approvalDocs) ? cur.approvalDocs : []), { id: x.id, type: x.type, title: String(x.title).trim(), url: String(x.url).trim(), date: x.date || '', no: x.no || '', note: x.note || '', at: X.nowISO(), by: S.uid || '' }] }, cur.label);
    } });
}
/* معاينة داخل اللوحة: OneDrive وSharePoint قد يمنعون العرض المضمّن حسب إعداد الرابط، فيظهر زر الفتح دائمًا */
function preview(d) {
  if (!okUrl(d.url)) return;
  const src = /sharepoint\.com/i.test(d.url) && !/action=embedview/i.test(d.url) ? d.url + (d.url.includes('?') ? '&' : '?') + 'action=embedview' : d.url;
  openModal(d.title || 'مستند', `<iframe class="bd-pv" src="${esc(src)}" title="${esc(d.title || 'مستند')}" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups allow-downloads"></iframe>
    <p class="hint">إذا ما ظهرت المعاينة، فتح الرابط مباشرة (يحتاج تسجيل الدخول بحساب الشركة).</p>`,
    `<span></span><span class="actions"><a class="btn" href="${esc(dlUrl(d.url))}" target="_blank" rel="noopener noreferrer">${ico('download')}تنزيل</a><a class="btn pri" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">فتح</a></span>`, m => { $('.dlg', m).classList.add('wide'); });
}

window.ICB = { isAppr, DOC_T, docForm, setupPanel };
})();
