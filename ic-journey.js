/* تجربة الموظف والاستحقاقات: ملف الموظف بخط زمني (Employee Journey)، ومؤشرات القسم، وتسجيل حضور الفعاليات بالأسماء.
   المحطات تُقرأ من البيانات الموجودة (الانضمام، الميلاد، الاستحقاقات، المصروفات المرتبطة بالموظف، الفعاليات اللي حضرها)
   ومن محطات يدوية اختيارية تُحفظ في سجل الموظف (journey). ما تتغير أي بيانات قديمة. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP, K = window.ICK;
if (!X || !I || !P) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, ico, onAct, toast, can, render, openModal, closeModal } = X;
const OLD = PAGES['ic-employees'];
/* أنواع المحطات: [الاسم، اللون، كلمات للتعرف على المصروف] */
const KIND = {
  join: ['المباشرة', 'co'], welcome: ['صندوق الترحيب', 'co', /ترحيب|welcome/i], birthday: ['عيد الميلاد', 'occ'], personal: ['مناسبة شخصية', 'occ'],
  marriage: ['هدية زواج', 'occ', /زواج|زفاف/], newborn: ['هدية مولود', 'occ', /مولود|مواليد/], promotion: ['ترقية', 'good', /ترقية|ترقيه/],
  y1: ['مكافأة الاستقرار', 'good'], service: ['تكريم سنوات الخدمة', 'good'], ceo: ['جلسة مع الرئيس التنفيذي', 'co', /الرئيس التنفيذي|\bCEO\b/i],
  event: ['مشاركة في فعالية', 'mut'], farewell: ['التوديع', 'mut', /توديع|وداع/], spend: ['صرف', 'mut'], note: ['ملاحظة', 'mut']
};
const MANUAL = ['personal', 'marriage', 'newborn', 'promotion', 'ceo', 'welcome', 'farewell', 'note'];
const chip = k => `<span class="chip ${(KIND[k] || KIND.note)[1]}">${esc((KIND[k] || KIND.note)[0])}</span>`;

/* كل المصروفات المرتبطة بالموظف (من كل المصادر، مرة واحدة) */
function empSpend(e) {
  const n = String(e.name || '').trim();
  return [...D.ic_requests.filter(r => I.IC_COUNT.has(r.status) && (r.empId ? r.empId === e.id : n && String(r.beneficiary || '').trim() === n)).map(r => ({ date: r.date || '', title: r.title, amount: num(r.amount), line: I.lineName(r.lineId), src: 'ic', id: r.id })),
    ...I.M().entries.filter(x => x.src !== 'ic' && x.empId === e.id).map(x => ({ date: x.date || '', title: x.title, amount: x.amount, line: I.lineName(x.lineId), src: x.src, id: x.id }))];
}
const attended = e => D.ic_events.filter(v => Array.isArray(v.attendeeIds) && v.attendeeIds.includes(e.id));

/* الخط الزمني للموظف */
function timeline(e) {
  const t = today(), items = [], sp = empSpend(e), used = new Set();
  if (e.joinDate) items.push({ date: e.joinDate, k: 'join', t: `باشر العمل${e.title ? ' · ' + e.title : ''}${e.dept ? ' · ' + e.dept : ''}` });
  const y0 = e.joinDate ? yOf(e.joinDate) : yOf(t), y1 = yOf(t) + 1;
  for (let y = Math.max(y0, yOf(t) - 6); y <= y1; y++) for (const a of I.annivs(y).filter(a => a.emp.id === e.id)) {
    if (a.kind === 'yN') continue;
    const reqs = I.ENT_K[a.kind] ? I.entReqs(a, y) : [];
    reqs.forEach(r => used.add((r.src || 'ic') + ':' + r.id));
    const pr = reqs.filter(I.entIsPaid || (() => true)), paid = pr.length > 0, wait = !paid && reqs.length > 0, amt = (paid ? pr : reqs).reduce((s, r) => s + num(r.amount), 0);
    items.push({ date: a.date, k: a.kind === 'birthday' ? 'birthday' : a.kind === 'y1' ? 'y1' : 'service', t: a.title, amt: paid || wait ? amt : null,
      st: !I.ENT_K[a.kind] ? '' : paid ? 'تم الصرف' : wait ? 'بانتظار السداد' : a.date < t ? 'لم يُسجّل صرف' : 'قادم', tone: paid ? 'good' : wait || a.date < t ? 'warn' : 'mut', future: a.date > t });
  }
  /* المصروفات غير المحتسبة كاستحقاق: تُصنّف من البيان أو البند */
  for (const r of sp) { if (used.has(r.src + ':' + r.id)) continue;
    const txt = r.title + ' ' + r.line, k = Object.keys(KIND).find(k => KIND[k][2] && KIND[k][2].test(txt)) || 'spend';
    items.push({ date: r.date, k, t: r.title, amt: r.amount, sub: r.line }); }
  for (const v of attended(e)) items.push({ date: v.date, k: 'event', t: v.name, ev: v.id });
  for (const j of (Array.isArray(e.journey) ? e.journey : [])) items.push({ date: j.date, k: j.kind, t: j.note || KIND[j.kind] && KIND[j.kind][0], manual: j });
  if (e.status === 'left' && e.leaveDate) items.push({ date: e.leaveDate, k: 'farewell', t: 'انتهاء العلاقة الوظيفية' });
  return items.filter(i => i.date).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function profile(e) {
  const t = today(), tl = timeline(e), sp = empSpend(e), y = S.year;
  const tot = sp.reduce((s, r) => s + r.amount, 0), totY = sp.filter(r => yOf(r.date) === y).reduce((s, r) => s + r.amount, 0);
  const up = tl.filter(i => i.future || i.date > t).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const yrs = e.joinDate ? Math.max(0, Math.floor((new Date((e.status === 'left' && e.leaveDate) || t) - new Date(e.joinDate)) / 31557600000)) : null;
  const left = e.status === 'left', ro = !can('ic');
  const kv = (l, v) => `<div><span>${esc(l)}</span><b>${v}</b></div>`;
  openModal(e.name, `<div class="ej">
    <div class="ej-head"><div class="ej-av" aria-hidden="true">${esc(String(e.name || '?').trim().slice(0, 1))}</div><div><b>${esc(e.name)}</b><div class="hint">${esc([e.title, e.dept, e.empNo && '#' + e.empNo].filter(Boolean).join(' · '))}</div>
      ${left ? `<span class="chip mut">غادر${e.leaveDate ? ' ' + esc(dateAr(e.leaveDate)) : ''}</span>` : '<span class="chip good">على رأس العمل</span>'}</div></div>
    <div class="ev-kpis">${kv('تاريخ المباشرة', esc(dateAr(e.joinDate) || '—'))}${kv('سنوات الخدمة', yrs === null ? '—' : `<span class="num">${yrs}</span>`)}${kv('إجمالي تكلفة الاستحقاقات والمصروفات', `<span class="num">${fmt(tot)}</span> ريال`)}${kv(`تكلفة ${y}`, `<span class="num">${fmt(totY)}</span> ريال`)}
      ${kv('الفعاليات اللي حضرها', `<span class="num">${attended(e).length}</span>`)}${kv('الاستحقاقات القادمة', up.length ? esc(up.map(i => `${(KIND[i.k] || KIND.note)[0]} ${i.date}`).join('، ')) : (left ? 'متوقفة بعد المغادرة' : '—'))}</div>
    <h4 class="ej-h">رحلة الموظف <small class="hint">${tl.length} محطة</small></h4>
    <ol class="ej-tl">${tl.map(i => `<li class="${i.future || i.date > t ? 'fut' : ''}"><span class="ej-dot ${(KIND[i.k] || KIND.note)[1]}" aria-hidden="true"></span>
      <div class="ej-row"><span class="num ej-d">${esc(i.date)}</span>${chip(i.k)}<b>${esc(i.t || '')}</b>${i.sub ? `<span class="hint">${esc(i.sub)}</span>` : ''}${i.amt != null ? `<span class="num ej-a">${fmt(i.amt)} ريال</span>` : ''}${i.st ? `<span class="chip ${i.tone}">${esc(i.st)}</span>` : ''}
      ${i.manual && !ro ? `<button type="button" class="btn sm" data-jdel="${esc(JSON.stringify(i.manual))}" aria-label="حذف المحطة">×</button>` : ''}</div></li>`).join('') || '<li class="hint">لا توجد محطات بعد.</li>'}</ol>
    ${!ro ? `<div class="ev-add"><input class="inp" type="date" id="jD" aria-label="تاريخ المحطة"><select class="inp" id="jK" aria-label="نوع المحطة">${MANUAL.map(k => `<option value="${k}">${esc(KIND[k][0])}</option>`).join('')}</select><input class="inp" id="jN" placeholder="تفاصيل (اختياري)" aria-label="التفاصيل"><button type="button" class="btn sm" id="jA">${ico('plus')}إضافة محطة</button></div>` : ''}
  </div>`, `<span class="actions">${!ro ? `<button class="btn" id="jEd">${ico('edit')}تعديل البيانات</button><button class="btn" id="jSp">${ico('wallet')}صرف للموظف</button>` : `<button class="btn" id="jEd">عرض البيانات</button>`}</span><span class="actions"><button class="btn" data-close>إغلاق</button></span>`, m => {
    $('.dlg', m).classList.add('wide');
    const upd = j => I.save('ic_employees', { ...e, journey: j }, e.name).then(() => profile(D.ic_employees.find(x => x.id === e.id) || e)).catch(() => {});
    const a = $('#jA', m); if (a) a.onclick = () => { const d = $('#jD', m).value; if (!d) { toast('اختيار التاريخ.', 'bad'); return; } upd([...(e.journey || []), { date: d, kind: $('#jK', m).value, note: $('#jN', m).value.trim(), at: X.nowISO(), by: S.uid }]); };
    $$('[data-jdel]', m).forEach(b => b.onclick = () => { const j = JSON.parse(b.dataset.jdel); upd((e.journey || []).filter(x => !(x.date === j.date && x.kind === j.kind && x.note === j.note && x.at === j.at))); });
    $('#jEd', m).onclick = () => raw(e);
    const s = $('#jSp', m); if (s) s.onclick = () => I.icReqForm({ empId: e.id, beneficiary: e.name });
  });
}
/* النموذج الأصلي لتعديل البيانات */
let bypass = false;
const raw = e => { bypass = true; try { I.empForm(e); } finally { bypass = false; } };
function wrapForm(rec) { if (bypass || !rec || !rec.id) return false; profile(rec); return true; }

/* مؤشرات القسم + تبويب «رحلة الموظف» */
function sectionKpis(y) {
  const t = today(), mo = t.slice(0, 7), all = I.annivs(y).filter(a => I.ENT_K[a.kind]);
  const due = all.filter(a => a.date <= t), done = all.filter(a => I.entPaid(a, y)), late = due.filter(a => !I.entPaid(a, y));
  const thisM = yOf(t) === y ? all.filter(a => a.date.slice(0, 7) === mo) : [];
  const cost = all.reduce((s, a) => s + I.entActual(a, y), 0), emps = new Set(done.map(a => a.emp.id)).size;
  const kc = K ? K.compute(y, '') : null, onT = kc ? kc.by.ent : null;
  const act = D.ic_employees.filter(e => e.status !== 'left');
  const evDone = D.ic_events.filter(v => yOf(v.date) === y && I.evIsDone(v)), tracked = evDone.filter(v => Array.isArray(v.attendeeIds));
  const noPart = tracked.length ? act.filter(e => !tracked.some(v => v.attendeeIds.includes(e.id))) : null;
  return { thisM, done, late, onT, cost, emps, avg: emps ? cost / emps : null, noPart, tracked, act };
}
const tile = (l, v, s = '', tone = '', act = '', id = '') => `<button type="button" class="ik-tile ${tone}" ${act ? `data-act="${act}" data-id="${esc(id)}"` : 'tabindex="-1"'}><span class="ik-l">${esc(l)}</span><span class="ik-v"><b class="num">${v}</b></span><span class="ik-s">${s}</span></button>`;

PAGES['ic-employees'] = {
  html() {
    const y = S.year, q = sectionKpis(y), tab = I.tabOf('ic-employees', 'emp');
    const strip = `<section class="ik-row"><div class="ik-row-h"><h3>مؤشرات تجربة الموظف ${y}</h3><span class="hint">الاستحقاقات محسوبة من الميلاد والانضمام، والتكلفة من الصرف الفعلي المسجّل</span></div><div class="ik-tiles ej-tiles">
      ${tile('المستحقون هذا الشهر', q.thisM.length, q.thisM.slice(0, 2).map(a => esc(I.firstName(a.emp.name))).join('، ') || '—', '', 'ejK', 'month')}
      ${tile('الاستحقاقات المنفذة', q.done.length, 'تم صرفها', '', 'ejK', 'done')}
      ${tile('الاستحقاقات المتأخرة', q.late.length, q.late.length ? 'مر موعدها بدون صرف' : 'لا يوجد', q.late.length ? 'bad' : '', 'ejK', 'late')}
      ${tile('الالتزام بالمواعيد', q.onT && q.onT.v !== null ? Math.round(q.onT.v) + '%' : '—', q.onT && q.onT.v !== null ? `${q.onT.num} من ${q.onT.den} في موعدها` : 'لا توجد استحقاقات مستحقة')}
      ${tile('إجمالي تكلفة الاستحقاقات', fmt(q.cost), 'ريال')}
      ${tile('متوسط التكلفة لكل موظف', q.avg === null ? '—' : fmt(Math.round(q.avg)), q.avg === null ? '' : `ريال · ${q.emps} موظف`)}
      ${tile('لم يشاركوا في الفعاليات', q.noPart === null ? '—' : q.noPart.length, q.noPart === null ? 'تسجيل الحضور بالأسماء في الفعاليات' : `من ${q.act.length} · حسب ${q.tracked.length} فعالية`, q.noPart && q.noPart.length ? 'warn' : '', q.noPart ? 'ejK' : '', 'nopart')}
      </div></section>`;
    let body = OLD.html();
    /* تبويب ثالث: رحلة الموظف */
    body = body.replace(/(<div class="seg" role="tablist"[^>]*>)([\s\S]*?)(<\/div>)/, (m0, a, b, c) => a + b.replace(/aria-selected="true" class="on"/g, tab === 'journey' ? 'aria-selected="false" class=""' : 'aria-selected="true" class="on"') + `<button role="tab" type="button" aria-selected="${tab === 'journey'}" class="${tab === 'journey' ? 'on' : ''}" data-act="pgTab" data-id="journey">رحلة الموظف</button>` + c);
    if (tab === 'journey') body = body.slice(0, body.indexOf('</div>', body.indexOf('role="tablist"')) + 6) + journeyList();
    return body.replace(/(<\/div><\/div>)/, '$1' + strip);
  },
  mount(root) {
    OLD.mount(root);
    const base = root._act || {};
    onAct(root, { ...base, open: id => { const e = D.ic_employees.find(x => x.id === id); if (e) profile(e); },
      pgTab: id => { I.setTab('ic-employees', id); render(); },
      ejK: k => listDlg(k) });
  }
};
function journeyList() {
  const t = today(), rows = D.ic_employees.filter(e => e.status !== 'left' || (e.leaveDate && e.leaveDate >= `${S.year}-01-01`)).map(e => { const tl = timeline(e); return { e, n: tl.length, last: tl.find(i => i.date <= t), next: tl.filter(i => i.date > t).sort((a, b) => a.date.localeCompare(b.date))[0] }; });
  return `<p class="hint">النقر على الموظف لفتح رحلته كاملة. المحطات من الانضمام والاستحقاقات والمصروفات المرتبطة به والفعاليات اللي حضرها، وأي محطة تُضاف يدويًا.</p>
    <section class="card">${X.table([{ h: 'الموظف', v: r => `<b>${esc(r.e.name)}</b><div class="hint">${esc(r.e.dept || '')}</div>` }, { h: 'آخر محطة', v: r => r.last ? `${chip(r.last.k)} <span class="num hint">${esc(r.last.date)}</span>` : '—' },
      { h: 'المحطة القادمة', v: r => r.next ? `${chip(r.next.k)} <span class="num hint">${esc(r.next.date)}</span>` : '—' }, { h: 'المحطات', n: 1, v: r => r.n }], rows, { click: r => r.e.id, empty: 'لا يوجد موظفون' })}</section>`;
}
function listDlg(k) {
  const y = S.year, q = sectionKpis(y);
  if (k === 'nopart') { openModal('لم يشاركوا في الفعاليات', X.table([{ h: 'الموظف', v: e => esc(e.name) }, { h: 'الإدارة', v: e => esc(e.dept || '—') }], q.noPart || [], { empty: 'الكل شارك' })); return; }
  const rs = k === 'month' ? q.thisM : k === 'late' ? q.late : q.done;
  openModal({ month: 'المستحقون هذا الشهر', late: 'الاستحقاقات المتأخرة', done: 'الاستحقاقات المنفذة' }[k], X.table([{ h: 'التاريخ', v: a => esc(a.date), nw: 1 }, { h: 'الاستحقاق', v: a => esc(I.ENT_K[a.kind]) }, { h: 'الموظف', v: a => esc(a.emp.name) }, { h: 'الحالة', v: a => I.entStChip(a, y) }], rs, { empty: 'لا يوجد' }));
}

/* تسجيل الحضور بالأسماء لفعالية (يحدّث عدد الحضور تلقائيًا) */
function attendDlg(evId) {
  const v = D.ic_events.find(x => x.id === evId); if (!v) return;
  const ids = new Set(v.attendeeIds || []), emps = D.ic_employees.filter(e => e.status !== 'left' || ids.has(e.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  openModal(`الحضور: ${v.name}`, `<div class="ev-add" style="margin:0 0 8px"><input class="inp" id="atQ" placeholder="بحث بالاسم" aria-label="بحث"><button type="button" class="btn sm" id="atAll">تحديد الكل</button></div>
    <div class="ej-att">${emps.map(e => `<label data-n="${esc(e.name)}"><input type="checkbox" value="${esc(e.id)}" ${ids.has(e.id) ? 'checked' : ''}> ${esc(e.name)} <span class="hint">${esc(e.dept || '')}</span></label>`).join('')}</div>
    <p class="hint" id="atC"></p>`, `<button class="btn" data-close>إلغاء</button><button class="btn pri" id="atS">حفظ الحضور</button>`, m => {
      const cnt = () => { $('#atC', m).textContent = `${$$('.ej-att input:checked', m).length} حاضر من ${emps.length}`; }; cnt();
      $$('.ej-att input', m).forEach(c => c.onchange = cnt);
      $('#atQ', m).oninput = ev => { const s = ev.target.value.trim(); $$('.ej-att label', m).forEach(l => { l.hidden = s && !l.dataset.n.includes(s); }); };
      $('#atAll', m).onclick = () => { $$('.ej-att label:not([hidden]) input', m).forEach(c => { c.checked = true; }); cnt(); };
      $('#atS', m).onclick = async () => { const a = $$('.ej-att input:checked', m).map(c => c.value);
        try { await I.save('ic_events', { ...v, attendeeIds: a, attendees: a.length, targetCount: num(v.targetCount) || emps.filter(e => e.status !== 'left').length }, v.name); closeModal(); toast('حُفظ الحضور'); if (window.ICE) ICE.profile(v.id); } catch (e) {} };
    });
}

window.ICJ = { wrapForm, profile, timeline, attendDlg, sectionKpis };
})();
