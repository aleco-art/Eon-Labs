(() => {
  /* =========================================================
     Configuración. Cambiar aquí cuando el cliente confirme.
     ========================================================= */
  const CONFIG = {
    whatsapp: '34667578899',          // número que recibe las solicitudes (sin + ni espacios)
    phoneLabel: '957 65 04 23',
    daysAhead: 120,                    // hasta cuántos días se puede reservar
    // Franjas por día de la semana (0 = domingo … 6 = sábado). Vacío = cerrado.
    slots: {
      1: ['08:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'],
      2: ['08:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'],
      3: ['08:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'],
      4: ['08:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'],
      5: ['08:00–10:00', '10:00–12:00', '12:00–14:00', '16:00–18:00'],
      6: ['08:00–10:00', '10:00–12:00'],
      0: [],
    },
    // Festivos de fecha fija (nacionales y de Andalucía), MM-DD. Jueves y Viernes Santo se calculan.
    fixedHolidays: ['01-01', '01-06', '02-28', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25'],
  };

  const SERVICES = {
    transporte: { name: 'Transporte de mercancías', dateTitle: '¿Qué día cargamos?', dateLabel: 'Fecha de carga' },
    maquinaria: { name: 'Maquinaria para obra', dateTitle: '¿Qué día empieza la obra?', dateLabel: 'Fecha de inicio' },
    contenedor: { name: 'Contenedor', dateTitle: '¿Qué día lo entregamos?', dateLabel: 'Fecha de entrega' },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ---------- Enlaces de WhatsApp directos ---------- */
  const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  $$('[data-wa]').forEach((a) => {
    a.href = waLink('Hola, os escribo desde la web de Transportes Miguel Raya. Quería información sobre…');
  });

  /* ---------- Navegación, botón flotante y barra móvil ---------- */
  const nav = $('[data-nav]');
  const floaters = $$('.wa-float, .mobile-bar');
  const quoteSection = $('#presupuesto');
  let quoteVisible = false;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    const show = y > window.innerHeight * 0.7 && !quoteVisible;
    floaters.forEach((el) => el.classList.toggle('is-shown', show));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  if ('IntersectionObserver' in window && quoteSection) {
    new IntersectionObserver(([e]) => { quoteVisible = e.isIntersecting; onScroll(); }, { rootMargin: '-35% 0px -35% 0px' }).observe(quoteSection);
  }
  onScroll();

  /* ---------- Aparición suave ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.svc-grid, .benefit-list, .how__steps, .facts__grid, .faq__list').forEach((group) => {
      $$('.reveal', group).forEach((el, i) => el.style.setProperty('--d', `${i * 0.08}s`));
    });
    $$('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${0.05 + i * 0.1}s`));
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* =========================================================
     Asistente de presupuesto
     ========================================================= */
  const form = $('#wizard');
  if (!form) return;

  const panels = $$('.panel', form);
  const indicators = $$('.wizard__steps li', form);
  const btnPrev = $('[data-prev]', form);
  const btnNext = $('[data-next]', form);
  const btnSubmit = $('[data-submit]', form);
  const errorBox = $('.wizard__error', form);
  const summary = $('[data-summary]');
  let step = 1;

  const service = () => form.elements.servicio.value;

  const showStep = (n, { focus = true } = {}) => {
    step = n;
    panels.forEach((p) => { p.hidden = Number(p.dataset.step) !== n; });
    indicators.forEach((li) => {
      const i = Number(li.dataset.ind);
      li.classList.toggle('is-active', i === n);
      li.classList.toggle('is-done', i < n);
    });
    btnPrev.hidden = n === 1;
    btnNext.hidden = n === 4;
    btnSubmit.hidden = n !== 4;
    errorBox.textContent = '';
    if (n === 2) {
      $$('.details', form).forEach((d) => { d.hidden = d.dataset.for !== service(); });
    }
    if (n === 3) {
      const s = SERVICES[service()];
      $('[data-date-title]', form).textContent = s ? s.dateTitle : '¿Qué día te viene bien?';
      renderCalendar();
    }
    if (focus) {
      const target = $(`.panel[data-step="${n}"] .panel__title`, form);
      form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      target?.setAttribute('tabindex', '-1');
      target?.focus({ preventScroll: true });
    }
    updateSummary();
  };

  // Validación del paso visible
  const validateStep = (n) => {
    const panel = $(`.panel[data-step="${n}"]`, form);
    $$('.is-invalid', panel).forEach((el) => el.classList.remove('is-invalid'));

    if (n === 1 && !service()) return 'Elige el servicio que necesitas.';

    if (n === 3) {
      if (form.elements.asap.checked) return '';
      if (!form.elements.fecha.value) return 'Elige un día en el calendario o marca «Lo antes posible».';
      if (!form.elements.franja.value) return 'Elige una franja horaria.';
      return '';
    }

    let message = '';
    const required = $$('[required]', panel).filter((el) => {
      const group = el.closest('.details');
      return !group || group.dataset.for === service();
    });
    required.forEach((el) => {
      const ok = el.type === 'checkbox' ? el.checked : el.value.trim() !== '';
      if (!ok) {
        el.closest('.field, .consent')?.classList.add('is-invalid');
        if (!message) {
          message = el.type === 'checkbox' ? 'Acepta el uso de tus datos para poder enviar la solicitud.' : 'Completa los campos marcados.';
          el.focus();
        }
      }
    });
    if (!message && n === 4) {
      const digits = form.elements.telefono.value.replace(/\D/g, '');
      if (digits.length < 9) {
        form.elements.telefono.closest('.field').classList.add('is-invalid');
        form.elements.telefono.focus();
        message = 'Revisa el teléfono: necesitamos al menos 9 cifras.';
      }
    }
    return message;
  };

  btnNext.addEventListener('click', () => {
    const msg = validateStep(step);
    if (msg) { errorBox.textContent = msg; return; }
    showStep(step + 1);
  });
  btnPrev.addEventListener('click', () => showStep(step - 1));

  // Al elegir servicio en el paso 1, avanzar solo
  form.elements.servicio.forEach((radio) => {
    radio.addEventListener('change', () => {
      updateSummary();
      setTimeout(() => showStep(2), 220);
    });
  });

  // Atajos desde el hero y las tarjetas de servicio
  $$('[data-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = btn.dataset.pick;
      const radio = $(`input[name="servicio"][value="${value}"]`, form);
      if (radio) radio.checked = true;
      showStep(2);
    });
  });

  form.addEventListener('input', (e) => {
    e.target.closest('.is-invalid')?.classList.remove('is-invalid');
    updateSummary();
  });
  form.addEventListener('change', updateSummary);

  /* ---------- Calendario ---------- */
  const calGrid = $('[data-cal-grid]', form);
  const calMonth = $('[data-cal-month]', form);
  const calPrev = $('[data-cal-prev]', form);
  const calNext = $('[data-cal-next]', form);
  const slotsBox = $('[data-slots]', form);
  const slotsTitle = $('[data-slots-title]', form);
  const booking = $('.booking', form);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minDate = new Date(today); minDate.setDate(minDate.getDate() + 1);
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + CONFIG.daysAhead);
  let viewYear = minDate.getFullYear();
  let viewMonth = minDate.getMonth();

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const longDate = (d) => d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // Domingo de Pascua (algoritmo de Butcher)
  const easter = (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  };
  const holidayCache = {};
  const holidaysOf = (y) => {
    if (holidayCache[y]) return holidayCache[y];
    const set = new Set(CONFIG.fixedHolidays.map((md) => `${y}-${md}`));
    const e = easter(y);
    [-3, -2].forEach((off) => { const d = new Date(e); d.setDate(d.getDate() + off); set.add(iso(d)); });
    holidayCache[y] = set;
    return set;
  };
  const isHoliday = (d) => holidaysOf(d.getFullYear()).has(iso(d));
  const slotsFor = (d) => (isHoliday(d) ? [] : CONFIG.slots[d.getDay()] || []);
  const isBookable = (d) => d >= minDate && d <= maxDate && slotsFor(d).length > 0;

  function renderCalendar() {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const monthLabel = first.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
    calMonth.textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

    const selected = form.elements.fecha.value;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < offset; i++) {
      const empty = document.createElement('span');
      empty.className = 'cal__empty';
      frag.appendChild(empty);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      const key = iso(d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cal__day';
      btn.textContent = day;
      btn.dataset.date = key;
      const holiday = isHoliday(d);
      const ok = isBookable(d);
      btn.disabled = !ok;
      if (holiday) { btn.classList.add('is-holiday'); btn.title = 'Festivo'; }
      if (d.getTime() === today.getTime()) btn.classList.add('is-today');
      if (key === selected) { btn.classList.add('is-selected'); btn.setAttribute('aria-pressed', 'true'); }
      else if (ok) btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `${longDate(d)}${holiday ? ', festivo' : ''}${!ok && !holiday ? ', no disponible' : ''}`);
      frag.appendChild(btn);
    }
    calGrid.replaceChildren(frag);

    calPrev.disabled = viewYear < minDate.getFullYear() || (viewYear === minDate.getFullYear() && viewMonth <= minDate.getMonth());
    calNext.disabled = viewYear > maxDate.getFullYear() || (viewYear === maxDate.getFullYear() && viewMonth >= maxDate.getMonth());
    renderSlots();
  }

  function renderSlots() {
    const value = form.elements.fecha.value;
    if (!value) {
      slotsTitle.textContent = 'Franja horaria';
      slotsBox.innerHTML = '<p class="slots__empty">Elige primero un día en el calendario.</p>';
      return;
    }
    const d = fromIso(value);
    slotsTitle.textContent = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    const current = form.elements.franja.value;
    slotsBox.replaceChildren(...slotsFor(d).map((label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (label === current ? ' is-selected' : '');
      b.dataset.slot = label;
      b.setAttribute('aria-pressed', String(label === current));
      b.innerHTML = `<svg aria-hidden="true"><use href="#i-clock"/></svg>${label}`;
      return b;
    }));
  }

  calGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.cal__day');
    if (!btn || btn.disabled) return;
    const changed = form.elements.fecha.value !== btn.dataset.date;
    form.elements.fecha.value = btn.dataset.date;
    if (changed) {
      const available = slotsFor(fromIso(btn.dataset.date));
      if (!available.includes(form.elements.franja.value)) form.elements.franja.value = '';
    }
    form.elements.asap.checked = false;
    booking.classList.remove('is-asap');
    errorBox.textContent = '';
    renderCalendar();
    updateSummary();
    $('.slot', slotsBox)?.focus({ preventScroll: true });
  });

  slotsBox.addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    form.elements.franja.value = b.dataset.slot;
    errorBox.textContent = '';
    renderSlots();
    updateSummary();
  });

  calPrev.addEventListener('click', () => {
    viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendar();
  });
  calNext.addEventListener('click', () => {
    viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendar();
  });

  form.elements.asap.addEventListener('change', (e) => {
    booking.classList.toggle('is-asap', e.target.checked);
    errorBox.textContent = '';
    updateSummary();
  });

  /* ---------- Resumen y mensaje ---------- */
  const val = (name) => {
    const el = form.elements[name];
    if (!el) return '';
    return (el.value || '').trim();
  };

  const collect = () => {
    const s = service();
    const rows = [];
    rows.push(['Servicio', s ? SERVICES[s].name : '']);
    if (s === 'transporte') {
      rows.push(['Origen', val('t_origen')], ['Destino', val('t_destino')], ['Carga', val('t_carga')], ['Volumen', val('t_volumen')], ['Frecuencia', val('t_frecuencia')]);
    } else if (s === 'maquinaria') {
      rows.push(['Maquinaria', val('m_maquina')], ['Obra', val('m_obra')], ['Duración', val('m_duracion')], ['Operario', val('m_operario')]);
    } else if (s === 'contenedor') {
      rows.push(['Tamaño', val('c_tamano')], ['Contenido', val('c_contenido')], ['Alquiler', val('c_dias')], ['Dirección', val('c_direccion')], ['Colocación', val('c_lugar')]);
    }
    const label = s ? SERVICES[s].dateLabel : 'Fecha';
    if (form.elements.asap.checked) {
      rows.push([label, 'Lo antes posible']);
    } else {
      const f = val('fecha');
      rows.push([label, f ? longDate(fromIso(f)) : ''], ['Franja', val('franja')]);
    }
    rows.push(['Nombre', val('nombre')], ['Empresa', val('empresa')], ['Teléfono', val('telefono')]);
    return rows;
  };

  function updateSummary() {
    const rows = collect();
    const frag = document.createDocumentFragment();
    rows.forEach(([k, v]) => {
      if (!v && ['Empresa', 'Volumen', 'Alquiler'].includes(k)) return;
      const div = document.createElement('div');
      if (!v) div.className = 'is-empty';
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v || 'Pendiente';
      div.append(dt, dd);
      frag.appendChild(div);
    });
    summary.replaceChildren(frag);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    for (let n = 1; n <= 4; n++) {
      const msg = validateStep(n);
      if (msg) {
        if (n !== step) { showStep(n); validateStep(n); }
        errorBox.textContent = msg;
        return;
      }
    }
    const rows = collect().filter(([, v]) => v);
    const lines = ['Hola, quiero pedir presupuesto a Transportes Miguel Raya.', ''];
    rows.forEach(([k, v]) => lines.push(`*${k}:* ${v}`));
    const comments = val('comentarios');
    if (comments) lines.push('', `*Comentarios:* ${comments}`);
    lines.push('', 'Enviado desde la web.');

    errorBox.textContent = '';
    window.open(waLink(lines.join('\n')), '_blank', 'noopener');

    let done = $('.wizard__done', form);
    if (!done) {
      done = document.createElement('p');
      done.className = 'wizard__done';
      done.setAttribute('role', 'status');
      $('.wizard__nav', form).before(done);
    }
    done.textContent = `¡Listo! Se ha abierto WhatsApp con tu solicitud: solo tienes que pulsar enviar. Si no se abrió, llámanos al ${CONFIG.phoneLabel}.`;
  });

  showStep(1, { focus: false });
})();
