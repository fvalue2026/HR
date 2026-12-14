/* الفعاليات والتقويم: ملف متكامل لكل فعالية، 8 حالات، عرض بالقائمة والبطاقات وKanban والتقويم الشهري والسنوي،
   والحضور ونسبة المشاركة، وتكرار الفعاليات للسنة القادمة بدون مصروفاتها أو حالاتها.
   الحقول الجديدة كلها اختيارية؛ الفعاليات القديمة تشتغل زي ما هي. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, head, ico, onAct, toast, can, render, F, setF, search, sel, match, bindFilters, openModal, closeModal, confirmBox } = X;
const EV_ST = I.EV_ST, OLD = PAGES['ic-events'];
/* ترتيب الحالات في لوحة Kanban، ولونها */
const FLOW = ['planned', 'prep', 'pending', 'ready', 'done', 'closed', 'postponed', 'cancelled'];
const ST_C = { planned: 'mut', prep: 'co', pending: 'warn', ready: 'co', done: 'good', closed: 'good', postponed: 'warn', cancelled: 'bad' };
const stChip = s => `<span class="chip ${ST_C[s] || 'mut'}">${esc(EV_ST[s] || s || '—')}</span>`;
const EV_TYPES = ['مناسبة وطنية', 'مناسبة إسلامية', 'يوم عالمي', 'مناسبة مؤسسية', 'مناسبة موظفين'];
const PRIOS = ['عالية', 'متوسطة', 'منخفضة'];
const LINK_T = { design: 'تصميم', photo: 'صور', invoice: 'فاتورة', quote: 'عرض سعر', report: 'تقرير', survey: 'استبيان', other: 'أخرى' };
const isDone = I.evIsDone;
const PR_TXT = { new: 'جديد', approved: 'معتمد', ordered: 'صدر أمر شراء' };

/* أرقام الفعالية: المخطط والفعلي والملتزم والتوفير والمشاركة */
function evNums(e) {
  const c = I.eventCost(e.id), act = c.filter(x => x.paid).reduce((a, x) => a + x.amount, 0) || num(e.costSpent), com = c.filter(x => !x.paid).reduce((a, x) => a + x.amount, 0);
  const plan = num(e.planBudget) || num(e.estCost);
  const save = isDone(e) && plan > 0 && act > 0 ? plan - act : null;
  const tg = num(e.targetCount), at = e.attendees === '' || e.attendees === undefined || e.attendees === null ? null : num(e.attendees);
  return { c, act, com, plan, save, saveP: save === null ? null : save / plan * 100, tg, at, part: tg > 0 && at !== null ? at / tg * 100 : null };
}
const tasksOf = e => Array.isArray(e.tasks) ? e.tasks : [];
const linksOf = e => Array.isArray(e.evLinks) ? e.evLinks : [];
const prsOf = e => D.pr_requests.filter(p => p.eventId === e.id);
const pct = v => v === null ? '—' : Math.round(v) + '%';

/* ---------- نموذج الفعالية (إضافة وتعديل) ---------- */
function form(rec) {
  const isNew = !rec.id;
  const v = isNew ? { id: X.newId('e'), name: '', date: '', type: 'يوم عالمي', priority: 'متوسطة', status: 'planned', estCost: '', planBudget: '', idea: '', goal: '', owner: '', audience: '', targetCount: '', attendees: '', apologies: '', execution: '', vendor: '', note: '', lessons: '', recommendations: '', hijri: '', nameEn: '', budgetId: '', lineId: '', ...rec } : { goal: '', owner: '', audience: '', targetCount: '', attendees: '', apologies: '', lessons: '', recommendations: '', ...rec };
  I.openForm({
    title: isNew ? 'فعالية جديدة' : 'تعديل الفعالية', value: v, readonly: !can('ic') || rec.status === 'closed',
    note: rec.status === 'closed' ? 'الفعالية مكتملة ومقفلة: للعرض فقط. أعيدي فتحها من ملف الفعالية للتعديل.' : '',
    fields: [{ k: 'name', l: 'اسم الفعالية', req: 1 }, { k: 'nameEn', l: 'الاسم بالإنجليزية' }, { k: 'date', l: 'تاريخ التنفيذ', t: 'date', req: 1 }, { k: 'hijri', l: 'التاريخ الهجري' },
      { k: 'type', l: 'النوع', t: 'select', o: [...new Set([...EV_TYPES, v.type].filter(Boolean))].map(t => [t, t]) }, { k: 'priority', l: 'الأولوية', t: 'select', o: PRIOS.map(p => [p, p]) },
      { k: 'status', l: 'الحالة', t: 'select', o: Object.entries(EV_ST).filter(([k]) => k !== 'closed' || v.status === 'closed') }, { k: 'owner', l: 'المسؤول عن التنفيذ' },
      { k: 'audience', l: 'الفئة المستهدفة', t: 'list', o: () => ['جميع الموظفين', 'الموظفون الجدد', 'الإدارة التنفيذية', ...new Set(D.ic_employees.map(e => e.dept).filter(Boolean))] },
      { k: 'targetCount', l: 'عدد المستهدفين', t: 'number' }, { k: 'attendees', l: 'عدد الحضور', t: 'number', hint: 'يُسجّل بعد التنفيذ' }, { k: 'apologies', l: 'عدد الاعتذارات', t: 'number' },
      { k: 'planBudget', l: 'الميزانية المخططة', t: 'number', hint: 'المرجع لاحتساب الالتزام بالتكلفة' }, { k: 'estCost', l: 'التكلفة التقديرية', t: 'number' },
      { k: 'needsProc', l: 'تتطلب مشتريات؟', t: 'select', o: [['', 'لم يحدد'], ['yes', 'نعم'], ['no', 'لا']], hint: '«نعم» يفعّل تنبيه «فعالية بدون طلب شراء» قبلها بأسبوعين' },
      { k: 'budgetId', l: 'ميزانية التواصل', t: 'select', o: () => I.yBudgetOpts(0) }, { k: 'lineId', l: 'البند', t: 'select', o: x => I.lineOpts(x.budgetId) },
      { k: 'vendor', l: 'المورد', t: 'list', o: () => D.vendors.map(x => x.name) },
      { k: 'idea', l: 'الفكرة', t: 'textarea', full: 1 }, { k: 'goal', l: 'الهدف', t: 'textarea', full: 1, rows: 2 },
      { k: 'execution', l: 'ما تم تنفيذه', t: 'textarea', full: 1 }, { k: 'lessons', l: 'الدروس المستفادة', t: 'textarea', full: 1, rows: 2 }, { k: 'recommendations', l: 'التوصيات', t: 'textarea', full: 1, rows: 2 },
      { k: 'note', l: 'ملاحظات', t: 'textarea', full: 1 }],
    onSave: x => I.save('ic_events', { ...x, year: yOf(x.date), estCost: num(x.estCost), planBudget: num(x.planBudget),
      targetCount: x.targetCount === '' ? '' : num(x.targetCount), attendees: x.attendees === '' ? '' : num(x.attendees), apologies: x.apologies === '' ? '' : num(x.apologies) }, x.name),
    onDelete: isNew || rec.status === 'closed' ? null : x => I.remove('ic_events', x, x.name).then(closeModal)
  });
}

/* ---------- ملف الفعالية ---------- */
function profile(id) {
  const e = D.ic_events.find(x => x.id === id); if (!e) return;
  const n = evNums(e), ro = !can('ic') || e.status === 'closed', tasks = tasksOf(e), links = linksOf(e), prs = prsOf(e);
  const sv = window.ICS && ICS.forEvent ? ICS.forEvent(e.id) : null;
  const sec = (t, body, cls = '') => `<section class="ev-sec ${cls}"><h4>${t}</h4>${body}</section>`;
  const kv = (l, v) => `<div><span>${esc(l)}</span><b>${v}</b></div>`;
  const quotes = prs.flatMap(p => (p.quotes || []).map(q => ({ ...q, pr: p })));
  /* طلبات مكتب المشتريات المرتبطة (من الفعالية مباشرة أو بالربط من هنا) وحالتها الحالية، وأمر الشراء الصادر لها */
  const XD = I.DASH(), oprs = XD && XD.D ? (XD.D.prs || []).filter(p => I.prEventOf(p) === e.id && p.status !== 'cancelled') : [];
  const poOf = p => XD && XD.D ? (XD.D.pos || []).find(o => o.prId === p.id && o.status !== 'cancelled') : null;
  const prSt = p => { const o = poOf(p); if (o) return o.status === 'closed' ? '<span class="chip good">مقفل</span>' : o.receipt && o.receipt.date ? '<span class="chip good">مستلم</span>' : '<span class="chip co">صدر أمر شراء</span>';
    return { new: '<span class="chip mut">جديد</span>', approved: '<span class="chip co">معتمد</span>', rejected: '<span class="chip bad">مرفوض</span>' }[p.status] || `<span class="chip mut">${esc(p.status || '—')}</span>`; };
  const byLink = (src, id) => { const a = I.linkDoc(src, id); return !!(a && a.eventId === e.id); };
  const unl = (src, id) => !ro && byLink(src, id) ? (src === 'ppr' && I.prHasPO(id) ? '<span class="hint" title="صدر أمر شراء للطلب، فالربط مقفل">مقفل · صدر أمر</span>' : `<button type="button" class="btn sm" data-unl="${esc(src + ':' + id)}" title="فك الربط">فك الربط</button>`) : '';
  const oprTable = oprs.length ? X.table([{ h: 'الطلب', v: p => `<b>${esc(PROC.displayNo(p))}</b> <span class="hint">${esc(p.purpose || '')}</span>` }, { h: 'الحالة', v: prSt },
    { h: 'أمر الشراء', v: p => { const o = poOf(p); return o ? `${esc(PROC.displayNo(o))} · <span class="num">${fmt(o.total)}</span> ريال` : '<span class="hint">—</span>'; } }, { h: '', v: p => unl('ppr', p.id) }], oprs, { click: p => 'opr:' + p.id }) : '';
  const body = `<div class="ev-prof">
    <div class="ev-top">${stChip(e.status)} <span class="chip ${I.evKind(e)}">${esc(e.type || e.dept || '—')}</span> ${e.priority ? `<span class="chip mut">أولوية ${esc(e.priority)}</span>` : ''}
      ${!ro ? `<label class="ev-stl">الحالة <select class="inp" id="evSt">${Object.entries(EV_ST).filter(([k]) => k !== 'closed').map(([k, l]) => `<option value="${k}" ${k === e.status ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>` : ''}</div>
    <div class="ev-kpis">${kv('تاريخ التنفيذ', esc(dateAr(e.date) || '—'))}${kv('المسؤول', esc(e.owner || '—'))}${kv('الفئة المستهدفة', esc(e.audience || '—'))}
      ${kv('الميزانية المخططة', n.plan ? fmt(n.plan) + ' ريال' : '—')}${kv('التكلفة الفعلية', fmt(n.act) + ' ريال')}${kv('الملتزم به', fmt(n.com) + ' ريال')}${kv('المتاح', n.plan ? fmt(n.plan - n.act - n.com) + ' ريال' : '—')}
      ${kv('الفرق عن المخطط', n.save === null ? '—' : `<span dir="ltr" style="color:${n.save < 0 ? 'var(--bad)' : 'var(--good)'}">${fmt(n.save)}</span> ريال (${pct(n.saveP)})`)}${kv('المشاركة', n.part === null ? '—' : `${pct(n.part)} <small>(${fmt(n.at)} من ${fmt(n.tg)}${e.apologies ? ` · اعتذار ${fmt(e.apologies)}` : ''})</small>`)}</div>
    ${sec('الفكرة والهدف', `<p>${esc(e.idea || '—')}</p>${e.goal ? `<p><b>الهدف:</b> ${esc(e.goal)}</p>` : ''}${e.execution ? `<p><b>ما تم تنفيذه:</b> ${esc(e.execution)}</p>` : ''}`)}
    ${sec(`المهام والتجهيزات <small class="hint">${tasks.filter(t => t.done).length} من ${tasks.length}</small>`, `<ul class="ev-tasks">${tasks.map((t, i) => `<li><label><input type="checkbox" data-ti="${i}" ${t.done ? 'checked' : ''} ${ro ? 'disabled' : ''}> <span>${esc(t.t)}</span></label>${!ro ? `<button type="button" class="btn sm" data-tdel="${i}" aria-label="حذف المهمة">×</button>` : ''}</li>`).join('') || '<li class="hint">لا توجد مهام.</li>'}</ul>
      ${!ro ? `<div class="ev-add"><input class="inp" id="evTk" placeholder="مهمة أو تجهيز جديد" aria-label="مهمة جديدة"><button type="button" class="btn sm" id="evTkA">${ico('plus')}إضافة</button></div>` : ''}`)}
    ${sec('طلبات الشراء والموردين', `${oprTable}${prs.length ? X.table([{ h: 'الطلب', v: p => `<b>${esc(p.title || '—')}</b>${p.number ? ` <span class="hint">PR ${esc(p.number)}</span>` : ''}` }, { h: 'المورد', v: p => esc(p.vendor || '—') }, { h: 'المبلغ', n: 1, v: p => fmt(I.prCost(p)) }, { h: 'الاعتماد', v: p => I.stChip(I.PR_ST, p.status) }], prs, { click: p => 'pr:' + p.id }) : oprs.length ? '' : '<p class="hint">لا يوجد طلب شراء مرتبط.</p>'}
      ${quotes.length ? `<p><b>عروض الأسعار:</b> ${quotes.map(q => `${esc(q.vendor)} <span class="num">${fmt(q.price)}</span>`).join(' · ')}</p>` : ''}${e.vendor ? `<p><b>المورد:</b> ${esc(e.vendor)}</p>` : ''}`)}
    ${sec('المصروفات المرتبطة', n.c.length ? X.table([{ h: 'البيان', v: x => esc(x.title) }, { h: 'المبلغ', n: 1, v: x => fmt(x.amount) }, { h: 'الحالة', v: x => x.paid ? '<span class="chip good">مسدد</span>' : '<span class="chip warn">ملتزم به</span>' }, ...(ro ? [] : [{ h: '', v: x => x.src === 'cust' ? unl('cust', x.id) : '' }])], n.c, { click: x => x.src + ':' + x.id, total: ['الإجمالي', fmt(n.c.reduce((a, x) => a + x.amount, 0)), '', ...(ro ? [] : [''])] }) : '<p class="hint">لا توجد مصروفات مرتبطة.</p>')}
    ${sec('التصاميم والصور والفواتير', `<ul class="ev-links">${links.map((l, i) => `<li><span class="chip mut">${esc(LINK_T[l.type] || 'أخرى')}</span><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label || l.url)}</a>${!ro ? `<button type="button" class="btn sm" data-ldel="${i}" aria-label="حذف الرابط">×</button>` : ''}</li>`).join('') || '<li class="hint">لا توجد مرفقات. أضيفي رابط الملف من OneDrive أو SharePoint.</li>'}</ul>
      ${!ro ? `<div class="ev-add"><select class="inp" id="evLt" aria-label="نوع المرفق">${Object.entries(LINK_T).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><input class="inp" id="evLu" type="url" placeholder="https://…" aria-label="رابط المرفق" dir="ltr"><input class="inp" id="evLl" placeholder="الوصف (اختياري)" aria-label="وصف المرفق"><button type="button" class="btn sm" id="evLA">${ico('link')}إضافة</button></div>` : ''}`)}
    ${sec('نتائج الاستبيان', sv && sv.html ? sv.html : '<p class="hint">تظهر بعد استيراد نتائج استبيان مرتبط بهذه الفعالية.</p>')}
    ${e.lessons || e.recommendations ? sec('الدروس المستفادة والتوصيات', `${e.lessons ? `<p><b>الدروس:</b> ${esc(e.lessons)}</p>` : ''}${e.recommendations ? `<p><b>التوصيات:</b> ${esc(e.recommendations)}</p>` : ''}`) : ''}
    ${e.status === 'closed' ? `<div class="banner info">أُقفلت ${esc(dateAr((e.closedAt || '').slice(0, 10)))}${e.closedBy ? ' · ' + esc(X.who(e.closedBy)) : ''}.</div>` : ''}
  </div>`;
  const foot = `<span class="actions">${!ro ? `<button class="btn" id="dEd">${ico('edit')}تعديل</button><button class="btn" id="dIC">${ico('wallet')}إضافة صرف</button><button class="btn" id="dLPR">${ico('link')}ربط طلب سابق</button><button class="btn" id="dLC">${ico('link')}ربط مصروف عهدة</button>${window.ICJ ? `<button class="btn" id="dAt">${ico('users')}الحضور</button>` : ''}<a class="btn" href="index.html?event=${encodeURIComponent(e.id)}&title=${encodeURIComponent(e.name)}&budget=${encodeURIComponent(e.budgetId || '')}&line=${encodeURIComponent(e.lineId || '')}#new">${ico('cart')}طلب شراء</a>` : `<button class="btn" id="dEd">عرض البيانات</button>`}</span>
    <span class="actions">${e.status === 'closed' ? (S.isOwner && can('ic') ? '<button class="btn" id="dRe">إعادة فتح</button>' : '') : isDone(e) && can('ic') ? `<button class="btn pri" id="dCl">${ico('check')}إقفال الفعالية</button>` : ''}<button class="btn" data-close>إغلاق</button></span>`;
  openModal(e.name, body, foot, m => {
    $('.dlg', m).classList.add('wide');
    const upd = patch => I.save('ic_events', { ...e, ...patch }, e.name).then(() => profile(id)).catch(() => {});
    const on = (s, f) => { const el = $(s, m); if (el) el.onclick = f; };
    on('#dEd', () => form(e)); on('#dIC', () => I.icReqForm({ eventId: id, title: e.name, budgetId: e.budgetId || undefined, lineId: e.lineId || undefined }));
    on('#dAt', () => window.ICJ.attendDlg(id));
    /* ربط طلب سابق: الطلبات اللي مو مربوطة بأي فعالية (المرتبط بفعالية ثانية ما يطلع) */
    on('#dLPR', () => {
      /* الطلب اللي صدر له أمر شراء ما يطلع: ربطه يتحدد من الأمر نفسه */
      const L = XD && XD.D ? (XD.D.prs || []).filter(p => !['rejected', 'cancelled'].includes(p.status) && !I.prEventOf(p) && !I.prHasPO(p.id)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)) : [];
      if (!L.length) { toast('ما فيه طلبات شراء غير مربوطة بفعالية.'); return; }
      I.openForm({ title: 'ربط طلب شراء سابق · ' + e.name, value: { pr: '' }, note: '<span>الطلب يبقى زي ما هو في مكتب المشتريات، ويطلع هنا وفي مصروفات الفعالية. مبلغه ينحسب مرة وحدة من أمر الشراء.</span>',
        fields: [{ k: 'pr', l: 'طلب الشراء', t: 'select', o: [['', '— اختاري الطلب —'], ...L.map(p => [p.id, `${PROC.displayNo(p)} · ${p.purpose || ''} · ${p.dept || ''} · ${PR_TXT[p.status] || p.status}`])] }],
        onSave: async x => { if (!x.pr) { toast('اختاري الطلب', 'bad'); throw new Error('empty'); } await I.evLink('ppr', x.pr, e.id); toast('انربط الطلب بالفعالية'); setTimeout(() => profile(id), 300); } });
    });
    /* ربط مصروف عهدة: حركات العهدة المحتسبة للتواصل وغير المربوطة بفعالية. الربط يحدد الفعالية بس، والمبلغ ينحسب مرة وحدة من العهدة */
    on('#dLC', () => {
      const L = I.M().entries.filter(x => x.src === 'cust' && !x.eventId).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!L.length) { toast('ما فيه حركات عهدة للتواصل غير مربوطة بفعالية.'); return; }
      I.openForm({ title: 'ربط مصروف عهدة · ' + e.name, value: { tx: '' }, note: '<span>الحركة تبقى في العهدة زي ما هي، ومبلغها ينحسب مرة وحدة. الربط يضيفها لتكلفة الفعالية بس.</span>',
        fields: [{ k: 'tx', l: 'حركة العهدة', t: 'select', o: [['', '— اختاري الحركة —'], ...L.map(x => [x.id, `${x.date} · ${x.title} · ${fmt(x.amount)} ريال`])] }],
        onSave: async x => { if (!x.tx) { toast('اختاري الحركة', 'bad'); throw new Error('empty'); } await I.evLink('cust', x.tx, e.id); toast('انربطت الحركة بالفعالية'); setTimeout(() => profile(id), 300); } });
    });
    $$('[data-unl]', m).forEach(b => b.onclick = async ev => { ev.stopPropagation(); const k = b.dataset.unl, i = k.indexOf(':');
      if (!(await confirmBox('فك الربط؟ الطلب أو الحركة يبقى زي ما هو، ويطلع من هذه الفعالية بس.', 'فك الربط'))) return;
      await I.evLink(k.slice(0, i), k.slice(i + 1), ''); toast('انفك الربط'); setTimeout(() => profile(id), 300); }); on('#dCl', () => closeEv(e)); on('#dRe', () => reopenEv(e));
    const st = $('#evSt', m); if (st) st.onchange = () => upd({ status: st.value });
    $$('[data-ti]', m).forEach(c => c.onchange = () => { const t = tasks.map((x, i) => i === +c.dataset.ti ? { ...x, done: c.checked } : x); upd({ tasks: t }); });
    $$('[data-tdel]', m).forEach(b => b.onclick = () => upd({ tasks: tasks.filter((_, i) => i !== +b.dataset.tdel) }));
    on('#evTkA', () => { const v = $('#evTk', m).value.trim(); if (v) upd({ tasks: [...tasks, { t: v, done: false }] }); });
    const tk = $('#evTk', m); if (tk) tk.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); $('#evTkA', m).click(); } };
    $$('[data-ldel]', m).forEach(b => b.onclick = () => upd({ evLinks: links.filter((_, i) => i !== +b.dataset.ldel) }));
    on('#evLA', () => { const u = $('#evLu', m).value.trim(); if (!/^https?:\/\//i.test(u)) { toast('اكتبي رابطًا يبدأ بـ https://', 'bad'); return; } upd({ evLinks: [...links, { type: $('#evLt', m).value, url: u, label: $('#evLl', m).value.trim() }] }); });
    $$('[data-open]', m).forEach(r => r.addEventListener('click', () => { const k = r.dataset.open, i = k.indexOf(':'), s = k.slice(0, i), x = k.slice(i + 1);
      if (s === 'ic') I.icReqForm(D.ic_requests.find(q => q.id === x)); else if (s === 'opr') window.open(PROC.prLink(x), '_blank', 'noopener'); else if (s === 'pr') I.prView(x); else if (s === 'po') I.poView(x); else if (s === 'cust') I.custView(x); }));
  });
}

/* متطلبات الإقفال: منفذة، والحضور مسجّل، وما فيه التزامات غير مسددة، والمهام مكتملة */
function closeReqs(e) {
  const n = evNums(e), t = tasksOf(e);
  return [['الفعالية منفذة', isDone(e)], ['لا توجد التزامات غير مسددة', n.com === 0], ['المهام والتجهيزات مكتملة', t.every(x => x.done)],
    ['عدد الحضور مسجّل', n.at !== null || !n.tg], ['الدروس المستفادة أو التوصيات مكتوبة', !!(e.lessons || e.recommendations)]];
}
function closeEv(e) {
  const r = closeReqs(e), must = r.slice(0, 2).every(x => x[1]);
  openModal(`إقفال الفعالية: ${e.name}`, `<p class="hint">الإقفال يخلي الفعالية «مكتملة ومقفلة»: للعرض فقط، وتبقى في التقارير ومؤشرات الأداء. المصروفات نفسها ما تتغير.</p>
    <ul class="ev-req">${r.map(([l, ok], i) => `<li class="${ok ? 'ok' : i < 2 ? 'bad' : 'warn'}">${ok ? '✓' : i < 2 ? '✕' : '!'} ${esc(l)}${!ok && i >= 2 ? ' <span class="hint">(مستحسن)</span>' : ''}</li>`).join('')}</ul>
    ${must ? '' : '<div class="banner warn">ما يمكن الإقفال قبل اكتمال المتطلبين الأولين.</div>'}`,
    `<button class="btn" data-close>إلغاء</button><button class="btn pri" id="cGo" ${must ? '' : 'disabled'}>اعتماد الإقفال</button>`, m => {
      $('#cGo', m).onclick = async () => { try { await I.save('ic_events', { ...e, status: 'closed', closedAt: X.nowISO(), closedBy: S.uid, preCloseStatus: e.status }, e.name); I.audit('ic', 'فعالية', 'إقفال', e.name); closeModal(); toast('أُقفلت الفعالية'); } catch (er) {} };
    });
}
function reopenEv(e) {
  openModal('إعادة فتح الفعالية', `<label class="f full"><span>سبب إعادة الفتح *</span><textarea class="inp" id="roR" rows="3"></textarea></label>`, `<button class="btn" data-close>إلغاء</button><button class="btn pri" id="roGo">إعادة الفتح</button>`, m => {
    $('#roGo', m).onclick = async () => { const why = $('#roR', m).value.trim(); if (!why) { toast('اكتبي سبب إعادة الفتح.', 'bad'); return; }
      try { await I.save('ic_events', { ...e, status: e.preCloseStatus || 'done', reopenLog: [...(e.reopenLog || []), { at: X.nowISO(), by: S.uid, why }] }, e.name); I.audit('ic', 'فعالية', 'إعادة فتح', `${e.name} — ${why}`); closeModal(); toast('أُعيد فتح الفعالية'); } catch (er) {} };
  });
}

/* ---------- العروض ---------- */
const VIEWS = [['list', 'القائمة'], ['cards', 'البطاقات'], ['kanban', 'Kanban'], ['cal', 'التقويم الشهري'], ['year', 'التقويم السنوي']];
function filtered(y) {
  const pg = 'ic-events', q = F(pg, 'q'), st = F(pg, 'st'), ty = F(pg, 'ty');
  return D.ic_events.filter(e => yOf(e.date) === y && (!st || e.status === st) && (!ty || (e.type || e.dept) === ty) && match(q, e.name, e.idea, e.nameEn, e.owner)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
const filters = () => { const types = [...new Set(D.ic_events.map(e => e.type || e.dept).filter(Boolean))];
  return `<div class="filters">${search('ic-events', 'بحث بالاسم أو الفكرة أو المسؤول')}${sel('ic-events', 'st', Object.entries(EV_ST), 'كل الحالات')}${sel('ic-events', 'ty', types.map(t => [t, t]), 'كل الأنواع')}</div>`; };
const card = (e, drag) => { const n = evNums(e), tk = tasksOf(e);
  return `<article class="ev-card" data-open="${esc(e.id)}" tabindex="0" ${drag ? `draggable="true" data-drag="${esc(e.id)}"` : ''} aria-label="${esc(e.name)}">
    <div class="ev-c-h"><span class="ev-date num">${esc(e.date || '—')}</span>${stChip(e.status)}</div><b class="ev-c-t">${esc(e.name)}</b>
    <div class="ev-c-m"><span class="chip ${I.evKind(e)}">${esc(e.type || e.dept || '—')}</span>${e.owner ? `<span class="hint">${ico('users')}${esc(e.owner)}</span>` : ''}</div>
    <div class="ev-c-f"><span>${n.plan ? `المخطط <b class="num">${fmt(n.plan)}</b>` : ''}</span><span>${n.act ? `الفعلي <b class="num">${fmt(n.act)}</b>` : ''}</span>${n.part !== null ? `<span>المشاركة <b class="num">${pct(n.part)}</b></span>` : ''}${tk.length ? `<span>المهام <b class="num">${tk.filter(t => t.done).length}/${tk.length}</b></span>` : ''}</div>
    ${drag && can('ic') && e.status !== 'closed' ? `<label class="ev-mv" data-stop="1">نقل إلى <select class="inp" data-mv="${esc(e.id)}" aria-label="تغيير حالة ${esc(e.name)}">${FLOW.filter(k => k !== 'closed').map(k => `<option value="${k}" ${k === e.status ? 'selected' : ''}>${esc(EV_ST[k])}</option>`).join('')}</select></label>` : ''}</article>`; };
function cardsHtml(y) { const rs = filtered(y); return filters() + (rs.length ? `<div class="ev-cards">${rs.map(e => card(e)).join('')}</div>` : '<div class="card empty">لا توجد فعاليات لهذه السنة</div>'); }
function kanbanHtml(y) {
  const rs = filtered(y);
  return filters() + `<p class="hint">اسحبي البطاقة لعمود الحالة الجديدة، أو استخدمي قائمة «نقل إلى» داخل البطاقة. الإقفال يتم من ملف الفعالية بعد التحقق من متطلباته.</p>
    <div class="ev-kb">${FLOW.map(k => { const c = rs.filter(e => e.status === k || (k === 'planned' && !EV_ST[e.status]));
      return `<section class="ev-col" data-drop="${k}" aria-label="${esc(EV_ST[k])}"><h4>${stChip(k)}<span class="num">${c.length}</span></h4><div class="ev-col-b">${c.map(e => card(e, true)).join('') || '<p class="hint">—</p>'}</div></section>`; }).join('')}</div>`;
}
function yearHtml(y) {
  const evs = D.ic_events.filter(e => yOf(e.date) === y && e.status !== 'cancelled'), t = today();
  return `<div class="ev-year">${I.MONTHS.map((m, i) => { const mm = String(i + 1).padStart(2, '0'), es = evs.filter(e => e.date.slice(5, 7) === mm).sort((a, b) => a.date.localeCompare(b.date));
    return `<section class="ev-ym ${`${y}-${mm}` === t.slice(0, 7) ? 'now' : ''}"><h4>${esc(m)} <span class="num hint">${es.length || ''}</span></h4>${es.map(e => `<button type="button" class="ev-yi ${I.evKind(e)}" data-open="${esc(e.id)}"><span class="num">${e.date.slice(8)}</span>${esc(e.name)}${isDone(e) ? ' ✓' : ''}</button>`).join('') || '<p class="hint">—</p>'}</section>`; }).join('')}</div>`;
}

PAGES['ic-events'] = {
  html() {
    const y = S.year, tv = I.tabOf('ic-events', 'list'), view = VIEWS.some(v => v[0] === tv) ? tv : 'list';
    const evs = D.ic_events.filter(e => yOf(e.date) === y && e.status !== 'cancelled'), done = evs.filter(isDone), t = today();
    const late = evs.filter(e => !isDone(e) && e.status !== 'postponed' && e.date < t), up = evs.filter(e => !isDone(e) && e.date >= t);
    const withPart = done.map(evNums).filter(n => n.part !== null), part = withPart.length ? withPart.reduce((a, n) => a + n.at, 0) / withPart.reduce((a, n) => a + n.tg, 0) * 100 : null;
    const sv = done.map(evNums).filter(n => n.save !== null), svA = sv.reduce((a, n) => a + n.save, 0);
    const stat = (l, v, s, tone = '') => `<div class="card stat ${tone}"><div class="val">${v}</div><div class="lbl">${esc(l)}</div>${s ? `<div class="delta">${s}</div>` : ''}</div>`;
    return head(`الفعاليات والتقويم ${y}`, 'ملف متكامل لكل فعالية: التجهيز والميزانية والحضور والمرفقات والنتائج.',
        (can('ic') ? `<button class="btn" data-act="copyY">${ico('cal')}تكرار للسنة القادمة</button>` : '') + I.addBtn('ic', 'newCo', 'مناسبة للشركة') + I.addBtn('ic', 'newEv', 'فعالية')) +
      `<div class="ev-stats">${stat('المخطط لها', evs.length, 'بدون الملغاة')}${stat('المنفذة', done.length, evs.length ? Math.round(done.length / evs.length * 100) + '% من المخطط' : '')}${stat('القادمة', up.length, up[0] ? esc(up.sort((a, b) => a.date.localeCompare(b.date))[0].name) : '')}
        ${stat('المتأخرة', late.length, late.length ? 'مر تاريخها ولم تُسجّل منفذة' : 'لا يوجد', late.length ? 'bad' : '')}${stat('نسبة المشاركة', pct(part), part === null ? 'سجّلي الحضور في الفعاليات المنفذة' : `${withPart.length} فعالية`)}${stat('التوفير المحقق', sv.length ? `<span dir="ltr">${fmt(svA)}</span>` : '—', sv.length ? 'ريال' : 'لا توجد بيانات كافية')}</div>` +
      `<div class="seg" role="tablist" aria-label="طريقة العرض" style="margin-bottom:14px">${VIEWS.map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === view}" class="${k === view ? 'on' : ''}" data-act="pgTab" data-id="${k}">${esc(l)}</button>`).join('')}</div>` +
      (view === 'cal' ? I.evCalHtml() : view === 'cards' ? cardsHtml(y) : view === 'kanban' ? kanbanHtml(y) : view === 'year' ? yearHtml(y) : I.evListHtml());
  },
  mount(root) {
    if (OLD) OLD.mount(root);
    bindFilters(root, 'ic-events');
    const base = root._act || {};
    onAct(root, { ...base, pgTab: id => { I.setTab('ic-events', id); render(); }, open: id => profile(id), copyY: () => copyDlg(S.year), newEv: () => form({}), newCo: () => form({ type: 'مناسبة مؤسسية' }), addOn: id => form({ date: id, type: 'مناسبة مؤسسية' }) });
    /* البطاقات: فتح بالضغط أو Enter */
    $$('.ev-card,.ev-yi', root).forEach(c => c.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target === c) profile(c.dataset.open); }));
    $$('[data-stop]', root).forEach(l => l.addEventListener('click', ev => ev.stopPropagation()));
    $$('[data-mv]', root).forEach(s => s.addEventListener('change', () => move(s.dataset.mv, s.value)));
    /* السحب والإفلات */
    $$('[data-drag]', root).forEach(c => c.addEventListener('dragstart', ev => { ev.dataTransfer.setData('text/plain', c.dataset.drag); ev.dataTransfer.effectAllowed = 'move'; c.classList.add('dragging'); }));
    $$('[data-drag]', root).forEach(c => c.addEventListener('dragend', () => c.classList.remove('dragging')));
    $$('[data-drop]', root).forEach(col => {
      col.addEventListener('dragover', ev => { ev.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', ev => { ev.preventDefault(); col.classList.remove('over'); move(ev.dataTransfer.getData('text/plain'), col.dataset.drop); });
    });
  }
};
function move(id, st) {
  const e = D.ic_events.find(x => x.id === id); if (!e || e.status === st) return;
  if (!can('ic')) { toast('صلاحيتك عرض فقط.', 'bad'); render(); return; }
  if (e.status === 'closed') { toast('الفعالية مقفلة. أعيدي فتحها من ملفها.', 'bad'); render(); return; }
  if (st === 'closed') { closeEv(e); render(); return; }
  I.save('ic_events', { ...e, status: st }, e.name).then(() => toast(`نُقلت إلى «${EV_ST[st]}»`)).catch(() => render());
}

/* تكرار الفعاليات السنوية للسنة القادمة: نسخة جديدة بالتاريخ نفسه، بدون مصروفات أو حالة أو حضور أو ربط ميزانية */
function copyDlg(y) {
  const ny = y + 1, have = new Set(D.ic_events.filter(e => yOf(e.date) === ny).map(e => String(e.name).trim()));
  const src = D.ic_events.filter(e => yOf(e.date) === y && e.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date));
  const shift = d => { const [a, b, c] = d.split('-'); return b === '02' && c === '29' ? `${ny}-02-28` : `${ny}-${b}-${c}`; };
  openModal(`تكرار الفعاليات إلى ${ny}`, `<p class="hint">تنسخ الاسم والنوع والفكرة والهدف والفئة والمسؤول والتكلفة التقديرية والميزانية المخططة، بنفس اليوم والشهر في ${ny}. ما تنتقل المصروفات ولا الحالة ولا الحضور ولا المهام المنجزة ولا ربط ميزانية ${y}. راجعي التواريخ المتغيرة (الهجرية) بعد النسخ.</p>
    <div class="tw"><table><thead><tr><th><input type="checkbox" id="cpAll" checked aria-label="تحديد الكل"></th><th>التاريخ الجديد</th><th>الفعالية</th><th>ملاحظة</th></tr></thead><tbody>
      ${src.map(e => { const dup = have.has(String(e.name).trim()); return `<tr><td><input type="checkbox" data-cp="${esc(e.id)}" ${dup ? 'disabled' : 'checked'} aria-label="${esc(e.name)}"></td><td class="num nw">${esc(shift(e.date))}</td><td>${esc(e.name)}</td><td>${dup ? '<span class="chip mut">موجودة في ' + ny + '</span>' : e.hijri ? '<span class="chip warn">تاريخ هجري: راجعيه</span>' : ''}</td></tr>`; }).join('') || '<tr><td colspan="4" class="empty">لا توجد فعاليات</td></tr>'}</tbody></table></div>`,
    `<button class="btn" data-close>إلغاء</button><button class="btn pri" id="cpGo">نسخ المحدد</button>`, m => {
      const cnt = () => { const n = $$('[data-cp]:checked', m).length; $('#cpGo', m).textContent = `نسخ ${n} فعالية`; $('#cpGo', m).disabled = !n; };
      $('#cpAll', m).onchange = ev => { $$('[data-cp]:not(:disabled)', m).forEach(c => { c.checked = ev.target.checked; }); cnt(); };
      $$('[data-cp]', m).forEach(c => c.onchange = cnt); cnt();
      $('#cpGo', m).onclick = async () => {
        const ids = new Set($$('[data-cp]:checked', m).map(c => c.dataset.cp));
        const ops = src.filter(e => ids.has(e.id)).map(e => ({ col: 'ic_events', data: { createdAt: X.nowISO(), createdBy: S.uid, id: X.newId('e'), name: e.name, nameEn: e.nameEn || '', date: shift(e.date), year: ny, type: e.type || '', priority: e.priority || 'متوسطة', status: 'planned',
          idea: e.idea || '', goal: e.goal || '', audience: e.audience || '', owner: e.owner || '', estCost: num(e.estCost), planBudget: num(e.planBudget), vendor: '', note: '', hijri: '', budgetId: '', lineId: '',
          tasks: tasksOf(e).map(t => ({ t: t.t, done: false })), copiedFrom: e.id } }));
        const r = await I.writeMany(ops, 'نسخ الفعاليات'); I.audit('ic', 'فعالية', 'تكرار', `${r.done} فعالية إلى ${ny}`); toast(`نُسخت ${r.done} فعالية إلى ${ny}${r.failed ? ` · تعذّر ${r.failed}` : ''}`, r.failed ? 'bad' : '');
      };
    });
}

window.ICE = { form, profile, evNums, closeReqs, ST_C, FLOW };
})();
