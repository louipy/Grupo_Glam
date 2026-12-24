// INVIERTE DESDE EL EXTRANJERO · comportamiento. Un solo estado (S) alimenta la página: la cámara
// de la apertura, la carpeta de las vías, la línea fija y el mensaje final.
(function () {
  const rootEl = document.getElementById('iv');
  const DATA = document.getElementById('iv-data');
  if (!rootEl || !DATA) return;
  const $ = (s, r = rootEl) => r.querySelector(s);
  const $$ = (s, r = rootEl) => Array.from(r.querySelectorAll(s));
  const { WA, ciudades } = JSON.parse(DATA.textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const S = { ciudad: null, caso: 'extranjero', viaja: 'no', cuantos: 'uno', empresa: 'no', via: 'poder' };
  const tocado = new Set();      // lo que el lector respondió de verdad (solo eso entra en el mensaje)

  // Muelle críticamente amortiguado (solución exacta: no depende de los cuadros por segundo).
  function spring(x, w, draw) {
    let to = x, v = 0, raf = 0, last = 0;
    const tick = (t) => {
      const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      const d = x - to, e = Math.exp(-w * dt), k = (v + w * d) * dt;
      x = to + (d + k) * e; v = (v - w * k) * e;
      if (Math.abs(x - to) < 1e-4 && Math.abs(v) < 1e-3) { x = to; v = 0; raf = 0; draw(x); return; }
      draw(x); raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    return {
      get x() { return x; },
      go(t, { vel = v, freq = w } = {}) { to = t; w = freq; v = vel; if (reduce.matches) { x = t; v = 0; draw(x); } else run(); },
      set(t) { cancelAnimationFrame(raf); raf = 0; x = to = t; v = 0; draw(x); },
    };
  }

  // Arrastre horizontal 1:1 que respeta dónde se agarró y entrega la velocidad al soltar.
  function drag(el, { start, move, end, skip }) {
    let id = null, x0 = 0, y0 = 0, on = false, hist = [];
    el.addEventListener('pointerdown', (e) => {
      if (id !== null || e.button || (skip && e.target.closest(skip))) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = false; hist = [[e.timeStamp, e.clientX]];
      if (e.pointerType === 'mouse') e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!on) {
        if (Math.abs(e.clientX - x0) < 5 || Math.abs(e.clientX - x0) < Math.abs(e.clientY - y0)) return;
        on = true; x0 = e.clientX; el.setPointerCapture(id); el.classList.add('is-drag'); start(e);
      }
      hist.push([e.timeStamp, e.clientX]); if (hist.length > 6) hist.shift();
      move(e.clientX - x0, e);
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null; el.classList.remove('is-drag');
      const a = hist[0], b = hist[hist.length - 1], fresh = e.timeStamp - b[0] < 80;
      const v = on && fresh && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
      if (on || e.type === 'pointerup') end(v, on, e);
      on = false;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  // Cambio de texto: el viejo se va rápido, el nuevo sube 6 px.
  function swap(el, html) {
    if (el.dataset.h === html) return;
    el.dataset.h = html;
    if (reduce.matches || !el.animate) { el.innerHTML = html; return; }
    el.getAnimations().forEach((a) => a.cancel());
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: 'ease' }).onfinish = () => {
      el.innerHTML = el.dataset.h;
      el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.23,1,.32,1)' });
    };
  }

  // ---------------------------------------------------------------- Grupos de opciones (radio)
  // Flechas y foco itinerante. Con el teclado no se anima el foco, solo cambia el estado.
  function radios(group, onPick) {
    const bs = $$('[role="radio"]', group);
    const pick = (b, user = true) => {
      bs.forEach((x) => { const s = x === b; x.setAttribute('aria-checked', String(s)); x.tabIndex = s ? 0 : -1; });
      onPick(b, user);
    };
    group.addEventListener('click', (e) => { const b = e.target.closest('[role="radio"]'); if (b) pick(b); });
    group.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length];
      n.focus(); pick(n);
    });
    return { pick, bs };
  }

  // ---------------------------------------------------------------- Apertura: la cámara
  const hero = $('.iv-hero'), pan = $('[data-pan]'), read = $('[data-read]');
  let travel = 0;
  const drawPan = (f) => { pan.style.transform = `translate3d(${(-f * travel).toFixed(2)}px,0,0)`; };
  const cam = spring(.62, 2.4, drawPan);
  const size = () => { travel = Math.max(0, pan.offsetWidth - hero.clientWidth); drawPan(cam.x); };
  new ResizeObserver(size).observe(hero); size();
  let f0 = 0;
  drag(hero, {
    skip: 'a, button',
    start: () => { f0 = cam.x; cam.set(f0); },
    move: (dx) => {
      let f = f0 - dx / travel;
      if (f < 0) f *= .3; else if (f > 1) f = 1 + (f - 1) * .3;      // resistencia en los extremos
      cam.set(f);
    },
    end: (v, moved) => {
      if (!moved) return;
      const vel = -v / travel;
      cam.go(clamp(cam.x + vel * .32, 0, 1), { vel, freq: 5 });
    },
  });

  const hora = (tz) => new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date());
  const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const las = (h) => (/^0?1:/.test(h) ? 'la' : 'las') + ' ' + h;
  function lectura() {
    const c = S.ciudad;
    if (!c) return;
    if (c.n === '') { swap(read, `En Caracas ${/^0?1:/.test(hora('America/Caracas')) ? 'es' : 'son'} ${las(hora('America/Caracas'))}. Te atendemos por WhatsApp, estés donde estés.`); return; }
    const a = hora(c.tz), b = hora('America/Caracas');
    swap(read, a === b
      ? `Estás a ${miles(c.km)} km de Caracas y en la misma hora: ${las(a)}.`
      : `Estás a ${miles(c.km)} km de Caracas. En ${c.n} ${/^0?1:/.test(a) ? 'es' : 'son'} ${las(a)}; aquí, ${las(b)}.`);
  }
  const cities = radios($('[data-cities]'), (b, user) => {
    const i = +b.dataset.i;
    S.ciudad = i < 0 ? { n: '', f: .55 } : ciudades[i];
    if (user) tocado.add('ciudad');
    cam.go(S.ciudad.f, { freq: 2.4 });
    lectura(); sync();
  });
  setInterval(() => { if (!document.hidden) lectura(); }, 20000);

  // ---------------------------------------------------------------- Preguntas
  const alCambiar = {
    caso: (v) => $$('[data-for]').forEach((p) => { p.hidden = p.dataset.for !== v; }),
    viaja: () => elegirVia(), cuantos: () => elegirVia(), empresa: () => elegirVia(),
    ver: (v) => $('[data-steps]').classList.toggle('is-mio', v === 'mio'),
  };
  $$('[data-q]').forEach((g) => radios(g, (b) => {
    const q = g.dataset.q, v = b.dataset.v;
    if (q in S) { S[q] = v; tocado.add(q); }
    alCambiar[q]?.(v);
    sync();
  }));
  const more = $('[data-more]');
  function elegirVia() {
    more.classList.toggle('is-open', S.cuantos === 'varios');
    const k = S.cuantos === 'varios' ? (S.empresa === 'si' ? 'sucursal' : 'empresa') : (S.viaja === 'si' ? 'personal' : 'poder');
    tocado.delete('via'); sacar(k);
  }

  // ---------------------------------------------------------------- La carpeta
  // La hoja elegida entra desde la derecha y cae encima de la que estaba; al posarse, se firma.
  const tabs = $$('[role="tab"]'), docs = $$('.iv-doc'), tabsEl = $('.iv-tabs');
  let anim = null;
  function sacar(k) {
    if (k === S.via) return;
    const prev = docs.find((d) => d.dataset.k === S.via), next = docs.find((d) => d.dataset.k === k);
    S.via = k;
    tabs.forEach((t, i) => { const s = t.dataset.k === k; t.setAttribute('aria-selected', String(s)); t.tabIndex = s ? 0 : -1; if (s) tabsEl.style.setProperty('--i', i); });
    anim?.cancel();
    docs.forEach((d) => d.classList.remove('is-on', 'is-prev', 'is-signed'));
    prev.classList.add('is-prev', 'is-signed'); next.classList.add('is-on');
    const done = () => { prev.classList.remove('is-prev', 'is-signed'); };
    if (reduce.matches || !next.animate) { done(); next.classList.add('is-signed'); return; }
    requestAnimationFrame(() => { if (S.via === k) next.classList.add('is-signed'); });
    const lejos = innerWidth - next.getBoundingClientRect().left + 40;
    anim = next.animate(
      [{ transform: `translateX(${lejos}px) rotate(2.2deg)` }, { transform: 'none' }],
      { duration: 720, easing: 'cubic-bezier(.22, 1, .3, 1)' },
    );
    anim.onfinish = done;
  }
  tabsEl.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t) { tocado.add('via'); sacar(t.dataset.k); sync(); } });
  tabsEl.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault();
    const n = tabs[(tabs.indexOf(document.activeElement) + d + tabs.length) % tabs.length];
    n.focus(); tocado.add('via'); sacar(n.dataset.k); sync();
  });

  // ---------------------------------------------------------------- Detrás del anuncio
  const stage = $('[data-stage]'), ad = $('[data-ad]'), adIn = $('[data-ad-in]'), grip = $('[data-grip]'), range = $('[data-range]'), verd = $('[data-verd]');
  const hitos = $$('.iv-reg li').map((li) => ({ li, x: +li.dataset.x, bad: li.classList.contains('is-bad') }));
  const FRASES = ['Todo parece en orden.', 'Un problema.', 'Dos problemas.', 'Tres problemas. Esta compra se detiene aquí.'];
  let SW = 1;
  const drawAd = (f) => {
    const x = (f * SW).toFixed(2);
    ad.style.transform = `translate3d(${x}px,0,0)`;
    adIn.style.transform = `translate3d(${-x}px,0,0)`;      // la foto se queda quieta: solo se mueve su borde
    grip.style.transform = `translate3d(${clamp(+x, 1, SW - 1)}px,0,0)`;
    const movil = SW < 840;
    let n = 0;
    hitos.forEach((h, i) => {
      const umbral = movil ? .3 + i * .13 : h.x + .155;
      const ve = f >= umbral; h.li.classList.toggle('is-seen', ve);
      if (ve && h.bad) n++;
    });
    if (verd.textContent !== FRASES[n]) { verd.textContent = FRASES[n]; verd.classList.toggle('is-stop', n === 3); }
    if (document.activeElement !== range) range.value = Math.round(f * 100);   // con teclado manda el propio control
  };
  const velo = spring(0, 6, drawAd);
  new ResizeObserver(() => { SW = stage.clientWidth; drawAd(velo.x); }).observe(stage);
  let a0 = 0, jugado = false;
  drag(stage, {
    start: () => { jugado = true; a0 = velo.x; velo.set(a0); },
    move: (dx) => velo.set(clamp(a0 + dx / SW, 0, 1)),
    end: (v, moved, e) => {
      jugado = true;
      if (!moved) { velo.go(clamp((e.clientX - stage.getBoundingClientRect().left) / SW, 0, 1), { freq: 7 }); return; }
      const vel = v / SW; let t = clamp(velo.x + vel * .25, 0, 1);
      if (t > .9) t = 1; else if (t < .04) t = 0;
      velo.go(t, { vel, freq: 7 });
    },
  });
  range.addEventListener('input', () => { jugado = true; velo.go(range.value / 100, { freq: 12 }); });

  // ---------------------------------------------------------------- La cuenta
  const num = (s) => +String(s).replace(/\D/g, '') || 0;
  const calc = $('[data-calc]'), C = Object.fromEntries($$('input[data-n]', calc).map((i) => [i.dataset.n, i]));
  const PASO = { precio: 5000, canon: 50, meses: 1 }, TOPE = { precio: 9999999, canon: 99999, meses: 12 };
  const cuenta = () => {
    const p = num(C.precio.value), an = num(C.canon.value) * Math.min(12, num(C.meses.value));
    $('[data-o="anual"]', calc).textContent = `$${miles(an)}`;
    $('[data-o="pct"]', calc).textContent = p ? `${((an / p) * 100).toFixed(1).replace('.', ',').replace(',0', '')} %` : '—';
  };
  const ancho = (i) => { if (!CSS.supports('field-sizing', 'content')) i.style.width = `${Math.max(1, i.value.length) + .3}ch`; };
  const pon = (i, v) => { i.value = miles(clamp(v, 0, TOPE[i.dataset.n])); ancho(i); cuenta(); };
  Object.values(C).forEach((i) => {
    ancho(i);
    i.addEventListener('input', () => {
      const fin = i.value.length - i.selectionStart;           // el cursor no salta al poner los puntos
      pon(i, num(i.value)); const p = Math.max(0, i.value.length - fin); i.setSelectionRange(p, p);
    });
    i.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return;
      e.preventDefault(); pon(i, num(i.value) + d * PASO[i.dataset.n]);
    });
    i.addEventListener('blur', () => { if (!num(i.value)) pon(i, PASO[i.dataset.n]); });
    // Con ratón se puede arrastrar el número hacia los lados; un clic lo deja escribir.
    let v0 = 0;
    drag(i, {
      start: () => { v0 = num(i.value); },
      move: (dx) => pon(i, Math.max(PASO[i.dataset.n], v0 + Math.round(dx / (i.dataset.n === 'meses' ? 22 : 9)) * PASO[i.dataset.n])),
      end: (v, moved) => { if (!moved) { i.focus(); i.select(); } },
    });
  });
  cuenta();

  // ---------------------------------------------------------------- El mensaje y la línea fija
  const note = $('[data-note]'), form = $('[data-form]'), strip = $('[data-strip]'), stripT = $('[data-strip-t]');
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const VIA = { personal: 'a mi nombre', poder: 'con un apoderado', empresa: 'con una empresa en Venezuela', sucursal: 'con una sucursal de mi empresa' };
  const VIA_TU = { personal: 'a tu nombre', poder: 'con un apoderado', empresa: 'con una empresa aquí', sucursal: 'con una sucursal' };
  const respondioVia = () => ['via', 'viaja', 'cuantos', 'empresa'].some((q) => tocado.has(q));
  // Trozos del mensaje: texto suelto o { v } (dato del lector, subrayado) o { gap } (hueco).
  function partes() {
    const nombre = form.elements.nombre.value.trim(), c = S.ciudad, out = ['Hola, Grupo Glam. '];
    out.push('Soy ', nombre ? { v: nombre } : { gap: 'tu nombre' });
    out.push(c && c.n ? ' y les escribo desde ' : ' y les escribo desde el exterior', ...(c && c.n ? [{ v: c.n }] : []), '. ');
    out.push('Quiero comprar ', { v: S.cuantos === 'varios' ? 'varios inmuebles para alquilar' : 'un inmueble' }, ' en Caracas');
    if (respondioVia()) out.push(' y me interesa hacerlo ', { v: VIA[S.via] });
    out.push('.');
    if (tocado.has('caso')) out.push(' ', { v: S.caso === 'venezolano' ? 'Tengo nacionalidad venezolana.' : 'Mi nacionalidad es extranjera.' });
    if (tocado.has('viaja')) out.push(' ', { v: S.viaja === 'si' ? 'Puedo viajar a firmar.' : 'No voy a viajar a firmar.' });
    if (form.elements.guia.checked) out.push(' ', { v: 'Envíenme también la guía 2026.' });
    return out;
  }
  let vistos = new Set();
  function sync() {
    const ps = partes(), ahora = new Set();
    note.innerHTML = ps.map((p) => {
      if (typeof p === 'string') return esc(p);
      if (p.gap) return `<span class="is-gap">${p.gap}</span>`;
      ahora.add(p.v); return `<u${vistos.has(p.v) ? '' : ' class="is-new"'}>${esc(p.v)}</u>`;
    }).join('');
    vistos = ahora;
    const c = S.ciudad;
    // Cabe en una línea: en el teléfono el CSS oculta lo que va en <i>.
    const que = S.cuantos === 'varios' ? 'Varios inmuebles' : 'Un inmueble', desde = c && c.n ? `<i>, desde ${c.n}</i>` : '';
    stripT.innerHTML = respondioVia() ? `${que}<i>, ${VIA_TU[S.via]}</i>${desde}` : `${que}${desde}`;
    barra();
  }
  form.elements.nombre.addEventListener('input', () => { quitarError(); sync(); });
  form.elements.guia.addEventListener('change', sync);
  const err = $('#iv-nombre-e');
  const quitarError = () => { err.textContent = ''; form.elements.nombre.removeAttribute('aria-invalid'); };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.elements.nombre.value.trim().length < 2) {
      err.textContent = 'Escribe tu nombre para que sepamos a quién responder.';
      form.elements.nombre.setAttribute('aria-invalid', 'true'); form.elements.nombre.focus(); return;
    }
    const txt = partes().map((p) => (typeof p === 'string' ? p : p.v || '')).join('');
    // Igual que Contacto y la ficha: con 'noopener' window.open siempre devuelve null y no se sabía si el
    // navegador había bloqueado la pestaña; así, si la bloquea, se abre WhatsApp en esta misma.
    const href = `https://wa.me/${WA}?text=${encodeURIComponent(txt)}`;
    const w = window.open(href, '_blank');
    if (w) w.opener = null; else location.href = href;
  });

  let enCuerpo = false, enFin = false;
  function barra() {
    const up = tocado.size > 0 && enCuerpo && !enFin;
    strip.classList.toggle('is-up', up); strip.setAttribute('aria-hidden', String(!up)); strip.tabIndex = up ? 0 : -1;
  }

  // ---------------------------------------------------------------- Entradas en pantalla
  const una = (el, th, fn) => { const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { io.disconnect(); fn(); } }), { threshold: th }); io.observe(el); };
  una($('[data-mark]'), .55, () => $('[data-mark]').classList.add('is-in'));
  una($('.iv-stack'), .35, () => docs.find((d) => d.dataset.k === S.via).classList.add('is-signed'));
  // La foto se aparta un poco sola: enseña que se puede mover.
  una(stage, .6, () => { if (!jugado) velo.go(innerWidth < 900 ? .2 : .225, { freq: 3.4 }); });
  new IntersectionObserver(([x]) => { enCuerpo = !x.isIntersecting; barra(); }, { threshold: .2 }).observe(hero);
  new IntersectionObserver(([x]) => { enFin = x.isIntersecting || x.boundingClientRect.top < 0; barra(); }, { threshold: .1 }).observe($('#expediente'));

  // Ciudad de partida: la zona horaria del navegador (no pide permisos ni sale del equipo).
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const ini = cities.bs.find((b) => ciudades[+b.dataset.i]?.tz === tz);
  if (ini) cities.pick(ini, false); else { cam.go(.5, { freq: 1.6 }); sync(); }
})();
