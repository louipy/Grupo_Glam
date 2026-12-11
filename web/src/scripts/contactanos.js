// CONTÁCTANOS (/contacto) · comportamiento. Vista previa de referencia: public/preview/contactanos.html.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const DATA = document.getElementById('ct-data');
  if (!DATA) return;
  // Formularios ya preparados en el servidor (contacto.astro, desde src/data/contactoForms.ts):
  // WhatsApp obligatorio y arriba, correo opcional debajo, presentación de esta página (`ui`).
  const { WA, FORMS } = JSON.parse(DATA.textContent);
  const FAIL = new URLSearchParams(location.search).has('fallo');   // demo del estado de error

  // Tus datos viajan entre intenciones (escribes tu nombre una vez).
  const SHARED = { nombre: 'yo_nombre', ref_nombre: 'yo_nombre', email: 'yo_email', ref_email: 'yo_email', whatsapp: 'yo_wa', ref_whatsapp: 'yo_wa' };
  const store = {};
  const key = (k, n) => SHARED[n] || `${k}.${n}`;
  const val = (k, n) => (store[key(k, n)] ?? '').toString().trim();

  // ---------------------------------------------------------------- Validación
  const RULES = {
    text: (v) => v.length >= 2,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v),
    num: (v) => /^\d+([.,]\d+)?$/.test(v) && parseFloat(v.replace(',', '.')) > 0,
    step: (v) => /^\d+$/.test(v),
    select: (v) => v.length > 0,
    // Teléfono: cifras con los separadores habituales (+, espacios, guiones, paréntesis) y al menos 7 cifras.
    tel: (v) => /^[+\d][\d\s().-]*$/.test(v) && v.replace(/\D/g, '').length >= 7,
  };
  const MSG = {
    nombre: 'Escribe tu nombre.', ref_nombre: 'Escribe tu nombre.', referido_nombre: 'Escribe el nombre de la persona.',
    whatsapp: 'Revisa el número: incluye el código de país (ej. +58 y tu número).', ref_whatsapp: 'Revisa el número: incluye el código de país (ej. +58 y tu número).',
    referido_whatsapp: 'Revisa su número: incluye el código de país.',
    email: 'Revisa el correo: falta algo (ej. nombre@correo.com).', ref_email: 'Revisa el correo: falta algo (ej. nombre@correo.com).',
    referido_email: 'Revisa su correo: falta algo (ej. nombre@correo.com).',
    area: 'Indica los m² (solo el número).', habitaciones: 'Indica cuántas.', banos: 'Indica cuántos.', estacionamientos: 'Indica cuántos (0 si no tiene).',
    estado: 'Elige el estado del inmueble.',
  };
  const MAIL_NEEDED = 'Para escribirte por correo, déjanos tu correo aquí.';
  const ruleOf = (f) => f.ui === 'm2' ? 'num' : f.ui === 'step' ? 'step' : f.kind === 'select' ? 'select' : f.kind === 'email' ? 'email' : f.kind === 'tel' ? 'tel' : 'text';
  const fieldsOf = (k) => FORMS[k].groups.flatMap((g) => g.fields);
  const required = (k) => fieldsOf(k).filter((f) => f.required);
  // Un opcional vacío vale; si se escribe, se revisa igual que uno obligatorio (un correo mal escrito no sirve).
  const okField = (k, f) => { const v = val(k, f.name); return (!f.required && !v) || RULES[ruleOf(f)](v); };
  // Campos que se revisan al enviar: los obligatorios y los opcionales que se escribieron.
  const toCheck = (k) => fieldsOf(k).filter((f) => f.required || (f.kind === 'email' || f.kind === 'tel') && val(k, f.name));
  // El correo propio de la intención (el que se pide si el cliente elige «por correo»).
  const mailField = (k) => fieldsOf(k).find((f) => f.name === 'email' || f.name === 'ref_email');

  // ---------------------------------------------------------------- La nota (texto por intención)
  // Cada hueco: [nombre del dato, valor]. Vacío → hueco visible con el nombre del dato.
  const S = (label, v) => ({ label, v });
  function noteParts(k) {
    const v = (n) => val(k, n);
    const op = v('operacion') || (k === 'vender' ? 'Vender' : 'Comprar');
    // Contacto: el WhatsApp siempre (obligatorio, hueco si falta); el correo solo si lo escribió.
    const cont = (wa, mail) => [' Mi WhatsApp es ', S('tu WhatsApp', wa), mail ? ' y mi correo, ' : '', mail ? S('', mail) : '', '.'];
    if (k === 'comprar') {
      return [
        ['Hola, Grupo Glam. Soy ', S('tu nombre', v('nombre')), `. Quiero ${op.toLowerCase()} un inmueble en Caracas.`],
        v('nota') ? [S('', v('nota')).v.replace(/\.?$/, '.')] : null,
        cont(v('whatsapp'), v('email')),
      ];
    }
    if (k === 'vender') {
      const n = (x, one, many) => x ? `${x} ${x === '1' ? one : many}` : '';
      return [
        ['Hola, Grupo Glam. Soy ', S('tu nombre', v('nombre')), `. Quiero ${op === 'Alquilar' ? 'alquilar' : 'vender'} mi inmueble de `,
          S('m²', v('area') ? `${v('area')} m²` : ''), ', con ',
          S('habitaciones', n(v('habitaciones'), 'habitación', 'habitaciones')), ', ',
          S('baños', n(v('banos'), 'baño', 'baños')), ' y ',
          S('puestos', v('estacionamientos') === '0' ? 'sin puesto de estacionamiento' : n(v('estacionamientos'), 'puesto', 'puestos')), '.'],
        ['Su estado: ', S('estado', v('estado').toLowerCase()), '.', v('nota') ? ' ' + v('nota').replace(/\.?$/, '.') : ''],
        cont(v('whatsapp'), v('email')),
      ];
    }
    if (k === 'invertir') {
      return [
        ['Hola, Grupo Glam. Soy ', S('tu nombre', v('nombre')), ' y quiero invertir en Caracas desde el exterior.'],
        v('nota') ? [v('nota').replace(/\.?$/, '.')] : null,
        cont(v('whatsapp'), v('email')),
      ];
    }
    return [
      ['Hola, Grupo Glam. Soy ', S('tu nombre', v('ref_nombre')), ' y les refiero a ', S('su nombre', v('referido_nombre')), '.'],
      ['Su WhatsApp: ', S('su WhatsApp', v('referido_whatsapp')), v('referido_email') ? `, correo ${v('referido_email')}` : '', '.'],
      ['El mío: ', S('tu WhatsApp', v('ref_whatsapp')), v('ref_email') ? `, correo ${v('ref_email')}` : '', '.'],
    ];
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function noteHTML(k) {
    return noteParts(k).filter(Boolean).map((line) =>
      '<p>' + line.map((p, i) => {
        if (typeof p === 'string') return esc(p);
        const id = `${k}-${line === null ? 0 : i}-${p.label}`;
        return p.v ? `<span class="sl" data-sl="${esc(id)}">${esc(p.v)}</span>`
                   : (p.label ? `<span class="sl is-empty" data-sl="${esc(id)}">${esc(p.label)}</span>` : '');
      }).join('') + '</p>').join('');
  }
  function noteText(k) {
    return noteParts(k).filter(Boolean).map((line) => line.map((p) => typeof p === 'string' ? p : p.v).join('').trim()).join('\n');
  }

  // ---------------------------------------------------------------- Pintar un formulario
  const ICO = {
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.47 14.38c-.3-.15-1.73-.85-2-.95-.27-.1-.47-.15-.67.15-.2.3-.77.95-.95 1.15-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5 0 1.47 1.08 2.9 1.23 3.1.15.2 2.11 3.23 5.12 4.53.71.31 1.27.49 1.71.63.72.23 1.37.2 1.89.12.58-.09 1.73-.71 1.98-1.39.24-.68.24-1.26.17-1.39-.07-.12-.27-.2-.57-.35ZM12.04 21.5h-.01a9.47 9.47 0 0 1-4.82-1.32l-.35-.2-3.58.94.96-3.49-.23-.36a9.44 9.44 0 0 1-1.45-5.04c0-5.22 4.26-9.47 9.49-9.47 2.53 0 4.91.99 6.7 2.78a9.42 9.42 0 0 1 2.78 6.7c0 5.22-4.26 9.46-9.47 9.46Zm8.06-17.52A11.36 11.36 0 0 0 12.04.65C5.76.65.65 5.76.65 12.04c0 2 .52 3.95 1.52 5.68L.56 23.35l5.77-1.51a11.35 11.35 0 0 0 5.71 1.46h.01c6.28 0 11.39-5.11 11.39-11.39 0-3.04-1.19-5.9-3.34-8.05Z"/></svg>',
    minus: '<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7h10M7 2v10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
  const lab = (f, id) => `<label for="${id}">${esc(f.label)}${f.required ? ' <span class="fm-req" aria-hidden="true">*</span>' : ''}${f.optional ? ' <span class="fm-opt">(opcional)</span>' : ''}</label>`;
  function fieldHTML(k, f) {
    const id = `f-${k}-${f.name}`, v = esc(val(k, f.name)), err = `<span class="fm-err" id="${id}-e" aria-live="polite"></span>`;
    const req = f.required ? ' required aria-required="true"' : '';
    if (f.kind === 'toggle') {
      const cur = Math.max(0, f.options.indexOf(val(k, f.name)));
      return `<div class="fm-f"><span class="fm-lab" id="${id}">${esc(f.label)}</span>
        <div class="fm-seg" role="radiogroup" aria-labelledby="${id}" data-i="${cur}" data-name="${f.name}">
          <span class="fm-seg-ind" aria-hidden="true"></span>
          ${f.options.map((o, i) => `<button type="button" class="fm-seg-btn" role="radio" aria-checked="${i === cur}" tabindex="${i === cur ? 0 : -1}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}
        </div></div>`;
    }
    if (f.kind === 'select') {
      return `<div class="fm-f" data-f="${f.name}"><span class="fm-lab" id="${id}">${esc(f.label)} <span class="fm-req" aria-hidden="true">*</span></span>
        <div class="fm-chips" role="radiogroup" aria-labelledby="${id}" aria-required="true" aria-describedby="${id}-e" data-name="${f.name}">
          ${f.options.map((o, i) => { const on = val(k, f.name) === o; return `<button type="button" class="fm-chip" role="radio" aria-checked="${on}" tabindex="${on || (!val(k, f.name) && i === 0) ? 0 : -1}" data-v="${esc(o)}">${esc(o)}</button>`; }).join('')}
        </div>${err}</div>`;
    }
    if (f.ui === 'step') {
      return `<div class="fm-f" data-f="${f.name}">${lab(f, id)}
        <div class="fm-step"><button type="button" tabindex="-1" data-step="-1" aria-label="Uno menos">${ICO.minus}</button>
        <input id="${id}" name="${f.name}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${v}"${req} aria-describedby="${id}-e" data-name="${f.name}" />
        <button type="button" tabindex="-1" data-step="1" aria-label="Uno más">${ICO.plus}</button></div>${err}</div>`;
    }
    const type = f.kind === 'email' ? 'email' : f.kind === 'tel' ? 'tel' : 'text';
    const im = f.inputmode || (f.kind === 'email' ? 'email' : '');
    return `<div class="fm-f" data-f="${f.name}">${lab(f, id)}
      <div class="fm-box"><input id="${id}" name="${f.name}" type="${type}"${im ? ` inputmode="${im}"` : ''}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}${f.kind === 'email' ? ' autocapitalize="none" spellcheck="false"' : ''}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''} value="${v}"${req}${f.required || f.kind === 'email' || f.kind === 'tel' ? ` aria-describedby="${id}-e"` : ''} data-name="${f.name}" />${f.ui === 'm2' ? '<span class="fm-suf" aria-hidden="true">m²</span>' : ''}</div>${f.required || f.kind === 'email' || f.kind === 'tel' ? err : ''}</div>`;
  }
  function groupHTML(k, g) {
    const nums = g.fields.filter((f) => f.ui === 'm2' || f.ui === 'step');
    const rest = g.fields.filter((f) => !nums.includes(f));
    const body = (nums.length ? `<div class="fm-nums">${nums.map((f) => fieldHTML(k, f)).join('')}</div>` : '') + rest.map((f) => fieldHTML(k, f)).join('');
    return g.legend
      ? `<fieldset class="fm-grp"><legend class="fm-leg">${esc(g.legend)}</legend>${body}</fieldset>`
      : `<div class="fm-grp">${body}</div>`;
  }
  function paneHTML(k) {
    const F = FORMS[k];
    return `
      <div class="ct-top"><h2 class="ct-t" id="ct-t">${esc(F.title)}</h2></div>
      <div class="ct-work" data-work>
        <form class="fm" id="fm-${k}" novalidate data-form>${F.groups.map((g) => groupHTML(k, g)).join('')}</form>
        <div class="ct-send">
          <button type="submit" form="fm-${k}" class="btn" data-send="wa">${ICO.wa}<span>Enviar por WhatsApp</span></button>
          <button type="submit" form="fm-${k}" class="lnk" data-send="mail"><span>Prefiero que me escriban por correo</span></button>
          <p class="ct-fail" data-fail role="alert" hidden>No pudimos enviar tu mensaje. Inténtalo de nuevo o escríbenos por <a target="_blank" rel="noopener" href="https://wa.me/${WA}">WhatsApp</a>.</p>
        </div>
        <div class="ct-note"><div class="nt" aria-live="off">
          <div class="nt-hd"><span class="nt-k">Tu mensaje</span></div>
          <div class="nt-tx" data-note>${noteHTML(k)}</div>
        </div></div>
      </div>
      <div class="dn" data-done hidden>
        <span class="dn-tick" aria-hidden="true"></span>
        <p class="dn-h" tabindex="-1" data-done-h></p>
        <p class="dn-p" data-done-p></p>
        <div class="dn-acts">
          <a class="btn" data-done-wa target="_blank" rel="noopener" href="https://wa.me/${WA}">${ICO.wa}<span>Abrir WhatsApp</span></a>
          <button type="button" class="lnk" data-again><span>Escribir otro mensaje</span></button>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- Montaje y estado
  const card = $('[data-card]'), stage = $('[data-stage]'), pane = $('[data-pane]');
  const prog = $('.ct-prog i');
  let cur = null;

  function refresh(k, changedId) {
    const req = required(k), done = req.filter((f) => okField(k, f)).length;
    prog.style.transform = `scaleX(${done / req.length})`;
    // Nota: se reescribe entera (es corta); solo el hueco que pasa de vacío a lleno lleva una
    // entrada breve. Teclear no anima nada.
    const box = $('[data-note]', pane); if (!box) return;
    const before = new Set($$('.sl.is-empty', box).map((s) => s.dataset.sl));
    box.innerHTML = noteHTML(k);
    if (!reduce.matches) $$('.sl:not(.is-empty)', box).forEach((s) => { if (before.has(s.dataset.sl)) s.classList.add('is-new'); });
  }
  // `need`: el correo opcional pasa a necesario cuando se elige «por correo».
  function check(k, f, show, need) {
    const empty = !val(k, f.name);
    const ok = need && empty ? false : okField(k, f);
    const wrap = $(`[data-f="${f.name}"]`, pane); if (!wrap) return ok;
    if (show || wrap.classList.contains('is-bad')) {
      wrap.classList.toggle('is-bad', !ok);
      const e = $(`#f-${k}-${f.name}-e`, pane); if (e) e.textContent = ok ? '' : (need && empty ? MAIL_NEEDED : MSG[f.name] || 'Revisa este dato.');
      const ctl = $(`[data-name="${f.name}"]`, wrap); if (ctl) ctl.setAttribute('aria-invalid', String(!ok));
    }
    return ok;
  }

  function wire(k) {
    const form = $('[data-form]', pane);
    const fieldByName = (n) => fieldsOf(k).find((f) => f.name === n);
    $$('input[data-name]', form).forEach((inp) => {
      const f = fieldByName(inp.dataset.name);
      inp.addEventListener('input', () => {
        if (f.ui === 'step' || f.ui === 'm2') { const c = inp.value.replace(f.ui === 'step' ? /\D/g : /[^\d.,]/g, ''); if (c !== inp.value) inp.value = c; }
        store[key(k, f.name)] = inp.value; refresh(k); check(k, f, false);
      });
      // Al salir del campo: se revisa lo escrito (obligatorio u opcional); un opcional vacío vale.
      inp.addEventListener('blur', () => { if (inp.value) check(k, f, true); });
    });
    // Contadores −/+ (tocar no abre el teclado del móvil).
    $$('.fm-step', form).forEach((st) => {
      const inp = $('input', st), f = fieldByName(inp.dataset.name);
      $$('[data-step]', st).forEach((b) => b.addEventListener('click', () => {
        const n = Math.max(0, Math.min(99, (parseInt(inp.value, 10) || 0) + Number(b.dataset.step)));
        inp.value = String(n); store[key(k, f.name)] = inp.value; refresh(k); check(k, f, false);
      }));
    });
    // Grupos de opciones (selector de dos y estado): radio con flechas del teclado.
    $$('[role="radiogroup"][data-name]', form).forEach((grp) => {
      const f = fieldByName(grp.dataset.name);
      const btns = $$('[role="radio"]', grp);
      const pick = (b, focus) => {
        btns.forEach((x) => { const on = x === b; x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; });
        if (grp.classList.contains('fm-seg')) grp.dataset.i = String(btns.indexOf(b));
        store[key(k, f.name)] = b.dataset.v; refresh(k); if (f.required) check(k, f, false);
        if (focus) b.focus();
      };
      btns.forEach((b, i) => {
        b.addEventListener('click', () => pick(b));
        b.addEventListener('keydown', (e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return; e.preventDefault();
          pick(btns[(i + d + btns.length) % btns.length], true);
        });
      });
      if (f.kind === 'toggle' && !val(k, f.name)) store[key(k, f.name)] = f.options[0];
    });

    let mode = 'wa';
    $$('[data-send]', pane).forEach((b) => b.addEventListener('click', () => { mode = b.dataset.send; }));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const mf = mode === 'mail' ? mailField(k) : null;
      // Si antes pidió «por correo» sin correo y ahora envía por WhatsApp, ese aviso ya no aplica.
      const m0 = mailField(k);
      if (!mf && m0 && !val(k, m0.name)) check(k, m0, true, false);
      const list = toCheck(k);
      if (mf && !list.includes(mf)) list.push(mf);
      // Orden de la página, para enfocar el primero que falla.
      const order = fieldsOf(k);
      list.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      const bad = list.filter((f) => !check(k, f, true, f === mf));
      if (bad.length) {
        const w = $(`[data-f="${bad[0].name}"]`, form);
        const t = w && (w.querySelector('input') || w.querySelector('[role="radio"][tabindex="0"]'));
        if (t) t.focus();
        return;
      }
      $('[data-fail]', pane).hidden = true;
      const text = noteText(k), href = `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
      if (mode === 'wa') {
        // Se abre dentro del mismo gesto (si no, el navegador lo bloquea). Bloqueado: misma pestaña.
        const w = window.open(href, '_blank');
        if (w) w.opener = null; else { location.href = href; return; }
        finish(k, href, 'wa');
      } else {
        // TODO: envío real (el mismo registro de leads que el resto de formularios del sitio).
        const btn = $('[data-send="mail"]', pane), lbl = $('span', btn), was = lbl.textContent;
        btn.setAttribute('aria-busy', 'true'); lbl.textContent = 'Enviando…';
        setTimeout(() => {
          btn.removeAttribute('aria-busy'); lbl.textContent = was;
          if (FAIL) { $('[data-fail]', pane).hidden = false; return; }
          finish(k, href, 'mail');
        }, 650);
      }
    });
    $('[data-again]', pane).addEventListener('click', () => {
      card.classList.remove('is-sent');
      render(k, true);
      const first = $('input, [role="radio"][tabindex="0"]', pane); if (first) first.focus({ preventScroll: true });
    });
  }

  function finish(k, href, via) {
    const F = FORMS[k];
    const nombre = (val(k, 'nombre') || val(k, 'ref_nombre')).split(/\s+/)[0];
    card.classList.add('is-sent');
    const go = () => {
      $('[data-work]', pane).hidden = true;
      const dn = $('[data-done]', pane);
      $('[data-done-h]', dn).textContent = via === 'wa' ? `Listo, ${nombre}. Tu mensaje ya está en WhatsApp.` : `${F.done.h.replace('Gracias.', `Gracias, ${nombre}.`)}`;
      $('[data-done-p]', dn).textContent = via === 'wa'
        ? 'Envíalo desde ahí. ' + F.done.p1
        : F.done.p1 + ' Si prefieres, seguimos la conversación por WhatsApp.';
      $('[data-done-wa]', dn).href = href;
      $('[data-done-wa] span', dn).textContent = via === 'wa' ? 'Abrir WhatsApp de nuevo' : 'Seguir por WhatsApp';
      dn.hidden = false;
      $('[data-done-h]', dn).focus({ preventScroll: true });
    };
    if (reduce.matches) go(); else setTimeout(go, 380);
  }

  function render(k) {
    pane.innerHTML = paneHTML(k);
    wire(k);
    refresh(k);
  }

  // Cambio de intención: lo viejo se va rápido, el alto de la tarjeta se interpola hasta el nuevo
  // y lo nuevo entra con una subida corta. Interrumpible: un cambio a mitad parte del alto actual.
  let hAnim = null, swapT = 0;
  function switchTo(k, opts = {}) {
    if (k === cur && !opts.force) return;
    const first = cur === null;
    cur = k;
    $$('[data-bg]').forEach((im) => im.classList.toggle('is-on', im.dataset.bg === k));
    card.classList.remove('is-sent');
    if (first || reduce.matches) { render(k); return; }
    clearTimeout(swapT);
    const h0 = stage.getBoundingClientRect().height;
    pane.classList.add('is-out');
    swapT = setTimeout(() => {
      render(k);
      pane.classList.remove('is-out');
      pane.classList.add('is-pre');
      const h1 = stage.scrollHeight;
      if (hAnim) hAnim.cancel();
      stage.classList.add('is-anim');
      hAnim = stage.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: Math.min(420, 240 + Math.abs(h1 - h0) * .35), easing: 'cubic-bezier(.23, 1, .32, 1)' });
      hAnim.onfinish = () => { hAnim = null; stage.classList.remove('is-anim'); };
      requestAnimationFrame(() => requestAnimationFrame(() => pane.classList.remove('is-pre')));
    }, 110);
  }

  // ---------------------------------------------------------------- Selector de intención
  const group = $('[data-intents]'), opts = $$('.ct-opt', group), ind = $('.ct-ind'), intentBox = $('.ct-intent');
  // La franja cubre el bloque de texto de la opción (título + línea), medido contra su propio
  // contenedor (.ct-intent): sin el relleno de la fila, para que empiece y acabe con las letras.
  function placeInd(instant) {
    const on = opts.find((o) => o.getAttribute('aria-checked') === 'true'); if (!on) return;
    const n = $('.ct-opt-n', on), s = $('.ct-opt-s', on), base = intentBox.getBoundingClientRect().top;
    const top = Math.round(n.getBoundingClientRect().top - base);
    const h = Math.round(s.getBoundingClientRect().bottom - base) - top;
    ind.classList.toggle('is-instant', !!instant);
    ind.style.transform = `translateY(${top}px) scaleY(${h / 100})`;
  }
  function choose(k, { focus = false, push = true } = {}) {
    opts.forEach((o) => { const on = o.dataset.k === k; o.setAttribute('aria-checked', String(on)); o.tabIndex = on ? 0 : -1; if (on && focus) o.focus(); });
    placeInd(false);
    switchTo(k);
    if (push) history.replaceState(null, '', `#${k === 'referidos' ? 'referir' : k}`);
  }
  opts.forEach((o, i) => {
    o.addEventListener('click', () => choose(o.dataset.k));
    o.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return; e.preventDefault();
      choose(opts[(i + d + opts.length) % opts.length].dataset.k, { focus: true });
    });
  });
  // Enlace profundo: /contacto#vender (lo puede usar la home y la banda de propietarios).
  const fromHash = () => ({ comprar: 'comprar', vender: 'vender', invertir: 'invertir', referir: 'referidos', referidos: 'referidos' })[location.hash.slice(1)];
  const start = fromHash() || 'comprar';
  opts.forEach((o) => { const on = o.dataset.k === start; o.setAttribute('aria-checked', String(on)); o.tabIndex = on ? 0 : -1; });
  switchTo(start);
  placeInd(true);
  addEventListener('hashchange', () => { const k = fromHash(); if (k) choose(k, { push: false }); });
  if ('ResizeObserver' in window) new ResizeObserver(() => placeInd(true)).observe(group);
  if (document.fonts) document.fonts.ready.then(() => placeInd(true));

  // WhatsApp directo: mensaje corto ya escrito.
  $('[data-wa-now]').href = `https://wa.me/${WA}?text=${encodeURIComponent('Hola, Grupo Glam. Les escribo desde la página de contacto.')}`;

})();
