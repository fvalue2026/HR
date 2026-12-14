/* الاستبيانات وقياس الرضا: استيراد نتائج Microsoft Forms من Excel مع المعاينة قبل الاعتماد، وتحليل كل سؤال،
   والملاحظات، وخطة التحسين، والمقارنة. النتائج التفصيلية في مجموعة ic_surveys ومتاحة لفريق التواصل فقط (canIC).
   الاستيراد يتجاهل أعمدة الهوية (الاسم والبريد والمعرف) فما تُحفظ أسماء ولا إيميلات. لا توجد نتائج وهمية. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, head, ico, onAct, toast, can, render, openModal, closeModal, confirmBox } = X;
const CENTER = 'https://claude.ai/artifact/7pesLaEDijv3W941wbnnhr';   // مركز قياس تجربة الموظف (الرابط السابق في القائمة)

/* ---------- البيانات ---------- */
function load() {
  if (S._svSub || !S.db || !can('ic')) return;
  S._svSub = true;
  try { S.unsub.push(S.db.collection('ic_surveys').onSnapshot(s => { S.icSurveys = s.docs.map(d => ({ ...d.data(), id: d.id })); X.schedule(); }, () => { S.icSurveys = S.icSurveys || []; })); } catch (e) {}
}
const all = () => (S.icSurveys || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));

/* تحليل استبيان: الرضا = مجموع الدرجات ÷ الدرجات الممكنة × 100 (أسئلة المقياس فقط)، والاستجابة = الردود الصحيحة ÷ المستهدفين */
function stats(sv) {
  sv = norm(sv);
  const qs = sv.questions || [], rs = sv.responses || [], mx = num(sv.scaleMax) || 5;
  let sum = 0, cnt = 0;
  const per = qs.map((q, i) => {
    const vals = rs.map(r => r[i]).filter(v => v !== null && v !== undefined && v !== '');
    if (q.type === 'scale') { const nv = vals.map(Number).filter(v => isFinite(v)); const s = nv.reduce((a, v) => a + v, 0); sum += s; cnt += nv.length;
      const dist = Array.from({ length: mx }, (_, k) => nv.filter(v => Math.round(v) === k + 1).length);
      return { q, n: nv.length, avg: nv.length ? s / nv.length : null, pct: nv.length ? s / (nv.length * mx) * 100 : null, dist }; }
    if (q.type === 'choice') { const c = {}; vals.forEach(v => { c[v] = (c[v] || 0) + 1; }); return { q, n: vals.length, counts: Object.entries(c).sort((a, b) => b[1] - a[1]) }; }
    return { q, n: vals.length, texts: vals.map(String).filter(t => t.trim().length > 1) };
  });
  const valid = rs.filter(r => r.some(v => v !== null && v !== undefined && v !== '')).length, tg = num(sv.targetCount);
  return { per, sat: cnt ? sum / (cnt * mx) * 100 : null, valid, resp: tg > 0 ? valid / tg * 100 : null, sum, max: cnt * mx };
}

/* واجهة مؤشرات الأداء (ICK) ولوحة القيادة */
function kpi(y, a, b) {
  load();
  const ss = all().filter(s => s.date && s.date >= a && s.date <= b && s.status !== 'draft'); if (!ss.length) return null;
  const st = ss.map(s => [s, stats(s)]);
  const sm = st.reduce((x, [, t]) => x + t.sum, 0), mx = st.reduce((x, [, t]) => x + t.max, 0);
  const rv = st.filter(([s]) => num(s.targetCount) > 0), vv = rv.reduce((x, [, t]) => x + t.valid, 0), tg = rv.reduce((x, [s]) => x + num(s.targetCount), 0);
  const html = X.table([{ h: 'الاستبيان', v: ([s]) => esc(s.title) }, { h: 'الردود', n: 1, v: ([s, t]) => `${t.valid}${num(s.targetCount) ? ' / ' + s.targetCount : ''}` }, { h: 'الرضا', n: 1, v: ([, t]) => pc(t.sat) }, { h: 'الاستجابة', n: 1, v: ([, t]) => pc(t.resp) }], st);
  return { sat: mx ? { v: sm / mx * 100, html } : null, resp: tg ? { v: vv / tg * 100, html } : null };
}
const series = y => all().filter(s => yOf(s.date) === y && s.status !== 'draft').reverse().map(s => ({ l: s.title, v: stats(s).sat })).filter(p => p.v !== null);
function forEvent(evId) {
  if (!can('ic')) return { html: '<p class="hint">نتائج الاستبيانات متاحة لفريق التواصل فقط.</p>' };
  const ss = all().filter(s => s.eventId === evId); if (!ss.length) return null;
  return { html: ss.map(s => { const t = stats(s); return `<p><b>${esc(s.title)}</b> · الرضا <b class="num">${pc(t.sat)}</b> · الردود <span class="num">${t.valid}${num(s.targetCount) ? ' من ' + s.targetCount : ''}</span> · الاستجابة <span class="num">${pc(t.resp)}</span> <button type="button" class="lnk" onclick="ICS.open('${esc(s.id)}')">التفاصيل ‹</button></p>`; }).join('') };
}
const pc = v => v === null || v === undefined ? '—' : Math.round(v) + '%';

/* ---------- قراءة ملف Excel ---------- */
const META = /^(id|المعرف|الرقم|start time|وقت البدء|completion time|وقت الإكمال|وقت الانتهاء|email|البريد|البريد الإلكتروني|name|الاسم|last modified time|وقت آخر تعديل|total points|النقاط|quiz feedback|ملاحظات الاختبار|grade posted time|language|اللغة)$/i;
/* مقاييس نصية شائعة → درجة من 5 */
const LIK = [[/^(راض(ٍ|ي)? جد(ًا|ا)|راضي جدا|موافق بشدة|ممتاز|very satisfied|strongly agree|excellent)$/i, 5], [/^(راض(ٍ|ي)?|موافق|جيد جد(ًا|ا)|satisfied|agree|very good)$/i, 4],
  [/^(محايد|جيد|neutral|good)$/i, 3], [/^(غير راض(ٍ|ي)?|غير موافق|مقبول|dissatisfied|disagree|fair)$/i, 2], [/^(غير راض(ٍ|ي)? (إطلاق(ًا|ا)|جد(ًا|ا))|غير موافق بشدة|ضعيف|very dissatisfied|strongly disagree|poor)$/i, 1]];
const likert = v => { const t = String(v).trim(); for (const [re, n] of LIK) if (re.test(t)) return n; return null; };
async function readXlsx(file) {
  const XL = window.XLSX; if (!XL) throw new Error('مكتبة Excel غير محمّلة');
  const wb = XL.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  const rows = XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (!rows.length) throw new Error('الملف فاضي');
  const cols = Object.keys(rows[0]).filter(c => !META.test(String(c).trim()));
  const dropped = Object.keys(rows[0]).filter(c => META.test(String(c).trim()));
  let mx = 5;
  const questions = cols.map(c => {
    const vals = rows.map(r => r[c]).filter(v => v !== '' && v !== null && v !== undefined);
    const nums = vals.filter(v => typeof v === 'number' || /^\d+(\.\d+)?$/.test(String(v).trim())).map(Number);
    if (vals.length && nums.length === vals.length && nums.every(v => v >= 0 && v <= 10)) { const m = Math.max(...nums); if (m > 5) mx = Math.max(mx, m <= 10 ? 10 : m); return { q: String(c), type: 'scale', col: c }; }
    if (vals.length && vals.every(v => likert(v) !== null)) return { q: String(c), type: 'scale', col: c, lik: 1 };
    const uniq = new Set(vals.map(v => String(v).trim()));
    return { q: String(c), type: uniq.size <= 8 && vals.every(v => String(v).length < 60) ? 'choice' : 'text', col: c };
  });
  /* تاريخ الاستبيان: أول وقت إكمال إن وُجد */
  const tc = Object.keys(rows[0]).find(c => /completion time|وقت الإكمال|وقت الانتهاء|start time|وقت البدء/i.test(c));
  const d0 = tc ? rows.map(r => r[tc]).filter(Boolean).map(v => v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10)).filter(v => /^\d{4}-\d\d-\d\d$/.test(v)).sort().pop() : '';
  const responses = rows.map(r => questions.map(q => { const v = r[q.col]; if (v === '' || v === null || v === undefined) return null; if (q.type === 'scale') return q.lik ? likert(v) : Number(v); return String(v).trim(); }));
  return { questions: questions.map(({ q, type }) => ({ q, type })), responses, scaleMax: mx, date: d0, dropped, rows: rows.length };
}

/* ---------- الاستيراد مع المعاينة ---------- */
async function importDlg(pre = {}) {
  if (!can('ic')) { toast('الاستيراد لفريق التواصل فقط.', 'bad'); return; }
  const f = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xls,.csv'; i.onchange = () => res(i.files[0] || null); i.click(); });
  if (!f) return;
  let p; try { p = await readXlsx(f); } catch (e) { toast('تعذّر قراءة الملف: ' + e.message, 'bad'); return; }
  const evOpts = D.ic_events.filter(e => e.status !== 'cancelled').sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const draft = { id: pre.id || X.newId('sv'), title: pre.title || f.name.replace(/\.(xlsx|xls|csv)$/i, ''), eventId: pre.eventId || '', date: p.date || today(), targetCount: pre.targetCount || '', formUrl: pre.formUrl || '', ...p };
  const t = stats(draft);
  openModal('معاينة الاستيراد قبل الاعتماد', `<div class="banner info">${ico('shield')}<span>تُحفظ الإجابات بدون أسماء أو إيميلات. الأعمدة المتجاهلة: ${p.dropped.length ? esc(p.dropped.join('، ')) : 'لا يوجد'}.</span></div>
    <div class="form"><label class="f"><span>اسم الاستبيان *</span><input class="inp" id="svT" value="${esc(draft.title)}"></label>
      <label class="f"><span>الفعالية المرتبطة</span><select class="inp" id="svE"><option value="">— بدون —</option>${evOpts.map(e => `<option value="${esc(e.id)}" ${e.id === draft.eventId ? 'selected' : ''}>${esc(e.name)} · ${esc(e.date)}</option>`).join('')}</select></label>
      <label class="f"><span>تاريخ الاستبيان *</span><input class="inp" type="date" id="svD" value="${esc(draft.date)}"></label>
      <label class="f"><span>تاريخ إغلاق الاستبيان</span><input class="inp" type="date" id="svC" value="${esc(pre.closeDate || '')}"></label>
      <label class="f"><span>عدد المستهدفين</span><input class="inp" id="svN" inputmode="numeric" value="${esc(draft.targetCount)}" placeholder="لاحتساب نسبة الاستجابة"></label>
      <label class="f full"><span>رابط Microsoft Forms الأصلي</span><input class="inp" id="svU" type="url" dir="ltr" value="${esc(draft.formUrl)}" placeholder="https://forms.office.com/…"></label></div>
    <div class="sp-prev"><div class="sp-prev-k"><span>الردود في الملف</span><b class="num">${p.rows}</b><small>الصحيحة ${t.valid}</small></div><div class="sp-prev-k"><span>أسئلة المقياس</span><b class="num">${p.questions.filter(q => q.type === 'scale').length}</b><small>من ${p.scaleMax}</small></div><div class="sp-prev-k"><span>متوسط الرضا</span><b class="num">${pc(t.sat)}</b></div></div>
    <div class="tw sp-mini"><table><thead><tr><th>السؤال</th><th>النوع</th><th>الردود</th><th>النتيجة</th></tr></thead><tbody>
      ${t.per.map((x, i) => `<tr><td>${esc(x.q.q)}</td><td><select class="inp" data-qt="${i}" aria-label="نوع السؤال">${[['scale', 'مقياس'], ['choice', 'اختيار'], ['text', 'نص']].map(([k, l]) => `<option value="${k}" ${k === x.q.type ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td class="num">${x.n}</td><td class="num">${x.pct !== undefined && x.pct !== null ? pc(x.pct) : x.counts ? esc(x.counts.slice(0, 2).map(c => c[0]).join('، ')) : x.texts ? x.texts.length + ' ملاحظة' : '—'}</td></tr>`).join('')}</tbody></table></div>`,
    `<button class="btn" data-close>إلغاء</button><button class="btn pri" id="svGo">اعتماد الاستيراد</button>`, m => {
      $('.dlg', m).classList.add('wide');
      $$('[data-qt]', m).forEach(s => s.onchange = () => { const i = +s.dataset.qt, q = draft.questions[i];
        if (s.value === 'scale' && !draft.responses.every(r => r[i] === null || isFinite(Number(r[i])) || likert(r[i]) !== null)) { toast('إجابات هذا السؤال ليست أرقامًا أو مقياسًا معروفًا.', 'bad'); s.value = q.type; return; }
        if (s.value === 'scale') draft.responses.forEach(r => { if (r[i] !== null && !isFinite(Number(r[i]))) r[i] = likert(r[i]); else if (r[i] !== null) r[i] = Number(r[i]); });
        q.type = s.value; });
      $('#svGo', m).onclick = async () => {
        const rec = { id: draft.id, title: $('#svT', m).value.trim(), eventId: $('#svE', m).value, date: $('#svD', m).value, year: yOf($('#svD', m).value), targetCount: num($('#svN', m).value) || '',
          formUrl: $('#svU', m).value.trim(), closeDate: $('#svC', m).value, questions: draft.questions, responses: draft.responses.map(r => Object.assign({}, r)), scaleMax: draft.scaleMax, plan: pre.plan || [], status: 'final',
          importedAt: X.nowISO(), importedBy: S.uid, sourceFile: f.name };
        if (!rec.title || !rec.date) { toast('إدخال اسم الاستبيان وتاريخه.', 'bad'); return; }
        /* Firestore ما يقبل مصفوفات متداخلة: كل رد يُحفظ ككائن {0:…,1:…} */
        try { await S.db.collection('ic_surveys').doc(rec.id).set(JSON.parse(JSON.stringify(rec))); I.audit('ic', 'استبيان', pre.id ? 'إعادة استيراد' : 'استيراد', `${rec.title} — ${t.valid} رد`); closeModal(); toast('اعتُمد الاستيراد'); }
        catch (e) { toast('تعذّر الحفظ. التأكد من الصلاحية ومن نشر قواعد Firestore.', 'bad'); }
      };
    });
}
/* الردود محفوظة ككائنات؛ تُعاد لمصفوفات عند القراءة */
const norm = sv => ({ ...sv, responses: (sv.responses || []).map(r => Array.isArray(r) ? r : (sv.questions || []).map((_, i) => r[i] === undefined ? null : r[i])) });

/* ---------- تفاصيل الاستبيان: تحليل كل سؤال والملاحظات وخطة التحسين ---------- */
function open(id) {
  const raw = all().find(s => s.id === id); if (!raw) return;
  const sv = norm(raw), t = stats(sv), mx = num(sv.scaleMax) || 5, ev = sv.eventId ? D.ic_events.find(e => e.id === sv.eventId) : null, ro = !can('ic');
  const low = t.per.filter(x => x.q.type === 'scale' && x.pct !== null && x.pct < 70);
  const plan = Array.isArray(sv.plan) ? sv.plan : [];
  const qHtml = t.per.map(x => {
    if (x.q.type === 'scale') return `<div class="sv-q"><div class="sv-qh"><b>${esc(x.q.q)}</b><span class="chip ${x.pct >= 85 ? 'good' : x.pct >= 70 ? 'co' : 'warn'}">${pc(x.pct)}</span><span class="hint num">متوسط ${x.avg === null ? '—' : x.avg.toFixed(2)} من ${mx} · ${x.n} رد</span></div>
      <div class="sv-dist">${x.dist.map((c, k) => `<span title="${k + 1}: ${c}"><i style="height:${x.n ? (c / Math.max(...x.dist, 1) * 100).toFixed(0) : 0}%"></i><em class="num">${k + 1}</em></span>`).join('')}</div></div>`;
    if (x.q.type === 'choice') { const tot = x.counts.reduce((a, c) => a + c[1], 0) || 1; return `<div class="sv-q"><div class="sv-qh"><b>${esc(x.q.q)}</b><span class="hint num">${x.n} رد</span></div>${X.hbars(x.counts.map(([l, c]) => [l, c]))}</div>`; }
    return `<div class="sv-q"><div class="sv-qh"><b>${esc(x.q.q)}</b><span class="hint num">${x.texts.length} ملاحظة</span></div><ul class="sv-txt">${x.texts.slice(0, 12).map(s => `<li>${esc(s)}</li>`).join('')}</ul>${x.texts.length > 12 ? `<p class="hint">و${x.texts.length - 12} ملاحظة أخرى في التصدير.</p>` : ''}</div>`;
  }).join('');
  openModal(sv.title, `<div class="ev-kpis">${[['التاريخ', esc(dateAr(sv.date))], ['الفعالية', ev ? esc(ev.name) : '—'], ['المستهدفون', sv.targetCount || '—'], ['الردود الصحيحة', t.valid], ['نسبة الاستجابة', pc(t.resp)], ['متوسط الرضا', pc(t.sat)], ['أسئلة المقياس', `${t.per.filter(x => x.q.type === 'scale').length} (من ${mx})`], ['النموذج', sv.formUrl ? `<a href="${esc(sv.formUrl)}" target="_blank" rel="noopener noreferrer">Microsoft Forms ↗</a>` : '—']].map(([l, v]) => `<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>
    <h4 class="ej-h">تحليل الأسئلة</h4>${qHtml || '<p class="hint">لا توجد أسئلة.</p>'}
    <h4 class="ej-h">خطة التحسين</h4>
    ${low.length ? `<p class="hint">أسئلة أقل من 70%: ${low.map(x => esc(x.q.q)).join('، ')}.</p>` : '<p class="hint">لا توجد أسئلة أقل من 70%.</p>'}
    <ul class="sv-plan">${plan.map((p, i) => `<li><label><input type="checkbox" data-pd="${i}" ${p.done ? 'checked' : ''} ${ro ? 'disabled' : ''}> <span>${esc(p.action)}</span></label><span class="hint">${esc([p.q, p.owner, p.due].filter(Boolean).join(' · '))}</span>${!ro ? `<button class="btn sm" type="button" data-pr="${i}" aria-label="حذف">×</button>` : ''}</li>`).join('') || '<li class="hint">لا توجد إجراءات بعد.</li>'}</ul>
    ${!ro ? `<div class="ev-add"><select class="inp" id="plQ" aria-label="السؤال"><option value="">عام</option>${t.per.filter(x => x.q.type === 'scale').map(x => `<option ${low.includes(x) ? 'selected' : ''}>${esc(x.q.q)}</option>`).join('')}</select><input class="inp" id="plA" placeholder="الإجراء التحسيني" aria-label="الإجراء"><input class="inp" id="plO" placeholder="المسؤول" aria-label="المسؤول" style="max-width:150px"><input class="inp" type="date" id="plD" aria-label="الموعد" style="max-width:160px"><button class="btn sm" type="button" id="plAdd">${ico('plus')}إضافة</button></div>` : ''}`,
    `<span class="actions"><button class="btn" id="svX">${ico('download')}Excel</button>${!ro ? `<button class="btn" id="svR">${ico('upload')}إعادة الاستيراد</button><button class="btn" id="svDel">${ico('trash')}حذف</button>` : ''}</span><span class="actions"><button class="btn" data-close>إغلاق</button></span>`, m => {
      $('.dlg', m).classList.add('wide');
      const upd = pl => { const cur = all().find(s => s.id === sv.id) || raw; return S.db.collection('ic_surveys').doc(sv.id).set(JSON.parse(JSON.stringify({ ...cur, plan: pl }))).then(() => { cur.plan = pl; open(sv.id); }).catch(() => toast('تعذّر الحفظ', 'bad')); };
      const a = $('#plAdd', m); if (a) a.onclick = () => { const v = $('#plA', m).value.trim(); if (!v) { toast('إدخال الإجراء.', 'bad'); return; } upd([...plan, { q: $('#plQ', m).value, action: v, owner: $('#plO', m).value.trim(), due: $('#plD', m).value, done: false }]); };
      $$('[data-pd]', m).forEach(c => c.onchange = () => upd(plan.map((p, i) => i === +c.dataset.pd ? { ...p, done: c.checked } : p)));
      $$('[data-pr]', m).forEach(b => b.onclick = () => upd(plan.filter((_, i) => i !== +b.dataset.pr)));
      $('#svX', m).onclick = () => I.exportXlsx(`استبيان-${sv.title}.xlsx`, [['الملخص', t.per.map(x => ({ 'السؤال': x.q.q, 'النوع': { scale: 'مقياس', choice: 'اختيار', text: 'نص' }[x.q.type], 'الردود': x.n, 'المتوسط': x.avg == null ? '' : +x.avg.toFixed(2), 'النسبة %': x.pct == null ? '' : Math.round(x.pct) }))],
        ['الردود (بدون أسماء)', sv.responses.map(r => Object.fromEntries(sv.questions.map((q, i) => [q.q.slice(0, 60), r[i] ?? '']))) ], ['خطة التحسين', plan.map(p => ({ 'السؤال': p.q, 'الإجراء': p.action, 'المسؤول': p.owner, 'الموعد': p.due, 'الحالة': p.done ? 'منجز' : 'مفتوح' }))]]);
      const r = $('#svR', m); if (r) r.onclick = () => importDlg(sv);
      const d = $('#svDel', m); if (d) d.onclick = async () => { if (!(await confirmBox(`حذف استبيان «${sv.title}» ونتائجه؟`, 'حذف'))) return; try { await S.db.collection('ic_surveys').doc(sv.id).delete(); I.audit('ic', 'استبيان', 'حذف', sv.title); closeModal(); toast('حُذف'); } catch (e) { toast('تعذّر الحذف', 'bad'); } };
    });
}

/* ---------- الصفحة ---------- */
(() => { const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g) return; const i = g.items.findIndex(x => x.external && /artifact/.test(x.href || ''));
  const it = { k: 'ic-surveys', l: 'الاستبيانات وقياس الرضا', i: 'target', d: 'نتائج الاستبيانات وتحليلها' };
  if (i >= 0) g.items.splice(i, 1, it); else if (!g.items.some(x => x.k === 'ic-surveys')) g.items.splice(3, 0, it); })();

PAGES['ic-surveys'] = {
  html() {
    load();
    const y = S.year, per = P.getPer();
    if (!can('ic')) return head('الاستبيانات وقياس الرضا', '') + `<div class="card pad"><div class="banner info">${ico('shield')}<span>نتائج الاستبيانات التفصيلية متاحة لفريق التواصل الداخلي فقط.</span></div><p><a class="btn" href="${CENTER}" target="_blank" rel="noopener noreferrer">مركز قياس تجربة الموظف ↗</a></p></div>`;
    const [a, b] = P.perRange(y, per), ss = all().filter(s => yOf(s.date) === y && P.inPer(s.date, y, per)).map(s => { const n = norm(s); return [n, stats(n)]; });
    const k = kpi(y, a, b), tv = ss.reduce((x, [, t]) => x + t.valid, 0);
    const best = ss.filter(([, t]) => t.sat !== null).sort((p, q) => q[1].sat - p[1].sat);
    const ser = ss.filter(([, t]) => t.sat !== null).slice().reverse();
    const chart = ser.length ? `<div class="ik-pvd">${ser.map(([s, t]) => `<div class="ik-pvd-r" style="grid-template-columns:minmax(90px,200px) 1fr 48px"><span title="${esc(s.title)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.title)}</span><span class="ik-pvd-b"><i class="d" style="width:${t.sat.toFixed(1)}%"></i></span><b class="num">${pc(t.sat)}</b></div>`).join('')}</div>` : '<div class="empty">لا توجد نتائج في الفترة.</div>';
    return head(`الاستبيانات وقياس الرضا ${y}`, `${esc(P.perLabel(y, per))} · مستوردة من Microsoft Forms عبر Excel · متاحة لفريق التواصل فقط`,
        `${P.perSel(per, 'f_sv_per')}<a class="btn" href="${CENTER}" target="_blank" rel="noopener noreferrer">مركز قياس التجربة ↗</a><button class="btn" data-act="json">${ico('download')}نسخة JSON</button><button class="btn pri" data-act="imp">${ico('upload')}استيراد نتائج Excel</button>`) +
      `<div class="ik-tiles" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:14px">
        <div class="ik-tile"><span class="ik-l">الاستبيانات</span><span class="ik-v"><b class="num">${ss.length}</b></span><span class="ik-s">في الفترة</span></div>
        <div class="ik-tile"><span class="ik-l">متوسط الرضا</span><span class="ik-v"><b class="num">${pc(k && k.sat ? k.sat.v : null)}</b></span><span class="ik-s">مجموع الدرجات ÷ الممكنة</span></div>
        <div class="ik-tile"><span class="ik-l">نسبة الاستجابة</span><span class="ik-v"><b class="num">${pc(k && k.resp ? k.resp.v : null)}</b></span><span class="ik-s">للاستبيانات المحدد لها مستهدفون</span></div>
        <div class="ik-tile"><span class="ik-l">إجمالي الردود</span><span class="ik-v"><b class="num">${tv}</b></span><span class="ik-s">${best[0] ? 'الأعلى رضا: ' + esc(best[0][0].title) : '—'}</span></div></div>
      <div class="grid g21"><section class="card">${X.table([{ h: 'التاريخ', v: ([s]) => esc(s.date), nw: 1 }, { h: 'الاستبيان', v: ([s]) => `<b>${esc(s.title)}</b>${s.eventId ? `<div class="hint">${esc(I.evName(s.eventId))}</div>` : ''}` },
          { h: 'الردود', n: 1, v: ([s, t]) => `${t.valid}${num(s.targetCount) ? ' / ' + s.targetCount : ''}` }, { h: 'الاستجابة', n: 1, v: ([, t]) => pc(t.resp) }, { h: 'الرضا', n: 1, v: ([, t]) => `<b>${pc(t.sat)}</b>` },
          { h: 'خطة التحسين', v: ([s]) => { const p = s.plan || []; return p.length ? `<span class="chip ${p.every(x => x.done) ? 'good' : 'warn'}">${p.filter(x => x.done).length}/${p.length}</span>` : '<span class="hint">—</span>'; } },
          { h: 'النموذج', v: ([s]) => s.formUrl ? `<a href="${esc(s.formUrl)}" target="_blank" rel="noopener noreferrer" data-stop="1">فتح ↗</a>` : '—' }], ss, { click: ([s]) => s.id, empty: 'لا توجد استبيانات مستوردة. النقر على «استيراد نتائج Excel» ورفع ملف التصدير من Microsoft Forms.' })}</section>
        <section class="card"><div class="card-h"><h3>مقارنة الرضا بين الاستبيانات</h3></div><div class="pad">${chart}</div></section></div>
      <p class="hint">طريقة الاستيراد: من Microsoft Forms ← «فتح في Excel» ← حفظ الملف ← «استيراد نتائج Excel». يتجاهل النظام أعمدة الاسم والبريد والمعرف تلقائيًا، ويمكن مراجعة نوع كل سؤال قبل الاعتماد.</p>`;
  },
  mount(root) {
    const ps = $('[data-per]', root); if (ps) ps.addEventListener('change', () => { P.setPer(ps.value); render(); });
    $$('[data-stop]', root).forEach(a => a.addEventListener('click', e => e.stopPropagation()));
    onAct(root, { imp: () => importDlg(), open: id => open(id),
      json: () => I.saveFile(`استبيانات-التواصل-${today()}.json`, JSON.stringify({ format: 'vc-ic-surveys', exportedAt: X.nowISO(), surveys: all() }, null, 1)) });
  }
};

window.ICS = { kpi, series, forEvent, open, stats, load, readXlsx, importDlg };
})();
