# Darpe Jardín · Landing

Landing de Darpe Jardín (jardinería y piscinas en Alhaurín de la Torre) con calculadora de presupuesto que envía la solicitud por WhatsApp.

## Stack

- React 19 + TypeScript + Vite
- CSS propio, Lucide Icons, tipografías Fraunces y DM Sans (autoalojadas con Fontsource)
- Vitest para la lógica de la calculadora

## Desarrollo

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # tests de la calculadora
npm run build      # genera dist/
```

## Dónde cambiar cosas

- `src/config.ts`: teléfono, número de WhatsApp, dirección y año de fundación.
- `src/data/quote.ts`: servicios de la calculadora y tarifas orientativas (`PRICES`).
- `src/data/content.ts`: textos de servicios, fotos, pasos y preguntas frecuentes.
- `public/images/`: fotos de trabajos (WebP).
- `.env.production`: `VITE_SITE_URL`, el dominio público usado en etiquetas SEO y Open Graph.

## Calculadora

Tres pasos: servicio → detalles → datos de contacto. Muestra un rango de precio orientativo en vivo y, al enviar, abre `wa.me/34656952478` con el mensaje completo. La web no guarda datos.

## Despliegue

Vercel, proyecto `darpe-jardin`, con `products/darpe-jardin` como directorio raíz (preset Vite, salida `dist`).
