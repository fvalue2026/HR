/* =====================================================================
   حركة الصفحات في مدار قيمة (مستوحاة من فيديو الداشبورد المرجعي):
   - لما تنفتح صفحة: البطاقات تطلع وحدة ورا الثانية من ضباب خفيف لوضوح مع صعود بسيط.
   - الأرقام تعد من الصفر لقيمتها.
   - الأشرطة والدوائر والخطوط ترسم نفسها.
   الحركة فقط: ما تغيّر التصميم ولا البيانات. تحترم «تقليل الحركة» في الجهاز.
   للإيقاف: حذف سطر vc-motion.js و vc-motion.css من dashboard.html.
   ===================================================================== */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const BLOCKS = '.page-head,.hero,.wl,.card,.kpi,.stat,.pc-hero,.pc-card,.pc-kpi,.pf-card,.pf-kpi,.dc-card,.banner,.pc-t5,.pc-row,.pf-row';
  const NUMS = '.kpi .v,.stat .val,.pc-ring3d .val,.pc-center b,.pc-donut .val b,.pc-stage .s,.pc-t5 .a,.pc-chip,.pf-kpi .v,.pf-steps b';
  let until = 0, t0 = 0;
  const arm = () => { until = Date.now() + 1600; t0 = 0; };

  // البطاقات: تطلع بالتتابع
  function reveal(root, el0) {
    const all = [...root.querySelectorAll(BLOCKS)];
    const top = all.filter(el => !all.some(p => p !== el && p.contains(el) && !p.matches('.pc-card,.card')) );
    let i = 0;
    top.forEach(el => {
      if (el.offsetParent === null) return;
      const r = el.getBoundingClientRect(); if (r.top > innerHeight * 1.6) return; // اللي تحت الشاشة بعيد ما يتأخر
      el.style.setProperty('--vm-d', (Math.min(i++, 14) * 55 - el0) + 'ms'); // لو الصفحة انرسمت من جديد نكمل من نفس النقطة
      el.classList.remove('vm-in'); void el.offsetWidth; el.classList.add('vm-in');
      el.addEventListener('animationend', e => { if (e.target === el) el.classList.remove('vm-in'); }, { once: true });
    });
  }
  // الأرقام: عدّ من الصفر
  const fmtLike = (tpl, v) => {
    const dec = (tpl.split('.')[1] || '').replace(/\D.*$/, '').length;
    const s = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return tpl.includes(',') || v >= 1000 ? s : s.replace(/,/g, '');
  };
  function countUp(root, el0) {
    root.querySelectorAll(NUMS).forEach(el => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node; while ((node = walker.nextNode())) {
        const m = node.nodeValue.match(/-?\d[\d,]*(\.\d+)?/); if (!m) continue;
        const target = parseFloat(m[0].replace(/,/g, '')); if (!isFinite(target) || target === 0) continue;
        const pre = node.nodeValue.slice(0, m.index), post = node.nodeValue.slice(m.index + m[0].length), tpl = m[0].replace(/^-/, ''), n = node;
        const start = performance.now() - el0, dur = 900 + Math.min(500, Math.abs(target) / 50);
        // النسبة محصورة بين 0 و1 دائمًا: لا قيمة سالبة مؤقتة ولا تجاوز للهدف،
        // والعدّ من الصفر باتجاه الهدف، فيصل للقيمة النهائية الصحيحة بإشارتها.
        const step = t => { const k = Math.max(0, Math.min(1, (t - start) / dur)), e = 1 - Math.pow(1 - k, 3);
          const v = k < 1 ? target * e : target;
          n.nodeValue = pre + (k >= 1 && v < 0 ? '-' : '') + fmtLike(tpl, Math.abs(v)) + post; if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step); break;
      }
    });
  }
  // الرسوم: ترقيم الشرائح والنقاط عشان تطلع بالتتابع
  function charts(root) {
    root.querySelectorAll('.pc-wheel .wd,.pc-wheel .cap,.pc-wheel .wd0').forEach((p, i) => p.style.setProperty('--vm-i', i));
    root.querySelectorAll('.pc-pulse .ln').forEach(l => { try { const L = l.getTotalLength(); l.style.setProperty('--vm-len', L); } catch (e) {} });
    root.querySelectorAll('.ph-sat').forEach((p, i) => p.style.setProperty('--vm-i', i));
    root.querySelectorAll('.pc-stage,.pc-bub,.pct-ev,.pc-tl .pct-ev,.mbars div').forEach((p, i) => p.style.setProperty('--vm-i', i));
  }
  /* الرئيسية فقط (GSAP): البطاقات تظهر بتتابع خفيف مرة واحدة لكل دخول، والأرقام تعد بسرعة لقيمتها.
     تحديث البيانات أثناء الحركة له الأولوية (الكتابة تتوقف لو النص تغيّر أو انشال)، والطباعة تكمّل الحركة فورًا.
     لو GSAP ما تحمّلت ترجع الحركة القديمة، ومع «تقليل الحركة» ما فيه حركة. */
  let homePlayed = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let intro;
  function finishIntro() {
    if (intro) intro.progress(1).kill();
    intro = null;
  }
  window.addEventListener('beforeprint', finishIntro);
  window.addEventListener('hashchange', () => {
    finishIntro();
    homePlayed = false;
  }, true);
  reduced.addEventListener?.('change', finishIntro);

  function homeMotion(root) {
    finishIntro();
    if (homePlayed || reduced.matches || !window.gsap) return;
    const cards = [...root.querySelectorAll('.home-sum .stat')];
    if (!cards.length) return;
    homePlayed = true;
    const tl = intro = window.gsap.timeline({ defaults: { ease: 'power2.out' } });
    tl.from(cards, { y: 6, opacity: 0.2, duration: 0.25, stagger: 0.035, clearProps: 'opacity,transform' }, 0);
    cards.forEach((card, i) => {
      const el = card.querySelector('.val');
      if (!el) return;
      const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
      if (!node) return;
      const original = node.data;
      const match = original.match(/^\s*(-?)([\d,]+)(?:\.(\d{1,2}))?\s*$/);
      if (!match) return;
      const digits = (match[3] || '').length;
      const end = Number(original.trim().replaceAll(',', ''));
      if (!Number.isFinite(end) || !end) return;
      const fmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: original.includes(',') });
      const state = { v: 0 };
      let previous = original;
      function write(value) {
        if (!node.isConnected || node.data !== previous) return;
        node.data = previous = value;
      }
      write('0');
      tl.to(state, { v: end, duration: 0.4,
        onUpdate() {
          const magnitude = Math.min(Math.abs(end), Math.abs(state.v));
          const n = Number(magnitude.toFixed(digits));
          write(fmt.format(n && end < 0 ? -n : n));
        },
        onComplete() { write(original); }
      }, i * 0.035);
    });
    const chart = root.querySelector('#homeChart');
    if (chart) tl.from(chart, { opacity: 0.3, y: 4, duration: 0.32, clearProps: 'opacity,transform' }, 0.08);
  }
  function play() {
    const m = document.getElementById('main'); if (!m) return;
    if (m.querySelector('.home-sum')) {
      if (window.gsap || reduced.matches) { homeMotion(m); return; }
    }
    // The short page fade is enough on procurement pages; show final values immediately.
    if (['#proc','#kpi','#vend','#prices'].includes(location.hash)) {
      document.documentElement.classList.remove('vm-play');
      return;
    }
    const now = Date.now(); if (!t0) t0 = now; const el0 = now - t0;
    reveal(m, el0); if (el0 < 1100) countUp(m, el0); charts(m);
    if (el0 < 60) { document.documentElement.classList.remove('vm-play'); void m.offsetWidth; }
    document.documentElement.classList.add('vm-play');
    clearTimeout(play.t); play.t = setTimeout(() => document.documentElement.classList.remove('vm-play'), 2600);
  }
  // نشغّل الحركة لما تتغير الصفحة (وأول دخول)، مو مع كل تحديث للبيانات
  window.addEventListener('hashchange', arm, true); // قبل رسم الصفحة الجديدة
  arm();
  const start = () => {
    const m = document.getElementById('main');
    if (!m) return setTimeout(start, 200);
    new MutationObserver(() => { if (Date.now() <= until) play(); })
      .observe(m, { childList: true });
    if (m.children.length) play();
  };
  start();
})();
