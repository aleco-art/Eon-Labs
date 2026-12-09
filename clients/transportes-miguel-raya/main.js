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
    transporte: { name: 'Transporte de mercancías', icon: '#i-truck', dateTitle: '¿Qué día cargamos?', dateLabel: 'Fecha de carga' },
    maquinaria: { name: 'Maquinaria para obra', icon: '#i-digger', dateTitle: '¿Qué día empieza la obra?', dateLabel: 'Fecha de inicio' },
    contenedor: { name: 'Contenedor', icon: '#i-skip', dateTitle: '¿Qué día lo entregamos?', dateLabel: 'Fecha de entrega' },
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Enlaces de WhatsApp directos ---------- */
  const waLink = (text) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  $$('[data-wa]').forEach((a) => {
    a.href = waLink('Hola, os escribo desde la web de Transportes Miguel Raya. Quería información sobre…');
  });

  /* ---------- Navegación, botón flotante y barra móvil ---------- */
  const nav = $('[data-nav]');
  const floaters = $$('.wa-float, .mobile-bar');
  const calc = $('#presupuesto');
  let calcVisible = true;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 20);
    const show = y > window.innerHeight * 0.6 && !calcVisible;
    floaters.forEach((el) => el.classList.toggle('is-shown', show));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  if ('IntersectionObserver' in window && calc) {
    new IntersectionObserver(([e]) => { calcVisible = e.isIntersecting; onScroll(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(calc);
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
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    $$('.svc-grid, .benefit-list, .facts__grid').forEach((group) => {
      $$('.reveal', group).forEach((el, i) => el.style.setProperty('--d', `${i * 0.08}s`));
    });
    $$('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${0.05 + i * 0.08}s`));
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* =========================================================
     Calculador de presupuesto y fecha
     ========================================================= */
  const form = $('#wizard');
  if (!form) return;

  const panels = $$('.panel', form);
  const indicators = $$('.wizard__steps li', form);
  const btnPrev = $('[data-prev]', form);
  const btnNext = $('[data-next]', form);
  const btnSubmit = $('[data-submit]', form);
  const errorBox = $('.wizard__error', form);
  const F = form.elements;
  let step = 1;

  const service = () => F.servicio.value;
  const val = (name) => {
    const el = F[name];
    return el ? String(el.value || '').trim() : '';
  };

  const fmtDays = (raw) => {
    const n = Number(raw);
    if (!n) return '';
    if (n >= 30) return '1 mes o más';
    if (n % 7 === 0) return n === 7 ? '1 semana' : `${n / 7} semanas`;
    return n === 1 ? '1 día' : `${n} días`;
  };

  /* ---------- Campos obligatorios ---------- */
  const isFilled = (el) => {
    if (el.type === 'radio') return !!form.querySelector(`input[name="${el.name}"]:checked`);
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'tel') return el.value.replace(/\D/g, '').length >= 9;
    return el.value.trim() !== '';
  };
  const requiredIn = (root) => {
    const seen = new Set();
    return $$('[required]', root).filter((el) => {
      const group = el.closest('.details');
      if (group && group.dataset.for !== service()) return false;
      if (el.type === 'radio') {
        if (seen.has(el.name)) return false;
        seen.add(el.name);
      }
      return true;
    });
  };
  const sectionsDone = () => {
    const s = service();
    const details = s ? requiredIn($(`.details[data-for="${s}"]`, form)).every(isFilled) : false;
    const date = F.asap.checked || (val('fecha') !== '' && val('franja') !== '');
    const contact = requiredIn($('.panel[data-step="4"]', form)).every(isFilled);
    return [!!s, details, date, contact];
  };

  const validateStep = (n) => {
    const panel = $(`.panel[data-step="${n}"]`, form);
    $$('.is-invalid', panel).forEach((el) => el.classList.remove('is-invalid'));

    if (n === 1) return service() ? '' : 'Elige el servicio que necesitas.';

    if (n === 3) {
      if (F.asap.checked) return '';
      if (!val('fecha')) return 'Elige un día en el calendario o marca «Lo antes posible».';
      if (!val('franja')) return 'Elige una franja horaria.';
      return '';
    }

    let message = '';
    requiredIn(panel).forEach((el) => {
      if (isFilled(el)) return;
      el.closest('.field, .consent')?.classList.add('is-invalid');
      if (message) return;
      if (el.type === 'checkbox') message = 'Acepta el uso de tus datos para poder enviar la solicitud.';
      else if (el.type === 'tel' && el.value.trim()) message = 'Revisa el teléfono: necesitamos al menos 9 cifras.';
      else message = 'Completa los campos marcados.';
      el.focus({ preventScroll: true });
    });
    return message;
  };

  /* ---------- Pasos ---------- */
  const showStep = (n, { focus = true } = {}) => {
    step = n;
    panels.forEach((p) => { p.hidden = Number(p.dataset.step) !== n; });
    indicators.forEach((li) => {
      const i = Number(li.dataset.ind);
      li.classList.toggle('is-active', i === n);
      li.classList.toggle('is-done', i < n);
      const b = $('button', li);
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    btnPrev.hidden = n === 1;
    btnNext.hidden = n === 4;
    btnSubmit.hidden = n !== 4;
    errorBox.textContent = '';
    $('.wizard__done', form)?.remove();
    if (n === 2) {
      $$('.details', form).forEach((d) => { d.hidden = d.dataset.for !== service(); });
    }
    if (n === 3) {
      const s = SERVICES[service()];
      $('[data-date-title]', form).textContent = s ? s.dateTitle : '¿Qué día te viene bien?';
      renderQuickDates();
      renderCalendar();
    }
    if (focus) {
      const r = calc.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.5) {
        calc.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
      const title = $(`.panel[data-step="${n}"] .panel__title`, form);
      title?.setAttribute('tabindex', '-1');
      title?.focus({ preventScroll: true });
    }
    updateAll();
  };

  const goTo = (target) => {
    if (target <= step) { showStep(target); return; }
    for (let n = step; n < target; n++) {
      const msg = validateStep(n);
      if (msg) {
        if (n !== step) { showStep(n); validateStep(n); }
        errorBox.textContent = msg;
        return;
      }
    }
    showStep(target);
  };

  btnNext.addEventListener('click', () => goTo(step + 1));
  btnPrev.addEventListener('click', () => showStep(step - 1));
  $$('[data-goto]', form).forEach((b) => b.addEventListener('click', () => goTo(Number(b.dataset.goto))));

  // Enter en un campo de texto = Continuar (no enviar)
  form.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || step === 4) return;
    if (e.target.matches('input:not([type="checkbox"]):not([type="radio"])')) {
      e.preventDefault();
      btnNext.click();
    }
  });

  // Elegir servicio avanza solo
  F.servicio.forEach((radio) => {
    radio.addEventListener('change', () => {
      updateAll();
      setTimeout(() => showStep(2), 260);
    });
  });

  // Atajos desde las tarjetas de servicio
  $$('[data-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const radio = $(`input[name="servicio"][value="${btn.dataset.pick}"]`, form);
      if (radio) radio.checked = true;
      showStep(2);
    });
  });

  form.addEventListener('input', (e) => {
    e.target.closest('.is-invalid')?.classList.remove('is-invalid');
    if (e.target.type === 'range') paintRange(e.target);
    updateAll();
  });
  form.addEventListener('change', (e) => {
    e.target.closest('.is-invalid')?.classList.remove('is-invalid');
    updateAll();
  });

  /* ---------- Deslizadores de duración ---------- */
  function paintRange(input) {
    const min = Number(input.min) || 0;
    const max = Number(input.max) || 100;
    const pct = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--val', `${pct}%`);
    const out = $('[data-range-out]', input.closest('[data-range]'));
    if (out) out.textContent = fmtDays(input.value);
  }
  $$('[data-range] input[type="range"]', form).forEach(paintRange);

  /* ---------- Calendario ---------- */
  const calGrid = $('[data-cal-grid]', form);
  const calMonth = $('[data-cal-month]', form);
  const calPrev = $('[data-cal-prev]', form);
  const calNext = $('[data-cal-next]', form);
  const slotsBox = $('[data-slots]', form);
  const slotsTitle = $('[data-slots-title]', form);
  const quickBox = $('[data-quickdates]', form);
  const booking = $('.booking', form);

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const minDate = new Date(today); minDate.setDate(minDate.getDate() + 1);
  const maxDate = new Date(today); maxDate.setDate(maxDate.getDate() + CONFIG.daysAhead);
  let viewYear = minDate.getFullYear();
  let viewMonth = minDate.getMonth();

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const longDate = (d) => d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const midDate = (d) => d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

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

  const nextBookable = (count) => {
    const out = [];
    const d = new Date(minDate);
    while (out.length < count && d <= maxDate) {
      if (isBookable(d)) out.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  };

  function renderQuickDates() {
    const selected = val('fecha');
    quickBox.replaceChildren(...nextBookable(3).map((d) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'qd' + (iso(d) === selected ? ' is-selected' : '');
      b.dataset.date = iso(d);
      const short = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', '');
      b.textContent = d.getTime() === minDate.getTime() ? `Mañana · ${short}` : cap(short);
      b.setAttribute('aria-label', longDate(d));
      return b;
    }));
  }

  function renderCalendar() {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    calMonth.textContent = cap(first.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));

    const selected = val('fecha');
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

  let slotsKey = null;
  function renderSlots() {
    const value = val('fecha');
    const current = val('franja');
    if (value && value === slotsKey) {
      $$('.slot', slotsBox).forEach((b) => {
        const on = b.dataset.slot === current;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-pressed', String(on));
      });
      return;
    }
    slotsKey = value;
    if (!value) {
      slotsTitle.textContent = 'Franja horaria';
      slotsBox.innerHTML = '<p class="slots__empty">Elige un día y te mostramos las franjas libres.</p>';
      return;
    }
    const d = fromIso(value);
    slotsTitle.textContent = cap(midDate(d));
    slotsBox.replaceChildren(...slotsFor(d).map((label, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (label === current ? ' is-selected' : '');
      b.dataset.slot = label;
      b.style.setProperty('--d', `${i * 0.05}s`);
      b.setAttribute('aria-pressed', String(label === current));
      const part = Number(label.slice(0, 2)) < 14 ? 'Mañana' : 'Tarde';
      b.innerHTML = `${label}<small>${part}</small>`;
      return b;
    }));
  }

  const selectDate = (key) => {
    const changed = F.fecha.value !== key;
    F.fecha.value = key;
    if (changed && !slotsFor(fromIso(key)).includes(F.franja.value)) F.franja.value = '';
    F.asap.checked = false;
    booking.classList.remove('is-asap');
    const d = fromIso(key);
    viewYear = d.getFullYear();
    viewMonth = d.getMonth();
    errorBox.textContent = '';
    renderQuickDates();
    renderCalendar();
    updateAll();
    $('.slot', slotsBox)?.focus({ preventScroll: true });
  };

  calGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.cal__day');
    if (btn && !btn.disabled) selectDate(btn.dataset.date);
  });
  quickBox.addEventListener('click', (e) => {
    const btn = e.target.closest('.qd');
    if (btn) selectDate(btn.dataset.date);
  });
  slotsBox.addEventListener('click', (e) => {
    const b = e.target.closest('.slot');
    if (!b) return;
    F.franja.value = b.dataset.slot;
    errorBox.textContent = '';
    renderSlots();
    updateAll();
  });
  calPrev.addEventListener('click', () => {
    viewMonth -= 1; if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderCalendar();
  });
  calNext.addEventListener('click', () => {
    viewMonth += 1; if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderCalendar();
  });
  F.asap.addEventListener('change', (e) => {
    booking.classList.toggle('is-asap', e.target.checked);
    errorBox.textContent = '';
  });

  /* ---------- Ticket en vivo y barra de progreso ---------- */
  const collect = ({ forMessage = false } = {}) => {
    const s = service();
    const rows = [['Servicio', s ? SERVICES[s].name : '']];
    if (s === 'transporte') {
      rows.push(['Origen', val('t_origen')], ['Destino', val('t_destino')], ['Carga', val('t_carga')], ['Volumen', val('t_volumen')], ['Frecuencia', val('t_frecuencia')]);
    } else if (s === 'maquinaria') {
      rows.push(['Maquinaria', val('m_maquina')], ['Obra', val('m_obra')], ['Duración', fmtDays(val('m_dias'))], ['Operario', val('m_operario')]);
    } else if (s === 'contenedor') {
      rows.push(['Tamaño', val('c_tamano')], ['Contenido', val('c_contenido')], ['Alquiler', fmtDays(val('c_dias'))], ['Dirección', val('c_direccion')], ['Colocación', val('c_lugar')]);
    }
    const label = s ? SERVICES[s].dateLabel : 'Fecha';
    if (F.asap.checked) {
      rows.push([label, 'Lo antes posible']);
    } else {
      const f = val('fecha');
      const pretty = f ? (forMessage ? longDate(fromIso(f)) : cap(midDate(fromIso(f)))) : '';
      rows.push([label, pretty], ['Franja', val('franja')]);
    }
    rows.push(['Nombre', val('nombre')], ['Empresa', val('empresa')], ['Teléfono', val('telefono')]);
    return rows;
  };

  const ticket = $('.ticket');
  const ticketList = $('[data-summary]');
  const ticketService = $('[data-ticket-service]');
  const ticketIcon = $('[data-ticket-icon]');
  const shown = new Map();

  function updateTicket() {
    const s = service();
    ticketService.textContent = s ? SERVICES[s].name : 'Elige un servicio';
    if (s && ticketIcon.getAttribute('href') !== SERVICES[s].icon) {
      ticketIcon.setAttribute('href', SERVICES[s].icon);
      ticket.classList.remove('is-bump');
      void ticket.offsetWidth;
      ticket.classList.add('is-bump');
    }
    const frag = document.createDocumentFragment();
    collect().forEach(([k, v]) => {
      if (k === 'Servicio') return;
      if (!v && k === 'Empresa') return;
      const div = document.createElement('div');
      if (!v) div.className = 'is-empty';
      else if (shown.has(k) && shown.get(k) !== v) div.className = 'is-new';
      shown.set(k, v);
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v || 'Pendiente';
      div.append(dt, dd);
      frag.appendChild(div);
    });
    ticketList.replaceChildren(frag);
  }

  const progress = $('[data-progress]');
  const progressBar = $('[data-progress-bar]');
  const progressNum = $('[data-progress-num]');
  const progressLabel = $('[data-progress-label]');
  const LABELS = ['Empieza eligiendo un servicio', 'Completa los detalles', 'Elige día y hora', 'Solo faltan tus datos'];

  function updateProgress() {
    const s = service();
    let p = 0;
    if (s) {
      p += 25;
      const req = requiredIn($(`.details[data-for="${s}"]`, form));
      p += req.length ? (25 * req.filter(isFilled).length) / req.length : 25;
    }
    if (F.asap.checked || (val('fecha') && val('franja'))) p += 25;
    else if (val('fecha')) p += 12.5;
    const contact = requiredIn($('.panel[data-step="4"]', form));
    p += (25 * contact.filter(isFilled).length) / contact.length;
    p = Math.round(p);

    progress.style.setProperty('--p', p);
    progressNum.textContent = `${p}%`;
    progressBar.setAttribute('aria-valuenow', String(p));
    const pending = sectionsDone().indexOf(false);
    progressLabel.textContent = pending === -1 ? '¡Lista para enviar por WhatsApp!' : LABELS[pending];
    progress.classList.toggle('is-complete', pending === -1);
  }

  function updateAll() {
    updateTicket();
    updateProgress();
  }

  /* ---------- Envío por WhatsApp ---------- */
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
    const rows = collect({ forMessage: true }).filter(([, v]) => v);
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
