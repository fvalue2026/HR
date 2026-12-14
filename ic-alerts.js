/* مركز التنبيهات الذكية (يحتاج متابعة): قائمة مهام موحّدة، فيها تنبيهات المشتريات والحكومي السابقة كما هي،
   وتنبيهات التواصل الداخلي الذكية بمواعيدها. كل تنبيه له مفتاح ثابت (ما يتكرر)، ويُغلق تلقائيًا عند إتمام إجرائه
   لأنه يُحسب من حالة السجل. التأجيل والمسؤول والملاحظة والأولوية تُحفظ في ic_archive بنوع alert.
   المصروفات المقفلة والتاريخية والفعاليات المقفلة مستبعدة. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P || !I.followItems) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, head, ico, onAct, toast, can, render, F, setF, search, sel, match, bindFilters, openModal, closeModal } = X;
const PRI = { ...I.FOLLOW_PRI, warn: ['قريب من الموعد', 'warn'] }, RANK = { urgent: 0, warn: 1, normal: 2, info: 3 };
const add = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const days = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const RULES = {
  bd: 'عيد ميلاد موظف (قبل 7 أيام)', ann: 'ذكرى وظيفية (قبل 14 يومًا)', svc: 'تكريم سنوات الخدمة (قبل 30 يومًا)', ev: 'فعالية قادمة (30 و14 و7 أيام)',
  evpr: 'فعالية بدون اعتماد شراء (قبل 14 يومًا)', ent: 'استحقاق لم يُنفذ', sv: 'استبيان منخفض المشاركة', ln: 'استهلاك بند الميزانية', pay: 'فاتورة بانتظار السداد', evq: 'فعالية منفذة بدون تقييم'
};

/* حالة التنبيه المحفوظة */
const stOf = () => { const o = {}; for (const a of D.ic_archive) if (a.kind === 'alert' && a.key) o[a.key] = a; return o; };

/* تنبيهات التواصل الداخلي الذكية */
function icAlerts() {
  const t = today(), y = yOf(t), out = [], push = a => out.push({ type: 'icx', typeLabel: 'تواصل داخلي', ...a });
  const empAct = e => e.status !== 'left';
  /* المناسبات والاستحقاقات القادمة */
  for (const yy of [y, y + 1]) for (const a of I.annivs(yy)) {
    if (!empAct(a.emp)) continue;
    const d = days(t, a.date); if (d < 0) continue;
    const paid = I.ENT_K[a.kind] ? I.entPaid(a, yy) || (I.entPending && I.entPending(a, yy)) : false; if (paid) continue;
    if (a.kind === 'birthday' && d <= 7) push({ key: `bd:${a.emp.id}:${a.date}`, rule: 'bd', priority: d <= 2 ? 'urgent' : 'warn', title: a.title, detail: `عيد ميلاد بعد ${d} يوم · ${a.date}`, due: a.date, go: { emp: a.emp.id } });
    else if ((a.kind === 'y1' || a.kind === 'yN') && d <= 14) push({ key: `ann:${a.emp.id}:${a.date}`, rule: 'ann', priority: d <= 3 ? 'warn' : 'normal', title: a.title, detail: `ذكرى وظيفية بعد ${d} يوم · ${a.date}`, due: a.date, go: { emp: a.emp.id } });
    else if ((a.kind === 'y5' || a.kind === 'y10') && d <= 30) push({ key: `svc:${a.emp.id}:${a.date}`, rule: 'svc', priority: d <= 7 ? 'urgent' : d <= 14 ? 'warn' : 'normal', title: a.title, detail: `تكريم ${a.kind === 'y5' ? '5' : '10'} سنوات بعد ${d} يوم · ${a.date}`, due: a.date, go: { emp: a.emp.id } });
  }
  /* استحقاق لم يُنفذ بعد موعده (السنة الحالية) */
  for (const a of I.annivs(y)) { if (!I.ENT_K[a.kind] || a.date >= t || I.entPaid(a, y) || (I.entPending && I.entPending(a, y))) continue;
    const late = days(a.date, t); push({ key: `ent:${a.kind}:${a.emp.id}:${a.date}`, rule: 'ent', priority: late > 14 ? 'urgent' : 'warn', title: `${I.ENT_K[a.kind]} — ${a.emp.name}`, detail: `تجاوز موعده بـ ${late} يوم (${a.date}) ولم يُسجّل صرف`, due: a.date, go: { emp: a.emp.id } }); }
  /* الفعاليات */
  /* «اعتماد شراء»: طلب معتمد (قديم أو من مكتب المشتريات، مباشر أو مربوط من ملف الفعالية) أو صرف محتسب مرتبط */
  const prOk = e => D.pr_requests.some(p => p.eventId === e.id && I.PR_COUNT.has(p.status)) || D.ic_requests.some(r => r.eventId === e.id && I.IC_COUNT.has(r.status))
    || ((I.DASH() && I.DASH().D.prs) || []).some(p => I.prEventOf(p) === e.id && ['approved', 'ordered'].includes(p.status)) || I.eventCost(e.id).length > 0;
  for (const e of D.ic_events) {
    if (!e.date || ['cancelled', 'closed', 'postponed'].includes(e.status)) continue;
    const d = days(t, e.date), done = I.evIsDone(e);
    if (!done && d >= 0 && d <= 30) push({ key: `ev:${e.id}`, rule: 'ev', priority: d <= 7 ? 'urgent' : d <= 14 ? 'warn' : 'normal', title: e.name, detail: `فعالية بعد ${d} يوم · ${e.date} · ${I.EV_ST[e.status] || ''}`, due: e.date, go: { ev: e.id } });
    /* بس للفعاليات اللي «تتطلب مشتريات = نعم»؛ القديمة «لم يحدد» ما يطلع لها تنبيه */
    if (!done && e.needsProc === 'yes' && d >= 0 && d <= 14 && !prOk(e)) push({ key: `evpr:${e.id}`, rule: 'evpr', priority: d <= 7 ? 'urgent' : 'warn', title: e.name, detail: `ما فيه طلب شراء معتمد أو صرف مرتبط · بعد ${d} يوم`, due: e.date, go: { ev: e.id } });
    if (done && d <= -3 && d >= -120) { const hasSv = (S.icSurveys || []).some(s => s.eventId === e.id);
      if (!hasSv && !e.lessons && !e.recommendations) push({ key: `evq:${e.id}`, rule: 'evq', priority: d <= -14 ? 'warn' : 'normal', title: e.name, detail: `منفذة من ${-d} يوم بدون استبيان أو دروس مستفادة`, due: e.date, go: { ev: e.id } }); }
    /* سجل الحضور غير مكتمل لا يُعد تنبيهًا مستقلًا (يظهر في متطلبات الإقفال) */
  }
  /* استبيانات منخفضة المشاركة قبل إغلاقها */
  for (const s of (S.icSurveys || [])) { if (!s.closeDate || s.closeDate < t || !num(s.targetCount) || !window.ICS) continue;
    const st = ICS.stats(s); if (st.resp !== null && st.resp < 60) push({ key: `sv:${s.id}`, rule: 'sv', priority: days(t, s.closeDate) <= 2 ? 'urgent' : 'warn', title: s.title, detail: `الاستجابة ${Math.round(st.resp)}% ويُغلق ${s.closeDate}`, due: s.closeDate, go: { sv: s.id } }); }
  /* استهلاك بنود الميزانية المعتمدة: 80% و90% و100% (تنبيه واحد لكل بند بأعلى حد وصله) */
  const ic = I.icYear(y);
  for (const b of ic.budgets.filter(b => b.status === 'approved')) for (const l of ic.lines.filter(l => l.budgetId === b.id && num(l.amount) > 0)) {
    const u = ic.byL[l.id].spent + ic.byL[l.id].committed, p = u / num(l.amount) * 100, th = p >= 100 ? 100 : p >= 90 ? 90 : p >= 80 ? 80 : 0; if (!th) continue;
    push({ key: `ln:${l.id}:${th}`, rule: 'ln', priority: th === 100 ? 'urgent' : th === 90 ? 'warn' : 'normal', title: `بند ${l.name}`, detail: `استهلك ${Math.round(p)}% (${fmt(u)} من ${fmt(l.amount)} ريال)${p > 100 ? ' · تجاوز' : ''}`, due: '', go: { ln: l.id } });
  }
  /* فواتير بانتظار السداد (المقفلة والتاريخية مستبعدة) */
  for (const r of D.ic_requests) { if (r.status !== 'awaiting_payment' && !(r.status === 'approved' && r.invoiceNo)) continue; if (I.spClosed('ic', r.id)) continue;
    const m = I.spMeta('ic', r.id); if (m && m.hist) continue;
    const due = r.dueDate || (r.date ? add(r.date, 30) : ''), d = due ? days(t, due) : null;
    if (d !== null && d > 7) continue;
    push({ key: `pay:${r.id}`, rule: 'pay', priority: d === null || d < 0 ? 'urgent' : 'warn', title: r.title, detail: `${fmt(r.amount)} ريال · ${d === null ? 'بدون موعد' : d < 0 ? `متأخر ${-d} يوم عن ${due}` : `يستحق ${due}`}${r.dueDate ? '' : ' (افتراضي 30 يومًا)'}`, due, go: { ic: r.id } }); }
  return out;
}

/* القائمة الموحّدة مع الحالة المحفوظة */
function items() {
  const st = stOf(), t = today();
  /* تنبيه «فعالية قريبة بدون طلب شراء» القديم يحل محله evpr (منع التكرار) */
  const old = I.followItems().filter(x => !(x.type === 'ic' && x.act === 'ev')).map(x => ({ ...x, key: `old:${x.type}:${x.href || (x.act ? x.act + ':' + x.id : x.title)}:${String(x.detail || '').split(' · ')[0]}`.slice(0, 180) }));
  /* بعد تبسيط التواصل الداخلي: متابعته في لوحة القيادة («يحتاج إجراء منك»)، والمركز هنا للأقسام الثانية */
  const inDash = !!window.ICH;
  return [...(inDash ? [] : icAlerts()), ...(inDash ? old.filter(x => x.type !== 'ic') : old)].map(x => { const s = st[x.key] || {};
    return { ...x, st: s, priority: s.priority || x.priority, snoozed: s.snoozeUntil && s.snoozeUntil > t, done: !!s.done, owner: s.owner || '', note: s.note || '' }; })
    .sort((a, b) => (RANK[a.priority] - RANK[b.priority]) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
}
const count = () => items().filter(x => !x.snoozed && !x.done).length;

async function saveSt(x, patch, label) {
  if (!can('ic')) { toast('حفظ حالة التنبيه لفريق التواصل.', 'bad'); return; }
  const id = I.fbId('al-' + x.key), ex = D.ic_archive.find(a => a.id === id) || {};
  try { await I.save('ic_archive', { ...ex, id, kind: 'alert', key: x.key, rule: x.rule || x.type, title: x.title, ...patch, at: X.nowISO(), by: S.uid }, label || x.title); } catch (e) {}
}
function go(x) {
  const g = x.go || {};
  if (x.href) { location.href = x.href; return; }
  if (x.act === 'icpr') return I.prView(x.id);
  if (g.ev) return window.ICE ? ICE.profile(g.ev) : (location.hash = 'ic-events');
  if (g.emp) { const e = D.ic_employees.find(z => z.id === g.emp); return window.ICJ && e ? ICJ.profile(e) : (location.hash = 'ic-employees'); }
  if (g.sv) return window.ICS && ICS.open(g.sv);
  if (g.ln) return I.spendGo({ ln: g.ln });
  if (g.ic) return I.icReqForm(D.ic_requests.find(r => r.id === g.ic));
}

PAGES['follow-up'] = {
  html() {
    const pg = 'follow-up', all = items(), view = F(pg, 'v') || 'open';
    const ty = F(pg, 'ty'), pr = F(pg, 'pr'), q = F(pg, 'q'), ow = F(pg, 'ow');
    const base = all.filter(x => view === 'snz' ? x.snoozed && !x.done : view === 'done' ? x.done : !x.snoozed && !x.done);
    const rows = base.filter(x => (!ty || x.type === ty || x.rule === ty) && (!pr || x.priority === pr) && (!ow || (ow === '_none' ? !x.owner : x.owner === ow)) && match(q, x.title, x.detail, x.meta, x.typeLabel, x.note, x.owner));
    const open = all.filter(x => !x.snoozed && !x.done), cnt = k => open.filter(x => x.priority === k).length;
    const owners = [...new Set(all.map(x => x.owner).filter(Boolean))];
    const chip = p => `<span class="chip ${PRI[p][1]}">${PRI[p][0]}</span>`;
    const stat = (l, v, tone, icon) => `<div class="card stat"><div class="row1"><span class="ico">${ico(icon)}</span></div><div class="val ${tone || ''}">${v}</div><div class="lbl">${esc(l)}</div></div>`;
    const ed = can('ic');
    return head('يحتاج متابعة', 'مركز التنبيهات الذكية: قائمة عمل الفريق مرتبة بالأولوية. التنبيه يختفي تلقائيًا لما يتم إجراؤه، وتقدرين تأجلينه أو تحددين مسؤوله أو تكتبين ملاحظة.') +
      `<div class="grid g4">${stat('عاجل / متأخر', cnt('urgent'), cnt('urgent') ? 'bad' : '', 'alert')}${stat('قريب من الموعد', cnt('warn'), '', 'clock')}${stat('متابعة', cnt('normal'), '', 'list')}${stat('مؤجلة', all.filter(x => x.snoozed && !x.done).length, '', 'bell')}</div>
      ${window.ICH ? `<a class="banner info" href="#ic-dashboard" style="text-decoration:none;margin-top:14px">${ico('chart')}<span>متابعة التواصل الداخلي صارت في <b>لوحة القيادة</b> تحت «يحتاج إجراء منك».</span></a>` : ''}
      <div class="seg" role="tablist" style="margin:14px 0 8px">${[['open', `المفتوحة (${open.length})`], ['snz', 'المؤجلة'], ['done', 'المنجزة يدويًا']].map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === view}" class="${k === view ? 'on' : ''}" data-act="v" data-id="${k}">${esc(l)}</button>`).join('')}</div>
      <div class="filters">${search(pg, 'بحث بالاسم أو التفاصيل أو الملاحظة')}
        ${sel(pg, 'ty', window.ICH ? [['proc', 'مشتريات'], ['match', 'مطابقة ثلاثية'], ['gov', 'حكومي']] : [['icx', 'تواصل داخلي (الكل)'], ...Object.entries(RULES), ['proc', 'مشتريات'], ['match', 'مطابقة ثلاثية'], ['gov', 'حكومي'], ['ic', 'طلبات شراء التواصل']], 'كل الأنواع')}
        ${sel(pg, 'pr', Object.entries(PRI).map(([k, v]) => [k, v[0]]), 'كل الأولويات')}${sel(pg, 'ow', [['_none', 'بدون مسؤول'], ...owners.map(o => [o, o])], 'كل المسؤولين')}</div>
      <section class="card">${X.table([
        { h: 'الأولوية', v: x => chip(x.priority), nw: 1 },
        { h: 'النوع', v: x => `<span class="chip mut">${esc(x.rule ? RULES[x.rule].replace(/ \(.*\)$/, '') : x.typeLabel)}</span>`, nw: 1 },
        { h: 'السجل', v: x => `<b>${esc(x.title)}</b>${x.meta ? `<div class="hint">${esc(x.meta)}</div>` : ''}` },
        { h: 'التفاصيل', v: x => `${esc(x.detail)}${x.note ? `<div class="al-note">${ico('edit')}${esc(x.note)}</div>` : ''}${x.snoozed ? `<div class="hint">مؤجل حتى ${esc(x.st.snoozeUntil)}</div>` : ''}` },
        { h: 'المسؤول', v: x => x.owner ? esc(x.owner) : '<span class="hint">—</span>' },
        { h: '', nw: 1, v: x => `<span class="al-acts"><button class="btn sm" data-act="go" data-id="${esc(x.key)}">فتح السجل</button>${ed ? `<button class="btn sm" data-act="mng" data-id="${esc(x.key)}" aria-label="إدارة التنبيه">${ico('gear')}</button>` : ''}</span>` }
      ], rows, { empty: view === 'open' ? 'ما فيه شي يحتاج متابعة بهذه الفلاتر' : 'لا يوجد' })}</section>
      <details class="card mt fold"><summary><b>مواعيد التنبيهات</b></summary><div class="pad"><ul class="al-rules">${Object.values(RULES).map(r => `<li>${esc(r)}</li>`).join('')}
        <li>المشتريات: الاعتماد 3 أيام عمل، إصدار أمر الشراء 3، توقيع المعتمد يومان، والاستلام بتاريخه.</li><li>الحكومي: قبل الانتهاء بـ 90 و60 و30 يومًا.</li></ul>
        <p class="hint">المصروفات المقفلة أو التاريخية والفعاليات المقفلة ما تظهر لها تنبيهات. تنبيه الفاتورة يعتمد «موعد استحقاق السداد» في الحركة، وإلا 30 يومًا من تاريخها. تنبيه الاستبيان يحتاج تاريخ إغلاق وعدد مستهدفين.</p></div></details>`;
  },
  mount(root) {
    bindFilters(root, 'follow-up');
    const find = k => items().find(x => x.key === k);
    onAct(root, { v: id => { setF('follow-up', 'v', id); render(); }, go: k => { const x = find(k); if (x) go(x); }, mng: k => { const x = find(k); if (x) manage(x); },
      ev: id => window.ICE ? ICE.profile(id) : null, icpr: id => I.prView(id) });
  }
};
function manage(x) {
  const s = x.st || {}, t = today();
  openModal('إدارة التنبيه', `<p><b>${esc(x.title)}</b><br><span class="hint">${esc(x.detail)}</span></p>
    <div class="form"><label class="f"><span>المسؤول</span><input class="inp" id="alO" list="alOl" value="${esc(s.owner || '')}"><datalist id="alOl">${['عفراء', 'مرح', ...new Set(D.ic_archive.filter(a => a.kind === 'alert' && a.owner).map(a => a.owner))].map(o => `<option value="${esc(o)}">`).join('')}</datalist></label>
      <label class="f"><span>الأولوية</span><select class="inp" id="alP"><option value="">تلقائية</option>${Object.entries(PRI).map(([k, v]) => `<option value="${k}" ${s.priority === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
      <label class="f"><span>تأجيل حتى</span><input class="inp" type="date" id="alS" min="${t}" value="${esc(s.snoozeUntil || '')}"></label>
      <div class="f"><span>تأجيل سريع</span><div class="al-q">${[[1, 'يوم'], [3, '3 أيام'], [7, 'أسبوع']].map(([n, l]) => `<button type="button" class="btn sm" data-sn="${n}">${l}</button>`).join('')}</div></div>
      <label class="f full"><span>ملاحظة</span><textarea class="inp" id="alN" rows="2">${esc(s.note || '')}</textarea></label></div>`,
    `<span class="actions">${s.done ? '<button class="btn" id="alU">إعادة فتح</button>' : '<button class="btn" id="alD">تم (إغلاق يدوي)</button>'}</span><span class="actions"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="alSv">حفظ</button></span>`, m => {
      $$('[data-sn]', m).forEach(b => b.onclick = () => { $('#alS', m).value = add(t, +b.dataset.sn); });
      const v = () => ({ owner: $('#alO', m).value.trim(), priority: $('#alP', m).value, snoozeUntil: $('#alS', m).value, note: $('#alN', m).value.trim() });
      $('#alSv', m).onclick = () => saveSt(x, { ...v(), done: !!s.done }).then(closeModal);
      const d = $('#alD', m); if (d) d.onclick = () => saveSt(x, { ...v(), done: true, doneAt: X.nowISO() }, 'إغلاق تنبيه: ' + x.title).then(closeModal);
      const u = $('#alU', m); if (u) u.onclick = () => saveSt(x, { ...v(), done: false }).then(closeModal);
    });
}
window.ICA = { items, icAlerts, count, RULES };
})();
