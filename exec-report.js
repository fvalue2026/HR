/* التقرير التنفيذي المختصر للمشتريات — صفحة واحدة دون غلاف، بهوية دليل الاتصال المؤسسي.
   عرض فقط من بيانات محسوبة في المنصة؛ لا أرقام مخترعة، و«لا بيانات كافية بعد» عند غياب البيانات. */
(() => {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
  const int = v => Math.round(num(v)).toLocaleString('en-US');
  const pct = v => v == null || !isFinite(v) ? '—' : Math.round(v) + '%';

  /* أكبر الإدارات الطالبة: عدد طلبات الشراء في الفترة، وقيمة أوامر الشراء الصادرة لها في الفترة نفسها */
  function topDepartments(prs, pos, limit = 3) {
    const m = new Map();
    const canon = name => {
      const s = String(name || '').trim();
      if (typeof window !== 'undefined' && window.PROC && PROC.deptName) return PROC.deptName(s) || 'غير محدد';
      return /(^|[\s&/\-])(bdm|b[\s.\-]?d[\s.\-]?m\.?|bd|b\.?\s?d\.?)($|[\s&/\-])|business\s*(development|dev\b)|تطوير\s*ال[اأ]عمال|علاقات\s*العملاء/i.test(s) ? 'تطوير الأعمال وعلاقات العملاء' : (s || 'غير محدد');
    };
    const get = name => {
      const k = canon(name);
      if (!m.has(k)) m.set(k, { name: k, n: 0, value: 0 });
      return m.get(k);
    };
    (prs || []).forEach(p => { get(p.dept).n++; });
    (pos || []).filter(o => o.status !== 'cancelled' && !o.isGroup).forEach(o => { get(o.dept).value += num(o.total); }); // توزيع الإدارات من الأصلية
    const total = [...m.values()].reduce((a, r) => a + r.value, 0);
    return [...m.values()]
      .map(r => ({ ...r, share: total ? r.value / total * 100 : null }))
      .sort((a, b) => b.value - a.value || b.n - a.n)
      .slice(0, limit);
  }

  /* إقفال ضمن الهدف: أوامر مقفلة استُلمت في موعد التسليم المطلوب أو قبله، من المقفلة التي لها موعد */
  function onTarget(pos) {
    const closed = (pos || []).filter(o => !o.isGroup && o.status === 'closed' && o.delivery && o.receipt && o.receipt.date);
    if (!closed.length) return null;
    const ok = closed.filter(o => String(o.receipt.date).slice(0, 10) <= String(o.delivery).slice(0, 10)).length;
    return ok / closed.length * 100;
  }

  const CSS = `
.exec-page{box-sizing:border-box;position:relative;background:#fff;color:#2b1a4d;font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;overflow:hidden;padding:26px 48px 78px;break-after:page;page-break-after:always}
.exec-frame{position:absolute;inset:16px 20px 58px;border:1.5px solid #442182;border-bottom:none;pointer-events:none;z-index:3}
.exec-frame:before{content:"";position:absolute;top:-1.5px;right:118px;left:-1.5px;height:1.5px;background:#fff}
.exec-cubes{position:absolute;opacity:.14;color:#442182;z-index:0}
.exec-cubes.tr{top:10px;right:10px;width:96px;height:96px}.exec-cubes.bl{bottom:84px;left:-18px;width:96px;height:96px;opacity:.07}
.exec-year{position:absolute;left:12px;top:150px;writing-mode:vertical-rl;transform:rotate(180deg);font-size:12px;letter-spacing:3px;color:#442182;font-weight:600;z-index:4}
.exec-content{position:relative;z-index:2}
.exec-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}
.exec-head h1{font-size:28px;color:#442182;font-weight:700;line-height:1.35;margin:0}
.exec-mut{color:#8a7cae;font-size:13.5px;margin-top:3px}
.exec-per{display:inline-block;background:#f1edfa;color:#442182;border-radius:999px;padding:4px 18px;font-size:13.5px;font-weight:600;margin-top:10px}
.exec-brand{text-align:left;direction:ltr;color:#442182;flex:none}
.exec-brand img{width:48px;display:block}
.exec-brand .ar{font-size:12.5px;font-weight:600;margin-top:1px;text-align:left}
.exec-brand .en{font-size:10.5px;letter-spacing:.4px}
.exec-summary{margin-top:14px;background:linear-gradient(135deg,#f4f0fc,#ece5f9);border-radius:24px;padding:10px 20px;font-size:14px;line-height:1.65;color:#3d2670}
.exec-summary b{color:#442182}
.exec-sec{margin-top:12px}
.exec-sec h2{font-size:17px;color:#442182;font-weight:700;margin:0 0 10px;border:0;padding:0}
.exec-sec h2 .dot{display:inline-block;width:11px;height:11px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#c9a8ff,#442182 70%);margin-left:8px;box-shadow:0 3px 8px rgba(68,33,130,.35)}
.exec-circles{display:flex;justify-content:space-between;padding:0 6px;gap:8px}
.exec-ring{width:140px;text-align:center}
.exec-ring .c{width:88px;height:88px;margin:0 auto;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;padding:6px;
 background:radial-gradient(circle at 32% 26%,#9d7fe0,#442182 68%,#2c1358);box-shadow:0 15px 26px rgba(68,33,130,.30),inset 0 -11px 20px rgba(0,0,0,.25),inset 0 9px 16px rgba(255,255,255,.28)}
.exec-ring .c.gold{background:radial-gradient(circle at 32% 26%,#d9c8ff,#7a55bb 68%,#442182);box-shadow:0 15px 26px rgba(68,33,130,.28),inset 0 -11px 20px rgba(0,0,0,.22),inset 0 9px 16px rgba(255,255,255,.35)}
.exec-ring .c b{font-size:19px;line-height:1.2}
.exec-ring .c b.sm{font-size:12.5px}
.exec-ring .c span{font-size:11.5px;opacity:.88}
.exec-ring p{margin-top:7px;font-size:14px;font-weight:600;color:#442182}
.exec-budget{display:flex;gap:18px;align-items:center}
.exec-donut-wrap{width:150px;flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center}
.exec-donut{width:100px;height:100px;border-radius:50%;position:relative;
 box-shadow:0 16px 28px rgba(68,33,130,.28),inset 0 -10px 20px rgba(0,0,0,.18),inset 0 10px 18px rgba(255,255,255,.30)}
.exec-donut:after{content:"";position:absolute;inset:17px;border-radius:50%;background:radial-gradient(circle at 35% 28%,#ffffff,#f1edfa 75%);box-shadow:inset 0 6px 14px rgba(68,33,130,.18)}
.exec-donut b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:2;font-size:21px;color:#442182}
.exec-donut-wrap p{margin-top:8px;font-size:13px;font-weight:600;color:#442182;text-align:center}
.exec-bnums{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start;grid-auto-rows:min-content}
.exec-bnum{line-height:1.35;background:#f7f4fc;border-radius:16px;padding:7px 16px}
.exec-bnum span{display:block;font-size:12.5px;color:#8a7cae;font-weight:600}
.exec-bnum b{font-size:19px;color:#442182}
.exec-bnum small{font-size:12px;color:#8a7cae}
.exec-cols{display:grid;grid-template-columns:1fr 1fr;gap:26px;align-items:start}
.exec-cols .col{min-width:0}
.exec-page table{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:13.5px;margin:0}
.exec-page th{color:#8a7cae;font-weight:600;text-align:right;padding:0 16px 1px;font-size:12.5px;background:none;border:0}
.exec-page td{line-height:1.35;background:#f7f4fc;padding:6px 16px;border:0;text-align:right}
.exec-page td:first-child{border-radius:0 999px 999px 0;font-weight:600;color:#442182}
.exec-page td:last-child{border-radius:999px 0 0 999px}
.exec-pill{display:inline-block;background:#e7defa;color:#442182;border-radius:999px;padding:2px 12px;font-size:12.5px;font-weight:600}
.exec-pill.warn{background:#FFF4DF;color:#9A5B00}
.exec-dept td{padding:6px 12px;white-space:nowrap}
.exec-dept .exec-pill{padding:1px 9px;font-size:11.5px}
.exec-follow{display:flex;flex-direction:column;gap:7px}
.exec-frow{line-height:1.35;display:flex;align-items:center;gap:12px;background:#f7f4fc;border-radius:999px;padding:8px 18px;font-size:14px}
.exec-frow .ball{flex:none;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:15px;
 background:radial-gradient(circle at 32% 26%,#9d7fe0,#442182 70%,#2c1358);box-shadow:0 8px 16px rgba(68,33,130,.30),inset 0 -6px 12px rgba(0,0,0,.25),inset 0 5px 9px rgba(255,255,255,.28)}
.exec-frow .ball.gold{background:radial-gradient(circle at 32% 26%,#d9c8ff,#7a55bb 70%,#442182)}
.exec-frow b{color:#442182}
.exec-frow .tag{margin-right:auto;flex:none}
.exec-bnum b,.exec-ring .c b,.exec-donut b,.exec-pill,.exec-page td.n{font-variant-numeric:tabular-nums;direction:ltr;unicode-bidi:isolate}
.exec-empty{color:#8a7cae;font-size:13.5px;padding:4px 2px}
.exec-foot{position:absolute;left:0;right:0;bottom:0;background:#442182;color:#fff;text-align:center;padding:9px 20px 11px;font-size:12px;line-height:1.85;z-index:4}
.exec-foot .en{direction:ltr;unicode-bidi:embed}
@media screen and (max-width:700px){.exec-page{padding:22px 20px 92px}.exec-frame{inset:14px 12px 62px}.exec-year{display:none}
 .exec-circles{flex-wrap:wrap;justify-content:center}.exec-ring{width:44%}
 .exec-budget{flex-direction:column;align-items:center}.exec-bnums{width:100%}
 .exec-cols{flex-direction:column;gap:4px}.exec-head h1{font-size:23px}}
@media print{
.exec-page{print-color-adjust:exact;-webkit-print-color-adjust:exact}
.exec-page .exec-sec{margin-top:8px;break-inside:avoid}
.exec-page .exec-summary{font-size:12px;margin-top:9px}
.exec-page .exec-dept td{white-space:normal;overflow-wrap:anywhere}
.exec-page td,.exec-page th{font-size:11px;padding:4px 8px}
.exec-page .exec-frow{font-size:12px;padding:5px 12px}
.exec-page{padding:4mm 7mm 16mm;min-height:0;height:auto;break-inside:avoid;page-break-inside:avoid}.exec-frame{inset:2mm 2mm 13mm}.exec-cubes.tr{top:3mm;right:3mm}}`;

  function ring(value, unit, label, gold, small) {
    return `<div class="exec-ring"><div class="c${gold ? ' gold' : ''}"><b${small ? ' class="sm"' : ''}>${esc(value)}</b>${unit ? `<span>${esc(unit)}</span>` : ''}</div><p>${esc(label)}</p></div>`;
  }

  function page(d) {
    const b = d.budget && num(d.budget.approved) > 0 ? d.budget : null;
    const availPct = b ? Math.max(0, Math.min(100, num(b.avail) / num(b.approved) * 100)) : null;
    const spentPct = b ? num(b.spent) / num(b.approved) * 100 : 0;
    const comPct = b ? num(b.committed) / num(b.approved) * 100 : 0;
    const donut = b
      ? `background:conic-gradient(#442182 0 ${spentPct}%,#8b6fd6 ${spentPct}% ${spentPct + comPct}%,#e7defa ${spentPct + comPct}% 100%)`
      : 'background:#e7defa';
    const satPct = d.sat == null ? null : num(d.sat) / 5 * 100;
    const summary = [
      `أُقفل <b>${int(d.closed)}</b> أمر شراء خلال الفترة`,
      d.cycleAvg == null ? '' : `بمتوسط دورة <b>${Math.round(num(d.cycleAvg) * 10) / 10} يوم عمل</b>`,
      satPct == null ? '' : `ورضا موظف <b>${pct(satPct)}</b>`,
      d.savings == null ? 'ولا بيانات كافية بعد لوفورات موثقة' : `وحققت إعادة الشراء وفورات موثقة قدرها <b>${int(d.savings)} ريال</b> منذ بداية السنة`
    ].filter(Boolean).join(' ') + '. ' + [
      availPct == null ? '' : `يبقى <b>${pct(availPct)}</b> من الميزانية المعتمدة متاحًا`,
      d.follow && d.follow.length ? `<b>${d.follow.reduce((a, f) => a + num(f.n), 0)}</b> بنود تحتاج متابعة أو قرارًا` : 'ولا بنود تحتاج متابعة أو قرارًا'
    ].filter(Boolean).join('، ') + '.';
    const cubes = cls => `<svg class="exec-cubes ${cls}" width="130" height="130" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true"><path d="M50 5 90 28v44L50 95 10 72V28Z"/><path d="M50 5v45m0 0 40-22M50 50 10 28"/><path d="M50 95V50"/></svg>`;
    return `<style>${CSS}</style><div class="exec-page">
 ${cubes('tr')}${cubes('bl')}
 <div class="exec-frame"></div>
 <div class="exec-year">${esc(d.year)}</div>
 <div class="exec-content">
  <div class="exec-head">
   <div>
    <h1>تقرير المشتريات التنفيذي</h1>
    <div class="exec-mut">قيمة المالية · إدارة الموارد البشرية والمشتريات</div>
    <span class="exec-per">${esc(d.label)}</span>
   </div>
   <div class="exec-brand"><img src="${esc(d.logo)}" alt="قيمة المالية"><div class="ar">قيمة المالية</div><div class="en">Value Capital</div></div>
  </div>
  <div class="exec-summary">${summary}</div>
  <div class="exec-sec">
   <h2><span class="dot"></span>أثر المشتريات</h2>
   <div class="exec-circles">
    ${d.savings == null ? ring('لا بيانات كافية بعد', '', 'وفورات موثقة', true, true) : ring(int(d.savings), 'ريال', 'وفورات موثقة', true)}
    ${ring(d.cycleAvg == null ? '—' : Math.round(num(d.cycleAvg) * 10) / 10, 'يوم عمل', 'زمن الدورة')}
    ${ring(pct(satPct), 'رضا', 'رضا الموظف')}
    ${ring(pct(d.onTarget), 'ضمن الهدف', 'إقفال ضمن الهدف')}
   </div>
  </div>
  <div class="exec-sec">
   <h2><span class="dot"></span>الميزانية</h2>
   ${b ? `<div class="exec-budget">
    <div class="exec-donut-wrap"><div class="exec-donut" style="${donut}"><b>${pct(availPct)}</b></div><p>المتاح من المعتمد</p></div>
    <div class="exec-bnums">
     <div class="exec-bnum"><span>المعتمد</span><b>${int(b.approved)}</b> <small>ريال</small></div>
     <div class="exec-bnum"><span>المتاح</span><b>${int(b.avail)}</b> <small>ريال</small></div>
     <div class="exec-bnum"><span>المصروف الفعلي</span><b>${int(b.spent)}</b> <small>ريال · ${pct(spentPct)}</small></div>
     <div class="exec-bnum"><span>الملتزم به</span><b>${int(b.committed)}</b> <small>ريال · ${pct(comPct)}</small></div>
    </div>
   </div>` : '<div class="exec-empty">لا بيانات كافية بعد لميزانية معتمدة في هذه السنة.</div>'}
  </div>
  <div class="exec-sec exec-cols">
   <div class="col">
    <h2><span class="dot"></span>الطلبات والأوامر</h2>
    <table>
     <tr><th>المرحلة</th><th>العدد</th></tr>
     <tr><td>بانتظار الاعتماد</td><td>${int(d.awaiting)}</td></tr>
     <tr><td>صدر أمر شراء</td><td>${int(d.issued)}${d.awaitReceipt ? ` <span class="exec-pill">${int(d.awaitReceipt)} بانتظار الاستلام</span>` : ''}</td></tr>
     <tr><td>مقفل ومقيّم</td><td>${int(d.closedEvaluated)}</td></tr>
    </table>
   </div>
   <div class="col">
    <h2><span class="dot"></span>أكبر الإدارات الطالبة</h2>
    ${d.depts && d.depts.length ? `<table class="exec-dept">
     <tr><th>الإدارة</th><th>الطلبات</th><th>القيمة (ريال)</th></tr>
     ${d.depts.map(r => `<tr><td>${esc(r.name)}</td><td>${int(r.n)}</td><td>${int(r.value)}${r.share == null ? '' : ` <span class="exec-pill">${pct(r.share)}</span>`}</td></tr>`).join('')}
    </table>` : '<div class="exec-empty">لا بيانات كافية بعد لطلبات هذه الفترة.</div>'}
   </div>
  </div>
  <div class="exec-sec">
   <h2><span class="dot"></span>يحتاج متابعة أو قرارًا</h2>
   ${d.follow && d.follow.length ? `<div class="exec-follow">
    ${d.follow.map((f, i) => `<div class="exec-frow"><span class="ball${i === 0 ? ' gold' : ''}">${int(f.n)}</span><span>${f.text}</span><span class="tag exec-pill${f.warn ? ' warn' : ''}">${esc(f.tag)}</span></div>`).join('')}
   </div>` : '<div class="exec-empty">لا بنود تحتاج متابعة أو قرارًا.</div>'}
  </div>
 </div>
 <div class="exec-foot">شركة مساهمة سعودية مقفلة - ترخيص هيئة السوق المالية رقم <span class="en">07-07021</span> ، برقم سجل تجاري رقم <span class="en">1010273509</span><br>المملكة العربية السعودية - ص.ب <span class="en">39577</span> الرياض <span class="en">11375</span> - <span class="en">info@valuecapital.sa - www.valuecapital.sa</span></div>
</div>`;
  }

  
  /* تقرير تكاليف الإدارات التنفيذي — نفس تصميم تقرير المشتريات المضبوط، صفحة واحدة دون غلاف */
  function deptPage(d) {
    const total = num(d.total), a = num(d.a), b = num(d.b);
    const aPct = total ? a / total * 100 : null, bPct = total ? b / total * 100 : null;
    const lead = d.depts && d.depts[0];
    const summary = `إجمالي تكلفة الإدارات <b>${int(total)} ريال</b>، منها <b>${pct(aPct)}</b> مرتبطة بالموظفين و<b>${pct(bPct)}</b> مصروفات عامة.` +
      (lead ? ` أعلى إدارة تكلفة <b>${esc(lead.name)}</b> بنسبة <b>${pct(lead.share)}</b>.` : '');
    const cubes = cls => `<svg class="exec-cubes ${cls}" width="130" height="130" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true"><path d="M50 5 90 28v44L50 95 10 72V28Z"/><path d="M50 5v45m0 0 40-22M50 50 10 28"/><path d="M50 95V50"/></svg>`;
    const donut = total ? `background:conic-gradient(#442182 0 ${aPct}%,#c9b8ef ${aPct}% 100%)` : 'background:#e7defa';
    return `<style>${CSS}</style><div class="exec-page">
 ${cubes('tr')}${cubes('bl')}
 <div class="exec-frame"></div>
 <div class="exec-year">${esc(d.year)}</div>
 <div class="exec-content">
  <div class="exec-head">
   <div><h1>تقرير تكاليف الإدارات التنفيذي</h1>
    <div class="exec-mut">قيمة المالية · إدارة الموارد البشرية والمشتريات</div>
    <span class="exec-per">${esc(d.label)}</span></div>
   <div class="exec-brand"><img src="${esc(d.logo)}" alt="قيمة المالية"><div class="ar">قيمة المالية</div><div class="en">Value Capital</div></div>
  </div>
  <div class="exec-summary">${summary}</div>
  <div class="exec-sec"><h2><span class="dot"></span>أهم الأرقام</h2>
   <div class="exec-circles">
    ${ring(int(total), 'ريال', 'إجمالي التكلفة', true, String(int(total)).length > 9)}
    ${ring(pct(aPct), 'من الإجمالي', 'مرتبطة بالموظفين (أ)')}
    ${ring(pct(bPct), 'من الإجمالي', 'مصروفات عامة (ب)')}
    ${ring(lead ? pct(lead.share) : '—', lead ? lead.name : '', 'أعلى إدارة تكلفة')}
   </div></div>
  <div class="exec-sec"><h2><span class="dot"></span>توزيع التكلفة</h2>
   ${total ? `<div class="exec-budget">
    <div class="exec-donut-wrap"><div class="exec-donut" style="${donut}"><b>${pct(aPct)}</b></div><p>مرتبطة بالموظفين</p></div>
    <div class="exec-bnums">
     <div class="exec-bnum"><span>الإجمالي</span><b>${int(total)}</b> <small>ريال</small></div>
     <div class="exec-bnum"><span>عدد الإدارات</span><b>${int(d.deptCount)}</b> <small>إدارة · ${int(d.itemCount)} بند</small></div>
     <div class="exec-bnum"><span>مرتبطة بالموظفين (أ)</span><b>${int(a)}</b> <small>ريال · ${pct(aPct)}</small></div>
     <div class="exec-bnum"><span>مصروفات عامة (ب)</span><b>${int(b)}</b> <small>ريال · ${pct(bPct)}</small></div>
    </div></div>` : '<div class="exec-empty">لا بيانات كافية بعد لتكاليف هذه السنة.</div>'}
  </div>
  <div class="exec-sec exec-cols">
   <div class="col"><h2><span class="dot"></span>أكبر الإدارات تكلفة</h2>
    ${d.depts && d.depts.length ? `<table class="exec-dept"><tr><th>الإدارة</th><th>التكلفة (ريال)</th></tr>
     ${d.depts.map(r => `<tr><td>${esc(r.name)}</td><td>${int(r.value)} <span class="exec-pill">${pct(r.share)}</span></td></tr>`).join('')}</table>`
     : '<div class="exec-empty">لا بيانات كافية بعد.</div>'}</div>
   <div class="col"><h2><span class="dot"></span>أكبر التصنيفات</h2>
    ${d.cats && d.cats.length ? `<table class="exec-dept"><tr><th>التصنيف</th><th>التكلفة (ريال)</th></tr>
     ${d.cats.map(r => `<tr><td>${esc(r.name)}</td><td>${int(r.value)} <span class="exec-pill">${pct(r.share)}</span></td></tr>`).join('')}</table>`
     : '<div class="exec-empty">لا بيانات كافية بعد.</div>'}</div>
  </div>
  <div class="exec-sec"><h2><span class="dot"></span>يحتاج متابعة أو قرارًا</h2>
   ${d.follow && d.follow.length ? `<div class="exec-follow">
    ${d.follow.map((f, i) => `<div class="exec-frow"><span class="ball${i === 0 ? ' gold' : ''}">${esc(f.n)}</span><span>${f.text}</span><span class="tag exec-pill">${esc(f.tag)}</span></div>`).join('')}
   </div>` : '<div class="exec-empty">لا بنود تحتاج متابعة أو قرارًا.</div>'}
  </div>
 </div>
 <div class="exec-foot">شركة مساهمة سعودية مقفلة - ترخيص هيئة السوق المالية رقم <span class="en">07-07021</span> ، برقم سجل تجاري رقم <span class="en">1010273509</span><br>المملكة العربية السعودية - ص.ب <span class="en">39577</span> الرياض <span class="en">11375</span> - <span class="en">info@valuecapital.sa - www.valuecapital.sa</span></div>
</div>`;
  }

  // Standalone RTL preview shared by monthly and management reports.
  function preview(title, hasSummary) {
    return `<style>
      html{background:#f5f3fa}
      body{background:#fff;max-width:940px;margin:16px auto;padding:0 22px 24px}
      .sheet{margin:0;overflow:visible;border:0;box-shadow:none}
      .report-bar{position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;gap:10px;
        padding:14px 0;background:#fff;border-bottom:1px solid #ded7ed;margin-bottom:18px;color:#442182}
      .report-bar strong{margin-inline-end:auto;font-size:15px}
      .report-bar button,.report-bar select{font:inherit;font-size:14px;border-radius:10px;padding:8px 14px;cursor:pointer}
      .report-bar button{color:white;background:#442182;border:1px solid #442182}
      .report-bar select{color:#351563;background:#f8f6fc;border:1px solid #ded7ed}
      body:has(#report-scope option[value="summary"]:checked) .report-details,
      body:has(#report-scope option[value="detail"]:checked) .exec-page{display:none}
      body:has(#report-scope option[value="summary"]:checked) .exec-page{break-after:auto;page-break-after:auto}
      .report-details .rh,.report-details .hd{border-bottom:3px solid #442182;padding:16px 0;gap:12px}
      .report-details .rh{grid-template-columns:1fr 2fr 1fr}
      .report-details h1{font-size:20px}
      .report-details .box{min-width:0;overflow-wrap:anywhere}
      .report-details .box .v{font-size:18px}
      .report-details section{margin:14px 0;overflow:visible}
      .report-details td,.report-details th{overflow-wrap:anywhere;white-space:normal;font-variant-numeric:tabular-nums}
      .report-details th{color:#442182;background:#f3effa}
      .report-details footer{flex-wrap:wrap;gap:6px}
      @media screen and (max-width:720px){
        body{margin:0;padding:0 12px 20px}
        .report-bar{position:static}
        .report-bar strong{width:100%}
        .report-details .rh,.report-details .hd{display:flex;flex-direction:column;text-align:center}
        .report-details .boxes{grid-template-columns:repeat(2,minmax(0,1fr))}
        .report-details .two{grid-template-columns:minmax(0,1fr)}
        .report-details section h2{flex-wrap:wrap}
        .report-details table,.exec-page table{display:block;overflow-x:auto}
        .report-details td,.report-details th{min-width:78px}
        .exec-page .exec-sec{overflow-x:auto}
      }
      @media print{
        html,body{background:white;margin:0;padding:0;max-width:none;print-color-adjust:exact;-webkit-print-color-adjust:exact}
        .report-bar{display:none}
        .report-details section{break-inside:auto;border:0}
        .report-details .sb{padding:6px 0}
        .report-details .two{display:block}
        .report-details h2,.report-details h3,.report-details thead{break-after:avoid}
        .report-details thead{display:table-header-group}
        .report-details tr,.report-details .boxes,.report-details footer,.report-details header{break-inside:avoid}
        .report-details td,.report-details th{font-size:10.5px;padding:5px}
        .report-details .bar{min-width:32px}
        .report-details .box{padding:7px}
        .report-details .box .v{font-size:15px}
      }
    </style>
    <div class="report-bar"><strong>${esc(title)}</strong>
      ${hasSummary?`<select id="report-scope" aria-label="نطاق الطباعة">
        <option value="all">التقرير الكامل</option>
        <option value="summary">الملخص التنفيذي فقط</option>
        <option value="detail">التفاصيل فقط</option>
      </select>`:''}
      <button type="button" onclick="window.print()">طباعة أو حفظ PDF</button>
    </div>`;
  }
  window.EXEC_REPORT = { preview, page, deptPage, topDepartments, onTarget };
})();
