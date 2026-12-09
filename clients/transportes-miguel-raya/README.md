# Transportes Miguel Raya · Landing

Landing estática (HTML + CSS + JS, sin build) para Transportes Miguel Raya S.L., Montilla (Córdoba).

**Enfoque (v3):** el calculador de presupuesto y fecha es el protagonista: está en la portada, nada más entrar. El cliente elige servicio, configura los detalles, escoge día y franja en el calendario y envía la solicitud completa por WhatsApp. Debajo, los tres servicios (transporte de mercancías, maquinaria para obra y contenedores), las ventajas y el contacto. Paleta blanco, azul marino y negro; tipografía DM Sans.

## Estructura

- `index.html`: contenido y SEO (Open Graph, JSON-LD `LocalBusiness`).
- `styles.css`: estilos. Fuente DM Sans (variable) alojada en `fonts/` (OFL), sin llamadas a Google Fonts.
- `main.js`: animaciones y el calculador (servicio → detalles → fecha y franja → contacto), con barra de progreso, ticket de resumen en vivo, deslizadores de duración y atajos a los primeros días libres. Al enviar abre WhatsApp con la solicitud redactada.
  Todo lo configurable está en el objeto `CONFIG` al principio del archivo:
  - `whatsapp`: número que recibe las solicitudes.
  - `slots`: franjas horarias por día de la semana (domingo cerrado, sábado solo mañana).
  - `fixedHolidays`: festivos nacionales y de Andalucía de fecha fija; Jueves y Viernes Santo se calculan solos. Añadir aquí los locales de Montilla.
  - `daysAhead`: hasta cuántos días se puede reservar.
- `og.png`: imagen para compartir (1200×630).
- `vercel.json`: caché de fuentes y cabeceras básicas.

## Datos a confirmar con el cliente

Tomados de directorios públicos (Páginas Amarillas, Axesor, Infoempresa, Iberinform), que no coinciden del todo:

- Teléfono fijo `957 65 04 23` y móvil/WhatsApp `667 57 88 99`.
- Dirección: los directorios dan Av. Italia 42, C/ Emigrantes 15 y C/ San Francisco 17 (Montilla). En la web solo figura "Montilla, 14550 Córdoba" hasta confirmar.
- Horario real de servicio para ajustar las franjas del calendario.
- Zona de trabajo: la página dice "la Campiña y la provincia de Córdoba".
- Que la maquinaria se alquile con o sin operario (el formulario pregunta por ambas opciones).

## Mejoras recomendadas

- Si el cliente pasa sus tarifas base, el calculador puede mostrar un precio orientativo en tiempo real (ahora indica "A medida, sin compromiso" y el precio se envía por WhatsApp).
- Añadir fotos reales: camiones, maquinaria, Miguel, la nave en Montilla. Es lo que más cercanía aporta.
- Añadir dos o tres testimonios reales de clientes, con nombre y empresa y su permiso.
- Dominio propio (p. ej. `transportesmiguelraya.es`).

## Desarrollo local

```bash
python3 -m http.server 8000 --directory clients/transportes-miguel-raya
```
