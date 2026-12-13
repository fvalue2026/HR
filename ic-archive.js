/* الأرشيف والمرفقات (التواصل الداخلي): فهرس موحّد لكل الروابط والمراجع بدون رفع ملفات.
   يجمع: روابط الفعاليات (evLinks)، وروابط مرفقات حركات الصرف، ونماذج الاستبيانات، ومراجع طلبات وأوامر الشراء والعُهد،
   والروابط العامة المضافة هنا (ic_archive بنوع doc). الملفات نفسها تبقى في OneDrive/SharePoint بصلاحيات الشركة. */
(function () {
'use strict';
const X = window.HRX, I = X && X.ic, P = window.ICP;
if (!X || !I || !P) return;
const { S, D, PAGES, $, $$, esc, fmt, today, yOf, head, ico, onAct, toast, can, render, F, setF, search, sel, match, bindFilters, openModal, closeModal, confirmBox } = X;
const MONTHS = I.MONTHS;
const TYPES = { design: 'تصميم', photo: 'صور', invoice: 'فاتورة', quote: 'عرض سعر', report: 'تقرير', survey: 'استبيان', contract: 'عقد أو اتفاقية', policy: 'سياسة أو دليل', other: 'أخرى' };
const REF_T = { pr: 'طلب شراء', po: 'أمر شراء', cust: 'عهدة' };
const SRC = { ev: 'فعالية', sp: 'حركة صرف', sv: 'استبيان', proc: 'المشتريات', doc: 'رابط عام' };
const okUrl = u => /^https:\/\//i.test(String(u || '').trim());
const isImg = u => /\.(png|jpe?g|gif|webp)(\?|#|$)/i.test(u || '');
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

/* كل عناصر الأرشيف لسنة معيّنة (فصل كامل بين السنوات) */
function items(y) {
  const out = [], seen = new Set();
  const push = x => { const k = (x.url || x.ref) + '|' + x.src + '|' + (x.evId || ''); if (seen.has(k)) return; seen.add(k); out.push(x); };
  for (const e of D.ic_events) {
    if (!e.date || yOf(e.date) !== y) continue;
    (Array.isArray(e.evLinks) ? e.evLinks : []).forEach((l, i) => { if (!okUrl(l.url) && !/^http:\/\//i.test(l.url || '')) return;
      push({ key: `ev:${e.id}:${i}`, kind: 'link', url: l.url, label: l.label || l.url, type: TYPES[l.type] ? l.type : 'other', date: l.date || e.date, src: 'ev', evId: e.id, evName: e.name, idx: i }); });
  }
  for (const r of P.spRows(y)) {
    if (r.src === 'ic') r.links.forEach((u, i) => push({ key: `sp:${r.id}:${i}`, kind: 'link', url: u, label: `${r.title}${r.links.length > 1 ? ` (${i + 1})` : ''}`, type: r.invRaw ? 'invoice' : 'other', date: r.date, src: 'sp', recId: r.id, evId: r.eventId, evName: r.evN, amount: r.amount, no: r.no }));
    else if (REF_T[r.src]) push({ key: `${r.src}:${r.id}`, kind: 'ref', ref: r.no || r.title, label: r.title, type: r.src, date: r.date, src: 'proc', recSrc: r.src, recId: r.id, evId: r.eventId, evName: r.evN, amount: r.amount });
  }
  if (can('ic') && window.ICS) for (const s of S.icSurveys || []) {
    if (!s.date || yOf(s.date) !== y || !s.formUrl) continue;
    push({ key: `sv:${s.id}`, kind: 'link', url: s.formUrl, label: s.title, type: 'survey', date: s.date, src: 'sv', svId: s.id, evId: s.eventId || '', evName: s.eventId ? I.evName(s.eventId) : '' });
  }
  for (const a of D.ic_archive) {
    if (a.kind !== 'doc' || Number(a.year || yOf(a.date)) !== y) continue;
    push({ key: `doc:${a.id}`, kind: 'link', url: a.url, label: a.label || a.url, type: TYPES[a.type] ? a.type : 'other', date: a.date || '', src: 'doc', docId: a.id, note: a.note || '' });
  }
  return out.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}
const typeL = x => REF_T[x.type] || TYPES[x.type] || 'أخرى';
const mOf = x => x.date ? Number(String(x.date).slice(5, 7)) : 0;

function filtered(y) {
  const pg = 'ic-archive', q = F(pg, 'q'), t = F(pg, 'ty'), s = F(pg, 'src'), m = F(pg, 'm'), ev = F(pg, 'ev');
  return items(y).filter(x => (!t || x.type === t) && (!s || x.src === s) && (!m || String(mOf(x)) === m) && (!ev || x.evId === ev) &&
    match(q, x.label, x.ref, x.url && host(x.url), x.evName, x.note, x.no, typeL(x)));
}

const tIcon = x => ({ invoice: 'file', quote: 'doc', photo: 'pie', design: 'edit', survey: 'target', report: 'chart', pr: 'cart', po: 'cart', cust: 'wallet', contract: 'doc', policy: 'shield' }[x.type] || 'link');
function card(x) {
  return `<article class="ar-it"><span class="ar-ic t-${esc(x.type)}" aria-hidden="true">${ico(tIcon(x))}</span>
    <div class="ar-b"><b class="ar-t">${esc(x.label)}</b>
      <div class="ar-m"><span class="chip mut">${esc(typeL(x))}</span>${x.date ? `<span class="num">${esc(x.date)}</span>` : ''}${x.url ? `<span class="hint">${esc(host(x.url))}</span>` : `<span class="num">${esc(x.ref)}</span>`}${x.amount ? `<span class="num">${fmt(x.amount)} ريال</span>` : ''}</div>
      ${x.evName ? `<button type="button" class="lnk ar-ev" data-act="ev" data-id="${esc(x.evId)}">${ico('cal')}${esc(x.evName)}</button>` : `<span class="hint">${esc(SRC[x.src])}</span>`}</div>
    <div class="ar-a">${x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="فتح ${esc(x.label)}">فتح</a>` : ''}<button type="button" class="btn sm" data-act="pv" data-id="${esc(x.key)}" aria-label="تفاصيل ${esc(x.label)}">${P.ic2('eye')}</button></div></article>`;
}

PAGES['ic-archive'] = {
  html() {
    const y = S.year, pg = 'ic-archive', all = items(y), rows = filtered(y), view = F(pg, 'v') || 'month';
    const evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.status !== 'cancelled');
    const doneNo = evs.filter(e => I.evIsDone(e) && !all.some(x => x.evId === e.id && x.kind === 'link'));
    const stat = (l, v, s, act = '', id = '') => `<button type="button" class="card stat ar-st" ${act ? `data-act="${act}" data-id="${esc(id)}"` : 'tabindex="-1"'}><div class="val">${v}</div><div class="lbl">${esc(l)}</div>${s ? `<div class="hint">${s}</div>` : ''}</button>`;
    const grp = {}; rows.forEach(x => (grp[mOf(x)] ||= []).push(x));
    const body = !rows.length ? `<div class="card empty">${all.length ? 'لا توجد نتائج بهذه الفلاتر' : `ما فيه مرفقات مسجلة في ${y}. أضيفي روابط الملفات من ملف الفعالية أو حركة الصرف، أو من زر «رابط جديد».`}</div>`
      : view === 'list' ? `<section class="card">${X.table([
          { h: 'النوع', nw: 1, v: x => `<span class="chip mut">${esc(typeL(x))}</span>` }, { h: 'المرفق', v: x => `<b>${esc(x.label)}</b>${x.url ? `<div class="hint">${esc(host(x.url))}</div>` : `<div class="hint num">${esc(x.ref)}</div>`}` },
          { h: 'التاريخ', nw: 1, v: x => `<span class="num">${esc(x.date || '—')}</span>` }, { h: 'المصدر', v: x => x.evName ? `<button type="button" class="lnk" data-act="ev" data-id="${esc(x.evId)}">${esc(x.evName)}</button>` : esc(SRC[x.src]) },
          { h: '', nw: 1, v: x => `<span class="al-acts">${x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">فتح</a>` : ''}<button type="button" class="btn sm" data-act="pv" data-id="${esc(x.key)}">تفاصيل</button></span>` }], rows)}</section>`
      : Object.keys(grp).sort((a, b) => b - a).map(m => `<section class="ar-grp"><h3>${m === '0' ? 'بدون تاريخ' : `${esc(MONTHS[m - 1])} ${y}`} <span class="chip mut num">${grp[m].length}</span></h3><div class="ar-list">${grp[m].map(card).join('')}</div></section>`).join('');
    return head(`الأرشيف والمرفقات ${y}`, 'فهرس كل روابط الملفات والمراجع حسب الشهر والفعالية ونوع المستند. الملفات تبقى في OneDrive أو SharePoint بصلاحيات الشركة، والنظام يحفظ الرابط فقط.',
        `<a class="btn" href="#ic-exec">${ico('chart')}التقارير التنفيذية</a>` + I.addBtn('ic', 'add', 'رابط جديد')) +
      `<div class="grid g4">${stat('كل المرفقات والمراجع', all.length, `${all.filter(x => x.kind === 'link').length} رابط · ${all.filter(x => x.kind === 'ref').length} مرجع مشتريات`)}
        ${stat('فواتير وعروض أسعار', all.filter(x => x.type === 'invoice' || x.type === 'quote').length, '', 'ty', 'invoice')}
        ${stat('فعاليات لها مرفقات', new Set(all.filter(x => x.evId && x.kind === 'link').map(x => x.evId)).size, `من ${evs.length} فعالية`)}
        ${stat('فعاليات منفذة بدون مرفقات', doneNo.length, doneNo.length ? 'اضغطي للعرض' : 'ممتاز', doneNo.length ? 'noAtt' : '')}</div>
      <div class="seg" role="tablist" style="margin:14px 0 8px">${[['month', 'حسب الشهر'], ['list', 'قائمة']].map(([k, l]) => `<button role="tab" type="button" aria-selected="${k === view}" class="${k === view ? 'on' : ''}" data-act="v" data-id="${k}">${l}</button>`).join('')}</div>
      <div class="filters">${search(pg, 'بحث بالاسم أو الفعالية أو رقم المرجع')}
        ${sel(pg, 'm', MONTHS.map((m, i) => [String(i + 1), m]), 'كل الأشهر')}
        ${sel(pg, 'ty', [...Object.entries(TYPES), ...Object.entries(REF_T)], 'كل الأنواع')}
        ${sel(pg, 'src', Object.entries(SRC), 'كل المصادر')}
        ${sel(pg, 'ev', evs.map(e => [e.id, e.name]), 'كل الفعاليات')}</div>${body}`;
  },
  mount(root) {
    bindFilters(root, 'ic-archive');
    const y = S.year, find = k => items(y).find(x => x.key === k);
    onAct(root, {
      v: id => { setF('ic-archive', 'v', id); render(); },
      ty: id => { setF('ic-archive', 'ty', id); render(); },
      ev: id => window.ICE ? ICE.profile(id) : (location.hash = 'ic-events'),
      pv: k => { const x = find(k); if (x) preview(x); },
      add: () => addDlg(),
      noAtt: () => { const all = items(y), ls = D.ic_events.filter(e => e.date && yOf(e.date) === y && I.evIsDone(e) && !all.some(x => x.evId === e.id && x.kind === 'link'));
        openModal('فعاليات منفذة بدون مرفقات', `<p class="hint">أضيفي رابط الصور أو التصاميم أو التقرير من ملف الفعالية.</p><ul class="ar-ul">${ls.map(e => `<li><button type="button" class="lnk" data-e="${esc(e.id)}">${esc(e.name)}</button> <span class="hint num">${esc(e.date)}</span></li>`).join('')}</ul>`, '',
          m => $$('[data-e]', m).forEach(b => b.onclick = () => { closeModal(); if (window.ICE) ICE.profile(b.dataset.e); })); }
    });
  }
};

/* تفاصيل المرفق: معاينة الصورة إذا كان الرابط صورة مباشرة، وإلا فتح ونسخ الرابط والانتقال للسجل */
function preview(x) {
  const ed = can('ic') && (x.src === 'doc' || x.src === 'ev');
  const body = `${x.url && isImg(x.url) ? `<img class="ar-img" src="${esc(x.url)}" alt="${esc(x.label)}" referrerpolicy="no-referrer">` : ''}
    <dl class="kv"><dt>المرفق</dt><dd>${esc(x.label)}</dd><dt>النوع</dt><dd>${esc(typeL(x))}</dd><dt>المصدر</dt><dd>${esc(SRC[x.src])}${x.evName ? ' · ' + esc(x.evName) : ''}</dd>
      <dt>التاريخ</dt><dd class="num">${esc(x.date || '—')}</dd>${x.url ? `<dt>الموقع</dt><dd>${esc(host(x.url))}</dd>` : `<dt>المرجع</dt><dd class="num">${esc(x.ref)}</dd>`}${x.amount ? `<dt>المبلغ</dt><dd class="num">${fmt(x.amount)} ريال</dd>` : ''}${x.note ? `<dt>ملاحظة</dt><dd>${esc(x.note)}</dd>` : ''}</dl>
    ${x.url && !isImg(x.url) ? '<p class="hint">ملفات OneDrive وSharePoint تنفتح بحساب الشركة في تبويب جديد (ما تنعرض داخل النظام حفاظًا على الصلاحيات).</p>' : ''}`;
  const rec = x.src === 'sp' ? 'حركة الصرف' : x.src === 'proc' ? REF_T[x.recSrc] : x.src === 'sv' ? 'الاستبيان' : x.src === 'ev' ? 'الفعالية' : '';
  openModal('تفاصيل المرفق', body,
    `<span class="actions">${ed ? `<button class="btn" id="arDel">${ico('trash')}حذف الرابط</button>` : ''}</span><span class="actions">${rec ? `<button class="btn" id="arRec">فتح ${esc(rec)}</button>` : ''}${x.url ? `<button class="btn" id="arCp">${ico('link')}نسخ الرابط</button><a class="btn pri" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">فتح الملف</a>` : ''}</span>`, m => {
      const on = (s, f) => { const b = $(s, m); if (b) b.onclick = f; };
      on('#arCp', () => I.copyText(x.url));
      on('#arRec', () => { closeModal(); openRec(x); });
      on('#arDel', async () => {
        if (!await confirmBox('حذف الرابط من الأرشيف؟ الملف نفسه في OneDrive أو SharePoint ما يتأثر.', 'حذف الرابط')) return;
        try {
          if (x.src === 'doc') await I.remove('ic_archive', { id: x.docId }, x.label);
          else { const e = D.ic_events.find(v => v.id === x.evId); if (e) await I.save('ic_events', { ...e, evLinks: (e.evLinks || []).filter((_, i) => i !== x.idx) }, e.name); }
          toast('تم حذف الرابط', 'good');
        } catch (err) {}
      });
    });
}
function openRec(x) {
  if (x.src === 'ev') return window.ICE && ICE.profile(x.evId);
  if (x.src === 'sv') return window.ICS && ICS.open(x.svId);
  if (x.src === 'sp') return I.icReqForm(D.ic_requests.find(r => r.id === x.recId));
  if (x.src === 'proc') return x.recSrc === 'po' ? I.poView(x.recId) : x.recSrc === 'cust' ? I.custView(x.recId) : I.prView(x.recId);
}

/* إضافة رابط: إذا اختيرت فعالية ينحفظ في ملفها (نفس قائمة مرفقاتها)، وإلا رابط عام في الأرشيف */
function addDlg(pre = {}) {
  if (!can('ic')) { toast('الإضافة لفريق التواصل الداخلي.', 'bad'); return; }
  const y = S.year, evs = D.ic_events.filter(e => e.date && yOf(e.date) === y && e.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date));
  openModal('رابط جديد في الأرشيف', `<div class="form">
      <label class="f full"><span>رابط الملف *</span><input class="inp" id="arU" dir="ltr" placeholder="https://…sharepoint.com/…" value="${esc(pre.url || '')}"></label>
      <label class="f"><span>اسم المستند *</span><input class="inp" id="arL" value="${esc(pre.label || '')}"></label>
      <label class="f"><span>نوع المستند</span><select class="inp" id="arT">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label class="f"><span>التاريخ</span><input class="inp" type="date" id="arD" min="${y}-01-01" max="${y}-12-31" value="${yOf(today()) === y ? today() : `${y}-01-01`}"></label>
      <label class="f"><span>الفعالية (اختياري)</span><select class="inp" id="arE"><option value="">— رابط عام —</option>${evs.map(e => `<option value="${esc(e.id)}" ${pre.evId === e.id ? 'selected' : ''}>${esc(e.name)} · ${esc(e.date)}</option>`).join('')}</select></label>
      <label class="f full"><span>ملاحظة</span><input class="inp" id="arN"></label></div>
      <p class="hint">استخدمي رابط مشاركة داخلي (OneDrive أو SharePoint) بصلاحية موظفي الشركة فقط، ولا تستخدمي «أي شخص لديه الرابط» للملفات الحساسة.</p>`,
    `<span class="actions"></span><span class="actions"><button class="btn" data-close>إلغاء</button><button class="btn pri" id="arS">حفظ</button></span>`, m => {
      $('#arS', m).onclick = async () => {
        const url = $('#arU', m).value.trim(), label = $('#arL', m).value.trim(), type = $('#arT', m).value, date = $('#arD', m).value, evId = $('#arE', m).value, note = $('#arN', m).value.trim();
        if (!okUrl(url)) { toast('اكتبي رابطًا يبدأ بـ https://', 'bad'); return; }
        if (!label) { toast('اكتبي اسم المستند', 'bad'); return; }
        if (date && yOf(date) !== y) { toast(`التاريخ لازم يكون داخل سنة ${y}`, 'bad'); return; }
        try {
          if (evId) { const e = D.ic_events.find(v => v.id === evId); await I.save('ic_events', { ...e, evLinks: [...(e.evLinks || []), { type, url, label, date, note }] }, e.name); }
          else await I.save('ic_archive', { id: X.newId('doc'), kind: 'doc', url, label, type, date, year: y, note }, label);
          closeModal(); toast('تم حفظ الرابط', 'good');
        } catch (err) {}
      };
    });
}

/* القائمة: بعد الاستبيانات وقبل المصروفات */
(() => { const g = (I.NAV || []).find(n => n.g === 'ic'); if (!g || g.items.some(i => i.k === 'ic-archive')) return;
  const at = g.items.findIndex(i => i.sep); g.items.splice(at < 0 ? g.items.length : at, 0, { k: 'ic-archive', l: 'الأرشيف والمرفقات', i: 'link', d: 'روابط الملفات والمراجع' }); })();

window.ICR = Object.assign(window.ICR || {}, { archive: { items, addDlg, TYPES } });
})();
