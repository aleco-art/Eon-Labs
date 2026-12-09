(() => {
  "use strict";
  const C = window.PINOMAR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const eur = (n) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const eur2 = (n) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n);
  const round5 = (n) => Math.round(n / 5) * 5;
  const num = (v, d = 0) => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : d; };
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------- enlaces de WhatsApp / contacto ---------- */
  const waUrl = (text) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`;
  $$("[data-wa]").forEach((a) => (a.href = waUrl(a.dataset.wa)));
  $$("[data-cfg]").forEach((el) => (el.textContent = C[el.dataset.cfg] || ""));
  $$("[data-tel]").forEach((a) => (a.href = "tel:+" + C.whatsapp));
  const mapLink = $("#mapLink"); if (mapLink) mapLink.href = C.googleMapsUrl;
  $("#year").textContent = new Date().getFullYear();

  /* ---------- menú móvil ---------- */
  const burger = $("#burger"), nav = $("#nav");
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
  });
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); } });

  /* ---------- construir campos dinámicos ---------- */
  const form = $("#calcForm");

  // zonas
  $("#fZona").innerHTML = Object.entries(C.zonas)
    .map(([k, z]) => `<option value="${k}">${z.label}${z.recargo ? ` (+${z.recargo} €/visita)` : ""}</option>`).join("");

  // extras piscina
  $("#pExtras").innerHTML = "<h4>EXTRAS</h4>" + Object.entries(C.piscina.extras).map(([k, e]) => `
    <div class="ex"><input type="checkbox" id="px_${k}" name="px_${k}">
      <label for="px_${k}">${e.label}</label>
      <span class="p">${eur(e.precio)}${e.unidad === "visita" ? " / visita" : ""}</span></div>`).join("");

  // extras jardín
  $("#jExtras").innerHTML = "<h4>EXTRAS Y TRABAJOS</h4>" + Object.entries(C.jardin.extras).map(([k, e]) => {
    const price = e.tipo === "m2" ? `${eur2(e.precioM2)} / m²` : e.tipo === "fijo" ? eur(e.precio) : `${eur2(e.precio)} / ${e.unidad}`;
    const qty = e.tipo === "cantidad" ? `<input class="q" type="number" min="1" max="500" value="1" name="jq_${k}" disabled aria-label="Cantidad de ${e.unidad}" inputmode="numeric">` : "<span></span>";
    return `<div class="ex" style="grid-template-columns:auto 1fr auto auto">
      <input type="checkbox" id="jx_${k}" name="jx_${k}">
      <label for="jx_${k}">${e.label}</label>
      <span class="p">${price}</span>${qty}</div>`;
  }).join("");

  /* ---------- lectura del formulario ---------- */
  const get = (n) => form.elements[n];
  const val = (n) => (get(n) ? get(n).value : "");
  const checked = (n) => !!(get(n) && get(n).checked);
  const servicios = () => $$('input[name="servicio"]:checked', form).map((i) => i.value);

  function poolVol() {
    const v = clamp(num(val("pLargo")), 0, 60) * clamp(num(val("pAncho")), 0, 30) * clamp(num(val("pProf")), 0, 3);
    return Math.round(v * 10) / 10;
  }

  /* ---------- visibilidad ---------- */
  function syncVisibility() {
    const sv = servicios();
    $$("[data-show]", form).forEach((fs) => (fs.hidden = !sv.includes(fs.dataset.show)));
    const pm = val("pModo"), jm = val("jModo"), rm = val("rModo");
    $$("[data-if-p]", form).forEach((el) => {
      el.hidden = el.dataset.ifP === "periodico" ? pm === "puntual" : pm === "mantenimiento";
    });
    $$("[data-if-j]", form).forEach((el) => (el.hidden = jm !== "mantenimiento"));
    $$("[data-if-r]", form).forEach((el) => (el.hidden = rm !== "instalacion"));
    // cantidades de extras de jardín
    Object.entries(C.jardin.extras).forEach(([k, e]) => {
      if (e.tipo === "cantidad") get("jq_" + k).disabled = !checked("jx_" + k);
    });
    // numerar pasos visibles
    let i = 0;
    $$("fieldset.step", form).forEach((fs) => { if (!fs.hidden) $(".n", fs).textContent = ++i; });
    $("#pVol").textContent = poolVol().toLocaleString("es-ES");
  }

  /* ---------- cálculo ---------- */
  function calculate() {
    const sv = servicios();
    const zona = C.zonas[val("zona")] || C.zonas.local;
    const out = { monthly: 0, once: 0, groups: [], flags: {}, detail: {} };
    let onceTrip = false;

    const add = (g, label, amount, kind) => {
      let grp = out.groups.find((x) => x.name === g);
      if (!grp) out.groups.push((grp = { name: g, lines: [] }));
      grp.lines.push({ label, amount, kind });
      out[kind] += amount;
    };

    /* PISCINA */
    if (sv.includes("piscina")) {
      const P = C.piscina, vol = poolVol(), modo = val("pModo");
      const fTipo = P.factorTipo[val("pTipo")], fTrat = P.factorTratamiento[val("pTrat")];
      const base = (P.visitaBase + P.visitaPorM3 * vol) * fTipo * fTrat;
      const periodic = modo !== "puntual", puesta = modo !== "mantenimiento";
      const G = "Piscina";

      if (periodic) {
        const frec = val("pFrec"), visitas = C.visitasMes[frec];
        let visita = base;
        const robot = checked("px_robot");
        if (robot) visita += P.extras.robot.precio;
        add(G, `Mantenimiento ${frec} (${visitas.toFixed(1).replace(".", ",")} visitas/mes · ${eur2(base)}/visita)`, base * visitas, "monthly");
        if (robot) add(G, `· Limpieza de fondo en cada visita`, P.extras.robot.precio * visitas, "monthly");
        if (val("pProd") === "si") add(G, `Productos químicos incluidos (${vol} m³)`, vol * P.productosPorM3Mes, "monthly");
        if (zona.recargo) add(G, `Desplazamiento (${zona.recargo} €/visita)`, zona.recargo * visitas, "monthly");
      }
      if (puesta) {
        const fe = P.factorEstado[val("pEstado")];
        add(G, `Puesta a punto (agua ${val("pEstado")})`, (P.puestaAPuntoBase + P.puestaAPuntoPorM3 * vol) * fe * fTipo, "once");
        onceTrip = true;
      }
      Object.entries(P.extras).forEach(([k, e]) => {
        if (!checked("px_" + k)) return;
        if (k === "robot" && periodic) return; // ya incluido por visita
        add(G, e.label, e.precio, "once");
        onceTrip = true;
      });
      out.detail.piscina = { vol, tipo: val("pTipo"), trat: val("pTrat"), modo, frec: val("pFrec"), estado: val("pEstado"), prod: val("pProd"),
        medidas: `${val("pLargo")}×${val("pAncho")}×${val("pProf")} m` };
    }

    /* JARDÍN */
    if (sv.includes("jardin")) {
      const J = C.jardin, G = "Jardín";
      const m2 = clamp(num(val("jM2")), 0, 5000), tipo = val("jTipo");
      const horas = m2 / J.rendimiento[tipo];
      const jornada = Math.max(J.visitaMinima, horas * J.precioHora);
      if (val("jModo") === "mantenimiento") {
        const frec = val("jFrec"), visitas = C.visitasMes[frec];
        const visita = jornada * J.descuentoFrecuencia[frec];
        add(G, `Mantenimiento ${frec} (${visitas.toFixed(1).replace(".", ",")} visitas/mes · ${eur2(visita)}/visita)`, visita * visitas, "monthly");
        if (zona.recargo) add(G, `Desplazamiento (${zona.recargo} €/visita)`, zona.recargo * visitas, "monthly");
      } else {
        add(G, `Trabajo puntual (~${horas.toFixed(1).replace(".", ",")} h · ${m2} m²)`, jornada, "once");
        onceTrip = true;
      }
      Object.entries(J.extras).forEach(([k, e]) => {
        if (!checked("jx_" + k)) return;
        let amount, label = e.label;
        if (e.tipo === "cantidad") { const q = clamp(Math.round(num(val("jq_" + k), 1)), 1, 500); amount = q * e.precio; label += ` (${q} ${e.unidad})`; }
        else if (e.tipo === "m2") { amount = Math.max(e.minimo, m2 * e.precioM2); label += ` (${m2} m²)`; }
        else amount = e.precio;
        add(G, label, amount, "once");
        onceTrip = true;
      });
      out.detail.jardin = { m2, tipo, modo: val("jModo"), frec: val("jFrec") };
    }

    /* RIEGO */
    if (sv.includes("riego")) {
      const R = C.riego, G = "Riego";
      if (val("rModo") === "instalacion") {
        const z = clamp(Math.round(num(val("rZonas"), 1)), 1, 20), t = val("rTipo");
        add(G, `Instalación ${t} · ${z} zona${z > 1 ? "s" : ""}`, z * R.instalacionPorZona[t], "once");
        if (val("rProg") === "si") add(G, "Programador de riego", R.programador, "once");
        out.detail.riego = { modo: "instalación", t, z, prog: val("rProg") };
      } else {
        add(G, "Revisión / reparación de riego (visita)", R.revision, "once");
        out.detail.riego = { modo: "revisión" };
      }
      onceTrip = true;
    }

    if (onceTrip && zona.recargo) add("Desplazamiento", `Desplazamiento a ${zona.label.split(",")[0]} (trabajos puntuales)`, zona.recargo, "once");

    out.zona = zona;
    out.servicios = sv;
    return out;
  }

  /* ---------- resumen para WhatsApp ---------- */
  const lbl = { semanal: "semanal", quincenal: "quincenal", mensual: "mensual" };
  function buildMessage(r) {
    const nombre = val("nombre").trim(), lugar = val("lugar").trim(), notas = val("notas").trim();
    const rng = (n) => `${eur(round5(n * (1 - C.margenRango)))} – ${eur(round5(n * (1 + C.margenRango)))}`;
    const L = [];
    L.push(`Hola Pinomar${nombre ? ", soy " + nombre : ""}. He calculado un presupuesto orientativo en vuestra web y me gustaría confirmarlo:`, "");
    const d = r.detail;
    if (d.piscina) {
      const p = d.piscina;
      L.push("*🏊 PISCINA*");
      L.push(`• ${p.tipo === "privada" ? "Privada" : "Comunitaria"} · ${p.medidas} (~${p.vol} m³)`);
      L.push(`• Tratamiento: ${{ cloro: "cloro", sal: "electrólisis salina", ozono: "ozono/UV", bromo: "bromo" }[p.trat]}`);
      L.push(`• Servicio: ${{ mantenimiento: "mantenimiento " + lbl[p.frec], puntual: "puesta a punto / limpieza puntual", ambos: "puesta a punto + mantenimiento " + lbl[p.frec] }[p.modo]}`);
      if (p.modo !== "mantenimiento") L.push(`• Estado del agua: ${p.estado}`);
      if (p.modo !== "puntual") L.push(`• Productos: ${p.prod === "si" ? "incluidos por Pinomar" : "los pone el cliente"}`);
      const ex = Object.entries(C.piscina.extras).filter(([k]) => checked("px_" + k)).map(([, e]) => e.label);
      if (ex.length) L.push(`• Extras: ${ex.join("; ")}`);
      L.push("");
    }
    if (d.jardin) {
      const j = d.jardin;
      L.push("*🌳 JARDÍN*");
      L.push(`• ${j.m2} m² · ${{ cesped: "mayormente césped", mixto: "mixto", ornamental: "ornamental", rocalla: "rocalla" }[j.tipo]}`);
      L.push(`• Servicio: ${j.modo === "mantenimiento" ? "mantenimiento " + lbl[j.frec] : "trabajo puntual"}`);
      const ex = Object.entries(C.jardin.extras).filter(([k]) => checked("jx_" + k)).map(([k, e]) => e.label + (e.tipo === "cantidad" ? ` (${val("jq_" + k)} ${e.unidad})` : ""));
      if (ex.length) L.push(`• Extras: ${ex.join("; ")}`);
      L.push("");
    }
    if (d.riego) {
      const q = d.riego;
      L.push("*💧 RIEGO*");
      L.push(q.modo === "instalación" ? `• Instalación ${q.t} · ${q.z} zona(s)${q.prog === "si" ? " + programador nuevo" : ""}` : "• Revisión / reparación");
      L.push("");
    }
    L.push(`📍 Zona: ${r.zona.label}${lugar ? " · " + lugar : ""}`, "");
    L.push("*💶 ESTIMACIÓN (sin IVA)*");
    if (r.monthly) L.push(`• Cuota mensual: ${eur(r.monthly)} (rango ${rng(r.monthly)})`);
    if (r.once) L.push(`• Trabajos puntuales: ${eur(r.once)} (rango ${rng(r.once)})`);
    if (notas) L.push("", `📝 ${notas}`);
    L.push("", "¿Podéis confirmarme el precio y la disponibilidad? Gracias.");
    return L.join("\n");
  }

  /* ---------- pintar resultado ---------- */
  let lastMsg = "";
  function render() {
    syncVisibility();
    const r = calculate();
    const has = r.servicios.length > 0 && r.groups.length > 0;
    $("#resEmpty").hidden = has;
    $("#resBody").hidden = !has;
    if (!has) { lastMsg = ""; return; }
    const m = C.margenRango, rng = (n) => `${eur(round5(n * (1 - m)))} – ${eur(round5(n * (1 + m)))}`;

    $("#resMonthlyWrap").hidden = !r.monthly;
    $("#resOnceWrap").hidden = !r.once;
    if (r.monthly) { $("#resMonthly").textContent = eur(r.monthly) + "/mes"; $("#resMonthlyRange").textContent = "Rango: " + rng(r.monthly); }
    if (r.once) { $("#resOnce").textContent = eur(r.once); $("#resOnceRange").textContent = "Rango: " + rng(r.once); }

    const ul = $("#resLines"); ul.innerHTML = "";
    r.groups.forEach((g) => {
      const h = document.createElement("li"); h.className = "grp"; h.textContent = g.name.toUpperCase(); ul.appendChild(h);
      g.lines.forEach((l) => {
        const li = document.createElement("li");
        const a = document.createElement("span"); a.textContent = l.label;
        const b = document.createElement("span"); b.textContent = eur(l.amount) + (l.kind === "monthly" ? "/mes" : "");
        li.append(a, b); ul.appendChild(li);
      });
    });

    const parts = [];
    if (r.monthly) parts.push(`${eur(r.monthly * (1 + C.iva))}/mes`);
    if (r.once) parts.push(`${eur(r.once * (1 + C.iva))} puntual`);
    $("#resIva").textContent = `Precios sin IVA. Con IVA (${Math.round(C.iva * 100)} %): ${parts.join(" + ")}.`;

    lastMsg = buildMessage(r);
    $("#waSend").href = waUrl(lastMsg);
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());
  $("#copyBtn").addEventListener("click", async (e) => {
    if (!lastMsg) return;
    try { await navigator.clipboard.writeText(lastMsg); e.target.textContent = "¡Copiado!"; }
    catch { e.target.textContent = "No se pudo copiar"; }
    setTimeout(() => (e.target.textContent = "Copiar resumen"), 1800);
  });
  render();

  /* ---------- reseñas de Google (automáticas) ---------- */
  const stars = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
  async function loadReviews() {
    const box = $("#reviews");
    const all = $("#reviewsAll"), write = $("#reviewsWrite");
    all.href = C.googleMapsUrl; write.href = C.googleMapsUrl;
    try {
      const res = await fetch("/api/reviews", { headers: { accept: "application/json" } });
      if (!res.ok) throw new Error(res.status);
      const d = await res.json();
      if (!d.reviews || !d.reviews.length) throw new Error("sin reseñas");
      if (d.mapsUrl) all.href = d.mapsUrl;
      if (d.writeUrl) write.href = d.writeUrl;
      if (d.rating) {
        $("#ratingNum").textContent = String(d.rating).replace(".", ",");
        $("#ratingStars").textContent = stars(d.rating);
        $("#ratingCnt").textContent = `${d.total || d.reviews.length} reseñas en Google`;
        $("#ratingBar").hidden = false;
      }
      box.innerHTML = "";
      d.reviews.forEach((rv) => {
        const el = document.createElement("article"); el.className = "rev";
        const head = document.createElement("div"); head.className = "rev__h";
        const av = document.createElement("div"); av.className = "rev__av";
        if (rv.photo) { const im = document.createElement("img"); im.src = rv.photo; im.alt = ""; im.referrerPolicy = "no-referrer"; im.loading = "lazy"; av.appendChild(im); }
        else av.textContent = (rv.author || "?").trim().charAt(0).toUpperCase();
        const who = document.createElement("div");
        const n = document.createElement("div"); n.className = "rev__n"; n.textContent = rv.author || "Cliente de Google";
        const t = document.createElement("div"); t.className = "rev__t"; t.textContent = rv.when || "";
        who.append(n, t); head.append(av, who);
        const s = document.createElement("div"); s.className = "stars"; s.setAttribute("aria-label", `${rv.rating} de 5 estrellas`); s.textContent = stars(rv.rating);
        const p = document.createElement("p"); p.textContent = rv.text || "";
        el.append(head, s, p); box.appendChild(el);
      });
    } catch {
      box.innerHTML = "";
      const f = document.createElement("div"); f.className = "fallback";
      f.textContent = "Consulta las opiniones de nuestros clientes directamente en Google.";
      box.appendChild(f);
    }
  }
  loadReviews();
})();
