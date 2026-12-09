/* ============================================================
   CONFIGURACIÓN DE PINOMAR  —  edita aquí, no hace falta tocar nada más
   ============================================================ */
window.PINOMAR = {
  empresa: "Pinomar",
  nombreLegal: "Mantenimiento Pinomar, S.L.",
  // Teléfono/WhatsApp en formato internacional SIN "+" ni espacios.
  // TODO: confirmar que este número tiene WhatsApp.
  whatsapp: "34657647495",
  telefonoVisible: "+34 657 647 495",
  direccion: "Calle Sauce, 12, 29130 Alhaurín de la Torre, Málaga",
  // Enlace de Google Maps/ficha (se usa si todavía no hay reseñas automáticas)
  googleMapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Mantenimiento+Pinomar+Alhaur%C3%ADn+de+la+Torre",

  /* ----------------------------------------------------------
     PRECIOS ORIENTATIVOS (€ sin IVA). SON VALORES PROVISIONALES:
     Pinomar debe ajustarlos a sus tarifas reales.
     ---------------------------------------------------------- */
  iva: 0.21,
  margenRango: 0.12, // el rango mostrado es ±12 % sobre la estimación
  visitasMes: { semanal: 4.33, quincenal: 2.17, mensual: 1 },

  piscina: {
    visitaBase: 15,          // € fijos por visita
    visitaPorM3: 0.35,       // € por m³ de agua y visita
    factorTipo: { privada: 1, comunitaria: 1.6 },
    factorTratamiento: { cloro: 1, sal: 1, ozono: 1.05, bromo: 1.1 },
    productosPorM3Mes: 0.7,  // € por m³ y mes si Pinomar suministra el producto
    puestaAPuntoBase: 90,
    puestaAPuntoPorM3: 2.5,
    factorEstado: { clara: 1, turbia: 1.3, verde: 1.8 },
    extras: {
      robot:      { label: "Limpieza de fondo con aspirador/robot", precio: 25, unidad: "visita" },
      arena:      { label: "Cambio de arena del filtro",             precio: 120, unidad: "unico" },
      antialgas:  { label: "Tratamiento choque antialgas",           precio: 35,  unidad: "unico" },
      bomba:      { label: "Revisión de bomba y depuradora",         precio: 60,  unidad: "unico" },
      invernaje:  { label: "Invernaje / cierre de temporada",        precio: 90,  unidad: "unico" },
      cubierta:   { label: "Limpieza de cubierta o manta térmica",   precio: 30,  unidad: "unico" }
    }
  },

  jardin: {
    precioHora: 24,
    visitaMinima: 40,
    // m² por hora según el tipo de jardín
    rendimiento: { cesped: 60, mixto: 40, ornamental: 28, rocalla: 70 },
    descuentoFrecuencia: { semanal: 0.9, quincenal: 1, mensual: 1.1 },
    extras: {
      setos:      { label: "Recorte de setos",              precio: 4.5,  unidad: "metro lineal", tipo: "cantidad" },
      arboles:    { label: "Poda de árboles pequeños/medianos", precio: 45, unidad: "árbol", tipo: "cantidad" },
      palmeras:   { label: "Poda de palmeras",              precio: 35,   unidad: "palmera", tipo: "cantidad" },
      abonado:    { label: "Abonado de jardín",             precioM2: 0.25, minimo: 30, tipo: "m2" },
      fitosanit:  { label: "Tratamiento fitosanitario",     precioM2: 0.30, minimo: 40, tipo: "m2" },
      siembra:    { label: "Siembra / resiembra de césped", precioM2: 2.5,  minimo: 60, tipo: "m2" },
      desbroce:   { label: "Desbroce de parcela",           precioM2: 0.35, minimo: 80, tipo: "m2" },
      residuos:   { label: "Retirada de restos vegetales",  precio: 30,   tipo: "fijo" }
    }
  },

  riego: {
    instalacionPorZona: { goteo: 180, aspersion: 220, mixto: 200 },
    programador: 90,
    revision: 55
  },

  // Recargo por desplazamiento (€ por visita) y mínimo para trabajos puntuales
  zonas: {
    local:   { label: "Alhaurín de la Torre",                         recargo: 0 },
    cercana: { label: "Alhaurín el Grande, Cártama, Coín, Churriana, Torremolinos", recargo: 8 },
    lejana:  { label: "Málaga capital, Mijas, Benalmádena u otras",   recargo: 15 }
  }
};
