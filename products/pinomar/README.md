# Pinomar · Jardines y Piscinas

Web estática (HTML/CSS/JS, sin build) + una función serverless para reseñas de Google. Lista para Vercel.

- `config.js` → teléfono/WhatsApp, dirección y **todas las tarifas de la calculadora** (valores provisionales).
- `app.js` → calculadora, mensaje de WhatsApp y carga de reseñas.
- `api/reviews.js` → reseñas automáticas desde Google Places API (New), caché 12 h.
- `tools/make_art.py` → regenera logo 8-bit, favicon y escena (`python3 tools/make_art.py`).

## Desplegar en Vercel
1. Importar el repo y poner **Root Directory** = `products/pinomar`.
2. Variables de entorno: `GOOGLE_PLACES_API_KEY` (Places API (New) activada) y `GOOGLE_PLACE_ID` (Place ID de la ficha de Google Business).
3. Sin esas variables la sección de reseñas muestra solo un enlace a Google (nunca reseñas inventadas).

## Local
`python3 -m http.server 8000` (la API de reseñas solo funciona en Vercel / `vercel dev`).
