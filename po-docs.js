/* =====================================================================
   مكتب المشتريات — المرحلة الأولى من التطوير (development/procurement-v2)
   1) مستندات المشتريات: عروض الأسعار والفواتير والعقود مرفقة بالطلب والأمر والمورد
   2) شاشة اعتماد أمر الشراء: التفاصيل + المستندات + مؤشر المعاينة + إقرار، ثم قفل الأمر ومستنداته
   3) الفوترة والسداد: ملتزم / مفوتر / مدفوع، وكشف الفاتورة المكررة والاختلاف عن الأمر
   التخزين: المستندات في Firestore نفسها (مجموعة docs وأجزاؤها parts) وتحميها قواعد Firebase،
   ولا يُحفظ أي مستند في مستودع GitHub. الحد ٥ ميجابايت للملف الواحد.
   ===================================================================== */
const DOC_TYPES = ['عرض سعر', 'فاتورة', 'فاتورة أولية', 'عقد', 'مستند داعم'];
const DOC_MAX = 5 * 1024 * 1024, DOC_PART = 900000;
S.docs = []; S.viewed = new Set(); S.blobs = new Map();
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' م.ب' : Math.max(1, Math.round((n || 0) / 1024)) + ' ك.ب';
const acct = () => S.email || 'مسؤول المشتريات';
const docsOf = (kind, x) => S.docs.filter(d => kind === 'po' ? (d.poId === x.id || (x.prId && d.prId === x.prId && !d.poId)) : d.prId === x.id)
  .sort((a, b) => (a.at || 0) - (b.at || 0));
const findX = (kind, id) => kind === 'po' ? S.pos.find(o => o.id === id) : S.prs.find(p => p.id === id);
async function logTo(kind, x, a) {
  try { await S.db.doc(kind + '/' + x.id).update({ log: [...(x.log || []), { t: Date.now(), by: actor(), a }] }); } catch (e) {}
}
function pickOne(accept) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
}

function askYes(msg, ok = 'حذف') {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'dxv'; w.style.zIndex = 350;
    w.innerHTML = `<div class="dxvc" style="height:auto;width:min(440px,100%);padding:20px"><p style="margin:0 0 16px;font-weight:700">${esc(msg)}</p><div class="row"><button class="sbtn sbtn-bad" data-y>${esc(ok)}</button><button class="sbtn sbtn-outline" data-n>إلغاء</button></div></div>`;
    document.body.appendChild(w);
    w.querySelector('[data-y]').onclick = () => { w.remove(); res(true); };
    w.querySelector('[data-n]').onclick = () => { w.remove(); res(false); };
  });
}
/* ---------- الاشتراك في قائمة المستندات (البيانات الوصفية فقط؛ المحتوى يُجلب عند المعاينة) ---------- */
function subscribeDocs() {
  if (!S.admin || !S.db) return;
  unsubs.push(S.db.collection('docs').onSnapshot(s => {
    S.docs = s.docs.map(d => ({ id: d.id, ...d.data() }));
    if (S.ov && !document.getElementById('signov')) updateOverlay();
    if (document.getElementById('sg-docs')) renderSignDocs();
  }, () => {}));
}

/* ---------- قسم المستندات داخل الطلب أو الأمر ---------- */
function docsSection(kind, x) {
  if (!S.admin) return '';
  const ds = docsOf(kind, x), can = !(kind === 'po' && x.status === 'cancelled');
  const noQuote = kind === 'po' && x.status !== 'cancelled' && !PROC.hasQuoteExemption(x) && !ds.some(d => d.type === 'عرض سعر');
  return `<div class="dxbox nopr" id="dx-${kind}">
   <div class="dxhead"><div><b>المستندات المرفقة</b><div class="dxsub">${ds.length ? ds.length + ' مستند' : 'لا توجد مستندات بعد'} · محفوظة في قاعدة البيانات المحمية، للفريق فقط</div></div>
    ${can ? `<div class="dxup"><select id="dx-type" aria-label="نوع المستند">${DOC_TYPES.map(t => `<option>${t}</option>`).join('')}</select><button class="sbtn sbtn-purple sm" data-dx="up" data-k="${kind}" data-id="${esc(x.id)}">＋ إرفاق ملف</button></div>` : ''}</div>
   ${kind === 'po' ? quoteExemptionPanel(x) : ''}
   ${noQuote ? `<div class="dxwarn">ما فيه عرض سعر مرفق بهذا الأمر. إرفاقه قبل توقيع المعتمد.</div>` : ''}
   ${ds.length ? `<div class="tbl-wrap"><table class="dxt"><thead><tr><th>النوع</th><th>الملف</th><th>الحجم</th><th>أُرفق</th><th></th></tr></thead><tbody>${ds.map(d => `<tr>
     <td class="nw"><span class="dxtag">${esc(d.type)}</span>${d.locked ? ' <span title="مقفل بعد اعتماد الأمر">🔒</span>' : ''}${kind === 'po' && d.prId && !d.poId ? ' <span class="dxsub">من الطلب</span>' : ''}</td>
     <td>${esc(d.name)}${S.viewed.has(d.id) ? ' <span class="dxseen">✓ تمت المعاينة</span>' : ''}</td><td class="nw">${kb(d.size)}</td><td class="nw">${esc(fmtDT(d.at))}<div class="dxsub">${esc(d.by || '')}</div></td>
     <td class="nw"><button class="sbtn sbtn-outline sm" data-dx="view" data-id="${esc(d.id)}">معاينة</button>${!d.locked ? ` <button class="sbtn sbtn-outline sm" data-dx="rep" data-id="${esc(d.id)}" data-k="${kind}" data-x="${esc(x.id)}">استبدال</button> <button class="sbtn sbtn-bad sm" data-dx="del" data-id="${esc(d.id)}" data-k="${kind}" data-x="${esc(x.id)}">حذف</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
   ${kind === 'po' && x.signedAt ? '<div class="dxsub" style="margin-top:8px">🔒 المستندات اللي كانت مرفقة وقت التوقيع مقفلة ولا تُعدّل أو تُستبدل. يمكن إضافة مستندات جديدة مثل الفاتورة بعد الاستلام.</div>' : ''}</div>`;
}

async function dxUpload(kind, id, type, replace) {
  const f = await pickOne('application/pdf,image/*,.doc,.docx,.xls,.xlsx'); if (!f) return;
  if (f.size > DOC_MAX) { toast('الملف أكبر من ٥ ميجابايت. تصغيره أو تقسيمه ثم إعادة المحاولة.'); return; }
  const x = findX(kind, id); if (!x) return;
  const effType = replace ? replace.type : type;
  if (kind === 'po' && /فاتورة/.test(effType) && (f.type === 'application/pdf' || f.type.startsWith('image/'))) fillInvoiceNo(f, x.id);
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
  const ref = S.db.collection('docs').doc(), n = Math.max(1, Math.ceil(b64.length / DOC_PART));
  const meta = { type: replace ? replace.type : type, name: f.name, mime: f.type || 'application/octet-stream', size: f.size, parts: n, at: Date.now(), by: acct(), locked: false,
    poId: kind === 'po' ? x.id : '', poNo: kind === 'po' ? PROC.displayNo(x) : '', prId: kind === 'po' ? (x.prId || '') : x.id, prNo: kind === 'po' ? (x.prNo || '') : PROC.displayNo(x),
    vendor: kind === 'po' ? (x.vendorName || '') : '' };
  toast('جارٍ رفع ' + f.name + '…');
  try {
    const bt = S.db.batch(); bt.set(ref, meta);
    for (let i = 0; i < n; i++) bt.set(ref.collection('parts').doc(String(i).padStart(3, '0')), { d: b64.slice(i * DOC_PART, (i + 1) * DOC_PART) });
    await bt.commit();
    if (replace) await dxDelete(replace, true);
    await logTo(kind, x, replace ? `استبدل المستند «${replace.name}» بـ «${f.name}»` : `أرفق ${meta.type} «${f.name}»`);
    toast('انرفع الملف');
  } catch (e) { toast('تعذّر الرفع: ' + (e && e.code || 'خطأ')); }
}
async function dxDelete(d, silent) {
  if (d.locked) { toast('المستند مقفل بعد اعتماد الأمر'); return; }
  if (!silent && !(await askYes(`حذف المستند «${d.name}» نهائيًا؟`))) return;
  try {
    const ref = S.db.collection('docs').doc(d.id), parts = await ref.collection('parts').get(), bt = S.db.batch();
    parts.docs.forEach(p => bt.delete(p.ref)); bt.delete(ref); await bt.commit(); S.blobs.delete(d.id);
    if (!silent) { const x = d.poId ? S.pos.find(o => o.id === d.poId) : S.prs.find(p => p.id === d.prId); if (x) await logTo(d.poId ? 'po' : 'pr', x, `حذف المستند «${d.name}»`); toast('انحذف المستند'); }
  } catch (e) { toast('تعذّر الحذف: ' + (e && e.code || 'خطأ')); }
}
async function dxBlob(d) {
  if (S.blobs.has(d.id)) return S.blobs.get(d.id);
  const snap = await S.db.collection('docs').doc(d.id).collection('parts').get();
  const b64 = snap.docs.sort((a, b) => a.id.localeCompare(b.id)).map(p => p.data().d || '').join('');
  const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], { type: d.mime || 'application/octet-stream' })); S.blobs.set(d.id, url); return url;
}
async function dxView(id) {
  const d = S.docs.find(x => x.id === id); if (!d) return;
  const w = document.createElement('div'); w.className = 'dxv'; w.id = 'dxv';
  w.innerHTML = `<div class="dxvc"><div class="dxvh"><b>${esc(d.type)} · ${esc(d.name)}</b><span class="row"><a class="sbtn sbtn-outline sm" id="dxv-open" target="_blank" rel="noopener">فتح في تبويب</a><a class="sbtn sbtn-outline sm" id="dxv-dl" download="${esc(d.name)}">تنزيل</a><button class="sbtn sbtn-silver sm" id="dxv-x">إغلاق</button></span></div><div class="dxvb" id="dxv-b"><div class="dxsub" style="padding:40px;text-align:center">جارٍ التحميل…</div></div></div>`;
  document.body.appendChild(w);
  const close = () => { w.remove(); if (document.getElementById('sg-docs')) renderSignDocs(); else if (S.ov) updateOverlay(); };
  w.querySelector('#dxv-x').onclick = close; w.addEventListener('mousedown', e => { if (e.target === w) close(); });
  try {
    const url = await dxBlob(d); S.viewed.add(d.id);
    w.querySelector('#dxv-open').href = url; w.querySelector('#dxv-dl').href = url;
    const m = d.mime || '';
    w.querySelector('#dxv-b').innerHTML = m.startsWith('image/') ? `<img src="${url}" alt="${esc(d.name)}">`
      : m === 'application/pdf' ? `<iframe src="${url}" title="${esc(d.name)}"></iframe>`
      : `<div class="dxsub" style="padding:40px;text-align:center">هذا النوع ما ينعرض داخل الصفحة. استخدام «فتح في تبويب» أو «تنزيل».</div>`;
  } catch (e) { w.querySelector('#dxv-b').innerHTML = `<div class="dxwarn" style="margin:20px">تعذّر تحميل الملف (${esc(e && e.code || 'خطأ')})</div>`; }
}


/* ---------- قراءة رقم الفاتورة تلقائيًا عند الإرفاق ----------
   PDF نصي عبر PDF.js، والممسوح والصور عبر Tesseract OCR، وكلاهما
   يعمل في المتصفح مجانًا ولا تُرسل الفاتورة لأي خدمة خارجية؛ تُحمّل
   المكتبات عند الحاجة فقط. الرقم يعبّأ قابلًا للتعديل قبل الحفظ،
   وعند التعذر أو تعدد المحتمل يُطلب الإدخال اليدوي دون تعبئة خاطئة. */
let _ivPending = null;
const _loadScript = src => new Promise((res, rej) => {
  if (document.querySelector('script[src="' + src + '"]')) return res();
  const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
});
async function _ocrImage(src) {
  await _loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js');
  const r = await Tesseract.recognize(src, 'ara+eng');
  return (r && r.data && r.data.text) || '';
}
async function readInvoiceText(f) {
  if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
    await _loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
    let text = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 3); i++) {
      const page = await pdf.getPage(i), tc = await page.getTextContent();
      text += tc.items.map(x => x.str).join(' ') + '\n';
    }
    if (PROC.extractInvoiceNo(text).no || text.trim().length > 40) return text;
    /* ممسوح ضوئيًا: تصيير الصفحة الأولى وقراءتها OCR */
    const page = await pdf.getPage(1), vp = page.getViewport({ scale: 2 });
    const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    return _ocrImage(cv);
  }
  if (f.type.startsWith('image/')) return _ocrImage(f);
  return '';
}
async function fillInvoiceNo(f, poId) {
  try {
    toast('جارٍ قراءة رقم الفاتورة…');
    const ex = PROC.extractInvoiceNo(await readInvoiceText(f));
    if (ex.no) {
      _ivPending = { poId, no: ex.no };
      const el = document.getElementById('iv-no'); if (el) el.value = ex.no;
      toast('قُرئ رقم الفاتورة ' + ex.no + ' — قابل للتعديل قبل الحفظ');
    } else {
      _ivPending = null;
      toast(ex.ambiguous ? 'ظهر أكثر من رقم محتمل؛ إدخال رقم الفاتورة يدويًا' : 'تعذّرت قراءة رقم الفاتورة؛ إدخاله يدويًا');
    }
  } catch (e) {
    _ivPending = null;
    toast('تعذّرت قراءة رقم الفاتورة؛ إدخاله يدويًا');
  }
}

/* ---------- المطابقة الثلاثية والفوترة والسداد ---------- */
const invSum = (o, paidOnly) => (o.inv || []).filter(x => !paidOnly || x.paid).reduce((a, x) => a + (Number(x.amount) || 0), 0);
/* تحذيرات الفاتورة صارت من منطق المطابقة المشترك في proc-common.js حتى لا تختلف بين الصفحات */
function invIssues(o) {
  return PROC.poMatch(o, S.pos).issues
    .filter(i => ['duplicate-invoice', 'invoice-diff'].includes(i.key)).map(i => i.text);
}
const MATCH_TONE = { complete: '#18794E', review: '#B42318', incomplete: '#9A5B00', historical: '#6E6787', pending: '#6E6787', cancelled: '#6E6787' };
function matchSection(o) {
  if (!S.admin || o.status === 'cancelled') return '';
  const m = PROC.poMatch(o, S.pos);
  const cell = (l, v, sub) => `<div><span>${l}</span><b>${v}</b>${sub ? `<div class="dxsub">${sub}</div>` : ''}</div>`;
  const invSub = m.invoice.count
    ? esc(m.invoice.numbers.join('، ') || 'بدون رقم') + (Math.abs(m.invoice.diff) > PROC.MATCH_MARGIN
      ? ` · الفرق عن الأمر ${money(Math.abs(m.invoice.diff))} ر.س ${m.invoice.diff > 0 ? 'زيادة' : 'نقص'}` : ' · ضمن هامش ريال من الأمر')
    : 'غير مسجلة';
  const paySub = m.payment.state === 'none' ? '—'
    : `مدفوع ${money(m.payment.paid)} ر.س` + (m.payment.remaining > PROC.MATCH_MARGIN ? ` · المتبقي ${money(m.payment.remaining)} ر.س` : '');
  const mc = o.matchAtClose;
  return `<div class="dxbox nopr"><div class="dxhead"><div><b>المطابقة الثلاثية</b>
    <div class="dxsub">أمر الشراء والاستلام والفاتورة والسداد على مستوى المستند · فرق ريال أو أقل ضمن هامش التقريب</div></div>
    <b style="color:${MATCH_TONE[m.status]}">${esc(m.label)}</b></div>
   <div class="invk">
    ${cell('أمر الشراء', money(m.orderTotal) + ' ر.س', m.vat ? 'منها ضريبة ' + money(m.vat) + ' ر.س' : '')}
    ${cell('الاستلام', esc(m.receipt.label), m.receipt.date ? esc(m.receipt.date) : '')}
    ${cell('الفاتورة', m.invoice.count ? money(m.invoice.total) + ' ر.س' : '—', invSub)}
    ${cell('السداد', esc(m.payment.label), paySub)}
   </div>
   ${m.issues.map(i => `<div class="${i.severity === 'info' ? 'dxsub' : 'dxwarn'}"${i.severity === 'info' ? ' style="margin-top:6px"' : ''}>${esc(i.text)}</div>`).join('')}
   ${o.status === 'closed' && mc ? `<div class="dxsub" style="margin-top:8px">أُغلق الأمر ${mc.at ? esc(fmtDT(mc.at)) : ''} وحالة المطابقة عند الإغلاق: ${esc(mc.label || '')}${mc.override ? ' · أُغلق رغم تحذير المطابقة' : ''}${mc.reason ? ' · سبب التجاوز: ' + esc(mc.reason) : ''}</div>` : ''}
  </div>`;
}
function invSection(o) {
  if (!S.admin || o.status === 'cancelled') return '';
  const inv = o.inv || [], tI = invSum(o), tP = invSum(o, true), total = Number(o.total) || 0;
  const invDocs = docsOf('po', o).filter(d => /فاتورة|عرض سعر/.test(d.type));
  return `<div class="dxbox nopr"><div class="dxhead"><div><b>الفوترة والسداد</b><div class="dxsub">السداد عندكم على عرض السعر، فيتم تسجيل عرض السعر أو الفاتورة هنا اللي انصرف عليها المبلغ</div></div></div>
   <div class="invk"><div><span>ملتزم به (قيمة الأمر)</span><b>${money(total)}</b></div><div><span>مفوتر</span><b>${money(tI)}</b></div><div><span>مدفوع</span><b>${money(tP)}</b></div><div class="${total - tP > 0.5 ? 'due' : ''}"><span>المتبقي للسداد</span><b>${money(Math.max(0, total - tP))}</b></div></div>
   ${inv.length ? `<div class="tbl-wrap"><table class="dxt"><thead><tr><th>الرقم</th><th>التاريخ</th><th>المبلغ</th><th>المستند</th><th>السداد</th><th></th></tr></thead><tbody>${inv.map(x => {
      const d = x.docId && S.docs.find(y => y.id === x.docId);
      return `<tr><td>${esc(x.no || '—')}</td><td class="nw">${esc(x.date || '—')}</td><td class="nw">${money(x.amount)}</td><td>${d ? `<button class="sbtn sbtn-outline sm" data-dx="view" data-id="${esc(d.id)}">${esc(d.type)}</button>` : '—'}</td>
        <td class="nw">${x.paid ? `<span class="dxseen">✓ مدفوع ${esc(x.paidDate || '')}</span>` : `<button class="sbtn sbtn-ok sm" data-dx="inv-paid" data-id="${esc(o.id)}" data-i="${esc(x.id)}">تسجيل السداد</button>`}</td>
        <td><button class="sbtn sbtn-bad sm" data-dx="inv-del" data-id="${esc(o.id)}" data-i="${esc(x.id)}">حذف</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}
   <div class="invf"><div class="field"><label>رقم الفاتورة أو عرض السعر</label><input id="iv-no" value="${_ivPending && _ivPending.poId === o.id ? esc(_ivPending.no) : ''}"></div>
    <div class="field"><label>إرفاق وقراءة الرقم</label><button class="sbtn sbtn-outline" data-dx="inv-attach" data-id="${esc(o.id)}">إرفاق فاتورة PDF أو صورة</button></div><div class="field"><label>التاريخ</label><input id="iv-date" type="date" value="${today()}"></div>
    <div class="field"><label>المبلغ شامل الضريبة</label><input id="iv-amt" inputmode="decimal" value="${tI < total ? (total - tI).toFixed(2) : ''}"></div>
    <div class="field"><label>المستند المرفق</label><select id="iv-doc"><option value="">— بدون —</option>${invDocs.map(d => `<option value="${esc(d.id)}">${esc(d.type)} · ${esc(d.name)}</option>`).join('')}</select></div>
    <div class="field"><label>مدفوع؟</label><select id="iv-paid"><option value="0">لم يُدفع بعد</option><option value="1">مدفوع</option></select></div>
    <div class="field"><label>&nbsp;</label><button class="sbtn sbtn-purple" data-dx="inv-add" data-id="${esc(o.id)}">＋ تسجيل</button></div></div></div>`;
}
async function invSave(o, inv, a) {
  try {
    await S.db.doc('po/' + o.id).update({ inv, log: [...(o.log || []), { t: Date.now(), by: actor(), a }] });
    /* سداد الأمر المجمّع بالكامل يحدّث حالة سداد الأوامر الأصلية تلقائيًا:
       فاتورة مسددة بقيمة كل أمر أصلي، دون تغيير رقمه أو مرفقاته أو استلامه */
    if (o.isGroup && Array.isArray(o.groupedPoIds)) {
      const paid = inv.filter(x => x.paid).reduce((s, x) => s + (Number(x.amount) || 0), 0);
      if (paid >= (Number(o.total) || 0) - 0.5) {
        for (const id of o.groupedPoIds) {
          const orig = S.pos.find(x => x.id === id); if (!orig) continue;
          const oPaid = (orig.inv || []).filter(x => x.paid).reduce((s, x) => s + (Number(x.amount) || 0), 0);
          if (oPaid >= (Number(orig.total) || 0) - 0.5) continue;
          const entry = { id: 'grp' + Date.now().toString(36) + id.slice(-4), no: 'سداد التجميع ' + PROC.displayNo(o),
            date: today(), amount: Number(orig.total) || 0, docId: '', paid: true, paidDate: today(), at: Date.now(), by: acct(), viaGroup: o.id };
          await S.db.doc('po/' + id).update({ inv: [...(orig.inv || []), entry],
            log: [...(orig.log || []), { t: Date.now(), by: actor(), a: 'سُدد ضمن التجميع الشهري ' + PROC.displayNo(o) }] });
        }
      }
    }
    toast('انحفظ');
  }
  catch (e) { toast('تعذّر الحفظ: ' + (e && e.code || 'خطأ')); }
}

/* ---------- شاشة اعتماد أمر الشراء (تسليم الجهاز للمعتمد) ---------- */
let SG = null;
function renderSignDocs() {
  const box = document.getElementById('sg-docs'); if (!box || !SG) return;
  const ds = docsOf('po', SG);
  box.innerHTML = ds.length ? ds.map(d => `<div class="apd"><span><span class="dxtag">${esc(d.type)}</span> ${esc(d.name)}</span>
      <span class="row">${S.viewed.has(d.id) ? '<span class="dxseen">✓ تمت المعاينة</span>' : '<span class="dxsub">لم تُعاين</span>'}<button type="button" class="sbtn sbtn-outline sm" data-dx="view" data-id="${esc(d.id)}">معاينة</button></span></div>`).join('')
    + (PROC.hasQuoteExemption(SG) || ds.some(d => d.type === 'عرض سعر') ? '' : '<div class="dxwarn">ما فيه عرض سعر مرفق بهذا الأمر.</div>')
    : PROC.hasQuoteExemption(SG) ? '<div class="dxsub">لا توجد مستندات مرفقة.</div>'
        : '<div class="dxwarn">ما فيه مستندات مرفقة بهذا الأمر. يفضّل إرفاق عرض السعر قبل الاعتماد.</div>';
}
/* لوحة توقيع بسيطة مشتركة لشاشة توقيع مسؤول المشتريات */
function bindSignPad(cv, hint, clr) {
  const dpr = window.devicePixelRatio || 1; cv.width = cv.offsetWidth * dpr; cv.height = cv.offsetHeight * dpr;
  const ctx = cv.getContext('2d'); ctx.strokeStyle = '#2a1158'; ctx.lineWidth = 2.6 * dpr; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let drawing = false, lx = 0, ly = 0, inked = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { drawing = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke(); [lx, ly] = [x, y]; inked = true; hint.style.display = 'none'; });
  const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  clr.onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); inked = false; hint.style.display = ''; };
  return { inked: () => inked, img: () => cv.toDataURL('image/png') };
}
/* توقيع مسؤول المشتريات على أمر صادر دون توقيعه؛ يلزم قبل توقيع الاعتماد */
function openProcSign(o) {
  if (S.ro) { toast('التوقيع لمحرري المشتريات فقط'); return; }
  if (PROC.poSigned(o)) { toast('الأمر موقّع اعتمادًا أصلًا'); return; }
  closeSign();
  const cur = (o.sigs || [])[0] || {};
  const w = document.createElement('div'); w.id = 'signov'; w.className = 'signov';
  w.innerHTML = `<div class="signcard"><h2>توقيع مسؤول المشتريات — أمر الشراء ${esc(PROC.displayNo(o))}</h2>
   <div class="signsum"><div><span>المورد</span><b>${esc(o.vendorName)}</b></div><div><span>الإجمالي شامل الضريبة</span><b>${money(o.total)} ر.س</b></div></div>
   <label class="signlbl">اسم مسؤول المشتريات</label><input id="ps-name" class="signname" placeholder="الاسم الكامل" autocomplete="off" value="${esc(cur.name || o.buyer || '')}">
   <label class="signlbl">التوقيع بالإصبع أو القلم أو الماوس</label>
   <div class="signpad"><canvas id="ps-cv"></canvas><span class="sig-hint" id="ps-hint">التوقيع هنا</span><button type="button" class="sig-clear" id="ps-clr">مسح</button></div>
   <div class="signact"><button class="sbtn sbtn-purple" id="ps-ok">حفظ التوقيع</button><button class="sbtn sbtn-outline" id="ps-x">إلغاء</button></div></div>`;
  document.body.appendChild(w);
  const pad = bindSignPad(document.getElementById('ps-cv'), document.getElementById('ps-hint'), document.getElementById('ps-clr'));
  document.getElementById('ps-x').onclick = closeSign;
  document.getElementById('ps-ok').onclick = async () => {
    const name = document.getElementById('ps-name').value.trim();
    if (!name) { toast('إدخال اسم مسؤول المشتريات'); document.getElementById('ps-name').focus(); return; }
    if (!pad.inked()) { toast('التوقيع في المربع أولًا'); return; }
    const btn = document.getElementById('ps-ok'); btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    const now = Date.now();
    const sigs = [...(o.sigs || [{ name: '', date: '', img: '' }, { name: '', date: '', img: '' }])];
    sigs[0] = { name, date: today(), img: pad.img(), at: now };
    try {
      await S.db.doc('po/' + o.id).update({ sigs, procSignedAt: now, procSignedBy: name, procSignedAcct: acct(),
        log: [...(o.log || []), { t: now, by: actor(), a: 'وقّع مسؤول المشتريات على أمر الشراء' }] });
      closeSign(); toast('انحفظ توقيع مسؤول المشتريات');
    } catch (e) { btn.disabled = false; btn.textContent = 'حفظ التوقيع'; toast('تعذّر الحفظ: ' + (e && e.code || 'خطأ')); }
  };
  setTimeout(() => document.getElementById('ps-name').focus(), 50);
}
function openSign(o) {
  if (S.ro) { toast('التوقيع لمحرري المشتريات فقط'); return; }
  if (!PROC.poProcSigned(o)) { toast('يلزم توقيع مسؤول المشتريات قبل توقيع الاعتماد'); return; }
  closeSign(); SG = o;
  const w = document.createElement('div'); w.id = 'signov'; w.className = 'signov';
  w.innerHTML = `<div class="signcard wide"><h2>اعتماد أمر الشراء ${esc(PROC.displayNo(o))}</h2>
   <div class="apg"><div>
     <div class="signsum"><div><span>المورد</span><b>${esc(o.vendorName)}</b></div><div><span>الإدارة الطالبة</span><b>${esc(o.dept || '—')}</b></div><div><span>رقم عرض السعر</span><b>${esc(o.quote || '—')}</b></div><div><span>الاستلام المطلوب</span><b>${esc(fmtDate(o.delivery))}</b></div></div>
     <div class="tbl-wrap"><table class="apt"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${o.items.map(i => `<tr><td>${esc(i.desc)}</td><td>${esc(i.qty)} ${esc(i.unit || '')}</td><td class="n">${money(i.price)}</td><td class="n">${money(i.qty * i.price)}</td></tr>`).join('')}
      ${o.discAmt ? `<tr class="s"><td colspan="3">الخصم ${esc(o.discountPct)}%</td><td class="n">− ${money(o.discAmt)}</td></tr>` : ''}
      <tr class="s"><td colspan="3">قبل الضريبة</td><td class="n">${money(o.afterDisc != null ? o.afterDisc : o.sub)}</td></tr><tr class="s"><td colspan="3">ضريبة القيمة المضافة</td><td class="n">${money(o.vat)}</td></tr>
      <tr class="g"><td colspan="3">الإجمالي شامل الضريبة</td><td class="n">${money(o.total)} ر.س</td></tr></tbody></table></div>
   </div><div><div class="aph">${PROC.hasQuoteExemption(o) ? 'شراء مباشر · ' + esc(o.quoteExemption.reason) : 'المستندات — معاينة عرض السعر قبل التوقيع'}</div><div id="sg-docs"></div></div></div>
   <label class="ack"><input type="checkbox" id="sg-ack"> اطّلعت على تفاصيل أمر الشراء ${PROC.hasQuoteExemption(o) ? 'وإعفاء الشراء المباشر' : 'وعرض السعر'} والمستندات المرفقة، وأعتمد الأمر بناءً عليها.</label>
   <label class="signlbl">اسم المعتمد</label><input id="sg-name" class="signname" placeholder="الاسم الكامل" autocomplete="off" value="${esc(((o.sigs || [])[1] || {}).name || '')}">
   <label class="signlbl">التوقيع بالإصبع أو القلم أو الماوس</label>
   <div class="signpad"><canvas id="sg-cv"></canvas><span class="sig-hint" id="sg-hint">التوقيع هنا</span><button type="button" class="sig-clear" id="sg-clr">مسح</button></div>
   <p class="signnote">بعد التوقيع يُقفل الأمر والمستندات المعروضة أعلاه، فلا تُعدّل ولا تُستبدل، ويُسجّل وقت الاعتماد والحساب المستخدم في سجل الأمر.</p>
   <div class="signact"><button class="sbtn sbtn-purple" id="sg-ok">اعتماد وتوقيع</button><button class="sbtn sbtn-outline" id="sg-x">إلغاء</button></div></div>`;
  document.body.appendChild(w); renderSignDocs();
  const cv = document.getElementById('sg-cv'), hint = document.getElementById('sg-hint');
  const dpr = window.devicePixelRatio || 1; cv.width = cv.offsetWidth * dpr; cv.height = cv.offsetHeight * dpr;
  const ctx = cv.getContext('2d'); ctx.strokeStyle = '#2a1158'; ctx.lineWidth = 2.6 * dpr; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let drawing = false, lx = 0, ly = 0, inked = false;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.addEventListener('pointerdown', e => { drawing = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(x, y); ctx.stroke(); [lx, ly] = [x, y]; inked = true; hint.style.display = 'none'; });
  const end = () => { drawing = false; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  document.getElementById('sg-clr').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); inked = false; hint.style.display = ''; };
  document.getElementById('sg-x').onclick = closeSign;
  document.getElementById('sg-ok').onclick = async () => {
    if (!PROC.poProcSigned(o)) { toast('يلزم توقيع مسؤول المشتريات قبل توقيع الاعتماد'); return; }
    const ds = docsOf('po', o), quotes = ds.filter(d => d.type === 'عرض سعر');
    if (quotes.length && !quotes.some(d => S.viewed.has(d.id))) { toast('معاينة عرض السعر قبل التوقيع'); return; }
    if (!document.getElementById('sg-ack').checked) { toast('تأكيد الاطلاع على المستندات قبل الاعتماد'); return; }
    const name = document.getElementById('sg-name').value.trim();
    if (!name) { toast('إدخال اسم المعتمد'); document.getElementById('sg-name').focus(); return; }
    if (!inked) { toast('التوقيع في المربع أولًا'); return; }
    const btn = document.getElementById('sg-ok'); btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    const now = Date.now(), img = cv.toDataURL('image/png'), viewed = ds.filter(d => S.viewed.has(d.id)).map(d => d.id);
    const sigs = [...(o.sigs || [{ name: '', date: '', img: '' }, { name: '', date: '', img: '' }])]; sigs[1] = { name, date: today(), img, at: now };
    try {
      await S.db.doc('po/' + o.id).update({ sigs, signedAt: now, signedBy: name, signedAcct: acct(), ack: { at: now, viewed, docs: ds.map(d => d.id) },
        log: [...(o.log || []), { t: now, by: `${name} · الحساب ${acct()}`, a: `اعتمد ووقّع أمر الشراء إلكترونياً بعد الاطلاع (${viewed.length} من ${ds.length} مستند تمت معاينتها)` }] });
      const open = ds.filter(d => !d.locked);
      if (open.length) { const bt = S.db.batch(); open.forEach(d => bt.update(S.db.collection('docs').doc(d.id), { locked: true, lockedAt: now, lockedBy: name })); await bt.commit(); }
      closeSign(); toast('تم الاعتماد وقُفل الأمر ومستنداته');
    } catch (e) { btn.disabled = false; btn.textContent = 'اعتماد وتوقيع'; toast('تعذّر الحفظ: ' + (e && e.code || 'خطأ')); }
  };
  setTimeout(() => document.getElementById('sg-name').focus(), 50);
}

/* ---------- الأزرار (تفويض واحد لكل الصفحة) ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-dx]'); if (!b) return;
  const a = b.dataset.dx;
  if (a === 'up') { const t = (document.getElementById('dx-type') || {}).value || 'مستند داعم'; await dxUpload(b.dataset.k, b.dataset.id, t); }
  else if (a === 'view') dxView(b.dataset.id);
  else if (a === 'rep') { const d = S.docs.find(x => x.id === b.dataset.id); if (d) await dxUpload(b.dataset.k, b.dataset.x, d.type, d); }
  else if (a === 'del') { const d = S.docs.find(x => x.id === b.dataset.id); if (d) await dxDelete(d); }
  else if (a.startsWith('inv-')) {
    const o = S.pos.find(x => x.id === b.dataset.id); if (!o) return;
    const inv = [...(o.inv || [])];
    if (a === 'inv-attach') { await dxUpload('po', o.id, 'فاتورة'); return; }
    if (a === 'inv-add') {
      const no = document.getElementById('iv-no').value.trim(), amount = Number(String(document.getElementById('iv-amt').value).replace(/[,،\s]/g, '')) || 0;
      if (!no || !amount) { toast('إدخال الرقم والمبلغ'); return; }
      const paid = document.getElementById('iv-paid').value === '1';
      _ivPending = null;
      inv.push({ id: 'i' + Date.now().toString(36), no, date: document.getElementById('iv-date').value, amount, docId: document.getElementById('iv-doc').value, paid, paidDate: paid ? today() : '', at: Date.now(), by: acct() });
      await invSave(o, inv, `سجّل ${no} بمبلغ ${money(amount)}${paid ? ' (مدفوع)' : ''}`);
    } else if (a === 'inv-paid') {
      const i = inv.findIndex(x => x.id === b.dataset.i); if (i < 0) return;
      inv[i] = { ...inv[i], paid: true, paidDate: today() }; await invSave(o, inv, `سجّل سداد ${inv[i].no}`);
    } else if (a === 'inv-del') {
      const x = inv.find(y => y.id === b.dataset.i); if (!x || !(await askYes(`حذف ${x.no} من الفوترة؟`))) return;
      await invSave(o, inv.filter(y => y.id !== x.id), `حذف ${x.no} من الفوترة`);
    }
  }
});

function quoteExemptionPanel(order) {
  if (order.status === 'cancelled' || order.isGroup) return '';
  const exempt = PROC.hasQuoteExemption(order);
  const canEdit = S.admin && !S.ro;
  if (!exempt && (!canEdit || String(order.quote || '').trim())) return '';
  const current = order.quoteExemption;
  const label = exempt ? 'إلغاء الإعفاء' : 'توثيق إعفاء الشراء المباشر';
  return `<div class="dxsub" style="margin:10px 0">
    ${exempt ? `<p><b>شراء مباشر معفى من عرض السعر</b> · ${esc(current.reason)}<br>${esc(current.by)} · ${esc(PROC.dateKey(current.at))}</p>` : ''}
    ${canEdit ? `<details><summary style="cursor:pointer">${label}</summary>
      <form id="quote-exemption-form" style="margin-top:8px">
        <label for="quote-reason">${exempt ? 'سبب إلغاء الإعفاء' : 'سبب الإعفاء حسب سياسة المشتريات أو مرجع الموافقة'}</label>
        <textarea required maxlength="500" id="quote-reason" rows="2" style="width:100%"></textarea>
        <button type="submit" class="sbtn sbtn-purple sm">${exempt ? 'تأكيد الإلغاء' : 'حفظ الإعفاء'}</button>
      </form></details>` : ''}
  </div>`;
}

function bindQuoteExemption(order) {
  const form = document.getElementById('quote-exemption-form');
  if (!form || !S.admin || S.ro) return;
  form.onsubmit = async event => {
    event.preventDefault();
    const reason = form.querySelector('textarea').value.trim();
    if (!reason || reason.length > 500) return toast('أدخل السبب في حدود 500 حرف');
    const button = form.querySelector('button');
    button.disabled = true;
    const revoke = PROC.hasQuoteExemption(order);
    const ref = S.db.doc('po/' + order.id);
    try {
      await S.db.runTransaction(async tx => {
        const snap = await tx.get(ref);
        const latest = snap.data();
        if (!latest || latest.status === 'cancelled' || latest.isGroup ||
            latest.quoteExemption?.at !== order.quoteExemption?.at ||
            PROC.hasQuoteExemption(latest) !== revoke ||
            (!revoke && String(latest.quote || '').trim())) {
          throw new Error('order-changed');
        }
        const now = Date.now();
        const action = revoke ? 'ألغى إعفاء عرض السعر' : 'وثّق إعفاء شراء مباشر من عرض السعر';
        const exemption = revoke ? null : { type: 'direct', reason, at: now, by: S.email };
        tx.update(ref, {
          quoteExemption: exemption,
          log: [...(latest.log || []), { t: now, by: actor(), a: action + ' · ' + reason }]
        });
      });
      toast(revoke ? 'أُلغي الإعفاء' : 'تم توثيق الإعفاء');
    } catch (error) {
      toast(error.message === 'order-changed' ? 'تغيّرت بيانات الأمر. افتحه مجددًا' : 'تعذّر حفظ الإجراء. تحقّق من صلاحية المشتريات والاتصال');
    } finally {
      button.disabled = false;
    }
  };
}