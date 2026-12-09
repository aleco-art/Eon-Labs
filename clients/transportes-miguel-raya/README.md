# Transportes Miguel Raya · Landing

Landing estática (HTML + CSS + JS, sin build) para Transportes Miguel Raya S.L., Montilla (Córdoba).

**Objetivo acordado con el cliente:** subir la calidad de los clientes, no el volumen. Toda la página está escrita para filtrar: posicionamiento selectivo ("Pocas empresas. Toda nuestra atención."), sección "Encajamos si… / Quizá no somos tu opción si…" y una solicitud de colaboración cualificada (sector, servicio, frecuencia) en lugar de un "pide presupuesto".

## Estructura

- `index.html`: contenido y SEO (Open Graph, JSON-LD `LocalBusiness`).
- `styles.css`: estilos. Fuentes Fraunces y Manrope alojadas en `fonts/` (OFL), sin llamadas a Google Fonts.
- `main.js`: animaciones suaves y formulario. El formulario abre WhatsApp con la solicitud redactada; los números están al principio del archivo.
- `og.png`: imagen para compartir (1200×630).
- `vercel.json`: caché de fuentes y cabeceras básicas.

## Datos a confirmar con el cliente

Tomados de directorios públicos (Páginas Amarillas, Axesor, Infoempresa, Iberinform), que no coinciden del todo:

- Teléfono fijo `957 65 04 23` y móvil/WhatsApp `667 57 88 99`.
- Dirección: los directorios dan Av. Italia 42, C/ Emigrantes 15 y C/ San Francisco 17 (Montilla). En la web solo figura "Montilla, 14550 Córdoba" hasta confirmar.
- Que la gerencia (Miguel Raya Luque) atienda personalmente las solicitudes, como promete la página.

## Mejoras recomendadas

- Sustituir la ilustración del hero por fotos reales: camiones, Miguel, la nave en Montilla. Es lo que más cercanía aporta.
- Añadir dos o tres testimonios reales de clientes, con nombre y empresa y su permiso.
- Dominio propio (p. ej. `transportesmiguelraya.es`).

## Desarrollo local

```bash
python3 -m http.server 8000 --directory clients/transportes-miguel-raya
```
