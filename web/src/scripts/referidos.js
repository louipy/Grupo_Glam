// PLAN DE REFERIDOS · comportamiento. Un solo estado (S): a quién presentas y qué quiere hacer. De él salen los titulares, la fachada, el calendario y la carta.
(function () {
  const R = document.getElementById('rf'), D = document.getElementById('rf-data');
  if (!R || !D) return;
  const $ = (s, r = R) => r.querySelector(s), $$ = (s, r = R) => Array.from(r.querySelectorAll(s));
  const { WA, COM } = JSON.parse(D.textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const EASE = 'cubic-bezier(.23,1,.32,1)', IO2 = 'cubic-bezier(.5,.05,.2,1)';

  const S = { nombre: '', op: '', modo: 'venta', i: { venta: 0, alquiler: 0 }, mia: 54 };
  const VERBO = { vende: 'vende', compra: 'compra', alquila: 'alquila', arrienda: 'alquila lo suyo' };

  // ---------------------------------------------------------------- Utilidades (las de «Invertir»)
  // Muelle críticamente amortiguado, con solución exacta.
  function spring(x, w, draw, fin) {
    let to = x, v = 0, raf = 0, last = 0;
    const tick = (t) => {
      const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
      const d = x - to, e = Math.exp(-w * dt), k = (v + w * d) * dt;
      x = to + (d + k) * e; v = (v - w * k) * e;
      if (Math.abs(x - to) < .05 && Math.abs(v) < 2) { x = to; v = 0; raf = 0; draw(x); fin?.(); return; }
      draw(x); raf = requestAnimationFrame(tick);
    };
    return {
      get x() { return x; },
      go(t, vel = v) { to = t; v = vel; if (reduce.matches) { x = t; v = 0; draw(x); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } },
      set(t) { cancelAnimationFrame(raf); raf = 0; x = to = t; v = 0; draw(x); },
    };
  }
  function drag(el, { start, move, end }) {
    let id = null, x0 = 0, y0 = 0, on = false, h = [];
    el.addEventListener('pointerdown', (e) => { if (id !== null || e.button) return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; on = false; h = [[e.timeStamp, e.clientX]]; });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      if (!on) { if (Math.abs(e.clientX - x0) < 4 || Math.abs(e.clientX - x0) < Math.abs(e.clientY - y0)) return; on = true; x0 = e.clientX; el.setPointerCapture(id); el.classList.add('is-drag'); start(); }
      h.push([e.timeStamp, e.clientX]); if (h.length > 6) h.shift();
      move(e.clientX - x0);
    });
    const up = (e) => {
      if (e.pointerId !== id) return; id = null; el.classList.remove('is-drag');
      const a = h[0], b = h[h.length - 1], vel = on && e.timeStamp - b[0] < 80 && b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0;
      if (on || e.type === 'pointerup') end(vel, on, e);
      on = false;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  // Grupo de opciones: flechas, espacio/Intro y foco itinerante.
  function radios(g, onPick) {
    const bs = $$('[role="radio"]', g);
    const marca = (b) => { bs.forEach((x, i) => { const s = x === b; x.setAttribute('aria-checked', String(s)); x.tabIndex = s || (!b && !i) ? 0 : -1; }); };
    g.addEventListener('click', (e) => { const b = e.target.closest('[role="radio"]'); if (b) { marca(b); onPick(b); } });
    g.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], a = document.activeElement;
      if (!d) { if ((e.key === ' ' || e.key === 'Enter') && a.tagName !== 'BUTTON') { e.preventDefault(); marca(a); onPick(a); } return; }
      e.preventDefault(); const n = bs[(bs.indexOf(a) + d + bs.length) % bs.length]; n.focus(); marca(n); onPick(n);
    });
    return { bs, marca };
  }
  const una = (el, th, fn, m = '0px') => { const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: th, rootMargin: m }); io.observe(el); };

  // ---------------------------------------------------------------- La página habla de esa persona
  // data-t lleva la frase con {n} (nombre) y {v} (verbo); el texto del HTML es la versión sin nadie.
  const limpio = (s) => s.replace(/\s+/g, ' ').trim();
  const corto = () => limpio(S.nombre).split(' ')[0] || 'esa persona';
  const rellena = (t) => { const s = t.replaceAll('{n}', corto()).replaceAll('{v}', VERBO[S.op] || 'cierra').replaceAll('{m}', S.modo === 'alquiler' ? (S.op === 'arrienda' ? VERBO.arrienda : 'alquila') : S.op === 'vende' || S.op === 'compra' ? VERBO[S.op] : 'cierra'); return s[0].toUpperCase() + s.slice(1); };
  const vivas = $$('[data-t]').map((el) => ({ el, base: el.textContent, t: el.dataset.t }));
  const eco = $('[data-eco]'), ECO = eco.textContent;
  const quien = $('[data-quien]'), form = $('[data-form]'), F = form.elements;

  // La letra se encoge lo justo para que lo escrito quepa en el papel.
  const cabe = (el, sobra, min) => { let z = 1; el.style.setProperty('--z', 1); while (z > min && sobra()) { z -= .05; el.style.setProperty('--z', z.toFixed(2)); } };
  const tinta = $('.rf-tinta--fin');
  function nombra(v, desde) {
    S.nombre = v;
    if (desde !== quien) quien.value = v.slice(0, 40);
    if (desde !== F.referido_nombre) F.referido_nombre.value = v;
    cabe(quien, () => quien.scrollWidth > quien.clientWidth + 1, .45);
    if (limpio(v)) error('referido_nombre', '');
    pinta();
  }
  function pinta() {
    const hay = !!(limpio(S.nombre) || S.op);
    vivas.forEach(({ el, base, t }) => { const n = hay ? rellena(t) : base; if (el.textContent !== n) el.textContent = n; });
    const e = limpio(S.nombre) ? '' : ECO;              // la indicación se va al escribir
    if (eco.textContent !== e) eco.textContent = e;
    carta();
  }
  quien.addEventListener('input', () => nombra(quien.value, quien));
  quien.addEventListener('keydown', (e) => { if (e.key === 'Enter') quien.blur(); });
  F.referido_nombre.addEventListener('input', () => nombra(F.referido_nombre.value, F.referido_nombre));

  // ---------------------------------------------------------------- Qué quiere hacer
  function elige(op) {
    S.op = op;
    const m = op === 'alquila' || op === 'arrienda' ? 'alquiler' : 'venta';
    if (m !== S.modo) { S.modo = m; modos.marca(modos.bs.find((b) => b.dataset.v === m)); cambiaModo(); }
    pinta();
  }
  radios($('[data-ops]'), (b) => elige(b.dataset.op));

  // ---------------------------------------------------------------- La fachada
  const fa = $('[data-fachada]'), celdas = $$(':scope > i', fa);
  const LUCES = [22, 36, 54, 68, 71], PISO = 3;         // venta: cinco ventanas; alquiler: tres pisos (30 días)
  let encendida = false;
  function luces(paso = 0) {
    if (!encendida) return;
    const n = Math.round(COM.venta * 100);
    let luz, oro;
    if (S.modo === 'venta') {
      const otras = LUCES.filter((c) => c !== S.mia).slice(0, n - 1); luz = [...otras, S.mia]; oro = [S.mia];
    } else {
      luz = Array.from({ length: 30 }, (_, i) => PISO * 10 + i);
      const f = clamp(Math.floor(S.mia / 10), PISO, PISO + 2), c = clamp(S.mia % 10, 0, 10 - Math.round(30 * COM.parte));
      oro = Array.from({ length: Math.round(30 * COM.parte) }, (_, i) => f * 10 + c + i);
    }
    celdas.forEach((el, i) => {
      const a = luz.indexOf(i), b = oro.indexOf(i);
      el.style.setProperty('--d', paso ? Math.round(a >= 0 ? a * (S.modo === 'venta' ? 150 : 16) + (b >= 0 ? 260 : 0) : 0) : 0);
      if (a >= 0) el.classList.add('is-vista');        // solo las que se encienden cargan su foto
      el.classList.toggle('is-luz', a >= 0); el.classList.toggle('is-oro', b >= 0);
    });
  }
  fa.addEventListener('click', (e) => {
    const r = fa.getBoundingClientRect(), x = clamp(Math.floor((e.clientX - r.left) / r.width * 10), 0, 9), y = clamp(Math.floor((e.clientY - r.top) / r.height * 10), 0, 9);
    S.mia = y * 10 + x; luces();
  });
  // Las dos fotos encendidas se descargan y decodifican antes de llegar, fuera del hilo de pintura.
  una(fa, 0, () => {
    const p = celdas[0]; p.classList.add('is-vista');
    for (const el of [p, p.firstElementChild]) { const u = getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/); if (u) { const im = new Image(); im.src = u[1]; im.decode().catch(() => {}); } }
    p.classList.remove('is-vista');
  }, '1200px 0px');
  una(fa, .35, () => { encendida = true; luces(1); });

  // ---------------------------------------------------------------- La cinta de precios
  const tramo = (a, b, p) => Array.from({ length: Math.round((b - a) / p) }, (_, i) => a + i * p);
  const ESC = {
    venta: { v: [...tramo(50e3, 300e3, 1e4), ...tramo(300e3, 600e3, 2e4), ...tramo(600e3, 1e6, 5e4), ...tramo(1e6, 3e6, 1e5), 3e6], m: [50e3, 100e3, 150e3, 200e3, 250e3, 300e3, 400e3, 500e3, 600e3, 800e3, 1e6, 15e5, 2e6, 25e5, 3e6], ini: 300e3, l: 'Precio del inmueble' },
    alquiler: { v: [...tramo(200, 1500, 50), ...tramo(1500, 3000, 100), ...tramo(3000, 8000, 250), 8000], m: [200, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000], ini: 1000, l: 'Alquiler de un mes' },
  };
  const PX = 15;
  const cinta = $('[data-cinta]'), visor = $('.rf-cinta-v'), tira = $('[data-cinta-t]'), rango = $('[data-rango]');
  for (const k in S.i) S.i[k] = ESC[k].v.indexOf(ESC[k].ini);
  const marcaTxt = (n) => (n >= 1e6 ? `${String(n / 1e6).replace('.', ',')} M` : n >= 1e4 ? `${n / 1e3} mil` : miles(n));
  const set = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
  function cuenta() {
    const p = ESC[S.modo].v[S.i[S.modo]], com = S.modo === 'venta' ? p * COM.venta : p * COM.alquilerMeses, tuyo = com * COM.parte;
    set('[data-precio]', `$${miles(p)}`); set('[data-com]', `$${miles(com)}`); set('[data-tuyo]', `$${miles(tuyo)}`); set('[data-tuyo2]', `$${miles(tuyo)}`);
    rango.value = S.i[S.modo]; rango.setAttribute('aria-valuetext', `${miles(p)} dólares; tu parte, hasta ${miles(tuyo)} dólares`);
  }
  const mueve = (x) => {
    tira.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    const i = clamp(Math.round(-x / PX), 0, ESC[S.modo].v.length - 1);
    if (i !== S.i[S.modo]) { S.i[S.modo] = i; cuenta(); }
  };
  const muelle = spring(0, 15, mueve);
  function arma() {
    const e = ESC[S.modo];
    tira.innerHTML = e.v.map((n, i) => { const m = e.m.includes(n); return `<span${m ? ' class="is-m"' : ''} style="left:${i * PX}px">${m ? `<em>${marcaTxt(n)}</em>` : ''}</span>`; }).join('');
    rango.max = e.v.length - 1; rango.setAttribute('aria-label', e.l); set('[data-cinta-n]', e.l);
    muelle.set(-S.i[S.modo] * PX); cuenta();
  }
  const tope = () => -(ESC[S.modo].v.length - 1) * PX;
  let c0 = 0;
  drag(visor, {
    start: () => { c0 = muelle.x; muelle.set(c0); },
    move: (dx) => { let x = c0 + dx; if (x > 0) x *= .3; else if (x < tope()) x = tope() + (x - tope()) * .3; muelle.set(x); },
    end: (v, on, e) => {
      const r = visor.getBoundingClientRect(), x = on ? muelle.x + v * .16 : muelle.x - (e.clientX - r.left - r.width / 2);
      muelle.go(clamp(Math.round(x / PX), Math.round(tope() / PX), 0) * PX, on ? v : 0);
    },
  });
  rango.addEventListener('input', () => { muelle.set(-rango.value * PX); });
  const pct = (n) => `${String(Math.round(n * 1000) / 10).replace('.', ',')} %`;
  function cambiaModo() {
    const v = S.modo === 'venta', mes = COM.alquilerMeses === 1 ? 'un mes' : `${COM.alquilerMeses} meses`, n = Math.round(COM.venta * 100), d = Math.round(30 * COM.parte);
    set('[data-des-n]', v ? `Nuestra comisión, ${pct(COM.venta)}` : `Nuestra comisión, ${mes}`);
    fa.setAttribute('aria-label', v ? `Fachada de noche con cien ventanas: ${n} encendidas son la comisión y una dorada es tu parte.` : `Fachada de noche con treinta ventanas encendidas, una por día del mes; ${d} doradas son tu parte.`);
    arma(); luces(1);
  }
  const modos = radios($('[data-modo]'), (b) => { if (b.dataset.v !== S.modo) { S.modo = b.dataset.v; cambiaModo(); pinta(); } });
  arma();

  // ---------------------------------------------------------------- El calendario
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const mas = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), kd = (d) => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate();
  // No hábiles: fines de semana y feriados nacionales (LOTTT art. 184 y Ley de Fiestas Nacionales).
  const FIJOS = new Set(['0-1', '3-19', '4-1', '5-24', '6-5', '6-24', '9-12', '11-24', '11-25', '11-31']), moviles = {};
  const pascua = (y) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1); };
  const finde = (d) => {
    if (d.getDay() % 6 === 0 || FIJOS.has(`${d.getMonth()}-${d.getDate()}`)) return true;
    const y = d.getFullYear(); moviles[y] ??= new Set([-48, -47, -3, -2].map((n) => kd(mas(pascua(y), n))));
    return moviles[y].has(kd(d));
  };
  const textoDia = (d) => `${d.getDate()} de ${MES[d.getMonth()]}${d.getFullYear() !== hoy.getFullYear() ? ` de ${d.getFullYear()}` : ''}`;
  let firma = mas(hoy, 14); while (finde(firma)) firma = mas(firma, 1);
  let mes0 = new Date(firma.getFullYear(), firma.getMonth(), 1);
  const meses = $('[data-meses]'), ant = $('[data-mes="-1"]');
  const habiles = (d) => { const m = new Map(); let x = d, n = 0; while (n < 30) { x = mas(x, 1); if (!finde(x)) m.set(kd(x), ++n); } return { m, fin: x }; };
  function calendario(foco, nuevo = foco) {
    const { m, fin } = habiles(firma), n = 3;
    // El día de cobro siempre a la vista: si cae más allá del último mes, se avanza hasta el de la firma.
    if (nuevo && fin >= new Date(mes0.getFullYear(), mes0.getMonth() + n, 1)) aMes(firma);
    meses.innerHTML = Array.from({ length: n }, (_, q) => {
      const a = new Date(mes0.getFullYear(), mes0.getMonth() + q, 1), hueco = (a.getDay() + 6) % 7, dias = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
      return `<div><p class="rf-mes-t">${MES[a.getMonth()][0].toUpperCase() + MES[a.getMonth()].slice(1)} ${a.getFullYear()}</p><div class="rf-dias"><span>L</span><span>M</span><span>X</span><span>J</span><span>V</span><span>S</span><span>D</span>${'<span></span>'.repeat(hueco)}${Array.from({ length: dias }, (_, i) => {
        const d = new Date(a.getFullYear(), a.getMonth(), i + 1), k = kd(d), ini = k === kd(firma), ff = k === kd(fin), h = m.get(k);
        return `<button type="button" data-d="${a.getFullYear()}-${a.getMonth()}-${i + 1}" tabindex="${ini ? 0 : -1}" aria-label="${textoDia(d)}${ini ? ', día de la firma' : ff ? ', fecha límite de pago' : ''}"${ini ? ' aria-pressed="true"' : ''} class="${ini ? 'is-ini' : ff ? 'is-fin' : h ? 'is-h' : ''}${finde(d) ? ' is-f' : ''}" style="--k:${h || 0}"${d < hoy || finde(d) ? ' disabled' : ''}>${i + 1}${ff ? '<svg viewBox="0 0 60 60" aria-hidden="true"><path pathLength="1" d="M36 6C18 3 5 15 6 31s14 25 28 23 22-14 20-27S40 6 24 9"/></svg>' : ''}</button>`;
      }).join('')}</div></div>`;
    }).join('');
    ant.disabled = mes0 <= new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    if (!$('[tabindex="0"]', meses)) $('button:not(:disabled)', meses)?.setAttribute('tabindex', '0');
    const c = $('[data-cobro]'); c.innerHTML = `Si firma el ${textoDia(firma)}, tu pago llega a más tardar el <b>${textoDia(fin)}</b>.`;
    if (foco) $('.is-ini', meses)?.focus();
  }
  const aMes = (d) => { const q = (d.getFullYear() - mes0.getFullYear()) * 12 + d.getMonth() - mes0.getMonth(); if (q < 0 || q > 0) mes0 = new Date(d.getFullYear(), d.getMonth(), 1); };
  meses.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; firma = new Date(...b.dataset.d.split('-').map(Number)); calendario(true); });
  meses.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!d || !e.target.dataset.d) return;
    e.preventDefault(); let x = mas(new Date(...e.target.dataset.d.split('-').map(Number)), d); while (finde(x)) x = mas(x, Math.sign(d));
    if (x < hoy) return; firma = x; aMes(x); calendario(true);
  });
  $$('[data-mes]').forEach((b) => b.addEventListener('click', () => { mes0 = new Date(mes0.getFullYear(), mes0.getMonth() + +b.dataset.mes, 1); calendario(); }));
  let w0 = innerWidth; addEventListener('resize', () => { if (innerWidth !== w0) { w0 = innerWidth; calendario(); } });
  calendario();

  // ---------------------------------------------------------------- La carta
  $$('[data-fecha]').forEach((e) => { e.textContent = `Caracas, ${hoy.getDate()} de ${MES[hoy.getMonth()]} de ${hoy.getFullYear()}`; });
  const cuerpo = $('[data-carta]'), fir = $('[data-firma]'), firD = $('[data-firma-d]');
  const QUE = { vende: 'quiere vender su inmueble', compra: 'quiere comprar un inmueble', alquila: 'busca un inmueble en alquiler', arrienda: 'quiere poner su inmueble en alquiler' };
  const val = (n) => limpio(F[n].value);
  // Trozos: texto suelto o { v, gap }: dato del lector o el hueco que falta.
  function partes() {
    const o = ['Quiero presentarles a ', { v: limpio(S.nombre), gap: 'su nombre' }];
    o.push(S.op ? `, que ${QUE[S.op]}.` : '.');
    o.push('\nPueden escribirle por WhatsApp al ', { v: val('referido_whatsapp'), gap: 'su número' });
    if (val('referido_email')) o.push(` o al correo ${val('referido_email')}`);
    o.push('.'); if (F.sabe.checked) o.push(' Ya sabe que les comparto sus datos.');
    return o;
  }
  function carta() {
    cuerpo.textContent = '';
    partes().forEach((p) => {
      if (typeof p === 'string') { p.split('\n').forEach((t, i) => { if (i) { cuerpo.append(document.createElement('br')); } cuerpo.append(t); }); return; }
      if (p.v) cuerpo.append(p.v); else { const s = document.createElement('span'); s.className = 'is-gap'; s.textContent = p.gap; cuerpo.append(s); }
    });
    const n = val('ref_nombre'); fir.textContent = n || 'tu nombre'; fir.classList.toggle('is-gap', !n);
    avisar();
    firD.textContent = [val('ref_whatsapp'), val('ref_email')].filter(Boolean).join(' · ');
    cabe(tinta, () => tinta.scrollHeight > tinta.clientHeight + 1, .7);
  }
  // Aviso a la persona presentada: cuenta también lo de la comisión (decirlo quita incomodidad, no la añade).
  // wa.me solo acepta el número internacional sin «+» ni ceros: «0412 123 4567» (como se escribe en
  // Venezuela) daba wa.me/04121234567, que WhatsApp no abre. Se pasa a 584121234567.
  const waNum = (s) => {
    let d = s.replace(/\D/g, '').replace(/^00/, '');
    if (/^0\d{10}$/.test(d)) d = '58' + d.slice(1);          // 0412 123 4567
    else if (/^4\d{9}$/.test(d)) d = '58' + d;               // 412 123 4567
    return d;
  };
  const avisar = () => { $('[data-avisar]').href = `https://wa.me/${tel(val('referido_whatsapp')) ? waNum(val('referido_whatsapp')) : ''}?text=${encodeURIComponent(`Hola${limpio(S.nombre) ? `, ${corto()}` : ''}. ¿Te parece bien si le paso tu contacto a Grupo Glam Inmobiliaria para que te ayuden con lo que hablamos? Te escribiría un asesor. Para que lo sepas: si cierras con ellos, yo recibo una parte de su comisión. A ti no te cuesta más.`)}`; };
  const texto = () => `Hola, Grupo Glam.\n\n${partes().map((p) => (typeof p === 'string' ? p : p.v)).join('').replace('\n', '\n\n')}\n\nLo refiero yo, ${val('ref_nombre')}. Mi WhatsApp: ${val('ref_whatsapp')}${val('ref_email') ? `. Mi correo: ${val('ref_email')}` : ''}.\n(Plan de referidos)`;
  form.addEventListener('input', (e) => { if (e.target.name) error(e.target.name, ''); carta(); });

  // ---- Validación, cada error bajo su campo
  const EID = { referido_nombre: 'e-n', referido_whatsapp: 'e-w', referido_email: 'e-c', ref_nombre: 'e-rn', ref_whatsapp: 'e-rw', ref_email: 'e-rc', sabe: 'e-s' };
  function error(n, t) { const e = document.getElementById(EID[n]); if (e && e.textContent !== t) e.textContent = t; if (t) F[n].setAttribute('aria-invalid', 'true'); else F[n]?.removeAttribute('aria-invalid'); }
  function tel(s) { const n = s.replace(/\D/g, '').length; return n >= 10 && n <= 15; }
  const mail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  const REG = [
    ['referido_nombre', (v) => v.length > 1, 'Escribe el nombre de la persona que presentas.'], ['referido_whatsapp', tel, 'Revisa su número: incluye el código, por ejemplo +58 412 000 0000.'], ['referido_email', (v) => !v || mail(v), 'Revisa su correo: falta algo (ej. nombre@correo.com).'],
    ['ref_nombre', (v) => v.length > 1, 'Escribe tu nombre para firmar la carta.'], ['ref_whatsapp', tel, 'Revisa tu número: incluye el código, por ejemplo +58 412 000 0000.'], ['ref_email', (v) => !v || mail(v), 'Revisa tu correo: falta algo (ej. nombre@correo.com).'],
  ];
  function valida() {
    let mal = null;
    REG.forEach(([n, ok, t]) => { const b = ok(val(n)); error(n, b ? '' : t); if (!b) mal ??= F[n]; });
    if (!F.sabe.checked) { error('sabe', 'Antes de enviarla, avísale: necesitamos su permiso para escribirle.'); mal ??= F.sabe; }
    if (!mal && val('referido_whatsapp').replace(/\D/g, '') === val('ref_whatsapp').replace(/\D/g, '')) { error('referido_whatsapp', 'Es el mismo número que el tuyo.'); mal = F.referido_whatsapp; }
    mal?.focus(); return !mal;
  }

  // ---- El doblez: tres tercios de papel con su dorso. abre = true lo despliega.
  function pliega(sobre, abre) {
    const hoja = $('.rf-hoja', sobre), tinta = $('.rf-tinta', hoja), papel = $('img', hoja);
    if (reduce.matches || !hoja.animate) { hoja.style.visibility = abre ? '' : 'hidden'; return Promise.resolve(); }
    const caja = document.createElement('div'); caja.className = 'rf-pliegues'; caja.setAttribute('aria-hidden', 'true');
    caja.style.setProperty('--papel', `url("${papel.currentSrc || papel.src}")`);
    const ter = [0, 1, 2].map((i) => {
      const t = document.createElement('div'); t.className = 'rf-tercio'; t.style.top = `${i * 33.3333}%`; t.style.transformOrigin = ['50% 100%', '50% 50%', '50% 0'][i];
      const c = document.createElement('div'); c.className = 'is-cara'; c.style.backgroundPosition = `50% ${[11.1, 50, 88.9][i]}%`;
      const k = tinta.cloneNode(true); k.style.transform = `translateY(${-i * 33.3333}%)`;
      $$('[id]', k).forEach((x) => x.removeAttribute('id')); $$('input', k).forEach((x) => { x.value = quien.value; x.tabIndex = -1; }); $$('[aria-live]', k).forEach((x) => x.removeAttribute('aria-live'));
      c.append(k); const d = document.createElement('div'); d.className = 'is-dorso'; t.append(c, d); return t;
    });
    const sombra = document.createElement('div'); sombra.className = 'rf-caida';
    caja.append(ter[1], ter[0], ter[2]); sobre.prepend(sombra); hoja.after(caja); hoja.style.visibility = 'hidden';
    const A = (el, a, b, duration, delay, easing = IO2) => el.animate(abre ? [{ transform: b }, { transform: a }] : [{ transform: a }, { transform: b }], { duration, delay, easing, fill: 'both' }).finished;
    // Al doblar: primero baja el tercio de arriba y encima sube el de abajo. Al abrir, al revés.
    const [p, q] = abre ? [420, 160] : [0, 380];
    return Promise.all([
      A(ter[0], 'rotateX(0deg)', 'rotateX(-179.4deg)', 760, p), A(ter[2], 'rotateX(0deg)', 'rotateX(178.8deg)', 780, q),
      A(sombra, 'none', 'scaleY(.335)', 900, abre ? 260 : 120),
    ]).catch(() => {}).then(() => { if (abre) hoja.style.visibility = ''; requestAnimationFrame(() => { caja.remove(); sombra.remove(); }); });
  }

  const hAp = $('[data-hoja="apertura"]'), hFin = $('[data-hoja="final"]'), cerrada = $('[data-cerrada]'), fin = $('.rf-fin');
  const pasos = Object.fromEntries($$('[data-paso]').map((p) => [p.dataset.paso, p]));
  function paso(k, foco = true) {
    Object.entries(pasos).forEach(([n, p]) => { p.hidden = n !== k; });
    if (!reduce.matches) pasos[k].animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: EASE });
    if (foco) ($('[data-foco]', pasos[k]) || F.referido_nombre).focus({ preventScroll: true });
  }
  let ocupado = false;
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (ocupado || !valida()) return;
    ocupado = true; carta(); fin.classList.add('is-cerrada');
    // En el teléfono la carta queda debajo del formulario: se lleva la vista a ella (lo pidió el botón).
    paso('sellar');
    if (innerWidth < 1000) fin.scrollIntoView({ behavior: 'instant', block: 'start' });
    await pliega(hFin, false);
    cerrada.hidden = false; ocupado = false;
  });
  $$('[data-abrir]').forEach((b) => b.addEventListener('click', async () => {
    if (ocupado) return; ocupado = true; cerrada.hidden = true; reinicia(); paso('escribir'); fin.classList.remove('is-cerrada');
    await pliega(hFin, true); ocupado = false;
  }));

  // ---- El sello: mantener pulsado; el lacre crece y, al soltar antes de tiempo, se recoge.
  const sello = $('[data-sello]'), lacre = $('.rf-lacre', sello), marca = $('.rf-marca', sello), HOLD = 1150;
  let an = null, hecho = false, pid = null;
  function reinicia() { an?.cancel(); an = null; hecho = false; sello.classList.remove('is-hecho'); }
  function sella() {
    if (hecho) return; hecho = true; sello.classList.add('is-hecho'); navigator.vibrate?.(18);
    if (!reduce.matches) marca.animate([{ transform: 'scale(1.09)', opacity: 0 }, { transform: 'scale(.985)', opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: EASE });
    setTimeout(() => { an?.cancel(); an = null; enviar(); }, reduce.matches ? 0 : 620);
  }
  function enviar() {
    $('[data-enviar]').href = `https://wa.me/${WA}?text=${encodeURIComponent(texto())}`;
    paso('enviar');
  }
  sello.addEventListener('pointerdown', (e) => {
    if (hecho || e.button) return; pid = e.pointerId; sello.setPointerCapture(pid);
    if (reduce.matches) { sella(); return; }
    const x = an ? new DOMMatrix(getComputedStyle(lacre).transform).a : 0; an?.cancel();
    an = lacre.animate([{ transform: `scale(${Math.max(x, .12)})` }, { transform: 'scale(1)' }], { duration: HOLD * (1 - x * .9), easing: 'cubic-bezier(.3,.3,.4,1)', fill: 'forwards' });
    an.onfinish = sella;
  });
  const suelta = (e) => {
    if (e.pointerId !== pid) return; pid = null; if (hecho || !an) return;
    const x = new DOMMatrix(getComputedStyle(lacre).transform).a; an.onfinish = null; an.cancel();
    an = lacre.animate([{ transform: `scale(${x})` }, { transform: 'scale(0)' }], { duration: 220, easing: EASE, fill: 'forwards' }); an.onfinish = () => { an = null; };
  };
  sello.addEventListener('pointerup', suelta); sello.addEventListener('pointercancel', suelta);
  sello.addEventListener('contextmenu', (e) => e.preventDefault());
  sello.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); sella(); } });
  $('[data-sin]').addEventListener('click', enviar);

  // ---------------------------------------------------------------- En pantalla
  una($('[data-linea]'), .3, () => $('[data-linea]').classList.add('is-in'));
  const hero = $('.rf-hero');
  new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle('is-viva', x.isIntersecting)), { threshold: 0 }).observe(hero);
  new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle('is-viva', x.isIntersecting)), { threshold: 0 }).observe(fin);
  new IntersectionObserver(([x]) => R.classList.toggle('is-hero', x.isIntersecting), { threshold: .12 }).observe(hero);
  new IntersectionObserver(([x]) => R.classList.toggle('is-fin', x.isIntersecting), { threshold: .05 }).observe(fin);

  // La carta de la apertura llega doblada y se abre, una vez, cuando el papel ya está descargado.
  pinta();
  const img = $('img', hAp), abre = () => { if (scrollY < innerHeight * .6) pliega(hAp, true).then(() => hAp.classList.add('is-abierta')); else hAp.classList.add('is-abierta'); hAp.classList.add('is-lista'); };
  if (img.complete) abre(); else { img.addEventListener('load', abre, { once: true }); img.addEventListener('error', () => hAp.classList.add('is-lista'), { once: true }); }
})();
