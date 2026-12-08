/* =====================================================================
   لوحة القسم — مزايا الموظفين
   ‹التدريب›: البرامج ولوحة نتائج لكل برنامج، ورابط تقييم يعبّيه الموظف (training-eval.html)
   ‹طلبات الموظفين›: الاستئذان وتصحيح البصمة (hr-request.html) واعتماد الموارد البشرية
   المجموعات: tr_programs · tr_public (اللي يقراه رابط التقييم) · tr_responses · hr_requests
   ===================================================================== */
(function () {
'use strict';
const X = window.HRX, C = window.BC;
if (!X || !C) return;
const { S, D, PAGES, $, $$, esc, fmt, num, today, nowISO, yOf, head, stat, table, ico, openModal, closeModal, confirmBox, toast, onAct, bindFilters, F, setF, search, sel, match, schedule } = X;
const { QS, LEVELS, TRIVIAL, RQ_ST, REQ_TYPES } = C;

const COLS = ['tr_programs', 'tr_responses', 'hr_requests'];
COLS.forEach(c => { D[c] = []; });
const B = { db: null, unsub: [], err: {} };

window.BEN = {
  start(db) {
    this.stop(); B.db = db;
    COLS.forEach(c => B.unsub.push(db.collection(c).onSnapshot(
      s => { D[c] = s.docs.map(d => ({ ...d.data(), id: d.id })); B.err[c] = ''; schedule(); },
      e => { B.err[c] = (e && e.code) || 'error'; schedule(); })));
  },
  stop() { B.unsub.forEach(f => { try { f(); } catch (e) {} }); B.unsub = []; COLS.forEach(c => { D[c] = []; }); },
  alerts() {
    const out = [], n = D.hr_requests.filter(r => r.stage === 'hr').length;
    if (n) out.push(['warn', `${n === 1 ? 'طلب' : n === 2 ? 'طلبان' : n + ' طلبات'} استئذان أو تصحيح بصمة بانتظار اعتماد الموارد البشرية`, 'ben-requests']);
    return out;
  }
};
const rulesBanner = () => COLS.some(c => B.err[c] === 'permission-denied')
  ? `<div class="banner warn">${ico('alert')}<span>قسم مزايا الموظفين يحتاج قواعد Firebase الجديدة. انشري ملف firestore.rules من المستودع في Firebase ثم حدّثي الصفحة.</span></div>` : '';
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const f2 = n => n == null ? '–' : n.toFixed(2);
const isNum = v => typeof v === 'number' && v >= 1 && v <= 5;
const plural = (n, one, two, many) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10) ? n + ' ' + many : n + ' ' + one;
const inYear = x => !x.date || yOf(x.date) === S.year;
const write = async (fn, okMsg) => { try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e) { console.warn(e); toast('ما انحفظ: ' + ((e && e.code) || 'خطأ'), 'bad'); return false; } };

/* =====================================================================
   التدريب
   ===================================================================== */
const respOf = pid => D.tr_responses.filter(r => r.programId === pid);
function pstats(p) {
  const rs = respOf(p.id), tr = p.trainees || [], done = new Set(rs.map(r => r.traineeId));
  const q = QS.map((x, i) => {
    const v = rs.map(r => r.ratings && r.ratings[x.k]).filter(isNum), dist = [0, 0, 0, 0, 0];
    v.forEach(n => dist[n - 1]++);
    return { ...x, i, avg: avg(v), n: v.length, dist };
  });
  const vals = keys => rs.flatMap(r => keys.map(k => r.ratings && r.ratings[k]).filter(isNum));
  const rated = q.filter(x => x.avg != null).sort((a, b) => b.avg - a.avg || a.i - b.i);
  const txt = k => rs.map(r => ({ t: String(r[k] || '').trim(), name: r.name })).filter(x => x.t && !TRIVIAL.test(x.t));
  return {
    rs, tr, done, total: tr.length, submitted: tr.filter(t => done.has(t.id)).length, q,
    overall: avg(vals(QS.map(x => x.k))), prog: avg(vals(['c1', 'c2', 'c3', 'c4'])), trainer: avg(vals(['t1', 't2', 't3', 't4'])),
    top: rated[0] || null, low: rated.length > 1 ? rated[rated.length - 1] : null, improve: txt('improve'), other: txt('other')
  };
}
const pubOf = p => ({ programId: p.id, title: p.title || '', trainer: p.trainer || '', date: p.date || '', open: p.status !== 'closed',
  names: (p.trainees || []).map(t => ({ id: t.id, name: t.name })).sort((a, b) => a.name.localeCompare(b.name, 'ar')), ids: (p.trainees || []).map(t => t.id) });
async function saveProgram(p) {
  const b = B.db.batch();
  b.set(B.db.collection('tr_programs').doc(p.id), p);
  b.set(B.db.collection('tr_public').doc(p.token), pubOf(p));
  await b.commit();
}

/* شريط أرقام واحد بدل المربعات */
const strip = items => `<div class="bn-strip">${items.map(([v, l, sub]) => `<div><b class="num">${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`).join('')}</div>`;
/* مؤشر من 5 بخمس نقاط */
const meter = v => v == null ? '<span class="hint">لا تقييمات</span>'
  : `<span class="bn-mtr" title="${f2(v)} من 5">${[1, 2, 3, 4, 5].map(i => `<i class="${v >= i - 0.25 ? 'on' : v >= i - 0.75 ? 'half' : ''}"></i>`).join('')}<b class="num">${f2(v)}</b></span>`;
const LV_C = ['#D9534F', '#F0B35A', '#B9A6EE', '#7A5BD0', '#3E2C82'];   // ضعيف ← ممتاز
const legend = () => `<div class="bn-leg">${LEVELS.map((l, i) => `<span><i style="background:${LV_C[i]}"></i>${l}</span>`).reverse().join('')}</div>`;

function listView() {
  const list = D.tr_programs.filter(inYear).sort((a, b) => String(b.date || '9').localeCompare(String(a.date || '9')));
  const all = list.map(p => ({ p, s: pstats(p) }));
  const tot = all.reduce((a, x) => a + x.s.total, 0), sub = all.reduce((a, x) => a + x.s.submitted, 0);
  const allVals = all.flatMap(x => x.s.rs.flatMap(r => QS.map(q => r.ratings && r.ratings[q.k]).filter(isNum)));
  const hours = list.reduce((a, p) => a + num(p.hours) * (p.trainees || []).length, 0), cost = list.reduce((a, p) => a + num(p.cost), 0);
  const imp = S.isOwner ? `<button class="btn" data-act="imp">${ico('upload')}استيراد بيانات الصفحة القديمة</button>` : '';
  return head('التدريب · ' + S.year, 'اضغطي على اسم البرنامج لعرض نتائج تقييمه', `${imp}<button class="btn pri" data-act="new">${ico('plus')}برنامج جديد</button>`) + rulesBanner() +
    strip([[list.length, 'برنامج تدريبي', list.filter(p => p.status !== 'closed').length + ' مفتوح للتقييم'], [tot, 'متدرب', hours ? fmt(hours, 1) + ' ساعة تدريب' : ''],
      [(tot ? Math.round(sub / tot * 100) : 0) + '%', 'سلّموا التقييم', `${sub} من ${tot}`], [f2(avg(allVals)), 'متوسط التقييم من 5', cost ? 'التكلفة ' + fmt(cost) + ' ريال' : '']]) +
    (all.length ? `<section class="card mt"><ol class="bn-plist">${all.map(({ p, s }) => `<li><button class="bn-prow" data-open="${esc(p.id)}">
        <span class="bn-pn"><b>${esc(p.title)}</b><small class="hint">${esc([p.trainer, p.provider, p.date ? X.dateAr(p.date) : ''].filter(Boolean).join(' · ') || '—')}</small></span>
        <span class="bn-pp"><span class="bar"><i style="width:${s.total ? (s.submitted / s.total * 100).toFixed(1) : 0}%"></i></span><small class="hint">${s.submitted} من ${s.total} سلّموا</small></span>
        <span class="bn-ps">${meter(s.overall)}</span>
        <span class="bn-pt">${p.status === 'closed' ? '<span class="chip mut">مغلق</span>' : '<span class="chip good">مفتوح</span>'}<span class="bn-go" aria-hidden="true">‹</span></span></button></li>`).join('')}</ol></section>`
      : `<section class="card mt"><div class="empty">ما فيه برامج تدريبية في ${S.year}. أضيفي برنامج جديد، أو استوردي بيانات الصفحة القديمة.</div></section>`);
}

function progView(p) {
  const s = pstats(p), open = p.status !== 'closed';
  const qRow = x => { const n = x.dist.reduce((a, b) => a + b, 0);
    return `<div class="bn-q ${s.top && x.k === s.top.k ? 'hi' : ''} ${s.low && x.k === s.low.k ? 'lo' : ''}">
      <span>${esc(x.ar)}${s.top && x.k === s.top.k ? ' <span class="chip good">الأعلى</span>' : ''}${s.low && x.k === s.low.k ? ' <span class="chip bad">الأقل</span>' : ''}<small class="hint" dir="ltr">${esc(x.en)}</small></span>
      <div class="bn-stk" role="img" aria-label="${esc(x.ar + ': ' + x.dist.map((c, i) => LEVELS[i] + ' ' + c).reverse().join('، '))}">${n ? x.dist.map((c, i) => c ? `<i style="width:${(c / n * 100).toFixed(2)}%;background:${LV_C[i]}" title="${LEVELS[i]}: ${c}">${c / n >= 0.12 ? c : ''}</i>` : '').reverse().join('') : ''}</div>
      <b class="num">${f2(x.avg)}</b></div>`; };
  const notes = (l, t) => l.length ? `<h4 class="bn-h4">${t} <span class="hint">(${l.length})</span></h4><ul class="bn-notes">${l.map(n => `<li>${esc(n.t)}</li>`).join('')}</ul>` : '';
  const rows = s.tr.map(t => { const r = s.rs.find(x => x.traineeId === t.id); const v = r ? avg(QS.map(q => r.ratings && r.ratings[q.k]).filter(isNum)) : null; return { ...t, r, v }; })
    .sort((a, b) => (a.r ? 1 : 0) - (b.r ? 1 : 0) || a.name.localeCompare(b.name, 'ar'));
  const extra = s.rs.filter(r => !s.tr.some(t => t.id === r.traineeId));
  const srcL = { online: 'من الرابط', manual: 'إدخال يدوي', import: 'منقول من الصفحة القديمة' };
  return `<div class="bn-back"><button class="btn sm" data-act="back">‹ كل البرامج</button></div>` +
    head(p.title, esc([p.trainer && 'المدرب: ' + p.trainer, p.provider, p.date && X.dateAr(p.date) + (p.endDate && p.endDate !== p.date ? ' – ' + X.dateAr(p.endDate) : ''), p.hours && p.hours + ' ساعة'].filter(Boolean).join(' · ')),
      `<button class="btn" data-act="copy">${ico('link')}نسخ رابط التقييم</button>
       <button class="btn" data-act="mail">${ico('mail')}إيميل جاهز${s.total - s.submitted ? ` (${s.total - s.submitted})` : ''}</button>
       <button class="btn" data-act="present" ${s.rs.length ? '' : 'disabled'}>${ico('chart')}عرض تقديمي</button>
       <button class="btn" data-act="edit">${ico('edit')}تعديل</button>
       <button class="btn" data-act="toggle">${open ? 'إغلاق التقييم' : 'فتح التقييم'}</button>`) + rulesBanner() +
    (open ? '' : '<div class="banner info"><span>استقبال التقييمات مغلق لهذا البرنامج. الرابط يعرض للموظف إن التقييم مغلق.</span></div>') +
    strip([[s.total, 'متدرب', s.total - s.submitted ? `${s.total - s.submitted} ما سلّموا` : 'سلّم الجميع'],
      [(s.total ? Math.round(s.submitted / s.total * 100) : 0) + '%', 'نسبة التسليم', `${s.submitted} من ${s.total}`],
      [f2(s.overall), 'المتوسط العام من 5', s.overall == null ? '' : LEVELS[Math.max(0, Math.round(s.overall) - 1)]],
      [f2(s.prog), 'تقييم البرنامج', ''], [f2(s.trainer), 'تقييم المدرب', '']]) +
    `<section class="card mt"><div class="card-h"><h3>نتائج التقييم</h3>${legend()}</div><div class="pad">
        <div class="bn-sec">تقييم البرنامج</div>${s.q.slice(0, 4).map(qRow).join('')}
        <div class="bn-sec">تقييم المدرب</div>${s.q.slice(4).map(qRow).join('')}</div></section>
    <section class="card mt"><div class="card-h"><h3>ملاحظات المتدربين</h3><small>بدون الأسماء، وبدون الردود الفاضية مثل «لا يوجد»</small></div><div class="pad">
      ${notes(s.improve, 'ما يودون تحسينه') + notes(s.other, 'ملاحظات أخرى') || '<div class="empty">ما فيه ملاحظات</div>'}</div></section>
    <details class="card mt bn-det"><summary class="card-h"><h3>المتدربون <span class="hint">(${s.total})</span></h3><small>اضغطي على المتدرب لعرض تقييمه أو إدخاله يدويًا</small></summary>
      ${table([{ h: 'الاسم', v: t => `<b>${esc(t.name)}</b><div class="hint" dir="ltr" style="text-align:right">${esc(t.email || '')}</div>` },
        { h: 'التقييم', v: t => t.r ? `<span class="chip good">سلّم</span><div class="hint">${esc(srcL[t.r.src] || '')}${t.r.at ? ' · ' + esc(C.dateAr(new Date(t.r.at).toLocaleDateString('en-CA'))) : ''}</div>` : '<span class="chip warn">ما سلّم</span>' },
        { h: 'المتوسط', v: t => t.r ? meter(t.v) : '—', nw: 1 }], rows, { empty: 'ما فيه متدربين. أضيفيهم من «تعديل».', click: t => t.id })}
      ${extra.length ? `<div class="pad hint">${extra.length} تقييم لمتدربين انشالوا من القائمة: ${extra.map(r => esc(r.name)).join('، ')}</div>` : ''}</details>`;
}

PAGES['ben-training'] = {
  html() {
    const pid = F('ben-training', 'p'), p = pid && D.tr_programs.find(x => x.id === pid);
    return p ? progView(p) : listView();
  },
  mount(root) {
    const pg = 'ben-training', cur = () => D.tr_programs.find(x => x.id === F(pg, 'p'));
    onAct(root, {
      new: () => progForm(null), imp: () => importDlg(),
      back: () => { setF(pg, 'p', ''); X.render(); },
      open: id => { const p = cur(); if (p) respDlg(p, (p.trainees || []).find(t => t.id === id)); else { setF(pg, 'p', id); X.render(); window.scrollTo({ top: 0 }); } },
      edit: () => progForm(cur()),
      copy: async () => { const p = cur(); if (p && await C.copy(C.links.evalForm(p.token))) toast('انسخ رابط التقييم'); else if (p) openModal('رابط التقييم', `<input class="inp" dir="ltr" readonly value="${esc(C.links.evalForm(p.token))}" onfocus="this.select()">`); },
      mail: () => {
        const p = cur(); if (!p) return; const s = pstats(p);
        const bcc = s.tr.filter(t => !s.done.has(t.id) && t.email).map(t => t.email);
        if (!bcc.length) { toast('كل المتدربين اللي لهم إيميل سلّموا التقييم'); return; }
        const copied = C.mail({ bcc, subject: `تقييم البرنامج التدريبي: ${p.title}`,
          body: `السلام عليكم،\n\nنشكر لكم حضور برنامج «${p.title}». نأمل منكم تعبئة نموذج تقييم البرنامج من الرابط التالي، ولا يستغرق أكثر من دقيقتين:\n\n${C.links.evalForm(p.token)}\n\nشاكرين لكم وقتكم،\nرأس المال البشري` });
        toast(copied ? 'انفتح الإيميل، والإيميلات انسخت: الصقيها في خانة BCC' : `انفتح الإيميل لـ ${bcc.length} متدرب في BCC`);
      },
      toggle: async () => { const p = cur(); if (!p) return; const n = { ...p, status: p.status === 'closed' ? 'open' : 'closed', updatedAt: nowISO() };
        await write(() => saveProgram(n), n.status === 'closed' ? 'انقفل استقبال التقييمات' : 'انفتح استقبال التقييمات'); },
      present: () => { const p = cur(); if (p) present(p); }
    });
  }
};

/* نموذج البرنامج: البيانات والمتدربين (من قائمة الموظفين أو بالكتابة) */
function progForm(p) {
  const isNew = !p, v = p ? { ...p } : { title: '', provider: '', trainer: '', date: today(), endDate: '', hours: '', cost: '', note: '', trainees: [] };
  const tr = v.trainees || [], emps = D.ic_employees.filter(e => e.status !== 'left').sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const lc = x => String(x || '').trim().toLowerCase();
  const inP = e => tr.some(t => (e.email && lc(t.email) === lc(e.email)) || lc(t.name) === lc(e.name));
  const others = tr.filter(t => !emps.some(e => (e.email && lc(t.email) === lc(e.email)) || lc(t.name) === lc(e.name)));
  const f = (k, l, type = 'text', full) => `<label class="bn-f ${full ? 'full' : ''}"><span>${l}</span><input class="inp" id="pf_${k}" type="${type === 'number' ? 'text' : type}" value="${esc(v[k] ?? '')}" ${type === 'number' ? 'inputmode="decimal" dir="ltr" style="text-align:right"' : ''}></label>`;
  openModal(isNew ? 'برنامج تدريبي جديد' : 'تعديل البرنامج', `<div class="bn-form">
      ${f('title', 'اسم البرنامج *', 'text', 1)}${f('trainer', 'المدرب')}${f('provider', 'جهة التدريب')}
      ${f('date', 'تاريخ البداية', 'date')}${f('endDate', 'تاريخ النهاية', 'date')}${f('hours', 'عدد الساعات', 'number')}${f('cost', 'التكلفة (ريال)', 'number')}
      ${f('note', 'ملاحظة', 'text', 1)}</div>
    <h4 class="bn-h4">المتدربون <span class="hint" id="pf_cnt"></span></h4>
    ${emps.length ? `<input class="inp" id="pf_q" type="search" placeholder="بحث في الموظفين" style="margin-bottom:8px">
      <div class="bn-pick" id="pf_pick">${emps.map(e => `<label data-n="${esc(e.name)}"><input type="checkbox" value="${esc(e.id)}" ${inP(e) ? 'checked' : ''}> ${esc(e.name)} <span class="hint">${esc(e.dept || '')}</span></label>`).join('')}</div>` : '<p class="hint">قائمة الموظفين فاضية، اكتبي المتدربين تحت.</p>'}
    <label class="bn-f full" style="margin-top:10px"><span>متدربون ${emps.length ? 'من خارج القائمة' : ''}: سطر لكل متدرب، الاسم ثم الإيميل</span>
      <textarea class="inp" id="pf_more" rows="3" placeholder="مثال: علي غزواني، aghazouni@valuecapital.sa">${esc(others.map(t => t.name + (t.email ? '، ' + t.email : '')).join('\n'))}</textarea></label>`,
    `${isNew ? '' : '<button class="btn danger" id="pf_del">حذف البرنامج</button>'}<button class="btn" data-close>إلغاء</button><button class="btn pri" id="pf_save">حفظ</button>`,
    m => {
      const cnt = () => { const n = $$('#pf_pick input:checked', m).length + $('#pf_more', m).value.split('\n').filter(l => l.trim()).length; $('#pf_cnt', m).textContent = `(${n})`; };
      m.addEventListener('change', cnt); $('#pf_more', m).addEventListener('input', cnt); cnt();
      const q = $('#pf_q', m); if (q) q.addEventListener('input', () => $$('#pf_pick label', m).forEach(l => { l.hidden = !!q.value.trim() && !l.dataset.n.includes(q.value.trim()); }));
      $('#pf_save', m).onclick = async () => {
        const g = k => $('#pf_' + k, m).value.trim();
        if (!g('title')) { toast('اكتبي اسم البرنامج', 'bad'); return; }
        const picked = $$('#pf_pick input:checked', m).map(i => emps.find(e => e.id === i.value)).filter(Boolean).map(e => ({ name: String(e.name).trim(), email: lc(e.email) }));
        const typed = $('#pf_more', m).value.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
          const em = (l.match(/[^\s،,;]+@[^\s،,;]+/) || [''])[0];
          return { name: l.replace(em, '').replace(/[،,;\s]+$/, '').replace(/^[،,;\s]+/, '').trim() || em, email: lc(em) };
        });
        const seen = new Set(), next = [];
        for (const t of [...picked, ...typed]) {
          const key = t.email || lc(t.name); if (!t.name || seen.has(key)) continue; seen.add(key);
          const old = tr.find(o => (t.email && lc(o.email) === t.email) || lc(o.name) === lc(t.name));
          let id = old ? old.id : (t.email ? t.email.split('@')[0].replace(/[^a-z0-9_-]/g, '') : '') || X.newId('t');
          while (!old && next.some(n => n.id === id)) id += '-' + Math.random().toString(36).slice(2, 5);
          next.push({ id, name: t.name, email: t.email });
        }
        const kept = tr.filter(o => !next.some(n => n.id === o.id) && respOf(p ? p.id : '').some(r => r.traineeId === o.id));
        if (kept.length) toast('بقى في القائمة لأن عنده تقييم: ' + kept.map(k => k.name).join('، '));
        const id = p ? p.id : X.newId('tr');
        const doc = { ...(p || {}), id, title: g('title'), trainer: g('trainer'), provider: g('provider'), date: g('date'), endDate: g('endDate'),
          hours: num(g('hours')) || '', cost: num(g('cost')) || '', note: g('note'), trainees: [...next, ...kept], status: p ? (p.status || 'open') : 'open',
          token: (p && p.token) || C.rid(18), updatedAt: nowISO(), updatedBy: S.uid, ...(p ? {} : { createdAt: nowISO(), createdBy: S.uid }) };
        $('#pf_save', m).disabled = true;
        if (await write(() => saveProgram(doc), isNew ? 'انضاف البرنامج' : 'انحفظ البرنامج')) { closeModal(); if (isNew) { setF('ben-training', 'p', id); X.render(); } }
        else $('#pf_save', m).disabled = false;
      };
      const del = $('#pf_del', m);
      if (del) del.onclick = async () => {
        const n = respOf(p.id).length;
        if (!await confirmBox(`حذف برنامج «${p.title}»${n ? ` ومعه ${n} تقييم` : ''}؟ ما يمكن التراجع.`, 'حذف')) return;
        await write(async () => {
          const b = B.db.batch();
          respOf(p.id).forEach(r => b.delete(B.db.collection('tr_responses').doc(r.id)));
          b.delete(B.db.collection('tr_programs').doc(p.id)); b.delete(B.db.collection('tr_public').doc(p.token));
          await b.commit();
        }, 'انحذف البرنامج');
        setF('ben-training', 'p', ''); X.render();
      };
    });
}

/* تقييم متدرب: عرض، أو إدخال يدوي للنماذج الورقية */
function respDlg(p, t) {
  if (!t) return;
  const r = respOf(p.id).find(x => x.traineeId === t.id), v = r || { ratings: {}, trainer: p.trainer || '', improve: '', other: '' };
  const grid = `<div class="bn-rg"><span></span>${LEVELS.map(l => `<span class="h">${l}</span>`).join('')}
    ${QS.map((q, i) => (i === 0 ? '<div class="sec">تقييم البرنامج</div>' : i === 4 ? '<div class="sec">تقييم المدرب</div>' : '') +
      `<span>${esc(q.ar)}</span>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="rq_${q.k}" value="${n}" aria-label="${esc(q.ar + ': ' + LEVELS[n - 1])}" ${v.ratings && v.ratings[q.k] === n ? 'checked' : ''}></label>`).join('')}`).join('')}</div>`;
  openModal(t.name, `${r ? `<p class="hint" style="margin-top:0">${r.src === 'online' ? 'وصل من رابط التقييم' : r.src === 'import' ? 'منقول من الصفحة القديمة' : 'إدخال يدوي'}${r.at ? ' · ' + esc(C.stampAr(r.at)) : ''}</p>` : '<p class="hint" style="margin-top:0">ما سلّم التقييم بعد. إذا وصلكم ورقي أدخليه هنا.</p>'}
    ${grid}
    <label class="bn-f full"><span>اسم المدرب</span><input class="inp" id="rq_tr" value="${esc(v.trainer || '')}"></label>
    <label class="bn-f full"><span>ما الذي يود تحسينه</span><textarea class="inp" id="rq_im" rows="2">${esc(v.improve || '')}</textarea></label>
    <label class="bn-f full"><span>ملاحظات أخرى</span><textarea class="inp" id="rq_ot" rows="2">${esc(v.other || '')}</textarea></label>
    ${r && r.sig ? `<div class="bn-sigv"><small class="hint">توقيع المتدرب</small><img src="${esc(r.sig)}" alt="توقيع ${esc(t.name)}"></div>` : ''}`,
    `${r ? '<button class="btn danger" id="rq_del">حذف التقييم</button>' : ''}<button class="btn" data-close>إغلاق</button><button class="btn pri" id="rq_save">حفظ</button>`,
    m => {
      $('#rq_save', m).onclick = async () => {
        const ratings = {}; QS.forEach(q => { const c = $(`input[name="rq_${q.k}"]:checked`, m); if (c) ratings[q.k] = +c.value; });
        const doc = { ...(r || {}), programId: p.id, traineeId: t.id, name: t.name, ratings, trainer: $('#rq_tr', m).value.trim(), improve: $('#rq_im', m).value.trim(), other: $('#rq_ot', m).value.trim(),
          at: (r && r.at) || Date.now(), src: (r && r.src) || 'manual', editedBy: S.uid, editedAt: nowISO() };
        delete doc.id;
        if (await write(() => B.db.collection('tr_responses').doc(p.id + '__' + t.id).set(doc), 'انحفظ التقييم')) closeModal();
      };
      const d = $('#rq_del', m);
      if (d) d.onclick = async () => { if (await confirmBox(`حذف تقييم ${t.name}؟`, 'حذف') && await write(() => B.db.collection('tr_responses').doc(r.id).delete(), 'انحذف التقييم')) closeModal(); };
    });
}

/* عرض تقديمي للنتائج: شرائح بملء الشاشة، بالأسهم وEsc */
function present(p) {
  const s = pstats(p), notes = [...s.improve, ...s.other].map(n => n.t);
  const pages = [];
  for (let i = 0; i < notes.length; i += 6) pages.push(notes.slice(i, i + 6));
  const qBars = list => list.map(x => `<div class="pz-q"><span>${esc(x.ar)}</span><div class="pz-bar"><i style="width:${x.avg == null ? 0 : x.avg / 5 * 100}%"></i></div><b>${f2(x.avg)}</b></div>`).join('');
  const slides = [
    `<div class="pz-c"><small>نتائج تقييم البرنامج التدريبي</small><h1>${esc(p.title)}</h1><p>${esc([p.trainer, p.provider, p.date && C.dateAr(p.date)].filter(Boolean).join(' · '))}</p></div>`,
    `<h2>بالأرقام</h2><div class="pz-k"><div><b>${s.total}</b><span>متدرب</span></div><div><b>${s.total ? Math.round(s.submitted / s.total * 100) : 0}%</b><span>سلّموا التقييم</span></div>
      <div><b>${f2(s.overall)}</b><span>المتوسط العام من 5</span></div><div><b>${f2(s.prog)}</b><span>تقييم البرنامج</span></div><div><b>${f2(s.trainer)}</b><span>تقييم المدرب</span></div></div>`,
    `<h2>تقييم البرنامج</h2>${qBars(s.q.slice(0, 4))}`,
    `<h2>تقييم المدرب</h2>${qBars(s.q.slice(4))}`,
    ...(s.top ? [`<h2>أعلى وأقل بند</h2><div class="pz-tl"><div class="good"><small>الأعلى</small><b>${esc(s.top.ar)}</b><span>${f2(s.top.avg)} / 5</span></div>${s.low ? `<div class="bad"><small>الأقل</small><b>${esc(s.low.ar)}</b><span>${f2(s.low.avg)} / 5</span></div>` : ''}</div>`] : []),
    ...pages.map((pg, i) => `<h2>ملاحظات المتدربين${pages.length > 1 ? ` (${i + 1} من ${pages.length})` : ''}</h2><ul class="pz-n">${pg.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`)
  ];
  const w = document.createElement('div'); w.className = 'pz'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', 'عرض تقديمي لنتائج ' + p.title);
  w.innerHTML = `<div class="pz-stage"><div class="pz-slide" id="pzS"></div><img class="pz-logo" src="logo.png" alt=""></div>
    <div class="pz-bar0"><button class="btn sm" id="pzP">السابق</button><span id="pzN"></span><button class="btn sm" id="pzX2">التالي</button><span style="flex:1"></span><button class="btn sm" id="pzF">ملء الشاشة</button><button class="btn sm" id="pzC">خروج</button></div>`;
  document.body.appendChild(w);
  let i = 0;
  const show = () => { $('#pzS', w).innerHTML = slides[i]; $('#pzN', w).textContent = `${i + 1} / ${slides.length}`; $('#pzP', w).disabled = i === 0; $('#pzX2', w).disabled = i === slides.length - 1; };
  const go = d => { i = Math.max(0, Math.min(slides.length - 1, i + d)); show(); };
  const close = () => { document.removeEventListener('keydown', key, true); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} w.remove(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowLeft' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); go(1); } else if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); go(-1); } };
  document.addEventListener('keydown', key, true);
  $('#pzP', w).onclick = () => go(-1); $('#pzX2', w).onclick = () => go(1); $('#pzC', w).onclick = close;
  $('#pzF', w).onclick = () => { try { w.requestFullscreen(); } catch (e) {} };
  show(); $('#pzX2', w).focus();
}

/* استيراد ملف بيانات الصفحة القديمة (JSON) — مرة وحدة، ويعيد الكتابة على نفس المعرفات لو تكرر */
function importDlg() {
  openModal('استيراد بيانات التدريب', `<p style="margin-top:0">اختاري ملف البيانات اللي وصلك (ملف .json). ينقل البرامج والمتدربين والتقييمات، وإذا استوردتيه مرتين ما يتكرر شي.</p>
    <input class="inp" type="file" id="imF" accept=".json,application/json"><div class="hint" id="imS" style="margin-top:8px"></div>`,
    '<button class="btn" data-close>إغلاق</button><button class="btn pri" id="imGo" disabled>استيراد</button>', m => {
      let data = null;
      $('#imF', m).onchange = async e => {
        try { data = JSON.parse(await e.target.files[0].text()); } catch (x) { data = null; }
        const ok = data && data.kind === 'vc-training' && Array.isArray(data.programs) && Array.isArray(data.responses);
        $('#imS', m).textContent = ok ? `فيه ${data.programs.length} برامج و${data.responses.length} تقييم.` : 'الملف مو ملف بيانات التدريب.';
        $('#imGo', m).disabled = !ok;
      };
      $('#imGo', m).onclick = async () => {
        $('#imGo', m).disabled = true;
        const ops = [];
        data.programs.forEach(p => { const doc = { ...p, updatedAt: nowISO(), updatedBy: S.uid }; ops.push(['tr_programs', p.id, doc], ['tr_public', p.token, pubOf(doc)]); });
        data.responses.forEach(r => ops.push(['tr_responses', r.programId + '__' + r.traineeId, r]));
        const okAll = await write(async () => { for (let i = 0; i < ops.length; i += 400) { const b = B.db.batch(); ops.slice(i, i + 400).forEach(([c, id, d]) => b.set(B.db.collection(c).doc(id), d)); await b.commit(); } },
          `انتقلت ${data.programs.length} برامج و${data.responses.length} تقييم`);
        if (okAll) closeModal(); else $('#imGo', m).disabled = false;
      };
    });
}

/* =====================================================================
   طلبات الموظفين: الاستئذان وتصحيح البصمة
   ===================================================================== */
const stChip = st => `<span class="chip ${st === 'done' ? 'good' : st === 'rejected' ? 'bad' : st === 'hr' ? 'warn' : 'mut'}">${esc(RQ_ST[st] || st || '—')}</span>`;
const reqWhen = r => C.isLeave(r.reqType) ? `${C.dateAr(r.leave && r.leave.date)} · ${C.timeAr(r.leave && r.leave.from)} – ${C.timeAr(r.leave && r.leave.to)}` : `${C.dateAr(r.fp && r.fp.date)} · ${C.timeAr(r.fp && r.fp.time)}`;
const reqDate = r => (C.isLeave(r.reqType) ? r.leave && r.leave.date : r.fp && r.fp.date) || r.date || '';

PAGES['ben-requests'] = {
  html() {
    const pg = 'ben-requests', q = F(pg, 'q'), st = F(pg, 'st'), ty = F(pg, 'ty');
    const yr = D.hr_requests.filter(r => yOf(reqDate(r)) === S.year);
    const rows = yr.filter(r => (!st || r.stage === st) && (!ty || r.reqType === ty) && match(q, r.emp && r.emp.name, r.emp && r.emp.dept, r.mgr && r.mgr.name))
      .sort((a, b) => (a.stage === 'hr' ? 0 : 1) - (b.stage === 'hr' ? 0 : 1) || (b.createdAt || 0) - (a.createdAt || 0));
    const leave = yr.filter(r => C.isLeave(r.reqType)), fpN = yr.length - leave.length;
    return head('طلبات الموظفين · ' + S.year, 'الاستئذان وتصحيح البصمة: الموظف يعبّي من الرابط، والمدير يوقّع، وبعدها تعتمدونه هنا',
      `<button class="btn" data-act="copyF">${ico('link')}نسخ رابط النموذج</button><a class="btn" href="hr-request.html" target="_blank" rel="noopener">${ico('doc')}فتح النموذج</a>`) + rulesBanner() +
      `<div class="grid g4">
        ${stat({ icon: 'doc', val: yr.length, lbl: 'الطلبات', delta: `${yr.filter(r => r.stage === 'done').length} معتمد · ${yr.filter(r => r.stage === 'rejected').length} مرفوض` })}
        ${stat({ icon: 'bell', val: yr.filter(r => r.stage === 'hr').length, lbl: 'بانتظار اعتمادكم', delta: `${yr.filter(r => r.stage === 'manager').length} بانتظار المدير المباشر`, tone: yr.some(r => r.stage === 'hr') ? 'warn' : '' })}
        ${stat({ icon: 'clock', val: leave.length, lbl: 'استئذان', delta: `${leave.filter(r => r.leave && r.leave.kind === 'شخصي').length} شخصي · ${leave.filter(r => r.leave && r.leave.kind === 'عمل').length} عمل` })}
        ${stat({ icon: 'check', val: fpN, lbl: 'تصحيح بصمة', delta: `${yr.filter(r => r.reqType === REQ_TYPES[1]).length} حضور · ${yr.filter(r => r.reqType === REQ_TYPES[2]).length} انصراف` })}
      </div>
      <div class="filters mt">${search(pg, 'بحث بالموظف أو الإدارة أو المدير')}${sel(pg, 'st', Object.entries(RQ_ST), 'كل المراحل')}${sel(pg, 'ty', REQ_TYPES.map(t => [t, t]), 'كل الأنواع')}</div>
      <section class="card">${table([
        { h: 'الموظف', v: r => `<b>${esc(r.emp && r.emp.name)}</b><div class="hint">${esc((r.emp && r.emp.dept) || '')}</div>` },
        { h: 'النوع', v: r => esc(r.reqType) + (r.leave && r.leave.kind ? `<div class="hint">${esc(r.leave.kind)}</div>` : '') },
        { h: 'الموعد', v: r => esc(reqWhen(r)), nw: 1 },
        { h: 'المدير المباشر', v: r => esc((r.mgr && r.mgr.name) || '—') },
        { h: 'المرحلة', v: r => stChip(r.stage), nw: 1 }], rows, { empty: 'ما فيه طلبات', click: r => r.id })}</section>`;
  },
  mount(root) {
    bindFilters(root, 'ben-requests');
    onAct(root, {
      copyF: async () => { if (await C.copy(C.links.reqForm())) toast('انسخ رابط النموذج'); },
      open: id => reqDlg(D.hr_requests.find(r => r.id === id))
    });
  }
};

function reqDlg(r) {
  if (!r) return;
  const kv = (l, v) => `<div><small>${l}</small><b>${esc(v || '—')}</b></div>`;
  const sg = (t, s) => s ? `<div class="bn-sgn ${s.decision === 'reject' ? 'bad' : ''}"><small>${t}</small><b>${esc(s.name || '')}</b>${s.sig ? `<img src="${esc(s.sig)}" alt="توقيع ${esc(s.name || '')}">` : ''}
      <span class="hint">${s.decision === 'reject' ? 'رفض' : 'اعتمد'} · ${esc(C.stampAr(s.at))}</span>${s.note ? `<span class="hint">${esc(s.note)}</span>` : ''}</div>` : '';
  const L = C.isLeave(r.reqType);
  const body = `<div class="bn-kv">${kv('الموظف', r.emp.name)}${kv('الرقم الوظيفي', r.emp.empNo)}${kv('المسمى', r.emp.title)}${kv('الإدارة', r.emp.dept)}${kv('بريد الموظف', r.emp.email)}${kv('المدير المباشر', r.mgr.name)}</div>
    <h4 class="bn-h4">${esc(r.reqType)} ${stChip(r.stage)}</h4>
    <div class="bn-kv">${L ? kv('نوع الاستئذان', r.leave.kind) + kv('التاريخ', C.dateAr(r.leave.date)) + kv('من', C.timeAr(r.leave.from)) + kv('إلى', C.timeAr(r.leave.to)) + kv('المدة', r.leave.duration) + kv('السبب', r.leave.reason)
      : kv('نوع التصحيح', r.fp.type) + kv('التاريخ', C.dateAr(r.fp.date)) + kv('الوقت الصحيح', C.timeAr(r.fp.time)) + kv('السبب', r.fp.reason)}</div>
    <h4 class="bn-h4">التواقيع</h4><div class="bn-sgns">${sg('الموظف', { name: r.emp.name, sig: r.empSig, at: r.createdAt })}${sg('المدير المباشر', r.mgrSign)}${sg('الموارد البشرية', r.hrSign)}${sg('الرئيس التنفيذي', r.ceoSign)}</div>
    ${r.stage === 'manager' ? `<div class="banner info" style="margin-top:12px"><span>ينتظر توقيع ${esc(r.mgr.name)}. إذا ما وصله الرابط أرسليه له من هنا.</span></div>` : ''}
    ${r.stage === 'ceo' ? `<div class="banner info" style="margin-top:12px"><span>ينتظر توقيع الرئيس التنفيذي. أرسلي له رابط التوقيع.</span></div>` : ''}
    ${r.stage === 'hr' ? `<h4 class="bn-h4">اعتماد الموارد البشرية</h4>
      <label class="bn-f full"><span>الاسم</span><input class="inp" id="hr_n" value="${esc(X.lsGet('vc-ben-hrname', ''))}"></label>
      <div class="bn-pad"><canvas id="hr_sig" aria-label="مساحة التوقيع"></canvas><button type="button" class="btn sm" id="hr_clr">مسح التوقيع</button></div>
      <label class="bn-f full"><span>ملاحظة (اختياري)</span><input class="inp" id="hr_note"></label>
      <label class="bn-chk"><input type="checkbox" id="hr_ceo"> استثناء يحتاج توقيع الرئيس التنفيذي</label>` : ''}
    <h4 class="bn-h4">السجل</h4><ul class="bn-log">${(r.log || []).map(l => `<li><span class="hint">${esc(C.stampAr(l.t))}</span> ${esc(l.a)}${l.by ? ' · ' + esc(l.by) : ''}</li>`).join('')}</ul>`;
  const foot = `${S.isOwner ? '<button class="btn danger" id="rq_rm">حذف</button>' : ''}<a class="btn" href="${esc(C.links.req(r.id))}" target="_blank" rel="noopener">${ico('file')}عرض وطباعة</a>
    ${r.stage === 'manager' ? '<button class="btn" id="rq_m">إرسال رابط المدير</button>' : ''}${r.stage === 'ceo' ? '<button class="btn" id="rq_c">إرسال رابط الرئيس التنفيذي</button>' : ''}
    ${r.stage === 'hr' ? '<button class="btn danger" id="hr_no">رفض</button><button class="btn pri" id="hr_ok">اعتماد</button>' : '<button class="btn" data-close>إغلاق</button>'}`;
  openModal('طلب ' + r.reqType, body, foot, m => {
    const pad = $('#hr_sig', m) ? C.sigPad($('#hr_sig', m)) : null;
    if (pad) $('#hr_clr', m).onclick = () => pad.clear();
    const decide = async ok => {
      const name = $('#hr_n', m).value.trim();
      if (!name) { toast('اكتبي اسمك', 'bad'); return; }
      if (ok && pad.isEmpty()) { toast('وقّعي في المساحة المخصصة', 'bad'); return; }
      const ceo = ok && $('#hr_ceo', m).checked, now = Date.now();
      X.lsSet('vc-ben-hrname', name);
      const patch = { hrSign: { name, sig: pad.data(), at: now, decision: ok ? 'approve' : 'reject', note: $('#hr_note', m).value.trim(), by: S.uid }, needCeo: ceo,
        stage: ok ? (ceo ? 'ceo' : 'done') : 'rejected', updatedAt: now,
        log: [...(r.log || []), { t: now, a: ok ? (ceo ? 'اعتمدت الموارد البشرية، وأُحيل للرئيس التنفيذي' : 'اعتمدت الموارد البشرية الطلب') : 'رفضت الموارد البشرية الطلب', by: name }] };
      if (await write(() => B.db.collection('hr_requests').doc(r.id).update(patch), ok ? 'انعتمد الطلب' : 'انرفض الطلب')) { pad.stop(); closeModal(); if (ceo) setTimeout(() => sendCeo({ ...r, ...patch }), 200); }
    };
    if ($('#hr_ok', m)) { $('#hr_ok', m).onclick = () => decide(true); $('#hr_no', m).onclick = () => decide(false); }
    if ($('#rq_m', m)) $('#rq_m', m).onclick = () => C.mail({ to: r.mgr.email, subject: `اعتماد طلب ${r.reqType} — ${r.emp.name}`,
      body: `السلام عليكم ${r.mgr.name}،\n\nفيه طلب ${r.reqType} من ${r.emp.name} بانتظار توقيعكم. افتح الرابط وراجع الطلب ثم اعتمده أو ارفضه:\n\n${C.links.mgr(r.id)}\n\nرأس المال البشري` });
    if ($('#rq_c', m)) $('#rq_c', m).onclick = () => sendCeo(r);
    if ($('#rq_rm', m)) $('#rq_rm', m).onclick = async () => { if (await confirmBox('حذف هذا الطلب نهائيًا؟', 'حذف') && await write(() => B.db.collection('hr_requests').doc(r.id).delete(), 'انحذف الطلب')) closeModal(); };
  });
}
function sendCeo(r) {
  openModal('إرسال للرئيس التنفيذي', `<p style="margin-top:0">الطلب يحتاج توقيع الرئيس التنفيذي. أرسلي له الرابط بالإيميل أو انسخيه.</p>
    <label class="bn-f full"><span>بريد الرئيس التنفيذي</span><input class="inp" id="ce_m" dir="ltr" value="${esc(X.lsGet('vc-ben-ceo', ''))}" placeholder="name@valuecapital.sa"></label>
    <input class="inp" dir="ltr" readonly value="${esc(C.links.ceo(r.id))}" onfocus="this.select()">`,
    '<button class="btn" id="ce_cp">نسخ الرابط</button><button class="btn pri" id="ce_go">فتح الإيميل</button>', m => {
      $('#ce_cp', m).onclick = async () => { if (await C.copy(C.links.ceo(r.id))) toast('انسخ الرابط'); };
      $('#ce_go', m).onclick = () => { const to = $('#ce_m', m).value.trim(); X.lsSet('vc-ben-ceo', to);
        C.mail({ to, subject: `اعتماد استثناء: طلب ${r.reqType} — ${r.emp.name}`, body: `السلام عليكم،\n\nطلب ${r.reqType} من ${r.emp.name} يحتاج اعتمادكم كاستثناء، بعد اعتماد المدير المباشر والموارد البشرية:\n\n${C.links.ceo(r.id)}\n\nرأس المال البشري` }); };
    });
}

/* ---------- التنسيق ---------- */
const css = `
.bn-strip{display:flex;flex-wrap:wrap;background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:6px 0}
.bn-strip>div{flex:1 1 150px;padding:12px 20px;display:flex;flex-direction:column;gap:1px;border-inline-start:1px solid var(--line)}.bn-strip>div:first-child{border-inline-start:0}
.bn-strip b{font-size:28px;font-weight:700;line-height:1.15}.bn-strip span{font-size:14px;font-weight:500}.bn-strip small{font-size:12.5px;color:var(--muted)}
.bn-plist{list-style:none;margin:0;padding:0}.bn-plist li+li{border-top:1px solid var(--line)}
.bn-prow{all:unset;box-sizing:border-box;width:100%;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1.3fr) minmax(0,1fr) auto;gap:18px;align-items:center;padding:14px 20px;cursor:pointer}
.bn-prow:hover{background:var(--soft)}.bn-prow:focus-visible{outline:2px solid var(--brand);outline-offset:-2px}
.bn-pn b{display:block;font-size:16px;color:var(--brand)}.bn-pp{display:flex;flex-direction:column;gap:4px}.bn-pt{display:flex;gap:10px;align-items:center}.bn-go{font-size:20px;color:var(--muted)}
.bn-mtr{display:inline-flex;align-items:center;gap:3px}.bn-mtr i{width:10px;height:10px;border-radius:50%;background:var(--line)}.bn-mtr i.on{background:var(--brand)}.bn-mtr i.half{background:linear-gradient(90deg,var(--line) 50%,var(--brand) 50%)}.bn-mtr b{margin-inline-start:6px;font-size:14px}
.bn-stk{display:flex;height:22px;border-radius:7px;overflow:hidden;background:var(--soft)}.bn-stk i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:11px;color:#fff;font-weight:700}
.bn-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--muted)}.bn-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:-1px}
.bn-det>summary{cursor:pointer;list-style:none}.bn-det>summary::-webkit-details-marker{display:none}.bn-det:not([open])>summary{border-bottom:0}
.bn-det>summary h3::after{content:"＋";font-size:14px;color:var(--muted);margin-inline-start:6px}.bn-det[open]>summary h3::after{content:"−"}
@media(max-width:700px){.bn-prow{grid-template-columns:minmax(0,1fr) auto;gap:8px 12px}.bn-pp{grid-column:1/-1}.bn-strip>div{flex-basis:45%;border-inline-start:0}}
.bn-pp .bar{height:8px;min-width:0}
.bn-back{margin-bottom:8px}
.bn-sec{font-size:12.5px;font-weight:700;color:var(--muted);margin:12px 0 4px}.bn-sec:first-child{margin-top:0}
.bn-q{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1.3fr) 46px;gap:14px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--line)}
.bn-q span small{display:block;font-size:11px}.bn-q b{text-align:left}

.bn-h4{margin:16px 0 8px;font-size:14.5px;display:flex;gap:8px;align-items:center}
.bn-notes{margin:0;padding-inline-start:20px;display:grid;gap:6px}
.bn-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.bn-f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--muted)}.bn-f.full{grid-column:1/-1}.bn-f .inp{color:var(--ink)}
.bn-pick{max-height:220px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:6px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 12px}
.bn-pick label{display:flex;gap:6px;align-items:center;padding:4px 0;font-size:14px}.bn-pick label[hidden]{display:none}
.bn-rg{display:grid;grid-template-columns:minmax(0,1fr) repeat(5,54px);gap:4px 2px;align-items:center;font-size:13.5px;margin-bottom:10px}
.bn-rg .h{font-size:11px;color:var(--muted);text-align:center}.bn-rg label{display:flex;justify-content:center}.bn-rg .sec{grid-column:1/-1;font-weight:700;font-size:12.5px;color:var(--muted);margin-top:6px}
.bn-rg input{width:18px;height:18px;accent-color:var(--brand)}
.bn-sigv img,.bn-sgn img{max-width:220px;max-height:80px;display:block;background:#fff;border-radius:8px;border:1px solid var(--line);margin-top:4px}
.bn-kv{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 16px}.bn-kv small{display:block;color:var(--muted);font-size:12px}.bn-kv b{font-weight:600}
.bn-sgns{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.bn-sgn{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}
.bn-sgn.bad{border-color:var(--bad)}.bn-sgn small{color:var(--muted)}
.bn-pad{display:flex;flex-direction:column;gap:6px;margin:10px 0}.bn-pad canvas{width:100%;height:150px;border:1.5px dashed var(--line);border-radius:12px;background:#fff}.bn-pad .btn{align-self:flex-start}
.bn-chk{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:14px}
.bn-log{margin:0;padding-inline-start:18px;font-size:13.5px;display:grid;gap:4px}
@media(max-width:600px){.bn-form{grid-template-columns:1fr}.bn-rg{grid-template-columns:minmax(0,1fr) repeat(5,34px);font-size:12.5px}.bn-rg .h{font-size:9.5px}.bn-q{grid-template-columns:minmax(0,1fr) 70px 40px}}
.pz{position:fixed;inset:0;z-index:9999;background:#120d24;color:#fff;display:flex;flex-direction:column}
.pz-stage{flex:1;display:flex;align-items:center;justify-content:center;padding:3vh 3vw;position:relative;min-height:0}
.pz-slide{width:min(100%,calc((100vh - 120px)*16/9));aspect-ratio:16/9;background:linear-gradient(135deg,#2a1c66,#3E2C82 60%,#5a3fb0);border-radius:18px;padding:5% 6%;display:flex;flex-direction:column;justify-content:center;gap:2.2vh;overflow:hidden;font-size:min(2.1vw,3.6vh)}
.pz-slide h2{margin:0 0 1vh;font-size:2.1em}.pz-c{text-align:center}.pz-c small{font-size:1.1em;opacity:.8}.pz-c h1{font-size:3.2em;margin:.3em 0}.pz-c p{opacity:.85;font-size:1.2em}
.pz-k{display:grid;grid-template-columns:repeat(5,1fr);gap:2%}.pz-k div{background:rgba(255,255,255,.1);border-radius:14px;padding:6% 4%;text-align:center}.pz-k b{display:block;font-size:2.4em}.pz-k span{opacity:.85;font-size:.95em}
.pz-q{display:grid;grid-template-columns:1.3fr 1fr 3.2em;gap:3%;align-items:center;font-size:1.1em}.pz-bar{height:.8em;background:rgba(255,255,255,.15);border-radius:99px;overflow:hidden}.pz-bar i{display:block;height:100%;background:#C9B8FF;border-radius:99px}.pz-q b{text-align:left}
.pz-tl{display:grid;grid-template-columns:1fr 1fr;gap:4%}.pz-tl div{border-radius:16px;padding:6%;display:flex;flex-direction:column;gap:.4em;background:rgba(255,255,255,.1)}.pz-tl .good{box-shadow:inset 0 0 0 3px #7BE0A8}.pz-tl .bad{box-shadow:inset 0 0 0 3px #FF9EC4}.pz-tl b{font-size:1.4em}.pz-tl span{font-size:1.8em;font-weight:700}
.pz-n{margin:0;padding-inline-start:1.2em;display:grid;gap:.7em;font-size:1.05em;line-height:1.5}
.pz-logo{position:absolute;bottom:calc(3vh + 2%);left:calc(3vw + 2%);height:5vh;opacity:.35;filter:brightness(0) invert(1)}
.pz-bar0{display:flex;gap:10px;align-items:center;padding:10px 16px;background:#0c0819}.pz-bar0 .btn{color:#fff;background:transparent;border-color:rgba(255,255,255,.3)}
@media(prefers-reduced-motion:no-preference){.pz-slide{animation:pzIn .25s ease}@keyframes pzIn{from{opacity:.4;transform:translateY(6px)}to{opacity:1;transform:none}}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
