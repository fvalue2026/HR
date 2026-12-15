/* =====================================================================
   po-ui.js — توحيد واجهة أوامر الشراء في مكتب المشتريات (ديسمبر 2026)
   - القائمة: رقم الأمر، المورد، الإدارة الطالبة، الإجمالي، الإجراء التالي، المسؤول عنه، موعد التوريد، وقائمة إجراءات واحدة.
   - التفاصيل: ملخص صغير فوق (الرقم، المورد، الإجمالي، المتبقي، الإجراء التالي)، وتبويبات:
     نظرة عامة، الاعتمادات، الاستلام، الفواتير والسداد، سجل النشاط.
   كل الأرقام والمراحل من PROC (proc-common.js) نفسها: poAction وpoRemaining وpaymentDue، بدون أي حساب جديد.
   المسؤول عن الإجراء يُستنتج من نوع المرحلة (ما فيه حقل مخزّن له)، واللي ما يُعرف يطلع «غير محدد».
   التنسيق في po-ui.css. للرجوع: احذف سطري ربط po-ui.js و po-ui.css من index.html.
   ===================================================================== */
(function () {
  'use strict';
  const P = window.PROC;
  if (!P) return;
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M = v => Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const NOT_SET = 'غير محدد';
  const ST = () => (typeof S !== 'undefined' ? S : null);   // حالة مكتب المشتريات (const S في index.html، مو على window)
  const amt = v => `<span class="po2-amt"><b class="num">${M(v)}</b> <small>ريال</small></span>`;

  /* المسؤول عن الإجراء التالي حسب المرحلة */
  const OWNER = {
    grouped: () => 'المشتريات',
    signature: st => st.signer === 'approver' ? 'المفوّض بالاعتماد' : 'مسؤول المشتريات',
    receipt: () => 'المشتريات (تسجيل الاستلام)',
    invoice: () => 'المورد (إرسال الفاتورة)',
    payment: () => 'المالية'
  };
  /* يضيف أيام عمل لتاريخ (أحد–خميس) عشان موعد المراحل اللي لها مهلة بأيام العمل */
  function addBusinessDays(key, n) {
    if (!key || n == null) return '';
    let t = new Date(key + 'T12:00:00').getTime(), left = n;
    if (!isFinite(t)) return '';
    while (left > 0) { t += 864e5; const k = new Date(t).toISOString().slice(0, 10); if (!P.isBusinessDay || P.isBusinessDay(k)) left--; }
    return new Date(t).toISOString().slice(0, 10);
  }
  function next(o) {
    const a = P.poAction(o);
    if (!a) return o && o.status === 'cancelled'
      ? { label: 'ملغى', owner: '—', due: '', tone: 'off', done: true }
      : { label: 'لا إجراء مطلوب', owner: '—', due: '', tone: 'ok', done: true };
    const st = a.primary;
    if (st.key === 'grouped') return { label: 'ضمن تجميع شهري', sub: 'الأمر المجمّع: ' + (o.groupedInto || ''), owner: OWNER.grouped(), due: '', tone: 'off', done: true, alerts: [], key: 'grouped' };
    const due = st.due || (st.target != null && st.started ? addBusinessDays(st.started, st.target) : '');
    const owner = (OWNER[st.key] || (() => ''))(st) || NOT_SET;
    const tone = a.priority === 'urgent' ? 'late' : a.priority === 'warn' ? 'near' : st.key === 'grouped' ? 'off' : 'act';
    return { label: st.label, owner, due, tone, late: st.late, alerts: a.lateAlerts.map(x => x.label + ' متأخر'), key: st.key };
  }
  const byRef = ref => ((ST() || {}).pos || []).find(x => x.id === ref || x.no === ref) || null;
  const dateOr = d => d ? `<span class="num">${E(d)}</span>` : `<span class="po2-unset">${NOT_SET}</span>`;

  /* ---------- القائمة ---------- */
  function rowMenu(o) {
    const links = [];
    if (o.prId) links.push(`<button type="button" data-po2-pr="${E(o.prId)}">فتح طلب الشراء ${E(o.prNo || '')}</button>`);
    if (o.groupedInto) links.push(`<button type="button" data-po2-open="${E(o.groupedInto)}">فتح الأمر المجمّع ${E(o.groupedInto)}</button>`);
    links.push(`<button type="button" data-po2-copy="${E(P.displayNo(o))}">نسخ رقم الأمر</button>`);
    return `<details class="po2-more" onclick="event.stopPropagation()"><summary aria-label="إجراءات أخرى للأمر ${E(P.displayNo(o))}" title="إجراءات أخرى">⋯</summary><div class="po2-menu" role="menu">${links.join('')}</div></details>`;
  }
  function table(list) {
    if (!list.length) return '<div class="empty">لا توجد أوامر شراء.</div>';
    const st = (typeof stBadge === 'function' && typeof PO_ST !== 'undefined') ? o => stBadge(PO_ST, o.status) : () => '';
    return `<div class="po2-list"><table class="po2t"><thead><tr><th>رقم الأمر</th><th>المورد</th><th>الإدارة الطالبة</th><th class="po2-n">الإجمالي</th><th>الإجراء التالي</th><th>المسؤول</th><th>موعد التوريد</th><th class="po2-act"><span class="sr">إجراءات</span></th></tr></thead><tbody>` +
      list.map(o => {
        const n = next(o), dept = P.deptName ? P.deptName(o.dept) : o.dept;
        return `<tr class="click" data-po="${E(o.id)}">
          <td data-l="رقم الأمر"><a class="po2-no" href="#orders" data-po2-open="${E(o.id)}">${E(P.displayNo(o))}</a>
            <div class="po2-sub">${st(o)}${o.isGroup ? ' <span class="p2tag">مجمّع شهري</span>' : ''}</div></td>
          <td data-l="المورد">${E(o.vendorName || '—')}</td>
          <td data-l="الإدارة الطالبة">${E(dept || NOT_SET)}</td>
          <td data-l="الإجمالي" class="po2-n">${amt(o.total)}</td>
          <td data-l="الإجراء التالي"><div class="po2-nx"><span class="po2-next t-${n.tone}">${E(n.label)}</span>${n.sub ? `<div class="po2-sub">${E(n.sub)}</div>` : n.due ? `<div class="po2-sub">المهلة: <span class="num">${E(n.due)}</span></div>` : !n.done ? `<div class="po2-sub">المهلة: <span class="po2-unset">${NOT_SET}</span></div>` : ''}</div></td>
          <td data-l="المسؤول">${n.owner === NOT_SET ? `<span class="po2-unset">${NOT_SET}</span>` : E(n.owner)}</td>
          <td data-l="موعد التوريد" class="po2-date">${dateOr(o.delivery)}</td>
          <td class="po2-act">${rowMenu(o)}</td></tr>`;
      }).join('') + '</tbody></table></div>';
  }

  /* رأس الصفحة: عنوان وإجراء رئيسي واحد، والباقي في «المزيد» */
  function head(title, primary, more) {
    return `<div class="po2-head"><h2>${E(title)}</h2><span class="sp"></span>${more && more.length ? `<details class="po2-more po2-hmore"><summary>المزيد ⋯</summary><div class="po2-menu" role="menu">${more.join('')}</div></details>` : ''}${primary || ''}</div>`;
  }

  /* ---------- التفاصيل ---------- */
  const TABS = [['overview', 'نظرة عامة'], ['approvals', 'الاعتمادات'], ['receiving', 'الاستلام'], ['invoices', 'الفواتير والسداد'], ['log', 'سجل النشاط']];
  /* رأس الأمر: بطاقة وحدة ثابتة فوق فيها العنوان والحالة، وزر الخطوة التالية وPDF و«المزيد»، والملخص والتبويبات.
     أزرار الشريط القديم نفسها (بنفس المعرّفات) تنتقل هنا، فربطها في bindDetail ما يتغير. */
  function headerCard(o, toolbarHtml, tabsHtml) {
    const n = next(o), remain = P.poRemaining ? P.poRemaining(o) : 0;
    const tpl = document.createElement('template'); tpl.innerHTML = toolbarHtml;
    const btns = [...tpl.content.querySelectorAll('.toolbar-actions button')];
    const pick = sel => btns.find(b => b.matches(sel));
    const pdf = btns.find(b => /savePDF\(this\)/.test(b.getAttribute('onclick') || ''));
    const close = pick('#x');
    let primary = null, primaryHtml = '';
    if (n.key === 'signature') primary = pick(/مسؤول/.test(n.label) ? '#o-psg' : '#o-sg') || pick('#o-psg') || pick('#o-sg');
    else if (n.key === 'receipt') primary = pick('#o-rc');
    else if (n.key === 'invoice' || n.key === 'payment') primaryHtml = `<button type="button" class="sbtn sbtn-purple" data-po2-tab="invoices">${n.key === 'payment' ? 'تسجيل السداد' : 'تسجيل الفاتورة'}</button>`;
    else if (pick('#o-cl')) primary = pick('#o-cl');
    const used = new Set([primary, pdf, close].filter(Boolean));
    const danger = btns.filter(b => !used.has(b) && b.matches('#o-cn'));
    const rest = btns.filter(b => !used.has(b) && !danger.includes(b));
    const asItem = b => { const c = b.cloneNode(true); c.className = 'po2-mi'; c.type = 'button'; c.textContent = c.textContent.replace(/^[✍🖨⬇✉]\s*/u, ''); return c.outerHTML; };
    if (primary) { primary.className = 'sbtn sbtn-purple po2-primary'; primary.textContent = primary.textContent.replace(/^[✍✉]\s*/u, ''); primaryHtml = primary.outerHTML; }
    if (pdf) { pdf.className = 'sbtn sbtn-outline po2-pdf'; pdf.textContent = 'حفظ PDF'; }
    const menu = rest.length || danger.length ? `<details class="po2-more po2-hmore"><summary aria-label="إجراءات أخرى">المزيد ⋯</summary><div class="po2-menu" role="menu">${rest.map(asItem).join('')}${danger.length ? '<hr>' + danger.map(b => asItem(b).replace('class="po2-mi"', 'class="po2-mi danger"')).join('') : ''}</div></details>` : '';
    const st = (typeof stBadge === 'function' && typeof PO_ST !== 'undefined') ? stBadge(PO_ST, o.status) : '';
    const cell = (l, v, cls) => `<div class="po2-c ${cls || ''}"><span>${l}</span><b>${v}</b></div>`;
    return `<section class="po2-card nopr" aria-label="أمر الشراء ${E(P.displayNo(o))}">
      <div class="po2-top">
        <div class="po2-title"><span class="po2-kicker">أمر شراء</span><h2><span class="num">${E(P.displayNo(o))}</span></h2>${st}${o.isGroup ? '<span class="p2tag">مجمّع شهري</span>' : ''}${o.signedAt ? '<span class="po2-lock">معتمد وموقّع</span>' : ''}${o.replacedBy ? `<span class="p2tag hold">مستبدل بالأمر ${E(o.replacedBy)}</span>` : ''}</div>
        <div class="po2-actions">${primaryHtml}${pdf ? pdf.outerHTML : ''}${menu}${close ? `<button class="po2-x" id="x" type="button" aria-label="إغلاق" title="إغلاق">✕</button>` : ''}</div>
      </div>
      <div class="po2-sum">
        ${cell('المورد', E(o.vendorName || NOT_SET))}
        ${cell('الإدارة الطالبة', E((P.deptName ? P.deptName(o.dept) : o.dept) || NOT_SET))}
        ${cell('الإجمالي', amt(o.total))}
        ${cell('المتبقي للسداد', amt(remain))}
        <div class="po2-c po2-cnext"><span>الإجراء التالي</span><b class="po2-next t-${n.tone}">${E(n.label)}</b>
          <small>المسؤول: ${E(n.owner)} · المهلة: ${n.due ? `<span class="num">${E(n.due)}</span>` : n.done ? '—' : NOT_SET}${n.alerts && n.alerts.length ? ' · ' + n.alerts.map(E).join(' · ') : ''}</small></div>
      </div>
      ${tabsHtml}
    </section>`;
  }
  function approvals(o) {
    const sig = i => (Array.isArray(o.sigs) && o.sigs[i]) || {};
    const roles = (typeof SIG_ROLES !== 'undefined' ? SIG_ROLES : [['مسؤول المشتريات', ''], ['المفوّض بالاعتماد', '']]);
    const done0 = P.poProcSigned(o), done1 = P.poSigned(o);
    const row = (r, i, done) => { const s = sig(i); return `<div class="po2-ap ${done ? 'ok' : ''}"><span class="po2-dot" aria-hidden="true">${done ? '✓' : i + 1}</span>
      <div><b>${E(r[0])}</b><small>${E(r[1] || '')}</small></div><span class="sp"></span>
      <div class="po2-apv">${done ? `${E(s.name || o.signedBy || '—')}<small class="num">${E(s.date || (i === 1 && o.signedAt ? P.dateKey(o.signedAt) : '') || '')}</small>` : `<span class="po2-unset">${i === 1 && !done0 ? 'بعد توقيع المشتريات' : 'بانتظار التوقيع'}</span>`}</div></div>`; };
    const fresh = P.poFresh(o);
    return `<div class="dxbox nopr"><div class="dxhead"><div><b>الاعتمادات والتوقيعات</b><div class="dxsub">${fresh ? 'التوقيع بالترتيب: مسؤول المشتريات ثم المفوّض بالاعتماد' : 'الأوامر قبل 8 ديسمبر 2026 ما يُتابع توقيعها في النظام'}</div></div></div>
      ${row(roles[0], 0, done0)}${row(roles[1], 1, done1)}
      <p class="dxsub" style="margin:10px 0 0">زر التوقيع في رأس الأمر فوق، والتوقيعات نفسها تطلع في ورقة الأمر تحت «نظرة عامة».</p></div>`;
  }
  function receiving(o) {
    const rb = typeof receiptBox === 'function' && o.receipt ? receiptBox(o) : '';
    const n = next(o);
    const st = o.receipt ? '' : `<div class="po2-note">${o.status === 'issued' ? `بانتظار الاستلام · موعد التوريد: ${o.delivery ? `<span class="num">${E(o.delivery)}</span>` : NOT_SET}` : 'ما انسجلت بيانات استلام لهذا الأمر.'}</div>`;
    return `<div class="dxbox nopr"><div class="dxhead"><div><b>الاستلام</b><div class="dxsub">${n.key === 'receipt' ? 'الإجراء التالي: ' + E(n.label) : 'بيانات الاستلام والمطابقة وتقييم الموظف'}</div></div></div>${st}${rb ? `<div class="po2-rcv">${rb}</div>` : ''}</div>`;
  }

  /* يغلّف أقسام صفحة الأمر الحالية في تبويبات، بدون تغيير محتواها أو أزرارها */
  function wrapDetail(o, parts) {
    const s0 = ST(), cur = (s0 && s0.poTab && s0.poTab.id === o.id) ? s0.poTab.tab : 'overview';
    const pane = (k, html) => `<div class="po2-pane" data-pane="${k}" role="tabpanel" aria-labelledby="po2t-${k}"${k === cur ? '' : ' hidden'}>${html}</div>`;
    const tabs = `<div class="po2-tabs nopr" role="tablist" aria-label="أقسام أمر الشراء">${TABS.map(([k, l]) => `<button type="button" role="tab" id="po2t-${k}" data-po2-tab="${k}" aria-selected="${k === cur}"${k === cur ? '' : ' tabindex="-1"'}>${l}</button>`).join('')}</div>`;
    return headerCard(o, parts.toolbar, tabs)
      + pane('overview', parts.group + parts.sheet + parts.docs)
      + pane('approvals', approvals(o))
      + pane('receiving', receiving(o) + parts.match + parts.evalBox)
      + pane('invoices', parts.inv || '<div class="dxbox nopr"><div class="dxsub">الفواتير والسداد تُسجّل للأوامر من 8 ديسمبر 2026.</div></div>')
      + pane('log', parts.log);
  }
  /* الأوامر الأصلية في الأمر المجمّع، أو الأمر المجمّع اللي ينتمي له الأمر */
  function groupBox(o) {
    if (o.isGroup) {
      const items = (o.groupedPoIds || []).map(id => byRef(id) || { id, no: id });
      return `<div class="dxbox nopr"><div class="dxhead"><div><b>الأوامر الأصلية في هذا التجميع</b><div class="dxsub">${items.length} ${items.length > 2 && items.length < 11 ? 'أوامر' : 'أمر'} · اضغطي الأمر لفتحه</div></div></div>
        <div class="po2-grp">${items.map(x => `<button type="button" class="po2-gi" data-po2-open="${E(x.id)}"><b class="num">${E(P.displayNo(x))}</b><span>${E(x.vendorName || '')}${x.date ? ' · ' + E(x.date) : ''}</span>${x.total != null ? amt(x.total) : ''}</button>`).join('')}</div></div>`;
    }
    if (o.groupedInto) return `<div class="dxbox nopr"><div class="dxhead"><div><b>ضمن التجميع الشهري</b><div class="dxsub">هذا الأمر مجمّع في أمر واحد</div></div><button type="button" class="sbtn sbtn-outline" data-po2-open="${E(o.groupedInto)}">فتح الأمر المجمّع ${E(o.groupedInto)}</button></div></div>`;
    return '';
  }

  function showTab(tab) {
    const L = document.getElementById('layer'); if (!L) return;
    L.querySelectorAll('[data-po2-tab]').forEach(b => { const on = b.dataset.po2Tab === tab; b.setAttribute('aria-selected', on); if (on) b.removeAttribute('tabindex'); else b.tabIndex = -1; });
    L.querySelectorAll('.po2-pane').forEach(p => { p.hidden = p.dataset.pane !== tab; });
    const s0 = ST(); if (s0 && s0.ov && s0.ov.type === 'po') s0.poTab = { id: s0.ov.id, tab };
  }
  document.addEventListener('click', e => {
    const mi = e.target.closest('.po2-mi'); if (mi) { const d = mi.closest('details'); if (d) setTimeout(() => { d.open = false; }, 0); }
    const t = e.target.closest('[data-po2-tab]'); if (t) { showTab(t.dataset.po2Tab); const c = t.closest('.ov'); if (c && !t.closest('.po2-tabs')) c.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const op = e.target.closest('[data-po2-open]');
    if (op) { e.preventDefault(); e.stopPropagation(); const x = byRef(op.dataset.po2Open); if (x && typeof openPO === 'function') { const d = op.closest('details'); if (d) d.open = false; openPO(x.id); } return; }
    const pr = e.target.closest('[data-po2-pr]');
    if (pr) { e.stopPropagation(); const d = pr.closest('details'); if (d) d.open = false; if (typeof openPR === 'function') openPR(pr.dataset.po2Pr); return; }
    const cp = e.target.closest('[data-po2-copy]');
    if (cp) { e.stopPropagation(); const d = cp.closest('details'); if (d) d.open = false; try { navigator.clipboard.writeText(cp.dataset.po2Copy); if (typeof toast === 'function') toast('تم نسخ رقم الأمر'); } catch (er) {} return; }
    document.querySelectorAll('details.po2-more[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; });
  });
  /* الأسهم بين التبويبات */
  document.addEventListener('keydown', e => {
    const t = e.target.closest && e.target.closest('[data-po2-tab]'); if (!t || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    const all = [...t.parentNode.querySelectorAll('[data-po2-tab]')], i = all.indexOf(t);
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : (i + (e.key === 'ArrowLeft' ? 1 : -1) + all.length) % all.length;   // RTL: اليسار = التالي
    all[j].focus(); showTab(all[j].dataset.po2Tab); e.preventDefault();
  });
  /* الطباعة وحفظ PDF يحتاجون ورقة الأمر ظاهرة */
  const wrapPrint = () => { if (typeof window.savePDF === 'function' && !window.savePDF._po2) { const orig = window.savePDF; window.savePDF = function () { showTab('overview'); return orig.apply(this, arguments); }; window.savePDF._po2 = 1; } };
  window.addEventListener('beforeprint', () => showTab('overview'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapPrint); else wrapPrint();

  window.POUI = { next, table, head, wrapDetail, groupBox, showTab, NOT_SET };
})();
