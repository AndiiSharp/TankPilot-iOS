// Nur fuer den Simulator (ci/sim.sh): Selbsttest und automatischer Rundgang fuer das Vorschauvideo. Nie im Store-Build.
(function () {
  const D = window.DEMO, q = new URLSearchParams({ noonb: '1', lang: D.lang, ...(D.query || {}) }); window.__demo = true;
  history.replaceState(null, '', '?' + q);
  const errs = (D.errs = []); addEventListener('error', (e) => errs.push(String(e.message))); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason?.message || e.reason)));
  const wait = (D.wait = (ms) => new Promise((r) => setTimeout(r, ms)));
  D.until = async (f, ms = 20000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('Zeit abgelaufen: ' + f); await wait(100); } };
  D.report = async (r) => { r.errors = errs; r.ok = r.ok && !errs.length; if (window.Capacitor?.isNativePlatform?.()) await Capacitor.nativePromise('Filesystem', 'writeFile', { path: 'selftest.json', data: JSON.stringify(r), directory: 'DOCUMENTS', encoding: 'utf8' }); window.__report = r; };
  // Farbtafeln markieren Anfang und Ende der Aufnahme, danach wird exakt darauf zugeschnitten
  D.mark = async (on, col) => { let m = document.getElementById('mark'); if (on) { m = document.createElement('div'); m.id = 'mark'; m.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${col}`; document.body.append(m); } else m?.remove(); };
  const fg = document.createElement('div'); fg.style.cssText = 'position:fixed;left:50%;top:115%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:rgba(140,140,150,.42);border:2px solid rgba(255,255,255,.85);box-shadow:0 2px 10px rgba(0,0,0,.35);z-index:2147483000;pointer-events:none;transition:left .42s ease,top .42s ease,transform .12s';
  D.tap = async (sel, after = 700) => {
    fg.isConnected || document.body.append(fg); const el = typeof sel === 'string' ? document.querySelector(sel) : sel(); if (!el) { errs.push('nicht gefunden: ' + sel); return; }
    const r = el.getBoundingClientRect(); fg.style.left = r.left + r.width / 2 + 'px'; fg.style.top = r.top + r.height / 2 + 'px'; await wait(460); fg.style.transform = 'scale(.78)'; await wait(110); fg.style.transform = ''; el.click ? el.click() : el.dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(after);
  };
  D.park = () => { fg.style.top = '115%'; };
  D.text = (t, root = document) => [...root.querySelectorAll('button,a,label')].filter((b) => b.getClientRects().length && b.innerText.trim().toLowerCase().includes(t.toLowerCase())).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  D.scroll = async (dy, ms = 900) => { const s = document.querySelector('.scroll'), y0 = s.scrollTop, t0 = performance.now(); await new Promise((res) => { const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; s.scrollTop = y0 + dy * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }); await wait(250); };
  D.go = (self, video, prep) => addEventListener('load', async () => {
    try {
      await D.until(D.ready); await prep?.();
      if (D.mode === 'selftest') { await D.report(await self()); return; }
      if (D.mode === 'video') { await D.mark(true, '#ff00ff'); await wait(2500); D.mark(false); await video(); D.park(); await D.mark(true, '#00ff00'); D.done = true; }
    } catch (e) { errs.push(`${e?.message || e} ${e?.stack || ''}`); await D.report({ ok: false }); }
  });
})();
// TankPilot: Beispieldaten, Selbsttest der nativen Teile und Rundgang.
(function () {
  const Real = Date, shift = new Real(2026, 9, 14, 17, 41).getTime() - Real.now();
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
  const D = window.DEMO, wait = D.wait; D.ready = () => window.__gp && document.getElementById('app').children.length;
  D.seed = () => { const G = __gp; localStorage.clear(); G.state = G.exampleState({ ...G.state.settings, darkMode: false, theme: 'tacho', remind: false, pinHash: null }); G.go(0, 'chart', 0); };
  const LINES = ['JET Tankstelle', '14.10.2026', 'Super E10', '38,50 l x 1,699 EUR/l', 'Summe 65,41 EUR'];
  const draw = () => { const c = document.createElement('canvas'); c.width = 900; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 720); x.fillStyle = '#111'; x.font = '58px Helvetica, sans-serif'; LINES.forEach((l, i) => x.fillText(l, 60, 120 + i * 120)); return c.toDataURL('image/jpeg', 0.92).split(',')[1]; };
  D.go(async () => {
    const r = {}, G = __gp, P = Capacitor.Plugins.TankNative || Capacitor.registerPlugin('TankNative');
    r.features = await P.features(); const o = await P.recognize({ data: draw() }), b = G.readReceipt(o.text, G.today()); r.text = o.text; r.ocr = b.quantity === 38.5 && b.price === 1.699 && b.total === 65.41 && b.day === G.today() && b.type === 'Super E10' && b.station === 'JET';
    r.privacy = await P.setPrivacy({ on: true }).then(() => P.setPrivacy({ on: false })).then(() => true, (e) => String(e));
    const F = Capacitor.Plugins.Filesystem; r.photo = await F.writeFile({ path: 'fotos/test.jpg', data: draw(), directory: 'DATA', recursive: true }).then(() => F.readFile({ path: 'fotos/test.jpg', directory: 'DATA' })).then((x) => x.data.length > 1000, (e) => String(e)); await F.rmdir({ path: 'fotos', directory: 'DATA', recursive: true }).catch(() => {});
    D.seed(); const n = G.state.fuelEntries.length, put = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }; G.A.fuel(); put('fo', String(G.state.vehicles[0].currentOdometerKm + 500)); put('fq', '30'); put('fp', '1,70'); r.calc = document.getElementById('ft').value === '51,00'; document.getElementById('fsave').click(); await wait(300); r.fill = G.state.fuelEntries.length === n + 1; document.querySelector('[data-undo]').click(); await wait(300); r.undo = G.state.fuelEntries.length === n;
    const back = G.readPayload(await G.decrypt(await G.encrypt(G.payload(G.state), 'geheim1'), 'geheim1')); r.backup = back.fuelEntries.length === n;
    r.tabs = []; for (let t = 4; t >= 0; t--) { G.go(t); await wait(250); r.tabs.push(document.getElementById('content').innerText.length > 60); }
    r.ok = r.ocr && r.privacy === true && r.photo === true && r.calc && r.fill && r.undo && r.backup && r.tabs.every(Boolean); return r;
  }, async () => {
    const tab = (i) => () => document.querySelectorAll('[data-tab]')[i];
    await wait(2000); await D.scroll(420, 800); await wait(500); await D.scroll(0, 500);
    await D.tap('[data-act="fuel"]', 1500); await D.tap('.modal-sheet [data-act="close"]', 400);
    await D.tap(tab(1), 1300); await D.tap('[data-sub="chart:1"]', 1100); await D.scroll(560, 1100); await wait(300);
    await D.tap(tab(2), 1200); await D.tap('[data-act^="finish:"]', 1600); await D.tap('.modal-sheet [data-act="close"]', 400);
    await D.tap(tab(3), 1900); await D.tap(tab(4), 600); await D.tap('[data-act="page:trips"]', 1500); await D.tap(tab(0), 1500);
  }, async () => { if (D.mode === 'video') D.seed(); });
})();
