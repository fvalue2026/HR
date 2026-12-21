/* =====================================================================
   لوحة القسم — مزايا الموظفين ‹الانضمام›
   الموظفون الجدد، ورابط استبيان الرضا عن تجربة الانضمام (onboarding-eval.html)، ولوحة النتائج
   المجموعات: onb_hires · onb_public (اللي يقراه الرابط) · onb_responses (معرّفها = معرّف الموظف)
   ===================================================================== */
(function () {
'use strict';
const X = window.HRX, C = window.BC, BASE = window.BEN;
if (!X || !C || !BASE || !C.OQ) return;
const { S, D, PAGES, $, $$, esc, num, today, nowISO, yOf, head, table, ico, openModal, closeModal, confirmBox, toast, onAct, F, setF, schedule } = X;
const { OQ, OA, OSAT, OCOMMENT } = C;

const COLS = ['onb_hires', 'onb_responses'];
COLS.forEach(c => { D[c] = []; });
const O = { db: null, unsub: [], err: {} };
const DUE = 30;   // يوم من المباشرة: بعدها يطلع تنبيه إذا ما وصل الرد

/* نربط مع اشتراكات وتنبيهات مزايا الموظفين */
window.BEN = {
  start(db) { BASE.start(db); this.stopO(); O.db = db;
    COLS.forEach(c => O.unsub.push(db.collection(c).onSnapshot(
      s => { D[c] = s.docs.map(d => {
        const row = { ...d.data(), id: d.id };
        if (c === 'onb_hires') row.dept = PROC.deptName(row.dept);
        return row;
      }); O.err[c] = ''; schedule(); },
      e => { O.err[c] = (e && e.code) || 'error'; schedule(); }))); },
  stopO() { O.unsub.forEach(f => { try { f(); } catch (e) {} }); O.unsub = []; COLS.forEach(c => { D[c] = []; }); },
  stop() { BASE.stop(); this.stopO(); },
  alerts() {
    const out = BASE.alerts(), late = D.onb_hires.filter(h => isLate(h));
    if (late.length) out.push(['warn', (late.length === 1 ? `موظف جديد مر على مباشرته أكثر من ${DUE} يوم وما عبّى استبيان الانضمام: `
      : `${late.length === 2 ? 'موظفان جديدان' : late.length + ' موظفين جدد'} مر على مباشرتهم أكثر من ${DUE} يوم وما عبّوا استبيان الانضمام: `) + late.slice(0, 4).map(h => h.name).join('، '), 'ben-onboarding']);
    return out;
  }
};

const respOf = id => D.onb_responses.find(r => r.id === id);
const daysFrom = d => d ? Math.floor((Date.parse(today()) - Date.parse(String(d).slice(0, 10))) / 864e5) : null;
const isLate = h => !respOf(h.id) && h.startDate && daysFrom(h.startDate) > DUE;
const yearOf = h => yOf(h.startDate || (respOf(h.id) && new Date(respOf(h.id).at).toISOString()) || h.createdAt || '');
const plural = n => n === 1 ? 'رد واحد' : n === 2 ? 'ردّين' : (n >= 3 && n <= 10) ? n + ' ردود' : n + ' رد';
const f2 = n => n == null ? '–' : n.toFixed(2);
const pctS = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
const dayW = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : (n >= 3 && n <= 10) ? n + ' أيام' : n + ' يوم';
const write = async (fn, okMsg) => { try { await fn(); if (okMsg) toast(okMsg); return true; } catch (e) { console.warn(e); toast('ما انحفظ: ' + ((e && e.code) || 'خطأ'), 'bad'); return false; } };
const rulesBanner = () => COLS.some(c => O.err[c] === 'permission-denied')
  ? `<div class="banner warn">${ico('alert')}<span>قسم Onboarding يحتاج قواعد Firebase الجديدة. نشر ملف firestore.rules من المستودع في Firebase ثم تحديث الصفحة.</span></div>` : '';
const pubOf = h => ({ hireId: h.id, name: h.name || '', open: true });
async function saveHire(h) { const b = O.db.batch(); b.set(O.db.collection('onb_hires').doc(h.id), h); b.set(O.db.collection('onb_public').doc(h.token), pubOf(h)); await b.commit(); }

function stats(hires) {
  const rs = hires.map(h => respOf(h.id)).filter(Boolean);
  const q = OQ.map((x, i) => { const c = { y: 0, p: 0, n: 0 }; rs.forEach(r => { const a = r.answers && r.answers[x.k]; if (c[a] != null) c[a]++; }); const n = c.y + c.p + c.n; return { ...x, i, c, n, full: n ? c.y / n : null }; });
  const sat = rs.map(r => r.overall).filter(v => v >= 1 && v <= 5), dist = [0, 0, 0, 0, 0]; sat.forEach(v => dist[v - 1]++);
  const allA = q.reduce((a, x) => a + x.n, 0), allY = q.reduce((a, x) => a + x.c.y, 0);
  const weak = q.filter(x => x.n && x.c.y < x.n).sort((a, b) => a.full - b.full || a.i - b.i);
  return { rs, q, sat: sat.length ? sat.reduce((a, b) => a + b, 0) / sat.length : null, dist, allA, allY, weak,
    notes: rs.map(r => String(r.comment || '').trim()).filter(t => t && !C.TRIVIAL.test(t)) };
}
const A_C = { y: '#442182', p: '#B9A6EE', n: '#C8327A' };   // ألوان الهوية: بنفسجي، لافندر، وردي داكن
const S_C = ['#C8327A', '#E7A3BF', '#D9D2E6', '#A58BE0', '#442182'];   // غير راضي تماما ← راضي تماما
const strip = items => `<div class="bn-strip">${items.map(([v, l, sub]) => `<div><b class="num">${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`).join('')}</div>`;
/* دائرة: أجزاء [عدد، لون] وفي الوسط الرقم */
const donut = (parts, center, sub, label, big) => { const r = 38, c = 2 * Math.PI * r, n = parts.reduce((a, p) => a + p[0], 0); let off = 0;
  const segs = n ? parts.map(([v, col]) => { if (!v) return ''; const len = v / n * c, gap = v === n ? 0 : 1.2;
    const el = `<circle r="${r}" cx="50" cy="50" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="butt" stroke-dasharray="${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}" stroke-dashoffset="${-off}"/>`; off += len; return el; }).join('') : '';
  return `<svg viewBox="0 0 100 100" class="on-dn${big ? ' big' : ''}" role="img" aria-label="${esc(label)}"><g transform="rotate(-90 50 50)"><circle r="${r}" cx="50" cy="50" fill="none" stroke="var(--on-track)" stroke-width="7"/>${segs}</g>
    <text x="50" y="${sub ? 50 : 56}" text-anchor="middle" class="v">${center}</text>${sub ? `<text x="50" y="66" text-anchor="middle" class="s">${sub}</text>` : ''}</svg>`; };
const stk = (parts, label) => { const n = parts.reduce((a, p) => a + p[0], 0);
  return `<div class="bn-stk" role="img" aria-label="${esc(label)}">${n ? parts.map(([c, col, l]) => c ? `<i style="width:${(c / n * 100).toFixed(2)}%;background:${col}" title="${esc(l)}: ${c}">${c / n >= 0.12 ? c : ''}</i>` : '').join('') : ''}</div>`; };

PAGES['ben-onboarding'] = {
  html() {
    const hires = D.onb_hires.filter(h => String(yearOf(h)) === String(S.year)).sort((a, b) => String(b.startDate || '').localeCompare(String(a.startDate || '')));
    const s = stats(hires), done = s.rs.length, late = hires.filter(isLate);
    const emps = D.ic_employees.filter(e => e.status !== 'left' && e.joinDate && daysFrom(e.joinDate) <= 90 && daysFrom(e.joinDate) >= -30
      && !D.onb_hires.some(h => h.empId === e.id || (h.email && e.email && h.email.toLowerCase() === String(e.email).toLowerCase()) || h.name === e.name));
    const imp = S.isOwner ? `<button class="btn" data-act="imp">${ico('upload')}استيراد الردود السابقة</button>` : '';
    const qRow = x => `<div class="bn-q ${s.weak[0] && x.k === s.weak[0].k ? 'lo' : ''}"><span>${esc(x.s)}${s.weak[0] && x.k === s.weak[0].k ? ' <span class="chip bad">الأقل</span>' : ''}<small class="hint">${esc(x.ar)}</small></span>
      ${stk(OA.map(([k, l]) => [x.c[k], A_C[k], l]), x.s + ': ' + OA.map(([k, l]) => l + ' ' + x.c[k]).join('، '))}<b class="num">${x.full == null ? '–' : Math.round(x.full * 100) + '%'}</b></div>`;
    return head('Onboarding · ' + S.year, 'رضا الموظفين الجدد عن تجربة الانضمام. إضافة الموظف الجديد وإرسال رابط الاستبيان إليه بعد مباشرته',
      `${imp}<button class="btn pri" data-act="new">${ico('plus')}موظف جديد</button>`) + rulesBanner() +
      (emps.length ? `<div class="banner info"><span>${emps.length === 1 ? 'موظف انضم مؤخرًا وما انضاف هنا' : emps.length + ' موظفين انضموا مؤخرًا وما انضافوا هنا'}: ${emps.map(e => `<button class="btn sm" data-act="addEmp" data-id="${esc(e.id)}">${ico('plus')}${esc(e.name)}</button>`).join(' ')}</span></div>` : '') +
      strip([[hires.length, 'موظف جديد', late.length ? `${late.length} تجاوز ${DUE} يوم بدون رد` : ''], [pctS(done, hires.length), 'عبّوا الاستبيان', `${done} من ${hires.length}`],
        [f2(s.sat), 'الرضا العام من 5', s.sat == null ? '' : OSAT[Math.max(0, Math.round(s.sat) - 1)]], [pctS(s.allY, s.allA), 'إجابات «نعم بشكل كامل»', s.weak.length ? 'الأقل: ' + s.weak[0].s : '']]) +
      `<section class="card mt"><div class="card-h"><h3>نتائج الاستبيان</h3><div class="bn-leg">${OA.map(([k, l]) => `<span><i style="background:${A_C[k]}"></i>${l}</span>`).join('')}</div></div><div class="pad">
        ${done ? `<div class="on-hero">${donut(S_C.map((col, i) => [s.dist[i], col]).reverse(), f2(s.sat), 'من 5', 'الرضا العام ' + f2(s.sat) + ' من 5', 1)}
            <div class="on-hero-t"><b>الرضا العام عن تجربة الانضمام</b><span class="hint">${plural(done)}</span>
              <ul class="on-dist">${OSAT.map((l, i) => [l, s.dist[i], S_C[i]]).reverse().filter(x => x[1]).map(([l, c, col]) => `<li><i style="background:${col}"></i>${esc(l)}<b class="num">${c}</b></li>`).join('')}</ul></div></div>
          <div class="on-grid">${s.q.map(x => { const lo = s.weak[0] && x.k === s.weak[0].k;
            return `<div class="on-c ${lo ? 'lo' : ''}" title="${esc(x.ar)}" tabindex="0">${donut(OA.map(([k]) => [x.c[k], A_C[k]]), x.full == null ? '–' : Math.round(x.full * 100) + '%', '', x.s + ': ' + OA.map(([k, l]) => l + ' ' + x.c[k]).join('، '))}
              <b>${esc(x.s)}</b>${lo ? '<span class="on-tag">الأقل</span>' : ''}<small class="hint">${OA.map(([k, l]) => x.c[k] ? `${l} ${x.c[k]}` : '').filter(Boolean).join(' · ') || '—'}</small></div>`; }).join('')}</div>`
          : `<div class="empty">ما وصلت ردود في ${S.year} بعد.</div>`}</div></section>
      <section class="card mt"><div class="card-h"><h3>ملاحظات الموظفين</h3><small>بدون الأسماء</small></div><div class="pad">
        ${s.notes.length ? `<ul class="bn-notes">${s.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<div class="empty">ما فيه ملاحظات</div>'}</div></section>
      <section class="card mt"><div class="card-h"><h3>الموظفون الجدد <span class="hint">(${hires.length})</span></h3><small>النقر على الموظف لإرسال الرابط أو عرض ردّه</small></div>
      ${table([{ h: 'الاسم', v: h => `<b>${esc(h.name)}</b><div class="hint">${esc([h.title, h.dept].filter(Boolean).join(' · '))}</div>` },
        { h: 'المباشرة', v: h => h.startDate ? esc(C.dateAr(h.startDate)) + `<div class="hint">${daysFrom(h.startDate) >= 0 ? 'من ' + dayW(daysFrom(h.startDate)) : 'بعد ' + dayW(-daysFrom(h.startDate))}</div>` : '—', nw: 1 },
        { h: 'الاستبيان', v: h => { const r = respOf(h.id); return r ? `<span class="chip good">عبّى</span><div class="hint">${esc(C.dateAr(new Date(r.at).toLocaleDateString('en-CA')))}</div>` : isLate(h) ? '<span class="chip bad">متأخر</span>' : h.sentAt ? '<span class="chip warn">انرسل الرابط</span>' : '<span class="chip mut">ما انرسل</span>'; }, nw: 1 },
        { h: 'الرضا', v: h => { const r = respOf(h.id); return r && r.overall ? esc(OSAT[r.overall - 1]) : '—'; } }], hires,
        { empty: 'ما فيه موظفين جدد في ' + S.year + '. إضافة موظف جديد.', click: h => h.id })}</section>`;
  },
  mount(root) {
    onAct(root, {
      new: () => hireForm(null), imp: () => importDlg(),
      addEmp: (id, el) => { const e = D.ic_employees.find(x => x.id === (el && el.dataset.id || id)); if (e) hireForm(null, e); },
      open: id => hireDlg(D.onb_hires.find(h => h.id === id))
    });
  }
};

/* إضافة أو تعديل موظف جديد: من قائمة الموظفين أو بالكتابة */
function hireForm(h, fromEmp) {
  const isNew = !h, e0 = fromEmp || {};
  const v = h ? { ...h } : { name: e0.name || '', email: e0.email || '', dept: e0.dept || '', title: e0.title || '', startDate: e0.joinDate || today(), empId: e0.id || '' };
  const emps = D.ic_employees.filter(e => e.status !== 'left').sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  const f = (k, l, type = 'text', full) => `<label class="bn-f ${full ? 'full' : ''}"><span>${l}</span><input class="inp" id="hf_${k}" type="${type}" value="${esc(v[k] || '')}" ${k === 'email' ? 'dir="ltr"' : ''}></label>`;
  openModal(isNew ? 'موظف جديد' : 'تعديل بيانات الموظف', `<div class="bn-form">
      ${emps.length && isNew ? `<label class="bn-f full"><span>من قائمة الموظفين (اختياري)</span><select class="inp" id="hf_emp"><option value="">اختيار موظف لتعبئة بياناته</option>${emps.map(e => `<option value="${esc(e.id)}" ${e.id === v.empId ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>` : ''}
      ${f('name', 'الاسم *', 'text', 1)}${f('email', 'البريد الإلكتروني')}${f('startDate', 'تاريخ المباشرة', 'date')}<label class="bn-f"><span>الإدارة</span><select class="inp" id="hf_dept"><option value="">اختيار الإدارة</option>${PROC.deptOptions([v.dept, ...emps.map(e=>e.dept)]).map(d=>`<option value="${esc(d)}" ${d===PROC.deptName(v.dept)?'selected':''}>${esc(d)}</option>`).join('')}</select></label>${f('title', 'المسمى الوظيفي')}</div>`,
    `${isNew ? '' : '<button class="btn danger" id="hf_del">حذف</button>'}<button class="btn" data-close>إلغاء</button><button class="btn pri" id="hf_save">حفظ</button>`,
    m => {
      const pick = $('#hf_emp', m);
      if (pick) pick.onchange = () => { const e = emps.find(x => x.id === pick.value); if (!e) return; v.empId = e.id;
        [['name', e.name], ['email', e.email], ['dept', e.dept], ['title', e.title], ['startDate', e.joinDate]].forEach(([k, val]) => { if (val) $('#hf_' + k, m).value = val; }); };
      $('#hf_save', m).onclick = async () => {
        const g = k => $('#hf_' + k, m).value.trim();
        if (!g('name')) { toast('إدخال اسم الموظف', 'bad'); return; }
        const id = h ? h.id : X.newId('onb');
        const doc = { ...(h || {}), id, name: g('name'), email: g('email').toLowerCase(), dept: PROC.deptName(g('dept')), title: g('title'), startDate: g('startDate'), empId: (pick && pick.value) || v.empId || '',
          token: (h && h.token) || C.rid(18), updatedAt: nowISO(), updatedBy: S.uid, ...(h ? {} : { createdAt: nowISO(), createdBy: S.uid }) };
        $('#hf_save', m).disabled = true;
        if (await write(() => saveHire(doc), isNew ? 'انضاف الموظف' : 'انحفظ')) { closeModal(); if (isNew) setTimeout(() => hireDlg(doc), 150); }
        else $('#hf_save', m).disabled = false;
      };
      const del = $('#hf_del', m);
      if (del) del.onclick = async () => {
        const r = respOf(h.id);
        if (!await confirmBox(`حذف ${h.name}${r ? ' ومعه ردّه على الاستبيان' : ''}؟ ما يمكن التراجع.`, 'حذف')) return;
        await write(async () => { const b = O.db.batch(); if (r) b.delete(O.db.collection('onb_responses').doc(h.id));
          b.delete(O.db.collection('onb_hires').doc(h.id)); if (h.token) b.delete(O.db.collection('onb_public').doc(h.token)); await b.commit(); }, 'انحذف');
        closeModal();
      };
    });
}

/* الموظف: الرابط والإيميل، وردّه أو إدخاله يدويًا */
function hireDlg(h) {
  if (!h) return;
  const r = respOf(h.id), v = r || { answers: {}, overall: 0, comment: '' }, link = C.links.onbForm(h.token);
  const src = { online: 'وصل من الرابط', import: 'منقول من Microsoft Forms', manual: 'إدخال يدوي' };
  const grid = `<div class="bn-rg on-rg"><span></span>${OA.map(([, l]) => `<span class="h">${l}</span>`).join('')}
    ${OQ.map(q => `<span title="${esc(q.ar)}">${esc(q.s)}</span>${OA.map(([k, l]) => `<label><input type="radio" name="oq_${q.k}" value="${k}" aria-label="${esc(q.s + ': ' + l)}" ${v.answers && v.answers[q.k] === k ? 'checked' : ''}></label>`).join('')}`).join('')}</div>
    <label class="bn-f full"><span>الرضا العام</span><select class="inp" id="oq_sat"><option value="">—</option>${OSAT.map((l, i) => `<option value="${i + 1}" ${v.overall === i + 1 ? 'selected' : ''}>${i + 1} · ${l}</option>`).join('')}</select></label>
    <label class="bn-f full"><span>${esc(OCOMMENT)}</span><textarea class="inp" id="oq_cm" rows="2">${esc(v.comment || '')}</textarea></label>`;
  openModal(h.name, `<div class="bn-kv">${[['الإدارة', h.dept], ['المسمى', h.title], ['المباشرة', h.startDate && C.dateAr(h.startDate)], ['البريد', h.email]].map(([l, x]) => `<div><small>${l}</small><b>${esc(x || '—')}</b></div>`).join('')}</div>
    ${r ? `<h4 class="bn-h4">الرد <span class="chip good">عبّى</span> <span class="hint">${esc(src[r.src] || '')}${r.at ? ' · ' + esc(C.stampAr(r.at)) : ''}</span></h4>`
      : `<h4 class="bn-h4">رابط الاستبيان</h4><input class="inp" dir="ltr" readonly value="${esc(link)}" onfocus="this.select()"><p class="hint">الرابط خاص بالموظف واسمه معبّى فيه، ويستقبل ردّ واحد. إذا الموظف عبّى ورقيًا تسجيل الرد تحت.</p>
         <h4 class="bn-h4">إدخال الرد يدويًا</h4>`}
    ${grid}`,
    `<button class="btn" id="oh_edit">${ico('edit')}تعديل البيانات</button>${r ? '<button class="btn danger" id="oh_rm">حذف الرد</button>' : `<button class="btn" id="oh_cp">${ico('link')}نسخ الرابط</button><button class="btn" id="oh_mail">${ico('mail')}إيميل جاهز</button>`}
     <button class="btn pri" id="oh_save">حفظ الرد</button>`,
    m => {
      $('#oh_edit', m).onclick = () => { closeModal(); setTimeout(() => hireForm(h), 120); };
      if ($('#oh_cp', m)) $('#oh_cp', m).onclick = async () => { if (await C.copy(link)) toast('تم نسخ الرابط'); };
      if ($('#oh_mail', m)) $('#oh_mail', m).onclick = async () => {
        if (!h.email) { toast('إضافة بريد الموظف من «تعديل البيانات»', 'bad'); return; }
        C.mail({ to: h.email, subject: 'استبيان الرضا عن تجربة الانضمام',
          body: `السلام عليكم ${String(h.name).split(' ')[0]}،\n\nأهلًا بك في قيمة المالية. يهمنا نعرف رأيك في تجربة انضمامك، ونرجو منك تعبئة الاستبيان من الرابط التالي، ولا يستغرق أكثر من ثلاث دقائق:\n\n${link}\n\nشاكرين لك،\nالموارد البشرية` });
        if (!h.sentAt) await write(() => O.db.collection('onb_hires').doc(h.id).update({ sentAt: nowISO() }));
      };
      if ($('#oh_rm', m)) $('#oh_rm', m).onclick = async () => { if (await confirmBox(`حذف رد ${h.name}؟`, 'حذف') && await write(() => O.db.collection('onb_responses').doc(h.id).delete(), 'انحذف الرد')) closeModal(); };
      $('#oh_save', m).onclick = async () => {
        const answers = {}; OQ.forEach(q => { const c = $(`input[name="oq_${q.k}"]:checked`, m); if (c) answers[q.k] = c.value; });
        const overall = +$('#oq_sat', m).value || 0;
        if (!Object.keys(answers).length && !overall) { toast('ما فيه إجابات للحفظ', 'bad'); return; }
        const doc = { ...(r || {}), hireId: h.id, name: h.name, answers, overall, comment: $('#oq_cm', m).value.trim(), at: (r && r.at) || Date.now(), src: (r && r.src) || 'manual', editedBy: S.uid, editedAt: nowISO() };
        delete doc.id;
        if (await write(() => O.db.collection('onb_responses').doc(h.id).set(doc), 'انحفظ الرد')) closeModal();
      };
    });
}

/* استيراد ردود Microsoft Forms السابقة (ملف JSON جاهز) — يعيد الكتابة على نفس المعرفات لو تكرر */
function importDlg() {
  openModal('استيراد الردود السابقة', `<p style="margin-top:0">اختيار ملف البيانات الوارد (.json). ينقل الموظفين وردودهم، وعند استيراده مرتين لا يتكرر شيء.</p>
    <input class="inp" type="file" id="oiF" accept=".json,application/json"><div class="hint" id="oiS" style="margin-top:8px"></div>`,
    '<button class="btn" data-close>إغلاق</button><button class="btn pri" id="oiGo" disabled>استيراد</button>', m => {
      let data = null;
      $('#oiF', m).onchange = async e => {
        try { data = JSON.parse(await e.target.files[0].text()); } catch (x) { data = null; }
        const ok = data && data.kind === 'vc-onboarding' && Array.isArray(data.hires) && Array.isArray(data.responses);
        $('#oiS', m).textContent = ok ? `فيه ${data.hires.length} موظف و${data.responses.length} رد.` : 'الملف مو ملف بيانات الانضمام.';
        $('#oiGo', m).disabled = !ok;
      };
      $('#oiGo', m).onclick = async () => {
        $('#oiGo', m).disabled = true;
        const ok = await write(async () => { const b = O.db.batch();
          data.hires.forEach(h => { const d = { ...h, dept: PROC.deptName(h.dept), updatedAt: nowISO(), updatedBy: S.uid }; b.set(O.db.collection('onb_hires').doc(h.id), d); b.set(O.db.collection('onb_public').doc(h.token), pubOf(d)); });
          data.responses.forEach(r => b.set(O.db.collection('onb_responses').doc(r.hireId), r)); await b.commit(); },
          `انتقل ${data.hires.length} موظف و${data.responses.length} رد`);
        if (ok) closeModal(); else $('#oiGo', m).disabled = false;
      };
    });
}

const st = document.createElement('style');
st.textContent = `:root{--on-track:#EFEBF6}[data-theme=dark]{--on-track:rgba(255,255,255,.08)}
.on-dn{width:96px;height:96px;flex:none;transition:transform .2s ease}.on-dn.big{width:140px;height:140px}.on-dn text{font-family:inherit;fill:var(--ink)}.on-dn .v{font-size:16px;font-weight:700}.on-dn .s{font-size:8.5px;fill:var(--muted)}
.on-hero{display:flex;gap:28px;align-items:center;flex-wrap:wrap;padding-bottom:18px;margin-bottom:18px;border-bottom:1px solid var(--line)}.on-hero-t{display:flex;flex-direction:column;gap:4px;min-width:200px}.on-hero-t>b{font-size:16px}
.on-hero:hover .on-dn.big{transform:scale(1.05)}
.on-dist{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}.on-dist li{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;background:var(--soft);border-radius:99px;padding:4px 12px}.on-dist i{width:9px;height:9px;border-radius:50%}.on-dist b{font-weight:700}
.on-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.on-c{border:1px solid var(--line);border-radius:14px;padding:16px 12px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;background:var(--card);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease;outline:0}
.on-c>b{font-size:13.5px;line-height:1.4}.on-c small{font-size:12px}
.on-c:hover,.on-c:focus-visible{transform:translateY(-4px) scale(1.04);box-shadow:0 14px 28px -14px rgba(68,33,130,.4);border-color:var(--brand-100,#ECE6F7);position:relative;z-index:1}
.on-c:hover .on-dn,.on-c:focus-visible .on-dn{transform:scale(1.08)}.on-c:focus-visible{border-color:var(--brand)}
.on-c.lo{background:var(--soft)}.on-tag{font-size:11.5px;font-weight:600;color:var(--brand);background:var(--brand-100,#ECE6F7);border-radius:99px;padding:1px 10px}
@media(prefers-reduced-motion:reduce){.on-c,.on-dn{transition:none}.on-c:hover,.on-c:focus-visible{transform:none}.on-c:hover .on-dn,.on-hero:hover .on-dn.big{transform:none}}
.on-rg{grid-template-columns:minmax(0,1fr) repeat(3,78px)}.bn-q.lo>span:first-child{color:var(--bad)}
.banner .btn.sm{margin:2px}@media(max-width:600px){.on-rg{grid-template-columns:minmax(0,1fr) repeat(3,48px)}}`;
document.head.appendChild(st);
})();
