/* التقارير التنفيذية للتواصل الداخلي: شهري، ربعي، نصف سنوي، سنوي، فترة مخصصة، ومقارنة سنتين.
   كل الأرقام محسوبة من بيانات النظام الفعلية (نفس محرك اللوحة والمؤشرات)، وكل سنة تُحسب لوحدها.
   الملخص والإنجازات والتوصيات قابلة للتعديل قبل التصدير، والمسودة تُحفظ في ic_archive بنوع report.
   التصدير PDF بهوية قيمة المالية مع الرسوم (SVG بألوان صريحة تُطبع كما هي). */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP, K = window.ICK;
if (!X || !I || !P || !K) return;
const { S, D, PAGES, $, $$, esc, num, fmt, today, yOf, dateAr, head, ico, onAct, toast, can, render, F, setF, lsGet, lsSet } = X;
const MONTHS = I.MONTHS, fmt0 = I.fmt0, pad2 = n => String(n).padStart(2, '0');
const pc = v => v === null || v === undefined || !isFinite(v) ? '—' : Math.round(v) + '%';
const C = { brand: '#442182', b2: '#7457B2', b3: '#B3A5DA', b4: '#E6E0F3', good: '#18794E', warn: '#9A5B00', bad: '#B42318', pink: '#C8327A', mut: '#8A84A3', line: '#E3DDF0', ink: '#1D1733' };
const RCOL = { ok: C.good, vg: C.brand, imp: C.warn, low: C.bad, na: C.mut };
const pg = 'ic-exec';

/* ---------- الفترة ---------- */
const KINDS = [['m', 'شهري'], ['q', 'ربعي'], ['h', 'نصف سنوي'], ['y', 'سنوي'], ['c', 'فترة مخصصة'], ['cmp', 'مقارنة سنتين']];
function perOf(y) {
  const k = F(pg, 'k') || 'q', t = today(), cur = yOf(t) === y, cm = cur ? Number(t.slice(5, 7)) : 12;
  if (k === 'm') return 'M' + pad2(F(pg, 'm') || cm);
  if (k === 'q') return 'Q' + (F(pg, 'q') || Math.ceil(cm / 3));
  if (k === 'h') return 'H' + (F(pg, 'h') || (cm > 6 ? 2 : 1));
  if (k === 'c') { const a = F(pg, 'from') || `${y}-01-01`, b = F(pg, 'to') || (cur ? t : `${y}-12-31`); return `R${a}~${b}`; }
  if (k === 'cmp') return F(pg, 'cp') || '';
  return '';
}
const years = () => [...new Set([...D.ic_budgets.map(b => Number(b.year)), ...D.ic_events.map(e => yOf(e.date))].filter(Boolean))].sort((a, b) => b - a);

/* ---------- الحساب ---------- */
const sum = rs => rs.reduce((s, r) => s + num(r.amount), 0);
const evOff = K.evOff, evDone = K.evDone;
function calc(y, per) {
  const [a, b] = P.perRange(y, per), t = today();
  const all = P.spRows(y), rowsAll = all.filter(r => r.counted && P.inPer(r.date, y, per));
  const ic = I.icYear(y), apprB = ic.budgets.filter(x => x.status === 'approved' || x.status === 'closed'), apprIds = new Set(apprB.map(x => x.id));
  /* نفس حساب لوحة التواصل: المسدد والملتزم من الميزانيات المعتمدة فقط، والسابقة للاعتماد (بدون اعتماد، بدون ميزانية، تاريخية) رقم مستقل */
  const rows = rowsAll.filter(r => apprIds.has(r.budgetId) && !r.hist), pre = rowsAll.filter(r => !(apprIds.has(r.budgetId) && !r.hist));
  const paid = rows.filter(r => r.paid), com = rows.filter(r => !r.paid);
  const A = apprB.reduce((s, x) => s + num(x.amount), 0), used = apprB.reduce((s, x) => s + ic.byB[x.id].spent + ic.byB[x.id].committed, 0);
  const lines = ic.lines.filter(l => apprIds.has(l.budgetId)).map(l => { const u = ic.byL[l.id] || { spent: 0, committed: 0 }, yr = u.spent + u.committed;
    return { id: l.id, n: l.name, amt: num(l.amount), per: sum(rows.filter(r => r.lineId === l.id)), yr, pct: num(l.amount) ? yr / num(l.amount) * 100 : null }; })
    .filter(l => l.amt || l.yr).sort((p, q) => q.yr - p.yr);
  const [ma, mb] = [Number(a.slice(5, 7)), Number(b.slice(5, 7))], months = [];
  for (let m = ma; m <= mb; m++) { const f = r => Number(String(r.date).slice(5, 7)) === m; months.push({ m, l: MONTHS[m - 1], p: sum(paid.filter(f)), c: sum(com.filter(f)) }); }
  const costBy = {}; for (const r of all) if (r.counted && r.eventId) costBy[r.eventId] = (costBy[r.eventId] || 0) + r.amount;
  const evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.date >= a && e.date <= b && !evOff(e)).sort((p, q) => p.date.localeCompare(q.date));
  const ents = I.annivs(y).filter(x => I.ENT_K[x.kind] && x.date >= a && x.date <= b);
  const entDone = ents.filter(x => I.entPaid(x, y)), entLate = ents.filter(x => !I.entPaid(x, y) && x.date < t);
  const svs = can('ic') && window.ICS ? (S.icSurveys || []).filter(s => s.date && s.date >= a && s.date <= b && s.status !== 'draft').map(s => ({ s, st: ICS.stats(s) })) : null;
  const iss = {}; for (const r of all) if (P.inPer(r.date, y, per) || !r.date) for (const k of P.issuesOf(r, y, {})) iss[k] = (iss[k] || 0) + 1;
  return { y, per, a, b, t, label: P.perLabel(y, per), rows, paidS: sum(paid), comS: sum(com), preS: sum(pre), preN: pre.length, A, used, lines, months, evs, costBy,
    done: evs.filter(evDone), /* المناسبات تذكير فقط: اللي مضت ما تُعد متأخرة */ late: [], up: evs.filter(e => !evDone(e) && e.date >= t), post: evs.filter(e => e.status === 'postponed'),
    cancelled: D.ic_events.filter(e => e.date && yOf(e.date) === y && e.date >= a && e.date <= b && evOff(e)).length,
    ents, entDone, entLate, svs, iss, Kc: K.compute(y, per), act: D.ic_employees.filter(e => e.status !== 'left').length };
}

/* ---------- الرسوم (SVG بألوان صريحة: تظهر بنفس الشكل في الصفحة والـPDF) ---------- */
const FONT = `font-family="'IBM Plex Sans Arabic',Tahoma,sans-serif"`;
/* أعمدة أفقية من اليمين لليسار. rows: [{l, v, s, c}], ref: خط مرجعي (مثل 100%) */
function hbars(rows, { max, ref = null, unit = '' } = {}) {
  if (!rows.length) return '';
  const W = 640, lw = 190, rh = 30, H = rows.length * rh + 10, bw = W - lw - 96, mx = Math.max(1, max || 0, ref || 0, ...rows.map(r => r.v || 0));
  const x0 = W - lw - 10, xs = v => x0 - bw * Math.max(0, v) / mx;
  let g = rows.map((r, i) => { const yy = 6 + i * rh, v = r.v || 0;
    return `<text x="${W - 4}" y="${yy + 19}" text-anchor="end" font-size="12" fill="${C.ink}" ${FONT}>${esc(String(r.l).slice(0, 30))}</text>
      <rect x="${xs(mx)}" y="${yy + 7}" width="${bw}" height="16" rx="8" fill="${C.b4}"/>${v > 0 ? `<rect x="${xs(v)}" y="${yy + 7}" width="${Math.max(3, x0 - xs(v))}" height="16" rx="8" fill="${r.c || C.brand}"/>` : ''}
      <text x="${xs(mx) - 6}" y="${yy + 19}" text-anchor="end" font-size="11.5" font-weight="700" fill="${r.c || C.brand}" ${FONT} direction="ltr">${esc(r.s ?? (r.v === null ? '—' : fmt0(v) + unit))}</text>`; }).join('');
  if (ref !== null) g += `<line x1="${xs(ref)}" x2="${xs(ref)}" y1="2" y2="${H - 2}" stroke="${C.pink}" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  return `<svg class="rp-svg" viewBox="0 0 ${W} ${H}" width="100%" direction="ltr" style="direction:ltr" role="img" aria-label="رسم بياني">${g}</svg>`;
}
/* أعمدة شهرية مكدسة: مسدد + ملتزم، مع متوسط الميزانية الشهري */
function monthBars(R) {
  const ms = R.months; if (!ms.some(m => m.p || m.c)) return '<p class="rp-empty">لا توجد مصروفات مؤرخة في الفترة.</p>';
  const avg = R.A / 12, W = 640, H = 210, pl = 50, pr = 8, pt = 12, pb = 28, cw = (W - pl - pr) / ms.length, bw = Math.min(34, cw * .55);
  const mx = Math.max(1, avg, ...ms.map(m => m.p + m.c)), step = I.niceStep ? I.niceStep(mx / 4) : mx / 4, top = Math.ceil(mx / step) * step, yy = v => pt + (H - pt - pb) * (1 - v / top), xx = i => W - pr - cw * (i + .5);
  let g = ''; for (let v = 0; v <= top + 1e-9; v += step) g += `<line x1="${pl}" x2="${W - pr}" y1="${yy(v)}" y2="${yy(v)}" stroke="${C.line}"/><text x="${pl - 6}" y="${yy(v) + 4}" text-anchor="end" font-size="10" fill="${C.mut}" ${FONT}>${esc(I.fmtK ? I.fmtK(v) : v)}</text>`;
  ms.forEach((m, i) => { const x = xx(i) - bw / 2;
    if (m.p) g += `<rect x="${x}" y="${yy(m.p)}" width="${bw}" height="${yy(0) - yy(m.p)}" rx="3" fill="${C.brand}"/>`;
    if (m.c) g += `<rect x="${x}" y="${yy(m.p + m.c)}" width="${bw}" height="${yy(m.p) - yy(m.p + m.c)}" rx="3" fill="${C.b3}"/>`;
    g += `<text x="${xx(i)}" y="${H - 9}" text-anchor="middle" font-size="10" fill="${C.mut}" ${FONT}>${esc(ms.length > 6 ? m.l.slice(0, 3) : m.l)}</text>`; });
  if (avg) g += `<line x1="${pl}" x2="${W - pr}" y1="${yy(avg)}" y2="${yy(avg)}" stroke="${C.pink}" stroke-width="1.6" stroke-dasharray="6 5"/>`;
  return `<svg class="rp-svg" viewBox="0 0 ${W} ${H}" width="100%" direction="ltr" style="direction:ltr" role="img" aria-label="المصروفات الشهرية">${g}</svg>
    <div class="rp-key"><span><i style="background:${C.brand}"></i>مسدد</span><span><i style="background:${C.b3}"></i>ملتزم به</span>${avg ? `<span><i style="background:${C.pink}"></i>متوسط الميزانية الشهري ${fmt0(avg)}</span>` : ''}</div>`;
}
/* حلقة الأداء العام */
function ringSvg(v, r) {
  const R0 = 42, Cc = 2 * Math.PI * R0, p = v === null ? 0 : Math.max(0, Math.min(100, v)), col = RCOL[r ? r.k : 'na'] || C.brand;
  return `<svg viewBox="0 0 110 110" width="104" height="104" style="direction:ltr;flex:none" role="img" aria-label="الأداء العام ${pc(v)}"><circle cx="55" cy="55" r="${R0}" fill="none" stroke="${C.b4}" stroke-width="11"/>
    <circle cx="55" cy="55" r="${R0}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(Cc * p / 100).toFixed(2)} ${Cc.toFixed(2)}" transform="rotate(-90 55 55)"/>
    <text x="55" y="61" text-anchor="middle" font-size="20" font-weight="800" fill="${C.ink}" ${FONT}>${v === null ? '—' : Math.round(v) + '%'}</text></svg>`;
}

/* ---------- النصوص القابلة للتعديل (مسودة تلقائية من البيانات) ---------- */
function autoText(R, R2) {
  const o = R.Kc.overall, cons = R.A ? R.used / R.A * 100 : null, by = R.Kc.by;
  if (R2) {
    const o2 = R2.Kc.overall, d = (a, b) => a === null || b === null ? '' : ` (${a >= b ? '+' : ''}${Math.round(a - b)} نقطة)`;
    return {
      sum: `مقارنة ${R.label} مع ${R2.label}: بلغت الميزانية المعتمدة ${fmt0(R.A)} ريال مقابل ${fmt0(R2.A)} ريال، والمسدد ${fmt0(R.paidS)} ريال مقابل ${fmt0(R2.paidS)} ريال. نُفذت ${R.done.length} من ${R.evs.length} فعالية مقابل ${R2.done.length} من ${R2.evs.length}. الأداء العام ${pc(o.v)} مقابل ${pc(o2.v)}${d(o.v, o2.v)}.`,
      ach: '', rec: recs(R).join('\n') };
  }
  const sum = [`خلال ${R.label}، نُفذت ${R.done.length} من ${R.evs.length} فعالية مخططة${R.evs.length ? ` (${pc(R.done.length / R.evs.length * 100)})` : ''}، وبلغ المسدد ${fmt0(R.paidS)} ريال والملتزم به ${fmt0(R.comS)} ريال${R.A ? `، من ميزانية سنوية معتمدة ${fmt0(R.A)} ريال (المستهلك حتى الآن ${pc(cons)})` : ''}.`,
    R.ents.length ? `وتم تنفيذ ${R.entDone.length} من ${R.ents.length} من استحقاقات الموظفين${R.entLate.length ? `، وتأخر ${R.entLate.length}` : ''}.` : '',
    o.v !== null ? `وبلغ الأداء العام للتواصل الداخلي ${pc(o.v)} (${o.r.l})، ${o.lvl ? o.lvl.l : ''} باكتمال بيانات ${Math.round(o.coverage)}%.` : `ولا تُعرض نتيجة أداء عام لأن اكتمال البيانات ${Math.round(o.coverage)}% (أقل من 60%: بيانات غير كافية).`,
    by.sat && by.sat.v !== null ? `ورضا الموظفين ${pc(by.sat.v)}.` : ''].filter(Boolean).join(' ');
  const ach = [...R.done.map(e => `- ${e.name} (${e.date})${num(e.attendees) ? ` بحضور ${num(e.attendees)}${num(e.targetCount) ? ' من ' + num(e.targetCount) : ''}` : ''}`),
    R.entDone.length ? `- تنفيذ استحقاقات الموظفين (${R.entDone.length}) من أعياد ميلاد وتكريم` : ''].filter(Boolean).join('\n');
  return { sum, ach, rec: recs(R).join('\n') };
}
function recs(R) {
  const o = [];
  for (const x of R.Kc.list) if (x.r.k === 'low' || x.r.k === 'imp') o.push(`- رفع «${x.n}»: الفعلي ${K.pct1(x.v)} مقابل مستهدف ${K.pct1(x.t)}.`);
  const na = R.Kc.list.filter(x => x.v === null); if (na.length) o.push(`- استكمال بيانات: ${na.map(x => x.n).join('، ')}.`);
  R.lines.filter(l => l.pct !== null && l.pct >= 90).forEach(l => o.push(`- مراجعة بند «${l.n}»: استهلك ${pc(l.pct)} من مخصصه.`));
  if (R.entLate.length) o.push(`- إغلاق الاستحقاقات المتأخرة (${R.entLate.length}) وتسجيل صرفها.`);
  if (R.late.length) o.push(`- تحديث حالة الفعاليات المتأخرة (${R.late.length}): تنفيذ أو تأجيل بتاريخ جديد.`);
  const noSv = R.done.filter(e => !(window.ICS && ICS.forEvent && ICS.forEvent(e.id)) && !e.lessons); if (noSv.length) o.push(`- قياس أثر الفعاليات المنفذة بدون تقييم (${noSv.length}) باستبيان قصير أو دروس مستفادة.`);
  const dq = Object.values(R.iss).reduce((s, v) => s + v, 0); if (dq) o.push(`- معالجة ملاحظات جودة بيانات المصروفات (${dq}) من صفحة المصروفات.`);
  return o.length ? o : ['- الاستمرار على نفس المستوى ومتابعة المؤشرات شهريًا.'];
}

/* ---------- محتوى التقرير (مشترك بين المعاينة والـPDF) ---------- */
const SECS = [['sum', 'الملخص التنفيذي'], ['kpi', 'مؤشرات الأداء الرئيسية'], ['bud', 'الميزانية والمصروفات'], ['ev', 'الفعاليات'], ['emp', 'تجربة الموظف والاستحقاقات'],
  ['sv', 'رضا الموظفين والاستبيانات'], ['ach', 'أبرز الإنجازات'], ['risk', 'التنبيهات والمخاطر'], ['dq', 'جودة البيانات'], ['rec', 'التوصيات والخطوات القادمة']];
const STYLE = `<style>.rp{color:${C.ink};font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;line-height:1.75}.rp .kgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:6px}.rp .k{border:1px solid ${C.line};border-radius:10px;padding:8px 10px;break-inside:avoid;background:#fff}.rp .k span{display:block;color:#6B6585;font-size:11px}.rp .k b{font-size:16px;color:${C.brand}}.rp .k small{font-size:10px;color:#6B6585;font-weight:400}
.rp-s{margin-top:16px;break-inside:avoid-page}.rp-s h3{display:flex;align-items:center;gap:8px;color:${C.brand};font-size:15px;margin:0 0 8px;padding-bottom:5px;border-bottom:1px solid ${C.line}}.rp-s h3 i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:${C.brand};color:#fff;font-size:11px}
.rp table{width:100%;border-collapse:collapse;font-size:12px}.rp th,.rp td{border:1px solid ${C.line};padding:5px 7px;text-align:right;vertical-align:top}.rp th{background:#F1EDF8;color:${C.brand}}.rp td.n{direction:ltr;text-align:left;white-space:nowrap}.rp tr{break-inside:avoid}
.rp-txt{white-space:pre-line;margin:0}.rp-empty{color:#6B6585;margin:4px 0}.rp-key{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:#6B6585;margin-top:4px}.rp-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:middle}
.rp-hero{display:flex;gap:16px;align-items:center;border:1px solid ${C.line};border-radius:14px;padding:12px 14px;margin-bottom:10px;background:linear-gradient(135deg,#F6F3FB,#fff)}.rp-hero .kgrid{flex:1;margin:0}.rp-hero h4{margin:0 0 2px;color:${C.brand};font-size:14px}.rp-hero p{margin:0;color:#6B6585;font-size:11px}
.rp .ch{font-weight:700;font-size:11px;padding:1px 8px;border-radius:999px;white-space:nowrap}.rp .ch.good{color:${C.good};background:#E8F5EE}.rp .ch.warn{color:${C.warn};background:#FFF4DF}.rp .ch.bad{color:${C.bad};background:#FDECEA}.rp .ch.co{color:${C.brand};background:#EEE9F7}.rp .ch.mut{color:#6B6585;background:#F1EFF5}.rp-svg{display:block;max-width:100%;height:auto}.rp-g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:640px){.rp .kgrid{grid-template-columns:repeat(2,1fr)}.rp-hero{flex-direction:column;align-items:stretch}.rp-g2{grid-template-columns:1fr}}</style>`;
const kv = (l, v, s = '') => `<div class="k"><span>${esc(l)}</span><b>${v}</b>${s ? ` <small>${s}</small>` : ''}</div>`;
const tbl = (hs, rows) => `<table><thead><tr>${hs.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`;
const ch = (c, l) => `<span class="ch ${c}">${esc(l)}</span>`;
const txtHtml = (k, t) => `<p class="rp-txt" data-txt="${k}">${esc(t || '—')}</p>`;

function body(R, txt, on) {
  let n = 0; const sec = (k, title, html) => on.includes(k) ? `<section class="rp-s"><h3><i>${++n}</i>${esc(title)}</h3>${html}</section>` : '';
  const o = R.Kc.overall, cons = R.A ? R.used / R.A * 100 : null;
  const hero = `<div class="rp-hero">${ringSvg(o.v, o.r)}<div style="flex:1"><h4>الأداء العام للتواصل الداخلي</h4><p>${o.v === null ? `اكتمال البيانات ${Math.round(o.coverage)}% — أقل من 60% (بيانات غير كافية) فما تُعرض نتيجة عامة` : `${esc(o.r.l)} · ${esc(o.lvl ? o.lvl.l : '')} · اكتمال البيانات ${Math.round(o.coverage)}%`}</p>
    <div class="kgrid" style="margin-top:8px">${kv('المسدد في الفترة', fmt0(R.paidS), 'ريال')}${kv('الملتزم به', fmt0(R.comS), 'ريال')}${R.preS ? kv('السابقة للاعتماد', fmt0(R.preS), 'ريال · ما تنخصم من المعتمد') : ''}${kv('الفعاليات المنفذة', `${R.done.length} / ${R.evs.length}`)}${kv('الاستحقاقات المنفذة', `${R.entDone.length} / ${R.ents.length}`)}</div></div></div>`;
  const kpiT = tbl(['المؤشر', 'المستهدف', 'الفعلي', 'التحقيق', 'الوزن', 'التقييم'], R.Kc.list.map(x => `<tr><td>${esc(x.n)}</td><td class="n">${K.pct1(x.t)}</td><td class="n">${K.pct1(x.v)}</td><td class="n">${K.pct1(x.ach)}</td><td class="n">${x.w}%</td><td>${ch(x.r.c, x.r.l)}</td></tr>`));
  const kpiC = hbars(R.Kc.list.map(x => ({ l: x.n, v: x.ach === null ? null : Math.min(150, x.ach), s: x.ach === null ? 'غير متاح' : K.pct1(x.ach), c: RCOL[x.r.k] })), { max: 120, ref: 100 });
  const bud = `<div class="kgrid">${kv('الميزانية السنوية المعتمدة', fmt0(R.A), 'ريال')}${kv('المستهلك السنوي', fmt0(R.used), R.A ? pc(cons) : '')}${kv('المتاح', fmt0(R.A - R.used), 'ريال')}${kv('المسدد + الملتزم في الفترة', fmt0(R.paidS + R.comS), 'ريال')}</div>
    ${monthBars(R)}${R.lines.length ? `<h4 style="margin:12px 0 6px;font-size:13px">استهلاك البنود (سنوي)</h4>${hbars(R.lines.slice(0, 10).map(l => ({ l: l.n, v: l.pct, s: pc(l.pct), c: l.pct > 100 ? C.bad : l.pct >= 90 ? C.warn : C.brand })), { max: 110, ref: 100 })}` : ''}
    ${tbl(['البند', 'المخصص', 'في الفترة', 'السنوي', 'الاستهلاك'], R.lines.map(l => `<tr><td>${esc(l.n)}</td><td class="n">${fmt0(l.amt)}</td><td class="n">${fmt0(l.per)}</td><td class="n">${fmt0(l.yr)}</td><td class="n">${pc(l.pct)}</td></tr>`))}`;
  const evMon = (() => { const ms = []; for (const m of R.months) { const p = R.evs.filter(e => Number(e.date.slice(5, 7)) === m.m).length; if (p) ms.push({ l: m.l, v: R.done.filter(e => Number(e.date.slice(5, 7)) === m.m).length, p }); } return ms; })();
  const ev = R.evs.length ? `<div class="kgrid">${kv('مخططة', R.evs.length)}${kv('منفذة', R.done.length)}${kv('قادمة', R.up.length)}${kv('متأخرة / مؤجلة', `${R.late.length} / ${R.post.length}`, R.cancelled ? `ملغاة ${R.cancelled}` : '')}</div>
    ${hbars(evMon.map(m => ({ l: m.l, v: m.v, s: `${m.v} من ${m.p}`, c: m.v >= m.p ? C.good : C.brand })), { max: Math.max(...evMon.map(m => m.p)) })}
    ${tbl(['الفعالية', 'التاريخ', 'الحالة', 'الحضور', 'التكلفة'], R.evs.map(e => `<tr><td>${esc(e.name)}</td><td class="n">${esc(e.date)}</td><td>${ch(evDone(e) ? 'good' : e.status === 'postponed' ? 'warn' : e.date < R.t ? 'bad' : 'mut', I.EV_ST[e.status] || e.status || '')}</td><td class="n">${num(e.attendees) ? num(e.attendees) + (num(e.targetCount) ? ' / ' + num(e.targetCount) : '') : '—'}</td><td class="n">${R.costBy[e.id] ? fmt0(R.costBy[e.id]) : '—'}</td></tr>`))}` : '<p class="rp-empty">لا توجد فعاليات في الفترة.</p>';
  const byKind = Object.keys(I.ENT_K).map(k => { const a = R.ents.filter(x => x.kind === k); return { k, l: I.ENT_K[k], n: a.length, d: a.filter(x => R.entDone.includes(x)).length, late: a.filter(x => R.entLate.includes(x)).length }; }).filter(x => x.n);
  const emp = `<div class="kgrid">${kv('الموظفون الحاليون', R.act)}${kv('الاستحقاقات في الفترة', R.ents.length)}${kv('المنفذة', R.entDone.length)}${kv('المتأخرة', R.entLate.length)}</div>
    ${byKind.length ? tbl(['الاستحقاق', 'العدد', 'المنفذ', 'المتأخر'], byKind.map(x => `<tr><td>${esc(x.l)}</td><td class="n">${x.n}</td><td class="n">${x.d}</td><td class="n">${x.late}</td></tr>`)) : '<p class="rp-empty">لا توجد استحقاقات في الفترة.</p>'}
    <p class="rp-empty">المشاركة بالفعاليات: ${K.pct1(R.Kc.by.part.v)} · تنفيذ الاستحقاقات في موعدها: ${K.pct1(R.Kc.by.ent.v)}</p>`;
  const sv = R.svs === null ? '<p class="rp-empty">نتائج الاستبيانات متاحة لفريق التواصل الداخلي فقط.</p>' : R.svs.length ? `<div class="kgrid">${kv('رضا الموظفين', K.pct1(R.Kc.by.sat.v))}${kv('الاستجابة', K.pct1(R.Kc.by.resp.v))}${kv('عدد الاستبيانات', R.svs.length)}${kv('الردود', R.svs.reduce((s, x) => s + x.st.valid, 0))}</div>
    ${hbars(R.svs.map(x => ({ l: x.s.title, v: x.st.sat, s: pc(x.st.sat), c: x.st.sat >= 80 ? C.good : x.st.sat >= 60 ? C.brand : C.bad })), { max: 100 })}
    ${tbl(['الاستبيان', 'التاريخ', 'الردود', 'الرضا', 'الاستجابة'], R.svs.map(x => `<tr><td>${esc(x.s.title)}</td><td class="n">${esc(x.s.date)}</td><td class="n">${x.st.valid}${num(x.s.targetCount) ? ' / ' + num(x.s.targetCount) : ''}</td><td class="n">${pc(x.st.sat)}</td><td class="n">${pc(x.st.resp)}</td></tr>`))}
    <p class="rp-empty">نتائج مجمّعة فقط بدون أي بيانات شخصية للمشاركين.</p>` : '<p class="rp-empty">لا توجد استبيانات مستوردة في الفترة.</p>';
  const al = window.ICA ? ICA.icAlerts() : [], alU = al.filter(x => x.priority === 'urgent');
  const byRule = {}; al.forEach(x => { byRule[x.rule] = (byRule[x.rule] || 0) + 1; });
  const risk = `<p class="rp-empty">الوضع الحالي حتى تاريخ الإصدار (${esc(R.t)}).</p>${al.length ? `<div class="kgrid">${kv('تنبيهات مفتوحة', al.length)}${kv('عاجلة', alU.length)}${kv('بنود فوق 90%', R.lines.filter(l => l.pct >= 90).length)}${kv('استحقاقات متأخرة', R.entLate.length)}</div>
    ${tbl(['نوع التنبيه', 'العدد'], Object.entries(byRule).map(([k, v]) => `<tr><td>${esc(String(ICA.RULES[k] || k).replace(/ \(.*\)$/, ''))}</td><td class="n">${v}</td></tr>`))}
    ${alU.length ? `<h4 style="margin:10px 0 4px;font-size:13px">أهم البنود العاجلة</h4><ul>${alU.slice(0, 8).map(x => `<li>${esc(x.title)} — ${esc(x.detail)}</li>`).join('')}</ul>` : ''}` : '<p class="rp-empty">لا توجد تنبيهات مفتوحة.</p>'}`;
  const dqE = Object.entries(R.iss);
  const dq = dqE.length ? `${tbl(['الملاحظة', 'عدد الحركات', 'التوضيح'], dqE.map(([k, v]) => `<tr><td>${esc((P.ISS[k] || [k])[0])}</td><td class="n">${v}</td><td>${esc((P.ISS[k] || [, ''])[1])}</td></tr>`))}<p class="rp-empty">الملاحظات للمراجعة فقط؛ ما يتغير أي رقم أو تاريخ تلقائيًا.</p>` : '<p class="rp-empty">لا توجد ملاحظات على بيانات المصروفات في الفترة.</p>';
  return `${STYLE}<div class="rp">${on.includes('sum') ? hero : ''}
    ${sec('sum', 'الملخص التنفيذي', txtHtml('sum', txt.sum))}${sec('kpi', 'مؤشرات الأداء الرئيسية', kpiC + kpiT)}${sec('bud', 'الميزانية والمصروفات', bud)}${sec('ev', 'الفعاليات', ev)}
    ${sec('emp', 'تجربة الموظف والاستحقاقات', emp)}${sec('sv', 'رضا الموظفين والاستبيانات', sv)}${sec('ach', 'أبرز الإنجازات', txtHtml('ach', txt.ach))}${sec('risk', 'التنبيهات والمخاطر', risk)}
    ${sec('dq', 'جودة البيانات', dq)}${sec('rec', 'التوصيات والخطوات القادمة', txtHtml('rec', txt.rec))}</div>`;
}

/* مقارنة سنتين: نفس الفترة في السنتين، وكل سنة محسوبة لوحدها */
function cmpBody(R, R2, txt) {
  const dl = (a, b, good = true, u = '') => { if (a === null || b === null || !isFinite(a) || !isFinite(b)) return '—'; const d = a - b, c = !d || good === null ? 'mut' : (d > 0) === good ? 'good' : 'bad'; return ch(c, `${d > 0 ? '+' : ''}${u === '%' ? Math.round(d) + ' نقطة' : fmt0(d)}`); };
  const rows = [['الميزانية المعتمدة (ريال)', R.A, R2.A, null], ['المسدد في الفترة (ريال)', R.paidS, R2.paidS, null], ['الملتزم به (ريال)', R.comS, R2.comS, null],
    ['الفعاليات المخططة', R.evs.length, R2.evs.length, true], ['الفعاليات المنفذة', R.done.length, R2.done.length, true], ['الاستحقاقات المنفذة', R.entDone.length, R2.entDone.length, true], ['الاستحقاقات المتأخرة', R.entLate.length, R2.entLate.length, false]];
  const ky = R.Kc.list.map((x, i) => [x.n, x.v, R2.Kc.list[i].v]);
  const mx = Math.max(R.A, R2.A, R.paidS, R2.paidS, 1);
  const bars = hbars([{ l: `المعتمد ${R.y}`, v: R.A, c: C.brand }, { l: `المعتمد ${R2.y}`, v: R2.A, c: C.b3 }, { l: `المسدد ${R.y}`, v: R.paidS, c: C.brand }, { l: `المسدد ${R2.y}`, v: R2.paidS, c: C.b3 }], { max: mx, unit: '' });
  const kb = hbars(R.Kc.list.flatMap((x, i) => [{ l: `${x.n} · ${R.y}`, v: x.v, s: K.pct1(x.v), c: C.brand }, { l: String(R2.y), v: R2.Kc.list[i].v, s: K.pct1(R2.Kc.list[i].v), c: C.b3 }]), { max: 100 });
  return `${STYLE}<div class="rp"><div class="rp-hero"><div style="display:flex;gap:10px">${ringSvg(R.Kc.overall.v, R.Kc.overall.r)}${ringSvg(R2.Kc.overall.v, R2.Kc.overall.r)}</div><div style="flex:1"><h4>الأداء العام: ${R.y} مقابل ${R2.y}</h4><p>${esc(R.label)} · ${esc(R2.label)} · كل سنة محسوبة ببياناتها وميزانيتها فقط</p></div></div>
    <section class="rp-s"><h3><i>1</i>الملخص التنفيذي</h3>${txtHtml('sum', txt.sum)}</section>
    <section class="rp-s"><h3><i>2</i>المؤشرات المالية والتشغيلية</h3>${bars}${tbl(['البند', String(R.y), String(R2.y), 'الفرق'], rows.map(([l, a, b, g]) => `<tr><td>${esc(l)}</td><td class="n">${fmt0(a)}</td><td class="n">${fmt0(b)}</td><td>${dl(a, b, g)}</td></tr>`))}</section>
    <section class="rp-s"><h3><i>3</i>مؤشرات الأداء</h3>${kb}<div class="rp-key"><span><i style="background:${C.brand}"></i>${R.y}</span><span><i style="background:${C.b3}"></i>${R2.y}</span></div>
      ${tbl(['المؤشر', String(R.y), String(R2.y), 'الفرق'], ky.map(([l, a, b]) => `<tr><td>${esc(l)}</td><td class="n">${K.pct1(a)}</td><td class="n">${K.pct1(b)}</td><td>${dl(a, b, true, '%')}</td></tr>`))}</section>
    <section class="rp-s"><h3><i>4</i>التوصيات</h3>${txtHtml('rec', txt.rec)}</section></div>`;
}

/* ---------- المسودة ---------- */
const draftId = (y, per, y2) => I.fbId(`rep-${y}-${y2 ? 'cmp' + y2 + '-' : ''}${per || 'Y'}`);
const mem = () => (S._icRep ||= {});
function getTxt(id, auto) {
  if (mem()[id]) return mem()[id];
  const d = D.ic_archive.find(a => a.id === id && a.kind === 'report');
  return d ? { sum: d.sum ?? auto.sum, ach: d.ach ?? auto.ach, rec: d.rec ?? auto.rec, saved: d.at || d.updatedAt || '' } : { ...auto };
}
const secsOn = () => { const v = lsGet('vc-icr-secs', null); if (v !== null) { const a = String(v).split(',').filter(k => SECS.some(s => s[0] === k)); if (a.length) return a; } return SECS.map(s => s[0]); };

/* ---------- الصفحة ---------- */
function state() {
  const y = S.year, k = F(pg, 'k') || 'q', per = perOf(y), cmp = k === 'cmp';
  const ys = years(), y2 = cmp ? Number(F(pg, 'y2')) || ys.find(v => v < y) || y - 1 : null;
  const R = calc(y, per), R2 = cmp ? calc(y2, per) : null, id = draftId(y, per, y2), auto = autoText(R, R2), txt = getTxt(id, auto);
  return { y, k, per, cmp, y2, ys, R, R2, id, auto, txt };
}
PAGES[pg] = {
  html() {
    K.load(); if (window.ICS) ICS.load();
    const st = state(), { y, k, per, cmp, y2, ys, R, R2, txt } = st, on = secsOn(), ed = can('ic');
    const opt = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`;
    const sub = k === 'm' ? `<select class="inp" data-f="m" aria-label="الشهر">${MONTHS.map((m, i) => opt(i + 1, m, Number(per.slice(1)))).join('')}</select>`
      : k === 'q' ? `<select class="inp" data-f="q" aria-label="الربع">${[1, 2, 3, 4].map(q => opt(q, ['الربع الأول', 'الربع الثاني', 'الربع الثالث', 'الربع الرابع'][q - 1], per[1])).join('')}</select>`
      : k === 'h' ? `<select class="inp" data-f="h" aria-label="النصف">${opt(1, 'النصف الأول', per[1])}${opt(2, 'النصف الثاني', per[1])}</select>`
      : k === 'c' ? `<label class="rp-dt"><span>من</span><input class="inp" type="date" data-f="from" min="${y}-01-01" max="${y}-12-31" value="${esc(R.a)}"></label><label class="rp-dt"><span>إلى</span><input class="inp" type="date" data-f="to" min="${y}-01-01" max="${y}-12-31" value="${esc(R.b)}"></label>`
      : k === 'cmp' ? `<select class="inp" data-f="y2" aria-label="سنة المقارنة">${[...new Set([...ys, y - 1])].filter(v => v !== y).sort((a, b) => b - a).map(v => opt(v, `مقابل ${v}`, y2)).join('')}</select><select class="inp" data-f="cp" aria-label="الفترة">${P.PER.map(([a, b]) => opt(a, b, per)).join('')}</select>` : '';
    const title = cmp ? `مقارنة التواصل الداخلي ${y} و${y2}` : `التقرير التنفيذي للتواصل الداخلي`;
    const preview = cmp ? cmpBody(R, R2, txt) : body(R, txt, on);
    const ta = (key, l, rows, hint) => `<label class="f full"><span>${l}</span><textarea class="inp" rows="${rows}" data-t="${key}" ${ed ? '' : 'readonly'}>${esc(txt[key] || '')}</textarea>${hint ? `<small class="hint">${hint}</small>` : ''}</label>`;
    return head('التقارير التنفيذية', `تقارير جاهزة للإدارة من بيانات النظام الفعلية. تعديل الملخص والتوصيات قبل التصدير، والأرقام ما تتعدل يدويًا.`,
        `<a class="btn" href="#ic-dashboard">${ico('chart')}لوحة القيادة</a><a class="btn" href="#ic-archive">${ico('link')}الأرشيف</a><button class="btn pri" data-act="pdf">${P.ic2('printer')}تصدير PDF</button>`) +
      `<section class="card rp-ctl"><div class="seg" role="tablist" aria-label="نوع التقرير">${KINDS.map(([a, b]) => `<button role="tab" type="button" aria-selected="${a === k}" class="${a === k ? 'on' : ''}" data-act="k" data-id="${a}">${b}</button>`).join('')}</div>
        <div class="rp-per"><b>${esc(cmp ? `${y} مقابل ${y2} · ${P.perLabel(y, per)}` : R.label)}</b>${sub}</div>
        ${cmp ? '' : `<details class="rp-secs" ${S._icRepSec ? 'open' : ''}><summary>أقسام التقرير (${on.length} من ${SECS.length})</summary><div class="rp-chk">${SECS.map(([a, b]) => `<label><input type="checkbox" data-sec="${a}" ${on.includes(a) ? 'checked' : ''}> ${esc(b)}</label>`).join('')}</div></details>`}</section>
      <div class="rp-wrap"><section class="card rp-ed"><div class="card-h"><h3>المحتوى القابل للتعديل<small>${txt.saved ? `آخر حفظ ${esc(String(txt.saved).slice(0, 10))}` : 'مسودة تلقائية من البيانات'}</small></h3></div><div class="pad form">
          ${ta('sum', 'الملخص التنفيذي', 5)}${cmp ? '' : ta('ach', 'أبرز الإنجازات', 5, 'سطر لكل إنجاز')}${ta('rec', 'التوصيات والخطوات القادمة', 6, 'مقترحة من المؤشرات والتنبيهات؛ تعديلها حسب الحاجة')}
          ${ed ? `<div class="actions"><button class="btn" data-act="auto">${P.ic2('hist')}إعادة توليد المسودة</button><button class="btn pri" data-act="save">حفظ المسودة</button></div>` : ''}</div></section>
        <section class="card rp-pv" aria-label="معاينة التقرير"><div class="rp-paper"><div class="rp-ph"><div><h2>${esc(title)}</h2><p>${esc(cmp ? `${P.perLabel(y, per)} · ${P.perLabel(y2, per)}` : R.label)}</p></div><img src="${esc(I.LOGO)}" alt="قيمة المالية"></div>${preview}</div></section></div>`;
  },
  mount(root) {
    const st = state();
    const keep = () => { const t = {}; $$('[data-t]', root).forEach(a => { t[a.dataset.t] = a.value; }); mem()[st.id] = { ...st.txt, ...t }; return mem()[st.id]; };
    $$('[data-f]', root).forEach(el => el.addEventListener('change', () => { keep(); setF(pg, el.dataset.f, el.value); render(); }));
    const dt = $('.rp-secs', root); if (dt) dt.addEventListener('toggle', () => { S._icRepSec = dt.open; });
    $$('[data-sec]', root).forEach(el => el.addEventListener('change', () => { lsSet('vc-icr-secs', $$('[data-sec]', root).filter(c => c.checked).map(c => c.dataset.sec).join(',')); keep(); render(); }));
    $$('[data-t]', root).forEach(a => a.addEventListener('input', () => { keep(); const p = $(`[data-txt="${a.dataset.t}"]`, root); if (p) p.textContent = a.value || '—'; }));
    onAct(root, {
      k: id => { keep(); setF(pg, 'k', id); render(); },
      auto: () => { mem()[st.id] = { ...st.auto }; render(); toast('تم توليد المسودة من البيانات الحالية'); },
      save: async () => {
        const t = keep();
        try { await I.save('ic_archive', { id: st.id, kind: 'report', year: st.y, per: st.per, y2: st.y2 || null, label: st.cmp ? `${st.y} مقابل ${st.y2}` : st.R.label, sum: t.sum || '', ach: t.ach || '', rec: t.rec || '', at: X.nowISO(), by: S.uid || '' }, 'مسودة تقرير: ' + st.R.label);
          delete mem()[st.id]; toast('تم حفظ المسودة', 'good'); } catch (e) {}
      },
      pdf: () => { const t = keep(), title = st.cmp ? `مقارنة التواصل الداخلي ${st.y} و${st.y2}` : `التقرير التنفيذي للتواصل الداخلي ${st.y}`;
        P.printDoc({ title, sub: st.cmp ? `${P.perLabel(st.y, st.per)} · ${P.perLabel(st.y2, st.per)}` : st.R.label, body: st.cmp ? cmpBody(st.R, st.R2, t) : body(st.R, t, secsOn()) }); }
    });
  }
};

/* ---------- الربط بين الأقسام ---------- */
/* القائمة: التقارير بعد مؤشرات الأداء */
(() => { const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g || g.items.some(i => i.k === pg)) return;
  const at = g.items.findIndex(i => i.k === 'ic-kpi'); g.items.splice(at < 0 ? 1 : at + 1, 0, { k: pg, l: 'التقارير التنفيذية', i: 'doc', d: 'تقارير PDF للإدارة' }); })();
/* زر «التقرير التنفيذي» في لوحة القيادة وصفحة المؤشرات: يفتح التقرير على نفس الفترة المختارة */
const repBtn = `<button class="btn" data-act="toRep">${ico('doc')}التقرير التنفيذي</button>`;
const toRep = () => { const p = P.getPer(); const k = !p ? 'y' : p[0] === 'M' ? 'm' : p[0] === 'Q' ? 'q' : 'h'; S.f[pg] = { k, ...(k === 'm' ? { m: String(Number(p.slice(1))) } : k === 'q' ? { q: p[1] } : k === 'h' ? { h: p[1] } : {}) }; location.hash = pg; };
for (const [key, anchor] of [['ic-dashboard', '<button class="btn" data-act="xl">'], ['ic-kpi', null]]) {
  const pgx = PAGES[key]; if (!pgx) continue;
  const h0 = pgx.html, m0 = pgx.mount;
  pgx.html = function (...a) { const s = h0.apply(this, a); if (typeof s !== 'string') return s;
    if (anchor && s.includes(anchor)) return s.replace(anchor, repBtn + anchor);
    return s.replace('<div class="actions">', '<div class="actions">' + repBtn); };
  pgx.mount = function (root, ...a) { m0.call(this, root, ...a); onAct(root, { ...(root._act || {}), toRep }); };
}
window.ICR = Object.assign(window.ICR || {}, { calc, autoText, body, SECS });
})();
