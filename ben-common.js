/* =====================================================================
   مزايا الموظفين — أدوات مشتركة بين لوحة القسم وصفحات الموظفين
   (أسئلة تقييم التدريب، أنواع الطلبات، لوحة التوقيع، روابط الصفحات)
   ===================================================================== */
(function () {
  'use strict';
  const QS = [
    { k: 'c1', ar: 'تغطية موضوعات التدريب بالتفصيل الكافي', en: 'Topics covered in sufficient detail' },
    { k: 'c2', ar: 'مناسبة المحتوى للاحتياجات', en: 'Content suited to requirements' },
    { k: 'c3', ar: 'سهولة فهم البرنامج', en: 'Ease of understanding' },
    { k: 'c4', ar: 'ترشيح البرنامج للآخرين', en: 'Would recommend to others' },
    { k: 't1', ar: 'استعداد المدرب للبرنامج', en: 'Trainer was prepared' },
    { k: 't2', ar: 'جودة تقديم البرنامج', en: 'Training well conducted' },
    { k: 't3', ar: 'مستوى إيصال المعلومات', en: 'Pacing of information' },
    { k: 't4', ar: 'فعالية المدرب في تقديم المادة', en: 'Effective delivery of materials' }
  ];
  const LEVELS = ['ضعيف', 'متوسط', 'جيد', 'جيد جدًا', 'ممتاز'];
  const TRIVIAL = /^(لا\s*شي[ءئ]?|لايوجد|لا يوجد|لا|no|none|n\/a|na|-|—|\.|كل شي كان ممتاز)$/i;

  /* استبيان الرضا عن تجربة الانضمام (نفس أسئلة نموذج Microsoft Forms) */
  const OQ = [
    { k: 'o1', ar: 'قبل المباشرة: هل كانت المعلومات المقدمة لك واضحة وكافية، بما في ذلك المسمى الوظيفي والمهام والمسؤوليات وإجراءات الانضمام؟', s: 'وضوح المعلومات قبل المباشرة' },
    { k: 'o2', ar: 'عند مباشرتك للعمل، هل كان مكتبك ومستلزمات العمل جاهزة؟', s: 'جاهزية المكتب والمستلزمات' },
    { k: 'o3', ar: 'هل تم تفعيل الأنظمة والصلاحيات اللازمة لأداء عملك؟', s: 'تفعيل الأنظمة والصلاحيات' },
    { k: 'o4', ar: 'هل تم تعريفك بفريق العمل والإدارات ذات العلاقة؟', s: 'التعريف بالفريق والإدارات' },
    { k: 'o5', ar: 'هل تم توضيح مهامك ومسؤولياتك الوظيفية؟', s: 'توضيح المهام والمسؤوليات' },
    { k: 'o6', ar: 'هل تم تعريفك بسياسات وإجراءات الشركة؟', s: 'التعريف بالسياسات والإجراءات' },
    { k: 'o7', ar: 'هل تلقيت الدعم الكافي من مديرك وفريقك خلال فترة الانضمام؟', s: 'دعم المدير والفريق' },
    { k: 'o8', ar: 'هل تم تعريفك بالمزايا التي تقدمها الشركة، مثل التدريب وبرامج الادخار؟', s: 'التعريف بمزايا الشركة' },
    { k: 'o9', ar: 'هل لديك معرفة بأهداف الشركة الاستراتيجية ورؤيتها؟', s: 'معرفة أهداف الشركة ورؤيتها' },
    { k: 'o10', ar: 'هل لديك معرفة بمسارك المهني وسبل التطور الداخلي؟', s: 'المسار المهني والتطور' }
  ];
  const OA = [['y', 'نعم بشكل كامل'], ['p', 'إلى حد ما'], ['n', 'لا']];
  const OSAT = ['غير راضي تماما', 'غير راضي', 'محايد', 'راضي', 'راضي تماما'];   // 1 ← 5
  const OCOMMENT = 'ما أكثر شيء أعجبك في تجربة انضمامك للشركة؟ أو اقتراح يساعدنا نحسّن تجربة الانضمام';

  const REQ_TYPES = ['استئذان أثناء الدوام', 'تصحيح بصمة حضور', 'تصحيح بصمة انصراف'];
  const RQ_ST = { manager: 'بانتظار المدير المباشر', hr: 'بانتظار الموارد البشرية', ceo: 'بانتظار الرئيس التنفيذي', done: 'معتمد', rejected: 'مرفوض' };
  const isLeave = t => t === REQ_TYPES[0];

  /* معرّف عشوائي يصعب تخمينه (للروابط) */
  const rid = (n = 20) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); };
  const base = () => location.href.split('#')[0].replace(/[^/]*$/, '');
  const links = {
    evalForm: token => base() + 'training-eval.html#t=' + token,
    onbForm: token => base() + 'onboarding-eval.html#t=' + token,
    reqForm: () => base() + 'hr-request.html',
    req: id => base() + 'hr-request.html#r=' + id,
    mgr: id => base() + 'hr-request.html#r=' + id + '&s=m',
    ceo: id => base() + 'hr-request.html#r=' + id + '&s=c'
  };
  /* إيميل جاهز: يفتح برنامج البريد، ولو طال الرابط عن حد المتصفحات ينسخ الإيميلات */
  function mail({ to = '', bcc = [], subject = '', body = '' }) {
    const q = [];
    if (bcc.length) q.push('bcc=' + encodeURIComponent(bcc.join(',')));
    q.push('subject=' + encodeURIComponent(subject), 'body=' + encodeURIComponent(body));
    let href = 'mailto:' + encodeURIComponent(to) + '?' + q.join('&');
    let copied = false;
    if (href.length > 1900 && bcc.length) {
      try { navigator.clipboard.writeText(bcc.join('; ')); copied = true; } catch (e) {}
      href = 'mailto:' + encodeURIComponent(to) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
    location.href = href;
    return copied;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); return ok;
    }
  }

  /* لوحة توقيع بالإصبع أو الفأرة */
  function sigPad(canvas) {
    const ctx = canvas.getContext('2d');
    let drawing = false, empty = true, last = null;
    const size = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      const img = empty ? null : canvas.toDataURL();
      canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1D1733';
      if (img) { const i = new Image(); i.onload = () => ctx.drawImage(i, 0, 0, r.width, r.height); i.src = img; }
    };
    const pt = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { drawing = true; last = pt(e); try { canvas.setPointerCapture(e.pointerId); } catch (x) {} ctx.beginPath(); ctx.arc(last[0], last[1], 1, 0, 7); ctx.fillStyle = '#1D1733'; ctx.fill(); empty = false; canvas.dispatchEvent(new Event('sigchange')); });
    canvas.addEventListener('pointermove', e => { if (!drawing) return; const p = pt(e); ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); last = p; });
    const end = () => { drawing = false; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', end);
    let ro = null;
    try { ro = new ResizeObserver(size); ro.observe(canvas); } catch (e) {}
    size();
    return {
      isEmpty: () => empty,
      clear() { ctx.clearRect(0, 0, canvas.width, canvas.height); empty = true; canvas.dispatchEvent(new Event('sigchange')); },
      /* صورة مصغّرة بعرض 500 بكسل كحد أقصى عشان يبقى السجل صغير */
      data() {
        if (empty) return '';
        const r = canvas.getBoundingClientRect(), w = Math.min(500, Math.round(r.width)), h = Math.round(w * r.height / r.width);
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0, w, h);
        return c.toDataURL('image/png');
      },
      stop() { if (ro) ro.disconnect(); }
    };
  }

  /* صفحات الموظفين: تشغيل Firebase بدخول مجهول (نفس طريقة طلب الشراء) */
  async function boot() {
    if (!window.firebase || !window.FIREBASE_CONFIG) throw new Error('config');
    if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    const auth = firebase.auth(), db = firebase.firestore();
    await new Promise((res, rej) => {
      const off = auth.onAuthStateChanged(u => { if (u) { off && off(); res(u); } else auth.signInAnonymously().catch(rej); });
    });
    return db;
  }
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const dateAr = d => { if (!d) return '—'; const [y, m, dd] = String(d).slice(0, 10).split('-'); return `${+dd} ${MONTHS[+m - 1] || ''} ${y}`; };
  const timeAr = t => { if (!t) return '—'; const [h, m] = String(t).split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`; };
  const stampAr = ms => { try { return new Date(ms).toLocaleString('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  const localDate = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  /* المدة بين وقتين: «ساعتان و15 دقيقة» */
  function duration(from, to) {
    if (!from || !to) return '';
    const [a, b] = [from, to].map(t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; });
    const d = b - a; if (d <= 0) return '';
    const h = Math.floor(d / 60), m = d % 60;
    const hs = h === 0 ? '' : h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : h <= 10 ? h + ' ساعات' : h + ' ساعة';
    const ms = m === 0 ? '' : m + ' دقيقة';
    return [hs, ms].filter(Boolean).join(' و');
  }

  window.BC = { OQ, OA, OSAT, OCOMMENT, QS, LEVELS, TRIVIAL, REQ_TYPES, RQ_ST, isLeave, rid, links, mail, copy, sigPad, boot, esc, dateAr, timeAr, stampAr, localDate, duration };
})();
