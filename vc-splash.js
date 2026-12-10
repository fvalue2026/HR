/* شاشة فتح مدار قيمة: علامة V البنفسجية الشفافة (logo-v.svg) تلف مرة واحدة ثم تتلاشى.
   لا تحبس المستخدم: حد أقصى قصير حتى لو تأخر Firebase، وتُزال من DOM بعد التلاشي. */
(function () {
  var script = document.currentScript;
  var mode = script && script.dataset ? script.dataset.mode : 'full';
  if (mode === 'auto') mode = /#(requests|orders)/.test(location.hash) ? 'full' : 'light';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var minMs = reduced ? 80 : (mode === 'light' ? 420 : 650);
  var maxMs = reduced ? 220 : (mode === 'light' ? 800 : 1200);
  var started = Date.now(), done = false, overlay = null;

  function build() {
    if (!document.body || overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'vc-splash vc-splash-' + mode;
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-label', 'جارٍ فتح مدار قيمة');
    overlay.innerHTML = '<div class="vc-splash-card"><div class="vc-splash-mark" aria-hidden="true">' +
      '<span class="vc-splash-ring"></span><span class="vc-splash-v"><img src="logo-v.svg?v=1" alt=""></span></div>' +
      '<div class="vc-splash-name">مدار قيمة</div><div class="vc-splash-sub">قيمة المالية · الموارد البشرية</div></div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(function () { if (overlay) overlay.classList.add('on'); });
  }
  function finish() {
    if (done) return;
    var wait = Math.max(0, minMs - (Date.now() - started));
    setTimeout(function () {
      if (done) return; done = true;
      if (!overlay) return;
      overlay.classList.add('out');
      document.body.classList.add('vc-ready');
      setTimeout(function () { if (overlay) overlay.remove(); overlay = null; }, reduced ? 40 : 300);
    }, wait);
  }
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build, { once: true });
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish, { once: true });
  window.addEventListener('error', function () { setTimeout(finish, 0); }, { once: true });
  setTimeout(finish, maxMs);
})();
