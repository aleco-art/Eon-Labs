(() => {
  // Datos de contacto. Cambiar aquí si el cliente confirma otros números.
  const WHATSAPP = '34667578899';
  const PHONE_LABEL = '957 65 04 23';

  // Navegación: fondo al hacer scroll + CTA móvil
  const nav = document.querySelector('[data-nav]');
  const mobileCta = document.querySelector('.mobile-cta');
  const contact = document.getElementById('contacto');
  let contactVisible = false;

  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    if (mobileCta) mobileCta.classList.toggle('is-shown', y > window.innerHeight * 0.8 && !contactVisible);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window && contact && mobileCta) {
    new IntersectionObserver(([entry]) => {
      contactVisible = entry.isIntersecting;
      onScroll();
    }, { threshold: 0.05 }).observe(contact);
  }

  // Aparición suave de bloques
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    // Escalonado dentro de cada grupo
    document.querySelectorAll('.principles, .service-list, .steps, .facts__grid, .fit__grid').forEach((group) => {
      group.querySelectorAll('.reveal').forEach((el, i) => el.style.setProperty('--d', `${i * 0.09}s`));
    });
    document.querySelectorAll('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${0.1 + i * 0.12}s`));

    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('is-visible'));
  }

  // Año en el pie
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // Formulario → WhatsApp con la solicitud redactada
  const form = document.getElementById('solicitud');
  if (!form) return;
  const status = form.querySelector('.form__status');

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    let firstInvalid = null;
    form.querySelectorAll('[required]').forEach((input) => {
      const wrapper = input.closest('.field, .consent');
      const ok = input.type === 'checkbox' ? input.checked : input.value.trim() !== '';
      wrapper?.classList.toggle('is-invalid', !ok);
      if (!ok && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) {
      status.textContent = 'Completa los campos marcados para poder enviar la solicitud.';
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    const servicios = data.getAll('servicio');
    const lines = [
      'Hola, os escribo desde la web para solicitar una colaboración con Transportes Miguel Raya.',
      '',
      `• Nombre: ${data.get('nombre').trim()}`,
      `• Empresa: ${data.get('empresa').trim()}`,
      `• Teléfono: ${data.get('telefono').trim()}`,
    ];
    if (data.get('sector')) lines.push(`• Sector: ${data.get('sector')}`);
    if (servicios.length) lines.push(`• Necesito: ${servicios.join(', ')}`);
    if (data.get('frecuencia')) lines.push(`• Frecuencia: ${data.get('frecuencia')}`);
    const mensaje = (data.get('mensaje') || '').trim();
    if (mensaje) lines.push('', mensaje);

    const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener');
    status.textContent = `Gracias. Se ha abierto WhatsApp con tu solicitud. Si no se abrió, llámanos al ${PHONE_LABEL}.`;
  });

  form.addEventListener('input', (event) => {
    const wrapper = event.target.closest('.field, .consent');
    if (wrapper?.classList.contains('is-invalid')) wrapper.classList.remove('is-invalid');
  });
})();
