/* ==========================================================================
   Dental Orozco Pureco · «Escáner de sonrisa»
   Todo vanilla. Un solo scheduler de scroll. El contenido es visible por
   defecto: las animaciones solo lo mejoran y cada revelado tiene respaldo.
   ========================================================================== */

/* Único lugar donde vive el número de WhatsApp (10 dígitos, sin prefijo).
   Si queda vacío, los botones y el envío de WhatsApp se ocultan. */
const WHATSAPP_NUMERO = "4523382645";
/* WhatsApp directo de la Dra. María Guadalupe Orozco Pureco: solo para citas de ortodoncia
   (botones con data-wa-orto y el formulario cuando lo único que se elige es Ortodoncia). */
const WHATSAPP_ORTODONCIA = "3325076437";
const WA_PREFIJO = "52";

(function () {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.toggle('reduce', reduce);
  if (!reduce) root.classList.add('pin-ok');

  /* ---------- Scheduler único ---------- */
  const tareas = [];
  const alRedimensionar = [];
  let pendiente = false;
  function pedir() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      const y = window.scrollY, vh = window.innerHeight;
      for (const f of tareas) { try { f(y, vh); } catch (e) { /* una tarea rota no detiene a las demás */ } }
    });
  }
  addEventListener('scroll', pedir, { passive: true });
  let rzT;
  addEventListener('resize', () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => { alRedimensionar.forEach(f => { try { f(); } catch (e) {} }); pedir(); }, 120);
    pedir();
  });

  /* ---------- WhatsApp ---------- */
  const waNum = (WHATSAPP_NUMERO || '').replace(/\D/g, '');
  const waOrto = (WHATSAPP_ORTODONCIA || '').replace(/\D/g, '') || waNum;
  const waUrl = (t, num) => 'https://wa.me/' + WA_PREFIJO + (num || waNum) + '?text=' + encodeURIComponent(t);
  $$('[data-wa]').forEach(a => {
    if (!waNum) { a.hidden = true; return; }
    a.href = waUrl(a.dataset.wa, a.hasAttribute('data-wa-orto') ? waOrto : waNum);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  if (!waNum) {
    const fl = $('#waFlot'); if (fl) fl.hidden = true;
    const fb = $('#formBtn'); if (fb) fb.hidden = true;
    const fn = $('#formNota'); if (fn) fn.textContent = 'Por ahora escríbanos o llámenos a los teléfonos de esta sección.';
    $$('[data-wa-li]').forEach(li => { li.hidden = true; });
  }

  /* ---------- Cargador ---------- */
  const cg = $('#cargador'), pct = $('#cgPct');
  const t0 = performance.now();
  const MIN = reduce ? 400 : 1400, MAX = reduce ? 1000 : 2200;
  let cerrado = false, cargada = document.readyState === 'complete';
  function pintarPct() {
    if (cerrado || !pct) return;
    const k = clamp((performance.now() - t0) / (MAX - 200));
    pct.textContent = String(Math.round(ease(k) * 100)).padStart(3, '0');
    requestAnimationFrame(pintarPct);
  }
  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    if (pct) pct.textContent = '100';
    if (cg) cg.classList.add('salir');
    setTimeout(() => root.classList.add('hero-go'), 250);
    setTimeout(() => { if (cg) cg.style.display = 'none'; }, 900);
  }
  function intentarCerrar() {
    const t = performance.now() - t0;
    if (t >= MAX || (cargada && t >= MIN)) cerrar();
  }
  pintarPct();
  addEventListener('load', () => { cargada = true; setTimeout(intentarCerrar, Math.max(0, MIN - (performance.now() - t0))); });
  if (cargada) setTimeout(intentarCerrar, MIN);
  setTimeout(cerrar, MAX);
  setTimeout(() => root.classList.add('hero-go'), 3500);

  /* ---------- Encabezado, progreso, menú ---------- */
  const hdr = $('#hdr'), prog = $('#progreso');
  const oscuras = $$('[data-tema="oscuro"]');
  const navLinks = $$('.hdr-nav a');
  const navSecs = navLinks.map(a => $('#' + a.dataset.sec));
  tareas.push((y, vh) => {
    const max = root.scrollHeight - vh;
    prog.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0).toFixed(4) + ')';
    let dark = false;
    for (const s of oscuras) {
      const r = s.getBoundingClientRect();
      if (r.top <= 34 && r.bottom >= 34) { dark = true; break; }
    }
    hdr.classList.toggle('on-dark', dark);
    navLinks.forEach((a, i) => {
      const s = navSecs[i]; if (!s) return;
      const r = s.getBoundingClientRect();
      a.classList.toggle('activo', r.top <= vh * .4 && r.bottom > vh * .4);
    });
  });

  const burger = $('#burger'), menu = $('#menu');
  function menuEstado(abrir) {
    burger.setAttribute('aria-expanded', String(abrir));
    burger.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    menu.setAttribute('aria-hidden', String(!abrir));
    document.body.classList.toggle('menu-abierto', abrir);
  }
  burger.addEventListener('click', () => menuEstado(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach(a => a.addEventListener('click', () => menuEstado(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menuEstado(false); });
  matchMedia('(min-width:1024px)').addEventListener('change', e => { if (e.matches) menuEstado(false); });

  /* ---------- Hero: palabra que rota ---------- */
  const rota = $('.rota');
  if (rota && rota.dataset.palabras) {
    const pal = rota.dataset.palabras.split('|');
    rota.textContent = '';
    const sizer = document.createElement('span');
    sizer.className = 'rota-s';
    sizer.textContent = pal.reduce((a, b) => (b.length > a.length ? b : a));
    sizer.setAttribute('aria-hidden', 'true');
    rota.appendChild(sizer);
    const ws = pal.map((p, i) => {
      const s = document.createElement('span');
      s.className = 'rota-w' + (i === 0 ? ' on' : '');
      s.textContent = p;
      if (i) s.setAttribute('aria-hidden', 'true');
      rota.appendChild(s);
      return s;
    });
    if (!reduce) {
      let i = 0;
      setInterval(() => {
        if (document.hidden) return;
        const ant = ws[i];
        i = (i + 1) % ws.length;
        ant.classList.remove('on'); ant.classList.add('out');
        ws[i].classList.remove('out'); ws[i].classList.add('on');
        setTimeout(() => {
          ant.style.transition = 'none';
          ant.classList.remove('out');
          void ant.offsetWidth;
          ant.style.transition = '';
        }, 800);
      }, 2600);
    }
  }

  /* ---------- Hero: escena 3D con el puntero ---------- */
  const hero = $('#inicio'), esc = $('#escena'), escIn = $('#escenaIn');
  if (fino && !reduce && esc) {
    const sway = $('.sway'); if (sway) sway.style.animation = 'none';
    hero.addEventListener('pointermove', e => {
      const r = esc.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / r.width - .5) * 2, -1, 1);
      const ny = clamp(((e.clientY - r.top) / r.height - .5) * 2, -1, 1);
      escIn.style.setProperty('--ry', (nx * 10).toFixed(2) + 'deg');
      escIn.style.setProperty('--rx', (-ny * 10).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => {
      escIn.style.setProperty('--ry', '0deg'); escIn.style.setProperty('--rx', '0deg');
    });
  }

  /* ---------- Hero: parallax de salida + sesgo del marquee ---------- */
  const escW = $('#heroEscenaW'), heroTxt = $('#heroTexto'), hm = $('#hm');
  let lastY = window.scrollY, skT = 0, sk = 0;
  tareas.push((y, vh) => {
    if (!reduce && y < vh * 1.4) {
      const p = clamp(y / vh);
      escW.style.transform = 'translateY(' + (-p * 8).toFixed(2) + '%) scale(' + (1 - p * .1).toFixed(3) + ')';
      heroTxt.style.opacity = (1 - p * .3).toFixed(3);
    }
    if (!reduce) {
      const v = y - lastY; lastY = y;
      if (v) skT = clamp(v * .2, -6, 6);
      sk = lerp(sk, skT, .25); skT *= .85;
      if (Math.abs(sk) > .05 || Math.abs(skT) > .05) { hm.style.setProperty('--sk', sk.toFixed(2) + 'deg'); pedir(); }
      else { hm.style.setProperty('--sk', '0deg'); sk = 0; skT = 0; }
    }
  });

  /* ---------- Malla 3D de facetas (canvas) ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const PALETAS = {
    claro: { c1: '#DCEFFC', c2: '#7CC4F2', amin: .04, amax: .2, linea: 'rgba(15,139,224,0.08)' },
    tenue: { c1: '#DCEFFC', c2: '#7CC4F2', amin: .02, amax: .09, linea: 'rgba(15,139,224,0.05)' },
    oscuro: { c1: '#0E2150', c2: '#0F8BE0', amin: .08, amax: .34, linea: 'rgba(124,196,242,0.10)' }
  };
  class Malla {
    constructor(canvas, o) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = Object.assign({ modo: 'claro', cm: 7, rm: 11, cd: 14, rd: 8, parts: 0, centro: null }, o);
      this.pal = PALETAS[this.o.modo];
      this.vis = false; this.raf = 0; this.px = -9999; this.py = -9999;
      this.t0 = performance.now();
      this.resize();
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.resize()).observe(canvas);
      new IntersectionObserver(es => { this.vis = es[0].isIntersecting; if (this.vis) this.loop(); }, { threshold: 0 }).observe(canvas);
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.vis) this.loop(); });
      if (this.o.puntero) {
        this.o.puntero.addEventListener('pointermove', e => {
          const r = canvas.getBoundingClientRect(); this.px = e.clientX - r.left; this.py = e.clientY - r.top;
        });
        this.o.puntero.addEventListener('pointerleave', () => { this.px = this.py = -9999; });
      }
    }
    resize() {
      const r = this.c.getBoundingClientRect();
      const w = Math.round(r.width), h = Math.round(r.height);
      if (!w || !h || (w === this.w && h === this.h)) return;
      this.w = w; this.h = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.construir();
      if (reduce) this.dibujar(2);
    }
    construir() {
      const { w, h, ctx, o, pal } = this;
      const movil = w < 768;
      const cols = movil ? o.cm : o.cd, rows = movil ? o.rm : o.rd;
      const R = rng(1289165);
      const cw = w / cols, ch = h / rows;
      const pts = [];
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++) {
          let x = i * cw, y = j * ch;
          if (i > 0 && i < cols) x += (R() - .5) * cw * .7;
          if (j > 0 && j < rows) y += (R() - .5) * ch * .7;
          pts.push({ x, y });
        }
      }
      const P = (i, j) => pts[j * (cols + 1) + i];
      const tris = [];
      const mk = (a, b, c) => {
        const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3;
        const g = ctx.createLinearGradient(a.x, a.y, (b.x + c.x) / 2, (b.y + c.y) / 2);
        g.addColorStop(0, pal.c1); g.addColorStop(1, pal.c2);
        tris.push({ a, b, c, cx, cy, f: R() * 6.283, v: .4 + R() * .9, g });
      };
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const p00 = P(i, j), p10 = P(i + 1, j), p01 = P(i, j + 1), p11 = P(i + 1, j + 1);
          if ((i + j) % 2) { mk(p00, p10, p11); mk(p00, p11, p01); } else { mk(p00, p10, p01); mk(p10, p11, p01); }
        }
      }
      this.tris = tris;
      this.parts = [];
      const n = movil ? Math.round(o.parts * .6) : o.parts;
      for (let k = 0; k < n; k++) {
        this.parts.push({ x: R() * w, y: R() * h, r: 1 + R() * 2, vy: 8 + R() * 18, ph: R() * 6.28, m: k % 12 === 0 });
      }
    }
    dibujar(t) {
      const { ctx, w, h, pal, tris } = this;
      if (!tris) return;
      ctx.clearRect(0, 0, w, h);
      const ctr = this.o.centro ? this.o.centro(this.c) : { x: w / 2, y: h / 2 };
      const wp = (t % 4.5) / 4.5, maxR = Math.hypot(w, h) * .8, Rr = wp * maxR, banda = 70;
      for (const tr of tris) {
        let a = pal.amin + (pal.amax - pal.amin) * (.5 + .5 * Math.sin(t * tr.v + tr.f));
        const d = Math.hypot(tr.cx - ctr.x, tr.cy - ctr.y), dd = Math.abs(d - Rr);
        const boost = dd < banda ? (1 - dd / banda) * .34 * (1 - wp) : 0;
        const dp = Math.hypot(tr.cx - this.px, tr.cy - this.py);
        if (dp < 150) a += (1 - dp / 150) * .26;
        ctx.beginPath();
        ctx.moveTo(tr.a.x, tr.a.y); ctx.lineTo(tr.b.x, tr.b.y); ctx.lineTo(tr.c.x, tr.c.y); ctx.closePath();
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillStyle = tr.g; ctx.fill();
        if (boost > .01) { ctx.globalAlpha = boost; ctx.fillStyle = '#E6007E'; ctx.fill(); }
        ctx.globalAlpha = 1; ctx.strokeStyle = pal.linea; ctx.lineWidth = .6; ctx.stroke();
      }
      ctx.globalAlpha = .14 * (1 - wp);
      ctx.strokeStyle = '#E6007E'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ctr.x, ctr.y, Rr, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
      const dt = this.dt || .016;
      for (const p of this.parts) {
        p.y -= p.vy * dt * (reduce ? 0 : 1);
        if (p.y < -6) { p.y = h + 6; }
        ctx.globalAlpha = .35 + .45 * (.5 + .5 * Math.sin(t * 1.4 + p.ph));
        ctx.fillStyle = p.m ? '#E6007E' : (this.o.modo === 'oscuro' ? '#7CC4F2' : '#FFFFFF');
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
        if (this.o.modo !== 'oscuro' && !p.m) { ctx.globalAlpha *= .6; ctx.strokeStyle = '#7CC4F2'; ctx.lineWidth = .8; ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }
    loop() {
      if (reduce || this.raf || !this.vis || document.hidden) return;
      let ult = performance.now();
      const paso = now => {
        if (!this.vis || document.hidden) { this.raf = 0; return; }
        this.dt = Math.min(.05, (now - ult) / 1000); ult = now;
        this.dibujar((now - this.t0) / 1000);
        this.raf = requestAnimationFrame(paso);
      };
      this.raf = requestAnimationFrame(paso);
    }
  }
  const cvHero = $('#malla');
  if (cvHero && cvHero.getContext) {
    new Malla(cvHero, {
      modo: 'claro', cm: 7, rm: 11, cd: 14, rd: 8, parts: 36, puntero: hero,
      centro: c => { const r = esc.getBoundingClientRect(), cr = c.getBoundingClientRect(); return { x: r.left + r.width / 2 - cr.left, y: r.top + r.height / 2 - cr.top }; }
    });
  }
  const cvManif = $('#mallaManif');
  if (cvManif && cvManif.getContext) new Malla(cvManif, { modo: 'tenue', cm: 6, rm: 9, cd: 12, rd: 7, parts: 14 });
  const cvCto = $('#mallaCto');
  if (cvCto && cvCto.getContext) new Malla(cvCto, { modo: 'oscuro', cm: 6, rm: 12, cd: 14, rd: 8, parts: 24, puntero: $('#contacto') });

  /* ---------- Revelado con respaldo geométrico ---------- */
  const rvEls = Array.from(new Set($$('[data-rv], .panel, .pie-giga-w, .fam-card')));
  function revelar(el) { el.classList.add('in'); }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { revelar(e.target); io.unobserve(e.target); } });
    }, { threshold: .12 });
    rvEls.forEach(el => io.observe(el));
  }
  function revelarVisibles(vh) {
    const vw = window.innerWidth;
    for (const el of rvEls) {
      if (el.classList.contains('in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .95 && r.bottom > 0 && r.left < vw * .92 && r.right > 0) revelar(el);
    }
  }
  tareas.push((y, vh) => revelarVisibles(vh));
  setTimeout(() => revelarVisibles(window.innerHeight), 2000);
  setTimeout(() => revelarVisibles(window.innerHeight), 3500);

  /* ---------- S2 Manifiesto ---------- */
  const manif = $('#manifiesto'), manifP = $('.manif-p');
  let palabras = [];
  if (manifP && !reduce) {
    const tw = document.createTreeWalker(manifP, NodeFilter.SHOW_TEXT);
    const nodos = [];
    while (tw.nextNode()) nodos.push(tw.currentNode);
    nodos.forEach(n => {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(p => {
        if (!p) return;
        if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
        else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.appendChild(s); }
      });
      n.parentNode.replaceChild(frag, n);
    });
    palabras = $$('.w', manifP);
  }
  const contad = $('#contadores');
  let contado = false;
  function contar() {
    if (contado) return; contado = true;
    $$('.num', contad).forEach(el => {
      const to = +el.dataset.to, mas = el.dataset.mas; const ini = performance.now();
      const paso = now => {
        const k = clamp((now - ini) / 1600);
        el.textContent = Math.round(to * ease(k)) + (k >= 1 && mas ? '+' : '');
        if (k < 1) requestAnimationFrame(paso);
      };
      if (reduce) { el.textContent = to + (mas ? '+' : ''); } else requestAnimationFrame(paso);
    });
  }
  tareas.push((y, vh) => {
    if (reduce) { contar(); return; }
    const r = manif.getBoundingClientRect(), total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total) : 1;
    const lit = Math.round(clamp((p - .03) / .72) * palabras.length);
    for (let i = 0; i < palabras.length; i++) palabras[i].classList.toggle('on', i < lit);
    if (p > .8) { contad.classList.add('show'); contar(); }
  });
  if (!palabras.length) contad.classList.add('show');

  /* ---------- S3 Servicios: pin horizontal ---------- */
  const serv = $('#servicios'), carril = $('#carril'), vp = $('#carrilVp');
  const rielN = $('#rielN'), rielB = $('#rielB');
  const mqPin = matchMedia('(min-width:1024px)');
  let pinActivo = false, rango = 0;
  function medirServ() {
    const quiere = mqPin.matches && !reduce;
    if (quiere !== pinActivo) {
      pinActivo = quiere;
      serv.classList.toggle('pin-on', quiere);
      if (!quiere) { serv.style.height = ''; carril.style.transform = ''; }
    }
    if (pinActivo) {
      rango = Math.max(0, carril.offsetWidth - vp.clientWidth);
      serv.style.height = (rango + window.innerHeight) + 'px';
    }
  }
  medirServ();
  alRedimensionar.push(medirServ);
  tareas.push((y, vh) => {
    if (!pinActivo) return;
    const r = serv.getBoundingClientRect(), total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total) : 0;
    carril.style.transform = 'translate3d(' + (-p * rango).toFixed(1) + 'px,0,0)';
    rielN.textContent = String(clamp(Math.round(p * 5), 0, 5) + 1).padStart(2, '0');
    rielB.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  });

  /* ---------- S4 Anatomía: vista explosionada ---------- */
  const anat = $('#anatomia');
  const capas = {};
  $$('.capa-a').forEach(c => { capas[c.dataset.capa] = c; });
  const pasosA = $$('.paso');
  let pasoAct = -1;
  tareas.push((y, vh) => {
    if (reduce) return;
    const r = anat.getBoundingClientRect(), total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total / .92) : 0;
    const e1 = ease(clamp(p / .33)), e2 = ease(clamp((p - .33) / .33)), e3 = ease(clamp((p - .66) / .34));
    capas.corona.style.transform = 'translateY(' + (-14 * e1).toFixed(2) + '%) rotateX(' + (-10 * e1).toFixed(2) + 'deg)';
    capas.munon.style.transform = 'translateY(' + (-4.5 * e2).toFixed(2) + '%)';
    capas.raiz.style.transform = 'translateY(' + (12 * e3).toFixed(2) + '%)';
    const cond = $('.conducto', capas.raiz);
    if (cond) cond.style.opacity = (.15 + .85 * e3).toFixed(2);
    const i = p < .33 ? 0 : p < .66 ? 1 : 2;
    if (i !== pasoAct) {
      pasoAct = i;
      pasosA.forEach((el, k) => el.classList.toggle('activo', k === i));
      Object.keys(capas).forEach(k => capas[k].classList.toggle('hl', pasosA[i] && pasosA[i].dataset.capa === k));
    }
  });

  /* ---------- S5 Especialistas: inclinación + holograma ---------- */
  if (fino && !reduce) {
    $$('[data-tilt]').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ty', ((nx - .5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--tx', (-(ny - .5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--ty', '0deg'); c.style.setProperty('--tx', '0deg'); });
    });
  }
  const conLinea = $('.con-linea');
  if (conLinea && !reduce) {
    const L = conLinea.getTotalLength ? conLinea.getTotalLength() : 0;
    if (L) {
      conLinea.style.strokeDasharray = '2 7';
    }
  }

  /* ---------- S6 Fachada que se abre ---------- */
  const fach = $('#fachada'), marco = $('#marco'), fTxt = $('#fachTexto'), fCont = $('#fachCont');
  tareas.push((y, vh) => {
    if (reduce) return;
    const r = fach.getBoundingClientRect(), total = r.height - vh;
    const p = total > 0 ? clamp(-r.top / total) : 1;
    const e = ease(clamp(p / .7));
    const st = marco.style;
    st.setProperty('--it', (16 * (1 - e)).toFixed(2) + '%');
    st.setProperty('--ib', (16 * (1 - e)).toFixed(2) + '%');
    st.setProperty('--ir', (22 * (1 - e)).toFixed(2) + '%');
    st.setProperty('--il', (22 * (1 - e)).toFixed(2) + '%');
    st.setProperty('--rr', (32 * (1 - e)).toFixed(1) + 'px');
    st.setProperty('--z', (1.3 - .3 * e).toFixed(3));
    fTxt.style.setProperty('--tx', (5 - p * 62).toFixed(2) + 'vw');
    fCont.classList.toggle('show', p > .85);
  });

  /* ---------- S7 Sedes ---------- */
  const sedes = $$('.sede');
  function activarSede(i) {
    sedes.forEach((s, k) => {
      const on = k === i;
      s.classList.toggle('activa', on);
      $('.sede-cab', s).setAttribute('aria-expanded', String(on));
    });
  }
  sedes.forEach((s, i) => $('.sede-cab', s).addEventListener('click', () => activarSede(i)));
  let horaMx = 12;
  try {
    const h = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', hour12: false }).formatToParts(new Date()).find(p => p.type === 'hour');
    if (h) horaMx = parseInt(h.value, 10) % 24;
  } catch (e) { horaMx = new Date().getHours(); }
  let sedeSug = 0, txtChip = 'Ahora: urgencias y citas en Santa Clara. Confirme siempre por WhatsApp.';
  if (horaMx >= 10 && horaMx < 15) { sedeSug = 1; txtChip = 'Por horario, ahora le conviene: Ixtaro (10:00–15:00). Confirme siempre por WhatsApp.'; }
  else if (horaMx >= 14 && horaMx < 20) { sedeSug = 2; txtChip = 'Por horario, ahora le conviene: Camémbaro (14:00–20:00, todos los días). Confirme siempre por WhatsApp.'; }
  const chipTxt = $('#sedesChipTxt'); if (chipTxt) chipTxt.textContent = txtChip;
  activarSede(sedeSug);
  $$('.hs').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); b.classList.toggle('abierto'); }));
  document.addEventListener('click', () => $$('.hs.abierto').forEach(b => b.classList.remove('abierto')));

  /* ---------- S8 Familia ---------- */
  const famCols = $$('.fam-col'), famGrid = $('.fam-grid');
  const mqFam = matchMedia('(min-width:768px)');
  tareas.push((y, vh) => {
    if (reduce || !famGrid) return;
    if (!mqFam.matches) { famCols.forEach(c => c.style.setProperty('--py', '0px')); return; }
    const r = famGrid.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const off = (r.top + r.height / 2) - vh / 2;
    famCols.forEach(c => c.style.setProperty('--py', (off * parseFloat(c.dataset.speed || 0)).toFixed(1) + 'px'));
  });
  $$('.fam-card').forEach(c => c.addEventListener('click', e => { if (!e.target.closest('a')) c.classList.toggle('abierta'); }));

  /* ---------- S9 Proceso: la flecha que viaja ---------- */
  const prWrap = $('#prWrap'), prSvg = $('#prSvg'), prBase = $('#prBase'), prAct = $('#prAct'), prFl = $('#prFlecha');
  const prOl = $('#prPasos'), prLis = $$('.pr-paso');
  let prLen = 0, prMarks = [];
  function construirProceso() {
    if (!prWrap || !prBase.getTotalLength) return;
    const W = prWrap.offsetWidth, H = prWrap.offsetHeight;
    if (!W || !H) return;
    prSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const pts = prLis.map(li => {
      const m = $('.pr-marker', li);
      return { x: prOl.offsetLeft + li.offsetLeft + m.offsetLeft + m.offsetWidth / 2, y: prOl.offsetTop + li.offsetTop + m.offsetTop + m.offsetHeight / 2 };
    });
    let d = 'M' + pts[0].x + ' ' + (pts[0].y - 36) + ' L' + pts[0].x + ' ' + pts[0].y;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], ym = (a.y + b.y) / 2;
      d += ' C' + a.x + ' ' + ym + ' ' + b.x + ' ' + ym + ' ' + b.x + ' ' + b.y;
    }
    const z = pts[pts.length - 1];
    d += ' L' + z.x + ' ' + (z.y + 44);
    prBase.setAttribute('d', d); prAct.setAttribute('d', d);
    prLen = prBase.getTotalLength();
    prAct.style.strokeDasharray = prLen;
    prMarks = pts.map(p => {
      let best = 0, bd = 1e9;
      for (let l = 0; l <= prLen; l += 3) { const q = prBase.getPointAtLength(l); const dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (dd < bd) { bd = dd; best = l; } }
      return best;
    });
    actualizarProceso(window.scrollY, window.innerHeight);
  }
  function actualizarProceso(y, vh) {
    if (!prLen) return;
    const r = prWrap.getBoundingClientRect();
    const prog = reduce ? 1 : clamp((vh * .62 - r.top) / r.height);
    const L = prog * prLen;
    prAct.style.strokeDashoffset = (prLen - L).toFixed(1);
    const p1 = prBase.getPointAtLength(L), p0 = prBase.getPointAtLength(Math.max(0, L - 3)), p2 = prBase.getPointAtLength(Math.min(prLen, L + 3));
    const ang = Math.atan2(p2.y - p0.y, p2.x - p0.x) * 180 / Math.PI;
    prFl.setAttribute('transform', 'translate(' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    prLis.forEach((li, i) => li.classList.toggle('on', L >= prMarks[i] - 6));
  }
  tareas.push(actualizarProceso);
  alRedimensionar.push(construirProceso);
  construirProceso();
  if (typeof ResizeObserver !== 'undefined' && prWrap) new ResizeObserver(construirProceso).observe(prWrap);

  /* ---------- Marquee doble ligado al scroll ---------- */
  const mqFilas = $$('.mq-fila');
  tareas.push(y => {
    if (reduce) return;
    mqFilas.forEach(f => {
      const tr = $('.mq-track', f), sp = $('.mq-track span', f);
      const set = sp.offsetWidth; if (!set) return;
      const dir = +f.dataset.dir || 1;
      let x = (y * .35 * dir) % set;
      if (x > 0) x -= set;
      tr.style.translate = x.toFixed(1) + 'px 0';
    });
  });

  /* ---------- S10 FAQ: altura animada ---------- */
  $$('.q').forEach(q => {
    const sum = $('summary', q), r = $('.q-r', q);
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (!q.open) {
        $$('.q.abierto').forEach(o => { if (o !== q) cerrarQ(o); });
        q.open = true;
        void r.offsetHeight;
        requestAnimationFrame(() => q.classList.add('abierto'));
      } else cerrarQ(q);
    });
  });
  function cerrarQ(q) {
    q.classList.remove('abierto');
    const r = $('.q-r', q);
    let hecho = false;
    const fin = () => { if (hecho) return; hecho = true; if (!q.classList.contains('abierto')) q.open = false; };
    r.addEventListener('transitionend', fin, { once: true });
    setTimeout(fin, 600);
  }

  /* ---------- S11 Formulario → WhatsApp ---------- */
  const form = $('#form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('#f-nombre').value.trim();
    const err = $('#errNombre');
    if (!nombre) { err.hidden = false; $('#f-nombre').focus(); return; }
    err.hidden = true;
    if (!waNum) return;
    const sede = (form.elements['sede'].value || 'Ayúdenme a elegir');
    const motivos = $$('input[name="motivo"]:checked', form).map(i => i.value);
    const msg = $('#f-msg').value.trim();
    const texto = 'Hola, soy ' + nombre + '. Quiero una cita ' +
      (sede === 'Ayúdenme a elegir' ? '(ayúdenme a elegir la sede)' : 'en ' + sede) + '.' +
      (motivos.length ? ' Me interesa: ' + motivos.join(', ') + '.' : '') +
      (msg ? ' ' + msg : '') + ' Vi su página web.';
    const destino = (motivos.length === 1 && motivos[0] === 'Ortodoncia') ? waOrto : waNum;
    const w = window.open(waUrl(texto, destino), '_blank');
    if (w) { try { w.opener = null; } catch (x) {} } else { window.location.href = waUrl(texto, destino); }
  });
  $('#f-nombre').addEventListener('input', () => { $('#errNombre').hidden = true; });

  /* ---------- Pie: palabra gigante a todo el ancho ---------- */
  function ajustarPie() {
    const g = $('#pieGiga'), w = $('#pieGigaW');
    if (!g || !w) return;
    g.style.fontSize = '100px';
    const ancho = g.getBoundingClientRect().width || g.scrollWidth;
    if (ancho) g.style.fontSize = (100 * w.clientWidth / ancho * .995).toFixed(2) + 'px';
  }
  ajustarPie();
  alRedimensionar.push(ajustarPie);

  /* ---------- WhatsApp flotante: burbuja ---------- */
  const waFlot = $('#waFlot');
  let burbujaVista = false;
  function burbuja(ms) { waFlot.classList.add('burbuja'); setTimeout(() => waFlot.classList.remove('burbuja'), ms); }
  setTimeout(() => burbuja(6000), 3000);
  tareas.push(y => { if (!burbujaVista && y > 600) { burbujaVista = true; burbuja(6000); } });

  /* ---------- Luz del puntero y botones magnéticos ---------- */
  if (fino && !reduce) {
    const luz = $('#luz');
    let tx = 0, ty = 0, cx = 0, cy = 0, corriendo = false;
    const mover = () => {
      cx = lerp(cx, tx, .12); cy = lerp(cy, ty, .12);
      luz.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      if (Math.abs(tx - cx) > .5 || Math.abs(ty - cy) > .5) requestAnimationFrame(mover); else corriendo = false;
    };
    addEventListener('pointermove', e => {
      tx = e.clientX; ty = e.clientY;
      const s = e.target.closest && e.target.closest('[data-tema="oscuro"]');
      luz.style.opacity = s ? 1 : 0;
      if (!corriendo) { corriendo = true; requestAnimationFrame(mover); }
    }, { passive: true });
    $$('.btn-flecha, .btn-ghost').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / r.width - .5) * 16, dy = ((e.clientY - r.top) / r.height - .5) * 10;
        b.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* ---------- Recalculos finales ---------- */
  function recalcular() { medirServ(); construirProceso(); ajustarPie(); pedir(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(recalcular);
  addEventListener('load', () => { recalcular(); setTimeout(recalcular, 800); });
  pedir();
})();
